
import express, { type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";

import db from "./config/db.js";
import apiRoutes from "./routes/routes.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json({ limit: "8mb" }));

app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Backend LaporDesa berhasil jalan!",
  });
});

app.get("/api/test-db", async (_req, res) => {
  try {
    const [rows] = await db.query("SELECT 1 AS test");

    res.status(200).json({
      success: true,
      message: "Database berhasil terhubung!",
      data: rows,
    });
  } catch (error) {
    console.error("Database connection error:", error);

    res.status(500).json({
      success: false,
      message: "Database gagal terhubung!",
    });
  }
});

// Semua endpoint API dikumpulkan melalui routes.ts
app.use("/api", apiRoutes);

// Handler endpoint yang tidak ditemukan
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: "Endpoint tidak ditemukan.",
  });
});

// Centralized error handler
app.use((error: Error & { status?: number; type?: string }, _req: Request, res: Response, _next: NextFunction) => {
  console.error("Server error:", error);

  if (res.headersSent) {
    return;
  }

  if (error.type === "entity.parse.failed") {
    res.status(400).json({
      success: false,
      message: "Format JSON tidak valid.",
    });
    return;
  }

  if (error.type === "entity.too.large") {
    res.status(413).json({
      success: false,
      message: "Ukuran request terlalu besar.",
    });
    return;
  }

  const status =
    typeof error.status === "number" &&
    error.status >= 400 &&
    error.status <= 599
      ? error.status
      : 500;

  res.status(status).json({
    success: false,
    message:
      status === 500
        ? "Terjadi kesalahan pada server."
        : error.message,
  });
});

export default app;
