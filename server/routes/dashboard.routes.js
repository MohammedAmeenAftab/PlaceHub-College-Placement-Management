import { Router } from "express";
import * as c from "../controllers/dashboard.controller.js";
import { protect, authorize } from "../middleware/auth.js";

const router = Router();
router.use(protect);

router.get("/admin", authorize("admin"), c.adminDashboard);
router.get("/officer", authorize("officer"), c.officerDashboard);
router.get("/student", authorize("student"), c.studentDashboard);

export default router;
