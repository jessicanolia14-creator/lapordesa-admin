import type { Response } from "express";
import {
  CloudStorageError,
  deleteCloudinaryPhoto,
  uploadProfilePhoto,
} from "../../services/cloudinaryStorage.js";
import { updateMobileProfile } from "../models/mobileProfileModel.js";
import {
  getMobileProfileById,
  getMobileUserByPhone,
  replaceMobileProfilePhoto,
} from "../models/mobileAuthModel.js";
import type { AuthenticatedMobileRequest } from "../middleware/mobileAuthMiddleware.js";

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
export async function getMobileProfileController(
  req: AuthenticatedMobileRequest,
  res: Response
): Promise<void> {
  const userId = req.mobileUser?.id;
  if (!userId) {
    res.status(401).json({ success: false, message: "Pengguna belum terautentikasi." });
    return;
  }

  try {
    const profile = await getMobileProfileById(userId);
    if (!profile) {
      res.status(404).json({ success: false, message: "Profil warga tidak ditemukan." });
      return;
    }
    res.status(200).json({ success: true, data: profile });
  } catch (error) {
    console.error("Gagal mengambil profil warga:", error);
    res.status(500).json({ success: false, message: "Gagal mengambil profil warga." });
  }
}

export async function updateMobileProfilePhotoController(
  req: AuthenticatedMobileRequest,
  res: Response
): Promise<void> {
  const userId = req.mobileUser?.id;
  const foto = req.body?.foto;

  if (!userId) {
    res.status(401).json({ success: false, message: "Pengguna belum terautentikasi." });
    return;
  }
  if (typeof foto !== "string" || !foto.trim()) {
    res.status(400).json({ success: false, message: "Foto profil wajib diunggah." });
    return;
  }

  let uploadedPhoto: { url: string; publicId: string | null } | null = null;
  try {
    uploadedPhoto = await uploadProfilePhoto(foto);
    const savedPhoto = await replaceMobileProfilePhoto(
      userId,
      uploadedPhoto.url,
      uploadedPhoto.publicId
    );

    if (!savedPhoto.found) {
      if (uploadedPhoto.publicId) {
        await deleteCloudinaryPhoto(uploadedPhoto.publicId).catch((error) => {
          console.error("Gagal membersihkan foto profil yang tidak tersimpan:", error);
        });
      }
      res.status(404).json({ success: false, message: "Profil warga tidak ditemukan." });
      return;
    }

    if (
      savedPhoto.previousPublicId &&
      savedPhoto.previousPublicId !== uploadedPhoto.publicId
    ) {
      await deleteCloudinaryPhoto(savedPhoto.previousPublicId).catch((error) => {
        console.error("Gagal menghapus foto profil lama:", error);
      });
    }

    res.status(200).json({
      success: true,
      message: "Foto profil berhasil diperbarui.",
      data: { foto_profil: uploadedPhoto.url },
    });
  } catch (error) {
    if (uploadedPhoto?.publicId) {
      await deleteCloudinaryPhoto(uploadedPhoto.publicId).catch((cleanupError) => {
        console.error("Gagal membersihkan foto profil yang tidak tersimpan:", cleanupError);
      });
    }
    if (error instanceof CloudStorageError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    console.error("Gagal memperbarui foto profil warga:", error);
    res.status(500).json({ success: false, message: "Gagal memperbarui foto profil." });
  }
}
