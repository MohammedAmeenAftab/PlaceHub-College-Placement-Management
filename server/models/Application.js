import mongoose from "mongoose";
import { APPLICATION_STATUSES } from "../utils/constants.js";

const { ObjectId } = mongoose.Schema.Types;

const applicationSchema = new mongoose.Schema(
  {
    job: { type: ObjectId, ref: "Job", required: true },
    student: { type: ObjectId, ref: "Student", required: true, index: true },
    status: { type: String, enum: APPLICATION_STATUSES, default: "Applied", index: true },
    history: [
      {
        status: { type: String, enum: APPLICATION_STATUSES, required: true },
        note: String,
        changedBy: { type: ObjectId, ref: "User" },
        changedAt: { type: Date, default: Date.now },
      },
    ],
    selectedAt: Date,
  },
  { timestamps: true }
);

// A student can apply to a job only once (enforced by the database, not just the API)
applicationSchema.index({ job: 1, student: 1 }, { unique: true });

export default mongoose.model("Application", applicationSchema);
