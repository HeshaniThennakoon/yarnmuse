import { NextResponse } from "next/server";
import { db } from "@/db";
import { requireStaff } from "@/lib/auth";

export async function POST() {
  const staff = await requireStaff();
  if (!staff) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await db.adminNotification.updateMany({
    where: { isRead: false },
    data: { isRead: true }
  });
  return NextResponse.json({ ok: true });
}
