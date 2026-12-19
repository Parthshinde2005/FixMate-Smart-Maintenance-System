const mongoose = require('mongoose');

/**
 * Atomic sequence counter used to generate unique human-readable ticket IDs
 * (e.g. FM-2026-0001) safely under concurrent requests.
 */
const counterSchema = new mongoose.Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    seq: {
      type: Number,
      default: 0,
    },
  },
  { versionKey: false }
);

module.exports = mongoose.model('Counter', counterSchema);
