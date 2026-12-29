using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace LyricWall
{
    /// <summary>A phrase that was heard in the song: when it began, how long it took and what was sung.</summary>
    public class Heard { public double t { get; set; } public double d { get; set; } public string x { get; set; } }

    /// <summary>Compares the words heard in the music with written lyrics, to tell where in the song we are.</summary>
    public static class Hearing
    {
        /// <summary>In is how far into its line or phrase the word is; only beginnings are timed exactly, the rest is estimated.</summary>
        public struct Word { public double T, In; public string W; }
        public struct Match { public double Shift, Peak, Second; public bool Sure => Peak >= 30 && Peak >= 1.7 * Second; }

        /// <summary>The recogniser marks phrases slightly early; measured on songs with known timing.</summary>
        const double Early = .25;

        public static List<string> Split(string s)
        {
            var flat = new string((s ?? "").ToLowerInvariant().Replace('ı', 'i').Normalize(NormalizationForm.FormD).Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).ToArray());
            var list = new List<string>();
            foreach (Match2 m in Matches(flat))
                // Chinese and Japanese have no spaces, so go by pairs of characters.
                if (Regex.IsMatch(m.Value, @"[\u3040-\u30ff\u4e00-\u9fff]")) { if (m.Value.Length == 1) list.Add(m.Value); else for (int i = 0; i + 1 < m.Value.Length; i++) list.Add(m.Value.Substring(i, 2)); }
                else list.Add(m.Value);
            return list;
        }
        struct Match2 { public string Value; }
        static IEnumerable<Match2> Matches(string s) => Regex.Matches(s, @"[\p{L}\p{N}]+").Cast<System.Text.RegularExpressions.Match>().Select(m => new Match2 { Value = m.Value });

        public static double Near(string a, string b)
        {
            if (a == b) return 1; int n = a.Length, m = b.Length; if (Math.Min(n, m) < 4 || Math.Abs(n - m) > 4) return 0;
            var used = new bool[m - 1]; int same = 0;
            for (int i = 0; i + 1 < n; i++) for (int j = 0; j + 1 < m; j++) if (!used[j] && a[i] == b[j] && a[i + 1] == b[j + 1]) { used[j] = true; same++; break; }
            var d = 2.0 * same / (n + m - 2); return d > .6 ? d : 0;
        }

        static void Spread(List<Word> to, string text, double at, double span)
        {
            var w = Split(text); double all = Math.Max(1, w.Sum(x => x.Length + 1)), c = 0;
            foreach (var x in w) { to.Add(new Word { T = at + span * c / all, In = span * c / all, W = x }); c += x.Length + 1; }
        }
        public static List<Word> Words(IEnumerable<Heard> heard) { var l = new List<Word>(); foreach (var h in heard) Spread(l, h.x, h.t, h.d); return l; }
        public static List<Word> Words(IList<LyricLine> lines)
        {
            var l = new List<Word>();
            for (int i = 0; i < lines.Count; i++) { var next = i + 1 < lines.Count ? lines[i + 1].t : lines[i].t + 4; Spread(l, lines[i].x, lines[i].t, Math.Min(next - lines[i].t, .3 + Split(lines[i].x).Sum(x => x.Length + 1) * .085)); }
            return l;
        }

        /// <summary>How much later the song is than its lyrics. Every matching word votes; neighbours that also match count for more.</summary>
        public static Match Compare(List<Word> heard, List<Word> lyric, double? near = null)
        {
            const double lo = -500, step = .1; const int n = 14000; var v = new double[n]; var fine = new double[n]; if (heard.Count == 0 || lyric.Count == 0) return new Match();
            var count = lyric.GroupBy(w => w.W).ToDictionary(g => g.Key, g => g.Count()); var memo = new Dictionary<string, double[]>();
            double[] Row(string h) { if (memo.TryGetValue(h, out var r)) return r; var seen = new Dictionary<string, double>(); r = new double[lyric.Count]; for (int j = 0; j < r.Length; j++) { var w = lyric[j].W; if (!seen.TryGetValue(w, out var s)) seen[w] = s = Near(h, w); r[j] = s; } return memo[h] = r; }
            for (int i = 0; i < heard.Count; i++)
            {
                double[] row = Row(heard[i].W), after = i + 1 < heard.Count ? Row(heard[i + 1].W) : null, before = i > 0 ? Row(heard[i - 1].W) : null;
                for (int j = 0; j < lyric.Count; j++)
                {
                    if (row[j] == 0) continue; var w = row[j] * Math.Min(heard[i].W.Length, 7) / 4 / Math.Sqrt(count[lyric[j].W]);
                    if (after != null && j + 1 < lyric.Count && after[j + 1] > 0) w *= 2.5; if (before != null && j > 0 && before[j - 1] > 0) w *= 2.5;
                    var by = heard[i].T - lyric[j].T; if (near != null && Math.Abs(by - near.Value) < 3) w *= 1.4; // a repeated chorus fits in several places; prefer where we were
                    var k = (int)((by - lo) / step); if (k >= 0 && k < n) { v[k] += w; fine[k] += w * Math.Exp(-(lyric[j].In + heard[i].In * .6) / 1.4); }
                }
            }
            var soft = new double[n]; for (int k = 0; k < n; k++) if (v[k] > 0) for (int d = -20; d <= 20; d++) if (k + d >= 0 && k + d < n) soft[k + d] += v[k] * Math.Exp(-.5 * d * d / 49.0);
            int best = 0; for (int k = 0; k < n; k++) if (soft[k] > soft[best]) best = k; if (soft[best] <= 0) return new Match();
            double second = 0; for (int k = 0; k < n; k++) if (Math.Abs(k - best) > 30) second = Math.Max(second, soft[k]);
            int a = Math.Max(0, best - 22), b = Math.Min(n - 1, best + 22); double sum = 0, run = 0; for (int k = a; k <= b; k++) sum += fine[k]; int mid = a; for (; mid < b; mid++) { run += fine[mid]; if (run >= sum / 2) break; }
            return new Match { Shift = lo + (mid + .5) * step + Early, Peak = soft[best], Second = second };
        }

        /// <summary>Gives untimed lyrics their timing from the words heard so far; the rest is estimated and improves as the song goes on.</summary>
        public static List<LyricLine> Place(List<Heard> heard, IList<string> plain, double duration) => Place(heard, plain, duration, out _);
        /// <param name="fit">How much of what was heard is in these lyrics, in order: about .5 and up for the right song.</param>
        public static List<LyricLine> Place(List<Heard> heard, IList<string> plain, double duration, out double fit)
        {
            fit = 0;
            var lines = plain.Where(x => !string.IsNullOrWhiteSpace(x) && !Regex.IsMatch(x, @"^\s*[\[(].*[\])]\s*$")).ToList(); var h = Words(heard); if (lines.Count == 0 || h.Count < 4) return null;
            var words = new List<string>(); var of = new List<int>(); var at = new List<int>(); int chars = 0;
            for (int i = 0; i < lines.Count; i++) { foreach (var w in Split(lines[i])) { words.Add(w); of.Add(i); at.Add(chars); chars += w.Length + 1; } chars += 6; }
            int n = h.Count, m = words.Count; if (m == 0) return null; var s = new double[n + 1, m + 1]; var go = new byte[n + 1, m + 1]; var memo = new Dictionary<string, double>();
            double Alike(string a, string b) { var k = a + "\n" + b; if (!memo.TryGetValue(k, out var x)) memo[k] = x = Near(a, b); return x; }
            // Longest run of matching words in order. Skipping ahead in the lyrics costs a little, so a chorus isn't taken for its last repeat.
            for (int i = 1; i <= n; i++) for (int j = 1; j <= m; j++)
            {
                double up = s[i - 1, j], left = s[i, j - 1] - .035, q = Alike(h[i - 1].W, words[j - 1]), diag = q > 0 ? s[i - 1, j - 1] + q * Math.Min(words[j - 1].Length, 6) / 4 + (go[i - 1, j - 1] == 1 ? .6 : 0) : -1;
                if (diag > up && diag > left) { s[i, j] = diag; go[i, j] = 1; } else if (up >= left) { s[i, j] = up; go[i, j] = 2; } else { s[i, j] = left; go[i, j] = 3; }
            }
            int bj = 0; for (int j = 1; j <= m; j++) if (s[n, j] > s[n, bj]) bj = j; fit = s[n, bj] / h.Sum(w => Math.Min(w.W.Length, 6) / 4.0 + .6); if (s[n, bj] < 5) return null;
            var pins = new List<Tuple<int, double>>(); for (int i = n, j = bj; i > 0 && j > 0;) { if (go[i, j] == 1) { pins.Add(Tuple.Create(at[j - 1], h[i - 1].T + Early)); i--; j--; } else if (go[i, j] == 2) i--; else j--; }
            pins.Reverse(); if (pins.Count < 4) return null;
            // A lone match far from its neighbours is a coincidence.
            pins = pins.Where((p, i) => pins.Where((q, k) => k != i && Math.Abs(q.Item1 - p.Item1) < 60 && Math.Abs(q.Item2 - p.Item2) < 10).Any()).ToList(); if (pins.Count < 4) return null;
            var pace = Clamp((pins.Last().Item2 - pins[0].Item2) / Math.Max(20, pins.Last().Item1 - pins[0].Item1), .045, .16);
            var outp = new List<LyricLine>(); int c0 = 0;
            for (int i = 0; i < lines.Count; i++)
            {
                var k = of.IndexOf(i); if (k < 0) continue; c0 = at[k]; double t; var next = pins.FindIndex(p => p.Item1 >= c0);
                if (next == 0) t = pins[0].Item2 - (pins[0].Item1 - c0) * pace;
                else if (next < 0) t = pins.Last().Item2 + (c0 - pins.Last().Item1) * pace;
                else
                {
                    Tuple<int, double> a = pins[next - 1], b = pins[next]; double gap = b.Item1 - a.Item1, f = gap <= 0 ? 1 : (c0 - a.Item1) / gap, local = gap <= 0 ? pace : (b.Item2 - a.Item2) / gap;
                    // Across a pause, lines belong right before the next words rather than evenly spread over the silence.
                    t = local > pace * 2.2 ? b.Item2 - (b.Item1 - c0) * pace : a.Item2 + f * (b.Item2 - a.Item2);
                }
                outp.Add(new LyricLine { t = Math.Max(0, t), x = lines[i] });
            }
            for (int i = 1; i < outp.Count; i++) if (outp[i].t < outp[i - 1].t + .3) outp[i].t = outp[i - 1].t + .3;
            if (duration > 0) outp.RemoveAll(l => l.t > duration);
            return outp;
        }
        static double Clamp(double v, double a, double b) => Math.Max(a, Math.Min(b, v));

        /// <summary>Removes what speech recognisers invent when nobody is singing.</summary>
        public static string Clean(string x)
        {
            x = Regex.Replace(x ?? "", @"[\[(（【*♪♫].*?[\])）】*♪♫]|[♪♫*]", " "); x = Regex.Replace(x, @"\s+", " ").Trim(' ', '-', '"', '“', '”');
            if (!Regex.IsMatch(x, @"\p{L}")) return "";
            if (Regex.IsMatch(x, @"thank(s| you)( so much)? for watching|subscribe to|don't forget to (like|subscribe)|sub(titles|titled|s) by|captions by|transcri(bed|ption) by|amara\.org|sous-titr|untertitel|subt[ií]tulos|legendas|altyaz[ıi]|abone ol|izlediğiniz için|ご視聴|チャンネル登録|시청해|구독|字幕|订阅|訂閱|www\.|\.com\b", RegexOptions.IgnoreCase)) return "";
            var w = Split(x); if (w.Count > 9 && w.Distinct().Count() < w.Count * .3) return ""; // stuck in a loop
            if (x.Length > 24 && Regex.IsMatch(x, @"(.{1,6}?)\1{7,}")) return "";
            return x;
        }

        /// <summary>Turns heard phrases into lines short enough to show.</summary>
        public static List<LyricLine> Lines(IEnumerable<Heard> heard)
        {
            var list = new List<LyricLine>();
            foreach (var h in heard)
            {
                var wide = Regex.IsMatch(h.x, @"[\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7a3]"); int max = wide ? 18 : 46; var parts = new List<string> { "" };
                foreach (var w in Regex.IsMatch(h.x, @"[\u3040-\u30ff\u4e00-\u9fff]") ? Regex.Matches(h.x, @"[^、。！？\s]{1,16}[、。！？]?").Cast<System.Text.RegularExpressions.Match>().Select(m => m.Value) : h.x.Split(' '))
                {
                    var cur = parts[parts.Count - 1]; if (cur.Length > 0 && (cur.Length + w.Length + 1 > max || cur.Length > max * .4 && Regex.IsMatch(cur, @"[,.;:!?、。！？]$"))) parts.Add(w); else parts[parts.Count - 1] = cur.Length == 0 ? w : cur + " " + w;
                }
                double all = Math.Max(1, parts.Sum(p => p.Length)), c = 0; foreach (var p in parts) { list.Add(new LyricLine { t = h.t + Early + h.d * c / all, x = p.Trim(' ', ',', '.', '、', '。') }); c += p.Length; }
            }
            return list.Where(l => l.x.Length > 0).ToList();
        }

        /// <summary>The language of written lyrics, which helps the recogniser a lot. Empty when unsure.</summary>
        public static string Language(IEnumerable<string> lines)
        {
            var x = " " + string.Join(" ", lines ?? new string[0]).ToLowerInvariant() + " "; if (x.Length < 40) return "";
            double Share(string set) => Regex.Matches(x, set).Count / (double)x.Length;
            if (Share(@"[\u3040-\u30ff]") > .08) return "ja"; if (Share(@"[\uac00-\ud7a3]") > .15) return "ko"; if (Share(@"[\u4e00-\u9fff]") > .3) return "zh"; if (Share(@"[\u0600-\u06ff]") > .3) return "ar"; if (Share(@"[\u0900-\u097f]") > .3) return "hi"; if (Share(@"[\u0370-\u03ff]") > .3) return "el"; if (Share(@"[іїєґ]") > .02) return "uk"; if (Share(@"[\u0400-\u04ff]") > .3) return "ru";
            var stop = new Dictionary<string, string> { ["en"] = "the and you i to my me in it's that we don't of is on your i'm", ["tr"] = "bir ve bu ben sen beni seni da de için gibi ne yok var bana sana çok", ["es"] = "que de la el y no en mi tu te yo es un me por con", ["pt"] = "que não eu você de o e é um uma meu pra me com em", ["fr"] = "je de et le la les tu pas que est un une dans mon c'est j'ai", ["de"] = "ich du und die der das nicht ist ein mich dich wir es mir zu", ["it"] = "che di non e il la un mi ti sono per è io con una", ["nl"] = "ik je het een de niet dat van en is jij mijn", ["pl"] = "nie się to w i na że jest mnie ja ty z", ["id"] = "yang aku kau ku di dan tak ini itu kamu", ["ro"] = "și să nu mă te că în de la ce sunt", ["sv"] = "jag och att det är du inte en som på mig" };
            var words = Regex.Matches(x, @"[\p{L}'’]+").Cast<System.Text.RegularExpressions.Match>().Select(m => m.Value.Replace('’', '\'')).ToList(); if (words.Count == 0) return "";
            var top = stop.Select(p => new { p.Key, n = words.Count(new HashSet<string>(p.Value.Split(' ')).Contains) / (double)words.Count }).OrderByDescending(p => p.n).ToList();
            return top[0].n > .12 && top[0].n > top[1].n * 1.25 ? top[0].Key : "";
        }
    }

    /// <summary>What has been worked out about one song by listening. Knows nothing about sound cards or threads, so it can be tested.</summary>
    public class SongEar
    {
        public readonly List<Heard> All = new List<Heard>(); public readonly List<double[]> Covered = new List<double[]>();
        public List<LyricResult> Options = new List<LyricResult>(); public LyricResult Pick; public double Shift; public bool Sure, Trusted; public int Agreed;
        public string Lang = ""; readonly Dictionary<string, int> langs = new Dictionary<string, int>(); public double Duration;

        /// <param name="trusted">The first option matched by name, so it may be shown before it has been confirmed.</param>
        public void Offer(List<LyricResult> options, bool trusted)
        {
            if (Sure) return; // already worked out
            Options = options; Trusted = trusted; Pick = trusted ? options.FirstOrDefault() : null; if (options.Count > 0 && trusted) Lang = Language(options[0]); Judge();
        }
        static string Language(LyricResult r) => Hearing.Language(r.Lines.Count > 0 ? r.Lines.Select(l => l.x) : r.Plain);

        public bool Knows(double a, double b) => Covered.Any(c => c[0] <= a + .5 && c[1] >= b - .5);
        public double CoveredShare => Duration <= 0 ? 0 : Covered.Sum(c => c[1] - c[0]) / Duration;
        /// <summary>The end of the stretch already heard that contains this moment, or the moment itself.</summary>
        public double HeardUntil(double t) { foreach (var c in Covered) if (t >= c[0] - .5 && t < c[1]) return c[1]; return t; }

        public void Add(double from, double to, List<Heard> phrases, string lang)
        {
            foreach (var p in phrases) p.x = Hearing.Clean(p.x); phrases.RemoveAll(p => p.x.Length == 0);
            All.RemoveAll(h => h.t >= from - .2 && h.t < to); All.AddRange(phrases); All.Sort((x, y) => x.t.CompareTo(y.t));
            Covered.Add(new[] { from, to }); Covered.Sort((x, y) => x[0].CompareTo(y[0])); for (int i = 1; i < Covered.Count;) if (Covered[i][0] <= Covered[i - 1][1] + 1) { Covered[i - 1][1] = Math.Max(Covered[i - 1][1], Covered[i][1]); Covered.RemoveAt(i); } else i++;
            if (Lang.Length == 0 && !string.IsNullOrEmpty(lang) && phrases.Count > 0) { langs.TryGetValue(lang, out var n); langs[lang] = n + phrases.Sum(p => p.x.Length); var top = langs.OrderByDescending(l => l.Value).First(); if (langs.Values.Sum() > 160 && top.Value > langs.Values.Sum() * .6) Lang = top.Key; }
            Judge(to);
        }

        /// <summary>True when the heard words are enough to be a real voice.</summary>
        public bool Voice => All.Sum(h => Hearing.Split(h.x).Count) >= 5;

        void Judge(double now = 0)
        {
            var words = Hearing.Words(All); if (words.Count < 3) return;
            Hearing.Match best = default; LyricResult who = null;
            foreach (var o in Options) if (o.Lines.Count > 0) { var m = Hearing.Compare(words, o.Words ?? (o.Words = Hearing.Words(o.Lines)), Sure && o == Pick ? Shift : (double?)null); if (m.Peak > best.Peak * (who != null && who == Options[0] ? 1.25 : 1)) { best = m; who = o; } }
            if (who != null && best.Sure)
            {
                // Music videos can pause the song halfway, so once in step the last minute counts most.
                if (Sure && who == Pick && now > 0) { var recent = words.Where(w => w.T > now - 45).ToList(); var m = Hearing.Compare(recent, who.Words, Shift); if (m.Peak >= 45 && m.Peak >= 2 * m.Second) best = m; }
                if (Sure && who == Pick && Math.Abs(best.Shift - Shift) < .8) { Agreed++; if (Math.Abs(best.Shift - Shift) > .25) Shift += (best.Shift - Shift) * .5; }
                else { Agreed = 0; Shift = best.Shift; }
                // Lyrics made for a recording of exactly this length are nearly always right already; hearing is only good to about half a second.
                if (Trusted && who == Options[0] && Math.Abs(best.Shift) < (who.Exact ? 1.6 : .5)) Shift = 0;
                Pick = who; Sure = true; if (Lang.Length == 0) Lang = Language(who); return;
            }
            if (Sure) return;
            // Same words but another tempo: a cover, a live version, or lyrics that never had timing. The right song scores .4 to .9 here, wrong ones under .15.
            double top = 0; foreach (var o in Options)
            {
                var timed = o.Lines.Count > 0; if (!timed && o.Plain == null || words.Count < (timed ? 30 : 12)) continue;
                var l = Hearing.Place(All, timed ? o.Lines.Select(x => x.x).ToList() : o.Plain, Duration, out var fit); if (l != null && fit > .28 && fit > top) { top = fit; Placed = l; Pick = o; }
            }
        }
        /// <summary>Lyrics that came without timing, timed by ear.</summary>
        public List<LyricLine> Placed;
    }
}
