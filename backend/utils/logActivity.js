const Activity = require('../models/Activity');

async function logActivity({
  complaintId,
  updatedBy,
  action,
  oldStatus = null,
  newStatus = null,
  note = '',
}) {
  return Activity.create({
    complaintId,
    updatedBy,
    action,
    oldStatus,
    newStatus,
    note,
  });
}

module.exports = logActivity;
