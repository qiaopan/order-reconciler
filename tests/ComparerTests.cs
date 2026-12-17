using OrderReconciler;
using Xunit;

public class ComparerTests
{
    static readonly DateTime Now = new(2026, 12, 17, 6, 0, 0, DateTimeKind.Utc);

    static Entry Order(string id, string status = "paid", decimal amount = 139m, int minutesAgo = 600) =>
        new("order", id, status, amount, Now.AddMinutes(-minutesAgo));

    static Report Compare(Entry[] olds, Entry[] news) => Comparer.Compare([.. olds], [.. news], Now, TimeSpan.FromMinutes(15));

    [Fact]
    public void Same_record_on_both_sides_matches() =>
        Assert.Equal(1, Compare([Order("A")], [Order("A")]).Matched);

    [Fact]
    public void Finds_missing_records_on_either_side()
    {
        var report = Compare([Order("A")], [Order("B")]);
        Assert.Equal([IssueKind.MissingInNew, IssueKind.MissingInOld], report.Issues.Select(i => i.Kind));
    }

    [Fact]
    public void One_record_can_have_two_problems()
    {
        var report = Compare([Order("A", "cancelled", 139m)], [Order("A", "paid", 149m)]);
        Assert.Equal([IssueKind.StatusDiffers, IssueKind.AmountDiffers], report.Issues.Select(i => i.Kind));
    }

    [Fact]
    public void Finds_duplicates() =>
        Assert.Equal(IssueKind.Duplicate, Compare([Order("A")], [Order("A"), Order("A")]).Issues.Single().Kind);

    [Fact]
    public void Recent_change_is_listed_as_syncing_not_as_a_problem()
    {
        var report = Compare([Order("A", "cancelled", minutesAgo: 4)], [Order("A", "paid")]);
        Assert.Empty(report.Issues);
        Assert.Single(report.StillSyncing);
    }

    [Fact]
    public void Mock_data_gives_the_problems_that_were_planted()
    {
        var report = Comparer.Compare(Loaders.LoadOld("data/old-platform.csv"), Loaders.LoadNew("data/new-platform.json"),
            Now, TimeSpan.FromMinutes(15));
        int Count(IssueKind kind) => report.Issues.Count(i => i.Kind == kind);

        Assert.Equal(4, Count(IssueKind.MissingInNew));
        Assert.Equal(2, Count(IssueKind.MissingInOld));
        Assert.Equal(5, Count(IssueKind.StatusDiffers));
        Assert.Equal(4, Count(IssueKind.AmountDiffers));
        Assert.Equal(2, Count(IssueKind.Duplicate));
        Assert.Equal(2, report.StillSyncing.Count);
    }
}
