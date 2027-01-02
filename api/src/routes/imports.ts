import { Router } from "express";
import multer from "multer";
import { menuImportQueue, connection } from "../queue.js";

const upload = multer({ dest: "uploads-tmp/" });
export const importsRouter = Router();

// POST /api/v1/imports/menu
// form-data: file (xlsx), companyId, outletId
// TODO: auth and tenant check (StaffUser) add karna hai, BRD A.2 ke "not found" rule ke liye
importsRouter.post("/menu", upload.single("file"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "file required" });

  const { companyId, outletId } = req.body as { companyId?: string; outletId?: string };
  if (!companyId || !outletId) {
    return res.status(400).json({ error: "companyId and outletId required" });
  }

  const job = await menuImportQueue.add("load", {
    filePath: req.file.path,
    companyId,
    outletId,
  });
  res.status(202).json({ jobId: job.id });
});

// GET /api/v1/imports/:jobId
importsRouter.get("/:jobId", async (req, res) => {
  const job = await menuImportQueue.getJob(req.params.jobId);
  if (!job) return res.status(404).json({ error: "not found" });

  const state = await job.getState();
  const report = await connection.get(`import:report:${job.id}`);
  res.json({ state, report: report ? JSON.parse(report) : null });
});