import { Worker } from "bullmq";
import * as XLSX from "xlsx";
import { readFile } from "node:fs/promises";
import { connection } from "../queue.js";
import { mapRow, type RawRow, type MappedRow } from "./mapRow.js";
import { prisma } from "../db.js";

type JobData = { filePath: string; companyId: string;};

export const menuImportWorker = new Worker<JobData>(
  "menu-import",
  async (job) => {
    const { companyId } = job.data;

    const buf = await readFile(job.data.filePath);
    const wb = XLSX.read(buf, { type: "buffer" });
    const sheet = wb.Sheets["MENU"];
    if (!sheet) throw new Error("MENU sheet not found");

    const outlets = await prisma.outlet.findMany({ where: { companyId } });
    const outletByName = new Map(outlets.map((o) => [o.name, o.id]));

    const rows = XLSX.utils.sheet_to_json<RawRow>(sheet, { defval: null });
    const results: MappedRow[] = rows.map((r, i) => mapRow(r, i + 2)); // +2: header row + 1-based

    let loaded = 0;
    let priceOpen = 0;

    const rejected: MappedRow[] = [];
    const seen = new Set<string>();
    const duplicates: { row: number; code: string; reason: string }[] = [];

    for (const r of results) {
      // 1. Row parse nahi hui
      if (!r.ok) {
        rejected.push(r);
        continue;
      }

      // 2. Site ka outlet database mein nahi mila
      const outletId = outletByName.get(r.siteName);
      if (!outletId) {
        rejected.push({
          ok: false,
          row: r.row,
          code: r.code,
          reason: `outlet not found: ${r.siteName}`,
        });
        continue;
      }

      // 3. Duplicate: CODE per site hai, isliye key site + code      
      const key = `${r.siteName}|${r.code}`;
      if (seen.has(key)) {
        duplicates.push({ row: r.row, code: r.code, reason: "duplicate CODE in file, client decision needed" });
        continue;
      }
      seen.add(key);

       // 4. Upsert: dobara load karne par duplicate nahi banega (BRD R23)
      const data = {
        companyId,
        outletId,
        code: r.code,
        station: r.station,
        name: r.name,
        priceRupees: r.priceRupees, // null ho sakta hai (P343, P370)
        veg: r.veg,
        slot: r.slot,
        isActive: r.isActive,
        sourceRow: r.row,
      };

      await prisma.menuItem.upsert({
        where: { outletId_code: { outletId, code: r.code } },
        create: data,
        update: data,
      });

      loaded++;
      if (r.priceRupees === null) priceOpen++;
    }

    const report = {
      totalRows: results.length,
      loaded,
      priceOpen,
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