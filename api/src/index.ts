import "dotenv/config";
import express from "express";
import { importsRouter } from "./routes/imports.js";
import { ordersRouter } from "./orders/router.js";
import { prisma } from "./db.js";


const app = express();
app.use(express.json());

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});


app.use("/api/v1/imports", importsRouter);
app.use("/api/v1/orders", ordersRouter(prisma));


const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`API running on ${port}`);
});
