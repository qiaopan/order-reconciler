/** Reads each platform's export and converts it to the shared Entry format. */
import { readFileSync } from "node:fs";
import type { Entry } from "./models.ts";

// The two platforms use different words for the same state.
// An unknown status is kept as it is, so it shows up in the report instead of being hidden.
const OLD_STATUS = new Map([
  ["processing", "paid"],
  ["complete", "delivered"],
  ["canceled", "cancelled"],
  ["holded", "paused"],
]);

/** Old platform: CSV, amounts in dollars, for example "139.00". */
export function loadOld(path: string): Entry[] {
  const lines = readFileSync(path, "utf8").split(/\r?\n/).slice(1).filter((line) => line !== "");
  return lines.map((line) => {
    const [type = "", id = "", status = "", total = "", updatedAt = ""] = line.split(",");
    return entry(type, id, OLD_STATUS.get(status) ?? status, Math.round(parseFloat(total) * 100), updatedAt);
  });
}

type NewRow = { kind: string; legacyId: string; state: string; amountCents: number; updatedAt: string };

/** New platform: JSON, amounts already in cents, for example 13900. */
export function loadNew(path: string): Entry[] {
  const rows: NewRow[] = JSON.parse(readFileSync(path, "utf8"));
  return rows.map((r) => entry(r.kind, r.legacyId, r.state, r.amountCents, r.updatedAt));
}

/** TypeScript types are not checked while the program runs, so stop on a bad row instead of reporting wrong results. */
function entry(type: string, id: string, status: string, amountCents: number, updatedAt: string): Entry {
  const date = new Date(updatedAt);
  if (!type || !id || !status || !Number.isInteger(amountCents) || isNaN(date.getTime())) {
    throw new Error(`Bad row in export: type "${type}", id "${id}"`);
  }
  return { type, id, status, amountCents, updatedAt: date };
}
