import { Router } from "express";
import * as c from "../controllers/job.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate, idParam, jobRules } from "../middleware/validate.js";

const router = Router();
router.use(protect);

router.get("/", c.listJobs);
router.post("/", authorize("admin", "officer"), jobRules(false), validate, c.createJob);
router.get("/:id/eligibility", authorize("student"), idParam(), validate, c.checkJobEligibility);
router.post("/:id/publish-results", authorize("admin", "officer"), idParam(), validate, c.publishResults);
router.get("/:id", idParam(), validate, c.getJob);
router.put("/:id", authorize("admin", "officer"), idParam(), jobRules(true), validate, c.updateJob);
router.delete("/:id", authorize("admin", "officer"), idParam(), validate, c.deleteJob);

export default router;
