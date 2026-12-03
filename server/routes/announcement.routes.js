import { Router } from "express";
import * as c from "../controllers/announcement.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate, idParam, announcementRules } from "../middleware/validate.js";

const router = Router();
router.use(protect);

router.get("/", c.listAnnouncements);
router.post("/", authorize("admin", "officer"), announcementRules(false), validate, c.createAnnouncement);
router.put("/:id", authorize("admin", "officer"), idParam(), announcementRules(true), validate, c.updateAnnouncement);
router.delete("/:id", authorize("admin", "officer"), idParam(), validate, c.deleteAnnouncement);

export default router;
