const mongoose = require("mongoose");

// Connects to MongoDB Atlas (or any Mongo instance) using the URI in .env.
// Exits the process on failure so bad DB config is caught immediately at startup
// instead of failing silently on the first query later.
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
  serverSelectionTimeoutMS: 30000,
  socketTimeoutMS: 45000,
  family: 4,
  retryWrites: true,
});
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
