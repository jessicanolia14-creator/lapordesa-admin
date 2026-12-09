import { createHash } from "node:crypto";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

export class CloudStorageError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "CloudStorageError";
  }
}

interface CloudinaryUploadResponse {
  secure_url?: string;
  public_id?: string;
  error?: { message?: string };
}

interface CloudinaryDestroyResponse {
  result?: string;
  error?: { message?: string };
}

async function uploadImage(
  dataUrl: string,
  folder: string
): Promise<{ url: string; publicId: string | null }> {
  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(dataUrl);
  if (!match) {
    throw new CloudStorageError("Foto harus berupa JPG, PNG, atau WebP yang valid.", 400);
  }

  const photoBytes = Buffer.from(match[2], "base64");
  if (photoBytes.length === 0 || photoBytes.length > MAX_PHOTO_BYTES) {
    throw new CloudStorageError("Ukuran foto maksimal 5 MB.", 400);
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new CloudStorageError("Konfigurasi Cloudinary belum lengkap di server.", 500);
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signatureBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash("sha1").update(signatureBase).digest("hex");

  const form = new FormData();
  form.set("file", dataUrl);
  form.set("api_key", apiKey);
  form.set("timestamp", timestamp);
  form.set("folder", folder);
  form.set("signature", signature);

  let response: globalThis.Response;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`,
      { method: "POST", body: form }
    );
  } catch {
    throw new CloudStorageError("Tidak dapat terhubung ke penyimpanan foto.", 502);
  }

  const result = (await response.json().catch(() => ({}))) as CloudinaryUploadResponse;
  if (!response.ok || !result.secure_url) {
    console.error("Cloudinary upload gagal:", result.error?.message ?? response.statusText);
    throw new CloudStorageError("Foto gagal diunggah. Silakan coba lagi.", 502);
  }

  return {
    url: result.secure_url,
    publicId: result.public_id ?? null,
  };
}

export function uploadLaporanPhoto(
  dataUrl: string
): Promise<{ url: string; publicId: string | null }> {
  return uploadImage(dataUrl, "lapordesa/laporan");
}

export function uploadProfilePhoto(
  dataUrl: string
): Promise<{ url: string; publicId: string | null }> {
  return uploadImage(dataUrl, "lapordesa/profil");
}

export async function deleteCloudinaryPhoto(publicId: string): Promise<void> {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new CloudStorageError("Konfigurasi Cloudinary belum lengkap di server.", 500);
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signatureBase = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash("sha1").update(signatureBase).digest("hex");
  const form = new FormData();
  form.set("public_id", publicId);
  form.set("api_key", apiKey);
  form.set("timestamp", timestamp);
  form.set("signature", signature);

  let response: globalThis.Response;
  try {
    response = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`,
      { method: "POST", body: form }
    );
  } catch {
    throw new CloudStorageError("Tidak dapat terhubung ke penyimpanan foto.", 502);
  }

  const result = (await response.json().catch(() => ({}))) as CloudinaryDestroyResponse;
  if (!response.ok || (result.result !== "ok" && result.result !== "not found")) {
    console.error("Cloudinary menghapus foto gagal:", result.error?.message ?? response.statusText);
    throw new CloudStorageError("Foto lama gagal dihapus dari penyimpanan.", 502);
  }
}
