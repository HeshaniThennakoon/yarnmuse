import { db } from "@/db";
import { getSiteShell } from "@/lib/storefront";
import { PromotionsClient } from "@/components/admin/PromotionsClient";

export const dynamic = "force-dynamic";

export default async function AdminPromotionsPage() {
  const { commerce } = await getSiteShell();
  const [couponRows, camps] = await Promise.all([
    db.coupon.findMany({ orderBy: { createdAt: "desc" } }),
    db.giveawayCampaign.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        entries: true,
        winners: { orderBy: { drawnAt: "desc" }, take: 1 }
      }
    })
  ]);

  const enrichedGiveaways = camps.map((c) => {
    const w = c.winners[0];
    const wEntry = w ? c.entries.find((e) => e.id === w.entryId) : null;
    return {
      id: c.id,
      slug: c.slug,
      title: c.title,
      status: c.status,
      entryCount: c.entries.length,
      winnerSummary: wEntry ? `${wEntry.name} (${wEntry.phone})` : null
    };
  });

  return (
    <PromotionsClient coupons={couponRows} giveaways={enrichedGiveaways} currency={commerce} />
  );
}
