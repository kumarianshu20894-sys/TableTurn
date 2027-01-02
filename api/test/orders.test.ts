import { test } from "node:test";
import assert from "node:assert/strict";
import { canMove, parseOrder, total } from "../src/orders/rules.js";

const base = { outletId: "o1", items: [{ menuItemId: "m1", quantity: 2 }] };

test("all four sources are accepted and kept", () => {
  for (const source of ["COUNTER", "CAPTAIN", "TABLE_QR", "ORDER_DESK"]) {
    const parsed = parseOrder({ ...base, source, tableNo: "4" });
    assert.equal(typeof parsed === "string" ? parsed : parsed.source, source);
  }
});

test("prices and totals sent by the screen are dropped", () => {
  const parsed = parseOrder({
    ...base,
    source: "COUNTER",
    total: 1,
    items: [{ menuItemId: "m1", quantity: 2, price: 1 }],
  });
  assert.ok(typeof parsed !== "string");
  assert.deepEqual(parsed.items, [{ menuItemId: "m1", quantity: 2 }]);
});

test("bad quantities are refused", () => {
  for (const quantity of [0, -1, 1.5, "2"]) {
    assert.equal(typeof parseOrder({ ...base, source: "COUNTER", items: [{ menuItemId: "m1", quantity }] }), "string");
  }
});

test("total adds decimals exactly", () => {
  assert.equal(total([{ price: 0.1, quantity: 1 }, { price: 0.2, quantity: 1 }]), 0.3);
});

test("only legal status moves are allowed", () => {
  assert.equal(canMove("PLACED", "PREPARING"), true);
  assert.equal(canMove("READY", "PLACED"), false);
  assert.equal(canMove("PLACED", "READY"), false);
  assert.equal(canMove("CANCELLED", "PREPARING"), false);
});
