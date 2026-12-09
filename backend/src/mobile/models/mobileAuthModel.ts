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
  foto_profil: string | null;
}

export interface MobileProfile extends RowDataPacket {
  id: number;
  nama: string;
  no_telepon: string | null;
  alamat: string | null;
  rt: string | null;
  rw: string | null;
  foto_profil: string | null;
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
       u.foto_profil,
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

export async function getMobileProfileById(
  userId: number
): Promise<MobileProfile | null> {
  const [rows] = await db.query<MobileProfile[]>(
    `SELECT
       u.id,
       u.nama,
       u.no_telepon,
       COALESCE(w.alamat, u.alamat) AS alamat,
       w.rt,
       w.rw,
       u.foto_profil
     FROM users AS u
     LEFT JOIN warga AS w ON w.user_id = u.id
     WHERE u.id = ? AND u.role = 'warga'
     LIMIT 1`,
    [userId]
  );

  return rows[0] ?? null;
}

export async function replaceMobileProfilePhoto(
  userId: number,
  photoUrl: string,
  publicId: string | null
): Promise<{ found: boolean; previousPublicId: string | null }> {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute<RowDataPacket[]>(
      `SELECT foto_profil_public_id
       FROM users
       WHERE id = ? AND role = 'warga'
       FOR UPDATE`,
      [userId]
    );

    if (rows.length !== 1) {
      await connection.rollback();
      return { found: false, previousPublicId: null };
    }

    const previousPublicId =
      typeof rows[0].foto_profil_public_id === "string"
        ? rows[0].foto_profil_public_id
        : null;

    await connection.execute<ResultSetHeader>(
      `UPDATE users
       SET foto_profil = ?, foto_profil_public_id = ?
       WHERE id = ? AND role = 'warga'`,
      [photoUrl, publicId, userId]
    );
    await connection.commit();

    return { found: true, previousPublicId };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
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
