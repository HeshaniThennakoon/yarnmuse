import Link from "next/link";
import { Mail, MessageCircle, Phone } from "lucide-react";

type MenuLink = { id: string; location: string; label: string; href: string };

export function StoreFooter({
  brandName,
  tagline,
  phone,
  email,
  businessHours,
  footerCopyright,
  menuItems
}: {
  brandName: string;
  tagline: string;
  phone: string;
  email: string;
  businessHours: string;
  footerCopyright: string;
  menuItems: MenuLink[];
}) {
  const helpLinks = menuItems.filter((m) => m.location === "footer_help");
  const waDigits = phone.replace(/\D/g, "");

  return (
    <footer className="no-print border-t border-[var(--ym-border)] bg-[var(--ym-surface)] pb-20 lg:pb-0">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
        <div className="space-y-2.5">
          <div className="font-heading text-2xl font-semibold tracking-wider text-[var(--ym-ink)]">
            {brandName}
          </div>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--ym-taupe)]">
            {tagline}
          </p>
          <p className="text-xs text-[var(--ym-muted)] leading-relaxed pt-1">
            Islandwide delivery across Sri Lanka. Cash on Delivery &amp; Bank Transfer accepted.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="font-semibold text-[var(--ym-ink)]">Explore</div>
          <ul className="space-y-1.5 text-xs text-[var(--ym-muted)]">
            <li><Link href="/shop?type=clothing" className="hover:text-[var(--ym-ink)]">Clothing &amp; Linen</Link></li>
            <li><Link href="/shop?type=crochet" className="hover:text-[var(--ym-ink)]">Crochet &amp; Yarn Crafts</Link></li>
            <li><Link href="/shop?type=jewelry" className="hover:text-[var(--ym-ink)]">Earrings, Pendants &amp; Ornaments</Link></li>
            <li><Link href="/shop?type=gift" className="hover:text-[var(--ym-ink)]">Gift Items &amp; Boxes</Link></li>
            <li><Link href="/giveaway/handmade-gift-draw" className="hover:text-[var(--ym-ink)]">Giveaways</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="font-semibold text-[var(--ym-ink)]">Customer Care</div>
          <ul className="space-y-1.5 text-xs text-[var(--ym-muted)]">
            <li><Link href="/track" className="hover:text-[var(--ym-ink)]">Track Your Order</Link></li>
            {helpLinks.map((link) => (
              <li key={link.id}>
                <Link href={link.href} className="hover:text-[var(--ym-ink)]">
                  {link.label}
                </Link>
              </li>
            ))}
            <li><Link href="/admin" className="hover:text-[var(--ym-ink)]">Owner Admin Panel</Link></li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <div className="font-semibold text-[var(--ym-ink)]">Connect With Us</div>
          <div className="space-y-2 text-xs text-[var(--ym-muted)]">
            {phone && (
              <div className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5" />
                <a href={`tel:${phone}`} className="hover:text-[var(--ym-ink)]">{phone}</a>
              </div>
            )}
            {email && (
              <div className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5" />
                <a href={`mailto:${email}`} className="hover:text-[var(--ym-ink)] break-all">{email}</a>
              </div>
            )}
            {waDigits && (
              <a
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--ym-border)] bg-[var(--ym-wash)] px-3 py-1.5 text-xs font-semibold text-[var(--ym-ink)] hover:opacity-85"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Chat on WhatsApp
              </a>
            )}
            {businessHours && <div className="pt-1">{businessHours}</div>}
          </div>
        </div>
      </div>
      <div className="border-t border-[var(--ym-border)] px-4 py-4 text-center text-xs text-[var(--ym-muted)]">
        © {new Date().getFullYear()} {brandName}. {footerCopyright}
      </div>
    </footer>
  );
}
