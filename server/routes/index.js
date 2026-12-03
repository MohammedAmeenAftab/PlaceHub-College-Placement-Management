import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { globalSearch } from "../controllers/search.controller.js";
import { publishedResults } from "../controllers/application.controller.js";
import { DEPARTMENTS, EMPLOYMENT_TYPES, APPLICATION_STATUSES } from "../utils/constants.js";
import auth from "./auth.routes.js";
import files from "./file.routes.js";
import students from "./student.routes.js";
import officers from "./officer.routes.js";
import companies from "./company.routes.js";
import jobs from "./job.routes.js";
import applications from "./application.routes.js";
import interviews from "./interview.routes.js";
import drives from "./drive.routes.js";
import announcements from "./announcement.routes.js";
import notifications from "./notification.routes.js";
import dashboard from "./dashboard.routes.js";
import reports from "./report.routes.js";

const router = Router();

router.get("/health", (req, res) =>
  res.json({ success: true, message: "API is running", time: new Date().toISOString() })
);
// public: dropdown values needed by the registration form
router.get("/meta", (req, res) =>
  res.json({ success: true, data: { departments: DEPARTMENTS, employmentTypes: EMPLOYMENT_TYPES, applicationStatuses: APPLICATION_STATUSES } })
);

router.use("/auth", auth);
router.use("/files", files);
router.use("/students", students);
router.use("/officers", officers);
router.use("/companies", companies);
router.use("/jobs", jobs);
router.use("/applications", applications);
router.use("/interviews", interviews);
router.use("/drives", drives);
router.use("/announcements", announcements);
router.use("/notifications", notifications);
router.use("/dashboard", dashboard);
router.use("/reports", reports);
router.get("/results", protect, publishedResults);
router.get("/search", protect, globalSearch);

export default router;
