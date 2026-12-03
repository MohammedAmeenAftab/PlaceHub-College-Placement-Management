import { Router } from "express";
import * as c from "../controllers/officer.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate, idParam, officerRules } from "../middleware/validate.js";

const router = Router();
router.use(protect, authorize("admin"));

router.get("/", c.listOfficers);
router.post("/", officerRules(false), validate, c.createOfficer);
router.get("/:id", idParam(), validate, c.getOfficer);
router.put("/:id", idParam(), officerRules(true), validate, c.updateOfficer);
router.delete("/:id", idParam(), validate, c.deleteOfficer);

export default router;
