using System.Globalization;
using System.Text.Json.Serialization;
using OrderReconciler;

CultureInfo.DefaultThreadCurrentCulture = CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;  // same report on every machine

var builder = WebApplication.CreateBuilder(args);
builder.Logging.SetMinimumLevel(LogLevel.Warning);
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));
var app = builder.Build();

var root = app.Configuration["root"] ?? ".";   // folder that holds data/ and reports/
var data = Path.Combine(root, "data");
// The mock exports were taken at this time. A real job would use the time of the export.
var snapshotAt = new DateTime(2026, 12, 17, 6, 0, 0, DateTimeKind.Utc);
var grace = TimeSpan.FromMinutes(15);

Report BuildReport() => Comparer.Compare(
    Loaders.LoadOld(Path.Combine(data, "old-platform.csv")),
    Loaders.LoadNew(Path.Combine(data, "new-platform.json")), snapshotAt, grace);

app.MapGet("/", () => Results.Content(HtmlReport.Render(BuildReport()), "text/html; charset=utf-8"));
app.MapGet("/api/report", () => BuildReport());
app.MapGet("/api/issues/{kind}", (IssueKind kind) => BuildReport().Issues.Where(i => i.Kind == kind));

// Also save today's report as a file and print a short summary.
var report = BuildReport();
var folder = Directory.CreateDirectory(Path.Combine(root, "reports"));
var file = Path.Combine(folder.FullName, $"{snapshotAt:yyyy-MM-dd}.html");
File.WriteAllText(file, HtmlReport.Render(report));

Console.WriteLine($"Matched {report.Matched}, problems {report.Issues.Count}, may still be syncing {report.StillSyncing.Count}");
foreach (var group in report.Issues.GroupBy(i => i.Kind).OrderBy(g => g.Key))
    Console.WriteLine($"  {group.Key,-14} {group.Count()}");
Console.WriteLine($"Saved reports/{Path.GetFileName(file)}");

if (args.Contains("--once")) return;   // for a nightly job: write the report and stop
// A cloud host sets PORT and needs the app to listen on all addresses. Locally it stays on this machine only.
var port = Environment.GetEnvironmentVariable("PORT");
var url = port is null ? "http://localhost:5080" : $"http://0.0.0.0:{port}";
Console.WriteLine($"Open {url}");
app.Run(url);
