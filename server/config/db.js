import mongoose from "mongoose";

export async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/storage-app");
    console.log("Database connected");
  } catch (err) {
    console.log("Database connection error:", err);
    process.exit(1);
  }
}
