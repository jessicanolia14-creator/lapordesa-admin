import db from "../config/db.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

export interface HelpFaq extends RowDataPacket {
  id: number;
  pertanyaan: string;
  jawaban: string;
  urutan: number;
  aktif: number;
  created_at: Date;
  updated_at: Date;
}

export interface HelpFaqInput {
  pertanyaan: string;
  jawaban: string;
  urutan: number;
  aktif: boolean;
}

export interface HelpContactSettings {
  whatsapp_url: string | null;
  telepon: string | null;
  email: string | null;
  jam_operasional: string | null;
}

interface HelpContactRow extends RowDataPacket, HelpContactSettings {
  id: number;
  dikonfigurasi: number;
}

function envValue(key: string): string | null {
  return process.env[key]?.trim() || null;
}

export async function getHelpContactSettings(): Promise<HelpContactSettings> {
  const [rows] = await db.query<HelpContactRow[]>(
    `SELECT whatsapp_url, telepon, email, jam_operasional, dikonfigurasi
     FROM bantuan_kontak
     WHERE id = 1
     LIMIT 1`
  );
  const saved = rows[0];

  if (saved?.dikonfigurasi) {
    return {
      whatsapp_url: saved.whatsapp_url,
      telepon: saved.telepon,
      email: saved.email,
      jam_operasional: saved.jam_operasional,
    };
  }

  return {
    whatsapp_url: saved?.whatsapp_url ?? envValue("HELP_WHATSAPP_URL"),
    telepon: saved?.telepon ?? envValue("HELP_PHONE"),
    email: saved?.email ?? envValue("HELP_EMAIL"),
    jam_operasional: saved?.jam_operasional ?? envValue("HELP_HOURS"),
  };
}

interface MobileHelpFaq extends RowDataPacket {
  id: number;
  pertanyaan: string;
  jawaban: string;
}

export async function getMobileHelpContent() {
  const [faq] = await db.query<MobileHelpFaq[]>(
    `SELECT id, pertanyaan, jawaban
     FROM bantuan_faq
     WHERE aktif = 1
     ORDER BY urutan ASC, id ASC`
  );
  const contacts = await getHelpContactSettings();
  const saluran = [
    contacts.whatsapp_url
      ? { tipe: "whatsapp", label: "WhatsApp", nilai: contacts.whatsapp_url }
      : null,
    contacts.telepon
      ? { tipe: "telepon", label: "Telepon", nilai: contacts.telepon }
      : null,
    contacts.email
      ? { tipe: "email", label: "Email", nilai: contacts.email }
      : null,
  ].filter((channel) => channel !== null);

  return {
    faq,
    kontak: {
      saluran,
      jam_operasional: contacts.jam_operasional,
    },
  };
}

export async function listAdminHelpFaq(): Promise<HelpFaq[]> {
  const [rows] = await db.query<HelpFaq[]>(
    `SELECT id, pertanyaan, jawaban, urutan, aktif, created_at, updated_at
     FROM bantuan_faq
     ORDER BY urutan ASC, id ASC`
  );
  return rows;
}

export async function createHelpFaq(input: HelpFaqInput): Promise<HelpFaq | null> {
  const [result] = await db.execute<ResultSetHeader>(
    `INSERT INTO bantuan_faq (pertanyaan, jawaban, urutan, aktif)
     VALUES (?, ?, ?, ?)`,
    [input.pertanyaan, input.jawaban, input.urutan, input.aktif ? 1 : 0]
  );
  const [rows] = await db.query<HelpFaq[]>(
    `SELECT id, pertanyaan, jawaban, urutan, aktif, created_at, updated_at
     FROM bantuan_faq WHERE id = ? LIMIT 1`,
    [result.insertId]
  );
  return rows[0] ?? null;
}

export async function updateHelpFaq(
  id: number,
  input: HelpFaqInput
): Promise<HelpFaq | null> {
  const [existing] = await db.query<HelpFaq[]>(
    "SELECT id FROM bantuan_faq WHERE id = ? LIMIT 1",
    [id]
  );
  if (existing.length === 0) return null;

  await db.execute<ResultSetHeader>(
    `UPDATE bantuan_faq
     SET pertanyaan = ?, jawaban = ?, urutan = ?, aktif = ?
     WHERE id = ?`,
    [input.pertanyaan, input.jawaban, input.urutan, input.aktif ? 1 : 0, id]
  );
  const [rows] = await db.query<HelpFaq[]>(
    `SELECT id, pertanyaan, jawaban, urutan, aktif, created_at, updated_at
     FROM bantuan_faq WHERE id = ? LIMIT 1`,
    [id]
  );
  return rows[0] ?? null;
}

export async function deactivateHelpFaq(id: number): Promise<boolean> {
  const [existing] = await db.query<HelpFaq[]>(
    "SELECT id FROM bantuan_faq WHERE id = ? LIMIT 1",
    [id]
  );
  if (existing.length === 0) return false;

  await db.execute<ResultSetHeader>(
    "UPDATE bantuan_faq SET aktif = 0 WHERE id = ?",
    [id]
  );
  return true;
}

export async function saveHelpContactSettings(
  contacts: HelpContactSettings
): Promise<HelpContactSettings> {
  await db.execute<ResultSetHeader>(
    `INSERT INTO bantuan_kontak
       (id, whatsapp_url, telepon, email, jam_operasional, dikonfigurasi)
     VALUES (1, ?, ?, ?, ?, 1)
     ON DUPLICATE KEY UPDATE
       whatsapp_url = VALUES(whatsapp_url),
       telepon = VALUES(telepon),
       email = VALUES(email),
       jam_operasional = VALUES(jam_operasional),
       dikonfigurasi = 1`,
    [contacts.whatsapp_url, contacts.telepon, contacts.email, contacts.jam_operasional]
  );
  return getHelpContactSettings();
}
