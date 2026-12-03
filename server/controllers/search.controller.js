import Student from "../models/Student.js";
import Company from "../models/Company.js";
import Job from "../models/Job.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import escapeRegex from "../utils/escapeRegex.js";
import { buildStudentFilter } from "../services/student.service.js";
import { ROLES } from "../utils/constants.js";

// Global search (top bar). Students can't search other students.
export const globalSearch = asyncHandler(async (req, res) => {
  const q = String(req.query.q || "").trim();
  if (q.length < 2) throw new ApiError(400, "Search text must be at least 2 characters");
  const rx = new RegExp(escapeRegex(q), "i");

  const tasks = [
    Company.find({ $or: [{ name: rx }, { industry: rx }, { location: rx }] }).select("name industry location logo").limit(5),
    Job.find({ $or: [{ title: rx }, { location: rx }, { requiredSkills: rx }] }).select("title location packageLpa status").limit(5),
  ];
  if (req.user.role !== ROLES.STUDENT) {
    const filter = await buildStudentFilter({ search: q });
    tasks.push(Student.find(filter).select("rollNumber department user").populate("user", "name email").limit(5));
  }
  const [companies, jobs, students = []] = await Promise.all(tasks);
  res.json({ success: true, data: { companies, jobs, students } });
});
