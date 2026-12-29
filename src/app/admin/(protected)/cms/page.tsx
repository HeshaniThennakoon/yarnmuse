import { db } from "@/db";
import { CmsManagerClient } from "@/components/admin/CmsManagerClient";

export const dynamic = "force-dynamic";

export default async function AdminCmsPage() {
  const [sectionRowsRaw, pageRows] = await Promise.all([
    db.pageSection.findMany({ orderBy: { sortOrder: "asc" } }),
    db.page.findMany()
  ]);

  const sectionRows = sectionRowsRaw.map((s) => ({
    ...s,
    config: (s.config ?? {}) as Record<string, unknown>
  }));

  return <CmsManagerClient sections={sectionRows} pages={pageRows} />;
}
