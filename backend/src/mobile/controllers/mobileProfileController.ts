
import type { Response } from "express";
import {
  updateMobileProfile,
} from "../models/mobileProfileModel.js";
import {
  getMobileUserByPhone,
} from "../models/mobileAuthModel.js";
import type {
  AuthenticatedMobileRequest,
} from "../middleware/mobileAuthMiddleware.js";

export async function updateMobileProfileController(
  req: AuthenticatedMobileRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.mobileUser?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Pengguna belum terautentikasi.",
      });
      return;
    }

    const nama = String(req.body?.nama ?? "").trim();
    const no_telepon = String(
      req.body?.no_telepon ?? ""
    ).trim();
    const alamat = String(req.body?.alamat ?? "").trim();
    const rt = String(req.body?.rt ?? "").trim();

    if (!nama || !no_telepon || !alamat || !rt) {
      res.status(400).json({
        success: false,
        message: "Semua data profil wajib diisi.",
      });
      return;
    }

    if (!/^0[0-9]{9,12}$/.test(no_telepon)) {
      res.status(400).json({
        success: false,
        message: "Nomor HP harus 10–13 digit dan diawali 0.",
      });
      return;
    }

    if (rt !== "RT 01" && rt !== "RT 02") {
      res.status(400).json({
        success: false,
        message: "Pilihan RT tidak valid.",
      });
      return;
    }

    const existingUser =
      await getMobileUserByPhone(no_telepon);

    if (existingUser && existingUser.id !== userId) {
      res.status(409).json({
        success: false,
        message: "Nomor HP sudah digunakan akun lain.",
      });
      return;
    }

    await updateMobileProfile(userId, {
      nama,
      no_telepon,
      alamat,
      rt,
    });

    res.status(200).json({
      success: true,
      message: "Profil berhasil diperbarui.",
      data: {
        id: userId,
        nama,
        no_telepon,
        alamat,
        rt,
      },
    });
  } catch (error) {
    console.error("Gagal memperbarui profil warga:", error);

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat memperbarui profil.",
    });
  }
}