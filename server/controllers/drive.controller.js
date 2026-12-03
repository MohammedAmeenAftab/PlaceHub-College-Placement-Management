import PlacementDrive from "../models/PlacementDrive.js";
import Company from "../models/Company.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import escapeRegex from "../utils/escapeRegex.js";
import { getPagination, paginated } from "../utils/pagination.js";
import { notifyRole } from "../services/notification.service.js";

const FIELDS = ["title", "company", "date", "venue", "description", "eligibleDepartments", "status"];
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

export const listDrives = asyncHandler(async (req, res) => {
  const { status, search, upcoming } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (upcoming === "true") filter.date = { $gte: new Date() };
  if (search) filter.title = new RegExp(escapeRegex(search), "i");
  const pg = getPagination(req.query, { sortable: ["date", "title", "createdAt"], defaultSort: "-date" });
  const [data, total] = await Promise.all([
    PlacementDrive.find(filter).populate("company", "name logo").sort(pg.sort).skip(pg.skip).limit(pg.limit),
    PlacementDrive.countDocuments(filter),
  ]);
  res.json(paginated(data, total, pg));
});

export const getDrive = asyncHandler(async (req, res) => {
  const drive = await PlacementDrive.findById(req.params.id).populate("company", "name logo location");
  if (!drive) throw new ApiError(404, "Placement drive not found");
  res.json({ success: true, data: drive });
});

export const createDrive = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.body.company);
  if (!company) throw new ApiError(404, "Company not found");
  const drive = await PlacementDrive.create({ ...pick(req.body), createdBy: req.user._id });
  await notifyRole("student", {
    title: "New placement drive",
    message: `${company.name} drive "${drive.title}" is scheduled on ${drive.date.toDateString()}.`,
    type: "info",
    link: "/student/drives",
  });
  res.status(201).json({ success: true, message: "Placement drive created", data: await drive.populate("company", "name logo") });
});

export const updateDrive = asyncHandler(async (req, res) => {
  const drive = await PlacementDrive.findById(req.params.id);
  if (!drive) throw new ApiError(404, "Placement drive not found");
  if (req.body.company && !(await Company.exists({ _id: req.body.company }))) throw new ApiError(404, "Company not found");
  drive.set(pick(req.body));
  await drive.save();
  res.json({ success: true, message: "Placement drive updated", data: await drive.populate("company", "name logo") });
});

export const deleteDrive = asyncHandler(async (req, res) => {
  const drive = await PlacementDrive.findById(req.params.id);
  if (!drive) throw new ApiError(404, "Placement drive not found");
  await drive.deleteOne();
  res.json({ success: true, message: "Placement drive deleted" });
});
