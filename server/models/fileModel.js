import { model, Schema } from "mongoose";

const fileSchema = new Schema(
  {
    name: { type: String, required: true },
    extension: { type: String, required: true },
    size: { type: Number, default: 0 },
    mimeType: { type: String, default: "" },
    userId: { type: Schema.Types.ObjectId, required: true, ref: "User" },
    parentDirId: { type: Schema.Types.ObjectId, ref: "Directory" },

    
    aiSummary: { type: String, default: null },
    aiTags: { type: [String], default: [] },
    aiSuggestedName: { type: String, default: null },

    
    
    aiNotes: {
      summary: { type: String, default: null },
      keyPoints: { type: [String], default: [] },
      importantQuestions: { type: [String], default: [] },
      generatedAt: { type: Date, default: null },  
    },

    
    
    
    transcription: { type: String, default: null },
    timestampNotes: {
      type: [
        {
          time: { type: String },   
          note: { type: String },   
        },
      ],
      default: [],
    },
    videoNotesGeneratedAt: { type: Date, default: null },

    
    passwordHash: { type: String, default: null },
    isPasswordProtected: { type: Boolean, default: false },

    
    openCount: { type: Number, default: 0 },
    lastOpenedAt: { type: Date, default: null },
    totalTimeSpentSeconds: { type: Number, default: 0 },

    
    relatedFileIds: [{ type: Schema.Types.ObjectId, ref: "File" }],
  },
  { timestamps: true }
);

fileSchema.index({ userId: 1, extension: 1 });
fileSchema.index({ userId: 1, openCount: -1 });

const File = model("File", fileSchema);
export default File;
