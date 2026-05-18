import { model, Schema } from "mongoose";

const shareSchema = new Schema(
  {
    resourceId: { type: Schema.Types.ObjectId, required: true },
    resourceType: { type: String, enum: ["file", "directory"], required: true },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },

    sharedWith: [
      {
        userId: { type: Schema.Types.ObjectId, ref: "User" },
        permission: { type: String, enum: ["viewer", "editor"], default: "viewer" },
      },
    ],

    
    linkToken: { type: String, default: null },
    linkPermission: { type: String, enum: ["viewer", "editor"], default: "viewer" },

    
    expiresAt: { type: Date, default: null }, 
    isPublic: { type: Boolean, default: false },
  },
  { timestamps: true }
);

shareSchema.index({ linkToken: 1 });
shareSchema.index({ resourceId: 1, resourceType: 1 });

const Share = model("Share", shareSchema);
export default Share;
