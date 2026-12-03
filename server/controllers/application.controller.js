import Application from "../models/Application.js";
import Job from "../models/Job.js";
import Student from "../models/Student.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getPagination, paginated } from "../utils/pagination.js";
import { ROLES } from "../utils/constants.js";
import { checkEligibility } from "../services/eligibility.service.js";
import { notifyUser } from "../services/notification.service.js";
import { buildStudentFilter, syncPlacement } from "../services/student.service.js";

const studentPopulate = {
  path: "student",
  select: "rollNumber department cgpa backlogs isPlaced user resume",
  populate: { path: "user", select: "name email phone photo" },
};
const jobPopulate = {
  path: "job",
  select: "title packageLpa location company deadline employmentType",
  populate: { path: "company", select: "name logo" },
};

export const applyForJob = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id });
  const job = await Job.findById(req.body.job).populate("company", "name");
  if (!job) throw new ApiError(404, "Job not found");

  const { eligible, reasons } = checkEligibility(student, job);
  if (!eligible) throw new ApiError(400, `Not eligible: ${reasons[0]}`, reasons.map((message) => ({ field: "eligibility", message })));

  if (await Application.exists({ job: job._id, student: student._id }))
    throw new ApiError(409, "You have already applied for this job");

  try {
    const application = await Application.create({
      job: job._id,
      student: student._id,
      history: [{ status: "Applied", note: "Application submitted", changedBy: req.user._id }],
    });
    res.status(201).json({ success: true, message: "Application submitted", data: application });
  } catch (err) {
    if (err.code === 11000) throw new ApiError(409, "You have already applied for this job"); // race condition guard
    throw err;
  }
});

export const myApplications = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id });
  const filter = { student: student._id };
  if (req.query.status) filter.status = req.query.status;
  const pg = getPagination(req.query, { sortable: ["createdAt", "status"] });
  const [data, total] = await Promise.all([
    Application.find(filter).populate(jobPopulate).sort(pg.sort).skip(pg.skip).limit(pg.limit),
    Application.countDocuments(filter),
  ]);
  res.json(paginated(data, total, pg));
});

export const listApplications = asyncHandler(async (req, res) => {
  const { status, job, company, department, search } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (job) filter.job = job;
  if (company) filter.job = { $in: await Job.find({ company }).distinct("_id") };
  if (department || search) {
    const studentFilter = await buildStudentFilter({ department, search });
    filter.student = { $in: await Student.find(studentFilter).distinct("_id") };
  }
  const pg = getPagination(req.query, { sortable: ["createdAt", "status"] });
  const [data, total] = await Promise.all([
    Application.find(filter).populate(studentPopulate).populate(jobPopulate).sort(pg.sort).skip(pg.skip).limit(pg.limit),
    Application.countDocuments(filter),
  ]);
  res.json(paginated(data, total, pg));
});

export const getApplication = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id)
    .populate(studentPopulate)
    .populate(jobPopulate)
    .populate("history.changedBy", "name role");
  if (!application) throw new ApiError(404, "Application not found");
  if (req.user.role === ROLES.STUDENT && !application.student.user._id.equals(req.user._id))
    throw new ApiError(403, "You can only view your own applications");
  res.json({ success: true, data: application });
});

export const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, note } = req.body;
  const application = await Application.findById(req.params.id)
    .populate({ path: "student", select: "user" })
    .populate({ path: "job", select: "title company", populate: { path: "company", select: "name" } });
  if (!application) throw new ApiError(404, "Application not found");
  if (application.status === status) throw new ApiError(400, `Application is already "${status}"`);

  application.status = status;
  application.selectedAt = status === "Selected" ? new Date() : undefined;
  application.history.push({ status, note, changedBy: req.user._id });
  await application.save();

  await syncPlacement(application.student._id);
  await notifyUser(application.student.user, {
    title: "Application update",
    message: `Your application for ${application.job.title} at ${application.job.company.name} is now "${status}".`,
    type: "application",
    link: "/student/applications",
  });
  res.json({ success: true, message: `Application marked as ${status}`, data: application });
});

// Published placement results: selected students of jobs whose results an officer has published
export const publishedResults = asyncHandler(async (req, res) => {
  const jobIds = await Job.find({ resultsPublished: true }).distinct("_id");
  const filter = { status: "Selected", job: { $in: jobIds } };
  if (req.query.department) {
    filter.student = { $in: await Student.find({ department: req.query.department }).distinct("_id") };
  }
  const pg = getPagination(req.query, { sortable: ["selectedAt", "createdAt"], defaultSort: "-selectedAt" });
  const [data, total] = await Promise.all([
    Application.find(filter)
      .select("student job selectedAt")
      .populate({ path: "student", select: "rollNumber department user", populate: { path: "user", select: "name photo" } })
      .populate(jobPopulate)
      .sort(pg.sort)
      .skip(pg.skip)
      .limit(pg.limit),
    Application.countDocuments(filter),
  ]);
  res.json(paginated(data, total, pg));
});
