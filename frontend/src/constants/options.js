export const COMPLAINT_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Internet / Wi-Fi',
  'Cleaning',
  'Furniture',
  'Security',
  'Other',
];

export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

export const COMPLAINT_STATUSES = [
  'Pending',
  'Assigned',
  'In Progress',
  'Resolved',
  'Cancelled',
];

export const STATUS_COLORS = {
  Pending: '#f59e0b',
  Assigned: '#0ea5e9',
  'In Progress': '#7c3aed',
  Resolved: '#22c55e',
  Cancelled: '#94a3b8',
};

export const ROLE_HOME_PATHS = {
  user: '/dashboard',
  admin: '/admin',
  technician: '/technician',
};

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'FM';
}

export function extractErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.message === 'Network Error') {
    return 'Unable to reach the server. Check that the backend API is running.';
  }
  return fallback;
}
