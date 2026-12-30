import { getCategoriesAndTypes, getSiteShell } from "@/lib/storefront";
import { StoreHeader } from "./StoreHeader";
import { StoreFooter } from "./StoreFooter";

export async function StorefrontShell({
  children
}: {
  children: React.ReactNode;
}) {
  const [{ store, theme, menus }, { productTypes, categories }] = await Promise.all([
    getSiteShell(),
    getCategoriesAndTypes()
  ]);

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
        productTypes={productTypes.map((pt) => ({ id: pt.id, slug: pt.slug, name: pt.name }))}
        categories={categories.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          productTypeId: c.productTypeId
        }))}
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
