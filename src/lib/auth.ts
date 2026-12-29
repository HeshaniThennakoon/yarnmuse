import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/db";

export const SESSION_COOKIE_NAME = "ym_session";
const SESSION_TTL_DAYS = 7;

export type StaffRole = "SUPER_ADMIN" | "MANAGER" | "WAREHOUSE" | "SUPPORT" | "CUSTOMER";

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function hashToken(rawToken: string): string {
  const secret = process.env.SESSION_SECRET ?? "dev-local-session-secret";
  return crypto.createHmac("sha256", secret).update(rawToken).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await db.session.create({
    data: { tokenHash, userId, expiresAt }
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    await db.session.deleteMany({
      where: { tokenHash: hashToken(rawToken) }
    });
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!rawToken) return null;

    const session = await db.session.findFirst({
      where: {
        tokenHash: hashToken(rawToken),
        expiresAt: { gt: new Date() },
        user: { active: true }
      },
      select: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            role: true,
            active: true
          }
        }
      }
    });

    return session?.user ?? null;
  } catch {
    return null;
  }
}

export function isStaffRole(role: string | undefined | null): boolean {
  return role === "SUPER_ADMIN" || role === "MANAGER" || role === "WAREHOUSE" || role === "SUPPORT";
}

export async function requireStaff(allowed?: StaffRole[]) {
  const user = await getCurrentUser();
  if (!user || !isStaffRole(user.role)) return null;
  if (allowed && allowed.length > 0 && !allowed.includes(user.role as StaffRole)) {
    return null;
  }
  return user;
}
