import mongoose from "mongoose";
import { DEPARTMENTS } from "../utils/constants.js";

const { ObjectId } = mongoose.Schema.Types;

const studentSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: "User", required: true, unique: true },
    rollNumber: { type: String, required: [true, "Roll number is required"], unique: true, uppercase: true, trim: true },
    department: { type: String, required: [true, "Department is required"], enum: DEPARTMENTS, index: true },
    batch: { type: Number, required: [true, "Batch (passing-out year) is required"], min: 2000, max: 2100, index: true },
    cgpa: { type: Number, default: 0, min: 0, max: 10 },
    backlogs: { type: Number, default: 0, min: 0 },
    tenthPercentage: { type: Number, min: 0, max: 100 },
    twelfthPercentage: { type: Number, min: 0, max: 100 },
    dob: Date,
    gender: { type: String, enum: ["Male", "Female", "Other"] },
    address: { type: String, trim: true, maxlength: 300 },
    skills: [{ type: String, trim: true }],
    projects: [
      {
        title: { type: String, required: true, trim: true },
        description: { type: String, trim: true },
        link: { type: String, trim: true },
        technologies: [{ type: String, trim: true }],
      },
    ],
    certifications: [
      {
        name: { type: String, required: true, trim: true },
        issuer: { type: String, trim: true },
        year: Number,
        link: { type: String, trim: true },
      },
    ],
    resume: { file: { type: ObjectId, ref: "File" }, originalName: String, uploadedAt: Date },
    isPlaced: { type: Boolean, default: false, index: true },
    placedCompany: { type: ObjectId, ref: "Company" },
    placedPackage: Number,
    placedAt: Date,
  },
  { timestamps: true }
);

// Profile completion indicator (0-100). Photo/phone live on User, so populate "user" for accuracy.
studentSchema.virtual("profileCompletion").get(function () {
  const checks = [
    !!this.user?.photo,
    !!this.user?.phone,
    !!this.dob,
    !!this.gender,
    !!this.address,
    this.cgpa > 0,
    this.tenthPercentage != null,
    this.twelfthPercentage != null,
    !!this.resume?.file,
    this.skills?.length > 0,
    this.projects?.length > 0,
    this.certifications?.length > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
});

studentSchema.set("toJSON", {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret.__v;
    delete ret.id;
    return ret;
  },
});

export default mongoose.model("Student", studentSchema);
