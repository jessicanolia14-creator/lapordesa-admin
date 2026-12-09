import { Router } from "express";

import {
  createMobileMultipartReportController,
  getMobileReportDetail,
  listMobileCategories,
  listMobileReports,
  listMobileReportHistoryController,
  uploadMobileReportPhotoController,
} from "../controllers/mobileLaporanController.js";
import { requireMobileAuth } from "../middleware/mobileAuthMiddleware.js";
import multer from "multer";

const router = Router();
const uploadLaporan = multer({
  storage: multer.memoryStorage(),
  limits: { files: 5, fileSize: 5 * 1024 * 1024, fields: 10, fieldSize: 10 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype !== "image/jpeg" && file.mimetype !== "image/png") {
      callback(new multer.MulterError("LIMIT_UNEXPECTED_FILE", file.fieldname));
      return;
    }
    callback(null, true);
  },
});

router.use(requireMobileAuth);
router.get("/kategori", listMobileCategories);
router.post("/upload-foto", uploadMobileReportPhotoController);
router.get("/riwayat", listMobileReportHistoryController);
router.get("/", listMobileReports);
router.post("/", (req, res, next) => {
  if (!req.is("multipart/form-data")) return next();
  uploadLaporan.array("foto", 5)(req, res, (error) => {
    if (!error) return next();
    if (error instanceof multer.MulterError) {
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "Ukuran setiap foto maksimal 5 MB."
        : error.code === "LIMIT_FILE_COUNT"
          ? "Maksimal 5 foto untuk setiap laporan."
          : "Form laporan atau foto tidak valid. Pastikan foto JPG/PNG dan nama field foto.";
      res.status(422).json({ success: false, message });
      return;
    }
    next(error);
  });
}, createMobileMultipartReportController);
router.get("/:id", getMobileReportDetail);

export default router;
