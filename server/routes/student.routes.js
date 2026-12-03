import { Router } from "express";
import * as c from "../controllers/student.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate, idParam, registerRules, adminStudentUpdateRules, studentUpdateRules } from "../middleware/validate.js";
import { uploadResume } from "../middleware/upload.js";

const router = Router();
router.use(protect);

router.get("/", authorize("admin", "officer"), c.listStudents);
router.post("/", authorize("admin"), registerRules, validate, c.createStudent);

// "me" routes must come before "/:id"
router.get("/me", authorize("student"), c.getMyProfile);
router.put("/me", authorize("student"), studentUpdateRules, validate, c.updateMyProfile);
router.post("/me/resume", authorize("student"), ...uploadResume, c.uploadMyResume);
router.delete("/me/resume", authorize("student"), c.deleteMyResume);

router.get("/:id/resume", idParam(), validate, c.downloadResume);
router.get("/:id", idParam(), validate, c.getStudent);
router.put("/:id", authorize("admin", "student"), idParam(), adminStudentUpdateRules, validate, c.updateStudent);
router.delete("/:id", authorize("admin"), idParam(), validate, c.deleteStudent);

export default router;
