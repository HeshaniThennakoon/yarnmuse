import type { Metadata } from "next";
import "./globals.css";
import { renderInlinePaletteCss } from "@/lib/constants";
import { getSiteShell } from "@/lib/storefront";
import { CartProvider } from "@/components/storefront/CartProvider";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { store } = await getSiteShell();
  return {
    title: `${store.brandName} — ${store.tagline}`,
    description: store.seoDescription,
    icons: store.faviconUrl ? { icon: store.faviconUrl } : undefined
  };
}

export default async function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const { theme, store } = await getSiteShell();
  const paletteCss = renderInlinePaletteCss(
    theme.lightTokens,
    theme.darkTokens,
    store.logoMaxHeightPx
  );

  // Fonts are DB-driven from themeConfigs so Admin can change typography with zero redeploy
  const fontVarsCss = `
    :root {
      --font-heading: "${theme.headingFont}", Georgia, serif;
      --font-body: "${theme.bodyFont}", system-ui, sans-serif;
    }
  `;
  const googleFontsHref = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(
    theme.headingFont
  ).replace(/%20/g, "+")}:wght@500;600;700&family=${encodeURIComponent(
    theme.bodyFont
  ).replace(/%20/g, "+")}:wght@400;500;600;700&display=swap`;

  const noFlashScript = `
    (function(){
      try {
        var t = localStorage.getItem('ym-theme');
        if (t === 'dark' || (!t && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
          document.documentElement.classList.add('dark');
        }
      } catch(e) {}
    })();
  `;

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={googleFontsHref} />
        <style dangerouslySetInnerHTML={{ __html: fontVarsCss + paletteCss }} />
        <script dangerouslySetInnerHTML={{ __html: noFlashScript }} />
      </head>
      <body className="min-h-screen antialiased bg-[var(--ym-bg)] text-[var(--ym-ink)]">
        <CartProvider
          brandName={store.brandName}
          lightLogoUrl={store.lightLogoUrl}
          darkLogoUrl={store.darkLogoUrl}
        >
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
