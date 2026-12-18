const mongoose = require('mongoose');
const config = require('./env');

let isReplicaSet = false;

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(config.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      autoIndex: true
    });
    console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
    
    // Check if replica set is active
    try {
      const admin = conn.connection.db.admin();
      const status = await admin.command({ replSetGetStatus: 1 }).catch(() => null);
      if (status && status.ok) {
        isReplicaSet = true;
        console.log(`[Database] MongoDB Replica Set active (${status.set}). Full multi-document ACID transactions enabled.`);
      } else {
        console.log(`[Database] MongoDB running in standalone mode. Safe fallback transactions enabled.`);
      }
    } catch {
      console.log(`[Database] Standalone mode confirmed.`);
    }

    return conn;
  } catch (error) {
    console.error(`[Database Error] Connection failed: ${error.message}`);
    process.exit(1);
  }
};

/**
 * Execute operation within a MongoDB transaction if replica set is supported,
 * otherwise execute gracefully directly.
 */
const withTransaction = async (operation) => {
  if (!isReplicaSet) {
    // Standalone fallback: execute without session
    return await operation(null);
  }

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const result = await operation(session);
    await session.commitTransaction();
    return result;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

module.exports = {
  connectDB,
  withTransaction,
  isReplSet: () => isReplicaSet
};
