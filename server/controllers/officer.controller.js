import User from "../models/User.js";
import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import escapeRegex from "../utils/escapeRegex.js";
import { getPagination, paginated } from "../utils/pagination.js";
import { removeStored } from "../utils/files.js";
import { ROLES } from "../utils/constants.js";

const findOfficer = async (id) => {
  const officer = await User.findOne({ _id: id, role: ROLES.OFFICER });
  if (!officer) throw new ApiError(404, "Placement officer not found");
  return officer;
};

export const listOfficers = asyncHandler(async (req, res) => {
  const filter = { role: ROLES.OFFICER };
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }
  if (req.query.active === "true" || req.query.active === "false") filter.isActive = req.query.active === "true";
  const pg = getPagination(req.query, { sortable: ["name", "email", "createdAt"] });
  const [data, total] = await Promise.all([
    User.find(filter).sort(pg.sort).skip(pg.skip).limit(pg.limit),
    User.countDocuments(filter),
  ]);
  res.json(paginated(data, total, pg));
});

export const getOfficer = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await findOfficer(req.params.id) });
});

export const createOfficer = asyncHandler(async (req, res) => {
  const { name, email, password, phone, designation } = req.body;
  if (await User.findOne({ email })) throw new ApiError(409, "An account with this email already exists");
  const officer = await User.create({ name, email, password, phone, designation, role: ROLES.OFFICER });
  res.status(201).json({ success: true, message: "Placement officer created", data: officer });
});

export const updateOfficer = asyncHandler(async (req, res) => {
  const officer = await findOfficer(req.params.id);
  const { name, email, password, phone, designation, isActive } = req.body;
  if (email && email !== officer.email) {
    if (await User.findOne({ email })) throw new ApiError(409, "Email already in use");
    officer.email = email;
  }
  if (name !== undefined) officer.name = name;
  if (phone !== undefined) officer.phone = phone;
  if (designation !== undefined) officer.designation = designation;
  if (isActive !== undefined) officer.isActive = isActive === true || isActive === "true";
  if (password) officer.password = password; // admin password reset
  await officer.save();
  res.json({ success: true, message: "Placement officer updated", data: officer });
});

export const deleteOfficer = asyncHandler(async (req, res) => {
  const officer = await findOfficer(req.params.id);
  await Notification.deleteMany({ user: officer._id });
  await removeStored(officer.photo);
  await officer.deleteOne();
  res.json({ success: true, message: "Placement officer deleted" });
});
