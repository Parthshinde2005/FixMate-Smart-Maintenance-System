function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parsePagination(query) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function buildComplaintFilter(query, baseFilter = {}) {
  const filter = { ...baseFilter };

  if (query.status && query.status !== 'All') {
    filter.status = query.status;
  }

  if (query.category && query.category !== 'All') {
    filter.category = query.category;
  }

  if (query.priority && query.priority !== 'All') {
    filter.priority = query.priority;
  }

  if (query.assignedTo === 'unassigned') {
    filter.assignedTo = null;
  } else if (query.assignedTo && /^[a-f\d]{24}$/i.test(query.assignedTo)) {
    filter.assignedTo = query.assignedTo;
  }

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) {
      const start = new Date(query.startDate);
      if (!Number.isNaN(start.getTime())) {
        filter.createdAt.$gte = start;
      }
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      if (!Number.isNaN(end.getTime())) {
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }
    if (Object.keys(filter.createdAt).length === 0) {
      delete filter.createdAt;
    }
  }

  if (query.search && query.search.trim()) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { ticketId: regex },
      { title: regex },
      { description: regex },
      { location: regex },
    ];
  }

  return filter;
}

function parseSort(sortParam) {
  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    priority_desc: { priority: -1, createdAt: -1 },
    updated: { updatedAt: -1 },
  };
  return sortMap[sortParam] || sortMap.newest;
}

/**
 * Generates an ordered array of the last N months (YYYY-MM) with zero defaults
 * so charts always render a continuous timeline even when some months have no data.
 */
function fillMonthlySeries(rawBuckets, monthsCount = 6) {
  const monthNames = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const bucketMap = new Map(
    rawBuckets.map((item) => [`${item._id.year}-${item._id.month}`, item])
  );

  const now = new Date();
  const series = [];

  for (let i = monthsCount - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const key = `${year}-${month}`;
    const entry = bucketMap.get(key);

    series.push({
      month: `${monthNames[month - 1]} ${String(year).slice(-2)}`,
      key,
      total: entry ? entry.total : 0,
      resolved: entry ? entry.resolved : 0,
      pending: entry ? entry.pending : 0,
    });
  }

  return series;
}

module.exports = {
  escapeRegex,
  parsePagination,
  buildComplaintFilter,
  parseSort,
  fillMonthlySeries,
};
