# Order Reconciler

A small TypeScript tool that compares orders and subscriptions on two platforms while both are running, and writes a daily report of what doesn't match.

**This is a demo with mock data.** It is not connected to any real system.

## Run it

You need Node.js 24 or later. Node runs the TypeScript files directly, so there is no build step and nothing to install.

```bash
./run.sh
```

This writes `reports/2026-12-17.html` and shows the same report at http://localhost:5080. For a nightly job, `./run.sh --once` writes the file and stops.

To run it in a container, run `docker build -t order-reconciler .`. It listens on port 8080.

Run the tests and the type check:

```bash
npm test
npm install && npm run check
```

## How it works

```
old-platform.csv  (dollars, "canceled")  -> loadOld -> \
                                                        shared Entry format -> compare -> Report -> HTML / JSON
new-platform.json (cents, "cancelled")   -> loadNew -> /
```

| File | Purpose |
|---|---|
| `src/models.ts` | The shared record format and the five kinds of problem |
| `src/loaders.ts` | Read each export and convert status names and amounts |
| `src/comparer.ts` | The comparison rules |
| `src/htmlReport.ts` | The report page |
| `src/main.ts` | Web endpoints and the command line summary |

Endpoints: `/`, `/api/report` and `/api/issues/{kind}`, for example `/api/issues/AmountDiffers`.

## Rules

Records are matched by type and ID.

| Problem | Rule |
|---|---|
| Missing in new / missing in old | The ID exists on one side only |
| Status differs | The status is different after converting both sides to the same names |
| Amount differs | The amount is different, to the cent. Amounts are whole cents, because decimals are not exact in JavaScript |
| Duplicate | The same ID appears more than once on one side |
| May still be syncing | Any problem on a record changed in the last 15 minutes. Listed separately |

A record can have more than one problem, so the problem count can be higher than the number of records affected. A status name the tool doesn't know is kept as it is, so it appears in the report instead of being hidden. A row with a missing field, a bad amount or a bad date stops the run.

## Moving to real data

- Replace the two loaders with database or API reads. The comparison doesn't change.
- Take both exports at the same moment, or the report fills up with timing differences.
- Compare in batches by date or ID range. This version loads everything into memory.
- Use a proper CSV library such as csv-parse. This version splits on commas.
- Agree which platform is the source of truth for each field. The tool reports differences and deliberately doesn't fix them.
- Compare more fields: address, delivery date, menu, discount and next billing date.
- Keep each day's result, so the team can see whether the number of problems is falling before the final switch.
