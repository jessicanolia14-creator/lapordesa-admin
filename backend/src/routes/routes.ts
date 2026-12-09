
import { Router } from "express";

import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import laporanRoutes from "./laporanRoutes.js";
import wargaRoutes from "./wargaRoutes.js";
import profileRoutes from "./profileRoutes.js";
import notificationsRoutes from "./notificationsRoutes.js";
import searchRoutes from "./searchRoutes.js";
import helpRoutes from "./helpRoutes.js";
import mobileAuthRoutes from "../mobile/routes/mobileAuthRoutes.js";
import mobileLaporanRoutes from "../mobile/routes/mobileLaporanRoutes.js";
import mobileHelpRoutes from "../mobile/routes/mobileHelpRoutes.js";
import mobileNotificationRoutes from "../mobile/routes/mobileNotificationRoutes.js";
import mobileDashboardRoutes from "../mobile/routes/mobileDashboardRoutes.js";

const router = Router();

// Mengumpulkan seluruh endpoint API
router.use("/auth", authRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/laporan", laporanRoutes);
router.use("/warga", wargaRoutes);
router.use("/profile", profileRoutes);
router.use("/notifications", notificationsRoutes);
router.use("/search", searchRoutes);
router.use("/bantuan", helpRoutes);

// API autentikasi untuk aplikasi mobile
router.use("/mobile/auth", mobileAuthRoutes);
router.use("/mobile/laporan", mobileLaporanRoutes);
router.use("/mobile/beranda", mobileDashboardRoutes);
router.use("/mobile/notifikasi", mobileNotificationRoutes);
router.use("/mobile", mobileHelpRoutes);

export default router;
