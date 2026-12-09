
import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import {
  createMobileWarga,
  getMobileUserByPhone,
} from "../models/mobileAuthModel.js";

export async function registerMobile(
  req: Request,
  res: Response
): Promise<void> {
  try {
    
    const nama = String(req.body?.nama ?? "").trim();
    const no_telepon = String(req.body?.no_telepon ?? "").trim();
    const password = String(req.body?.password ?? "");
    const konfirmasi_password = String(
      req.body?.konfirmasi_password ?? ""
    );
    const alamat = String(req.body?.alamat ?? "").trim();
    const rt = String(req.body?.rt ?? "").trim();
    const rw = "RW 01";

    if (
      !nama ||
      !no_telepon ||
      !password ||
      !konfirmasi_password ||
      !alamat ||
      !rt ||
      !rw
    ) {
      res.status(400).json({
        success: false,
        message: "Semua data registrasi wajib diisi.",
      });
      return;
    }

    if (!/^0[0-9]{9,12}$/.test(no_telepon)) {
      res.status(400).json({
        success: false,
        message: "Nomor HP harus 10–13 digit dan diawali 0.",
      });
      return;
    }

    if (rt !== "RT 01" && rt !== "RT 02") {
      res.status(400).json({
        success: false,
        message: "Pilihan RT tidak valid.",
      });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({
        success: false,
        message: "Password minimal 6 karakter.",
      });
      return;
    }

    if (password !== konfirmasi_password) {
      res.status(400).json({
        success: false,
        message: "Konfirmasi password tidak sesuai.",
      });
      return;
    }

    const existingUser = await getMobileUserByPhone(no_telepon);

    if (existingUser) {
      res.status(409).json({
        success: false,
        message: "Nomor HP sudah terdaftar.",
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const userId = await createMobileWarga({
      nama,
      no_telepon,
      passwordHash,
      alamat,
      rt,
      rw,
    });

    res.status(201).json({
      success: true,
      message: "Registrasi berhasil.",
      data: {
        id: userId,
        nama,
        no_telepon,
        role: "warga",
      },
    });
  } catch (error) {
    console.error("Registrasi warga gagal:", error);

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat registrasi.",
    });
  }
}

export async function loginMobile(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const no_telepon = String(req.body?.no_telepon ?? "").trim();
    const password = String(req.body?.password ?? "");

    if (!no_telepon || !password) {
      res.status(400).json({
        success: false,
        message: "Nomor HP dan password wajib diisi.",
      });
      return;
    }

    const user = await getMobileUserByPhone(no_telepon);

    if (!user || !(await bcrypt.compare(password, user.password))) {
      res.status(401).json({
        success: false,
        message: "Nomor HP atau password salah.",
      });
      return;
    }


const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 32) {
  console.error("JWT_SECRET belum dikonfigurasi dengan benar.");
  res.status(500).json({
    success: false,
    message: "Konfigurasi autentikasi server belum siap.",
  });
  return;
}

const token = jwt.sign(
  {
    id: user.id,
    role: user.role,
  },
  jwtSecret,
  {
    algorithm: "HS256",
    expiresIn: "1h",
  }
);
    
  
res.status(200).json({
  success: true,
  message: "Login berhasil.",
  data: {
    id: user.id,
    nama: user.nama,
    no_telepon: user.no_telepon,
    alamat: user.alamat,
    foto_profil: user.foto_profil,
    rt: user.rt,
    rw: user.rw,
    role: user.role,
    token,
  },
});
  } catch (error) {
    console.error("Login warga gagal:", error);

    res.status(500).json({
      success: false,
      message: "Terjadi kesalahan saat login.",
    });
  }
}
