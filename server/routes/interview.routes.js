import { Router } from "express";
import * as c from "../controllers/interview.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate, idParam, interviewRules } from "../middleware/validate.js";

const router = Router();
router.use(protect);

router.get("/my", authorize("student"), c.myInterviews);
router.get("/", authorize("admin", "officer"), c.listInterviews);
router.post("/", authorize("admin", "officer"), interviewRules(false), validate, c.scheduleInterview);
router.put("/:id", authorize("admin", "officer"), idParam(), interviewRules(true), validate, c.updateInterview);
router.delete("/:id", authorize("admin", "officer"), idParam(), validate, c.deleteInterview);

export default router;
