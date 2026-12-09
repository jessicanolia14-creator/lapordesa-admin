import type { Request, Response } from "express";
import { getMobileHelpContent } from "../../models/helpModel.js";

export async function getMobileHelp(_req: Request, res: Response): Promise<void> {
  try {
    const data = await getMobileHelpContent();
    res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("Gagal mengambil pusat bantuan:", error);
    res.status(500).json({ success: false, message: "Gagal mengambil pusat bantuan." });
  }
}
