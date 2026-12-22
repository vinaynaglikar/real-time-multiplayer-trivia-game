const mongoose = require("mongoose");

let memoryServer = null;

// Connects to MONGO_URI. In development, if no local MongoDB instance is reachable,
// falls back to an embedded mongodb-memory-server and seeds default topics, questions,
// and the admin account so the app runs out of the box.
const connectDB = async () => {
  const isDev = (process.env.NODE_ENV || "development") !== "production";
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: isDev ? 3000 : 30000,
      socketTimeoutMS: 45000,
      family: 4,
      retryWrites: true,
    });
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    if (!isDev) {
      console.error(`MongoDB connection error: ${error.message}`);
      process.exit(1);
    }

    console.warn(`Local MongoDB unreachable (${error.message}). Starting in-memory MongoDB for development...`);
    try {
      const { MongoMemoryServer } = require("mongodb-memory-server");
      memoryServer = await MongoMemoryServer.create();
      const memUri = memoryServer.getUri("triviaclash");
      const conn = await mongoose.connect(memUri);
      console.log(`In-memory MongoDB connected: ${conn.connection.host}`);
      const { seedData } = require("../seed/seedQuestions");
      await seedData();
    } catch (memError) {
      console.error(`In-memory MongoDB failed: ${memError.message}`);
      process.exit(1);
    }
  }
};

module.exports = connectDB;
