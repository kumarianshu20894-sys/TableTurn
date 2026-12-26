import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePrice, parseVeg, parseSlot, parseStation } from "../src/menu/parsers.js";

test("parsePrice handles common formats", () => {
  assert.deepEqual(parsePrice("120"), { ok: true, value: 120 });
  assert.deepEqual(parsePrice("120/-"), { ok: true, value: 120 });
  assert.deepEqual(parsePrice("Rs 120"), { ok: true, value: 120 });
  assert.deepEqual(parsePrice("120 incl GST"), { ok: true, value: 120 });
});

test("parsePrice rejects blank", () => {
  assert.equal(parsePrice("").ok, false);
});

test("parseVeg maps all client spellings", () => {
  assert.deepEqual(parseVeg("Veg"), { ok: true, value: true });
  assert.deepEqual(parseVeg("v"), { ok: true, value: true });
  assert.deepEqual(parseVeg("NV"), { ok: true, value: false });
  assert.deepEqual(parseVeg("Non-veg"), { ok: true, value: false });
});

test("parseSlot rejects B/L until client answers", () => {
  assert.equal(parseSlot("B/L").ok, false);
  assert.deepEqual(parseSlot("All day"), { ok: true, value: "ALL_DAY" });
});

test("parseStation normalises counter names and codes", () => {
  assert.deepEqual(parseStation("NI"), { ok: true, value: "North Indian" });
  assert.deepEqual(parseStation("CHINESE"), { ok: true, value: "Chinese" });
});