import Student from "../models/Student.js";
import Company from "../models/Company.js";
import Job from "../models/Job.js";
import Application from "../models/Application.js";
import Interview from "../models/Interview.js";
import PlacementDrive from "../models/PlacementDrive.js";
import Announcement from "../models/Announcement.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { APPLICATION_STATUSES } from "../utils/constants.js";
import { eligibleJobFilter } from "../services/eligibility.service.js";

const pct = (a, b) => (b ? Number(((a / b) * 100).toFixed(1)) : 0);

const monthlyPlacements = async () => {
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  start.setMonth(start.getMonth() - 11);
  const rows = await Application.aggregate([
    { $match: { status: "Selected", selectedAt: { $gte: start } } },
    { $group: { _id: { y: { $year: "$selectedAt" }, m: { $month: "$selectedAt" } }, count: { $sum: 1 } } },
  ]);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    const hit = rows.find((r) => r._id.y === d.getFullYear() && r._id.m === d.getMonth() + 1);
    return { month: d.toLocaleString("en-US", { month: "short", year: "2-digit" }), placements: hit?.count || 0 };
  });
};

const departmentStats = async () => {
  const rows = await Student.aggregate([
    { $group: { _id: "$department", total: { $sum: 1 }, placed: { $sum: { $cond: ["$isPlaced", 1, 0] } } } },
    { $sort: { _id: 1 } },
  ]);
  return rows.map((r) => ({
    department: r._id,
    total: r.total,
    placed: r.placed,
    unplaced: r.total - r.placed,
    percentage: pct(r.placed, r.total),
  }));
};

const statusDistribution = async (match = {}) => {
  const rows = await Application.aggregate([{ $match: match }, { $group: { _id: "$status", count: { $sum: 1 } } }]);
  return APPLICATION_STATUSES.map((status) => ({ status, count: rows.find((r) => r._id === status)?.count || 0 }));
};

const recentApplications = () =>
  Application.find()
    .sort("-createdAt")
    .limit(6)
    .populate({ path: "student", select: "rollNumber department user", populate: { path: "user", select: "name" } })
    .populate({ path: "job", select: "title company", populate: { path: "company", select: "name" } });

// Shared by the admin and officer dashboards: everything comes from MongoDB
const overview = async () => {
  const [totalStudents, placedStudents, totalCompanies, totalJobs, openJobs, totalApplications, monthly, departments, statuses, recent] =
    await Promise.all([
      Student.countDocuments(),
      Student.countDocuments({ isPlaced: true }),
      Company.countDocuments(),
      Job.countDocuments(),
      Job.countDocuments({ status: "Open", deadline: { $gte: new Date() } }),
      Application.countDocuments(),
      monthlyPlacements(),
      departmentStats(),
      statusDistribution(),
      recentApplications(),
    ]);
  return {
    stats: {
      totalStudents,
      placedStudents,
      unplacedStudents: totalStudents - placedStudents,
      totalCompanies,
      totalJobs,
      openJobs,
      totalApplications,
      placementPercentage: pct(placedStudents, totalStudents),
    },
    charts: { monthlyPlacements: monthly, departmentStats: departments, statusDistribution: statuses },
    recentApplications: recent,
  };
};

export const adminDashboard = asyncHandler(async (req, res) => {
  const [data, totalOfficers, upcomingInterviews] = await Promise.all([
    overview(),
    User.countDocuments({ role: "officer" }),
    Interview.countDocuments({ status: "Scheduled", scheduledAt: { $gte: new Date() } }),
  ]);
  data.stats.totalOfficers = totalOfficers;
  data.stats.upcomingInterviews = upcomingInterviews;
  res.json({ success: true, data });
});

export const officerDashboard = asyncHandler(async (req, res) => {
  const [data, pendingReviews, upcomingInterviews, upcomingDrives, nextInterviews] = await Promise.all([
    overview(),
    Application.countDocuments({ status: { $in: ["Applied", "Under Review"] } }),
    Interview.countDocuments({ status: "Scheduled", scheduledAt: { $gte: new Date() } }),
    PlacementDrive.find({ date: { $gte: new Date() }, status: "Upcoming" }).sort("date").limit(5).populate("company", "name logo"),
    Interview.find({ status: "Scheduled", scheduledAt: { $gte: new Date() } })
      .sort("scheduledAt")
      .limit(5)
      .populate({ path: "student", select: "rollNumber user", populate: { path: "user", select: "name" } })
      .populate({ path: "job", select: "title company", populate: { path: "company", select: "name" } }),
  ]);
  data.stats.pendingReviews = pendingReviews;
  data.stats.upcomingInterviews = upcomingInterviews;
  res.json({ success: true, data: { ...data, upcomingDrives, nextInterviews } });
});

export const studentDashboard = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id })
    .populate("user", "name email phone photo")
    .populate("placedCompany", "name logo");

  const [statuses, totalApplications, recent, interviews, eligibleJobs, announcements, unreadNotifications] = await Promise.all([
    statusDistribution({ student: student._id }),
    Application.countDocuments({ student: student._id }),
    Application.find({ student: student._id })
      .sort("-createdAt")
      .limit(5)
      .populate({ path: "job", select: "title packageLpa company", populate: { path: "company", select: "name logo" } }),
    Interview.find({ student: student._id, status: "Scheduled", scheduledAt: { $gte: new Date() } })
      .sort("scheduledAt")
      .limit(5)
      .populate({ path: "job", select: "title company", populate: { path: "company", select: "name logo" } }),
    Job.countDocuments(eligibleJobFilter(student)),
    Announcement.find({ audience: { $in: ["All", "Students"] } }).sort({ isPinned: -1, createdAt: -1 }).limit(3).populate("createdBy", "name"),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  res.json({
    success: true,
    data: {
      student,
      profileCompletion: student.profileCompletion,
      stats: {
        totalApplications,
        eligibleOpenJobs: eligibleJobs,
        upcomingInterviews: interviews.length,
        unreadNotifications,
        isPlaced: student.isPlaced,
      },
      statusDistribution: statuses,
      recentApplications: recent,
      upcomingInterviews: interviews,
      announcements,
    },
  });
});
