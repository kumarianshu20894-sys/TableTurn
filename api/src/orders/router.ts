import { Router } from "express";
import type { Request } from "express";
import type { PrismaClient } from "@prisma/client";
import { canMove, parseOrder, total } from "./rules.js";

// TEMPORARY until staff login exists: this header can be faked by any caller.
const companyOf = (req: Request): string => req.header("x-company-id") ?? "";

const withDetails = { lines: true, tickets: { include: { lines: true } } } as const;

export function ordersRouter(db: PrismaClient): Router {
  const router = Router();

  router.post("/", async (req, res) => {
    const order = parseOrder(req.body);
    if (typeof order === "string") return void res.status(400).json({ error: order });

    const companyId = companyOf(req);
    const outlet = await db.outlet.findFirst({ where: { id: order.outletId, companyId } });
    if (!outlet) return void res.status(404).json({ error: "not found" });

    const menu = await db.menuItem.findMany({
      where: {
        companyId,
        outletId: outlet.id,
        isActive: true,
        id: { in: order.items.map((i) => i.menuItemId) },
      },
    });
    const byId = new Map(menu.map((m) => [m.id, m]));

    const lines: { menuItemId: string; quantity: number; name: string; station: string; price: number }[] = [];
    for (const { menuItemId, quantity } of order.items) {
      const item = byId.get(menuItemId);
      if (!item) return void res.status(422).json({ error: `item not on sale: ${menuItemId}` });
      lines.push({ menuItemId, quantity, name: item.name, station: item.station, price: Number(item.priceRupees) });
    }

    // One transaction: the order, one ticket per counter, then the lines on each ticket.
    const saved = await db.$transaction(async (tx) => {
      const { id } = await tx.order.create({
        data: {
          companyId,
          outletId: outlet.id,
          source: order.source,
          tableNo: order.tableNo,
          totalRupees: total(lines),
        },
      });
      for (const station of new Set(lines.map((l) => l.station))) {
        const ticket = await tx.ticket.create({ data: { orderId: id, station } });
        await tx.orderLine.createMany({
          data: lines
            .filter((l) => l.station === station)
            .map((l) => ({
              orderId: id,
              ticketId: ticket.id,
              menuItemId: l.menuItemId,
              name: l.name,
              quantity: l.quantity,
              priceRupees: l.price,
            })),
        });
      }
      return tx.order.findUniqueOrThrow({ where: { id }, include: withDetails });
    });
    res.status(201).json(saved);
  });

  router.get("/:id", async (req, res) => {
    const order = await db.order.findFirst({
      where: { id: req.params.id, companyId: companyOf(req) },
      include: withDetails,
    });
    if (!order) return void res.status(404).json({ error: "not found" });
    res.json(order);
  });

  router.post("/:id/status", async (req, res) => {
    const where = { id: req.params.id, companyId: companyOf(req) };
    const order = await db.order.findFirst({ where });
    if (!order) return void res.status(404).json({ error: "not found" });

    const to = String(req.body?.status ?? "");
    if (!canMove(order.status, to)) {
      return void res.status(409).json({ error: `cannot move from ${order.status} to ${to}` });
    }
    // Match the old status too, so two requests at once cannot both succeed.
    const { count } = await db.order.updateMany({
      where: { ...where, status: order.status },
      data: { status: to },
    });
    if (count === 0) return void res.status(409).json({ error: "order status already changed" });
    res.json({ id: order.id, status: to });
  });

  return router;
}
