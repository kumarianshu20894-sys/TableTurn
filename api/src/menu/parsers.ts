export type ParseResult<T> = { ok: true; value: T } | { ok: false; reason: string };

export type Slot = "BREAKFAST" | "LUNCH" | "BREAKFAST_LUNCH" | "ALL_DAY";

const ok = <T>(value: T): ParseResult<T> => ({ ok: true, value });
const fail = <T>(reason: string): ParseResult<T> => ({ ok: false, reason });

export function parsePrice(raw: string | null | undefined): ParseResult<number> {
  const s = (raw ?? "").trim();
  if (!s) return fail("price blank");

  const cleaned = s
    .replace(/incl\.?\s*gst/i, "")
    .replace(/\/-/g, "")
    .replace(/^rs\.?/i, "")
    .replace(/,/g, "")
    .trim();

  const n = Number(cleaned);
  if (!Number.isFinite(n) || n <= 0) return fail(`price not a number: "${raw}"`);
  return ok(n);
}

export function parseVeg(raw: string | null | undefined): ParseResult<boolean> {
  const s = (raw ?? "").trim().toLowerCase();
  if (s === "veg" || s === "v") return ok(true);
  if (s === "non-veg" || s === "non veg" || s === "nonveg" || s === "nv") return ok(false);
  return fail(`veg mark unknown: "${raw ?? ""}"`);
}

export function parseSlot(raw: string | null | undefined): ParseResult<Slot> {
  const s = (raw ?? "").trim().toLowerCase();
  if (!s) return fail("slot blank");
  if (s === "lunch") return ok("LUNCH");
  if (s === "all day") return ok("ALL_DAY");
  if (s === "breakfast") return ok("BREAKFAST");
  if (s === "b/l") return ok("BREAKFAST_LUNCH");
  return fail(`slot unknown: "${raw}"`);
}

const STATION_ALIASES: Record<string, string> = {
  "north indian": "North Indian",
  ni: "North Indian",
  "south indian": "South Indian",
  si: "South Indian",
  chinese: "Chinese",
  biryani: "Biryani",
  br: "Biryani",
  "healthy bowls": "Healthy Bowls",
  juice: "Juice",
  chaat: "Chaat",
  coffee: "Coffee",
  hb: "Healthy Bowls",
  ju: "Juice",
  cf: "Coffee",
};

export function parseStation(raw: string | null | undefined): ParseResult<string> {
  const s = (raw ?? "").trim().toLowerCase();
  const found = STATION_ALIASES[s];
  if (!found) return fail(`counter unknown: "${raw ?? ""}"`);
  return ok(found);
}

export function parseActive(raw: string | null | undefined): ParseResult<boolean> {
  const s = (raw ?? "").trim().toLowerCase();
  if (s === "y" || s === "yes") return ok(true);
  if (s === "n" || s === "no") return ok(false);
  return fail(`active flag unknown: "${raw ?? ""}"`);
}

const SITE_TO_OUTLET: Record<string, string> = {
  gachi: "Gachibowli",
  nanak: "Nanakramguda",
  cyb: "Cyber Towers",
};

export function parseSite(raw: string | null | undefined): ParseResult<string> {
  const found = SITE_TO_OUTLET[(raw ?? "").trim().toLowerCase()];
  if (!found) return fail(`site unknown: "${raw ?? ""}"`);
  return ok(found);
}