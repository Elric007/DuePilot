import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { ValidationError, AppError } from "@/lib/errors/app-error";

export const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
] as const;

export type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

const MIME_TO_EXT: Record<AllowedMimeType, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

export interface ValidatedFile {
  buffer: Buffer;
  mimeType: AllowedMimeType;
  extension: string;
  sizeBytes: number;
  sha256Hash: string;
  originalName: string;
}

/**
 * Inspects file magic bytes so client-supplied MIME types or extensions are never trusted.
 */
export function detectMimeFromMagicBytes(buffer: Buffer): AllowedMimeType | null {
  if (buffer.length < 8) return null;

  // PDF: %PDF-
  if (
    buffer[0] === 0x25 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x44 &&
    buffer[3] === 0x46 &&
    buffer[4] === 0x2d
  ) {
    return "application/pdf";
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "image/png";
  }

  return null;
}

export function validateUploadedFile(
  buffer: Buffer,
  originalName: string,
  declaredMime?: string
): ValidatedFile {
  if (buffer.length === 0) {
    throw new ValidationError("Uploaded file is empty");
  }

  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new ValidationError("File exceeds maximum allowed size of 15 MB");
  }

  const detectedMime = detectMimeFromMagicBytes(buffer);
  if (!detectedMime) {
    throw new ValidationError(
      "Unsupported file format. Only valid PDF, JPG, and PNG files are allowed."
    );
  }

  if (declaredMime && declaredMime !== detectedMime && !(declaredMime === "image/jpg" && detectedMime === "image/jpeg")) {
    throw new ValidationError("File content does not match declared MIME type");
  }

  const sha256Hash = crypto.createHash("sha256").update(buffer).digest("hex");
  const safeName = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || `document.${MIME_TO_EXT[detectedMime]}`;

  return {
    buffer,
    mimeType: detectedMime,
    extension: MIME_TO_EXT[detectedMime],
    sizeBytes: buffer.length,
    sha256Hash,
    originalName: safeName,
  };
}

function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function getBucketName(): string {
  return process.env.SUPABASE_STORAGE_BUCKET || "duepilot-documents";
}

const LOCAL_STORAGE_ROOT = path.resolve(process.cwd(), ".duepilot-storage");

export function buildStoragePath(
  workspaceId: string,
  documentId: string,
  versionNumber: number,
  extension: string
): string {
  const uuid = crypto.randomUUID();
  return `workspaces/${workspaceId}/docs/${documentId}/v${versionNumber}/${uuid}.${extension}`;
}

export async function putPrivateObject(
  storagePath: string,
  buffer: Buffer,
  mimeType: AllowedMimeType
): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { error } = await supabase.storage
      .from(getBucketName())
      .upload(storagePath, buffer, {
        contentType: mimeType,
        upsert: false,
      });
    if (error) {
      throw new AppError(`Storage upload failed: ${error.message}`, 502, "STORAGE_ERROR");
    }
    return;
  }

  // Local private storage fallback for development/testing without Supabase credentials
  const fullPath = path.resolve(LOCAL_STORAGE_ROOT, storagePath);
  if (!fullPath.startsWith(LOCAL_STORAGE_ROOT)) {
    throw new ValidationError("Invalid storage path");
  }
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);
}

export async function getPrivateObjectBytes(storagePath: string): Promise<Buffer> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.storage
      .from(getBucketName())
      .download(storagePath);
    if (error || !data) {
      throw new AppError(
        `Storage download failed: ${error?.message ?? "Missing data"}`,
        502,
        "STORAGE_ERROR"
      );
    }
    return Buffer.from(await data.arrayBuffer());
  }

  const fullPath = path.resolve(LOCAL_STORAGE_ROOT, storagePath);
  if (!fullPath.startsWith(LOCAL_STORAGE_ROOT)) {
    throw new ValidationError("Invalid storage path");
  }
  return fs.readFile(fullPath);
}

export async function deletePrivateObject(storagePath: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (supabase) {
    await supabase.storage.from(getBucketName()).remove([storagePath]);
    return;
  }

  const fullPath = path.resolve(LOCAL_STORAGE_ROOT, storagePath);
  if (fullPath.startsWith(LOCAL_STORAGE_ROOT)) {
    await fs.rm(fullPath, { force: true });
  }
}

export function signLocalDownloadToken(
  storagePath: string,
  ttlSeconds = 60
): string {
  const secret = process.env.AUTH_SECRET || "duepilot-local-dev-secret";
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${storagePath}|${expiresAt}`;
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  return Buffer.from(`${payload}|${sig}`).toString("base64url");
}

export function verifyLocalDownloadToken(token: string, expectedPath: string): boolean {
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split("|");
    if (parts.length !== 3) return false;
    const [storagePath, expStr, sig] = parts;
    if (storagePath !== expectedPath) return false;
    const expiresAt = Number(expStr);
    if (!Number.isFinite(expiresAt) || Math.floor(Date.now() / 1000) > expiresAt) {
      return false;
    }
    const secret = process.env.AUTH_SECRET || "duepilot-local-dev-secret";
    const expectedSig = crypto
      .createHmac("sha256", secret)
      .update(`${storagePath}|${expStr}`)
      .digest("hex");
    return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig));
  } catch {
    return false;
  }
}

export async function createSignedDownloadUrl(
  workspaceId: string,
  documentId: string,
  versionId: string,
  storagePath: string,
  ttlSeconds = 60
): Promise<string> {
  const supabase = getSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.storage
      .from(getBucketName())
      .createSignedUrl(storagePath, ttlSeconds);
    if (error || !data?.signedUrl) {
      throw new AppError(
        `Failed to create signed URL: ${error?.message ?? "Unknown"}`,
        502,
        "STORAGE_ERROR"
      );
    }
    return data.signedUrl;
  }

  const token = signLocalDownloadToken(storagePath, ttlSeconds);
  return `/api/v1/workspaces/${workspaceId}/documents/${documentId}/file?versionId=${encodeURIComponent(
    versionId
  )}&token=${encodeURIComponent(token)}`;
}
