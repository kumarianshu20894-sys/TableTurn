import { parsePrice, parseVeg, parseSlot, parseActive, parseSite, parseStation } from "./parsers.js";

export type RawRow = {
  CODE?: unknown;
  SITE?: unknown;
  COUNTER?: unknown;
  ITEM?: unknown;
  PRICE?: unknown;
  VEG?: unknown;
  SLOT?: unknown;
  ACTIVE?: unknown;
};

export type MappedRow =
  | { ok: true; row: number; code: string; siteName: string; station: string; name: string; priceRupees: number | null; priceOpen: boolean; veg: boolean; slot: "BREAKFAST" | "LUNCH"| "BREAKFAST_LUNCH" | "ALL_DAY" ; isActive: boolean;}
  | { ok: false; row: number; code: string; reason: string };

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

export function mapRow(raw: RawRow, rowNumber: number): MappedRow {
  const code = str(raw.CODE);
  if (!code) return { ok: false, row: rowNumber, code, reason: "code blank" };

  const name = str(raw.ITEM);
  if (!name) return { ok: false, row: rowNumber, code, reason: "item name blank" };
  
  const site = parseSite(str(raw.SITE));
  if (!site.ok) return { ok: false, row: rowNumber, code, reason: site.reason };
  
  const station = parseStation(str(raw.COUNTER));
  if (!station.ok) return { ok: false, row: rowNumber, code, reason: station.reason };

  const rawPrice = str(raw.PRICE);
  
  let priceRupees: number | null = null;
  let priceOpen = false;
  if (rawPrice === "") {
    priceOpen = true;
  } else {
    const price = parsePrice(rawPrice);
    if (!price.ok) return { ok: false, row: rowNumber, code, reason: price.reason };
    priceRupees = price.value;
  }

  const veg = parseVeg(str(raw.VEG));
  if (!veg.ok) return { ok: false, row: rowNumber, code, reason: veg.reason };

  const slot = parseSlot(str(raw.SLOT));
  if (!slot.ok) return { ok: false, row: rowNumber, code, reason: slot.reason };

  const active = parseActive(str(raw.ACTIVE));
  if (!active.ok) return { ok: false, row: rowNumber, code, reason: active.reason };
  

  return {
    ok: true,
    row: rowNumber,
    code,
    siteName: site.value,
    station: station.value,
    name,
    priceRupees,
    priceOpen,
    veg: veg.value,
    slot: slot.value,
    isActive: active.value,
  };
}

