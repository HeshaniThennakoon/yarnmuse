import { NextResponse } from "next/server";
import { getCheckoutMeta, getSiteShell } from "@/lib/storefront";
import { db } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const [{ store, commerce }, { shippingZones, bankAccounts }] = await Promise.all([
    getSiteShell(),
    getCheckoutMeta()
  ]);

  let giftRules: Array<{ id: string; title: string; minSpendCents: number; giftTitle: string }> = [];
  try {
    const rows = await db.freeGiftRule.findMany({
      where: { active: true },
      include: {
        giftVariant: {
          include: {
            product: { select: { title: true } }
          }
        }
      }
    });
    giftRules = rows.map((r) => ({
      id: r.id,
      title: r.title,
      minSpendCents: r.minSpendCents,
      giftTitle: r.giftVariant.product.title
    }));
  } catch {
    giftRules = [];
  }

  return NextResponse.json({
    brandName: store.brandName,
    lightLogoUrl: store.lightLogoUrl,
    darkLogoUrl: store.darkLogoUrl,
    logoMaxHeightPx: store.logoMaxHeightPx,
    currencyCode: commerce.currencyCode,
    currencySymbol: commerce.currencySymbol,
    currencyFormatMode: commerce.currencyFormatMode,
    showDecimals: commerce.showDecimals,
    codEnabled: commerce.codEnabled,
    bankTransferEnabled: commerce.bankTransferEnabled,
    freeShippingThresholdCents: commerce.freeShippingThresholdCents,
    giftWrapEnabled: commerce.giftWrapEnabled,
    giftWrapFeeCents: commerce.giftWrapFeeCents,
    shippingZones,
    bankAccounts,
    giftRules
  });
}
