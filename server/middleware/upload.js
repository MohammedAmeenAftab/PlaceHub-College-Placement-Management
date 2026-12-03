import multer from "multer";
import path from "path";
import ApiError from "../utils/ApiError.js";

const IMAGE = { mime: ["image/jpeg", "image/png", "image/webp"], ext: [".jpg", ".jpeg", ".png", ".webp"] };
const PDF = { mime: ["application/pdf"], ext: [".pdf"] };

// Files are kept in memory and saved to MongoDB by the controller (see utils/files.js)
const makeUpload = (field, type, maxMB) =>
  multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: maxMB * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (type.mime.includes(file.mimetype) && type.ext.includes(ext)) return cb(null, true);
      cb(new ApiError(400, `Invalid file type. Allowed: ${type.ext.join(", ")}`));
    },
  }).single(field);

// Check the real file header (magic bytes), not just the extension / MIME type sent by the client.
const SIGNATURES = {
  pdf: (b) => b.slice(0, 4).toString() === "%PDF",
  image: (b) =>
    (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) || // jpeg
    (b[0] === 0x89 && b.slice(1, 4).toString() === "PNG") || // png
    (b.slice(0, 4).toString() === "RIFF" && b.slice(8, 12).toString() === "WEBP"), // webp
};

const verifySignature = (kind) => (req, res, next) => {
  if (!req.file) return next();
  if (SIGNATURES[kind](req.file.buffer.subarray(0, 12))) return next();
  next(new ApiError(400, "File content does not match its type."));
};

export const uploadPhoto = [makeUpload("photo", IMAGE, 2), verifySignature("image")];
export const uploadLogo = [makeUpload("logo", IMAGE, 2), verifySignature("image")];
export const uploadResume = [makeUpload("resume", PDF, 4), verifySignature("pdf")];
