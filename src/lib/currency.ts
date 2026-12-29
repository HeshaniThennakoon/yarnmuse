export type CurrencyConfig = {
  currencyCode?: string;
  currencySymbol?: string;
  currencyFormatMode?: string;
  showDecimals?: boolean;
};

export function formatLKR(cents: number, cfg?: CurrencyConfig): string {
  const amount = (Number(cents) || 0) / 100;
  const mode = cfg?.currencyFormatMode ?? "symbol";
  const showDecimals = cfg?.showDecimals ?? mode === "code";
  const formatted = amount.toLocaleString("en-LK", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0
  });
  if (mode === "code") {
    return `${cfg?.currencyCode ?? "LKR"} ${formatted}`;
  }
  return `${cfg?.currencySymbol ?? "Rs."} ${formatted}`;
}

export function rupeesToCents(rupees: number | string): number {
  const n = typeof rupees === "string" ? Number(rupees.replace(/,/g, "")) : rupees;
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}
