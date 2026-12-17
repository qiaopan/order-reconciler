/** One order or subscription in a shared format, whichever platform it came from. */
export type Entry = {
  type: string;
  id: string;
  status: string;
  amountCents: number; // whole cents, because decimals like 0.1 + 0.2 are not exact in JavaScript
  updatedAt: Date;
};

export type IssueKind = "MissingInNew" | "MissingInOld" | "StatusDiffers" | "AmountDiffers" | "Duplicate";

export type Issue = { kind: IssueKind; type: string; id: string; oldValue: string; newValue: string };

export type Report = {
  snapshotAt: Date;
  oldCount: number;
  newCount: number;
  matched: number;
  issues: Issue[];
  stillSyncing: Issue[];
};
