import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

const IMAGE_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml"
]);

const VIDEO_MIME_TYPES = new Set(["video/webm", "video/mp4"]);
const MODEL_3D_MIME_TYPES = new Set(["model/gltf-binary", "model/gltf+json"]);

const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 MB
const MAX_MEDIA_BYTES = 20 * 1024 * 1024; // 20 MB for 3D models & clips

export type UploadedMediaKind = "image" | "video" | "model3d";

function sanitizeSvg(svgBuffer: Buffer): Buffer {
  let content = svgBuffer.toString("utf8");
  content = content
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/on[a-z]+\s*=\s*"[^"]*"/gi, "")
    .replace(/on[a-z]+\s*=\s*'[^']*'/gi, "")
    .replace(/javascript:/gi, "");
  return Buffer.from(content, "utf8");
}

function detectMedia(file: File): {
  kind: UploadedMediaKind;
  ext: string;
  mimeType: string;
} | null {
  const lowerName = file.name.toLowerCase();

  if (IMAGE_MIME_TYPES.has(file.type)) {
    const ext =
      file.type === "image/png"
        ? ".png"
        : file.type === "image/jpeg"
        ? ".jpg"
        : file.type === "image/webp"
        ? ".webp"
        : ".svg";
    return { kind: "image", ext, mimeType: file.type };
  }

  if (VIDEO_MIME_TYPES.has(file.type) || lowerName.endsWith(".webm") || lowerName.endsWith(".mp4")) {
    const isWebm = file.type === "video/webm" || lowerName.endsWith(".webm");
    return {
      kind: "video",
      ext: isWebm ? ".webm" : ".mp4",
      mimeType: isWebm ? "video/webm" : "video/mp4"
    };
  }

  if (
    MODEL_3D_MIME_TYPES.has(file.type) ||
    lowerName.endsWith(".glb") ||
    lowerName.endsWith(".gltf")
  ) {
    const isGlb = file.type === "model/gltf-binary" || lowerName.endsWith(".glb");
    return {
      kind: "model3d",
      ext: isGlb ? ".glb" : ".gltf",
      mimeType: isGlb ? "model/gltf-binary" : "model/gltf+json"
    };
  }

  return null;
}

export async function saveUploadedImage(
  file: File,
  folder: string
): Promise<{ url: string; storageKey: string; mimeType: string; mediaKind: UploadedMediaKind }> {
  const detected = detectMedia(file);
  if (!detected) {
    throw new Error("Only PNG, JPG, WebP, SVG, WebM/MP4 clips, or GLB/GLTF 3D models are allowed.");
  }

  const maxBytes = detected.kind === "image" ? MAX_IMAGE_BYTES : MAX_MEDIA_BYTES;
  if (file.size <= 0 || file.size > maxBytes) {
    throw new Error(
      detected.kind === "image"
        ? "Image must be smaller than 6 MB."
        : "3D model or video clip must be smaller than 20 MB."
    );
  }

  const safeFolder = folder.replace(/[^a-z0-9-_]/gi, "") || "general";
  const filename = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${detected.ext}`;
  const raw = Buffer.from(await file.arrayBuffer());
  const finalBuf = detected.mimeType === "image/svg+xml" ? sanitizeSvg(raw) : raw;

  // Local driver writes to public/uploads; S3/R2 driver can be wired cleanly when STORAGE_DRIVER=s3
  const dir = path.join(process.cwd(), "public", "uploads", safeFolder);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, filename), finalBuf);

  const storageKey = `${safeFolder}/${filename}`;
  return {
    url: `/uploads/${storageKey}`,
    storageKey,
    mimeType: detected.mimeType,
    mediaKind: detected.kind
  };
}
