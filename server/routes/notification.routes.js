import { Router } from "express";
import * as c from "../controllers/notification.controller.js";
import { protect } from "../middleware/auth.js";
import { validate, idParam } from "../middleware/validate.js";

const router = Router();
router.use(protect);

router.get("/", c.myNotifications);
router.put("/read-all", c.markAllRead);
router.put("/:id/read", idParam(), validate, c.markRead);
router.delete("/:id", idParam(), validate, c.deleteNotification);

export default router;
