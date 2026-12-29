import { getSiteShell } from "@/lib/storefront";
import { BrandThemeEditor } from "@/components/admin/BrandThemeEditor";

export const dynamic = "force-dynamic";

export default async function BrandThemeAdminPage() {
  const { store, theme } = await getSiteShell();

  return (
    <BrandThemeEditor
      initialStore={{
        brandName: store.brandName,
        tagline: store.tagline,
        phone: store.phone,
        email: store.email,
        lightLogoUrl: store.lightLogoUrl,
        darkLogoUrl: store.darkLogoUrl,
        logoMaxHeightPx: store.logoMaxHeightPx,
        announcementEnabled: store.announcementEnabled,
        announcementText: store.announcementText,
        footerCopyright: store.footerCopyright
      }}
      initialShowToggle={theme.showThemeIconToggle}
      initialLight={theme.lightTokens}
      initialDark={theme.darkTokens}
    />
  );
}
