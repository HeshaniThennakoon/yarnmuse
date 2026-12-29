import { EventEmitter } from "node:events";

export type AdminRealtimeEvent = {
  type: "NEW_ORDER" | "BANK_SLIP_UPLOADED" | "LOW_STOCK" | "OUT_OF_STOCK" | "STOCK_UPDATED" | "GIVEAWAY_ENTRY";
  title: string;
  message: string;
  orderId?: string;
  productId?: string;
  variantId?: string;
  newOnHandQty?: number;
  linkHref?: string;
  createdAt: string;
};

const globalForRealtime = globalThis as unknown as {
  yarnmuseEmitter?: EventEmitter;
};

const emitter = globalForRealtime.yarnmuseEmitter ?? new EventEmitter();
emitter.setMaxListeners(100);
if (process.env.NODE_ENV !== "production") {
  globalForRealtime.yarnmuseEmitter = emitter;
}

export function emitAdminEvent(event: AdminRealtimeEvent) {
  emitter.emit("admin-event", event);
}

export function subscribeAdminEvents(listener: (event: AdminRealtimeEvent) => void): () => void {
  emitter.on("admin-event", listener);
  return () => {
    emitter.off("admin-event", listener);
  };
}
