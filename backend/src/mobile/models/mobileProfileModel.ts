
import db from "../../config/db.js";
import type { RowDataPacket } from "mysql2";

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

    // Validasi relasi akun dan warga secara terkunci sebelum menyimpan.
    const [profileRows] = await connection.execute<RowDataPacket[]>(
      `SELECT u.id, w.id AS warga_id
       FROM users AS u
       INNER JOIN warga AS w ON w.user_id = u.id
       WHERE u.id = ? AND u.role = 'warga'
       FOR UPDATE`,
      [userId]
    );

    if (profileRows.length !== 1) {
      throw new Error("Data profil warga tidak ditemukan.");
    }

    await connection.execute(
      `UPDATE users
       SET nama = ?, no_telepon = ?, alamat = ?
       WHERE id = ? AND role = 'warga'`,
      [data.nama, data.no_telepon, data.alamat, userId]
    );

    await connection.execute(
      `UPDATE warga
       SET nama = ?, no_telepon = ?, alamat = ?, rt = ?
       WHERE user_id = ?`,
      [data.nama, data.no_telepon, data.alamat, data.rt, userId]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}