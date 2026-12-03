import mongoose from "mongoose";
import { DEPARTMENTS, EMPLOYMENT_TYPES, JOB_STATUSES } from "../utils/constants.js";

const jobSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Job title is required"], trim: true, maxlength: 150 },
    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true, index: true },
    description: { type: String, required: [true, "Job description is required"], trim: true },
    requiredSkills: [{ type: String, trim: true }],
    location: { type: String, required: [true, "Job location is required"], trim: true },
    employmentType: { type: String, enum: EMPLOYMENT_TYPES, default: "Full-time" },
    minCgpa: { type: Number, default: 0, min: 0, max: 10 },
    eligibleDepartments: [{ type: String, enum: DEPARTMENTS }], // empty = all departments
    maxBacklogs: { type: Number, default: 0, min: 0 },
    packageLpa: { type: Number, required: [true, "Salary package is required"], min: 0 },
    deadline: { type: Date, required: [true, "Application deadline is required"] },
    status: { type: String, enum: JOB_STATUSES, default: "Open" },
    resultsPublished: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

jobSchema.index({ status: 1, deadline: 1 });

export default mongoose.model("Job", jobSchema);
