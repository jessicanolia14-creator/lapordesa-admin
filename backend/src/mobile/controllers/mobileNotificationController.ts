import type { Response } from "express";
import type { AuthenticatedMobileRequest } from "../middleware/mobileAuthMiddleware.js";
import {
  listMobileNotifications,
  markAllMobileNotificationsRead,
  markMobileNotificationRead,
} from "../models/mobileNotificationModel.js";

export async function getMobileNotifications(req: AuthenticatedMobileRequest, res: Response): Promise<void> {
  const userId = req.mobileUser?.id;
  if (!userId) {
    res.status(401).json({ success: false, message: "Pengguna belum terautentikasi." });
    return;
  }

  try {
    const data = await listMobileNotifications(userId);
    res.status(200).json({ success: true, message: "Notifikasi berhasil diambil.", ...data });
  } catch (error) {
    console.error("Gagal mengambil notifikasi mobile:", error);
    res.status(500).json({ success: false, message: "Gagal mengambil notifikasi." });
  }
}

export async function readMobileNotification(req: AuthenticatedMobileRequest, res: Response): Promise<void> {
  const userId = req.mobileUser?.id;
  const notificationId = Number(req.params.notificationId);
  if (!userId) {
    res.status(401).json({ success: false, message: "Pengguna belum terautentikasi." });
    return;
  }
  if (!Number.isSafeInteger(notificationId) || notificationId <= 0) {
    res.status(400).json({ success: false, message: "ID notifikasi tidak valid." });
    return;
  }

  try {
    const updated = await markMobileNotificationRead(userId, notificationId);
    if (!updated) {
      res.status(404).json({ success: false, message: "Notifikasi tidak ditemukan atau sudah dibaca." });
      return;
    }
    res.status(200).json({ success: true, message: "Notifikasi ditandai sudah dibaca." });
  } catch (error) {
    console.error("Gagal menandai notifikasi mobile:", error);
    res.status(500).json({ success: false, message: "Gagal memperbarui notifikasi." });
  }
}

export async function readAllMobileNotifications(req: AuthenticatedMobileRequest, res: Response): Promise<void> {
  const userId = req.mobileUser?.id;
  if (!userId) {
    res.status(401).json({ success: false, message: "Pengguna belum terautentikasi." });
    return;
  }

  try {
    const updated = await markAllMobileNotificationsRead(userId);
    res.status(200).json({ success: true, message: "Semua notifikasi sudah dibaca.", data: { updated } });
  } catch (error) {
    console.error("Gagal menandai semua notifikasi mobile:", error);
    res.status(500).json({ success: false, message: "Gagal memperbarui notifikasi." });
  }
}
