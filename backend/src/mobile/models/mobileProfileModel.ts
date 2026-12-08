
import db from "../../config/db.js";
import type { ResultSetHeader } from "mysql2";

export interface UpdateMobileProfileData {
  nama: string;
  no_telepon: string;
  alamat: string;
  rt: string;
}

export async function updateMobileProfile(
  userId: number,
  data: UpdateMobileProfileData
): Promise<void> {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    // Pastikan pengguna yang diperbarui adalah warga.
    const [userResult] =
      await connection.execute<ResultSetHeader>(
        `UPDATE users
         SET nama = ?, no_telepon = ?, alamat = ?
         WHERE id = ? AND role = 'warga'`,
        [
          data.nama,
          data.no_telepon,
          data.alamat,
          userId,
        ]
      );

    if (userResult.affectedRows !== 1) {
      throw new Error("Akun warga tidak ditemukan.");
    }

    // Perbarui data pada tabel warga.
    const [wargaResult] =
      await connection.execute<ResultSetHeader>(
        `UPDATE warga
         SET nama = ?, no_telepon = ?, alamat = ?, rt = ?
         WHERE user_id = ?`,
        [
          data.nama,
          data.no_telepon,
          data.alamat,
          data.rt,
          userId,
        ]
      );

    if (wargaResult.affectedRows !== 1) {
      throw new Error("Data profil warga tidak ditemukan.");
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}