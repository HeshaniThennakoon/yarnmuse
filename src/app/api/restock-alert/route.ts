import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";

export async function POST(request: Request) {
  try {
    const body = z
      .object({
        variantId: z.string().uuid(),
        contact: z.string().trim().min(5)
      })
      .parse(await request.json());

    const existing = await db.restockAlert.findFirst({
      where: {
        variantId: body.variantId,
        contact: body.contact,
        notified: false
      }
    });

    if (!existing) {
      await db.restockAlert.create({
        data: {
          variantId: body.variantId,
          contact: body.contact
        }
      });
    }

    return NextResponse.json({
      ok: true,
      message: "We'll notify you as soon as this item is back in stock!"
    });
  } catch {
    return NextResponse.json(
      { error: "Please enter a valid WhatsApp number or email." },
      { status: 400 }
    );
  }
}
