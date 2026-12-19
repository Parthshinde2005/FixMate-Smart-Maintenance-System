const mongoose = require('mongoose');
const Complaint = require('../models/Complaint');
const Activity = require('../models/Activity');
const ApiError = require('../utils/apiError');
const generateTicketId = require('../utils/generateTicketId');
const logActivity = require('../utils/logActivity');
const {
  ROLES,
  COMPLAINT_STATUSES,
  COMPLAINT_CATEGORIES,
  ACTIVITY_ACTIONS,
} = require('../utils/constants');
const {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} = require('../config/cloudinary');
const {
  parsePagination,
  buildComplaintFilter,
  parseSort,
  fillMonthlySeries,
} = require('../utils/queryHelpers');

function canViewComplaint(complaint, user) {
  if (user.role === ROLES.ADMIN) return true;
  if (user.role === ROLES.USER) {
    return complaint.createdBy && complaint.createdBy._id
      ? complaint.createdBy._id.toString() === user._id.toString()
      : complaint.createdBy.toString() === user._id.toString();
  }
  if (user.role === ROLES.TECHNICIAN) {
    if (!complaint.assignedTo) return false;
    const assignedId = complaint.assignedTo._id
      ? complaint.assignedTo._id.toString()
      : complaint.assignedTo.toString();
    return assignedId === user._id.toString();
  }
  return false;
}

/**
 * POST /api/complaints
 * Creates a new complaint (optionally with an image uploaded to Cloudinary).
 */
async function createComplaint(req, res, next) {
  try {
    const { title, description, category, location, priority } = req.body;

    let imageUrl = null;
    let imagePublicId = null;

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer);
      imageUrl = uploaded.url;
      imagePublicId = uploaded.publicId;
    }

    const ticketId = await generateTicketId();

    const complaint = await Complaint.create({
      ticketId,
      title,
      description,
      category,
      location,
      priority: priority || 'Medium',
      status: 'Pending', // Always starts as Pending
      imageUrl,
      imagePublicId,
      createdBy: req.user._id, // Never trust userId from request body
    });

    await logActivity({
      complaintId: complaint._id,
      updatedBy: req.user._id,
      action: ACTIVITY_ACTIONS.COMPLAINT_CREATED,
      oldStatus: null,
      newStatus: 'Pending',
      note: `Complaint submitted with priority ${complaint.priority}.`,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('createdBy', 'name email phone unit role')
      .populate('assignedTo', 'name email phone specialization');

    res.status(201).json({
      success: true,
      message: `Complaint submitted successfully. Ticket ID: ${ticketId}`,
      data: { complaint: populated },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/complaints/dashboard
 * User dashboard summary and real MongoDB chart aggregations.
 */
async function getUserDashboard(req, res, next) {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const [
      statusAgg,
      categoryAgg,
      monthlyAgg,
      recentComplaints,
    ] = await Promise.all([
      Complaint.aggregate([
        { $match: { createdBy: userId } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Complaint.aggregate([
        { $match: { createdBy: userId } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Complaint.aggregate([
        { $match: { createdBy: userId, createdAt: { $gte: sixMonthsAgo } } },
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
      Complaint.find({ createdBy: userId })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('assignedTo', 'name specialization'),
    ]);

    const statusCounts = Object.fromEntries(COMPLAINT_STATUSES.map((s) => [s, 0]));
    let total = 0;
    for (const row of statusAgg) {
      statusCounts[row._id] = row.count;
      total += row.count;
    }

    const statusBreakdown = COMPLAINT_STATUSES.map((status) => ({
      name: status,
      value: statusCounts[status] || 0,
    }));

    const categoryMap = new Map(categoryAgg.map((r) => [r._id, r.count]));
    const categoryBreakdown = COMPLAINT_CATEGORIES.map((category) => ({
      name: category,
      count: categoryMap.get(category) || 0,
    })).filter((item) => item.count > 0);

    res.status(200).json({
      success: true,
      data: {
        summary: {
          total,
          pending: statusCounts.Pending,
          assigned: statusCounts.Assigned,
          inProgress: statusCounts['In Progress'],
          resolved: statusCounts.Resolved,
          cancelled: statusCounts.Cancelled,
        },
        charts: {
          statusBreakdown,
          categoryBreakdown,
          monthlyTrends: fillMonthlySeries(monthlyAgg, 6),
        },
        recentComplaints,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/complaints
 * Returns paginated complaints scoped to the logged-in user (or all for admin).
 */
async function getComplaints(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const baseFilter = {};

    if (req.user.role === ROLES.USER) {
      baseFilter.createdBy = req.user._id;
    } else if (req.user.role === ROLES.TECHNICIAN) {
      baseFilter.assignedTo = req.user._id;
    }

    const filter = buildComplaintFilter(req.query, baseFilter);
    const sort = parseSort(req.query.sort);

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .populate('createdBy', 'name email phone unit')
        .populate('assignedTo', 'name email phone specialization'),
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
 * GET /api/complaints/:id
 */
async function getComplaintById(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('createdBy', 'name email phone unit role')
      .populate('assignedTo', 'name email phone specialization isActive');

    if (!complaint) {
      throw new ApiError(404, 'Complaint not found.');
    }

    if (!canViewComplaint(complaint, req.user)) {
      throw new ApiError(403, 'You are not authorized to view this complaint.');
    }

    const history = await Activity.find({ complaintId: complaint._id })
      .sort({ createdAt: -1 })
      .populate('updatedBy', 'name email role');

    res.status(200).json({
      success: true,
      data: { complaint, history },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * PATCH /api/complaints/:id/cancel
 * Resident can cancel own Pending/Assigned complaint; Admin can cancel any active complaint.
 */
async function cancelComplaint(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      throw new ApiError(404, 'Complaint not found.');
    }

    const isOwner = complaint.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ApiError(403, 'You are not authorized to cancel this complaint.');
    }

    if (complaint.status === 'Resolved') {
      throw new ApiError(400, 'Resolved complaints cannot be cancelled.');
    }

    if (complaint.status === 'Cancelled') {
      throw new ApiError(400, 'This complaint is already cancelled.');
    }

    if (isOwner && !isAdmin && complaint.status === 'In Progress') {
      throw new ApiError(
        400,
        'Complaints currently In Progress cannot be cancelled by residents. Please contact an administrator.'
      );
    }

    const oldStatus = complaint.status;
    complaint.status = 'Cancelled';
    complaint.cancelledAt = new Date();
    await complaint.save();

    await logActivity({
      complaintId: complaint._id,
      updatedBy: req.user._id,
      action: ACTIVITY_ACTIONS.COMPLAINT_CANCELLED,
      oldStatus,
      newStatus: 'Cancelled',
      note: req.body.reason || 'Complaint cancelled.',
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('createdBy', 'name email phone unit')
      .populate('assignedTo', 'name email phone specialization');

    res.status(200).json({
      success: true,
      message: 'Complaint cancelled successfully.',
      data: { complaint: populated },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/complaints/:id
 * Residents may delete only their own Pending or Cancelled complaints.
 * Admins may delete any complaint.
 */
async function deleteComplaint(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      throw new ApiError(404, 'Complaint not found.');
    }

    const isOwner = complaint.createdBy.toString() === req.user._id.toString();
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isOwner && !isAdmin) {
      throw new ApiError(403, 'You are not authorized to delete this complaint.');
    }

    if (!isAdmin && !['Pending', 'Cancelled'].includes(complaint.status)) {
      throw new ApiError(
        400,
        'Only Pending or Cancelled complaints can be deleted. Cancel the complaint first if eligible.'
      );
    }

    const publicId = complaint.imagePublicId;
    await Promise.all([
      Activity.deleteMany({ complaintId: complaint._id }),
      complaint.deleteOne(),
    ]);

    if (publicId) {
      await deleteFromCloudinary(publicId);
    }

    res.status(200).json({
      success: true,
      message: 'Complaint deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/complaints/:id/feedback
 * Only the complaint creator may submit feedback, and only after resolution.
 */
async function submitFeedback(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      throw new ApiError(404, 'Complaint not found.');
    }

    if (complaint.createdBy.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Only the resident who raised this complaint can submit feedback.');
    }

    if (complaint.status !== 'Resolved') {
      throw new ApiError(400, 'Feedback can only be submitted after the complaint is Resolved.');
    }

    if (complaint.feedbackRating !== null) {
      throw new ApiError(409, 'Feedback has already been submitted for this complaint.');
    }

    const rating = Number(req.body.rating);
    const comment = req.body.comment ? req.body.comment.trim() : '';

    complaint.feedbackRating = rating;
    complaint.feedbackComment = comment;
    complaint.feedbackSubmittedAt = new Date();
    await complaint.save();

    await logActivity({
      complaintId: complaint._id,
      updatedBy: req.user._id,
      action: ACTIVITY_ACTIONS.FEEDBACK_SUBMITTED,
      oldStatus: 'Resolved',
      newStatus: 'Resolved',
      note: `Rated ${rating}/5${comment ? ` — "${comment}"` : ''}`,
    });

    res.status(200).json({
      success: true,
      message: 'Thank you for your feedback!',
      data: { complaint },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/complaints/:id/history
 */
async function getComplaintHistory(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id).select(
      'createdBy assignedTo ticketId'
    );
    if (!complaint) {
      throw new ApiError(404, 'Complaint not found.');
    }

    if (!canViewComplaint(complaint, req.user)) {
      throw new ApiError(403, 'You are not authorized to view this complaint history.');
    }

    const history = await Activity.find({ complaintId: complaint._id })
      .sort({ createdAt: -1 })
      .populate('updatedBy', 'name email role');

    res.status(200).json({
      success: true,
      data: {
        ticketId: complaint.ticketId,
        history,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createComplaint,
  getUserDashboard,
  getComplaints,
  getComplaintById,
  cancelComplaint,
  deleteComplaint,
  submitFeedback,
  getComplaintHistory,
};
