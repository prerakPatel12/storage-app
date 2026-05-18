import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./db.js";

await connectDB();
const client = mongoose.connection.getClient();

try {
  const db = mongoose.connection.db;
  const command = "collMod";

  
  await db.command({
    [command]: "users",
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: ["_id", "name", "email", "rootDirId"],
        properties: {
          _id: { bsonType: "objectId" },
          name: { bsonType: "string", minLength: 3 },
          email: { bsonType: "string", pattern: "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+.[a-zA-Z]{2,}$" },
          password: { bsonType: "string", minLength: 4 },
          rootDirId: { bsonType: "objectId" },
          picture: { bsonType: "string" },
          role: { enum: ["Owner", "Admin", "Manager", "User"] },
          deleted: { bsonType: "bool" },
          __v: { bsonType: "int" },
        },
        additionalProperties: false,
      },
    },
    validationAction: "error",
    validationLevel: "strict",
  });

  
  await db.command({
    [command]: "directories",
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: ["_id", "name", "userId", "parentDirId"],
        properties: {
          _id: { bsonType: "objectId" },
          name: { bsonType: "string" },
          userId: { bsonType: "objectId" },
          parentDirId: { bsonType: ["objectId", "null"] },
          __v: { bsonType: "int" },
        },
        additionalProperties: false,
      },
    },
    validationAction: "error",
    validationLevel: "strict",
  });

  
  await db.command({
    [command]: "files",
    validator: {
      $jsonSchema: {
        bsonType: "object",
        required: ["_id", "name", "extension", "userId", "parentDirId"],
        properties: {
          _id: { bsonType: "objectId" },
          name: { bsonType: "string" },
          extension: { bsonType: "string" },
          userId: { bsonType: "objectId" },
          parentDirId: { bsonType: "objectId" },
          size: { bsonType: "number" },
          mimeType: { bsonType: "string" },
          aiSummary: { bsonType: ["string", "null"] },
          aiTags: { bsonType: "array" },
          aiSuggestedName: { bsonType: ["string", "null"] },
          aiNotes: { bsonType: "object" },
          transcription: { bsonType: ["string", "null"] },
          timestampNotes: { bsonType: "array" },
          passwordHash: { bsonType: ["string", "null"] },
          isPasswordProtected: { bsonType: "bool" },
          openCount: { bsonType: "number" },
          lastOpenedAt: { bsonType: ["date", "null"] },
          totalTimeSpentSeconds: { bsonType: "number" },
          relatedFileIds: { bsonType: "array" },
          __v: { bsonType: "int" },
          createdAt: { bsonType: "date" },
          updatedAt: { bsonType: "date" },
        },
        additionalProperties: false,
      },
    },
    validationAction: "warn",
    validationLevel: "moderate",
  });

  console.log("Database setup complete.");
} catch (err) {
  console.log("Error setting up the database:", err);
} finally {
  await client.close();
}
