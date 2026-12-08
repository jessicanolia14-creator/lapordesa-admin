
import db from "../../config/db.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

export interface MobileUser extends RowDataPacket {
  id: number;
  nama: string;
  no_telepon: string;
  password: string;
  role: "admin" | "warga";
  alamat: string | null;
  rt: string | null;
  rw: string | null;
}

export interface RegisterWargaData {
  nama: string;
  no_telepon: string;
  passwordHash: string;
  alamat: string;
  rt: string;
  rw: string;
}

export async function getMobileUserByPhone(
  phone: string
): Promise<MobileUser | null> {
  const [rows] = await db.query<MobileUser[]>(
    `SELECT
       u.id,
       u.nama,
       u.no_telepon,
       u.password,
       u.role,
       COALESCE(w.alamat, u.alamat) AS alamat,
       w.rt,
       w.rw
     FROM users AS u
     LEFT JOIN warga AS w ON w.user_id = u.id
     WHERE u.no_telepon = ? AND u.role = 'warga'
     LIMIT 1`,
    [phone]
  );

  return rows[0] ?? null;
}

export async function createMobileWarga(
  data: RegisterWargaData
): Promise<number> {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [userResult] =
      await connection.execute<ResultSetHeader>(
        `INSERT INTO users
         (nama, email, password, role, no_telepon, alamat)
         VALUES (?, NULL, ?, 'warga', ?, ?)`,
        [
          data.nama,
          data.passwordHash,
          data.no_telepon,
          data.alamat,
        ]
      );

    const userId = userResult.insertId;

    await connection.execute(
      `INSERT INTO warga
       (user_id, nama, alamat, no_telepon, rt, rw)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        data.nama,
        data.alamat,
        data.no_telepon,
        data.rt,
        data.rw,
      ]
    );

    await connection.commit();

    return userId;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}
