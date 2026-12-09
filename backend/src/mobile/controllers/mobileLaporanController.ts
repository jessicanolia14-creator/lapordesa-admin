import type { Response } from "express";

import { CloudStorageError, uploadLaporanPhoto } from "../../services/cloudinaryStorage.js";
import { createNotificationForAdmins } from "../../models/notificationsModel.js";
import type { AuthenticatedMobileRequest } from "../middleware/mobileAuthMiddleware.js";
import {
  createMobileReport,
  getMobileCategories,
  getMobileReportById,
  getMobileReportHistory,
  getMobileReports,
  listMobileReportHistory,
  countMobileReportHistory,
  getMobileReportHistorySummary,
  mobileCategoryExists,
} from "../models/mobileLaporanModel.js";

export async function uploadMobileReportPhotoController(
  req: AuthenticatedMobileRequest,
  res: Response
): Promise<void> {
  const foto = req.body?.foto;
  if (typeof foto !== "string") {
    res.status(400).json({ success: false, message: "Foto wajib dikirim dalam format data URL." });
    return;
  }

  try {
    const uploadedPhoto = await uploadLaporanPhoto(foto);
    res.status(201).json({
      success: true,
      message: "Foto berhasil diunggah.",
      data: uploadedPhoto,
    });
  } catch (error) {
    if (error instanceof CloudStorageError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    console.error("Gagal mengunggah foto laporan:", error);
    res.status(500).json({ success: false, message: "Gagal mengunggah foto." });
  }
}

function isUploadedLaporanPhotoUrl(value: string): boolean {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  if (!cloudName) return false;

  try {
    const url = new URL(value);
    return url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.pathname.startsWith(`/${cloudName}/image/upload/`) &&
      url.pathname.includes("/lapordesa/laporan/");
  } catch {
    return false;
  }
}

export async function listMobileCategories(
  _req: AuthenticatedMobileRequest,
  res: Response
): Promise<void> {
  try {
    const data = await getMobileCategories();
    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("Gagal mengambil kategori laporan mobile:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil kategori laporan.",
    });
  }
}

export async function listMobileReports(
  req: AuthenticatedMobileRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.mobileUser?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: "Pengguna belum terautentikasi." });
      return;
    }

    const data = await getMobileReports(userId);
    res.status(200).json({ success: true, total: data.length, data });
  } catch (error) {
    console.error("Gagal mengambil laporan warga:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil laporan.",
    });
  }
}

export async function listMobileReportHistoryController(
  req: AuthenticatedMobileRequest,
  res: Response
): Promise<void> {
  const userId = req.mobileUser?.id;
  if (!userId) {
    res.status(401).json({ success: false, message: "Pengguna belum terautentikasi." });
    return;
  }

  const pageRaw = req.query.page;
  const limitRaw = req.query.limit;
  const statusRaw = req.query.status;
  const page = pageRaw === undefined ? 1 : typeof pageRaw === "string" ? Number(pageRaw) : Number.NaN;
  const limit = limitRaw === undefined ? 10 : typeof limitRaw === "string" ? Number(limitRaw) : Number.NaN;
  const allowedStatuses = ["Menunggu", "Diproses", "Selesai", "Ditolak"] as const;

  if (!Number.isSafeInteger(page) || page < 1) {
    res.status(400).json({ success: false, message: "Nomor halaman tidak valid." });
    return;
  }
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
    res.status(400).json({ success: false, message: "Limit harus antara 1 sampai 50." });
    return;
  }
  if (statusRaw !== undefined && (typeof statusRaw !== "string" || !allowedStatuses.includes(statusRaw as (typeof allowedStatuses)[number]))) {
    res.status(400).json({ success: false, message: "Filter status laporan tidak valid." });
    return;
  }

  const status = typeof statusRaw === "string" ? statusRaw : "";
  const offset = (page - 1) * limit;
  if (!Number.isSafeInteger(offset)) {
    res.status(400).json({ success: false, message: "Nomor halaman terlalu besar." });
    return;
  }

  try {
    const [data, total, summary] = await Promise.all([
      listMobileReportHistory(userId, limit, offset, status),
      countMobileReportHistory(userId, status),
      getMobileReportHistorySummary(userId),
    ]);
    res.status(200).json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: { status },
      summary,
    });
  } catch (error) {
    console.error("Gagal mengambil riwayat laporan warga:", error);
    res.status(500).json({ success: false, message: "Gagal mengambil riwayat laporan." });
  }
}
export async function getMobileReportDetail(
  req: AuthenticatedMobileRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.mobileUser?.id;
    const reportId = Number(req.params.id);
    if (!userId) {
      res.status(401).json({ success: false, message: "Pengguna belum terautentikasi." });
      return;
    }
    if (!Number.isInteger(reportId) || reportId <= 0) {
      res.status(400).json({ success: false, message: "ID laporan tidak valid." });
      return;
    }

    const laporan = await getMobileReportById(userId, reportId);
    if (!laporan) {
      res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
      return;
    }

    const riwayat = await getMobileReportHistory(userId, reportId);
    res.status(200).json({ success: true, data: { ...laporan, riwayat_status: riwayat } });
  } catch (error) {
    console.error("Gagal mengambil detail laporan warga:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengambil detail laporan.",
    });
  }
}

export async function createMobileReportController(
  req: AuthenticatedMobileRequest,
  res: Response
): Promise<void> {
  try {
    const userId = req.mobileUser?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: "Pengguna belum terautentikasi." });
      return;
    }

    const judul = typeof req.body?.judul === "string" ? req.body.judul.trim() : "";
    const deskripsi = typeof req.body?.deskripsi === "string" ? req.body.deskripsi.trim() : "";
    const alamatLokasi = typeof req.body?.alamat_lokasi === "string" ? req.body.alamat_lokasi.trim() : "";
    const rawLatitude = req.body?.latitude;
    const rawLongitude = req.body?.longitude;
    const hasLatitude = rawLatitude !== undefined && rawLatitude !== null && !(typeof rawLatitude === "string" && !rawLatitude.trim());
    const hasLongitude = rawLongitude !== undefined && rawLongitude !== null && !(typeof rawLongitude === "string" && !rawLongitude.trim());
    let latitude: number | null = null;
    let longitude: number | null = null;

    if (hasLatitude !== hasLongitude) {
      res.status(400).json({ success: false, message: "Latitude dan longitude harus dikirim berpasangan." });
      return;
    }
    if (hasLatitude && hasLongitude) {
      const parsedLatitude = typeof rawLatitude === "number" ? rawLatitude : typeof rawLatitude === "string" ? Number(rawLatitude.trim()) : Number.NaN;
      const parsedLongitude = typeof rawLongitude === "number" ? rawLongitude : typeof rawLongitude === "string" ? Number(rawLongitude.trim()) : Number.NaN;
      if (
        !Number.isFinite(parsedLatitude) ||
        parsedLatitude < -90 ||
        parsedLatitude > 90 ||
        !Number.isFinite(parsedLongitude) ||
        parsedLongitude < -180 ||
        parsedLongitude > 180
      ) {
        res.status(400).json({ success: false, message: "Koordinat latitude atau longitude tidak valid." });
        return;
      }
      latitude = parsedLatitude;
      longitude = parsedLongitude;
    }
    const kategoriId = req.body?.kategori_id == null || req.body.kategori_id === ""
      ? null
      : Number(req.body.kategori_id);
    const fotoDataUrl = req.body?.foto;

    if (!judul || judul.length > 200 || !deskripsi || deskripsi.length > 10000 || !alamatLokasi || alamatLokasi.length > 2000) {
      res.status(400).json({
        success: false,
        message: "Judul (maksimal 200 karakter), deskripsi, dan alamat lokasi wajib diisi.",
      });
      return;
    }
    if (kategoriId !== null && (!Number.isInteger(kategoriId) || kategoriId <= 0)) {
      res.status(400).json({ success: false, message: "Kategori laporan tidak valid." });
      return;
    }
    if (kategoriId !== null && !(await mobileCategoryExists(kategoriId))) {
      res.status(400).json({ success: false, message: "Kategori laporan tidak ditemukan." });
      return;
    }
    if (typeof fotoDataUrl !== "string" || !fotoDataUrl.trim()) {
      res.status(400).json({ success: false, message: "Foto laporan wajib diunggah." });
      return;
    }

    let photoUrl: string | null = null;
    if (typeof fotoDataUrl === "string" && fotoDataUrl.length > 0) {
      if (fotoDataUrl.startsWith("data:image/")) {
        const uploadedPhoto = await uploadLaporanPhoto(fotoDataUrl);
        photoUrl = uploadedPhoto.url;
      } else if (isUploadedLaporanPhotoUrl(fotoDataUrl)) {
        photoUrl = fotoDataUrl;
      } else {
        res.status(400).json({ success: false, message: "Foto harus berupa data URL yang valid atau URL foto Cloudinary milik aplikasi." });
        return;
      }
    }
    const reportId = await createMobileReport(userId, {
      kategoriId,
      judul,
      deskripsi,
      alamatLokasi,
      latitude,
      longitude,
      foto: photoUrl,
    });

    if (!reportId) {
      res.status(403).json({
        success: false,
        message: "Data warga untuk akun ini belum tersedia.",
      });
      return;
    }

    try {
      await createNotificationForAdmins(
        reportId,
        "laporan_baru",
        "Laporan warga baru",
        `Laporan "${judul}" telah dikirim melalui aplikasi mobile.`
      );
    } catch (notificationError) {
      console.error("Gagal membuat notifikasi laporan baru:", notificationError);
    }

    const laporan = await getMobileReportById(userId, reportId);
    res.status(201).json({
      success: true,
      message: "Laporan berhasil dikirim.",
      data: laporan,
    });
  } catch (error) {
    if (error instanceof CloudStorageError) {
      res.status(error.statusCode).json({ success: false, message: error.message });
      return;
    }
    console.error("Gagal membuat laporan dari aplikasi mobile:", error);
    res.status(500).json({
      success: false,
      message: "Gagal mengirim laporan.",
    });
  }
}
