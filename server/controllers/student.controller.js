import User from "../models/User.js";
import Student from "../models/Student.js";
import Application from "../models/Application.js";
import Interview from "../models/Interview.js";
import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { getPagination, paginated } from "../utils/pagination.js";
import File from "../models/File.js";
import { saveFile, removeStored } from "../utils/files.js";
import { buildStudentFilter } from "../services/student.service.js";
import { ROLES } from "../utils/constants.js";

const POPULATE_USER = "name email phone photo isActive";
const STUDENT_FIELDS = [
  "department", "batch", "cgpa", "backlogs", "tenthPercentage", "twelfthPercentage",
  "dob", "gender", "address", "skills", "projects", "certifications",
];

const cleanList = (v) =>
  [...new Set((Array.isArray(v) ? v : String(v ?? "").split(",")).map((s) => String(s).trim()).filter(Boolean))].slice(0, 30);

const findStudentOr404 = async (id) => {
  const student = await Student.findById(id).populate("user", POPULATE_USER).populate("placedCompany", "name logo");
  if (!student) throw new ApiError(404, "Student not found");
  return student;
};

// Students may only touch their own record
const assertAccess = (req, student) => {
  if (req.user.role === ROLES.STUDENT && !student.user._id.equals(req.user._id))
    throw new ApiError(403, "You can only access your own profile");
};

const applyUpdate = async (student, body, actorRole) => {
  const userUpdates = {};
  for (const field of ["name", "phone"]) if (body[field] !== undefined) userUpdates[field] = body[field];

  if (actorRole === ROLES.ADMIN) {
    if (body.email !== undefined && body.email !== student.user.email) {
      if (await User.findOne({ email: body.email, _id: { $ne: student.user._id } }))
        throw new ApiError(409, "Email already in use");
      userUpdates.email = body.email;
    }
    if (body.isActive !== undefined) userUpdates.isActive = body.isActive === true || body.isActive === "true";
    if (body.rollNumber !== undefined) student.rollNumber = body.rollNumber; // only admins can change this
  }

  for (const field of STUDENT_FIELDS) {
    if (body[field] === undefined) continue;
    student[field] = field === "skills" ? cleanList(body[field]) : body[field] === "" ? undefined : body[field];
  }

  await student.save();
  if (Object.keys(userUpdates).length)
    await User.findByIdAndUpdate(student.user._id, userUpdates, { runValidators: true });
};

export const listStudents = asyncHandler(async (req, res) => {
  const filter = await buildStudentFilter(req.query);
  const pg = getPagination(req.query, { sortable: ["rollNumber", "cgpa", "department", "batch", "createdAt"] });
  const [data, total] = await Promise.all([
    Student.find(filter)
      .populate("user", POPULATE_USER)
      .populate("placedCompany", "name")
      .sort(pg.sort)
      .skip(pg.skip)
      .limit(pg.limit),
    Student.countDocuments(filter),
  ]);
  res.json(paginated(data, total, pg));
});

export const getStudent = asyncHandler(async (req, res) => {
  const student = await findStudentOr404(req.params.id);
  assertAccess(req, student);
  res.json({ success: true, data: student });
});

export const createStudent = asyncHandler(async (req, res) => {
  const { name, email, password, phone, rollNumber, department, batch, cgpa, backlogs } = req.body;
  if (await User.findOne({ email })) throw new ApiError(409, "An account with this email already exists");
  if (await Student.findOne({ rollNumber: String(rollNumber).toUpperCase() }))
    throw new ApiError(409, "This roll number is already registered");

  const user = await User.create({ name, email, password, phone, role: ROLES.STUDENT });
  let student;
  try {
    student = await Student.create({ user: user._id, rollNumber, department, batch, cgpa, backlogs });
  } catch (err) {
    await User.findByIdAndDelete(user._id);
    throw err;
  }
  await applyUpdate(await findStudentOr404(student._id), req.body, req.user.role); // applies any extra profile fields
  res.status(201).json({ success: true, message: "Student created", data: await findStudentOr404(student._id) });
});

export const updateStudent = asyncHandler(async (req, res) => {
  const student = await findStudentOr404(req.params.id);
  assertAccess(req, student);
  await applyUpdate(student, req.body, req.user.role);
  res.json({ success: true, message: "Student updated", data: await findStudentOr404(student._id) });
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const student = await findStudentOr404(req.params.id);
  await Promise.all([
    Application.deleteMany({ student: student._id }),
    Interview.deleteMany({ student: student._id }),
    Notification.deleteMany({ user: student.user._id }),
  ]);
  await removeStored(student.resume?.file);
  await removeStored(student.user.photo);
  await Student.findByIdAndDelete(student._id);
  await User.findByIdAndDelete(student.user._id);
  res.json({ success: true, message: "Student deleted" });
});

// ---- "me" endpoints (the logged-in student) ----
const myStudent = async (req) => {
  const student = await Student.findOne({ user: req.user._id }).populate("user", POPULATE_USER).populate("placedCompany", "name logo");
  if (!student) throw new ApiError(404, "Student profile not found");
  return student;
};

export const getMyProfile = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await myStudent(req) });
});

export const updateMyProfile = asyncHandler(async (req, res) => {
  const student = await myStudent(req);
  await applyUpdate(student, req.body, ROLES.STUDENT);
  res.json({ success: true, message: "Profile updated", data: await myStudent(req) });
});

export const uploadMyResume = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "Please attach a PDF file (field name: resume)");
  const student = await myStudent(req);
  const file = await saveFile(req.file, "resume", req.user._id);
  const oldResume = student.resume?.file;
  student.resume = { file: file._id, originalName: req.file.originalname, uploadedAt: new Date() };
  await student.save();
  await removeStored(oldResume);
  res.json({ success: true, message: "Resume uploaded", data: await myStudent(req) });
});

export const deleteMyResume = asyncHandler(async (req, res) => {
  const student = await myStudent(req);
  await removeStored(student.resume?.file);
  student.resume = undefined;
  await student.save();
  res.json({ success: true, message: "Resume removed" });
});

// Resumes are private: only the owner, officers and admins can download them
export const downloadResume = asyncHandler(async (req, res) => {
  const student = await findStudentOr404(req.params.id);
  assertAccess(req, student);
  if (!student.resume?.file) throw new ApiError(404, "No resume uploaded");
  const file = await File.findById(student.resume.file).select("+data");
  if (!file) throw new ApiError(404, "Resume file not found");
  const name = (student.resume.originalName || `${student.rollNumber}-resume.pdf`).replace(/[^\w.\- ]/g, "_");
  res.set({ "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "private, no-store" });
  res.send(file.data);
});
