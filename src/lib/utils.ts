import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function normalizeSriLankaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+94${digits.slice(1)}`;
  if (digits.length === 9) return `+94${digits}`;
  return raw.trim();
}

export function cmToInches(cm: number): string {
  return (cm / 2.54).toFixed(1);
}

const DEFAULT_SIZE_ORDER = [
  "XXS",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "2XL",
  "3XL",
  "4XL",
  "5XL",
  "FREE",
  "ONE SIZE"
];

/**
 * Sorts size labels according to the product's admin size chart row order first,
 * falling back to standard dress size order (XXS..XL..5XL) or numeric order.
 */
export function sortSizes(
  sizes: string[],
  sizeChartRows?: Array<{ sizeLabel: string }> | null
): string[] {
  const chartOrder = (sizeChartRows ?? []).map((r) => r.sizeLabel.trim().toUpperCase());

  return [...sizes].sort((a, b) => {
    const aKey = a.trim().toUpperCase();
    const bKey = b.trim().toUpperCase();

    const aChartIdx = chartOrder.indexOf(aKey);
    const bChartIdx = chartOrder.indexOf(bKey);
    if (aChartIdx !== -1 && bChartIdx !== -1) return aChartIdx - bChartIdx;
    if (aChartIdx !== -1) return -1;
    if (bChartIdx !== -1) return 1;

    const aStdIdx = DEFAULT_SIZE_ORDER.indexOf(aKey);
    const bStdIdx = DEFAULT_SIZE_ORDER.indexOf(bKey);
    if (aStdIdx !== -1 && bStdIdx !== -1) return aStdIdx - bStdIdx;
    if (aStdIdx !== -1) return -1;
    if (bStdIdx !== -1) return 1;

    const aNum = Number(aKey);
    const bNum = Number(bKey);
    if (!Number.isNaN(aNum) && !Number.isNaN(bNum)) return aNum - bNum;

    return aKey.localeCompare(bKey);
  });
}
