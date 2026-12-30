import { subscribeAdminEvents } from "@/lib/realtime";

export const dynamic = "force-dynamic";

export async function GET() {
  const encoder = new TextEncoder();
  let unsubscribe: (() => void) | null = null;
  let keepAlive: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode(`event: ping\ndata: {"ok":true}\n\n`));
      unsubscribe = subscribeAdminEvents((ev) => {
        if (ev.type !== "STOCK_UPDATED" || !ev.variantId) return;
        try {
          const safePayload = {
            type: "STOCK_UPDATED",
            variantId: ev.variantId,
            productId: ev.productId,
            newOnHandQty: ev.newOnHandQty ?? 0,
            createdAt: ev.createdAt
          };
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(safePayload)}\n\n`));
        } catch {
          // stream closed
        }
      });
      keepAlive = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: keepalive\n\n`));
        } catch {
          // closed
        }
      }, 25000);
    },
    cancel() {
      if (unsubscribe) unsubscribe();
      if (keepAlive) clearInterval(keepAlive);
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    }
  });
}
