import { Router } from "express";
import * as c from "../controllers/application.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate, idParam, applyRules, statusRules } from "../middleware/validate.js";

const router = Router();
router.use(protect);

router.post("/", authorize("student"), applyRules, validate, c.applyForJob);
router.get("/", authorize("admin", "officer"), c.listApplications);
router.get("/my-applications", authorize("student"), c.myApplications);
router.get("/:id", idParam(), validate, c.getApplication);
router.put("/:id/status", authorize("admin", "officer"), idParam(), statusRules, validate, c.updateApplicationStatus);

export default router;
