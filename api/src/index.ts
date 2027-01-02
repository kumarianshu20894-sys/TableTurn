import express from "express";
import { importsRouter } from "./routes/imports.js";

const app = express();
app.use(express.json());

app.get("/api/v1/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/v1/imports", importsRouter);

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`API running on ${port}`);
});