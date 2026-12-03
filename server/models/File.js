import mongoose from "mongoose";

// Uploaded photos, logos and resumes live in MongoDB so they survive redeploys on hosts with temporary disks.
const fileSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["photo", "logo", "resume"], required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    originalName: String,
    contentType: { type: String, required: true },
    size: Number,
    data: { type: Buffer, required: true, select: false }, // never loaded unless asked for
  },
  { timestamps: true }
);

export default mongoose.model("File", fileSchema);
