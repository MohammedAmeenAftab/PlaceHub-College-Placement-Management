import { Router } from "express";
import rateLimit from "express-rate-limit";
import * as c from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.js";
import { validate, registerRules, loginRules, changePasswordRules, profileRules } from "../middleware/validate.js";
import { uploadPhoto } from "../middleware/upload.js";

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: process.env.NODE_ENV === "production" ? 20 : 500,
  message: { success: false, message: "Too many attempts. Please try again in 15 minutes." },
});

router.post("/register", authLimiter, registerRules, validate, c.register);
router.post("/login", authLimiter, loginRules, validate, c.login);
router.post("/logout", c.logout);
router.get("/me", protect, c.getMe);
router.put("/change-password", protect, changePasswordRules, validate, c.changePassword);
router.put("/profile", protect, profileRules, validate, c.updateProfile);
router.post("/photo", protect, ...uploadPhoto, c.uploadPhoto);

export default router;
