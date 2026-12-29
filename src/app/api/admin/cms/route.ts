import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db, Prisma } from "@/db";
import { requireStaff } from "@/lib/auth";

export async function POST(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const raw = await request.json();

    if (raw.kind === "SECTION_UPDATE") {
      const b = z
        .object({
          id: z.string().uuid(),
          enabled: z.boolean(),
          sortOrder: z.number().int(),
          config: z.record(z.unknown())
        })
        .parse(raw);
      await db.pageSection.update({
        where: { id: b.id },
        data: {
          enabled: b.enabled,
          sortOrder: b.sortOrder,
          config: b.config as Prisma.InputJsonValue
        }
      });
      revalidatePath("/");
      return NextResponse.json({ ok: true });
    }

    if (raw.kind === "PAGE_UPDATE") {
      const b = z
        .object({
          id: z.string().uuid(),
          title: z.string().min(1),
          contentMarkdown: z.string(),
          published: z.boolean()
        })
        .parse(raw);
      await db.page.update({
        where: { id: b.id },
        data: {
          title: b.title,
          contentMarkdown: b.contentMarkdown,
          published: b.published
        }
      });
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown CMS action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save CMS change." },
      { status: 400 }
    );
  }
}
