import { getSiteShell } from "@/lib/storefront";
import { StoreHeader } from "./StoreHeader";
import { StoreFooter } from "./StoreFooter";

export async function StorefrontShell({
  children
}: {
  children: React.ReactNode;
}) {
  const { store, theme, menus } = await getSiteShell();

  return (
    <div className="flex min-h-screen flex-col">
      <StoreHeader
        brandName={store.brandName}
        lightLogoUrl={store.lightLogoUrl}
        darkLogoUrl={store.darkLogoUrl}
        logoMaxHeightPx={store.logoMaxHeightPx}
        announcementEnabled={store.announcementEnabled}
        announcementText={store.announcementText}
        showThemeIconToggle={theme.showThemeIconToggle}
        menuItems={menus}
      />
      <main className="flex-1">{children}</main>
      <StoreFooter
        brandName={store.brandName}
        tagline={store.tagline}
        phone={store.phone}
        email={store.email}
        businessHours={store.businessHours}
        footerCopyright={store.footerCopyright}
        menuItems={menus}
      />
    </div>
  );
}
