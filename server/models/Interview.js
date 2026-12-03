import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

const interviewSchema = new mongoose.Schema(
  {
    application: { type: ObjectId, ref: "Application", required: true, index: true },
    job: { type: ObjectId, ref: "Job", required: true },
    student: { type: ObjectId, ref: "Student", required: true, index: true },
    scheduledAt: { type: Date, required: [true, "Interview date/time is required"], index: true },
    mode: { type: String, enum: ["Online", "Offline"], default: "Online" },
    location: { type: String, trim: true }, // venue or meeting link
    round: { type: String, trim: true, default: "Technical" },
    status: { type: String, enum: ["Scheduled", "Completed", "Cancelled"], default: "Scheduled" },
    result: { type: String, enum: ["Pending", "Passed", "Failed"], default: "Pending" },
    feedback: { type: String, trim: true, maxlength: 1000 },
    scheduledBy: { type: ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("Interview", interviewSchema);
