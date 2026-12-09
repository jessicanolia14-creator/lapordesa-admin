
import { Router } from "express";
import {
  getLaporan,
  getLaporanDetail,
  updateStatusLaporan,
} from "../controllers/laporanController.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireAdmin } from "../middleware/requireAdmin.js";

const router = Router();

router.use(requireAuth);

router.get("/", getLaporan);
router.patch("/:id/status", requireAdmin, updateStatusLaporan);
router.get("/:id", getLaporanDetail);

export default router;
