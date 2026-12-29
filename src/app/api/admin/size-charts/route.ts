import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";
import { slugify } from "@/lib/utils";

export async function POST(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = z
      .object({
        id: z.string().uuid().optional(),
        name: z.string().min(2),
        diagramImageUrl: z.string().optional().default(""),
        fitNote: z.string().optional().default(""),
        modelNote: z.string().optional().default(""),
        defaultUnit: z.enum(["cm", "in"]).optional().default("cm"),
        columns: z.array(z.string()).min(1),
        showGuides: z.boolean().optional().default(true),
        rows: z.array(
          z.object({
            sizeLabel: z.string().min(1),
            valuesCm: z.array(z.number())
          })
        )
      })
      .parse(await request.json());

    let chartId = body.id;
    if (chartId) {
      await db.sizeChart.update({
        where: { id: chartId },
        data: {
          name: body.name,
          diagramImageUrl: body.diagramImageUrl,
          fitNote: body.fitNote,
          modelNote: body.modelNote,
          defaultUnit: body.defaultUnit,
          columns: body.columns,
          showGuides: body.showGuides
        }
      });
      await db.sizeChartRow.deleteMany({ where: { sizeChartId: chartId } });
    } else {
      const created = await db.sizeChart.create({
        data: {
          name: body.name,
          slug: `${slugify(body.name)}-${Date.now().toString().slice(-4)}`,
          diagramImageUrl: body.diagramImageUrl,
          diagramType: body.diagramImageUrl ? "custom_image" : "shirt",
          fitNote: body.fitNote,
          modelNote: body.modelNote,
          defaultUnit: body.defaultUnit,
          columns: body.columns,
          showGuides: body.showGuides
        }
      });
      chartId = created.id;
    }

    await db.sizeChartRow.createMany({
      data: body.rows.map((r, i) => ({
        sizeChartId: chartId!,
        sizeLabel: r.sizeLabel,
        valuesCm: r.valuesCm,
        sortOrder: i + 1
      }))
    });

    revalidatePath("/shop");
    return NextResponse.json({ ok: true, id: chartId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save size chart." },
      { status: 400 }
    );
  }
}
