const Complaint = require('../models/Complaint');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const logActivity = require('../utils/logActivity');
const { toCsvRow } = require('../utils/csv');
const {
  ROLES,
  COMPLAINT_STATUSES,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  ALLOWED_STATUS_TRANSITIONS,
  ACTIVITY_ACTIONS,
} = require('../utils/constants');
const {
  parsePagination,
  buildComplaintFilter,
  parseSort,
  fillMonthlySeries,
  escapeRegex,
} = require('../utils/queryHelpers');

async function computeAnalytics(matchStage = {}) {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const monthlyMatch = {
    ...matchStage,
    createdAt: {
      ...(matchStage.createdAt || {}),
      $gte: matchStage.createdAt?.$gte || sixMonthsAgo,
    },
  };

  const [
    statusAgg,
    categoryAgg,
    priorityAgg,
    monthlyAgg,
    avgResolutionAgg,
    avgRatingAgg,
  ] = await Promise.all([
    Complaint.aggregate([
      { $match: matchStage },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: matchStage },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Complaint.aggregate([
      { $match: matchStage },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Complaint.aggregate([
      { $match: monthlyMatch },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          total: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
          },
          pending: {
            $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
          },
        },
      },
    ]),
    Complaint.aggregate([
      {
        $match: {
          ...matchStage,
          status: 'Resolved',
          resolvedAt: { $ne: null },
        },
      },
      {
        $project: {
          hoursToResolve: {
            $divide: [{ $subtract: ['$resolvedAt', '$createdAt'] }, 1000 * 60 * 60],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgHours: { $avg: '$hoursToResolve' },
          count: { $sum: 1 },
        },
      },
    ]),
    Complaint.aggregate([
      {
        $match: {
          ...matchStage,
          feedbackRating: { $ne: null },
        },
      },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$feedbackRating' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const statusCounts = Object.fromEntries(COMPLAINT_STATUSES.map((s) => [s, 0]));
  let total = 0;
  for (const row of statusAgg) {
    statusCounts[row._id] = row.count;
    total += row.count;
  }

  const categoryMap = new Map(categoryAgg.map((r) => [r._id, r.count]));
  const categoryBreakdown = COMPLAINT_CATEGORIES.map((name) => ({
    name,
    count: categoryMap.get(name) || 0,
  }));

  const priorityMap = new Map(priorityAgg.map((r) => [r._id, r.count]));
  const priorityBreakdown = COMPLAINT_PRIORITIES.map((name) => ({
    name,
    count: priorityMap.get(name) || 0,
  }));

  const statusBreakdown = COMPLAINT_STATUSES.map((name) => ({
    name,
    value: statusCounts[name] || 0,
  }));

  return {
    summary: {
      total,
      pending: statusCounts.Pending,
      assigned: statusCounts.Assigned,
      inProgress: statusCounts['In Progress'],
      resolved: statusCounts.Resolved,
      cancelled: statusCounts.Cancelled,
      avgResolutionHours: avgResolutionAgg[0]
        ? Number(avgResolutionAgg[0].avgHours.toFixed(1))
        : null,
      resolvedWithTimestamp: avgResolutionAgg[0]?.count || 0,
      avgRating: avgRatingAgg[0]
        ? Number(avgRatingAgg[0].avgRating.toFixed(1))
        : null,
      feedbackCount: avgRatingAgg[0]?.count || 0,
    },
    charts: {
      statusBreakdown,
      categoryBreakdown,
      priorityBreakdown,
      monthlyTrends: fillMonthlySeries(monthlyAgg, 6),
    },
  };
}

/**
 * GET /api/admin/dashboard
 */
async function getAdminDashboard(_req, res, next) {
  try {
    const [
      analytics,
      totalTechnicians,
      activeTechnicians,
      totalUsers,
      recentComplaints,
      techWorkloadAgg,
    ] = await Promise.all([
      computeAnalytics({}),
      User.countDocuments({ role: ROLES.TECHNICIAN }),
      User.countDocuments({ role: ROLES.TECHNICIAN, isActive: true }),
      User.countDocuments({ role: ROLES.USER }),
      Complaint.find({})
        .sort({ createdAt: -1 })
        .limit(6)
        .populate('createdBy', 'name email unit')
        .populate('assignedTo', 'name specialization'),
      Complaint.aggregate([
        { $match: { assignedTo: { $ne: null } } },
        {
          $group: {
            _id: '$assignedTo',
            active: {
              $sum: {
                $cond: [{ $in: ['$status', ['Assigned', 'In Progress']] }, 1, 0],
              },
            },
            resolved: {
              $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
            },
          },
        },
      ]),
    ]);

    const technicians = await User.find({ role: ROLES.TECHNICIAN })
      .select('name specialization isActive')
      .limit(10);
    const workloadMap = new Map(techWorkloadAgg.map((t) => [t._id.toString(), t]));

    const technicianWorkload = technicians.map((tech) => {
      const stats = workloadMap.get(tech._id.toString()) || { active: 0, resolved: 0 };
      return {
        _id: tech._id,
        name: tech.name,
        specialization: tech.specialization || 'General',
        isActive: tech.isActive,
        active: stats.active,
        resolved: stats.resolved,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        summary: {
          ...analytics.summary,
          totalTechnicians,
          activeTechnicians,
          totalUsers,
        },
        charts: analytics.charts,
        recentComplaints,
        technicianWorkload,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/complaints
 */
async function getAllComplaints(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = buildComplaintFilter(req.query);
    const sort = parseSort(req.query.sort);

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'name email phone unit')
        .populate('assignedTo', 'name email phone specialization isActive'),
      Complaint.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: {
        complaints,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/admin/complaints/:id/assign
 * Assigns or reassigns an active technician.
 * Transitions Pending -> Assigned automatically.
 */
async function assignTechnician(req, res, next) {
  try {
    const { technicianId, note } = req.body;

    const [complaint, technician] = await Promise.all([
      Complaint.findById(req.params.id),
      User.findById(technicianId),
    ]);

    if (!complaint) {
      throw new ApiError(404, 'Complaint not found.');
    }

    if (['Resolved', 'Cancelled'].includes(complaint.status)) {
      throw new ApiError(
        400,
        `Cannot assign a technician to a ${complaint.status} complaint.`
      );
    }

    if (!technician || technician.role !== ROLES.TECHNICIAN) {
      throw new ApiError(404, 'Technician account not found.');
    }

    if (!technician.isActive) {
      throw new ApiError(
        400,
        'Cannot assign work to a deactivated technician. Activate the account first.'
      );
    }

    const oldStatus = complaint.status;
    const isReassignment =
      complaint.assignedTo && complaint.assignedTo.toString() !== technician._id.toString();

    complaint.assignedTo = technician._id;
    if (complaint.status === 'Pending') {
      complaint.status = 'Assigned';
    }
    await complaint.save();

    await logActivity({
      complaintId: complaint._id,
      updatedBy: req.user._id,
      action: isReassignment
        ? ACTIVITY_ACTIONS.TECHNICIAN_REASSIGNED
        : ACTIVITY_ACTIONS.TECHNICIAN_ASSIGNED,
      oldStatus,
      newStatus: complaint.status,
      note:
        note ||
        `${isReassignment ? 'Reassigned' : 'Assigned'} to ${technician.name}${
          technician.specialization ? ` (${technician.specialization})` : ''
        }.`,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('createdBy', 'name email phone unit')
      .populate('assignedTo', 'name email phone specialization isActive');

    res.status(200).json({
      success: true,
      message: `Complaint ${isReassignment ? 'reassigned' : 'assigned'} to ${technician.name}.`,
      data: { complaint: populated },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/admin/complaints/:id/priority
 */
async function updatePriority(req, res, next) {
  try {
    const { priority, note } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      throw new ApiError(404, 'Complaint not found.');
    }

    if (['Resolved', 'Cancelled'].includes(complaint.status)) {
      throw new ApiError(
        400,
        `Cannot change priority of a ${complaint.status} complaint.`
      );
    }

    const oldPriority = complaint.priority;
    if (oldPriority === priority) {
      return res.status(200).json({
        success: true,
        message: 'Priority is unchanged.',
        data: { complaint },
      });
    }

    complaint.priority = priority;
    await complaint.save();

    await logActivity({
      complaintId: complaint._id,
      updatedBy: req.user._id,
      action: ACTIVITY_ACTIONS.PRIORITY_UPDATED,
      oldStatus: complaint.status,
      newStatus: complaint.status,
      note: note || `Priority changed from ${oldPriority} to ${priority}.`,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('createdBy', 'name email phone unit')
      .populate('assignedTo', 'name email phone specialization isActive');

    res.status(200).json({
      success: true,
      message: `Priority updated to ${priority}.`,
      data: { complaint: populated },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/admin/complaints/:id/status
 * Allows admin to advance workflow status while enforcing ALLOWED_STATUS_TRANSITIONS.
 */
async function updateComplaintStatus(req, res, next) {
  try {
    const { status, resolutionNotes, note } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      throw new ApiError(404, 'Complaint not found.');
    }

    const oldStatus = complaint.status;
    if (oldStatus === status) {
      return res.status(200).json({
        success: true,
        message: 'Status is already set to this value.',
        data: { complaint },
      });
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[oldStatus] || [];
    if (!allowedNext.includes(status)) {
      throw new ApiError(
        400,
        `Invalid status transition from "${oldStatus}" to "${status}". Allowed next status: ${
          allowedNext.length ? allowedNext.join(', ') : 'none (terminal state)'
        }.`
      );
    }

    if (status === 'Assigned' && !complaint.assignedTo) {
      throw new ApiError(
        400,
        'Assign a technician before setting status to Assigned.'
      );
    }

    if (status === 'Resolved') {
      const notes = (resolutionNotes || '').trim();
      if (!notes && !complaint.resolutionNotes) {
        throw new ApiError(
          400,
          'Resolution notes are required when marking a complaint as Resolved.'
        );
      }
      if (notes) complaint.resolutionNotes = notes;
      complaint.resolvedAt = new Date();
    }

    if (status === 'Cancelled') {
      complaint.cancelledAt = new Date();
    }

    complaint.status = status;
    await complaint.save();

    await logActivity({
      complaintId: complaint._id,
      updatedBy: req.user._id,
      action:
        status === 'Cancelled'
          ? ACTIVITY_ACTIONS.COMPLAINT_CANCELLED
          : ACTIVITY_ACTIONS.STATUS_UPDATED,
      oldStatus,
      newStatus: status,
      note:
        note ||
        resolutionNotes ||
        `Status updated from ${oldStatus} to ${status} by administrator.`,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('createdBy', 'name email phone unit')
      .populate('assignedTo', 'name email phone specialization isActive');

    res.status(200).json({
      success: true,
      message: `Complaint status updated to ${status}.`,
      data: { complaint: populated },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/users
 */
async function getUsers(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { role: ROLES.USER };

    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { unit: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    const userIds = users.map((u) => u._id);
    const complaintCounts = await Complaint.aggregate([
      { $match: { createdBy: { $in: userIds } } },
      {
        $group: {
          _id: '$createdBy',
          total: { $sum: 1 },
          pending: { $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] } },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
        },
      },
    ]);

    const countMap = new Map(complaintCounts.map((c) => [c._id.toString(), c]));
    const enriched = users.map((u) => {
      const stats = countMap.get(u._id.toString()) || {
        total: 0,
        pending: 0,
        resolved: 0,
      };
      return {
        ...u.toJSON(),
        complaintStats: {
          total: stats.total,
          pending: stats.pending,
          resolved: stats.resolved,
        },
      };
    });

    res.status(200).json({
      success: true,
      data: {
        users: enriched,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/users/:id/complaints
 */
async function getUserComplaints(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      throw new ApiError(404, 'User not found.');
    }

    const complaints = await Complaint.find({ createdBy: user._id })
      .sort({ createdAt: -1 })
      .populate('assignedTo', 'name email specialization');

    res.status(200).json({
      success: true,
      data: {
        user: user.toJSON(),
        complaints,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/technicians
 */
async function getTechnicians(req, res, next) {
  try {
    const filter = { role: ROLES.TECHNICIAN };
    if (req.query.activeOnly === 'true') {
      filter.isActive = true;
    }
    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [{ name: regex }, { email: regex }, { specialization: regex }];
    }

    const technicians = await User.find(filter).sort({ createdAt: -1 });
    const techIds = technicians.map((t) => t._id);

    const workloadAgg = await Complaint.aggregate([
      { $match: { assignedTo: { $in: techIds } } },
      {
        $group: {
          _id: '$assignedTo',
          total: { $sum: 1 },
          assigned: { $sum: { $cond: [{ $eq: ['$status', 'Assigned'] }, 1, 0] } },
          inProgress: {
            $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
          },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
          avgRating: { $avg: '$feedbackRating' },
        },
      },
    ]);

    const workloadMap = new Map(workloadAgg.map((w) => [w._id.toString(), w]));
    const enriched = technicians.map((tech) => {
      const w = workloadMap.get(tech._id.toString()) || {
        total: 0,
        assigned: 0,
        inProgress: 0,
        resolved: 0,
        avgRating: null,
      };
      return {
        ...tech.toJSON(),
        workload: {
          total: w.total,
          assigned: w.assigned,
          inProgress: w.inProgress,
          active: w.assigned + w.inProgress,
          resolved: w.resolved,
          avgRating: w.avgRating ? Number(w.avgRating.toFixed(1)) : null,
        },
      };
    });

    res.status(200).json({
      success: true,
      data: { technicians: enriched },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/admin/technicians
 * Protected admin endpoint to create technician accounts.
 */
async function createTechnician(req, res, next) {
  try {
    const { name, email, password, specialization, phone } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new ApiError(409, 'A user with this email address already exists.');
    }

    const technician = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: ROLES.TECHNICIAN,
      specialization: specialization || 'General Maintenance',
      phone: phone || '',
      isActive: true,
    });

    res.status(201).json({
      success: true,
      message: 'Technician account created successfully.',
      data: {
        technician: {
          ...technician.toJSON(),
          workload: {
            total: 0,
            assigned: 0,
            inProgress: 0,
            active: 0,
            resolved: 0,
            avgRating: null,
          },
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/admin/technicians/:id/status
 */
async function updateTechnicianStatus(req, res, next) {
  try {
    const { isActive } = req.body;
    const technician = await User.findOne({
      _id: req.params.id,
      role: ROLES.TECHNICIAN,
    });

    if (!technician) {
      throw new ApiError(404, 'Technician not found.');
    }

    technician.isActive = Boolean(isActive);
    await technician.save();

    res.status(200).json({
      success: true,
      message: `Technician account ${technician.isActive ? 'activated' : 'deactivated'} successfully.`,
      data: { technician: technician.toJSON() },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/reports
 */
async function getReports(req, res, next) {
  try {
    const matchStage = buildComplaintFilter(req.query);
    delete matchStage.$or; // Reports use date/category/status/priority filters

    const analytics = await computeAnalytics(matchStage);

    const techPerformance = await Complaint.aggregate([
      { $match: { ...matchStage, assignedTo: { $ne: null } } },
      {
        $group: {
          _id: '$assignedTo',
          totalAssigned: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] } },
          inProgress: {
            $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
          },
          avgRating: { $avg: '$feedbackRating' },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'technician',
        },
      },
      { $unwind: '$technician' },
      {
        $project: {
          _id: 1,
          name: '$technician.name',
          specialization: '$technician.specialization',
          isActive: '$technician.isActive',
          totalAssigned: 1,
          resolved: 1,
          inProgress: 1,
          avgRating: { $round: ['$avgRating', 1] },
        },
      },
      { $sort: { resolved: -1 } },
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...analytics,
        technicianPerformance: techPerformance,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/admin/reports/export
 * Streams filtered complaint records as a CSV download.
 */
async function exportReportsCsv(req, res, next) {
  try {
    const filter = buildComplaintFilter(req.query);
    const complaints = await Complaint.find(filter)
      .sort({ createdAt: -1 })
      .populate('createdBy', 'name email unit')
      .populate('assignedTo', 'name email specialization');

    const headers = [
      'Ticket ID',
      'Title',
      'Category',
      'Priority',
      'Status',
      'Location',
      'Resident Name',
      'Resident Email',
      'Technician',
      'Created At',
      'Resolved At',
      'Rating',
      'Resolution Notes',
    ];

    const rows = complaints.map((c) =>
      toCsvRow([
        c.ticketId,
        c.title,
        c.category,
        c.priority,
        c.status,
        c.location,
        c.createdBy?.name || '',
        c.createdBy?.email || '',
        c.assignedTo?.name || 'Unassigned',
        c.createdAt ? new Date(c.createdAt).toISOString() : '',
        c.resolvedAt ? new Date(c.resolvedAt).toISOString() : '',
        c.feedbackRating ?? '',
        c.resolutionNotes || '',
      ])
    );

    const csvContent = [toCsvRow(headers), ...rows].join('\r\n');
    const filename = `fixmate-complaints-${new Date().toISOString().slice(0, 10)}.csv`;

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAdminDashboard,
  getAllComplaints,
  assignTechnician,
  updatePriority,
  updateComplaintStatus,
  getUsers,
  getUserComplaints,
  getTechnicians,
  createTechnician,
  updateTechnicianStatus,
  getReports,
  exportReportsCsv,
};
