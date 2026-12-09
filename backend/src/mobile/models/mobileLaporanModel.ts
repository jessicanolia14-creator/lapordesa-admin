import db from "../../config/db.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

export interface MobileReportInput {
  kategoriId: number | null;
  judul: string;
  deskripsi: string;
  alamatLokasi: string;
  latitude: number | null;
  longitude: number | null;
  foto: string | null;
  fotoTambahan?: string[];
}

interface WargaIdRow extends RowDataPacket {
  id: number;
}

interface MobileReportRow extends RowDataPacket {
  id: number;
  kategori_id: number | null;
  judul: string;
  deskripsi: string;
  alamat_lokasi: string;
  latitude: number | null;
  longitude: number | null;
  foto: string | null;
  status: string;
  created_at: Date;
  updated_at: Date;
  nama_kategori: string | null;
}

interface CategoryRow extends RowDataPacket {
  id: number;
  kode: string;
  nama_kategori: string;
  deskripsi: string | null;
}

interface HistoryRow extends RowDataPacket {
  id: number;
  status: string;
  catatan: string | null;
  created_at: Date;
}

export async function getMobileCategories(): Promise<CategoryRow[]> {
  const [rows] = await db.query<CategoryRow[]>(
    `SELECT id, kode, nama_kategori, deskripsi
     FROM kategori_laporan
     ORDER BY nama_kategori ASC`
  );

  return rows;
}

export async function mobileCategoryExists(id: number): Promise<boolean> {
  const [rows] = await db.query<CategoryRow[]>(
    "SELECT id, nama_kategori, deskripsi FROM kategori_laporan WHERE id = ? LIMIT 1",
    [id]
  );

  return rows.length > 0;
}

export async function getMobileCategoryIdByCode(code: string): Promise<number | null> {
  const [rows] = await db.query<CategoryRow[]>(
    "SELECT id, kode, nama_kategori, deskripsi FROM kategori_laporan WHERE kode = ? LIMIT 1",
    [code]
  );
  return rows[0]?.id ?? null;
}

export async function createMobileReport(
  userId: number,
  input: MobileReportInput
): Promise<number | null> {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [wargaRows] = await connection.query<WargaIdRow[]>(
      `SELECT id FROM warga WHERE user_id = ? FOR UPDATE`,
      [userId]
    );

    if (wargaRows.length === 0) {
      await connection.rollback();
      return null;
    }

    const [result] = await connection.execute<ResultSetHeader>(
      `INSERT INTO laporan
       (warga_id, kategori_id, judul, deskripsi, alamat_lokasi, latitude, longitude, foto, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Menunggu')`,
      [
        wargaRows[0].id,
        input.kategoriId,
        input.judul,
        input.deskripsi,
        input.alamatLokasi,
        input.latitude,
        input.longitude,
        input.foto,
      ]
    );

    for (const url of input.fotoTambahan ?? []) {
      await connection.execute<ResultSetHeader>(
        `INSERT INTO laporan_foto (laporan_id, url_foto) VALUES (?, ?)`,
        [result.insertId, url]
      );
    }

    await connection.execute<ResultSetHeader>(
      `INSERT INTO riwayat_status_laporan (laporan_id, status, catatan)
       VALUES (?, 'Menunggu', 'Laporan dikirim melalui aplikasi mobile.')`,
      [result.insertId]
    );

    await connection.commit();
    return result.insertId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function getMobileReports(userId: number): Promise<MobileReportRow[]> {
  const [rows] = await db.query<MobileReportRow[]>(
    `SELECT
       l.id,
       l.kategori_id,
       l.judul,
       l.deskripsi,
       l.alamat_lokasi,
       CAST(l.latitude AS DOUBLE) AS latitude,
       CAST(l.longitude AS DOUBLE) AS longitude,
       l.foto,
       l.status,
       l.created_at,
       l.updated_at,
       k.nama_kategori
     FROM laporan AS l
     INNER JOIN warga AS w ON w.id = l.warga_id
     LEFT JOIN kategori_laporan AS k ON k.id = l.kategori_id
     WHERE w.user_id = ?
     ORDER BY l.created_at DESC, l.id DESC`,
    [userId]
  );

  return rows;
}

export async function getMobileReportById(
  userId: number,
  reportId: number
): Promise<MobileReportRow | null> {
  const [rows] = await db.query<MobileReportRow[]>(
    `SELECT
       l.id,
       l.kategori_id,
       l.judul,
       l.deskripsi,
       l.alamat_lokasi,
       CAST(l.latitude AS DOUBLE) AS latitude,
       CAST(l.longitude AS DOUBLE) AS longitude,
       l.foto,
       l.status,
       l.created_at,
       l.updated_at,
       k.nama_kategori
     FROM laporan AS l
     INNER JOIN warga AS w ON w.id = l.warga_id
     LEFT JOIN kategori_laporan AS k ON k.id = l.kategori_id
     WHERE w.user_id = ? AND l.id = ?
     LIMIT 1`,
    [userId, reportId]
  );

  return rows[0] ?? null;
}

export async function getMobileReportHistory(
  userId: number,
  reportId: number
): Promise<HistoryRow[]> {
  const [rows] = await db.query<HistoryRow[]>(
    `SELECT h.id, h.status, h.catatan, h.created_at
     FROM riwayat_status_laporan AS h
     INNER JOIN laporan AS l ON l.id = h.laporan_id
     INNER JOIN warga AS w ON w.id = l.warga_id
     WHERE w.user_id = ? AND l.id = ?
     ORDER BY h.created_at ASC, h.id ASC`,
    [userId, reportId]
  );

  return rows;
}

export interface MobileReportHistorySummary {
  total: number;
  menunggu: number;
  diproses: number;
  selesai: number;
  ditolak: number;
}

export async function listMobileReportHistory(
  userId: number,
  limit: number,
  offset: number,
  status = ""
): Promise<MobileReportRow[]> {
  const conditions = ["w.user_id = ?"];
  const params: (number | string)[] = [userId];

  if (status) {
    conditions.push("l.status = ?");
    params.push(status);
  }

  params.push(limit, offset);
  const [rows] = await db.query<MobileReportRow[]>(
    `SELECT
       l.id,
       l.kategori_id,
       l.judul,
       l.deskripsi,
       l.alamat_lokasi,
       CAST(l.latitude AS DOUBLE) AS latitude,
       CAST(l.longitude AS DOUBLE) AS longitude,
       l.foto,
       l.status,
       l.created_at,
       l.updated_at,
       k.nama_kategori
     FROM laporan AS l
     INNER JOIN warga AS w ON w.id = l.warga_id
     LEFT JOIN kategori_laporan AS k ON k.id = l.kategori_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY l.created_at DESC, l.id DESC
     LIMIT ? OFFSET ?`,
    params
  );

  return rows;
}

export async function countMobileReportHistory(
  userId: number,
  status = ""
): Promise<number> {
  const conditions = ["w.user_id = ?"];
  const params: (number | string)[] = [userId];

  if (status) {
    conditions.push("l.status = ?");
    params.push(status);
  }

  const [rows] = await db.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total
     FROM laporan AS l
     INNER JOIN warga AS w ON w.id = l.warga_id
     WHERE ${conditions.join(" AND ")}`,
    params
  );

  return Number(rows[0]?.total ?? 0);
}

export async function getMobileReportHistorySummary(
  userId: number
): Promise<MobileReportHistorySummary> {
  const [rows] = await db.query<RowDataPacket[]>(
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
  );

  const summary = rows[0];
  return {
    total: Number(summary?.total ?? 0),
    menunggu: Number(summary?.menunggu ?? 0),
    diproses: Number(summary?.diproses ?? 0),
    selesai: Number(summary?.selesai ?? 0),
    ditolak: Number(summary?.ditolak ?? 0),
  };
}
