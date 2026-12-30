import { NextResponse } from "next/server";
import { requireStaff } from "@/lib/auth";
import { saveUploadedImage } from "@/lib/storage";
import { db } from "@/db";

export async function POST(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") ?? "general");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const saved = await saveUploadedImage(file, folder);
    const asset = await db.mediaAsset.create({
      data: {
        url: saved.url,
        storageKey: saved.storageKey,
        mimeType: saved.mimeType,
        folder,
        altText: file.name
      }
    });

    return NextResponse.json({
      ...asset,
      mediaKind: saved.mediaKind
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
