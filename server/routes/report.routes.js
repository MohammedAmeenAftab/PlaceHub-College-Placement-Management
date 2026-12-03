import { Router } from "express";
import * as c from "../controllers/report.controller.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();
router.use(protect, authorize("admin", "officer"));

router.get("/summary", c.placementSummary);
router.get("/students/export", c.exportStudents);
router.get("/placements/export", c.exportPlacements);

export default router;
