import { parsePrice, parseVeg, parseSlot, parseStation } from "./parsers.js";

export type RawRow = {
  CODE?: unknown;
  COUNTER?: unknown;
  ITEM?: unknown;
  PRICE?: unknown;
  VEG?: unknown;
  SLOT?: unknown;
};

export type MappedRow =
  | { ok: true; row: number; code: string; station: string; name: string; priceRupees: number; veg: boolean; slot: "BREAKFAST" | "LUNCH" | "ALL_DAY" }
  | { ok: false; row: number; code: string; reason: string };

const str = (v: unknown) => (v === null || v === undefined ? "" : String(v).trim());

export function mapRow(raw: RawRow, rowNumber: number): MappedRow {
  const code = str(raw.CODE);
  if (!code) return { ok: false, row: rowNumber, code, reason: "code blank" };

  const name = str(raw.ITEM);
  if (!name) return { ok: false, row: rowNumber, code, reason: "item name blank" };

  const station = parseStation(str(raw.COUNTER));
  if (!station.ok) return { ok: false, row: rowNumber, code, reason: station.reason };

  const price = parsePrice(str(raw.PRICE));
  if (!price.ok) return { ok: false, row: rowNumber, code, reason: price.reason };

  const veg = parseVeg(str(raw.VEG));
  if (!veg.ok) return { ok: false, row: rowNumber, code, reason: veg.reason };

  const slot = parseSlot(str(raw.SLOT));
  if (!slot.ok) return { ok: false, row: rowNumber, code, reason: slot.reason };

  return {
    ok: true,
    row: rowNumber,
    code,
    station: station.value,
    name,
    priceRupees: price.value,
    veg: veg.value,
    slot: slot.value,
  };
}