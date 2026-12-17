using System.Net;
using System.Text;

namespace OrderReconciler;

/// <summary>Turns a Report into one self-contained HTML page.</summary>
public static class HtmlReport
{
    static readonly (IssueKind Kind, string Title, string Meaning)[] Sections =
    [
        (IssueKind.MissingInNew, "Missing in new platform", "The customer may not get a box or be billed."),
        (IssueKind.MissingInOld, "Missing in old platform", "Created only on the new side. Check that the old side doesn't need it."),
        (IssueKind.StatusDiffers, "Status differs", "For example, cancelled on one side but still active on the other."),
        (IssueKind.AmountDiffers, "Amount differs", "The customer could be charged the wrong price."),
        (IssueKind.Duplicate, "Duplicate", "The same record appears more than once. Risk of charging or sending twice."),
    ];

    public static string Render(Report r)
    {
        var html = new StringBuilder();
        html.Append($$"""
            <!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
            <title>Daily reconciliation report</title><style>
            body{font:15px/1.5 system-ui,sans-serif;color:#1d2a33;background:#f5f7f8;margin:0;padding:28px 20px}
            main{max-width:920px;margin:auto}h1{font-size:24px;margin:0}h2{font-size:17px;margin:28px 0 2px}p{margin:4px 0;color:#586772}
            .cards{display:flex;flex-wrap:wrap;gap:10px;margin:20px 0}.card{flex:1 1 130px;background:#fff;border:1px solid #dbe2e6;border-radius:8px;padding:12px 14px;color:inherit;text-decoration:none}
            .card b{display:block;font-size:26px;line-height:1.2}.card.bad b{color:#b3361e}.card.ok b{color:#1f7a4d}.card.wait b{color:#8a5a00}
            table{width:100%;table-layout:fixed;border-collapse:collapse;background:#fff;border:1px solid #dbe2e6;margin-top:8px}th,td{text-align:left;padding:7px 12px;border-top:1px solid #e6ebee}th{font-size:13px;color:#586772}
            </style></head><body><main><h1>Daily reconciliation report</h1>
            <p>Snapshot {{r.SnapshotAt:d MMMM yyyy, HH:mm}} UTC. Old platform: {{r.OldCount}} records. New platform: {{r.NewCount}} records. Mock data.</p>
            <div class="cards"><div class="card ok"><b>{{r.Matched}}</b>Matched</div>
            """);
        foreach (var s in Sections)
            html.Append($"<a class=\"card bad\" href=\"#{s.Kind}\"><b>{r.Issues.Count(i => i.Kind == s.Kind)}</b>{s.Title}</a>");
        html.Append($"<a class=\"card wait\" href=\"#syncing\"><b>{r.StillSyncing.Count}</b>May still be syncing</a></div>");

        foreach (var s in Sections)
            AppendTable(html, s.Kind.ToString(), s.Title, s.Meaning, r.Issues.Where(i => i.Kind == s.Kind).ToList());
        AppendTable(html, "syncing", "May still be syncing", "Changed just before the snapshot. Not counted as a problem unless it is still here in the next report.", r.StillSyncing);

        return html.Append("</main></body></html>").ToString();
    }

    static void AppendTable(StringBuilder html, string id, string title, string meaning, List<Issue> issues)
    {
        if (issues.Count == 0) return;
        html.Append($"<h2 id=\"{id}\">{title} ({issues.Count})</h2><p>{meaning}</p><table><tr><th>Type</th><th>ID</th><th>Old platform</th><th>New platform</th></tr>");
        foreach (var i in issues)
            html.Append($"<tr><td>{Safe(i.Type)}</td><td>{Safe(i.Id)}</td><td>{Safe(i.OldValue)}</td><td>{Safe(i.NewValue)}</td></tr>");
        html.Append("</table>");
    }

    static string Safe(string text) => WebUtility.HtmlEncode(text);  // data from exports is never trusted as HTML
}
