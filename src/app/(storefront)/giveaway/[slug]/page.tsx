import { notFound } from "next/navigation";
import { db } from "@/db";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { GiveawayFormClient } from "@/components/storefront/GiveawayFormClient";

export const dynamic = "force-dynamic";

export default async function GiveawayPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let campaign = null;
  let entryCount = 0;
  try {
    campaign = await db.giveawayCampaign.findUnique({
      where: { slug },
      include: { _count: { select: { entries: true } } }
    });
    entryCount = campaign?._count.entries ?? 0;
  } catch {
    campaign = null;
  }

  if (!campaign) notFound();

  return (
    <StorefrontShell>
      <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8">
        <div className="grid gap-8 md:grid-cols-12 items-start">
          <div className="md:col-span-7 space-y-4">
            <span className="inline-block rounded-full border border-[var(--ym-border)] bg-[var(--ym-wash)] px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-[var(--ym-taupe)]">
              {campaign.status === "ACTIVE" ? "Live Giveaway" : "Campaign Ended"} · {entryCount} Entries
            </span>
            <h1 className="font-heading text-4xl sm:text-5xl font-semibold text-[var(--ym-ink)]">
              {campaign.title}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--ym-muted)]">
              {campaign.description}
            </p>
            {campaign.bannerImageUrl && (
              <img
                src={campaign.bannerImageUrl}
                alt={campaign.title}
                className="w-full rounded-3xl border border-[var(--ym-border)] object-cover max-h-80"
              />
            )}
            {campaign.rulesText && (
              <div className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-4 text-xs text-[var(--ym-muted)]">
                <strong className="text-[var(--ym-ink)]">Rules:</strong> {campaign.rulesText}
              </div>
            )}
          </div>

          <div className="md:col-span-5">
            {campaign.status === "ACTIVE" ? (
              <GiveawayFormClient slug={campaign.slug} />
            ) : (
              <div className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-6 text-center text-sm text-[var(--ym-muted)]">
                This giveaway has ended. Stay tuned on WhatsApp for our next draw!
              </div>
            )}
          </div>
        </div>
      </div>
    </StorefrontShell>
  );
}
