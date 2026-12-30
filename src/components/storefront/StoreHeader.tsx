"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Gift, Home, Menu, PackageSearch, ShoppingBag, Store, X } from "lucide-react";
import { AutoFitLogo } from "./AutoFitLogo";
import { ThemeIconToggle } from "./ThemeIconToggle";
import { useCart } from "./CartProvider";

type MenuLink = { id: string; location: string; label: string; href: string };
type NavProductType = { id: string; slug: string; name: string };
type NavCategory = { id: string; slug: string; name: string; productTypeId: string | null };

type StoreHeaderProps = {
  brandName: string;
  lightLogoUrl: string;
  darkLogoUrl: string;
  logoMaxHeightPx: number;
  announcementEnabled: boolean;
  announcementText: string;
  showThemeIconToggle: boolean;
  menuItems: MenuLink[];
  productTypes?: NavProductType[];
  categories?: NavCategory[];
};

export function StoreHeader({
  brandName,
  lightLogoUrl,
  darkLogoUrl,
  logoMaxHeightPx,
  announcementEnabled,
  announcementText,
  showThemeIconToggle,
  menuItems,
  productTypes = [],
  categories = []
}: StoreHeaderProps) {
  const { count } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [mobileCatsOpen, setMobileCatsOpen] = useState(true);
  const headerLinks = menuItems.filter((m) => m.location === "header");
  const shopAllLink = headerLinks.find((m) => m.href === "/shop") ?? {
    id: "nav-shop",
    label: "Shop All",
    href: "/shop"
  };
  const giveawayLink = headerLinks.find((m) => m.href.startsWith("/giveaway")) ?? {
    id: "nav-giveaway",
    label: "Giveaway",
    href: "/giveaway/handmade-gift-draw"
  };
  const trackLink = headerLinks.find((m) => m.href === "/track") ?? {
    id: "nav-track",
    label: "Track Order",
    href: "/track"
  };

  const unlinkedCategories = categories.filter(
    (c) => !c.productTypeId || !productTypes.some((pt) => pt.id === c.productTypeId)
  );
  const hasTaxonomy = productTypes.length > 0 || categories.length > 0;

  return (
    <>
      {announcementEnabled && announcementText && (
        <div
          style={{ backgroundColor: "var(--ym-bar-bg)", color: "var(--ym-bar-text)" }}
          className="px-4 py-2 text-center text-xs font-medium tracking-wide"
        >
          {announcementText}
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-[var(--ym-border)] bg-[var(--ym-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ym-border)] lg:hidden shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <AutoFitLogo
              brandName={brandName}
              lightLogoUrl={lightLogoUrl}
              darkLogoUrl={darkLogoUrl}
              maxHeightPx={logoMaxHeightPx}
            />
          </div>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[var(--ym-muted)]">
            <Link
              href={shopAllLink.href}
              className="transition hover:text-[var(--ym-ink)] whitespace-nowrap"
            >
              {shopAllLink.label}
            </Link>

            {hasTaxonomy && (
              <div
                className="relative"
                onMouseEnter={() => setCatDropdownOpen(true)}
                onMouseLeave={() => setCatDropdownOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setCatDropdownOpen((v) => !v)}
                  aria-expanded={catDropdownOpen}
                  className="inline-flex items-center gap-1 py-2 transition hover:text-[var(--ym-ink)] whitespace-nowrap"
                >
                  <span>Categories</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform ${catDropdownOpen ? "rotate-180" : ""}`} />
                </button>

                {catDropdownOpen && (
                  <div className="absolute left-0 top-full z-50 w-72 rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] p-3 shadow-xl">
                    <div className="max-h-[70vh] overflow-y-auto space-y-3">
                      {productTypes.map((pt) => {
                        const childCats = categories.filter((c) => c.productTypeId === pt.id);
                        return (
                          <div key={pt.id} className="space-y-1">
                            <Link
                              href={`/shop?type=${encodeURIComponent(pt.slug)}`}
                              onClick={() => setCatDropdownOpen(false)}
                              className="block rounded-lg px-2.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ym-ink)] hover:bg-[var(--ym-wash)]"
                            >
                              {pt.name}
                            </Link>
                            {childCats.length > 0 && (
                              <div className="pl-3 space-y-0.5 border-l border-[var(--ym-border)] ml-2.5">
                                {childCats.map((cat) => (
                                  <Link
                                    key={cat.id}
                                    href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                                    onClick={() => setCatDropdownOpen(false)}
                                    className="block rounded-lg px-2.5 py-1 text-xs text-[var(--ym-muted)] hover:bg-[var(--ym-wash)] hover:text-[var(--ym-ink)]"
                                  >
                                    {cat.name}
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {unlinkedCategories.length > 0 && (
                        <div className="space-y-1 border-t border-[var(--ym-border)] pt-2">
                          <div className="px-2.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ym-muted)]">
                            More Categories
                          </div>
                          {unlinkedCategories.map((cat) => (
                            <Link
                              key={cat.id}
                              href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                              onClick={() => setCatDropdownOpen(false)}
                              className="block rounded-lg px-2.5 py-1 text-xs text-[var(--ym-muted)] hover:bg-[var(--ym-wash)] hover:text-[var(--ym-ink)]"
                            >
                              {cat.name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <Link
              href={giveawayLink.href}
              className="transition hover:text-[var(--ym-ink)] whitespace-nowrap"
            >
              {giveawayLink.label}
            </Link>
            <Link
              href={trackLink.href}
              className="transition hover:text-[var(--ym-ink)] whitespace-nowrap"
            >
              {trackLink.label}
            </Link>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {showThemeIconToggle && <ThemeIconToggle />}

            <Link
              href="/cart"
              aria-label={`Shopping bag with ${count} items`}
              className="relative inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] px-3.5 text-xs font-semibold text-[var(--ym-ink)] transition hover:bg-[var(--ym-wash)]"
            >
              <ShoppingBag className="h-[17px] w-[17px]" strokeWidth={1.8} />
              <span className="tabular-nums">{count}</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Out Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/45"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto bg-[var(--ym-surface)] border-r border-[var(--ym-border)] p-5 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--ym-border)]">
              <AutoFitLogo
                brandName={brandName}
                lightLogoUrl={lightLogoUrl}
                darkLogoUrl={darkLogoUrl}
                maxHeightPx={32}
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="p-2 rounded-full border border-[var(--ym-border)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="mt-5 flex flex-col gap-1">
              <Link
                href={shopAllLink.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-3 text-sm font-medium text-[var(--ym-ink)] hover:bg-[var(--ym-wash)]"
              >
                {shopAllLink.label}
              </Link>

              {hasTaxonomy && (
                <div className="mb-2 rounded-xl border border-[var(--ym-border)] bg-[var(--ym-bg)] p-2">
                  <button
                    type="button"
                    onClick={() => setMobileCatsOpen((v) => !v)}
                    className="flex w-full items-center justify-between px-2 py-1.5 text-xs font-bold uppercase tracking-wider text-[var(--ym-ink)]"
                  >
                    <span>Categories &amp; Types</span>
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform ${mobileCatsOpen ? "rotate-180" : ""}`} />
                  </button>
                  {mobileCatsOpen && (
                    <div className="mt-1 space-y-2 px-2 pb-1">
                      {productTypes.map((pt) => {
                        const childCats = categories.filter((c) => c.productTypeId === pt.id);
                        return (
                          <div key={pt.id} className="space-y-0.5">
                            <Link
                              href={`/shop?type=${encodeURIComponent(pt.slug)}`}
                              onClick={() => setMobileMenuOpen(false)}
                              className="block py-1 text-xs font-semibold text-[var(--ym-ink)]"
                            >
                              {pt.name}
                            </Link>
                            {childCats.map((cat) => (
                              <Link
                                key={cat.id}
                                href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                                onClick={() => setMobileMenuOpen(false)}
                                className="block pl-3 py-0.5 text-xs text-[var(--ym-muted)]"
                              >
                                • {cat.name}
                              </Link>
                            ))}
                          </div>
                        );
                      })}
                      {unlinkedCategories.map((cat) => (
                        <Link
                          key={cat.id}
                          href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                          onClick={() => setMobileMenuOpen(false)}
                          className="block py-0.5 text-xs text-[var(--ym-muted)]"
                        >
                          {cat.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <Link
                href={giveawayLink.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-3 text-sm font-medium text-[var(--ym-ink)] hover:bg-[var(--ym-wash)]"
              >
                {giveawayLink.label}
              </Link>
              <Link
                href={trackLink.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-3 text-sm font-medium text-[var(--ym-ink)] hover:bg-[var(--ym-wash)]"
              >
                {trackLink.label}
              </Link>
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-4 rounded-xl border border-[var(--ym-border)] px-3 py-3 text-xs font-semibold text-[var(--ym-muted)] hover:bg-[var(--ym-wash)]"
              >
                Admin Panel
              </Link>
            </nav>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[var(--ym-border)] bg-[var(--ym-surface)]/95 py-2 backdrop-blur-md lg:hidden"
      >
        <Link href="/" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-[var(--ym-ink)]">
          <Home className="h-4 w-4" />
          <span>Home</span>
        </Link>
        <Link href="/shop" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-[var(--ym-muted)]">
          <Store className="h-4 w-4" />
          <span>Shop</span>
        </Link>
        <Link href="/track" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-[var(--ym-muted)]">
          <PackageSearch className="h-4 w-4" />
          <span>Track</span>
        </Link>
        <Link href="/giveaway/handmade-gift-draw" className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-[var(--ym-muted)]">
          <Gift className="h-4 w-4" />
          <span>Giveaway</span>
        </Link>
        <Link href="/cart" className="relative flex flex-col items-center gap-0.5 text-[11px] font-medium text-[var(--ym-muted)]">
          <ShoppingBag className="h-4 w-4" />
          <span>Bag ({count})</span>
        </Link>
      </nav>
    </>
  );
}
