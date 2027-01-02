import "dotenv/config";
import express from "express";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { ordersRouter } from "./orders/router.js";

const app = express();
app.use(express.json());

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});

const db = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
app.use("/api/v1/orders", ordersRouter(db));

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`API running on ${port}`);
});
