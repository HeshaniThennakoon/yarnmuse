import { notFound } from "next/navigation";
import { db } from "@/db";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";

export const dynamic = "force-dynamic";

export default async function CmsPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let pageRow = null;
  try {
    const row = await db.page.findUnique({ where: { slug } });
    pageRow = row && row.published ? row : null;
  } catch {
    pageRow = null;
  }

  if (!pageRow) notFound();

  return (
    <StorefrontShell>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-5">
        <h1 className="font-heading text-4xl font-semibold text-[var(--ym-ink)]">
          {pageRow.title}
        </h1>
        <div className="rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-6 text-sm leading-relaxed text-[var(--ym-muted)] whitespace-pre-line">
          {pageRow.contentMarkdown}
        </div>
      </article>
    </StorefrontShell>
  );
}
