import { unstable_noStore as noStore } from "next/cache";
import { db, type ThemePalette } from "@/db";
import { DEFAULT_DARK_PALETTE, DEFAULT_LIGHT_PALETTE } from "./constants";

export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" | "PREORDER";

export function deriveStockStatus(
  onHandQty: number,
  reservedQty: number,
  lowStockThreshold: number,
  allowPreorder: boolean
): { status: StockStatus; availableQty: number; label: string } {
  const availableQty = Math.max(0, onHandQty - reservedQty);
  if (availableQty <= 0) {
    if (allowPreorder) {
      return { status: "PREORDER", availableQty: 0, label: "Pre-Order" };
    }
    return { status: "OUT_OF_STOCK", availableQty: 0, label: "Out of Stock" };
  }
  if (availableQty <= lowStockThreshold) {
    return { status: "LOW_STOCK", availableQty, label: `Only ${availableQty} Left` };
  }
  return { status: "IN_STOCK", availableQty, label: "In Stock" };
}

export async function getSiteShell() {
  noStore();
  try {
    const [storeRow, themeRow, commerceRow, menus] = await Promise.all([
      db.storeSettings.findUnique({ where: { id: "default" } }),
      db.themeConfig.findUnique({ where: { id: "default" } }),
      db.commerceSettings.findUnique({ where: { id: "default" } }),
      db.menuItem.findMany({
        where: { enabled: true },
        orderBy: { sortOrder: "asc" }
      })
    ]);

    return {
      dbReady: true as const,
      store: storeRow
        ? {
            ...storeRow,
            socialLinks: (storeRow.socialLinks ?? {}) as {
              instagram?: string;
              facebook?: string;
              tiktok?: string;
              whatsapp?: string;
            }
          }
        : {
            id: "default",
            brandName: "YARNMUSE & CRAFTS",
            legalName: "Yarnmuse & Crafts",
            tagline: "HANDMADE WITH LOVE",
            phone: "+94-758167490",
            whatsappNumber: "+94758167490",
            email: "yarnmuseandcrafts@gmail.com",
            addressLine: "Sri Lanka",
            businessHours: "Mon–Sat · 9 AM – 7 PM",
            lightLogoUrl: "/seed/brand-logo-card.png",
            lightLogoWidth: 500,
            lightLogoHeight: 500,
            darkLogoUrl: "",
            darkLogoWidth: null,
            darkLogoHeight: null,
            faviconUrl: "/seed/brand-logo-card.png",
            logoMaxHeightPx: 42,
            announcementEnabled: true,
            announcementText:
              "Islandwide Delivery Across Sri Lanka · Cash on Delivery & Bank Transfer · Handmade With Love",
            footerCopyright: "All rights reserved.",
            socialLinks: {},
            seoTitleTemplate: "{page} | {brand}",
            seoDescription:
              "Sri Lankan clothing, crochet, earrings, pendants and curated handmade gift boutique."
          },
      theme: themeRow
        ? {
            ...themeRow,
            lightTokens: themeRow.lightTokens as ThemePalette,
            darkTokens: themeRow.darkTokens as ThemePalette
          }
        : {
            id: "default",
            lightTokens: DEFAULT_LIGHT_PALETTE,
            darkTokens: DEFAULT_DARK_PALETTE,
            headingFont: "Cormorant Garamond",
            bodyFont: "Plus Jakarta Sans",
            borderRadius: "0.75rem",
            showThemeIconToggle: true,
            status: "PUBLISHED"
          },
      commerce: commerceRow ?? {
        id: "default",
        currencyCode: "LKR",
        currencySymbol: "Rs.",
        currencyFormatMode: "symbol",
        showDecimals: false,
        orderPrefix: "YM",
        codEnabled: true,
        bankTransferEnabled: true,
        guestCheckoutEnabled: true,
        lowStockThreshold: 5,
        showOutOfStockItems: true,
        showExactStockUrgency: true,
        freeShippingThresholdCents: 1500000,
        giftWrapEnabled: true,
        giftWrapFeeCents: 35000,
        taxPercent: 0,
        returnWindowDays: 14,
        reservationTtlMinutes: 15
      },
      menus
    };
  } catch {
    return {
      dbReady: false as const,
      store: {
        id: "default",
        brandName: "YARNMUSE & CRAFTS",
        legalName: "Yarnmuse & Crafts",
        tagline: "HANDMADE WITH LOVE",
        phone: "+94-758167490",
        whatsappNumber: "+94758167490",
        email: "yarnmuseandcrafts@gmail.com",
        addressLine: "Sri Lanka",
        businessHours: "Mon–Sat · 9 AM – 7 PM",
        lightLogoUrl: "/seed/brand-logo-card.png",
        lightLogoWidth: 500,
        lightLogoHeight: 500,
        darkLogoUrl: "",
        darkLogoWidth: null,
        darkLogoHeight: null,
        faviconUrl: "/seed/brand-logo-card.png",
        logoMaxHeightPx: 42,
        announcementEnabled: true,
        announcementText:
          "Islandwide Delivery Across Sri Lanka · Cash on Delivery & Bank Transfer · Start DB & Run Seed to Manage Live",
        footerCopyright: "All rights reserved.",
        socialLinks: {},
        seoTitleTemplate: "{page} | {brand}",
        seoDescription:
          "Sri Lankan clothing, crochet, earrings, pendants and curated handmade gift boutique."
      },
      theme: {
        id: "default",
        lightTokens: DEFAULT_LIGHT_PALETTE,
        darkTokens: DEFAULT_DARK_PALETTE,
        headingFont: "Cormorant Garamond",
        bodyFont: "Plus Jakarta Sans",
        borderRadius: "0.75rem",
        showThemeIconToggle: true,
        status: "PUBLISHED"
      },
      commerce: {
        id: "default",
        currencyCode: "LKR",
        currencySymbol: "Rs.",
        currencyFormatMode: "symbol",
        showDecimals: false,
        orderPrefix: "YM",
        codEnabled: true,
        bankTransferEnabled: true,
        guestCheckoutEnabled: true,
        lowStockThreshold: 5,
        showOutOfStockItems: true,
        showExactStockUrgency: true,
        freeShippingThresholdCents: 1500000,
        giftWrapEnabled: true,
        giftWrapFeeCents: 35000,
        taxPercent: 0,
        returnWindowDays: 14,
        reservationTtlMinutes: 15
      },
      menus: [
        { id: "m1", location: "header", label: "Shop All", href: "/shop", sortOrder: 1, enabled: true },
        { id: "m2", location: "header", label: "Clothing", href: "/shop?type=clothing", sortOrder: 2, enabled: true },
        { id: "m3", location: "header", label: "Crochet", href: "/shop?type=crochet", sortOrder: 3, enabled: true },
        { id: "m4", location: "header", label: "Jewelry", href: "/shop?type=jewelry", sortOrder: 4, enabled: true },
        { id: "m5", location: "header", label: "Gifts", href: "/shop?type=gift", sortOrder: 5, enabled: true },
        { id: "m6", location: "header", label: "Track Order", href: "/track", sortOrder: 6, enabled: true }
      ]
    };
  }
}

export type CatalogProductDTO = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  careNotes: string;
  featured: boolean;
  isFragile: boolean;
  allowGiftWrap: boolean;
  leadTimeDays: number;
  specs: Record<string, string>;
  productType: {
    id: string;
    slug: string;
    name: string;
    showSizeChart: boolean;
    allowCustomNote: boolean;
  };
  category: { id: string; slug: string; name: string } | null;
  swatches: Array<{
    id: string;
    label: string;
    hexColor: string;
    imageUrl: string;
  }>;
  media: Array<{
    id: string;
    optionValueId: string | null;
    url: string;
    altText: string;
  }>;
  variants: Array<{
    id: string;
    sku: string;
    title: string;
    colorValueId: string | null;
    sizeLabel: string;
    priceCents: number;
    salePriceCents: number | null;
    onHandQty: number;
    reservedQty: number;
    allowPreorder: boolean;
  }>;
  sizeChart: {
    id: string;
    name: string;
    diagramImageUrl: string;
    diagramType: string;
    fitNote: string;
    modelNote: string;
    defaultUnit: string;
    columns: string[];
    showGuides: boolean;
    rows: Array<{ sizeLabel: string; valuesCm: number[] }>;
  } | null;
};

export async function getCatalogProducts(opts?: {
  featuredOnly?: boolean;
  typeSlug?: string;
  categorySlug?: string;
  search?: string;
}): Promise<CatalogProductDTO[]> {
  noStore();
  try {
    const productRows = await db.product.findMany({
      where: { status: "ACTIVE" },
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      include: {
        productType: true,
        category: true,
        options: {
          orderBy: { sortOrder: "asc" },
          include: {
            values: { orderBy: { sortOrder: "asc" } }
          }
        },
        media: { orderBy: { sortOrder: "asc" } },
        variants: { where: { active: true } },
        sizeChart: {
          include: {
            rows: { orderBy: { sortOrder: "asc" } }
          }
        }
      }
    });

    const result: CatalogProductDTO[] = [];

    for (const p of productRows) {
      const pt = p.productType;
      if (!pt) continue;
      if (opts?.featuredOnly && !p.featured) continue;
      if (opts?.typeSlug && pt.slug !== opts.typeSlug) continue;
      const cat = p.category ?? null;
      if (opts?.categorySlug && cat?.slug !== opts.categorySlug) continue;
      if (
        opts?.search &&
        !`${p.title} ${p.subtitle} ${cat?.name ?? ""} ${pt.name}`
          .toLowerCase()
          .includes(opts.search.toLowerCase())
      ) {
        continue;
      }

      const swatchOpt = p.options.find((o) => o.kind === "swatch");
      const swatches = swatchOpt
        ? swatchOpt.values.map((v) => ({
            id: v.id,
            label: v.label,
            hexColor: v.hexColor || "#93857A",
            imageUrl:
              p.media.find((m) => m.optionValueId === v.id)?.url ??
              p.media[0]?.url ??
              ""
          }))
        : [];

      const rawChart = p.sizeChart;
      const sizeChart = rawChart
        ? {
            id: rawChart.id,
            name: rawChart.name,
            diagramImageUrl: rawChart.diagramImageUrl,
            diagramType: rawChart.diagramType,
            fitNote: rawChart.fitNote,
            modelNote: rawChart.modelNote,
            defaultUnit: rawChart.defaultUnit,
            columns: (rawChart.columns ?? []) as string[],
            showGuides: rawChart.showGuides,
            rows: rawChart.rows.map((r) => ({
              sizeLabel: r.sizeLabel,
              valuesCm: (r.valuesCm ?? []) as number[]
            }))
          }
        : null;

      result.push({
        id: p.id,
        slug: p.slug,
        title: p.title,
        subtitle: p.subtitle,
        description: p.description,
        careNotes: p.careNotes,
        featured: p.featured,
        isFragile: p.isFragile,
        allowGiftWrap: p.allowGiftWrap,
        leadTimeDays: p.leadTimeDays,
        specs: (p.specs ?? {}) as Record<string, string>,
        productType: {
          id: pt.id,
          slug: pt.slug,
          name: pt.name,
          showSizeChart: pt.showSizeChart,
          allowCustomNote: pt.allowCustomNote
        },
        category: cat ? { id: cat.id, slug: cat.slug, name: cat.name } : null,
        swatches,
        media: p.media.map((m) => ({
          id: m.id,
          optionValueId: m.optionValueId,
          url: m.url,
          altText: m.altText
        })),
        variants: p.variants.map((v) => ({
          id: v.id,
          sku: v.sku,
          title: v.title,
          colorValueId: v.colorValueId,
          sizeLabel: v.sizeLabel,
          priceCents: v.priceCents,
          salePriceCents: v.salePriceCents,
          onHandQty: v.onHandQty,
          reservedQty: v.reservedQty,
          allowPreorder: v.allowPreorder
        })),
        sizeChart
      });
    }

    return result;
  } catch {
    return [];
  }
}

export async function getHomeSections() {
  noStore();
  try {
    const rows = await db.pageSection.findMany({
      where: { pageKey: "home" },
      orderBy: { sortOrder: "asc" }
    });
    return rows.map((r) => ({
      ...r,
      config: (r.config ?? {}) as Record<string, unknown>
    }));
  } catch {
    return [];
  }
}

export async function getCategoriesAndTypes() {
  noStore();
  try {
    const [cats, types] = await Promise.all([
      db.category.findMany({ orderBy: { sortOrder: "asc" } }),
      db.productType.findMany({ orderBy: { sortOrder: "asc" } })
    ]);
    return { categories: cats, productTypes: types };
  } catch {
    return { categories: [], productTypes: [] };
  }
}

export async function getCheckoutMeta() {
  noStore();
  try {
    const [zones, banks] = await Promise.all([
      db.shippingZone.findMany({
        where: { active: true },
        orderBy: [{ province: "asc" }, { district: "asc" }]
      }),
      db.bankAccount.findMany({
        where: { active: true },
        orderBy: { sortOrder: "asc" }
      })
    ]);
    return { shippingZones: zones, bankAccounts: banks };
  } catch {
    return { shippingZones: [], bankAccounts: [] };
  }
}
