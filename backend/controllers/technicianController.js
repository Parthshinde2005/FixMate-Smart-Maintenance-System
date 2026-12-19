const mongoose = require('mongoose');
const Complaint = require('../models/Complaint');
const ApiError = require('../utils/apiError');
const logActivity = require('../utils/logActivity');
const {
  ALLOWED_STATUS_TRANSITIONS,
  ACTIVITY_ACTIONS,
} = require('../utils/constants');
const {
  parsePagination,
  buildComplaintFilter,
  parseSort,
  fillMonthlySeries,
} = require('../utils/queryHelpers');

/**
 * GET /api/technician/dashboard
 */
async function getTechnicianDashboard(req, res, next) {
  try {
    const techId = new mongoose.Types.ObjectId(req.user._id);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [statusAgg, categoryAgg, monthlyAgg, ratingAgg, activeComplaints] =
      await Promise.all([
        Complaint.aggregate([
          { $match: { assignedTo: techId } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Complaint.aggregate([
          { $match: { assignedTo: techId } },
          { $group: { _id: '$category', count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ]),
        Complaint.aggregate([
          { $match: { assignedTo: techId, createdAt: { $gte: sixMonthsAgo } } },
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
                $sum: { $cond: [{ $eq: ['$status', 'Assigned'] }, 1, 0] },
              },
            },
          },
        ]),
        Complaint.aggregate([
          { $match: { assignedTo: techId, feedbackRating: { $ne: null } } },
          {
            $group: {
              _id: null,
              avgRating: { $avg: '$feedbackRating' },
              count: { $sum: 1 },
            },
          },
        ]),
        Complaint.find({
          assignedTo: techId,
          status: { $in: ['Assigned', 'In Progress'] },
        })
          .sort({ updatedAt: -1 })
          .limit(5)
          .populate('createdBy', 'name email phone unit'),
      ]);

    const counts = { Assigned: 0, 'In Progress': 0, Resolved: 0, Cancelled: 0 };
    let total = 0;
    for (const row of statusAgg) {
      counts[row._id] = row.count;
      total += row.count;
    }

    res.status(200).json({
      success: true,
      data: {
        summary: {
          total,
          assigned: counts.Assigned,
          inProgress: counts['In Progress'],
          resolved: counts.Resolved,
          activeWorkload: counts.Assigned + counts['In Progress'],
          avgRating: ratingAgg[0]
            ? Number(ratingAgg[0].avgRating.toFixed(1))
            : null,
          feedbackCount: ratingAgg[0]?.count || 0,
        },
        charts: {
          statusBreakdown: [
            { name: 'Assigned', value: counts.Assigned },
            { name: 'In Progress', value: counts['In Progress'] },
            { name: 'Resolved', value: counts.Resolved },
          ],
          categoryBreakdown: categoryAgg.map((r) => ({
            name: r._id,
            count: r.count,
          })),
          monthlyTrends: fillMonthlySeries(monthlyAgg, 6),
        },
        activeComplaints,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/technician/complaints
 * Strictly scoped to complaints assigned to the logged-in technician.
 */
async function getAssignedComplaints(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = buildComplaintFilter(req.query, { assignedTo: req.user._id });
    const sort = parseSort(req.query.sort);

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'name email phone unit'),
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
 * PATCH /api/technician/complaints/:id/status
 * Enforces technician ownership AND strict workflow transitions:
 * Assigned -> In Progress -> Resolved
 */
async function updateAssignedComplaintStatus(req, res, next) {
  try {
    const { status, resolutionNotes, note } = req.body;
    const complaint = await Complaint.findById(req.params.id);

    if (!complaint) {
      throw new ApiError(404, 'Complaint not found.');
    }

    if (
      !complaint.assignedTo ||
      complaint.assignedTo.toString() !== req.user._id.toString()
    ) {
      throw new ApiError(
        403,
        'You can only update complaints that are assigned to you.'
      );
    }

    const oldStatus = complaint.status;
    if (oldStatus === status) {
      return res.status(200).json({
        success: true,
        message: `Complaint is already marked as ${status}.`,
        data: { complaint },
      });
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[oldStatus] || [];
    if (!allowedNext.includes(status)) {
      throw new ApiError(
        400,
        `Invalid status transition from "${oldStatus}" to "${status}".`
      );
    }

    if (status === 'Resolved') {
      const cleanedNotes = (resolutionNotes || '').trim();
      if (!cleanedNotes || cleanedNotes.length < 5) {
        throw new ApiError(
          400,
          'Please provide resolution notes (at least 5 characters) when resolving a complaint.'
        );
      }
      complaint.resolutionNotes = cleanedNotes;
      complaint.resolvedAt = new Date();
    }

    complaint.status = status;
    await complaint.save();

    await logActivity({
      complaintId: complaint._id,
      updatedBy: req.user._id,
      action: ACTIVITY_ACTIONS.STATUS_UPDATED,
      oldStatus,
      newStatus: status,
      note:
        status === 'Resolved'
          ? complaint.resolutionNotes
          : note || `Work started — status changed from ${oldStatus} to ${status}.`,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('createdBy', 'name email phone unit')
      .populate('assignedTo', 'name email phone specialization');

    res.status(200).json({
      success: true,
      message: `Complaint marked as ${status}.`,
      data: { complaint: populated },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/technician/complaints/:id/notes
 * Adds a progress/work note to an assigned complaint's activity log.
 */
async function addWorkNote(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      throw new ApiError(404, 'Complaint not found.');
    }

    if (
      !complaint.assignedTo ||
      complaint.assignedTo.toString() !== req.user._id.toString()
    ) {
      throw new ApiError(
        403,
        'You can only add work notes to complaints assigned to you.'
      );
    }

    const activity = await logActivity({
      complaintId: complaint._id,
      updatedBy: req.user._id,
      action: ACTIVITY_ACTIONS.WORK_NOTE_ADDED,
      oldStatus: complaint.status,
      newStatus: complaint.status,
      note: req.body.note.trim(),
    });

    const populated = await activity.populate('updatedBy', 'name email role');

    res.status(201).json({
      success: true,
      message: 'Work note added to complaint history.',
      data: { activity: populated },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getTechnicianDashboard,
  getAssignedComplaints,
  updateAssignedComplaintStatus,
  addWorkNote,
};
