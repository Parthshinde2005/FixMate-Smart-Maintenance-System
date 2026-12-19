const Counter = require('../models/Counter');

/**
 * Generates a unique, human-readable ticket ID in the format FM-YYYY-XXXX.
 * Uses MongoDB's atomic $inc via findOneAndUpdate so concurrent requests
 * never receive duplicate ticket numbers.
 */
async function generateTicketId() {
  const year = new Date().getFullYear();
  const counterKey = `complaint_${year}`;

  const counter = await Counter.findOneAndUpdate(
    { _id: counterKey },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  const sequence = String(counter.seq).padStart(4, '0');
  return `FM-${year}-${sequence}`;
}

module.exports = generateTicketId;
