import { Router } from "express";
import { getMobileDashboard } from "../controllers/mobileDashboardController.js";
import { requireMobileAuth } from "../middleware/mobileAuthMiddleware.js";

const router = Router();
router.get("/", requireMobileAuth, getMobileDashboard);

export default router;
