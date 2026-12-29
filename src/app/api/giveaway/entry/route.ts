import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { normalizeSriLankaPhone } from "@/lib/utils";
import { emitAdminEvent } from "@/lib/realtime";

export async function POST(request: Request) {
  try {
    const body = z
      .object({
        slug: z.string().min(1),
        name: z.string().min(2),
        phone: z.string().min(9),
        email: z.string().optional().default(""),
        instagramHandle: z.string().optional().default("")
      })
      .parse(await request.json());

    const campaign = await db.giveawayCampaign.findUnique({
      where: { slug: body.slug }
    });

    if (!campaign || campaign.status !== "ACTIVE") {
      return NextResponse.json({ error: "This giveaway is closed or unavailable." }, { status: 400 });
    }

    const phone = normalizeSriLankaPhone(body.phone);
    await db.giveawayEntry.create({
      data: {
        campaignId: campaign.id,
        name: body.name,
        phone,
        email: body.email,
        instagramHandle: body.instagramHandle
      }
    });

    await db.adminNotification.create({
      data: {
        type: "GIVEAWAY_ENTRY",
        title: `New Giveaway Entry: ${campaign.title}`,
        message: `${body.name} (${phone}) entered the giveaway.`,
        linkHref: "/admin/promotions",
        isRead: false
      }
    });

    emitAdminEvent({
      type: "GIVEAWAY_ENTRY",
      title: `New Giveaway Entry`,
      message: `${body.name} entered ${campaign.title}`,
      linkHref: "/admin/promotions",
      createdAt: new Date().toISOString()
    });

    return NextResponse.json({ ok: true, message: "Entry confirmed! Good luck!" });
  } catch (err) {
    const msg = String(err);
    if (msg.includes("unique") || msg.includes("duplicate") || msg.includes("P2002")) {
      return NextResponse.json(
        { error: "This phone number has already entered this giveaway." },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: "Could not submit entry." }, { status: 400 });
  }
}
