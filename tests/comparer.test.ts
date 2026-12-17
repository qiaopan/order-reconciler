import assert from "node:assert/strict";
import { writeFileSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { compare } from "../src/comparer.ts";
import { render } from "../src/htmlReport.ts";
import { loadNew, loadOld } from "../src/loaders.ts";
import type { Entry, IssueKind } from "../src/models.ts";

const NOW = new Date("2026-12-17T06:00:00Z");
const DATA = join(import.meta.dirname, "../data");

const order = (id: string, { status = "paid", amountCents = 13900, minutesAgo = 600 } = {}): Entry => ({
  type: "order", id, status, amountCents, updatedAt: new Date(NOW.getTime() - minutesAgo * 60_000),
});
const run = (olds: Entry[], news: Entry[]) => compare(olds, news, NOW, 15);
const kinds = (olds: Entry[], news: Entry[]) => run(olds, news).issues.map((i) => i.kind);

test("same record on both sides matches", () => {
  assert.equal(run([order("A")], [order("A")]).matched, 1);
});

test("finds missing records on either side", () => {
  assert.deepEqual(kinds([order("A")], [order("B")]), ["MissingInNew", "MissingInOld"]);
});

test("one record can have two problems", () => {
  assert.deepEqual(kinds([order("A", { status: "cancelled" })], [order("A", { amountCents: 14900 })]), ["StatusDiffers", "AmountDiffers"]);
});

test("finds duplicates", () => {
  assert.deepEqual(kinds([order("A")], [order("A"), order("A")]), ["Duplicate"]);
});

test("a recent change is listed as syncing, not as a problem", () => {
  const report = run([order("A", { status: "cancelled", minutesAgo: 4 })], [order("A")]);
  assert.equal(report.issues.length, 0);
  assert.equal(report.stillSyncing.length, 1);
});

test("mock data gives the problems that were planted", () => {
  const report = run(loadOld(join(DATA, "old-platform.csv")), loadNew(join(DATA, "new-platform.json")));
  const count = (kind: IssueKind) => report.issues.filter((i) => i.kind === kind).length;
  assert.deepEqual(
    [count("MissingInNew"), count("MissingInOld"), count("StatusDiffers"), count("AmountDiffers"), count("Duplicate")],
    [4, 2, 5, 4, 2],
  );
  assert.equal(report.stillSyncing.length, 2);
});

test("a bad row stops the run instead of being compared", () => {
  const file = join(mkdtempSync(join(tmpdir(), "reconciler-")), "old.csv");
  writeFileSync(file, "type,id,status,total,updated_at\norder,W1,complete,abc,2026-12-12T17:12:00Z\n");
  assert.throws(() => loadOld(file), /Bad row/);
});

test("data from exports is escaped in the page", () => {
  const html = render(run([order("<script>")], []));
  assert.ok(!html.includes("<script>"));
});
