/** Turns a Report into one self-contained HTML page. */
import type { Issue, IssueKind, Report } from "./models.ts";

export const SECTIONS: { kind: IssueKind; title: string; meaning: string }[] = [
  { kind: "MissingInNew", title: "Missing in new platform", meaning: "The customer may not get a box or be billed." },
  { kind: "MissingInOld", title: "Missing in old platform", meaning: "Created only on the new side. Check that the old side doesn't need it." },
  { kind: "StatusDiffers", title: "Status differs", meaning: "For example, cancelled on one side but still active on the other." },
  { kind: "AmountDiffers", title: "Amount differs", meaning: "The customer could be charged the wrong price." },
  { kind: "Duplicate", title: "Duplicate", meaning: "The same record appears more than once. Risk of charging or sending twice." },
];

const STYLE = `
body{font:15px/1.5 system-ui,sans-serif;color:#1d2a33;background:#f5f7f8;margin:0;padding:28px 20px}
main{max-width:920px;margin:auto}h1{font-size:24px;margin:0}h2{font-size:17px;margin:28px 0 2px}p{margin:4px 0;color:#586772}
.cards{display:flex;flex-wrap:wrap;gap:10px;margin:20px 0}.card{flex:1 1 130px;background:#fff;border:1px solid #dbe2e6;border-radius:8px;padding:12px 14px;color:inherit;text-decoration:none}
.card b{display:block;font-size:26px;line-height:1.2}.card.bad b{color:#b3361e}.card.ok b{color:#1f7a4d}.card.wait b{color:#8a5a00}
table{width:100%;table-layout:fixed;border-collapse:collapse;background:#fff;border:1px solid #dbe2e6;margin-top:8px}th,td{text-align:left;padding:7px 12px;border-top:1px solid #e6ebee}th{font-size:13px;color:#586772}
`;

export function render(r: Report): string {
  const ofKind = (kind: IssueKind) => r.issues.filter((i) => i.kind === kind);
  const cards = SECTIONS.map((s) => `<a class="card bad" href="#${s.kind}"><b>${ofKind(s.kind).length}</b>${s.title}</a>`);
  const tables = SECTIONS.map((s) => table(s.kind, s.title, s.meaning, ofKind(s.kind)));

  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Daily reconciliation report</title><style>${STYLE}</style></head><body><main><h1>Daily reconciliation report</h1>
<p>Snapshot ${formatDate(r.snapshotAt)} UTC. Old platform: ${r.oldCount} records. New platform: ${r.newCount} records. Mock data.</p>
<div class="cards"><div class="card ok"><b>${r.matched}</b>Matched</div>${cards.join("")}<a class="card wait" href="#syncing"><b>${r.stillSyncing.length}</b>May still be syncing</a></div>
${tables.join("")}${table("syncing", "May still be syncing", "Changed just before the snapshot. Not counted as a problem unless it is still here in the next report.", r.stillSyncing)}</main></body></html>`;
}

function table(id: string, title: string, meaning: string, issues: Issue[]): string {
  if (issues.length === 0) return "";
  const rows = issues.map((i) => `<tr>${[i.type, i.id, i.oldValue, i.newValue].map((v) => `<td>${safe(v)}</td>`).join("")}</tr>`);
  return `<h2 id="${id}">${title} (${issues.length})</h2><p>${meaning}</p><table><tr><th>Type</th><th>ID</th><th>Old platform</th><th>New platform</th></tr>${rows.join("")}</table>`;
}

function formatDate(date: Date): string {
  const day = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return `${day}, ${date.toISOString().slice(11, 16)}`;
}

/** Data from exports is never trusted as HTML. */
function safe(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}
