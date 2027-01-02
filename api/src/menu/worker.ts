import { Worker } from "bullmq";
import * as XLSX from "xlsx";
import { readFile } from "node:fs/promises";
import { connection } from "../queue.js";
import { mapRow, type RawRow, type MappedRow } from "./mapRow.js";
import { prisma } from "../db.js";

type JobData = { filePath: string; companyId: string; outletId: string };

export const menuImportWorker = new Worker<JobData>(
  "menu-import",
  async (job) => {
    const buf = await readFile(job.data.filePath);
    const wb = XLSX.read(buf, { type: "buffer" });
    const sheet = wb.Sheets["MENU"];
    if (!sheet) throw new Error("MENU sheet not found");

    const rows = XLSX.utils.sheet_to_json<RawRow>(sheet, { defval: null });
    const results: MappedRow[] = rows.map((r, i) => mapRow(r, i + 2)); // +2: header row + 1-based

    let loaded = 0;
    const rejected: MappedRow[] = [];
    const seen = new Set<string>();
    const duplicates: { row: number; code: string; reason: string }[] = [];

    for (const r of results) {
      if (!r.ok) {
        rejected.push(r);
        continue;
      }
      if (seen.has(r.code)) {
        duplicates.push({ row: r.row, code: r.code, reason: "duplicate CODE in file, client decision needed" });
        continue;
      }
      seen.add(r.code);

      await prisma.menuItem.upsert({
        where: { outletId_code: { outletId: job.data.outletId, code: r.code } },
        create: {
          companyId: job.data.companyId,
          outletId: job.data.outletId,
          code: r.code,
          station: r.station,
          name: r.name,
          priceRupees: r.priceRupees,
          veg: r.veg,
          slot: r.slot,
          sourceRow: r.row,
        },
        update: {
          station: r.station,
          name: r.name,
          priceRupees: r.priceRupees,
          veg: r.veg,
          slot: r.slot,
          sourceRow: r.row,
        },
      });
      loaded++;
    }

    const report = {
      totalRows: rows.length,
      loaded,
      rejected: rejected.length,
      duplicates: duplicates.length,
      rejectedRows: rejected,
      duplicateRows: duplicates,
    };
    await connection.set(`import:report:${job.id}`, JSON.stringify(report), "EX", 60 * 60 * 24 * 7);
    return report;
  },
  { connection },
);