import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";

const PaletteSchema = z.object({
  bg: z.string(),
  surface: z.string(),
  blush: z.string(),
  wash: z.string(),
  taupe: z.string(),
  cta: z.string(),
  ink: z.string(),
  muted: z.string(),
  border: z.string(),
  ratingGold: z.string(),
  barBg: z.string(),
  barText: z.string()
});

export async function PUT(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = z
      .object({
        brandName: z.string().min(1),
        tagline: z.string().optional().default(""),
        phone: z.string().optional().default(""),
        email: z.string().optional().default(""),
        lightLogoUrl: z.string().optional().default(""),
        darkLogoUrl: z.string().optional().default(""),
        logoMaxHeightPx: z.number().int().min(24).max(56).optional().default(42),
        announcementEnabled: z.boolean().optional().default(true),
        announcementText: z.string().optional().default(""),
        footerCopyright: z.string().optional().default(""),
        showThemeIconToggle: z.boolean().optional().default(true),
        lightTokens: PaletteSchema,
        darkTokens: PaletteSchema
      })
      .parse(await request.json());

    await db.storeSettings.update({
      where: { id: "default" },
      data: {
        brandName: body.brandName,
        tagline: body.tagline,
        phone: body.phone,
        email: body.email,
        lightLogoUrl: body.lightLogoUrl,
        darkLogoUrl: body.darkLogoUrl,
        logoMaxHeightPx: body.logoMaxHeightPx,
        announcementEnabled: body.announcementEnabled,
        announcementText: body.announcementText,
        footerCopyright: body.footerCopyright
      }
    });

    await db.themeConfig.update({
      where: { id: "default" },
      data: {
        lightTokens: body.lightTokens,
        darkTokens: body.darkTokens,
        showThemeIconToggle: body.showThemeIconToggle,
        status: "PUBLISHED"
      }
    });

    await db.auditLog.create({
      data: {
        actorId: staff.id,
        actorLabel: staff.email,
        entity: "store_settings",
        entityId: "default",
        action: "UPDATE",
        summary: `Updated brand "${body.brandName}", logo auto-fit (${body.logoMaxHeightPx}px) & Light/Dark palette`
      }
    });

    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save brand settings." },
      { status: 400 }
    );
  }
}
