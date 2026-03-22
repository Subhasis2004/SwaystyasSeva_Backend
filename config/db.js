const mongoose = require('mongoose');

const MAX_RETRIES = 5;
let retryCount = 0;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/medicore_hms';

  mongoose.connection.on('connected', () => {
    console.log('✅ MongoDB connected:', uri);
    retryCount = 0;
  });

  mongoose.connection.on('error', (err) => {
    console.error('❌ MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('⚠️  MongoDB disconnected. Attempting reconnect...');
    if (retryCount < MAX_RETRIES) {
      retryCount++;
      const delay = Math.min(1000 * Math.pow(2, retryCount), 30000);
      setTimeout(connectDB, delay);
    } else {
      console.error('❌ Max MongoDB reconnect attempts reached.');
    }
  });

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
  } catch (err) {
    console.error('❌ Initial MongoDB connection failed:', err.message);
    if (retryCount < MAX_RETRIES) {
      retryCount++;
      const delay = Math.min(1000 * Math.pow(2, retryCount), 30000);
      console.log(`Retrying in ${delay / 1000}s... (attempt ${retryCount}/${MAX_RETRIES})`);
      setTimeout(connectDB, delay);
    } else {
      process.exit(1);
    }
  }
};

module.exports = connectDB;
