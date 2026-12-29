import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { createSession, destroySession, isStaffRole, verifyPassword } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = z
      .object({
        email: z.string().email(),
        password: z.string().min(1)
      })
      .parse(await request.json());

    const user = await db.user.findUnique({
      where: { email: body.email.toLowerCase() }
    });

    if (!user || !user.active || !isStaffRole(user.role)) {
      return NextResponse.json({ error: "Invalid admin credentials." }, { status: 401 });
    }

    if (!verifyPassword(body.password, user.passwordHash)) {
      return NextResponse.json({ error: "Invalid admin credentials." }, { status: 401 });
    }

    await createSession(user.id);
    return NextResponse.json({ ok: true, name: user.name, role: user.role });
  } catch {
    return NextResponse.json({ error: "Please enter a valid email and password." }, { status: 400 });
  }
}

export async function DELETE() {
  await destroySession();
  return NextResponse.json({ ok: true });
}
