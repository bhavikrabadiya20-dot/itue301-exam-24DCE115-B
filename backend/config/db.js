const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the MONGO_URI environment variable.
 * Exits the process if the connection fails, because the API cannot work without a database.
 */
async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('[DB] MONGO_URI is not set. Copy .env.example to .env and fill it in.');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`[DB] MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);

    // Make sure the schema indexes (including the unique slot index) exist before we serve traffic.
    await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
    console.log('[DB] Indexes synchronised');
    return conn;
  } catch (err) {
    console.error(`[DB] Connection failed: ${err.message}`);
    process.exit(1);
  }
}

module.exports = connectDB;
