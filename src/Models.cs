namespace OrderReconciler;

/// <summary>One order or subscription in a shared format, whichever platform it came from.</summary>
public record Entry(string Type, string Id, string Status, decimal Amount, DateTime UpdatedAt);

public enum IssueKind { MissingInNew, MissingInOld, StatusDiffers, AmountDiffers, Duplicate }

public record Issue(IssueKind Kind, string Type, string Id, string OldValue, string NewValue);

public record Report(
    DateTime SnapshotAt, int OldCount, int NewCount, int Matched,
    List<Issue> Issues, List<Issue> StillSyncing);
