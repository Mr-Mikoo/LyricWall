using System;
using System.Collections;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace LyricWall
{
    public class LyricLine { public double t; public string x; }

    public class LyricResult
    {
        public List<LyricLine> Lines = new List<LyricLine>();
        public List<string> Plain;
        public bool Found => Lines.Count > 0 || Plain != null;
        public string Title = "", Artist = "";
        /// <summary>Written for a recording of the same length as the one playing.</summary>
        public bool Exact;
        /// <summary>Other songs it might be, to be told apart by listening.</summary>
        public List<LyricResult> Others = new List<LyricResult>();
        internal List<Hearing.Word> Words;
    }

    /// <summary>Finds time-synced lyrics on LRCLIB (free, no account) and keeps a local copy.</summary>
    public class LyricFinder
    {
        readonly HttpClient http;
        readonly string api, cache;

        public LyricFinder(string cacheDir, string apiBase = "https://lrclib.net/api")
        {
            cache = cacheDir; api = apiBase;
            Directory.CreateDirectory(cache);
            http = new HttpClient { Timeout = TimeSpan.FromSeconds(20) };
            http.DefaultRequestHeaders.UserAgent.ParseAdd("LyricWall/1.0");
        }

        /// <returns>Null when the service could not be reached, so the caller can try again.</returns>
        public async Task<LyricResult> Find(string title, string artist, string album, double duration, CancellationToken stop, bool video = false)
        {
            var file = Path.Combine(cache, Hash(artist + "|" + title + "|" + Math.Round(duration)) + ".json"); // one entry per length, since videos and albums differ
            try { if (File.Exists(file)) return Read(Parse(File.ReadAllText(file)) as IDictionary<string, object>, title, duration, video); } catch { }

            var guesses = Guesses(title, artist).ToList(); var speed = video && IsRespeed(title);
            IDictionary<string, object> best = null; var maybe = new List<IDictionary<string, object>>(); void Keep(object hits) { foreach (var h in (hits as IEnumerable ?? new object[0]).OfType<IDictionary<string, object>>()) maybe.Add(h); }
            try
            {
                if (duration > 0)
                    best = await Get("/get?track_name=" + E(title) + "&artist_name=" + E(artist) + "&album_name=" + E(album) + "&duration=" + Math.Round(duration), stop) as IDictionary<string, object>;
                // An exact hit without timing is only kept if no timed version turns up.
                foreach (var g in guesses)
                {
                    if (best != null && (Has(best, "syncedLyrics") || Flag(best, "instrumental"))) break;
                    var hits = await Get("/search?track_name=" + E(g.Item1) + "&artist_name=" + E(g.Item2), stop) as IEnumerable; Keep(hits);
                    var pick = Pick(hits, g.Item1, g.Item2, speed ? 0 : duration, video);
                    if (pick != null && (best == null || Has(pick, "syncedLyrics"))) best = pick;
                }
                // Video titles come in every shape, so finally search the whole thing and keep only
                // results whose artist and song name both appear in it.
                if (video && (best == null || !Has(best, "syncedLyrics")))
                {
                    var loose = PickLoose(await Get("/search?q=" + E(Regex.Replace(Tidy(title), @"[^\w\s'’]+", " ")), stop) is IEnumerable all ? KeepAll(all) : null, title + " " + artist, speed ? 0 : duration);
                    IEnumerable KeepAll(IEnumerable all2) { Keep(all2); return all2; }
                    if (loose != null && (best == null || Has(loose, "syncedLyrics"))) best = loose;
                    // Fan uploads often name only the song. Collect what it could be; listening settles which one it is.
                    if (best == null || !Has(best, "syncedLyrics")) foreach (var q in LooseQueries(title).Distinct(StringComparer.OrdinalIgnoreCase).Take(6)) if (maybe.Count < 60) try { Keep(await Get("/search?q=" + E(q), stop)); } catch (Exception) when (!stop.IsCancellationRequested) { break; } // only extras, so never worth failing for
                }
            }
            catch (OperationCanceledException) when (stop.IsCancellationRequested) { throw; }
            catch (Exception e) when (e is HttpRequestException || e is OperationCanceledException || e is ArgumentException) { if (best == null) return null; }

            var others = Rank(maybe, title + " " + artist, best);
            if (best == null) return new LyricResult { Others = others.Select(o => Read(o, title, speed ? duration : 0, video)).ToList() };
            try { File.WriteAllText(file, new JavaScriptSerializer { MaxJsonLength = int.MaxValue }.Serialize(best)); } catch { }
            var r = Read(best, title, duration, video); r.Others = others.Select(o => Read(o, title, speed ? duration : 0, video)).ToList(); return r;
        }

        /// <summary>Shorter versions of a video title that might be just the song's name.</summary>
        public static IEnumerable<string> LooseQueries(string title)
        {
            var t = Regex.Replace(Tidy(title), @"#\w+|[\(\[（【][^\)\]）】]*[\)\]）】]", " "); const string noise = @"(?<!\w)(?:official|music|video|audio|lyrics?|slowed|reverb|sped|speed|up|nightcore|edit|amv|tiktok|tik tok|version|extended|loop|1 ?hour|full|song|hd|hq|4k|with|live|cover|remix|bass|boosted|playlist|best part|sözleri|şarkı|klip)(?!\w)";
            var parts = Regex.Split(t, @"\s+[-–—|/•·~]+\s+|[|「」『』""“”]+").Select(p => Regex.Replace(Regex.Replace(p, noise, " ", RegexOptions.IgnoreCase), @"[^\w\s'’]+|\s+", " ").Trim()).Where(p => p.Length > 1).ToList();
            var whole = string.Join(" ", parts); if (whole.Length > 1) yield return whole; if (parts.Count > 1) { yield return parts[0] + " " + parts[1]; foreach (var p in parts.OrderByDescending(p => p.Length)) yield return p; }
            // "some song but you're driving at night"
            foreach (var p in parts) { var m = Regex.Match(p, @"^(.{3,}?)\s+(?:but|if|when|while|playing|except|and you|for \d|ama|çalıyor|pero|mais|aber)\s", RegexOptions.IgnoreCase); if (m.Success) yield return m.Groups[1].Value; }
            var first = parts.Count > 0 ? parts[0].Split(' ') : new string[0]; if (first.Length > 4) { yield return string.Join(" ", first.Take(3)); yield return string.Join(" ", first.Take(2)); }
        }

        /// <summary>Songs whose name is in the video's title, most promising first and without duplicates.</summary>
        static List<IDictionary<string, object>> Rank(List<IDictionary<string, object>> hits, string text, IDictionary<string, object> best)
        {
            var have = Words(text); string Start(IDictionary<string, object> h) { var p = Str(h, "plainLyrics"); return p.Substring(0, Math.Min(60, p.Length)).ToLowerInvariant(); } var seen = new HashSet<string>(); if (best != null) seen.Add(Start(best));
            return hits.Where(h => Has(h, "syncedLyrics")).Select(h => { var t = Words(Tidy(Str(h, "trackName"))); var a = Words(LeadArtist(Str(h, "artistName"))); return new { h, ok = t.Count > 0 && t.IsSubsetOf(have), score = t.Count + (a.Count > 0 && a.IsSubsetOf(have) ? 3 : 0) }; })
                .Where(x => x.ok).OrderByDescending(x => x.score).Where(x => seen.Add(Start(x.h))).Take(10).Select(x => x.h).ToList();
        }

        async Task<object> Get(string path, CancellationToken stop)
        {
            using (var r = await http.GetAsync(api + path, stop).ConfigureAwait(false))
            {
                if (r.StatusCode == HttpStatusCode.NotFound || r.StatusCode == HttpStatusCode.BadRequest) return null;
                r.EnsureSuccessStatusCode();
                return Parse(await r.Content.ReadAsStringAsync().ConfigureAwait(false));
            }
        }

        public static IDictionary<string, object> Pick(IEnumerable hits, string title, string artist, double duration, bool video = false)
        {
            IDictionary<string, object> best = null; double top = 0;
            foreach (var h in (hits ?? new object[0]).OfType<IDictionary<string, object>>())
            {
                var t = Alike(Str(h, "trackName"), title); var a = Alike(Str(h, "artistName"), artist);
                if (t < .5 || a < .34) continue;
                var off = duration > 0 ? Math.Abs(Num(h, "duration") - duration) : 0;
                if (off > (video ? 150 : 12)) continue; // a different cut of the song
                var score = t + a - Math.Min(off, 30) * (video ? .04 : .12);
                if (Has(h, "syncedLyrics")) score += off <= 4 ? 1 : .2; else if (!Has(h, "plainLyrics")) score -= .5;
                if (score > top) { top = score; best = h; }
            }
            return best;
        }

        public static IDictionary<string, object> PickLoose(IEnumerable hits, string text, double duration)
        {
            var have = Words(text); IDictionary<string, object> best = null; double top = -99;
            foreach (var h in (hits ?? new object[0]).OfType<IDictionary<string, object>>())
            {
                var t = Words(Tidy(Str(h, "trackName"))); var a = Words(LeadArtist(Str(h, "artistName")));
                if (t.Count == 0 || a.Count == 0 || !t.IsSubsetOf(have) || !a.IsSubsetOf(have) || t.SetEquals(a)) continue;
                var off = duration > 0 ? Math.Abs(Num(h, "duration") - duration) : 0; if (off > 150) continue;
                var score = t.Count * .3 - off * .04 + (Has(h, "syncedLyrics") ? 2 : 0);
                if (score > top) { top = score; best = h; }
            }
            return best;
        }

        /// <summary>Fan edits that change the speed; their lyrics are stretched to fit.</summary>
        public static bool IsRespeed(string title) => Regex.IsMatch(title ?? "", @"slowed|sped\s*up|speed\s*up|nightcore|daycore|yavaşlatılmış|hızlandırılmış", RegexOptions.IgnoreCase);

        /// <summary>Whether a browser tab's title reads like a song, for when no lyrics turn up.</summary>
        public static bool LooksMusical(string title, string artist) =>
            Regex.IsMatch(artist ?? "", @"- Topic$|VEVO$|\b(?:records|music|müzik)\b", RegexOptions.IgnoreCase) || IsRespeed(title) ||
            Regex.IsMatch(title ?? "", @"(?<!\w)(?:official|lyrics?|audio|m/?v|amv|remix|cover|instrumental|feat\.?|ft\.?|klip|karaoke|ost|visuali[sz]er|şarkı)(?!\w)", RegexOptions.IgnoreCase);

        static string LeadArtist(string a) => Regex.Split(a ?? "", @"\s*(?:,|;|&|\bfeat\.?|\bft\.?|\bx\b)\s*", RegexOptions.IgnoreCase)[0].Trim();

        /// <summary>Spelling variants to try: tidied title, first artist only, and "Artist - Title" video names.</summary>
        public static IEnumerable<Tuple<string, string>> Guesses(string title, string artist)
        {
            title = Regex.Replace(title ?? "", @"^\(\d+\)\s*|\s+-\s+YouTube(?: Music)?$|\s*[|•]\s*Spotify$", "");
            var t = Tidy(title); var a = Regex.Replace(artist ?? "", @"\s*-\s*Topic$|VEVO$", "", RegexOptions.IgnoreCase).Trim();
            var list = new List<Tuple<string, string>> { Tuple.Create(t, a) };
            var first = LeadArtist(a);
            if (first.Length > 0) list.Add(Tuple.Create(t, first));
            var m = Regex.Match(t, @"^(.+?)\s+[-–—]\s+(.+)$");
            if (m.Success)
            {
                string l = m.Groups[1].Value.Trim(), r = Tidy(Regex.Split(m.Groups[2].Value, @"\s+[|/]+\s+")[0]).Trim(' ', '"', '“', '”', '\'');
                list.Add(Tuple.Create(r, LeadArtist(l))); list.Add(Tuple.Create(l, LeadArtist(r))); // "Artist - Song", or the reverse
            }
            m = Regex.Match(t, @"^(.*?)\s*[「『“""](.+?)[」』”""]"); // Artist "Song", common for Korean and Japanese videos
            if (m.Success) list.Add(Tuple.Create(m.Groups[2].Value, m.Groups[1].Value.Trim(' ', '-').Length > 0 ? m.Groups[1].Value.Trim(' ', '-') : a));
            m = Regex.Match(t, @"^(.+?)\s+[•·]\s+(.+)$"); // a tab title such as "Song • Artist"
            if (m.Success) list.Add(Tuple.Create(m.Groups[1].Value, LeadArtist(m.Groups[2].Value)));
            m = Regex.Match(t, @"^(.+?)\s+['‘](.+?)['’](?=\s|$)"); if (m.Success) list.Add(Tuple.Create(m.Groups[2].Value, m.Groups[1].Value.Trim(' ', '-')));
            // "BTS (방탄소년단)" is listed simply as "BTS".
            foreach (var g in list.ToList()) { var plain = Regex.Replace(g.Item2, @"\s*[\(\[（].*?[\)\]）]", "").Trim(); if (plain != g.Item2) list.Add(Tuple.Create(g.Item1, plain)); }
            return list.Where(g => g.Item1.Length > 0 && g.Item2.Length > 0).Distinct();
        }

        public static string Tidy(string title)
        {
            const string junk = @"official|video|audio|lyrics?|visuali[sz]er|remaster(?:ed)?|feat\.?|ft\.?|with|prod\.?|explicit|hd|hq|4k|mv|m/v|klip|clip|sözleri|slowed|reverb|sped up|speed up|nightcore|bass boosted|amv|color coded|sub(?:titulado|español)?|letra";
            var t = Regex.Replace(title ?? "", @"\s*[\(\[][^\)\]]*(?<!\w)(?:" + junk + @")(?!\w)[^\)\]]*[\)\]]", "", RegexOptions.IgnoreCase);
            t = Regex.Replace(t, @"\s+-\s+(?:\d{4}\s+)?(?:remaster(?:ed)?|single version|radio edit|mono|stereo)\b.*$", "", RegexOptions.IgnoreCase);
            t = Regex.Replace(t, @"\s+(?:feat|ft)\.?\s.*$", "", RegexOptions.IgnoreCase);
            return t.Trim();
        }

        static double Alike(string a, string b)
        {
            var x = Words(a); var y = Words(b);
            if (x.Count == 0 || y.Count == 0) return string.Equals(a, b, StringComparison.OrdinalIgnoreCase) ? 1 : 0;
            return x.Intersect(y).Count() / (double)Math.Min(x.Count, y.Count) * .8 + (x.SetEquals(y) ? .2 : 0);
        }
        static HashSet<string> Words(string s)
        {
            // Drop accents so "Beyoncé" and "Beyonce" match.
            var flat = new string((s ?? "").ToLowerInvariant().Replace('ı', 'i').Normalize(NormalizationForm.FormD).Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).ToArray());
            return new HashSet<string>(Regex.Matches(flat, @"[\p{L}\p{N}]+").Cast<Match>().Select(m => m.Value));
        }

        static LyricResult Read(IDictionary<string, object> d, string title, double duration, bool video)
        {
            var r = new LyricResult { Lines = ParseLrc(Str(d, "syncedLyrics")), Title = Str(d, "trackName"), Artist = Str(d, "artistName") }; r.Exact = !video && duration > 0 && Math.Abs(Num(d, "duration") - duration) <= 2;
            double length = Num(d, "duration"), ratio = length > 0 && duration > 0 ? duration / length : 1;
            if (video && IsRespeed(title) && ratio > .6 && ratio < 1.8) foreach (var l in r.Lines) l.t *= ratio;
            var plain = Str(d, "plainLyrics");
            if (r.Lines.Count == 0 && !string.IsNullOrWhiteSpace(plain)) r.Plain = plain.Replace("\r", "").Split('\n').Select(l => l.Trim()).ToList();
            return r;
        }

        public static List<LyricLine> ParseLrc(string lrc)
        {
            var list = new List<LyricLine>(); if (string.IsNullOrEmpty(lrc)) return list;
            double shift = 0;
            var o = Regex.Match(lrc, @"\[offset:\s*([+-]?\d+)\s*\]", RegexOptions.IgnoreCase);
            if (o.Success) shift = -int.Parse(o.Groups[1].Value, CultureInfo.InvariantCulture) / 1000.0;
            foreach (var raw in lrc.Split('\n'))
            {
                var m = Regex.Match(raw.Trim(), @"^((?:\[\d+:\d+(?:[.:]\d+)?\]\s*)+)(.*)$"); if (!m.Success) continue;
                var text = Regex.Replace(m.Groups[2].Value, @"<\d+:\d+(?:[.:]\d+)?>", ""); // word timings
                text = Regex.Replace(text, @"\s+", " ").Trim();
                if (Regex.IsMatch(text, @"^[♪♫\s]*$")) text = "";
                foreach (Match s in Regex.Matches(m.Groups[1].Value, @"\[(\d+):(\d+)(?:[.:](\d+))?\]"))
                    list.Add(new LyricLine { t = Math.Max(0, int.Parse(s.Groups[1].Value) * 60 + int.Parse(s.Groups[2].Value) + (s.Groups[3].Success ? double.Parse("0." + s.Groups[3].Value, CultureInfo.InvariantCulture) : 0) + shift), x = text });
            }
            return list.OrderBy(l => l.t).ToList();
        }

        // What was worked out by listening is remembered, so the next play is right from the first second.
        string EarFile(Track1 k) => Path.Combine(cache, "heard-" + Hash(k.Artist + "|" + k.Title + "|" + Math.Round(k.Duration / 5)) + ".json");
        public struct Track1 { public string Title, Artist; public double Duration; }
        public class Memory { public List<Heard> All { get; set; } public List<double[]> Covered { get; set; } public double Shift { get; set; } public bool Sure { get; set; } public string Lang { get; set; } public string Model { get; set; } public string[] Texts { get; set; } public double[] Times { get; set; } }
        public Memory Recall(Track1 k) { try { var f = EarFile(k); return File.Exists(f) ? new JavaScriptSerializer { MaxJsonLength = int.MaxValue }.Deserialize<Memory>(File.ReadAllText(f)) : null; } catch { return null; } }
        public void Remember(Track1 k, Memory m) { try { File.WriteAllText(EarFile(k), new JavaScriptSerializer { MaxJsonLength = int.MaxValue }.Serialize(m)); } catch { } }

        public static object Parse(string json) => new JavaScriptSerializer { MaxJsonLength = int.MaxValue }.DeserializeObject(json);
        static string Str(IDictionary<string, object> d, string k) => d != null && d.TryGetValue(k, out var v) ? v as string ?? "" : "";
        static bool Has(IDictionary<string, object> d, string k) => Str(d, k).Length > 0;
        static bool Flag(IDictionary<string, object> d, string k) => d.TryGetValue(k, out var v) && v is bool b && b;
        static double Num(IDictionary<string, object> d, string k) => d.TryGetValue(k, out var v) && v != null ? Convert.ToDouble(v, CultureInfo.InvariantCulture) : 0;
        static string E(string s) => Uri.EscapeDataString(s ?? "");
        static string Hash(string s) { using (var h = SHA1.Create()) return BitConverter.ToString(h.ComputeHash(Encoding.UTF8.GetBytes(s))).Replace("-", ""); }
    }
}
