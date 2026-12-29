import { PrismaClient } from "@prisma/client";

export type ThemePalette = {
  bg: string;
  surface: string;
  blush: string;
  wash: string;
  taupe: string;
  cta: string;
  ink: string;
  muted: string;
  border: string;
  ratingGold: string;
  barBg: string;
  barText: string;
};

const globalForPrisma = globalThis as unknown as {
  yarnmusePrisma?: PrismaClient;
};

export const prisma =
  globalForPrisma.yarnmusePrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.yarnmusePrisma = prisma;
}

export const db = prisma;
export * from "@prisma/client";
