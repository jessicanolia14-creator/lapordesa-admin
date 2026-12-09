import db from "../../config/db.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

interface MobileNotification extends RowDataPacket {
  id: number;
  laporan_id: number | null;
  type: "laporan_baru" | "status_laporan";
  title: string;
  message: string;
  is_read: number;
  created_at: Date;
  read_at: Date | null;
}

interface UnreadCount extends RowDataPacket {
  total: number;
}

export async function listMobileNotifications(userId: number) {
  const [[items], [counts]] = await Promise.all([
    db.query<MobileNotification[]>(
      `SELECT id, laporan_id, type, title, message, is_read, created_at, read_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC, id DESC
       LIMIT 100`,
      [userId]
    ),
    db.query<UnreadCount[]>(
      "SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? AND is_read = 0",
      [userId]
    ),
  ]);

  return { data: items, total: items.length, unreadCount: Number(counts[0]?.total ?? 0) };
}

export async function markMobileNotificationRead(userId: number, notificationId: number): Promise<boolean> {
  const [result] = await db.execute<ResultSetHeader>(
    `UPDATE notifications
     SET is_read = 1, read_at = CURRENT_TIMESTAMP
     WHERE id = ? AND user_id = ? AND is_read = 0`,
    [notificationId, userId]
  );
  return result.affectedRows > 0;
}

export async function markAllMobileNotificationsRead(userId: number): Promise<number> {
  const [result] = await db.execute<ResultSetHeader>(
    `UPDATE notifications
     SET is_read = 1, read_at = CURRENT_TIMESTAMP
     WHERE user_id = ? AND is_read = 0`,
    [userId]
  );
  return result.affectedRows;
}
