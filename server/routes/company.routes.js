import { Router } from "express";
import * as c from "../controllers/company.controller.js";
import { protect, authorize } from "../middleware/auth.js";
import { validate, idParam, companyRules } from "../middleware/validate.js";
import { uploadLogo } from "../middleware/upload.js";

const router = Router();
router.use(protect);

router.get("/", c.listCompanies);
router.get("/:id", idParam(), validate, c.getCompany);
// multer runs first so multipart fields are parsed before validation
router.post("/", authorize("admin", "officer"), ...uploadLogo, companyRules(false), validate, c.createCompany);
router.put("/:id", authorize("admin", "officer"), ...uploadLogo, idParam(), companyRules(true), validate, c.updateCompany);
router.delete("/:id", authorize("admin"), idParam(), validate, c.deleteCompany);

export default router;
