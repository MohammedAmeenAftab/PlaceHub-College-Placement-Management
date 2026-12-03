import Job from "../models/Job.js";
import Company from "../models/Company.js";
import Student from "../models/Student.js";
import Application from "../models/Application.js";
import Interview from "../models/Interview.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import escapeRegex from "../utils/escapeRegex.js";
import { getPagination, paginated } from "../utils/pagination.js";
import { ROLES } from "../utils/constants.js";
import { checkEligibility, eligibleJobFilter, eligibleStudentFilter } from "../services/eligibility.service.js";
import { notifyMany } from "../services/notification.service.js";
import { syncPlacement } from "../services/student.service.js";

const FIELDS = [
  "title", "company", "description", "requiredSkills", "location", "employmentType", "minCgpa",
  "eligibleDepartments", "maxBacklogs", "packageLpa", "deadline", "status",
];
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

const myStudent = (req) => Student.findOne({ user: req.user._id });

export const listJobs = asyncHandler(async (req, res) => {
  const { search, company, status, employmentType, department, minPackage, openOnly, eligibleOnly } = req.query;
  const isStudent = req.user.role === ROLES.STUDENT;
  const student = isStudent ? await myStudent(req) : null;

  const filter = {};
  const and = [];
  if (company) filter.company = company;
  if (status) filter.status = status;
  if (employmentType) filter.employmentType = employmentType;
  if (minPackage) filter.packageLpa = { $gte: Number(minPackage) };
  if (openOnly === "true") {
    filter.status = "Open";
    filter.deadline = { $gte: new Date() };
  }
  if (department) and.push({ $or: [{ eligibleDepartments: { $size: 0 } }, { eligibleDepartments: department }] });
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    const companyIds = await Company.find({ name: rx }).distinct("_id");
    and.push({ $or: [{ title: rx }, { location: rx }, { requiredSkills: rx }, { company: { $in: companyIds } }] });
  }
  if (isStudent && eligibleOnly === "true") and.push(eligibleJobFilter(student));
  if (and.length) filter.$and = and;

  const pg = getPagination(req.query, { sortable: ["title", "packageLpa", "deadline", "createdAt"] });
  const [jobs, total] = await Promise.all([
    Job.find(filter).populate("company", "name logo location industry").sort(pg.sort).skip(pg.skip).limit(pg.limit).lean(),
    Job.countDocuments(filter),
  ]);
  const ids = jobs.map((j) => j._id);

  let data = jobs;
  if (isStudent) {
    const apps = await Application.find({ student: student._id, job: { $in: ids } }).select("job status").lean();
    const byJob = Object.fromEntries(apps.map((a) => [a.job.toString(), a.status]));
    data = jobs.map((j) => ({
      ...j,
      eligibility: checkEligibility(student, j),
      applicationStatus: byJob[j._id.toString()] || null,
    }));
  } else {
    const counts = await Application.aggregate([
      { $match: { job: { $in: ids } } },
      { $group: { _id: "$job", count: { $sum: 1 } } },
    ]);
    const byJob = Object.fromEntries(counts.map((c) => [c._id.toString(), c.count]));
    data = jobs.map((j) => ({ ...j, applicationsCount: byJob[j._id.toString()] || 0 }));
  }
  res.json(paginated(data, total, pg));
});

export const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate("company").lean();
  if (!job) throw new ApiError(404, "Job not found");
  if (req.user.role === ROLES.STUDENT) {
    const student = await myStudent(req);
    const app = await Application.findOne({ job: job._id, student: student._id }).select("status");
    job.eligibility = checkEligibility(student, job);
    job.applicationStatus = app?.status || null;
  } else {
    job.applicationsCount = await Application.countDocuments({ job: job._id });
  }
  res.json({ success: true, data: job });
});

export const checkJobEligibility = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, "Job not found");
  const student = await myStudent(req);
  res.json({ success: true, data: checkEligibility(student, job) });
});

export const createJob = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.body.company);
  if (!company) throw new ApiError(404, "Company not found");
  const job = await Job.create({ ...pick(req.body), createdBy: req.user._id });

  // tell students who actually qualify
  const students = await Student.find(eligibleStudentFilter(job)).select("user");
  await notifyMany(students.map((s) => s.user), {
    title: "New job opportunity",
    message: `${job.title} at ${company.name} (${job.packageLpa} LPA) is open for applications.`,
    type: "job",
    link: `/student/jobs/${job._id}`,
  });
  res.status(201).json({ success: true, message: "Job created", data: await job.populate("company", "name logo") });
});

export const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, "Job not found");
  if (req.body.company && !(await Company.exists({ _id: req.body.company }))) throw new ApiError(404, "Company not found");
  job.set(pick(req.body));
  await job.save();
  res.json({ success: true, message: "Job updated", data: await job.populate("company", "name logo") });
});

export const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);
  if (!job) throw new ApiError(404, "Job not found");
  const selected = await Application.find({ job: job._id, status: "Selected" }).select("student");
  await Promise.all([Application.deleteMany({ job: job._id }), Interview.deleteMany({ job: job._id })]);
  await job.deleteOne();
  for (const a of selected) await syncPlacement(a.student); // placement stats must stay correct
  res.json({ success: true, message: "Job and its applications deleted" });
});

// Officer "Publish Placement Results": makes the selected students visible on the results page
export const publishResults = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate("company", "name");
  if (!job) throw new ApiError(404, "Job not found");
  const selectedCount = await Application.countDocuments({ job: job._id, status: "Selected" });
  if (!selectedCount) throw new ApiError(400, "Select at least one student before publishing results");
  job.resultsPublished = true;
  await job.save();

  const apps = await Application.find({ job: job._id }).populate({ path: "student", select: "user" });
  await notifyMany(apps.map((a) => a.student.user), {
    title: "Placement results published",
    message: `Results for ${job.title} at ${job.company.name} are now available.`,
    type: "result",
    link: "/student/results",
  });
  res.json({ success: true, message: "Results published", data: job });
});
