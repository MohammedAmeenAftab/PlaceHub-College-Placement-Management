import mongoose from "mongoose";
import { DEPARTMENTS } from "../utils/constants.js";

const driveSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Drive title is required"], trim: true, maxlength: 150 },
    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },
    date: { type: Date, required: [true, "Drive date is required"], index: true },
    venue: { type: String, trim: true },
    description: { type: String, trim: true, maxlength: 2000 },
    eligibleDepartments: [{ type: String, enum: DEPARTMENTS }],
    status: { type: String, enum: ["Upcoming", "Ongoing", "Completed", "Cancelled"], default: "Upcoming" },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

export default mongoose.model("PlacementDrive", driveSchema);
