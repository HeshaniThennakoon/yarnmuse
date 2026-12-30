"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function ShopSearchForm({
  initialQuery,
  typeSlug,
  categorySlug
}: {
  initialQuery: string;
  typeSlug?: string;
  categorySlug?: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  function navigateWithQuery(nextQuery: string) {
    const params = new URLSearchParams();
    if (typeSlug) params.set("type", typeSlug);
    if (categorySlug) params.set("category", categorySlug);
    const trimmed = nextQuery.trim();
    if (trimmed) params.set("q", trimmed);
    const qs = params.toString();
    router.push(qs ? `/shop?${qs}` : "/shop");
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        navigateWithQuery(query);
      }}
      className="flex gap-2"
    >
      <input
        type="search"
        name="q"
        value={query}
        onChange={(e) => {
          const val = e.target.value;
          setQuery(val);
          if (val === "" && initialQuery) {
            navigateWithQuery("");
          }
        }}
        placeholder="Search shirts, earrings, crochet..."
        className="w-full sm:w-64 rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] px-4 py-2 text-xs focus:outline-none"
      />
      <button
        type="submit"
        style={{ backgroundColor: "var(--ym-ink)", color: "var(--ym-bg)" }}
        className="rounded-full px-4 py-2 text-xs font-semibold"
      >
        Search
      </button>
    </form>
  );
}
