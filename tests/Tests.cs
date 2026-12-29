using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Text;
using System.Threading;
using LyricWall;

static class Tests
{
    static int bad, n;
    static void Is(string what, object got, object want) { n++; if (!Equals(got, want)) { bad++; Console.WriteLine("FAIL " + what + ": got <" + got + "> want <" + want + ">"); } }
    static void Near(string what, double got, double want, double tol = .02) { n++; if (Math.Abs(got - want) > tol) { bad++; Console.WriteLine("FAIL " + what + ": got " + got + " want " + want); } }

    static int Main()
    {
        // LRC parsing
        var l = LyricFinder.ParseLrc("[ar:X]\r\n[00:12.50] Hello  there\r\n[01:02.345][00:05]Twice\r\n[00:20.00] ♪\r\n[00:30.1]<00:30.10>word <00:31.00>by word\r\njunk");
        Is("lrc count", l.Count, 5); Is("lrc sorted", l[0].x, "Twice"); Near("lrc time", l[1].t, 12.5); Is("lrc spaces", l[1].x, "Hello there");
        Is("lrc note is a rest", l[2].x, ""); Is("lrc word tags", l[3].x, "word by word"); Near("lrc ms", l[4].t, 62.345, .001);
        Near("lrc offset", LyricFinder.ParseLrc("[offset:500]\n[00:10.00]a")[0].t, 9.5); Is("lrc empty", LyricFinder.ParseLrc("").Count, 0);

        // Title tidying
        Is("tidy video", LyricFinder.Tidy("Song (Official Video)"), "Song"); Is("tidy feat", LyricFinder.Tidy("Song (feat. Bob) [HD]"), "Song");
        Is("tidy remaster", LyricFinder.Tidy("Song - 2011 Remaster"), "Song"); Is("tidy keeps", LyricFinder.Tidy("Song (Taylor's Version)"), "Song (Taylor's Version)");
        Is("tidy word parts", LyricFinder.Tidy("Song (Without You)"), "Song (Without You)");
        Is("tidy turkish", LyricFinder.Tidy("Şarkı (Resmi Video Klip)"), "Şarkı");
        var g = LyricFinder.Guesses("Band - Tune (Official Video)", "BandVEVO").ToList();
        Is("guess split", g.Any(x => x.Item1 == "Tune" && x.Item2 == "Band"), true);
        Is("guess topic", LyricFinder.Guesses("Tune", "Band - Topic").First().Item2, "Band");
        Is("guess lead artist", LyricFinder.Guesses("Tune", "One, Two & Three").Any(x => x.Item2 == "One"), true);

        Is("guess reversed", LyricFinder.Guesses("Tune - Band", "SomeUploader").Any(x => x.Item1 == "Tune" && x.Item2 == "Band"), true);
        Is("guess quoted", LyricFinder.Guesses("Band 'x' \"Tune\" M/V", "Label").Any(x => x.Item1 == "Tune"), true);
        Is("guess tab title", LyricFinder.Guesses("Tune • Band", "open.spotify.com").Any(x => x.Item1 == "Tune" && x.Item2 == "Band"), true);
        Is("tidy slowed", LyricFinder.Tidy("Tune (slowed + reverb)"), "Tune"); Is("respeed", LyricFinder.IsRespeed("Tune - sped up"), true);
        Is("musical", LyricFinder.LooksMusical("Band - Tune (Official Video)", "x"), true); Is("not musical", LyricFinder.LooksMusical("How to cook rice", "Kitchen Tips"), false);

        // Playback clock
        var t0 = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc); Func<double, DateTime> at = s => t0.AddSeconds(s);
        var c = new PlayClock(); c.NewTrack(at(0), false);
        Near("extrapolates", c.Update(at(10), true, 30, at(4), 1, 200), 36); Near("pause holds", c.Update(at(20), false, 46, at(20), 1, 200), 46); Near("still paused", c.Update(at(50), false, 46, at(20), 1, 200), 46);
        Near("seek while paused", c.Update(at(51), false, 90, at(51), 1, 200), 90); Near("clamps", c.Update(at(300), true, 90, at(51), 1, 200), 200);
        c = new PlayClock(); c.NewTrack(at(0), false); c.Update(at(0), true, 0, at(0), 1, 200); c.NewTrack(at(100), true);
        Near("ignores last song's position", c.Update(at(102), true, 60, at(60), 1, 200), 2); Near("then trusts fresh report", c.Update(at(104), true, 4.4, at(104), 1, 200), 4.4);
        c = new PlayClock(); c.NewTrack(at(0), false); c.Update(at(0), true, 0, DateTime.MinValue, 1, 0); Near("player without a timeline", c.Update(at(7), true, 0, DateTime.MinValue, 1, 0), 7);

        // Band splitting
        foreach (var f in new[] { 60, 700, 9000 })
        {
            double[] v = null; var b = new BandSplitter(48000); b.Level += (x, y, z) => v = new[] { x, y, z };
            for (int i = 0; i < 48000; i++) b.Push(Math.Sin(2 * Math.PI * f * i / 48000));
            Is("band of " + f + " Hz", Array.IndexOf(v, v.Max()), f < 100 ? 0 : f < 2000 ? 1 : 2);
        }

        // Sound for the listener
        foreach (var rate in new[] { 48000, 44100, 96000, 16000 })
        {
            var rs = new Resampler(rate, 16000); double low = 0, high = 0; int got = 0; for (int i = 0; i < rate; i++) rs.Push(Math.Sin(2 * Math.PI * 440 * i / rate)); rs.Take((b, k) => { got = k; for (int i = 200; i < k; i++) low = Math.Max(low, Math.Abs(b[i])); });
            Is("resampled length from " + rate, Math.Abs(got - 16000) < 60, true); Near("a tone survives from " + rate, low, 1, .03);
            if (rate > 40000) { rs = new Resampler(rate, 16000); for (int i = 0; i < rate; i++) rs.Push(Math.Sin(2 * Math.PI * 12000 * i / rate)); rs.Take((b, k) => { for (int i = 200; i < k; i++) high = Math.Max(high, Math.Abs(b[i])); }); Is("what doesn't fit is filtered from " + rate, high < .05, true); }
        }
        var tape = new Tape(); var block = new float[1600]; for (int i = 1; i <= 100; i++) { block[0] = i; tape.Add(block, 1600, 20 + i * .1); }
        Near("tape start", tape.Start, 20, .01); Near("tape end", tape.End, 30, .01); Is("tape reads the right moment", tape.Read(25, 25.05)[0], 51f);
        tape.Add(block, 1600, 80); Near("a skip starts afresh", tape.Start, 79.9, .01); for (int i = 1; i <= 600; i++) tape.Add(block, 1600, 80 + i * .1); Near("only the last 40 s are kept", tape.End - tape.Start, 40, .01);

        // Hearing: a made-up song whose recording starts 23.4 s later than its lyrics say
        var verse = "walking through the silver rain tonight|every window holds a little flame|paper boats are drifting out of sight|nobody remembers any name|hold the harbour steady in your hands|count the lanterns falling one by one|morning finds the footprints in the sand|we were only waiting for the sun|carry me across the quiet street|take the longest road you ever knew|summer has a slow and heavy beat|all the birds are asking after you".Split('|');
        Func<string[], LyricResult> song = ls => new LyricResult { Title = ls[0], Lines = ls.Select((x, i) => new LyricLine { t = 5 + i * 4.5, x = x }).ToList() };
        var lyr = song(verse); var other = song(verse.Reverse().Select((x, i) => i % 2 == 0 ? x : "something else entirely goes right here").ToArray()); const double late = 23.4;
        Func<double, double, List<Heard>> hear = (a, b) => lyr.Lines.Where(l => l.t + late >= a && l.t + late < b - 1).Select(l => new Heard { t = l.t + late - .25, d = 3, x = string.Join(" ", l.x.Split(' ').Select((w, i) => i % 4 == 2 ? "mm" : w)) }).ToList(); // every fourth word misheard
        var ear = new SongEar { Duration = 90 }; ear.Offer(new List<LyricResult> { lyr }, true); Is("not sure before listening", ear.Sure, false); ear.Add(26, 46, hear(26, 46), "en"); Is("sure after a verse", ear.Sure, true); Near("finds the delay", ear.Shift, late, .5);
        ear = new SongEar { Duration = 90 }; ear.Offer(new List<LyricResult> { other, lyr }, false); ear.Add(26, 50, hear(26, 50), "en"); Is("picks the right song by ear", ear.Pick, lyr); Near("and its delay", ear.Shift, late, .5);
        ear = new SongEar { Duration = 90 }; ear.Offer(new List<LyricResult> { other }, true); ear.Add(26, 40, new List<Heard> { new Heard { t = 27, d = 9, x = "completely unrelated talking about the weather and football today" } }, "en"); Is("unrelated speech changes nothing", ear.Sure, false);
        ear = new SongEar { Duration = 90 }; ear.Offer(new List<LyricResult> { new LyricResult { Plain = verse.ToList() } }, true); ear.Add(26, 60, hear(26, 60), "en"); Is("untimed lyrics get timed", ear.Placed.Count, 12); Near("near the real time", ear.Placed[4].t, lyr.Lines[4].t + late, 1);
        var slow = lyr.Lines.Select(l => new Heard { t = 12 + l.t * 1.5, d = 5, x = l.x }).ToList(); ear = new SongEar { Duration = 120 }; ear.Offer(new List<LyricResult> { other, lyr }, false); ear.Add(0, 60, slow.Where(h => h.t < 58).ToList(), "en");
        Is("a slower cover is recognised", ear.Pick, lyr); Near("and timed to the cover", ear.View(1, 6).Lines[5].t, slow[5].t, 1); Is("shown as timed by ear", ear.View(1, 6).Kind, "placed");
        Is("title with a scene in it", LyricFinder.LooseQueries("blinding lights but you're driving at night").Contains("blinding lights"), true);
        var exact = song(verse); exact.Exact = true; ear = new SongEar { Duration = 90 }; ear.Offer(new List<LyricResult> { exact }, true); ear.Add(4, 40, exact.Lines.Take(7).Select(l => new Heard { t = l.t + .6, d = 3, x = l.x }).ToList(), "en"); Is("official timing isn't nudged by small errors", ear.Shift, 0.0); Is("but is confirmed", ear.Sure, true);
        ear = new SongEar { Duration = 90 }; ear.Offer(new List<LyricResult>(), false); ear.Add(0, 12, new List<Heard> { new Heard { t = 1, d = 5, x = "Thanks for watching!" }, new Heard { t = 7, d = 3, x = "[Music]" } }, "en"); Is("invented phrases are dropped", ear.All.Count, 0); Is("no voice", ear.View(1, 6).Kind, "");
        ear.Add(12, 24, new List<Heard> { new Heard { t = 13, d = 8, x = "I never thought that I would see you standing here again tonight" } }, "en"); var shown = ear.View(1, 6); Is("words are written down", shown.Kind + " " + (shown.Lines.Count > 1), "live True");
        Is("Turkish recognised", Hearing.Language(new[] { "bir gün gelir sen de beni ararsın", "ne yaptın bana bu kadar", "için için yanıyorum ve sen yok" }), "tr"); Is("Japanese recognised", Hearing.Language(new[] { "静かな夜に光がひとつそっと消えたまた明日ここで会えたらいいのにね、静かな夜に光がひとつ" }), "ja");
        // The whole loop, with a stand-in for the recogniser that "hears" the right words
        tape = new Tape(); ear = new SongEar { Duration = 90 }; ear.Offer(new List<LyricResult> { lyr }, true); double asked = 0; var lis = new Listener(tape, (x, lang) => { asked++; double len = x.Length / 16000.0, from = tape.End - len; var r = new Recognised { Lang = "en" }; r.Phrases = hear(from, tape.End).Select(h => new Heard { t = h.t - from, d = h.d, x = h.x }).ToList(); return r; });
        var noise = new float[8000]; for (int i = 0; i < noise.Length; i++) noise[i] = (float)Math.Sin(i * .3) * .1f; double sureAt = 0; for (double t = .5; t < 90; t += .5) { tape.Add(noise, 8000, t); lis.Step(ear); if (ear.Sure && sureAt == 0) sureAt = t; }
        Near("in step while playing", ear.Shift, late, .5); Is("within half a minute of singing", sureAt > 0 && sureAt < 28.4 + 30, true);
        var mem = new System.Web.Script.Serialization.JavaScriptSerializer().Deserialize<LyricFinder.Memory>(new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(ear.Memory("base"))); var again = new SongEar { Duration = 90 }; again.Restore(mem, "small"); Is("remembered for the next play", again.Sure && Math.Abs(again.Shift - ear.Shift) < .01 && again.Pick.Lines.Count == 12, true); again.Offer(new List<LyricResult>(), false); Is("and kept when the search comes back empty", again.Sure, true);
        // Backdrop removal
        int W = 60, H = 80; var px = new int[W * H]; for (int i = 0; i < px.Length; i++) { int x = i % W, y = i / W; px[i] = unchecked((int)0xfff4f4f6); if (x > 18 && x < 42 && y > 12) px[i] = unchecked((int)0xff304060); if (x > 26 && x < 34 && y > 30 && y < 40) px[i] = unchecked((int)0xfff4f4f6); }
        Is("plain backdrop removed", Pictures.Cut(px, W, H), true); Is("outside is clear", px[0], 0); Is("the figure stays", px[60 * W + 30], unchecked((int)0xff304060)); Is("white inside the figure stays", px[35 * W + 30], unchecked((int)0xfff4f4f6));
        var scenePx = new int[W * H]; for (int i = 0; i < scenePx.Length; i++) scenePx[i] = unchecked((int)0xff000000) | (i * 7919 & 0xffffff); Is("a real scene is left alone", Pictures.Cut(scenePx, W, H), false);
        Is("shorter searches", LyricFinder.LooseQueries("Paper Planets ★ (slowed + reverb) #sad | lyrics video").First(), "Paper Planets");

        // Lookup against a stand-in for LRCLIB
        const string url = "http://127.0.0.1:8377/api"; int calls = 0; var down = false;
        var web = new HttpListener(); web.Prefixes.Add(url + "/"); web.Start();
        var th = new Thread(() =>
        {
            try { while (true) {
                var x = web.GetContext(); Interlocked.Increment(ref calls); var q = Uri.UnescapeDataString(x.Request.RawUrl); string body = "[]"; x.Response.StatusCode = down ? 503 : 200;
                if (q.Contains("/get?")) { if (q.Contains("Exact")) body = Song("Exact", "Band", 200, "[00:01.00] hit"); else { x.Response.StatusCode = down ? 503 : 404; body = "{\"code\":404}"; } }
                else if (q.Contains("Tune")) body = "[" + Song("Tune", "Band", 260, "[00:01.00] wrong cut") + "," + Song("Tune", "Other", 200, "[00:01.00] wrong artist") + "," + Song("Tune", "Bänd", 201, "[00:01.00] right") + "]";
                else if (q.Contains("Words")) body = "[{\"trackName\":\"Words\",\"artistName\":\"Band\",\"duration\":200,\"syncedLyrics\":null,\"plainLyrics\":\"a\\n\\nb\"}]";
                var d = Encoding.UTF8.GetBytes(body); x.Response.OutputStream.Write(d, 0, d.Length); x.Response.Close();
            } } catch { }
        }) { IsBackground = true }; th.Start();
        var dir = Path.Combine(Path.GetTempPath(), "lyricwall-test-" + Guid.NewGuid()); var find = new LyricFinder(dir, url);
        Func<string, string, double, LyricResult> F = (t, a, d) => find.Find(t, a, "", d, CancellationToken.None).Result;
        Is("exact", F("Exact", "Band", 200).Lines[0].x, "hit"); var before = calls; Is("cached", F("Exact", "Band", 200).Lines[0].x, "hit"); Is("cache avoids network", calls, before);
        Is("search picks the right cut", F("Tune (Official Video)", "Band", 200).Lines[0].x, "right"); Is("video-style title", F("Band - Tune", "BandVEVO", 200).Lines[0].x, "right");
        Is("long video still matches", find.Find("Band - Tune (Official Video)", "Some Channel", "", 230, CancellationToken.None, true).Result.Lines.Count, 1);
        var guess = F("Tune by nobody we know", "Uploader", 340); Is("possible songs are kept for listening", guess.Found + " " + guess.Others.Count, "False 1"); // versions with the same words count once
        Is("plain only", string.Join("/", F("Words", "Band", 200).Plain), "a//b"); Is("missing", F("Nope", "Band", 200).Found, false);
        down = true; Is("service down means retry", F("Later", "Band", 200), null);
        Directory.Delete(dir, true); web.Stop();
        var kept = Settings.Upgrade(new Settings { Pool = new[] { "velvet", "edit" } });
        Is("update adds new looks to a saved mix", kept.Pool.Length, 74); Is("skipped looks stay skipped", kept.Pool.Contains("chat"), false);
        kept.Pool = new[] { "velvet" }; Is("later choices are kept", Settings.Upgrade(kept).Pool.Length, 1);
        Is("only the newest looks are added", Settings.Upgrade(new Settings { Looks = 42, Pool = new[] { "velvet" } }).Pool.Length, 53);
        Is("a full mix stays full", Settings.Upgrade(new Settings()).Pool.Length, 0);
        Console.WriteLine((n - bad) + "/" + n + " passed"); return bad;
    }
    static string Song(string t, string a, int d, string lrc) => "{\"trackName\":\"" + t + "\",\"artistName\":\"" + a + "\",\"duration\":" + d + ",\"instrumental\":false,\"plainLyrics\":\"x\",\"syncedLyrics\":\"" + lrc + "\"}";
}
