const ROLES = Object.freeze({
  USER: 'user',
  ADMIN: 'admin',
  TECHNICIAN: 'technician',
});

const COMPLAINT_CATEGORIES = Object.freeze([
  'Electrical',
  'Plumbing',
  'Internet / Wi-Fi',
  'Cleaning',
  'Furniture',
  'Security',
  'Other',
]);

const COMPLAINT_PRIORITIES = Object.freeze(['Low', 'Medium', 'High', 'Urgent']);

const COMPLAINT_STATUSES = Object.freeze([
  'Pending',
  'Assigned',
  'In Progress',
  'Resolved',
  'Cancelled',
]);

/**
 * Valid workflow state transitions.
 * Enforces: Pending -> Assigned -> In Progress -> Resolved (+ Cancelled where appropriate).
 */
const ALLOWED_STATUS_TRANSITIONS = Object.freeze({
  Pending: ['Assigned', 'Cancelled'],
  Assigned: ['In Progress', 'Cancelled'],
  'In Progress': ['Resolved', 'Cancelled'],
  Resolved: [],
  Cancelled: [],
});

const ACTIVITY_ACTIONS = Object.freeze({
  COMPLAINT_CREATED: 'COMPLAINT_CREATED',
  TECHNICIAN_ASSIGNED: 'TECHNICIAN_ASSIGNED',
  TECHNICIAN_REASSIGNED: 'TECHNICIAN_REASSIGNED',
  STATUS_UPDATED: 'STATUS_UPDATED',
  PRIORITY_UPDATED: 'PRIORITY_UPDATED',
  WORK_NOTE_ADDED: 'WORK_NOTE_ADDED',
  COMPLAINT_CANCELLED: 'COMPLAINT_CANCELLED',
  FEEDBACK_SUBMITTED: 'FEEDBACK_SUBMITTED',
});

module.exports = {
  ROLES,
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
  ALLOWED_STATUS_TRANSITIONS,
  ACTIVITY_ACTIONS,
};
