import { Router } from "express";

import {
  createMobileReportController,
  getMobileReportDetail,
  listMobileCategories,
  listMobileReports,
  uploadMobileReportPhotoController,
} from "../controllers/mobileLaporanController.js";
import { requireMobileAuth } from "../middleware/mobileAuthMiddleware.js";

const router = Router();

router.use(requireMobileAuth);
router.get("/kategori", listMobileCategories);
router.post("/upload-foto", uploadMobileReportPhotoController);
router.get("/", listMobileReports);
router.post("/", createMobileReportController);
router.get("/:id", getMobileReportDetail);

export default router;
