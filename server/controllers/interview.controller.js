import Interview from "../models/Interview.js";
import Application from "../models/Application.js";
import Student from "../models/Student.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getPagination, paginated } from "../utils/pagination.js";
import { notifyUser } from "../services/notification.service.js";

const populateAll = [
  { path: "student", select: "rollNumber department user", populate: { path: "user", select: "name email" } },
  { path: "job", select: "title company", populate: { path: "company", select: "name logo" } },
];
const fmt = (d) => new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
const FIELDS = ["scheduledAt", "mode", "location", "round", "status", "result", "feedback"];

export const scheduleInterview = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.body.application)
    .populate({ path: "student", select: "user" })
    .populate({ path: "job", select: "title company", populate: { path: "company", select: "name" } });
  if (!application) throw new ApiError(404, "Application not found");
  if (!["Shortlisted", "Interview Scheduled"].includes(application.status))
    throw new ApiError(400, "Only shortlisted students can be scheduled for an interview");

  const interview = await Interview.create({
    application: application._id,
    job: application.job._id,
    student: application.student._id,
    scheduledBy: req.user._id,
    ...Object.fromEntries(FIELDS.filter((f) => req.body[f] !== undefined && f !== "status" && f !== "result").map((f) => [f, req.body[f]])),
  });

  if (application.status !== "Interview Scheduled") {
    application.status = "Interview Scheduled";
    application.history.push({ status: "Interview Scheduled", note: `${interview.round} round on ${fmt(interview.scheduledAt)}`, changedBy: req.user._id });
    await application.save();
  }
  await notifyUser(application.student.user, {
    title: "Interview scheduled",
    message: `${interview.round} interview for ${application.job.title} at ${application.job.company.name} on ${fmt(interview.scheduledAt)}.`,
    type: "interview",
    link: "/student/interviews",
  });
  res.status(201).json({ success: true, message: "Interview scheduled", data: await interview.populate(populateAll) });
});

export const listInterviews = asyncHandler(async (req, res) => {
  const { status, job, upcoming } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (job) filter.job = job;
  if (upcoming === "true") {
    filter.scheduledAt = { $gte: new Date() };
    filter.status = "Scheduled";
  }
  const pg = getPagination(req.query, { sortable: ["scheduledAt", "createdAt"], defaultSort: "scheduledAt" });
  const [data, total] = await Promise.all([
    Interview.find(filter).populate(populateAll).sort(pg.sort).skip(pg.skip).limit(pg.limit),
    Interview.countDocuments(filter),
  ]);
  res.json(paginated(data, total, pg));
});

export const myInterviews = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id });
  const data = await Interview.find({ student: student._id }).populate(populateAll).sort("-scheduledAt");
  res.json({ success: true, data });
});

export const updateInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id).populate("student", "user").populate({ path: "job", select: "title" });
  if (!interview) throw new ApiError(404, "Interview not found");
  const rescheduled = req.body.scheduledAt && new Date(req.body.scheduledAt).getTime() !== interview.scheduledAt.getTime();
  interview.set(Object.fromEntries(FIELDS.filter((f) => req.body[f] !== undefined).map((f) => [f, req.body[f]])));
  await interview.save();

  await notifyUser(interview.student.user, {
    title: rescheduled ? "Interview rescheduled" : "Interview update",
    message: rescheduled
      ? `Your ${interview.round} interview for ${interview.job.title} is now on ${fmt(interview.scheduledAt)}.`
      : `Your ${interview.round} interview for ${interview.job.title} is ${interview.status}${interview.result !== "Pending" ? ` (result: ${interview.result})` : ""}.`,
    type: "interview",
    link: "/student/interviews",
  });
  res.json({ success: true, message: "Interview updated", data: await Interview.findById(interview._id).populate(populateAll) });
});

export const deleteInterview = asyncHandler(async (req, res) => {
  const interview = await Interview.findById(req.params.id);
  if (!interview) throw new ApiError(404, "Interview not found");
  await interview.deleteOne();

  // if that was the last scheduled interview, move the application back to Shortlisted
  const remaining = await Interview.countDocuments({ application: interview.application, status: "Scheduled" });
  const application = await Application.findById(interview.application);
  if (!remaining && application?.status === "Interview Scheduled") {
    application.status = "Shortlisted";
    application.history.push({ status: "Shortlisted", note: "Interview cancelled", changedBy: req.user._id });
    await application.save();
  }
  res.json({ success: true, message: "Interview deleted" });
});
