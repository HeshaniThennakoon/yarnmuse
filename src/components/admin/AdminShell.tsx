"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  Gift,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Package,
  Ruler,
  Settings,
  ShoppingBag,
  Sparkles,
  X
} from "lucide-react";
import { ThemeIconToggle } from "@/components/storefront/ThemeIconToggle";
import type { AdminRealtimeEvent } from "@/lib/realtime";

type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  linkHref: string;
  isRead: boolean;
  createdAt: string;
};

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders & Tracking", icon: ShoppingBag },
  { href: "/admin/catalog", label: "Catalog & Stock", icon: Package },
  { href: "/admin/size-charts", label: "Size Charts", icon: Ruler },
  { href: "/admin/promotions", label: "Coupons & Giveaways", icon: Gift },
  { href: "/admin/brand-theme", label: "Brand, Logo & Theme", icon: Palette },
  { href: "/admin/cms", label: "CMS & Copy", icon: Sparkles },
  { href: "/admin/settings", label: "Settings & Banks", icon: Settings }
];

export function AdminShell({
  brandName,
  lightLogoUrl,
  userName,
  initialNotifications,
  children
}: {
  brandName: string;
  lightLogoUrl: string;
  userName: string;
  initialNotifications: NotificationItem[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifs, setNotifs] = useState<NotificationItem[]>(initialNotifications);
  const [toast, setToast] = useState<AdminRealtimeEvent | null>(null);

  const unreadCount = notifs.filter((n) => !n.isRead).length;

  useEffect(() => {
    const es = new EventSource("/api/admin/events");
    es.onmessage = (msg) => {
      try {
        const ev = JSON.parse(msg.data) as AdminRealtimeEvent;
        if (ev.type !== "STOCK_UPDATED") {
          setNotifs((prev) => [
            {
              id: `live-${Date.now()}-${Math.random()}`,
              type: ev.type,
              title: ev.title,
              message: ev.message,
              linkHref: ev.linkHref ?? "/admin/orders",
              isRead: false,
              createdAt: ev.createdAt
            },
            ...prev
          ]);
          setToast(ev);
          setTimeout(() => setToast(null), 5000);
        }
        router.refresh();
      } catch {
        // ignore parse errors
      }
    };
    return () => es.close();
  }, [router]);

  async function markAllRead() {
    await fetch("/api/admin/notifications", { method: "POST" }).catch(() => {});
    setNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function logout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-[var(--ym-bg)] text-[var(--ym-ink)]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:sticky lg:top-0 lg:flex lg:h-screen w-64 shrink-0 flex-col border-r border-[var(--ym-border)] bg-[#161311] text-[#F4ECE6]">
        <div className="flex items-center gap-2.5 border-b border-[#352D28] px-5 py-4">
          {lightLogoUrl && (
            <img
              src={lightLogoUrl}
              alt={brandName}
              className="h-9 w-9 rounded-lg object-contain bg-[#E9D2C2]"
            />
          )}
          <div className="min-w-0">
            <div className="font-heading text-base font-semibold tracking-wider truncate">
              {brandName}
            </div>
            <div className="text-[10px] uppercase tracking-widest text-[#B8A99D]">
              Admin Panel
            </div>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto space-y-1 p-3 text-xs font-medium">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 transition ${
                  active
                    ? "bg-[#3A302B] text-[#E9D2C2] font-semibold"
                    : "text-[#B8A99D] hover:bg-[#211C19] hover:text-[#F4ECE6]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-[#352D28] p-3 text-xs space-y-2">
          <Link href="/" className="block rounded-lg border border-[#352D28] px-3 py-2 text-center text-[#E9D2C2] hover:bg-[#211C19]">
            View Live Store →
          </Link>
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-lg px-3 py-2 text-[#B8A99D] hover:bg-[#211C19] hover:text-[#F4ECE6]"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out ({userName})
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative flex h-full w-64 flex-col bg-[#161311] text-[#F4ECE6] p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#352D28] pb-3">
              <span className="font-heading text-lg">{brandName}</span>
              <button type="button" onClick={() => setSidebarOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <nav className="space-y-1 text-xs">
              {NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[#E9D2C2] hover:bg-[#211C19]"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <button type="button" onClick={logout} className="mt-auto rounded-lg border border-[#352D28] py-2 text-xs text-[#B8A99D]">
              Sign Out
            </button>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[var(--ym-border)] bg-[var(--ym-surface)] px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-[var(--ym-border)] p-2 lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="rounded-full border border-[var(--ym-border)] bg-[var(--ym-wash)] px-3 py-1 text-[11px] font-semibold text-[var(--ym-ink)]">
              Sri Lanka · LKR (Rs.)
            </span>
          </div>

          <div className="flex items-center gap-2.5 relative">
            <ThemeIconToggle />
            <button
              type="button"
              onClick={() => setBellOpen((o) => !o)}
              aria-label="Order and catalog notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--ym-border)] bg-[var(--ym-surface)] hover:bg-[var(--ym-wash)]"
            >
              <Bell className="h-[18px] w-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="absolute right-0 top-12 z-50 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-[var(--ym-border)] bg-[var(--ym-surface)] shadow-xl">
                <div className="flex items-center justify-between border-b border-[var(--ym-border)] px-4 py-2.5 text-xs">
                  <span className="font-bold">Live Notifications ({unreadCount})</span>
                  <button type="button" onClick={markAllRead} className="text-[var(--ym-cta)] hover:underline">
                    Mark all read
                  </button>
                </div>
                <div className="max-h-80 divide-y divide-[var(--ym-border)] overflow-y-auto text-xs">
                  {notifs.length === 0 ? (
                    <div className="p-4 text-center text-[var(--ym-muted)]">No notifications yet.</div>
                  ) : (
                    notifs.slice(0, 12).map((n) => (
                      <Link
                        key={n.id}
                        href={n.linkHref}
                        onClick={() => setBellOpen(false)}
                        className={`block px-4 py-3 hover:bg-[var(--ym-wash)] ${n.isRead ? "opacity-75" : "bg-[var(--ym-blush)]/35"}`}
                      >
                        <div className="font-semibold text-[var(--ym-ink)]">{n.title}</div>
                        <div className="text-[var(--ym-muted)] mt-0.5">{n.message}</div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 min-w-0">{children}</main>
      </div>

      {/* Live Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl border border-[var(--ym-ink)] bg-[var(--ym-surface)] p-4 shadow-2xl text-xs">
          <div className="font-bold text-[var(--ym-ink)]">{toast.title}</div>
          <div className="text-[var(--ym-muted)] mt-0.5">{toast.message}</div>
          {toast.linkHref && (
            <Link
              href={toast.linkHref}
              onClick={() => setToast(null)}
              className="mt-2 inline-block font-semibold underline text-[var(--ym-cta)]"
            >
              Open →
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
