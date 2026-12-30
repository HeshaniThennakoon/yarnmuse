import Link from "next/link";

type Props = {
  brandName: string;
  lightLogoUrl: string;
  darkLogoUrl?: string;
  maxHeightPx?: number;
  href?: string;
  showWordmarkBesideLogo?: boolean;
};

export function AutoFitLogo({
  brandName,
  lightLogoUrl,
  darkLogoUrl,
  maxHeightPx = 42,
  href = "/",
  showWordmarkBesideLogo = true
}: Props) {
  const effectiveLight = lightLogoUrl || darkLogoUrl || "";
  const effectiveDark = darkLogoUrl || lightLogoUrl || "";
  const clamped = Math.max(24, Math.min(56, maxHeightPx));

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 min-w-0 shrink-0 group"
      aria-label={brandName}
    >
      {effectiveLight ? (
        <>
          <img
            src={effectiveLight}
            alt={brandName}
            style={{ maxHeight: `${clamped}px` }}
            className="block dark:hidden h-auto w-auto max-w-[140px] sm:max-w-[180px] object-contain rounded-md shrink-0"
          />
          <img
            src={effectiveDark}
            alt={brandName}
            style={{ maxHeight: `${clamped}px` }}
            className="hidden dark:block h-auto w-auto max-w-[140px] sm:max-w-[180px] object-contain rounded-md shrink-0"
          />
        </>
      ) : null}
      {showWordmarkBesideLogo && (
        <span className="font-heading text-base sm:text-xl font-semibold tracking-wider text-[var(--ym-ink)] truncate">
          {brandName}
        </span>
      )}
    </Link>
  );
}
