import { Router } from "express";
import mongoose from "mongoose";
import File from "../models/File.js";
import ApiError from "../utils/ApiError.js";
import asyncHandler from "../utils/asyncHandler.js";

const router = Router();

// Public: profile photos and company logos. Resumes are private and only served by GET /students/:id/resume.
router.get("/:id", asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, "File not found");
  const file = await File.findOne({ _id: req.params.id, kind: { $in: ["photo", "logo"] } }).select("+data");
  if (!file) throw new ApiError(404, "File not found");
  res.set({
    "Content-Type": file.contentType,
    "Cache-Control": "public, max-age=31536000, immutable", // a replaced image gets a new id, so this is safe
    "Cross-Origin-Resource-Policy": "cross-origin",
    "X-Content-Type-Options": "nosniff",
  });
  res.send(file.data);
}));

export default router;
