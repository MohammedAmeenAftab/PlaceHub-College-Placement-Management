import Student from "../models/Student.js";
import Application from "../models/Application.js";
import asyncHandler from "../utils/asyncHandler.js";
import { toCsv, sendCsv } from "../utils/csv.js";
import { buildStudentFilter } from "../services/student.service.js";

const round = (n) => Number(n.toFixed(2));

// JSON summary used by the Reports page
export const placementSummary = asyncHandler(async (req, res) => {
  const [totalStudents, placed, selected] = await Promise.all([
    Student.countDocuments(),
    Student.find({ isPlaced: true }).select("department placedPackage").lean(),
    Application.find({ status: "Selected" })
      .populate({ path: "job", select: "packageLpa company", populate: { path: "company", select: "name" } })
      .lean(),
  ]);

  const packages = placed.map((s) => s.placedPackage).filter((p) => p != null);
  const packageStats = packages.length
    ? { highest: Math.max(...packages), lowest: Math.min(...packages), average: round(packages.reduce((a, b) => a + b, 0) / packages.length) }
    : { highest: 0, lowest: 0, average: 0 };

  const byCompany = {};
  for (const a of selected) {
    const name = a.job?.company?.name || "Unknown";
    byCompany[name] ||= { company: name, offers: 0, packageLpa: a.job?.packageLpa || 0 };
    byCompany[name].offers += 1;
  }

  const byDepartment = {};
  const all = await Student.find().select("department isPlaced placedPackage").lean();
  for (const s of all) {
    const d = (byDepartment[s.department] ||= { department: s.department, total: 0, placed: 0, packageSum: 0 });
    d.total += 1;
    if (s.isPlaced) {
      d.placed += 1;
      d.packageSum += s.placedPackage || 0;
    }
  }
  const departments = Object.values(byDepartment).map((d) => ({
    department: d.department,
    total: d.total,
    placed: d.placed,
    unplaced: d.total - d.placed,
    percentage: d.total ? round((d.placed / d.total) * 100) : 0,
    averagePackage: d.placed ? round(d.packageSum / d.placed) : 0,
  }));

  res.json({
    success: true,
    data: {
      totalStudents,
      placedStudents: placed.length,
      unplacedStudents: totalStudents - placed.length,
      placementPercentage: totalStudents ? round((placed.length / totalStudents) * 100) : 0,
      packageStats,
      departments,
      companies: Object.values(byCompany).sort((a, b) => b.offers - a.offers),
    },
  });
});

export const exportStudents = asyncHandler(async (req, res) => {
  const filter = await buildStudentFilter(req.query);
  const students = await Student.find(filter).populate("user", "name email phone").populate("placedCompany", "name").sort("rollNumber");
  const csv = toCsv(students, [
    { label: "Roll Number", value: (s) => s.rollNumber },
    { label: "Name", value: (s) => s.user?.name },
    { label: "Email", value: (s) => s.user?.email },
    { label: "Phone", value: (s) => s.user?.phone },
    { label: "Department", value: (s) => s.department },
    { label: "Batch", value: (s) => s.batch },
    { label: "CGPA", value: (s) => s.cgpa },
    { label: "Backlogs", value: (s) => s.backlogs },
    { label: "Placed", value: (s) => (s.isPlaced ? "Yes" : "No") },
    { label: "Company", value: (s) => s.placedCompany?.name },
    { label: "Package (LPA)", value: (s) => s.placedPackage },
  ]);
  sendCsv(res, "students.csv", csv);
});

export const exportPlacements = asyncHandler(async (req, res) => {
  const apps = await Application.find({ status: "Selected" })
    .populate({ path: "student", select: "rollNumber department batch user", populate: { path: "user", select: "name email" } })
    .populate({ path: "job", select: "title packageLpa company", populate: { path: "company", select: "name" } })
    .sort("-selectedAt");
  const csv = toCsv(apps, [
    { label: "Roll Number", value: (a) => a.student?.rollNumber },
    { label: "Name", value: (a) => a.student?.user?.name },
    { label: "Email", value: (a) => a.student?.user?.email },
    { label: "Department", value: (a) => a.student?.department },
    { label: "Batch", value: (a) => a.student?.batch },
    { label: "Company", value: (a) => a.job?.company?.name },
    { label: "Job Title", value: (a) => a.job?.title },
    { label: "Package (LPA)", value: (a) => a.job?.packageLpa },
    { label: "Selected On", value: (a) => a.selectedAt },
  ]);
  sendCsv(res, "placements.csv", csv);
});
