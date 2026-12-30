"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, X } from "lucide-react";

export type CartLine = {
  variantId: string;
  productId: string;
  slug: string;
  title: string;
  variantTitle: string;
  sku: string;
  imageUrl: string;
  unitPriceCents: number;
  qty: number;
  isFragile: boolean;
  allowGiftWrap: boolean;
  customNote?: string;
  maxStock?: number;
  allowPreorder?: boolean;
};

type BagDropEvent = {
  id: number;
  imageUrl: string;
  title: string;
  newCount: number;
};

type CartContextValue = {
  items: CartLine[];
  addItem: (item: CartLine) => boolean;
  updateQty: (variantId: string, qty: number) => void;
  removeItem: (variantId: string) => void;
  clearCart: () => void;
  count: number;
  subtotalCents: number;
  liveStockMap: Record<string, number>;
  stockAlert: string | null;
  dismissStockAlert: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "ym_cart_v1";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartLine[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [dropEvent, setDropEvent] = useState<BagDropEvent | null>(null);
  const [stockAlert, setStockAlert] = useState<string | null>(null);
  const [liveStockMap, setLiveStockMap] = useState<Record<string, number>>({});
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alertTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function showAlert(msg: string) {
    setStockAlert(msg);
    if (alertTimerRef.current) clearTimeout(alertTimerRef.current);
    alertTimerRef.current = setTimeout(() => setStockAlert(null), 6000);
  }

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }, [items, hydrated]);

  // Subscribe to public real-time stock updates (SSE)
  useEffect(() => {
    if (!hydrated) return;
    const es = new EventSource("/api/storefront/stock-events");
    es.onmessage = (e) => {
      try {
        const ev = JSON.parse(e.data) as {
          type?: string;
          variantId?: string;
          newOnHandQty?: number;
        };
        if (ev.type === "STOCK_UPDATED" && ev.variantId && typeof ev.newOnHandQty === "number") {
          const vId = ev.variantId;
          const qtyLeft = Math.max(0, ev.newOnHandQty);
          setLiveStockMap((prev) => ({ ...prev, [vId]: qtyLeft }));

          setItems((prev) => {
            const match = prev.find((i) => i.variantId === vId);
            if (!match) return prev;
            if (!match.allowPreorder) {
              if (qtyLeft <= 0) {
                showAlert(`Heads up: "${match.title} (${match.variantTitle})" just sold out.`);
              } else if (match.qty > qtyLeft) {
                showAlert(
                  `Stock updated: Only ${qtyLeft} left for "${match.title} (${match.variantTitle})". Please review your bag.`
                );
              }
            }
            return prev.map((i) => (i.variantId === vId ? { ...i, maxStock: qtyLeft } : i));
          });
        }
      } catch {
        // ignore malformed SSE
      }
    };
    return () => es.close();
  }, [hydrated]);

  function addItem(incoming: CartLine): boolean {
    const existing = items.find((i) => i.variantId === incoming.variantId);
    const currentQty = existing?.qty ?? 0;
    const knownMax =
      liveStockMap[incoming.variantId] ?? incoming.maxStock ?? existing?.maxStock;
    const isPreorder = incoming.allowPreorder ?? existing?.allowPreorder ?? false;

    if (!isPreorder && typeof knownMax === "number") {
      if (knownMax <= 0) {
        showAlert(`"${incoming.title} (${incoming.variantTitle})" is currently sold out.`);
        return false;
      }
      if (currentQty >= knownMax) {
        showAlert(
          `Only ${knownMax} left in stock for "${incoming.title} (${incoming.variantTitle})" — already in your bag.`
        );
        return false;
      }
    }

    const allowedAddQty =
      !isPreorder && typeof knownMax === "number"
        ? Math.min(incoming.qty, Math.max(0, knownMax - currentQty))
        : incoming.qty;

    if (allowedAddQty <= 0) return false;

    const currentCount = items.reduce((sum, i) => sum + i.qty, 0);
    const nextCount = currentCount + allowedAddQty;

    setItems((prev) => {
      const idx = prev.findIndex((i) => i.variantId === incoming.variantId);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          qty: copy[idx].qty + allowedAddQty,
          maxStock: typeof knownMax === "number" ? knownMax : copy[idx].maxStock,
          allowPreorder: isPreorder,
          customNote: incoming.customNote ?? copy[idx].customNote
        };
        return copy;
      }
      return [
        ...prev,
        {
          ...incoming,
          qty: allowedAddQty,
          maxStock: typeof knownMax === "number" ? knownMax : incoming.maxStock,
          allowPreorder: isPreorder
        }
      ];
    });

    if (timerRef.current) clearTimeout(timerRef.current);
    setDropEvent({
      id: Date.now(),
      imageUrl: incoming.imageUrl || "/seed/brand-logo-card.png",
      title: incoming.title,
      newCount: nextCount
    });
    timerRef.current = setTimeout(() => {
      setDropEvent(null);
    }, 2200);

    return true;
  }

  function updateQty(variantId: string, qty: number) {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.variantId !== variantId));
      return;
    }
    setItems((prev) =>
      prev.map((i) => {
        if (i.variantId !== variantId) return i;
        const knownMax = liveStockMap[variantId] ?? i.maxStock;
        if (!i.allowPreorder && typeof knownMax === "number" && qty > knownMax) {
          showAlert(`Only ${knownMax} unit(s) available for "${i.title} (${i.variantTitle})".`);
          return { ...i, qty: Math.max(1, knownMax), maxStock: knownMax };
        }
        return { ...i, qty };
      })
    );
  }

  function removeItem(variantId: string) {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }

  function clearCart() {
    setItems([]);
  }

  const count = items.reduce((sum, i) => sum + i.qty, 0);
  const subtotalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.qty, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        count,
        subtotalCents,
        liveStockMap,
        stockAlert,
        dismissStockAlert: () => setStockAlert(null)
      }}
    >
      {children}

      {/* Live Stock Alert Toast */}
      <AnimatePresence>
        {stockAlert && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            role="status"
            className="fixed left-1/2 top-20 z-50 flex w-[92vw] max-w-md -translate-x-1/2 items-start gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950 shadow-xl dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span className="flex-1">{stockAlert}</span>
            <button
              type="button"
              onClick={() => setStockAlert(null)}
              aria-label="Dismiss stock alert"
              className="rounded p-0.5 opacity-70 hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Branded Yarnmuse "Drop Into Bag" Overlay Animation */}
      <AnimatePresence>
        {dropEvent && (
          <motion.div
            key={dropEvent.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center pb-10 sm:pb-12 bg-black/25 backdrop-blur-[2px]"
            aria-live="polite"
          >
            <motion.div
              initial={{ y: 240, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 220, opacity: 0 }}
              transition={{ type: "spring", stiffness: 200, damping: 24 }}
              className="relative flex flex-col items-center"
            >
              <motion.img
                src={dropEvent.imageUrl}
                alt={dropEvent.title}
                initial={{ y: -170, scale: 1.15, rotate: -4, opacity: 1 }}
                animate={{ y: 90, scale: 0.45, rotate: 3, opacity: 0 }}
                transition={{ delay: 0.12, duration: 0.72, ease: [0.4, 0, 0.2, 1] }}
                style={{ filter: "drop-shadow(0 20px 24px rgba(0,0,0,0.35))" }}
                className="relative z-10 h-40 w-40 object-contain"
              />

              <motion.div
                animate={{ scaleY: [1, 1, 0.94, 1.02, 1] }}
                transition={{ delay: 0.65, duration: 0.42 }}
                className="relative -mt-12 flex flex-col items-center"
              >
                <svg
                  viewBox="0 0 220 46"
                  className="w-52 -mb-3 drop-shadow-sm relative z-10"
                  aria-hidden="true"
                >
                  <path
                    d="M16 44 L34 10 L54 34 L74 6 L96 34 L114 4 L134 34 L154 8 L174 34 L194 12 L206 44 Z"
                    fill="var(--ym-blush)"
                    stroke="var(--ym-taupe)"
                    strokeOpacity="0.35"
                    strokeWidth="1.5"
                  />
                </svg>

                <svg
                  viewBox="0 0 220 70"
                  className="relative z-30 -mb-11 w-52 pointer-events-none"
                  aria-hidden="true"
                >
                  <path
                    d="M68 54 C68 12, 152 12, 152 54"
                    fill="none"
                    stroke="var(--ym-wash)"
                    strokeWidth="9"
                    strokeLinecap="round"
                  />
                  <path
                    d="M64 58 C64 16, 148 16, 148 58"
                    fill="none"
                    stroke="var(--ym-bg)"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                  <circle cx="64" cy="58" r="7" fill="var(--ym-ink)" stroke="var(--ym-gold)" strokeWidth="3" />
                  <circle cx="148" cy="58" r="7" fill="var(--ym-ink)" stroke="var(--ym-gold)" strokeWidth="3" />
                </svg>

                <div
                  style={{
                    background: "linear-gradient(165deg, var(--ym-cta) 0%, var(--ym-ink) 100%)",
                    color: "var(--ym-blush)",
                    borderColor: "var(--ym-taupe)"
                  }}
                  className="relative z-20 flex h-56 w-56 flex-col items-center justify-center rounded-b-xl rounded-t-sm border px-5 shadow-[0_28px_50px_rgba(0,0,0,0.45)]"
                >
                  <span className="font-heading text-2xl font-bold tracking-[0.22em] text-[var(--ym-bg)]">
                    YARNMUSE
                  </span>
                  <span className="mt-1 text-[10px] font-medium uppercase tracking-[0.28em] text-[var(--ym-blush)]/85">
                    &amp; Crafts
                  </span>

                  <motion.span
                    initial={{ scale: 0.4 }}
                    animate={{ scale: [0.4, 1.28, 1] }}
                    transition={{ delay: 0.68, duration: 0.35 }}
                    style={{
                      backgroundColor: "var(--ym-bg)",
                      color: "var(--ym-ink)"
                    }}
                    className="absolute -right-5 top-4 flex h-12 w-12 items-center justify-center rounded-full text-base font-bold shadow-xl tabular-nums"
                  >
                    {dropEvent.newCount}
                  </motion.span>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
