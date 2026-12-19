const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the configured MONGODB_URI.
 * Works with both local MongoDB instances and MongoDB Atlas.
 */
async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI is not defined in environment variables.');
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(mongoUri, {
    autoIndex: process.env.NODE_ENV !== 'production',
  });

  if (process.env.NODE_ENV !== 'test') {
    console.log(`[DB] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  }

  return conn;
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
