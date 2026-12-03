import mongoose from "mongoose";
import File from "../models/File.js";

// Save an uploaded file (multer memory buffer) to MongoDB
export const saveFile = (file, kind, owner) =>
  File.create({ kind, owner, originalName: file.originalname, contentType: file.mimetype, size: file.size, data: file.buffer });

// Public URL path stored on users / companies for photos and logos
export const publicPath = (file) => `/api/files/${file._id}`;

// Accepts a File id or a stored "/api/files/<id>" path. Never throws: cleanup must not break a request.
export const removeStored = async (ref) => {
  if (!ref) return;
  const id = String(ref).split("/").pop();
  if (mongoose.isValidObjectId(id)) await File.findByIdAndDelete(id).catch(() => {});
};
