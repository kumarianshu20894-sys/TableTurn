export const SOURCES = ["COUNTER", "CAPTAIN", "TABLE_QR", "ORDER_DESK"] as const;
export type Source = (typeof SOURCES)[number];

export type Status = "PLACED" | "PREPARING" | "READY" | "COLLECTED" | "CANCELLED";

// Proposed flow, to be confirmed by the client.
const NEXT: Record<Status, readonly Status[]> = {
  PLACED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY"],
  READY: ["COLLECTED"],
  COLLECTED: [],
  CANCELLED: [],
};

export function canMove(from: Status, to: string): to is Status {
  return (NEXT[from] as readonly string[]).includes(to);
}

export type OrderRequest = {
  outletId: string;
  source: Source;
  tableNo: string | null;
  items: { menuItemId: string; quantity: number }[];
};

// Only the fields read here are used. A price or total sent by the screen is ignored.
export function parseOrder(body: unknown): OrderRequest | string {
  const b = (body ?? {}) as Record<string, unknown>;
  if (typeof b.outletId !== "string" || !b.outletId) return "outletId is required";
  const source = SOURCES.find((s) => s === b.source);
  if (!source) return `source must be one of ${SOURCES.join(", ")}`;

  const tableNo = typeof b.tableNo === "string" && b.tableNo.trim() ? b.tableNo.trim() : null;
  if ((source === "CAPTAIN" || source === "TABLE_QR") && !tableNo) return "tableNo is required";

  if (!Array.isArray(b.items) || b.items.length === 0) return "items are required";
  const quantities = new Map<string, number>();
  for (const raw of b.items) {
    const { menuItemId, quantity } = (raw ?? {}) as Record<string, unknown>;
    if (typeof menuItemId !== "string" || !menuItemId) return "menuItemId is required";
    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
      return "quantity must be a whole number from 1 to 50";
    }
    quantities.set(menuItemId, (quantities.get(menuItemId) ?? 0) + quantity);
  }
  const items = [...quantities].map(([menuItemId, quantity]) => ({ menuItemId, quantity }));
  return { outletId: b.outletId, source, tableNo, items };
}

// Add in paise so that decimals do not drift.
export function total(lines: { price: number; quantity: number }[]): number {
  return lines.reduce((sum, l) => sum + Math.round(l.price * 100) * l.quantity, 0) / 100;
}
