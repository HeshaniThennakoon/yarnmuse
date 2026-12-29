import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml"
]);

const MAX_BYTES = 6 * 1024 * 1024; // 6 MB

function sanitizeSvg(svgBuffer: Buffer): Buffer {
  let content = svgBuffer.toString("utf8");
  content = content
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/on[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/on[a-z]+\s*=\s*'[^']*'/gi, "")
    .replace(/javascript:/gi, "");
  return Buffer.from(content, "utf8");
}

function extForMime(mime: string): string {
  switch (mime) {
    case "image/png":
      return ".png";
    case "image/jpeg":
      return ".jpg";
    case "image/webp":
      return ".webp";
    case "image/svg+xml":
      return ".svg";
    default:
      return ".bin";
  }
}

export async function saveUploadedImage(
  file: File,
  folder: string
): Promise<{ url: string; storageKey: string; mimeType: string }> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error("Only PNG, JPG, WebP, or SVG images are allowed.");
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    throw new Error("Image must be smaller than 6 MB.");
  }

  const safeFolder = folder.replace(/[^a-z0-9-_]/gi, "") || "general";
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${extForMime(file.type)}`;
  const raw = Buffer.from(await file.arrayBuffer());
  const finalBuf = file.type === "image/svg+xml" ? sanitizeSvg(raw) : raw;

  // Local driver writes to public/uploads; S3/R2 driver can be wired cleanly when STORAGE_DRIVER=s3
  const dir = path.join(process.cwd(), "public", "uploads", safeFolder);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), finalBuf);

  const storageKey = `${safeFolder}/${filename}`;
  return {
    url: `/uploads/${storageKey}`,
    storageKey,
    mimeType: file.type
  };
}
