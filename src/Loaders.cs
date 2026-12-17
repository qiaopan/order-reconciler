using System.Globalization;
using System.Text.Json;

namespace OrderReconciler;

/// <summary>Reads each platform's export and converts it to the shared Entry format.</summary>
public static class Loaders
{
    // The two platforms use different words for the same state.
    // An unknown status is kept as it is, so it shows up in the report instead of being hidden.
    static readonly Dictionary<string, string> OldStatus = new()
    {
        ["processing"] = "paid", ["complete"] = "delivered", ["canceled"] = "cancelled", ["holded"] = "paused",
    };

    /// <summary>Old platform: CSV, amounts in dollars, for example "139.00".</summary>
    public static List<Entry> LoadOld(string path) =>
        File.ReadLines(path).Skip(1).Where(line => line != "").Select(line =>
        {
            var c = line.Split(',');   // type,id,status,total,updated_at
            return new Entry(c[0], c[1], OldStatus.GetValueOrDefault(c[2], c[2]),
                decimal.Parse(c[3], CultureInfo.InvariantCulture), ParseUtc(c[4]));
        }).ToList();

    record NewRow(string Kind, string LegacyId, string State, int AmountCents, string UpdatedAt);

    /// <summary>New platform: JSON, amounts in cents, for example 13900.</summary>
    public static List<Entry> LoadNew(string path) =>
        JsonSerializer.Deserialize<List<NewRow>>(File.ReadAllText(path), JsonSerializerOptions.Web)!
            .Select(r => new Entry(r.Kind, r.LegacyId, r.State, r.AmountCents / 100m, ParseUtc(r.UpdatedAt)))
            .ToList();

    static DateTime ParseUtc(string text) =>
        DateTime.Parse(text, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal);
}
