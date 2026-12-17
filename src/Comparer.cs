namespace OrderReconciler;

/// <summary>Compares the two platforms record by record.</summary>
public static class Comparer
{
    /// <param name="grace">Changes newer than this may still be syncing, so they are listed separately.</param>
    public static Report Compare(List<Entry> oldEntries, List<Entry> newEntries, DateTime snapshotAt, TimeSpan grace)
    {
        // Group by type and ID. A group with more than one record is a duplicate.
        var oldById = oldEntries.GroupBy(e => (e.Type, e.Id)).ToDictionary(g => g.Key, g => g.ToList());
        var newById = newEntries.GroupBy(e => (e.Type, e.Id)).ToDictionary(g => g.Key, g => g.ToList());

        var issues = new List<Issue>();
        var syncing = new List<Issue>();
        var matched = 0;

        foreach (var key in oldById.Keys.Union(newById.Keys).OrderBy(k => k))
        {
            var olds = oldById.GetValueOrDefault(key, []);
            var news = newById.GetValueOrDefault(key, []);
            var found = CheckOne(key.Type, key.Id, olds, news);

            if (found.Count == 0) { matched++; continue; }

            var lastChange = olds.Concat(news).Max(e => e.UpdatedAt);
            (snapshotAt - lastChange < grace ? syncing : issues).AddRange(found);
        }

        return new Report(snapshotAt, oldEntries.Count, newEntries.Count, matched, issues, syncing);
    }

    static List<Issue> CheckOne(string type, string id, List<Entry> olds, List<Entry> news)
    {
        var found = new List<Issue>();

        if (olds.Count > 1 || news.Count > 1)
            found.Add(new(IssueKind.Duplicate, type, id, $"{olds.Count} found", $"{news.Count} found"));

        if (news.Count == 0)
            found.Add(new(IssueKind.MissingInNew, type, id, Describe(olds[0]), "not found"));
        else if (olds.Count == 0)
            found.Add(new(IssueKind.MissingInOld, type, id, "not found", Describe(news[0])));
        else
        {
            // One record can have both problems, so check each field separately.
            if (olds[0].Status != news[0].Status)
                found.Add(new(IssueKind.StatusDiffers, type, id, olds[0].Status, news[0].Status));
            if (olds[0].Amount != news[0].Amount)
                found.Add(new(IssueKind.AmountDiffers, type, id, $"${olds[0].Amount:F2}", $"${news[0].Amount:F2}"));
        }
        return found;
    }

    static string Describe(Entry e) => $"{e.Status}, ${e.Amount:F2}";
}
