
import { Router } from "express";

import authRoutes from "./authRoutes.js";
import dashboardRoutes from "./dashboardRoutes.js";
import laporanRoutes from "./laporanRoutes.js";
import wargaRoutes from "./wargaRoutes.js";
import profileRoutes from "./profileRoutes.js";
import notificationsRoutes from "./notificationsRoutes.js";
import searchRoutes from "./searchRoutes.js";
import mobileAuthRoutes from "../mobile/routes/mobileAuthRoutes.js";
import mobileLaporanRoutes from "../mobile/routes/mobileLaporanRoutes.js";

const router = Router();

// Mengumpulkan seluruh endpoint API
router.use("/auth", authRoutes);
router.use("/dashboard", dashboardRoutes);
router.use("/laporan", laporanRoutes);
router.use("/warga", wargaRoutes);
router.use("/profile", profileRoutes);
router.use("/notifications", notificationsRoutes);
router.use("/search", searchRoutes);

// API autentikasi untuk aplikasi mobile
router.use("/mobile/auth", mobileAuthRoutes);
router.use("/mobile/laporan", mobileLaporanRoutes);

export default router;
