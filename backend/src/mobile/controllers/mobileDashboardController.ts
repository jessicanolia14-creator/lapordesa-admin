import type { Response } from "express";
import type { AuthenticatedMobileRequest } from "../middleware/mobileAuthMiddleware.js";
import { getMobileDashboardData } from "../models/mobileDashboardModel.js";

export async function getMobileDashboard(req: AuthenticatedMobileRequest, res: Response): Promise<void> {
  const userId = req.mobileUser?.id;
  if (!userId) {
    res.status(401).json({ success: false, message: "Pengguna belum terautentikasi." });
    return;
  }

  try {
    const data = await getMobileDashboardData(userId);
    res.status(200).json({ success: true, message: "Data beranda berhasil diambil.", data });
  } catch (error) {
    console.error("Gagal mengambil beranda mobile:", error);
    res.status(500).json({ success: false, message: "Gagal mengambil data beranda." });
  }
}
