/** Builds today's report, saves it as a file and shows it on a small web page. */
import { mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { compare } from "./comparer.ts";
import { render, SECTIONS } from "./htmlReport.ts";
import { loadNew, loadOld } from "./loaders.ts";

const root = join(import.meta.dirname, "..");
// The mock exports were taken at this time. A real job would use the time of the export.
const snapshotAt = new Date("2026-12-17T06:00:00Z");
const graceMinutes = 15;

const buildReport = () =>
  compare(loadOld(join(root, "data/old-platform.csv")), loadNew(join(root, "data/new-platform.json")), snapshotAt, graceMinutes);

// Save today's report as a file and print a short summary.
const report = buildReport();
const file = `reports/${snapshotAt.toISOString().slice(0, 10)}.html`;
mkdirSync(join(root, "reports"), { recursive: true });
writeFileSync(join(root, file), render(report));

console.log(`Matched ${report.matched}, problems ${report.issues.length}, may still be syncing ${report.stillSyncing.length}`);
for (const { kind } of SECTIONS) {
  console.log(`  ${kind.padEnd(14)} ${report.issues.filter((i) => i.kind === kind).length}`);
}
console.log(`Saved ${file}`);

// For a nightly job, --once writes the report and stops here.
if (!process.argv.includes("--once")) {
  const server = createServer((req, res) => {
    const send = (code: number, type: string, body: string) => res.writeHead(code, { "Content-Type": type }).end(body);
    const json = (data: unknown) => send(200, "application/json", JSON.stringify(data));
    const path = (req.url ?? "/").split("?")[0]!;
    try {
      if (req.method !== "GET" && req.method !== "HEAD") return send(405, "text/plain", "Method not allowed");
      if (path === "/") return send(200, "text/html; charset=utf-8", render(buildReport()));
      if (path === "/api/report") return json(buildReport());
      const section = SECTIONS.find((s) => path === `/api/issues/${s.kind}`);
      if (section) return json(buildReport().issues.filter((i) => i.kind === section.kind));
      return send(404, "text/plain", "Not found");
    } catch (error) {
      console.error(error);
      return send(500, "text/plain", "Could not build the report");
    }
  });
  // A cloud host sets PORT and needs the app to listen on all addresses. Locally it stays on this machine only.
  const port = Number(process.env.PORT ?? 5080);
  const host = process.env.PORT ? "0.0.0.0" : "localhost";
  server.listen(port, host, () => console.log(`Open http://localhost:${port}`));
}
