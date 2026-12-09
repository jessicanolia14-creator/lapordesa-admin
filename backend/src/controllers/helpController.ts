import type { Request, Response } from "express";
import {
  createHelpFaq,
  deactivateHelpFaq,
  getHelpContactSettings,
  listAdminHelpFaq,
  saveHelpContactSettings,
  updateHelpFaq,
  type HelpContactSettings,
  type HelpFaqInput,
} from "../models/helpModel.js";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseFaqInput(value: unknown): HelpFaqInput | null {
  if (!isRecord(value)) return null;
  const pertanyaan = typeof value.pertanyaan === "string" ? value.pertanyaan.trim() : "";
  const jawaban = typeof value.jawaban === "string" ? value.jawaban.trim() : "";
  const urutan = value.urutan === undefined ? 0 : value.urutan;
  const aktif = value.aktif === undefined ? true : value.aktif;

  if (
    !pertanyaan || pertanyaan.length > 255 ||
    !jawaban || jawaban.length > 5000 ||
    typeof urutan !== "number" || !Number.isSafeInteger(urutan) || urutan < 0 || urutan > 10000 ||
    typeof aktif !== "boolean"
  ) return null;

  return { pertanyaan, jawaban, urutan, aktif };
}

function parseContactString(
  value: unknown,
  maxLength: number
): string | null | undefined {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return undefined;
  const normalized = value.trim();
  if (normalized.length > maxLength) return undefined;
  return normalized || null;
}

export async function getAdminHelpFaq(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json({ success: true, data: await listAdminHelpFaq() });
  } catch (error) {
    console.error("Gagal mengambil FAQ bantuan:", error);
    res.status(500).json({ success: false, message: "Gagal mengambil FAQ bantuan." });
  }
}

export async function createAdminHelpFaq(req: Request, res: Response): Promise<void> {
  const input = parseFaqInput(req.body);
  if (!input) {
    res.status(400).json({ success: false, message: "Pertanyaan, jawaban, urutan, atau status FAQ tidak valid." });
    return;
  }

  try {
    const faq = await createHelpFaq(input);
    if (!faq) {
      res.status(500).json({ success: false, message: "FAQ gagal disimpan." });
      return;
    }
    res.status(201).json({ success: true, data: faq });
  } catch (error) {
    console.error("Gagal menambahkan FAQ:", error);
    res.status(500).json({ success: false, message: "Gagal menambahkan FAQ." });
  }
}

export async function updateAdminHelpFaq(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({ success: false, message: "ID FAQ tidak valid." });
    return;
  }
  const input = parseFaqInput(req.body);
  if (!input) {
    res.status(400).json({ success: false, message: "Pertanyaan, jawaban, urutan, atau status FAQ tidak valid." });
    return;
  }

  try {
    const faq = await updateHelpFaq(id, input);
    if (!faq) {
      res.status(404).json({ success: false, message: "FAQ tidak ditemukan." });
      return;
    }
    res.status(200).json({ success: true, data: faq });
  } catch (error) {
    console.error("Gagal memperbarui FAQ:", error);
    res.status(500).json({ success: false, message: "Gagal memperbarui FAQ." });
  }
}

export async function deactivateAdminHelpFaq(req: Request, res: Response): Promise<void> {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({ success: false, message: "ID FAQ tidak valid." });
    return;
  }

  try {
    const found = await deactivateHelpFaq(id);
    if (!found) {
      res.status(404).json({ success: false, message: "FAQ tidak ditemukan." });
      return;
    }
    res.status(200).json({ success: true, message: "FAQ berhasil dinonaktifkan." });
  } catch (error) {
    console.error("Gagal menonaktifkan FAQ:", error);
    res.status(500).json({ success: false, message: "Gagal menonaktifkan FAQ." });
  }
}

export async function getAdminHelpContacts(_req: Request, res: Response): Promise<void> {
  try {
    res.status(200).json({ success: true, data: await getHelpContactSettings() });
  } catch (error) {
    console.error("Gagal mengambil kontak bantuan:", error);
    res.status(500).json({ success: false, message: "Gagal mengambil kontak bantuan." });
  }
}

export async function updateAdminHelpContacts(req: Request, res: Response): Promise<void> {
  if (!isRecord(req.body)) {
    res.status(400).json({ success: false, message: "Format kontak tidak valid." });
    return;
  }

  const whatsappUrl = parseContactString(req.body.whatsapp_url, 500);
  const telepon = parseContactString(req.body.telepon, 50);
  const email = parseContactString(req.body.email, 254);
  const jamOperasional = parseContactString(req.body.jam_operasional, 200);
  if (
    whatsappUrl === undefined || telepon === undefined || email === undefined || jamOperasional === undefined ||
    (whatsappUrl !== null && (!URL.canParse(whatsappUrl) || new URL(whatsappUrl).protocol !== "https:")) ||
    (telepon !== null && !/^[+0-9().\s-]{6,50}$/.test(telepon)) ||
    (email !== null && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
  ) {
    res.status(400).json({ success: false, message: "Data kontak bantuan tidak valid." });
    return;
  }

  const contacts: HelpContactSettings = {
    whatsapp_url: whatsappUrl,
    telepon,
    email,
    jam_operasional: jamOperasional,
  };

  try {
    res.status(200).json({ success: true, data: await saveHelpContactSettings(contacts) });
  } catch (error) {
    console.error("Gagal menyimpan kontak bantuan:", error);
    res.status(500).json({ success: false, message: "Gagal menyimpan kontak bantuan." });
  }
}
