import User from "../models/User.js";
import Student from "../models/Student.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import { setAuthCookie, clearAuthCookie } from "../utils/token.js";
import { saveFile, publicPath, removeStored } from "../utils/files.js";
import { ROLES } from "../utils/constants.js";

const authPayload = async (user) => {
  const data = { user: user.toJSON() };
  if (user.role === ROLES.STUDENT) {
    data.student = await Student.findOne({ user: user._id })
      .populate("user", "name email phone photo")
      .populate("placedCompany", "name");
  }
  return data;
};

// Public registration. The role is ALWAYS "student" - any role sent by the client is ignored.
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, rollNumber, department, batch, cgpa, backlogs } = req.body;

  if (await User.findOne({ email })) throw new ApiError(409, "An account with this email already exists");
  if (await Student.findOne({ rollNumber: String(rollNumber).toUpperCase() }))
    throw new ApiError(409, "This roll number is already registered");

  const user = await User.create({ name, email, password, phone, role: ROLES.STUDENT });
  try {
    await Student.create({ user: user._id, rollNumber, department, batch, cgpa, backlogs });
  } catch (err) {
    await User.findByIdAndDelete(user._id); // roll back so we never leave a user without a profile
    throw err;
  }

  setAuthCookie(res, user._id);
  res.status(201).json({ success: true, message: "Registration successful", data: await authPayload(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+password");
  // same message for "no user" and "wrong password" so emails can't be enumerated
  if (!user || !(await user.comparePassword(password))) throw new ApiError(401, "Invalid email or password");
  if (!user.isActive) throw new ApiError(403, "Your account has been deactivated. Contact the placement cell.");

  await User.updateOne({ _id: user._id }, { lastLogin: new Date() });
  setAuthCookie(res, user._id);
  res.json({ success: true, message: "Login successful", data: await authPayload(user) });
});

export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: "Logged out" });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await authPayload(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) throw new ApiError(400, "Current password is incorrect");
  if (currentPassword === newPassword) throw new ApiError(400, "New password must be different from the current one");
  user.password = newPassword; // hashed by the pre-save hook
  await user.save();
  setAuthCookie(res, user._id);
  res.json({ success: true, message: "Password changed successfully" });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  for (const field of ["name", "phone"]) if (req.body[field] !== undefined) updates[field] = req.body[field];
  if (req.user.role !== ROLES.STUDENT && req.body.designation !== undefined) updates.designation = req.body.designation;
  const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true });
  res.json({ success: true, message: "Profile updated", data: await authPayload(user) });
});

export const uploadPhoto = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "Please attach an image (field name: photo)");
  const file = await saveFile(req.file, "photo", req.user._id);
  const user = await User.findByIdAndUpdate(req.user._id, { photo: publicPath(file) }, { new: true });
  await removeStored(req.user.photo); // delete the previous photo after the new one is saved
  res.json({ success: true, message: "Profile photo updated", data: { user } });
});
