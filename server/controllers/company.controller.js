import Company from "../models/Company.js";
import Job from "../models/Job.js";
import PlacementDrive from "../models/PlacementDrive.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";
import escapeRegex from "../utils/escapeRegex.js";
import { getPagination, paginated } from "../utils/pagination.js";
import { saveFile, publicPath, removeStored } from "../utils/files.js";

const FIELDS = ["name", "industry", "description", "website", "location", "hrName", "hrEmail", "hrPhone"];

const pick = (body) => Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

export const listCompanies = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.industry) filter.industry = req.query.industry;
  if (req.query.search) {
    const rx = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [{ name: rx }, { industry: rx }, { location: rx }];
  }
  const pg = getPagination(req.query, { sortable: ["name", "industry", "createdAt"] });
  const [data, total] = await Promise.all([
    Company.find(filter).sort(pg.sort).skip(pg.skip).limit(pg.limit),
    Company.countDocuments(filter),
  ]);
  res.json(paginated(data, total, pg));
});

export const getCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new ApiError(404, "Company not found");
  const openJobs = await Job.find({ company: company._id, status: "Open", deadline: { $gte: new Date() } })
    .select("title packageLpa location deadline employmentType")
    .sort("-createdAt");
  res.json({ success: true, data: { ...company.toJSON(), openJobs } });
});

export const createCompany = asyncHandler(async (req, res) => {
  const data = { ...pick(req.body), createdBy: req.user._id };
  if (req.file) data.logo = publicPath(await saveFile(req.file, "logo", req.user._id));
  try {
    const company = await Company.create(data);
    res.status(201).json({ success: true, message: "Company created", data: company });
  } catch (err) {
    await removeStored(data.logo);
    throw err;
  }
});

export const updateCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new ApiError(404, "Company not found");
  company.set(pick(req.body));
  const oldLogo = company.logo;
  if (req.file) company.logo = publicPath(await saveFile(req.file, "logo", req.user._id));
  try {
    await company.save();
  } catch (err) {
    if (req.file) await removeStored(company.logo);
    throw err;
  }
  if (req.file) await removeStored(oldLogo);
  res.json({ success: true, message: "Company updated", data: company });
});

export const deleteCompany = asyncHandler(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) throw new ApiError(404, "Company not found");
  const [jobs, drives] = await Promise.all([
    Job.countDocuments({ company: company._id }),
    PlacementDrive.countDocuments({ company: company._id }),
  ]);
  if (jobs || drives)
    throw new ApiError(409, `Cannot delete: this company has ${jobs} job(s) and ${drives} drive(s). Delete those first.`);
  await removeStored(company.logo);
  await company.deleteOne();
  res.json({ success: true, message: "Company deleted" });
});
