var mongoose = require("mongoose");

const connectDB = async () => {
  const dbURI = await process.env.MONGODB_URI;
  if (!dbURI) {
    console.error("MongoDB connection string is not defined.");
    process.exit(1);
  }
  try {
    await mongoose.connect(dbURI);
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
    process.exit(1);
  }
};

module.exports = connectDB;
