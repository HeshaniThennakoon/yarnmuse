import type { ThemePalette } from "@/db";

export const DEFAULT_LIGHT_PALETTE: ThemePalette = {
  bg: "#FAF5F2",
  surface: "#FFFFFF",
  blush: "#E9D2C2",
  wash: "#F3DED9",
  taupe: "#93857A",
  cta: "#7D7167",
  ink: "#141210",
  muted: "#6B5F56",
  border: "#E0CFC3",
  ratingGold: "#D4A14A",
  barBg: "#141210",
  barText: "#F4ECE6"
};

export const DEFAULT_DARK_PALETTE: ThemePalette = {
  bg: "#161311",
  surface: "#211C19",
  blush: "#3A302B",
  wash: "#2B2420",
  taupe: "#C9B2A2",
  cta: "#E9D2C2",
  ink: "#F4ECE6",
  muted: "#B8A99D",
  border: "#352D28",
  ratingGold: "#FFEBBC",
  barBg: "#0E0C0A",
  barText: "#E9D2C2"
};

export const TRACKING_MILESTONES = [
  { key: "PLACED", label: "Placed" },
  { key: "CONFIRMED", label: "Paid / COD" },
  { key: "PACKED", label: "Packed" },
  { key: "IN_TRANSIT", label: "In Transit" },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { key: "DELIVERED", label: "Delivered" }
] as const;

export const SRI_LANKA_DISTRICTS: Array<{
  province: string;
  district: string;
  feeRupees: number;
  etaMin: number;
  etaMax: number;
}> = [
  { province: "Western", district: "Colombo", feeRupees: 350, etaMin: 1, etaMax: 2 },
  { province: "Western", district: "Gampaha", feeRupees: 400, etaMin: 1, etaMax: 2 },
  { province: "Western", district: "Kalutara", feeRupees: 420, etaMin: 2, etaMax: 3 },
  { province: "Central", district: "Kandy", feeRupees: 480, etaMin: 2, etaMax: 3 },
  { province: "Central", district: "Matale", feeRupees: 520, etaMin: 2, etaMax: 4 },
  { province: "Central", district: "Nuwara Eliya", feeRupees: 550, etaMin: 3, etaMax: 4 },
  { province: "Southern", district: "Galle", feeRupees: 480, etaMin: 2, etaMax: 3 },
  { province: "Southern", district: "Matara", feeRupees: 520, etaMin: 2, etaMax: 4 },
  { province: "Southern", district: "Hambantota", feeRupees: 560, etaMin: 3, etaMax: 4 },
  { province: "North Western", district: "Kurunegala", feeRupees: 480, etaMin: 2, etaMax: 3 },
  { province: "North Western", district: "Puttalam", feeRupees: 520, etaMin: 2, etaMax: 4 },
  { province: "Sabaragamuwa", district: "Ratnapura", feeRupees: 500, etaMin: 2, etaMax: 4 },
  { province: "Sabaragamuwa", district: "Kegalle", feeRupees: 480, etaMin: 2, etaMax: 3 },
  { province: "North Central", district: "Anuradhapura", feeRupees: 560, etaMin: 3, etaMax: 4 },
  { province: "North Central", district: "Polonnaruwa", feeRupees: 580, etaMin: 3, etaMax: 4 },
  { province: "Uva", district: "Badulla", feeRupees: 560, etaMin: 3, etaMax: 4 },
  { province: "Uva", district: "Monaragala", feeRupees: 600, etaMin: 3, etaMax: 5 },
  { province: "Eastern", district: "Batticaloa", feeRupees: 600, etaMin: 3, etaMax: 5 },
  { province: "Eastern", district: "Trincomalee", feeRupees: 600, etaMin: 3, etaMax: 5 },
  { province: "Eastern", district: "Ampara", feeRupees: 600, etaMin: 3, etaMax: 5 },
  { province: "Northern", district: "Jaffna", feeRupees: 620, etaMin: 3, etaMax: 5 },
  { province: "Northern", district: "Kilinochchi", feeRupees: 650, etaMin: 4, etaMax: 5 },
  { province: "Northern", district: "Mannar", feeRupees: 650, etaMin: 4, etaMax: 5 },
  { province: "Northern", district: "Vavuniya", feeRupees: 620, etaMin: 3, etaMax: 5 },
  { province: "Northern", district: "Mullaitivu", feeRupees: 650, etaMin: 4, etaMax: 5 }
];

export function renderInlinePaletteCss(light: ThemePalette, dark: ThemePalette, logoMaxHeightPx: number): string {
  return `
    :root {
      --ym-bg: ${light.bg};
      --ym-surface: ${light.surface};
      --ym-blush: ${light.blush};
      --ym-wash: ${light.wash};
      --ym-taupe: ${light.taupe};
      --ym-cta: ${light.cta};
      --ym-ink: ${light.ink};
      --ym-muted: ${light.muted};
      --ym-border: ${light.border};
      --ym-gold: ${light.ratingGold};
      --ym-bar-bg: ${light.barBg};
      --ym-bar-text: ${light.barText};
      --ym-logo-max-h: ${logoMaxHeightPx}px;
    }
    html.dark {
      --ym-bg: ${dark.bg};
      --ym-surface: ${dark.surface};
      --ym-blush: ${dark.blush};
      --ym-wash: ${dark.wash};
      --ym-taupe: ${dark.taupe};
      --ym-cta: ${dark.cta};
      --ym-ink: ${dark.ink};
      --ym-muted: ${dark.muted};
      --ym-border: ${dark.border};
      --ym-gold: ${dark.ratingGold};
      --ym-bar-bg: ${dark.barBg};
      --ym-bar-text: ${dark.barText};
    }
  `;
}
