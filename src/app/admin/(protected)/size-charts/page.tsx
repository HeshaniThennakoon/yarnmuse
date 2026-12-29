import { db } from "@/db";
import { SizeChartsClient } from "@/components/admin/SizeChartsClient";

export const dynamic = "force-dynamic";

export default async function AdminSizeChartsPage() {
  const charts = await db.sizeChart.findMany({
    include: {
      rows: { orderBy: { sortOrder: "asc" } }
    }
  });

  const enriched = charts.map((c) => ({
    ...c,
    columns: (c.columns ?? []) as string[],
    rows: c.rows.map((r) => ({
      ...r,
      valuesCm: (r.valuesCm ?? []) as number[]
    }))
  }));

  return <SizeChartsClient charts={enriched} />;
}
