export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK" | "PREORDER";

export function deriveStockStatus(
  onHandQty: number,
  reservedQty: number,
  lowStockThreshold: number,
  allowPreorder: boolean
): { status: StockStatus; availableQty: number; label: string } {
  const availableQty = Math.max(0, onHandQty - reservedQty);
  if (availableQty <= 0) {
    if (allowPreorder) {
      return { status: "PREORDER", availableQty: 0, label: "Pre-Order" };
    }
    return { status: "OUT_OF_STOCK", availableQty: 0, label: "Out of Stock" };
  }
  if (availableQty <= lowStockThreshold) {
    return { status: "LOW_STOCK", availableQty, label: `Only ${availableQty} Left` };
  }
  return { status: "IN_STOCK", availableQty, label: "In Stock" };
}
