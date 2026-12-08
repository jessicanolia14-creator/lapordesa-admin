
import type { Request, Response, NextFunction } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";

export interface AuthenticatedMobileRequest extends Request {
  mobileUser?: {
    id: number;
    role: "warga";
  };
}

export function requireMobileAuth(
  req: AuthenticatedMobileRequest,
  res: Response,
  next: NextFunction
): void {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    res.status(401).json({
      success: false,
      message: "Token autentikasi diperlukan.",
    });
    return;
  }

  const token = authorization.slice(7).trim();
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret || jwtSecret.length < 32) {
    res.status(500).json({
      success: false,
      message: "Konfigurasi autentikasi server belum siap.",
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, jwtSecret, {
      algorithms: ["HS256"],
    });

    if (
      typeof decoded === "string" ||
      typeof (decoded as JwtPayload).id !== "number" ||
      (decoded as JwtPayload).role !== "warga"
    ) {
      res.status(403).json({
        success: false,
        message: "Akses tidak diizinkan.",
      });
      return;
    }

    const payload = decoded as JwtPayload;

    req.mobileUser = {
      id: payload.id as number,
      role: "warga",
    };

    next();
  } catch {
    res.status(401).json({
      success: false,
      message: "Token tidak valid atau sudah kedaluwarsa.",
    });
  }
}