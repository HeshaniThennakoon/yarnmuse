import "dotenv/config";
import { db } from "./index";
import { hashPassword } from "../lib/auth";
import { DEFAULT_DARK_PALETTE, DEFAULT_LIGHT_PALETTE, SRI_LANKA_DISTRICTS } from "../lib/constants";

function makeProductSvgDataUrl(kind: "shirt" | "tote" | "earrings" | "pendant" | "giftbox", hex: string, accent = "#E9D2C2"): string {
  const stroke = hex.toLowerCase() === "#1e293b" || hex.toLowerCase() === "#141210" ? "rgba(255,255,255,0.28)" : "rgba(20,18,16,0.18)";
  let inner = "";
  if (kind === "shirt") {
    inner = `<path d="M112 72 L152 56 L200 84 L248 56 L288 72 L346 138 L296 176 L272 148 L272 344 L128 344 L128 148 L104 176 L54 138 Z" fill="${hex}" stroke="${stroke}" stroke-width="4" stroke-linejoin="round"/><path d="M152 56 L200 120 L248 56" fill="none" stroke="${stroke}" stroke-width="4"/><line x1="200" y1="120" x2="200" y2="344" stroke="rgba(255,255,255,0.35)" stroke-width="3" stroke-dasharray="6 14"/>`;
  } else if (kind === "tote") {
    inner = `<path d="M148 148 C148 64 252 64 252 148" fill="none" stroke="${hex}" stroke-width="14" stroke-linecap="round"/><rect x="92" y="148" width="216" height="202" rx="18" fill="${hex}" stroke="${stroke}" stroke-width="4"/><path d="M92 200 H308 M92 252 H308 M92 304 H308" stroke="rgba(255,255,255,0.24)" stroke-width="3" stroke-dasharray="10 8"/>`;
  } else if (kind === "earrings") {
    inner = `<g stroke="${hex}" stroke-width="5" fill="none"><circle cx="152" cy="96" r="10" fill="${hex}"/><line x1="152" y1="106" x2="152" y2="154"/><path d="M152 154 C194 212 184 282 152 306 C120 282 110 212 152 154 Z" fill="${hex}" fill-opacity="0.82"/><circle cx="248" cy="96" r="10" fill="${hex}"/><line x1="248" y1="106" x2="248" y2="154"/><path d="M248 154 C290 212 280 282 248 306 C216 282 206 212 248 154 Z" fill="${hex}" fill-opacity="0.82"/></g>`;
  } else if (kind === "pendant") {
    inner = `<path d="M126 52 Q200 220 274 52" fill="none" stroke="${hex}" stroke-width="5" stroke-linecap="round"/><circle cx="200" cy="240" r="54" fill="none" stroke="${hex}" stroke-width="6"/><path d="M200 198 L224 240 L200 282 L176 240 Z" fill="${hex}" stroke="${stroke}" stroke-width="3"/>`;
  } else {
    inner = `<rect x="86" y="156" width="228" height="174" rx="14" fill="${hex}" stroke="${stroke}" stroke-width="4"/><rect x="74" y="120" width="252" height="52" rx="10" fill="${hex}" stroke="${stroke}" stroke-width="4"/><rect x="184" y="120" width="32" height="210" fill="${accent}"/><path d="M200 120 C158 64 114 96 164 120 M200 120 C242 64 286 96 236 120" fill="none" stroke="${accent}" stroke-width="12" stroke-linecap="round"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#FAF5F2"/>${inner}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function seed() {
  console.log("Seeding YARNMUSE & CRAFTS Sri Lankan boutique database (Prisma)...");

  // 1. Store Settings (Real uploaded card details!)
  await db.storeSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      brandName: "YARNMUSE & CRAFTS",
      legalName: "Yarnmuse & Crafts",
      tagline: "HANDMADE WITH LOVE",
      phone: "+94-758167490",
      whatsappNumber: "+94758167490",
      email: "yarnmuseandcrafts@gmail.com",
      addressLine: "Colombo, Sri Lanka",
      businessHours: "Mon–Sat · 9:00 AM – 7:00 PM",
      lightLogoUrl: "/seed/brand-logo-card.png",
      lightLogoWidth: 500,
      lightLogoHeight: 500,
      darkLogoUrl: "/seed/brand-logo-card.png",
      darkLogoWidth: 500,
      darkLogoHeight: 500,
      faviconUrl: "/seed/brand-logo-card.png",
      logoMaxHeightPx: 44,
      announcementEnabled: true,
      announcementText:
        "Islandwide Delivery Across Sri Lanka · Cash on Delivery & Bank Transfer · 20% Off Repeat Orders (THANKYOU20)",
      footerCopyright: "Handmade With Love in Sri Lanka. Managed A-to-Z via Admin Panel.",
      socialLinks: {
        whatsapp: "https://wa.me/94758167490"
      },
      seoTitleTemplate: "{page} | {brand}",
      seoDescription:
        "Sri Lankan online boutique for clothing, handmade crochet crafts, earrings, pendants, ornaments, and curated gift boxes."
    }
  });

  // 2. Dual Theme Palette (Exact sampled card hex colors!)
  await db.themeConfig.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      lightTokens: DEFAULT_LIGHT_PALETTE,
      darkTokens: DEFAULT_DARK_PALETTE,
      headingFont: "Cormorant Garamond",
      bodyFont: "Plus Jakarta Sans",
      borderRadius: "0.75rem",
      showThemeIconToggle: true,
      status: "PUBLISHED"
    }
  });

  // 3. Commerce Settings (LKR / Rs., COD + Bank Transfer only!)
  await db.commerceSettings.upsert({
    where: { id: "default" },
    update: {},
    create: {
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
      freeShippingThresholdCents: 1500000, // Rs. 15,000
      giftWrapEnabled: true,
      giftWrapFeeCents: 35000, // Rs. 350
      taxPercent: 0,
      returnWindowDays: 14,
      reservationTtlMinutes: 15
    }
  });

  // 4. Placeholder Bank Accounts (Owner replaces in Admin → Settings!)
  const existingBanksCount = await db.bankAccount.count();
  if (existingBanksCount === 0) {
    await db.bankAccount.createMany({
      data: [
        {
          bankName: "Commercial Bank of Ceylon (Update in Admin)",
          branch: "Colombo Branch",
          accountName: "Yarnmuse & Crafts",
          accountNumber: "XXXX-XXXX-XXXX",
          instructions: "Please include your Order ID (e.g. YM-2026-XXXX) as the transfer reference and upload your receipt slip below.",
          active: true,
          sortOrder: 1
        },
        {
          bankName: "Sampath Bank (Update in Admin)",
          branch: "Main Branch",
          accountName: "Yarnmuse & Crafts",
          accountNumber: "XXXX-XXXX-XXXX",
          instructions: "Upload a clear photo or PDF screenshot of your bank transfer receipt.",
          active: true,
          sortOrder: 2
        }
      ]
    });
  }

  // 5. All 25 Sri Lankan Districts
  await db.shippingZone.createMany({
    data: SRI_LANKA_DISTRICTS.map((d) => ({
      province: d.province,
      district: d.district,
      feeCents: d.feeRupees * 100,
      etaMinDays: d.etaMin,
      etaMaxDays: d.etaMax,
      active: true
    })),
    skipDuplicates: true
  });

  // 6. Menus
  const existingMenusCount = await db.menuItem.count();
  if (existingMenusCount === 0) {
    await db.menuItem.createMany({
      data: [
        { location: "header", label: "Shop All", href: "/shop", sortOrder: 1 },
        { location: "header", label: "Clothing", href: "/shop?type=clothing", sortOrder: 2 },
        { location: "header", label: "Crochet", href: "/shop?type=crochet", sortOrder: 3 },
        { location: "header", label: "Jewelry", href: "/shop?type=jewelry", sortOrder: 4 },
        { location: "header", label: "Gifts", href: "/shop?type=gift", sortOrder: 5 },
        { location: "header", label: "Giveaway", href: "/giveaway/handmade-gift-draw", sortOrder: 6 },
        { location: "header", label: "Track Order", href: "/track", sortOrder: 7 },
        { location: "footer_help", label: "About Us", href: "/about", sortOrder: 1 },
        { location: "footer_help", label: "Delivery Info", href: "/delivery", sortOrder: 2 },
        { location: "footer_help", label: "Returns & Exchanges", href: "/returns", sortOrder: 3 },
        { location: "footer_help", label: "Privacy Policy", href: "/privacy", sortOrder: 4 }
      ]
    });
  }

  // 7. CMS Homepage Sections
  const existingSectionsCount = await db.pageSection.count();
  if (existingSectionsCount === 0) {
    await db.pageSection.createMany({
      data: [
        {
          pageKey: "home",
          type: "hero",
          title: "Hero Campaign Banner",
          enabled: true,
          sortOrder: 1,
          config: {
            eyebrow: "HANDMADE WITH LOVE · SRI LANKA",
            headline: "Clothing, Crochet & Keepsake Gifts",
            subtitle:
              "Breathable Sri Lankan linen, artisan yarn crafts, minimalist earrings & pendants, and curated gift boxes — delivered islandwide with Cash on Delivery & Bank Transfer.",
            ctaLabel: "Shop Collection",
            ctaHref: "/shop",
            secondaryLabel: "Track My Order",
            secondaryHref: "/track"
          }
        },
        { pageKey: "home", type: "categories", title: "Shop by Category", enabled: true, sortOrder: 2, config: {} },
        { pageKey: "home", type: "featured_products", title: "Featured Pieces", enabled: true, sortOrder: 3, config: {} },
        {
          pageKey: "home",
          type: "thankyou_card",
          title: "Repeat-Order Thank You Banner",
          enabled: true,
          sortOrder: 4,
          config: {
            heading: "From Us To You — 20% Off Your Next Order",
            body: "Use code THANKYOU20 after your first delivery, or enter our seasonal handmade giveaway for a chance to win a curated gift box!",
            imageUrl: "/seed/brand-thankyou-card.jpg",
            ctaLabel: "Enter Giveaway",
            ctaHref: "/giveaway/handmade-gift-draw"
          }
        },
        { pageKey: "home", type: "trust_badges", title: "Trust & Delivery Badges", enabled: true, sortOrder: 5, config: {} }
      ]
    });
  }

  // 8. System Pages
  const sysPages = [
    {
      slug: "about",
      title: "About Yarnmuse & Crafts",
      contentMarkdown:
        "Yarnmuse & Crafts brings together breathable everyday clothing, handmade crochet pieces, delicate earrings & pendants, and thoughtful gift items — all lovingly prepared in Sri Lanka.\n\nYou can edit this entire page anytime from Admin → CMS."
    },
    {
      slug: "delivery",
      title: "Islandwide Delivery Information",
      contentMarkdown:
        "We deliver across all 25 districts in Sri Lanka.\n\n- Colombo: 1–2 working days (Rs. 350)\n- Gampaha & Kalutara: 1–3 working days\n- Kandy, Galle & Outstation: 2–5 working days\n- Free Delivery on orders over Rs. 15,000\n\nCash on Delivery and Bank Transfer slip verification are both supported."
    },
    {
      slug: "returns",
      title: "Returns & Size Exchanges",
      contentMarkdown:
        "Size exchanges for unworn clothing items are accepted within 14 days of delivery. Earrings and custom-made crochet items are checked carefully before dispatch and packed with fragile protection.\n\nMessage us on WhatsApp (+94-758167490) with your Order ID."
    },
    {
      slug: "privacy",
      title: "Privacy Policy",
      contentMarkdown:
        "We collect only the details needed to pack, deliver, and track your orders across Sri Lanka. Edit this policy directly from Admin → CMS."
    }
  ];
  for (const sp of sysPages) {
    await db.page.upsert({
      where: { slug: sp.slug },
      update: {},
      create: { ...sp, isSystem: true, published: true }
    });
  }

  // 9. Product Types (Clothing, Crochet, Jewelry/Ornaments, Gift Items)
  const typeDefs = [
    {
      slug: "clothing",
      name: "Clothing & Apparel",
      description: "Shirts, dresses, trousers & everyday Sri Lankan wear with Size Chart & color swatches.",
      showSizeChart: true,
      isFragileDefault: false,
      allowGiftOptions: true,
      allowCustomNote: false,
      defaultLeadTimeDays: 0,
      sortOrder: 1,
      specSchema: [
        { key: "fabric", label: "Fabric" },
        { key: "fit", label: "Fit" }
      ]
    },
    {
      slug: "crochet",
      name: "Crochet & Yarn Crafts",
      description: "Handmade crochet bags, tops, hats & yarn crafts with optional made-to-order lead time.",
      showSizeChart: false,
      isFragileDefault: false,
      allowGiftOptions: true,
      allowCustomNote: true,
      defaultLeadTimeDays: 3,
      sortOrder: 2,
      specSchema: [
        { key: "yarn", label: "Yarn Material" },
        { key: "dimensions", label: "Dimensions" }
      ]
    },
    {
      slug: "jewelry",
      name: "Jewelry & Ornaments",
      description: "Earrings, pendants, bracelets & ornaments — no clothing size chart, auto-flagged fragile.",
      showSizeChart: false,
      isFragileDefault: true,
      allowGiftOptions: true,
      allowCustomNote: false,
      defaultLeadTimeDays: 0,
      sortOrder: 3,
      specSchema: [
        { key: "material", label: "Metal / Finish" },
        { key: "length", label: "Drop / Chain Length" },
        { key: "weight", label: "Weight", unit: "g" }
      ]
    },
    {
      slug: "gift",
      name: "Gift Items & Boxes",
      description: "Curated gift boxes, hampers, and keepsakes with gift wrap & card message options.",
      showSizeChart: false,
      isFragileDefault: true,
      allowGiftOptions: true,
      allowCustomNote: true,
      defaultLeadTimeDays: 1,
      sortOrder: 4,
      specSchema: [
        { key: "contents", label: "What's Inside" },
        { key: "occasion", label: "Best For" }
      ]
    }
  ];

  const typeIdBySlug = new Map<string, string>();
  for (const td of typeDefs) {
    const row = await db.productType.upsert({
      where: { slug: td.slug },
      update: {},
      create: td
    });
    typeIdBySlug.set(td.slug, row.id);
  }

  // 10. Categories
  const catDefs = [
    { slug: "clothing", name: "Clothing & Linen", description: "Breathable tropical apparel", typeSlug: "clothing", sortOrder: 1 },
    { slug: "crochet", name: "Crochet & Crafts", description: "Handmade yarn creations", typeSlug: "crochet", sortOrder: 2 },
    { slug: "earrings-pendants", name: "Earrings & Pendants", description: "Delicate ornaments & jewelry", typeSlug: "jewelry", sortOrder: 3 },
    { slug: "gift-boxes", name: "Gift Items & Boxes", description: "Wrapped with a personal note", typeSlug: "gift", sortOrder: 4 }
  ];
  const catIdBySlug = new Map<string, string>();
  for (const cd of catDefs) {
    const row = await db.category.upsert({
      where: { slug: cd.slug },
      update: {},
      create: {
        slug: cd.slug,
        name: cd.name,
        description: cd.description,
        productTypeId: typeIdBySlug.get(cd.typeSlug) ?? null,
        featured: true,
        sortOrder: cd.sortOrder
      }
    });
    catIdBySlug.set(cd.slug, row.id);
  }

  // 11. Reusable Size Chart
  const shirtChart = await db.sizeChart.upsert({
    where: { slug: "shirts-tops-guide" },
    update: {},
    create: {
      slug: "shirts-tops-guide",
      name: "Shirts & Tops Size Chart",
      diagramImageUrl: "",
      diagramType: "shirt",
      fitNote: "Relaxed Tropical Fit · True to Size",
      modelNote: "Model is 5'10\" (178 cm) wearing Size M",
      defaultUnit: "cm",
      columns: ["A: Chest", "B: Length", "C: Shoulder", "D: Sleeve"],
      showGuides: true
    }
  });

  const existingChartRows = await db.sizeChartRow.count({ where: { sizeChartId: shirtChart.id } });
  if (existingChartRows === 0) {
    await db.sizeChartRow.createMany({
      data: [
        { sizeChartId: shirtChart.id, sizeLabel: "XS", valuesCm: [96, 68, 42, 60], sortOrder: 1 },
        { sizeChartId: shirtChart.id, sizeLabel: "S", valuesCm: [102, 70, 44, 62], sortOrder: 2 },
        { sizeChartId: shirtChart.id, sizeLabel: "M", valuesCm: [108, 72, 46, 63], sortOrder: 3 },
        { sizeChartId: shirtChart.id, sizeLabel: "L", valuesCm: [114, 74, 48, 65], sortOrder: 4 },
        { sizeChartId: shirtChart.id, sizeLabel: "XL", valuesCm: [120, 76, 50, 66], sortOrder: 5 }
      ]
    });
  }

  // 12. Sample Multi-Category Products
  const existingProducts = await db.product.findMany();
  let sampleShirtId = existingProducts.find((p) => p.slug === "ceylon-linen-shirt")?.id ?? "";
  let giftVariantId = "";

  if (existingProducts.length === 0) {
    // Product 1: Clothing
    const linenShirt = await db.product.create({
      data: {
        slug: "ceylon-linen-shirt",
        title: "Ceylon Linen Shirt",
        subtitle: "Breathable tropical linen for Colombo days & relaxed evenings",
        description: "Tailored from lightweight woven linen ideal for Sri Lankan weather. Pair with our minimalist pendant or wrap as a gift.",
        careNotes: "Gentle cold wash. Dry in shade. Warm iron inside out.",
        productTypeId: typeIdBySlug.get("clothing")!,
        categoryId: catIdBySlug.get("clothing") ?? null,
        sizeChartId: shirtChart.id,
        specs: { fabric: "100% Breathable Linen", fit: "Relaxed Fit" },
        isFragile: false,
        allowGiftWrap: true,
        leadTimeDays: 0,
        featured: true,
        status: "ACTIVE"
      }
    });
    sampleShirtId = linenShirt.id;

    const lsColorOpt = await db.productOption.create({
      data: { productId: linenShirt.id, name: "Color", kind: "swatch", sortOrder: 1 }
    });

    const lsColors = [
      { label: "Olive", hex: "#6B705C", stock: 14 },
      { label: "Sand", hex: "#D8C7B2", stock: 4 },
      { label: "Blush Taupe", hex: "#93857A", stock: 9 },
      { label: "Espresso", hex: "#1E293B", stock: 0 }
    ];
    const lsSizes = ["S", "M", "L", "XL"];
    for (let i = 0; i < lsColors.length; i++) {
      const c = lsColors[i];
      const val = await db.productOptionValue.create({
        data: { optionId: lsColorOpt.id, label: c.label, hexColor: c.hex, sortOrder: i + 1 }
      });
      await db.productMedia.create({
        data: {
          productId: linenShirt.id,
          optionValueId: val.id,
          url: makeProductSvgDataUrl("shirt", c.hex),
          altText: `Ceylon Linen Shirt - ${c.label}`,
          sortOrder: i + 1
        }
      });
      for (const sz of lsSizes) {
        await db.productVariant.create({
          data: {
            productId: linenShirt.id,
            sku: `YM-LS-${c.label.slice(0, 3).toUpperCase()}-${sz}`,
            title: `${c.label} / ${sz}`,
            colorValueId: val.id,
            sizeLabel: sz,
            priceCents: 620000,
            salePriceCents: 495000,
            onHandQty: c.stock === 0 ? 0 : Math.max(1, c.stock - (sz === "XL" ? 2 : 0)),
            reservedQty: 0,
            allowPreorder: false,
            active: true
          }
        });
      }
    }

    // Product 2: Handmade Crochet Tote Bag
    const tote = await db.product.create({
      data: {
        slug: "handmade-crochet-tote",
        title: "Handmade Crochet Tote Bag",
        subtitle: "Hand-crocheted cotton yarn everyday carryall",
        description: "Crocheted by hand with love using durable combed cotton yarn. Custom colors available on request.",
        careNotes: "Hand wash gently in cool water. Lay flat to dry.",
        productTypeId: typeIdBySlug.get("crochet")!,
        categoryId: catIdBySlug.get("crochet") ?? null,
        specs: { yarn: "Combed Cotton Yarn", dimensions: "34 cm × 30 cm" },
        isFragile: false,
        allowGiftWrap: true,
        leadTimeDays: 3,
        featured: true,
        status: "ACTIVE"
      }
    });

    const tOpt = await db.productOption.create({
      data: { productId: tote.id, name: "Yarn Color", kind: "swatch", sortOrder: 1 }
    });

    const tColors = [
      { label: "Warm Taupe", hex: "#93857A", stock: 6 },
      { label: "Blush Cream", hex: "#E9D2C2", stock: 3 },
      { label: "Espresso", hex: "#3A302B", stock: 5 }
    ];
    for (let i = 0; i < tColors.length; i++) {
      const c = tColors[i];
      const val = await db.productOptionValue.create({
        data: { optionId: tOpt.id, label: c.label, hexColor: c.hex, sortOrder: i + 1 }
      });
      await db.productMedia.create({
        data: {
          productId: tote.id,
          optionValueId: val.id,
          url: makeProductSvgDataUrl("tote", c.hex),
          altText: `Handmade Crochet Tote - ${c.label}`,
          sortOrder: i + 1
        }
      });
      const v = await db.productVariant.create({
        data: {
          productId: tote.id,
          sku: `YM-CR-TOTE-${i + 1}`,
          title: c.label,
          colorValueId: val.id,
          sizeLabel: "One Size",
          priceCents: 420000,
          salePriceCents: 365000,
          onHandQty: c.stock,
          reservedQty: 0,
          allowPreorder: true,
          active: true
        }
      });
      if (i === 0) giftVariantId = v.id;
    }

    // Product 3: Earrings
    const earrings = await db.product.create({
      data: {
        slug: "petal-drop-earrings",
        title: "Petal Drop Earrings",
        subtitle: "Lightweight everyday statement earrings · Hypoallergenic",
        description: "Delicate teardrop earrings packed safely in a cushioned keepsake box — ideal for gifting.",
        careNotes: "Keep away from perfume and moisture. Wipe with a soft dry cloth.",
        productTypeId: typeIdBySlug.get("jewelry")!,
        categoryId: catIdBySlug.get("earrings-pendants") ?? null,
        specs: { material: "Gold-Plated / Sterling Finish", length: "3.5 cm drop", weight: "6 g (pair)" },
        isFragile: true,
        allowGiftWrap: true,
        leadTimeDays: 0,
        featured: true,
        status: "ACTIVE"
      }
    });

    const eOpt = await db.productOption.create({
      data: { productId: earrings.id, name: "Finish", kind: "swatch", sortOrder: 1 }
    });
    const eFinishes = [
      { label: "Warm Gold", hex: "#C8A055", stock: 12 },
      { label: "Rose Gold", hex: "#D4A198", stock: 4 },
      { label: "Silver", hex: "#9CA3AF", stock: 9 }
    ];
    for (let i = 0; i < eFinishes.length; i++) {
      const f = eFinishes[i];
      const val = await db.productOptionValue.create({
        data: { optionId: eOpt.id, label: f.label, hexColor: f.hex, sortOrder: i + 1 }
      });
      await db.productMedia.create({
        data: {
          productId: earrings.id,
          optionValueId: val.id,
          url: makeProductSvgDataUrl("earrings", f.hex),
          altText: `Petal Drop Earrings - ${f.label}`,
          sortOrder: i + 1
        }
      });
      await db.productVariant.create({
        data: {
          productId: earrings.id,
          sku: `YM-JW-EAR-${i + 1}`,
          title: f.label,
          colorValueId: val.id,
          sizeLabel: "",
          priceCents: 185000,
          salePriceCents: 145000,
          onHandQty: f.stock,
          reservedQty: 0,
          allowPreorder: false,
          active: true
        }
      });
    }

    // Product 4: Pendant Necklace
    const pendant = await db.product.create({
      data: {
        slug: "diamond-charm-pendant",
        title: "Keepsake Charm Pendant",
        subtitle: "Minimalist pendant necklace ready for gifting",
        description: "Timeless geometric charm pendant suspended on a delicate adjustable chain.",
        careNotes: "Store in the provided pouch when not worn.",
        productTypeId: typeIdBySlug.get("jewelry")!,
        categoryId: catIdBySlug.get("earrings-pendants") ?? null,
        specs: { material: "Anti-tarnish Plated Brass", length: "18 in (45 cm) adjustable", weight: "9 g" },
        isFragile: true,
        allowGiftWrap: true,
        leadTimeDays: 0,
        featured: true,
        status: "ACTIVE"
      }
    });

    const pOpt = await db.productOption.create({
      data: { productId: pendant.id, name: "Finish", kind: "swatch", sortOrder: 1 }
    });
    const pFinishes = [
      { label: "Gold", hex: "#C8A055", stock: 8 },
      { label: "Silver", hex: "#A1A1AA", stock: 6 }
    ];
    for (let i = 0; i < pFinishes.length; i++) {
      const f = pFinishes[i];
      const val = await db.productOptionValue.create({
        data: { optionId: pOpt.id, label: f.label, hexColor: f.hex, sortOrder: i + 1 }
      });
      await db.productMedia.create({
        data: {
          productId: pendant.id,
          optionValueId: val.id,
          url: makeProductSvgDataUrl("pendant", f.hex),
          altText: `Keepsake Charm Pendant - ${f.label}`,
          sortOrder: i + 1
        }
      });
      await db.productVariant.create({
        data: {
          productId: pendant.id,
          sku: `YM-JW-PND-${i + 1}`,
          title: f.label,
          colorValueId: val.id,
          sizeLabel: "",
          priceCents: 240000,
          salePriceCents: 195000,
          onHandQty: f.stock,
          reservedQty: 0,
          allowPreorder: false,
          active: true
        }
      });
    }

    // Product 5: Curated Gift Box
    const giftBox = await db.product.create({
      data: {
        slug: "handmade-blush-gift-box",
        title: "Curated Blush Gift Box",
        subtitle: "Handmade crochet accent + jewelry pouch + Thank-You card",
        description: "Thoughtfully curated gift box wrapped in signature blush ribbon with a personalized handwritten note card.",
        careNotes: "Add your custom card message at checkout — option to hide prices on slip!",
        productTypeId: typeIdBySlug.get("gift")!,
        categoryId: catIdBySlug.get("gift-boxes") ?? null,
        specs: { contents: "Crochet keepsake, earrings pouch & printed note card", occasion: "Birthday, Anniversary, Avurudu & Thank You" },
        isFragile: true,
        allowGiftWrap: true,
        leadTimeDays: 1,
        featured: true,
        status: "ACTIVE"
      }
    });

    const gOpt = await db.productOption.create({
      data: { productId: giftBox.id, name: "Box Theme", kind: "swatch", sortOrder: 1 }
    });
    const gThemes = [
      { label: "Blush Beige", hex: "#E9D2C2", stock: 10 },
      { label: "Warm Taupe", hex: "#93857A", stock: 7 }
    ];
    for (let i = 0; i < gThemes.length; i++) {
      const gt = gThemes[i];
      const val = await db.productOptionValue.create({
        data: { optionId: gOpt.id, label: gt.label, hexColor: gt.hex, sortOrder: i + 1 }
      });
      await db.productMedia.create({
        data: {
          productId: giftBox.id,
          optionValueId: val.id,
          url: makeProductSvgDataUrl("giftbox", gt.hex, "#141210"),
          altText: `Curated Gift Box - ${gt.label}`,
          sortOrder: i + 1
        }
      });
      await db.productVariant.create({
        data: {
          productId: giftBox.id,
          sku: `YM-GF-BOX-${i + 1}`,
          title: gt.label,
          colorValueId: val.id,
          sizeLabel: "",
          priceCents: 680000,
          salePriceCents: 590000,
          onHandQty: gt.stock,
          reservedQty: 0,
          allowPreorder: false,
          active: true
        }
      });
    }
  }

  // 13. Coupons
  await db.coupon.createMany({
    data: [
      {
        code: "THANKYOU20",
        description: "20% off your next order (from Thank-You card)",
        discountType: "PERCENT",
        discountValue: 20,
        minSpendCents: 200000,
        maxDiscountCents: 300000,
        usageLimitTotal: 500,
        usageLimitPerCustomer: 1,
        showInAnnouncement: true,
        active: true
      },
      {
        code: "FREESHIP",
        description: "Free islandwide delivery across Sri Lanka",
        discountType: "FREE_SHIPPING",
        discountValue: 0,
        minSpendCents: 500000,
        usageLimitPerCustomer: 2,
        active: true
      }
    ],
    skipDuplicates: true
  });

  // 14. Free Gift With Purchase rule
  const existingGiftRulesCount = await db.freeGiftRule.count();
  if (existingGiftRulesCount === 0 && giftVariantId) {
    await db.freeGiftRule.create({
      data: {
        title: "Free Handmade Crochet Gift on orders over Rs. 12,000",
        minSpendCents: 1200000,
        giftVariantId,
        active: true
      }
    });
  }

  // 15. Sample Giveaway Campaign
  const camp = await db.giveawayCampaign.upsert({
    where: { slug: "handmade-gift-draw" },
    update: {},
    create: {
      slug: "handmade-gift-draw",
      title: "Win a Curated Yarnmuse & Crafts Gift Box",
      description:
        "Celebrate handmade craft with us! Enter our Sri Lanka islandwide giveaway to win a curated blush gift box containing a handmade crochet accessory and drop earrings — delivered free (Rs. 0).",
      bannerImageUrl: "/seed/brand-thankyou-card.jpg",
      entryMode: "FORM",
      rulesText:
        "One entry per Sri Lankan phone number. Winner is randomly selected from Admin and notified via WhatsApp (+94-758167490) to choose preferred color/finish.",
      endsAt: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000),
      status: "ACTIVE"
    }
  });

  await db.giveawayEntry.createMany({
    data: [
      { campaignId: camp.id, name: "Dilini Perera", phone: "+94771112233", email: "dilini@example.lk", instagramHandle: "@dilini.lk" },
      { campaignId: camp.id, name: "Kavindi Silva", phone: "+94714445566", email: "kavindi@example.lk", instagramHandle: "@kavindi_s" }
    ],
    skipDuplicates: true
  });

  // 16. Super Admin User
  const adminEmail = (process.env.ADMIN_EMAIL ?? "yarnmuseandcrafts@gmail.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "ChangeMe@2026!";
  await db.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: process.env.ADMIN_NAME ?? "Store Owner",
      email: adminEmail,
      phone: "+94-758167490",
      passwordHash: hashPassword(adminPassword),
      role: "SUPER_ADMIN",
      active: true
    }
  });

  // 17. Sample Orders & Tracking Timeline
  const existingOrdersCount = await db.order.count();
  if (existingOrdersCount === 0) {
    const o1 = await db.order.create({
      data: {
        orderNumber: "YM-2026-1042",
        customerName: "Nethmi Perera",
        customerPhone: "+94774128890",
        customerEmail: "nethmi@example.lk",
        province: "Western",
        district: "Colombo",
        city: "Colombo 07",
        addressLine: "42 Ward Place",
        landmark: "Near Town Hall",
        orderType: "STANDARD",
        paymentMethod: "COD",
        paymentStatus: "PENDING",
        status: "IN_TRANSIT",
        subtotalCents: 640000,
        discountCents: 0,
        shippingFeeCents: 35000,
        giftWrapSelected: true,
        giftWrapFeeCents: 35000,
        giftCardMessage: "Happy Birthday! Handmade with love.",
        hidePriceOnSlip: true,
        hasFragileItems: true,
        totalCents: 710000
      }
    });

    await db.orderItem.createMany({
      data: [
        {
          orderId: o1.id,
          productTitleSnapshot: "Ceylon Linen Shirt",
          variantTitleSnapshot: "Olive / M",
          skuSnapshot: "YM-LS-OLI-M",
          unitPriceCentsSnapshot: 495000,
          qty: 1,
          isFreeGift: false,
          isFragile: false
        },
        {
          orderId: o1.id,
          productTitleSnapshot: "Petal Drop Earrings",
          variantTitleSnapshot: "Warm Gold",
          skuSnapshot: "YM-JW-EAR-1",
          unitPriceCentsSnapshot: 145000,
          qty: 1,
          isFreeGift: false,
          isFragile: true
        }
      ]
    });

    await db.payment.create({
      data: {
        orderId: o1.id,
        method: "COD",
        amountCents: 710000,
        status: "PENDING"
      }
    });

    const s1 = await db.shipment.create({
      data: {
        orderId: o1.id,
        carrierName: "Koombiyo Express",
        trackingNumber: "KMB-9940-8821",
        milestoneIndex: 3,
        etaText: "Arriving in 1–2 Working Days"
      }
    });

    await db.shipmentEvent.createMany({
      data: [
        {
          shipmentId: s1.id,
          statusLabel: "Order Placed",
          location: "Online Store",
          description: "Cash on Delivery order confirmed & items reserved.",
          eventTime: new Date(Date.now() - 26 * 3600 * 1000)
        },
        {
          shipmentId: s1.id,
          statusLabel: "Packed & QC Passed",
          location: "Colombo Dispatch",
          description: "Shirt folded, earrings bubble-wrapped (FRAGILE), gift note enclosed.",
          eventTime: new Date(Date.now() - 18 * 3600 * 1000)
        },
        {
          shipmentId: s1.id,
          statusLabel: "Handed to Courier",
          location: "Colombo Hub",
          description: "Picked up by Koombiyo Express rider.",
          eventTime: new Date(Date.now() - 10 * 3600 * 1000)
        },
        {
          shipmentId: s1.id,
          statusLabel: "In Transit",
          location: "Peliyagoda Sorting Center",
          description: "Sorted and en route to Colombo 07 delivery branch.",
          eventTime: new Date(Date.now() - 2 * 3600 * 1000)
        }
      ]
    });

    await db.adminNotification.createMany({
      data: [
        {
          type: "NEW_ORDER",
          title: "New Order #YM-2026-1042 — Rs. 7,100",
          message: "Colombo 07 · COD · Linen Shirt + Fragile Earrings (Gift Wrapped)",
          orderId: o1.id,
          productId: sampleShirtId || null,
          linkHref: `/admin/orders`,
          isRead: false
        },
        {
          type: "LOW_STOCK",
          title: "Low Stock Alert: Ceylon Linen Shirt (Sand)",
          message: "Only 4 units left — check Catalog & Inventory.",
          productId: sampleShirtId || null,
          linkHref: `/admin/catalog`,
          isRead: false
        }
      ]
    });
  }

  // 18. Default Notification Templates
  await db.notificationTemplate.createMany({
    data: [
      {
        eventKey: "ORDER_PLACED",
        channel: "whatsapp",
        subject: "Order Confirmed",
        body: "Hi {{customerName}}! Thank you for ordering from {{brandName}}. Your order #{{orderNumber}} ({{total}}) is confirmed. Track live: {{trackingUrl}}"
      },
      {
        eventKey: "DELIVERED_THANKYOU20",
        channel: "whatsapp",
        subject: "Thank You — 20% Off Next Order",
        body: "Thank you for choosing {{brandName}}! Enjoy 20% off your next order with code THANKYOU20. We'd love your 5-star feedback!"
      }
    ],
    skipDuplicates: true
  });

  console.log("Seed complete!");
  console.log(`Admin login email: ${adminEmail}`);
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
