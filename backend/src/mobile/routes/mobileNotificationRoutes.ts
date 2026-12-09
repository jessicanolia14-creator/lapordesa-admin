import { Router } from "express";
import { getMobileNotifications, readAllMobileNotifications, readMobileNotification } from "../controllers/mobileNotificationController.js";
import { requireMobileAuth } from "../middleware/mobileAuthMiddleware.js";

const router = Router();
router.use(requireMobileAuth);
router.get("/", getMobileNotifications);
router.patch("/read-all", readAllMobileNotifications);
router.patch("/:notificationId/read", readMobileNotification);

export default router;
