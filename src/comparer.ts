/** Compares the two platforms record by record. */
import type { Entry, Issue, Report } from "./models.ts";

/** Changes newer than graceMinutes may still be syncing, so they are listed separately. */
export function compare(oldEntries: Entry[], newEntries: Entry[], snapshotAt: Date, graceMinutes: number): Report {
  // Group by type and ID. A group with more than one record is a duplicate.
  const oldByKey = Map.groupBy(oldEntries, keyOf);
  const newByKey = Map.groupBy(newEntries, keyOf);

  const issues: Issue[] = [];
  const stillSyncing: Issue[] = [];
  let matched = 0;

  const allKeys = new Set([...oldByKey.keys(), ...newByKey.keys()]);
  for (const key of [...allKeys].sort()) {
    const olds = oldByKey.get(key) ?? [];
    const news = newByKey.get(key) ?? [];
    const found = checkOne(olds, news);

    if (found.length === 0) {
      matched++;
      continue;
    }

    const lastChange = Math.max(...[...olds, ...news].map((e) => e.updatedAt.getTime()));
    const isRecent = snapshotAt.getTime() - lastChange < graceMinutes * 60_000;
    (isRecent ? stillSyncing : issues).push(...found);
  }

  return { snapshotAt, oldCount: oldEntries.length, newCount: newEntries.length, matched, issues, stillSyncing };
}

function checkOne(olds: Entry[], news: Entry[]): Issue[] {
  const [oldEntry] = olds;
  const [newEntry] = news;
  const { type, id } = (oldEntry ?? newEntry)!; // every key comes from at least one side
  const found: Issue[] = [];

  if (olds.length > 1 || news.length > 1) {
    found.push({ kind: "Duplicate", type, id, oldValue: `${olds.length} found`, newValue: `${news.length} found` });
  }

  if (oldEntry && !newEntry) {
    found.push({ kind: "MissingInNew", type, id, oldValue: describe(oldEntry), newValue: "not found" });
  } else if (newEntry && !oldEntry) {
    found.push({ kind: "MissingInOld", type, id, oldValue: "not found", newValue: describe(newEntry) });
  } else if (oldEntry && newEntry) {
    // One record can have both problems, so check each field separately.
    if (oldEntry.status !== newEntry.status) {
      found.push({ kind: "StatusDiffers", type, id, oldValue: oldEntry.status, newValue: newEntry.status });
    }
    if (oldEntry.amountCents !== newEntry.amountCents) {
      found.push({ kind: "AmountDiffers", type, id, oldValue: dollars(oldEntry), newValue: dollars(newEntry) });
    }
  }
  return found;
}

const keyOf = (e: Entry) => `${e.type}/${e.id}`;
const dollars = (e: Entry) => `$${(e.amountCents / 100).toFixed(2)}`;
const describe = (e: Entry) => `${e.status}, ${dollars(e)}`;
