import { Router } from "express";
import * as c from "../controllers/drive.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate, idParam, driveRules } from "../middleware/validate.js";

const router = Router();
router.use(protect);

router.get("/", c.listDrives);
router.get("/:id", idParam(), validate, c.getDrive);
router.post("/", authorize("admin", "officer"), driveRules(false), validate, c.createDrive);
router.put("/:id", authorize("admin", "officer"), idParam(), driveRules(true), validate, c.updateDrive);
router.delete("/:id", authorize("admin", "officer"), idParam(), validate, c.deleteDrive);

export default router;
