import db from "../../config/db.js";
import type { RowDataPacket } from "mysql2";
import type { MobileReportHistorySummary } from "./mobileLaporanModel.js";

interface RecentMobileReport extends RowDataPacket {
  id: number;
  judul: string;
  status: string;
  foto: string | null;
  alamat_lokasi: string;
  created_at: Date;
  nama_kategori: string | null;
}

export async function getMobileDashboardData(userId: number) {
  const [[summaryRows], [recentReports]] = await Promise.all([
    db.query<RowDataPacket[]>(
      `SELECT
         COUNT(*) AS total,
         COALESCE(SUM(l.status = 'Menunggu'), 0) AS menunggu,
         COALESCE(SUM(l.status = 'Diproses'), 0) AS diproses,
         COALESCE(SUM(l.status = 'Selesai'), 0) AS selesai,
         COALESCE(SUM(l.status = 'Ditolak'), 0) AS ditolak
       FROM laporan AS l
       INNER JOIN warga AS w ON w.id = l.warga_id
       WHERE w.user_id = ?`,
      [userId]
    ),
    db.query<RecentMobileReport[]>(
      `SELECT l.id, l.judul, l.status, l.foto, l.alamat_lokasi,
              l.created_at, k.nama_kategori
       FROM laporan AS l
       INNER JOIN warga AS w ON w.id = l.warga_id
       LEFT JOIN kategori_laporan AS k ON k.id = l.kategori_id
       WHERE w.user_id = ?
       ORDER BY l.created_at DESC, l.id DESC
       LIMIT 5`,
      [userId]
    ),
  ]);

  const row = summaryRows[0];
  const ringkasan: MobileReportHistorySummary = {
    total: Number(row?.total ?? 0),
    menunggu: Number(row?.menunggu ?? 0),
    diproses: Number(row?.diproses ?? 0),
    selesai: Number(row?.selesai ?? 0),
    ditolak: Number(row?.ditolak ?? 0),
  };

  return { ringkasan, laporan_terbaru: recentReports };
}
