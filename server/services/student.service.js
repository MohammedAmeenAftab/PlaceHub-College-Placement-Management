import User from "../models/User.js";
import Student from "../models/Student.js";
import Application from "../models/Application.js";
import escapeRegex from "../utils/escapeRegex.js";

// Shared by student listing, reports and application filters
export const buildStudentFilter = async ({ search, department, batch, placed, minCgpa } = {}) => {
  const filter = {};
  if (department) filter.department = department;
  if (batch) filter.batch = Number(batch);
  if (placed === "true" || placed === "false") filter.isPlaced = placed === "true";
  if (minCgpa) filter.cgpa = { $gte: Number(minCgpa) };
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    const users = await User.find({ role: "student", $or: [{ name: rx }, { email: rx }] }).select("_id");
    filter.$or = [{ user: { $in: users.map((u) => u._id) } }, { rollNumber: rx }];
  }
  return filter;
};

// Keeps Student.isPlaced / placedCompany / placedPackage in sync with "Selected" applications
export const syncPlacement = async (studentId) => {
  const selected = await Application.findOne({ student: studentId, status: "Selected" })
    .sort("-selectedAt")
    .populate("job", "company packageLpa");
  if (selected?.job) {
    return Student.findByIdAndUpdate(studentId, {
      $set: {
        isPlaced: true,
        placedCompany: selected.job.company,
        placedPackage: selected.job.packageLpa,
        placedAt: selected.selectedAt || new Date(),
      },
    });
  }
  return Student.findByIdAndUpdate(studentId, {
    $set: { isPlaced: false },
    $unset: { placedCompany: "", placedPackage: "", placedAt: "" },
  });
};
