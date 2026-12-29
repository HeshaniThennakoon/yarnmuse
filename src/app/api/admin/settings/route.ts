import { NextResponse } from "next/server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";

export async function POST(request: Request) {
  const staff = await requireStaff(["SUPER_ADMIN", "MANAGER"]);
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const raw = await request.json();

    if (raw.kind === "COMMERCE") {
      const b = z
        .object({
          currencyFormatMode: z.enum(["symbol", "code"]),
          showDecimals: z.boolean(),
          codEnabled: z.boolean(),
          bankTransferEnabled: z.boolean(),
          lowStockThreshold: z.number().int().min(1),
          freeShippingThresholdCents: z.number().int().min(0),
          giftWrapEnabled: z.boolean(),
          giftWrapFeeCents: z.number().int().min(0)
        })
        .parse(raw);

      await db.commerceSettings.update({
        where: { id: "default" },
        data: b
      });
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true });
    }

    if (raw.kind === "BANK_SAVE") {
      const b = z
        .object({
          id: z.string().uuid().optional(),
          bankName: z.string().min(2),
          branch: z.string().optional().default(""),
          accountName: z.string().min(2),
          accountNumber: z.string().min(2),
          instructions: z.string().optional().default(""),
          active: z.boolean().default(true)
        })
        .parse(raw);

      if (b.id) {
        await db.bankAccount.update({
          where: { id: b.id },
          data: {
            bankName: b.bankName,
            branch: b.branch,
            accountName: b.accountName,
            accountNumber: b.accountNumber,
            instructions: b.instructions,
            active: b.active
          }
        });
      } else {
        await db.bankAccount.create({
          data: {
            bankName: b.bankName,
            branch: b.branch,
            accountName: b.accountName,
            accountNumber: b.accountNumber,
            instructions: b.instructions,
            active: b.active
          }
        });
      }
      return NextResponse.json({ ok: true });
    }

    if (raw.kind === "ZONE_FEE") {
      const b = z.object({ id: z.string().uuid(), feeCents: z.number().int().min(0) }).parse(raw);
      await db.shippingZone.update({
        where: { id: b.id },
        data: { feeCents: b.feeCents }
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Unknown setting action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not save settings." },
      { status: 400 }
    );
  }
}
