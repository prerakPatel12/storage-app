import { model, Schema } from "mongoose";

const analyticsSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    fileId: { type: Schema.Types.ObjectId, ref: "File", required: true },
    action: { type: String, enum: ["open", "download", "upload", "delete", "rename"], required: true },
    durationSeconds: { type: Number, default: 0 }, 
    date: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

analyticsSchema.index({ userId: 1, date: -1 });
analyticsSchema.index({ fileId: 1 });

const Analytics = model("Analytics", analyticsSchema);
export default Analytics;
