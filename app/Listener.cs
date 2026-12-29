using System;
using System.Collections.Generic;
using System.Linq;

namespace LyricWall
{
    public class Recognised { public string Lang = ""; public List<Heard> Phrases = new List<Heard>(); }

    /// <summary>Decides which bits of a song to listen to, and feeds what was heard to the song's ear.</summary>
    public class Listener
    {
        readonly Func<float[], string, Recognised> recognise; readonly Tape tape; double from = -1, checkedAt = -999; public double Lag = 6;
        public Listener(Tape tape, Func<float[], string, Recognised> recognise) { this.tape = tape; this.recognise = recognise; }
        public void Reset() { from = -1; checkedAt = -999; Lag = 6; }

        /// <summary>Listens to the next stretch if there is enough of it. Returns true when something new was heard.</summary>
        public bool Step(SongEar ear)
        {
            double a = tape.Start, b = tape.End; if (from < a || from > b + .1) from = a; from = Math.Min(b, ear.HeardUntil(from));
            if (ear.Sure && ear.Agreed >= 3) { if (Math.Abs(b - checkedAt) < 40) { from = b; return false; } } // in step: only look in now and then
            var need = ear.Sure ? 14 : ear.Pick != null && ear.Pick.Lines.Count > 0 ? 8 : 7; if (b - from < need) return false;
            var to = Math.Min(b, from + 22); var x = tape.Read(from, to); double sum = 0, peak = 0; foreach (var v in x) { sum += v * v; peak = Math.Max(peak, Math.Abs(v)); }
            if (x.Length < Tape.Rate * 2 || Math.Sqrt(sum / x.Length) < .0006) { from = to; return false; }
            var gain = (float)Math.Min(30, .7 / Math.Max(.001, peak)); for (int i = 0; i < x.Length; i++) x[i] *= gain;
            var r = recognise(x, ear.Lang); var got = r.Phrases.Select(p => new Heard { t = from + p.t, d = Math.Min(p.d, to - from - p.t), x = p.x }).Where(p => p.d > .05).ToList();
            var end = to; checkedAt = to;
            // The last phrase is probably cut off, so hear it again from its beginning next time.
            if (got.Count > 1 && got[got.Count - 1].t + got[got.Count - 1].d > to - 1.2 && got[got.Count - 1].t > from + 3) { end = got[got.Count - 1].t; got.RemoveAt(got.Count - 1); }
            ear.Add(from, end, got, r.Lang); from = end;
            if (got.Count > 0) Lag = Math.Max(Lag * .93, Math.Min(15, tape.End - got[0].t));
            return true;
        }
    }

    /// <summary>What listening has come up with for the current song. A snapshot, safe to read from any thread.</summary>
    public class EarView { public int Id; public string Kind = ""; public List<LyricLine> Lines; public double Shift, Lag; public List<double[]> Covered = new List<double[]>(); public string Title; }

    /// <summary>Remembering a song between plays, and describing what is known about it.</summary>
    public static class EarStates
    {
        public static LyricFinder.Memory Memory(this SongEar e, string model) => new LyricFinder.Memory { All = e.All, Covered = e.Covered, Shift = e.Shift, Sure = e.Sure, Lang = e.Lang, Model = model, Texts = e.Sure ? e.Pick.Lines.Select(l => l.x).ToArray() : null, Times = e.Sure ? e.Pick.Lines.Select(l => l.t).ToArray() : null };
        public static void Restore(this SongEar e, LyricFinder.Memory m, string model)
        {
            if (m.Sure && m.Texts != null && m.Times != null && m.Texts.Length == m.Times.Length && m.Texts.Length > 0)
            {
                e.Pick = new LyricResult { Lines = m.Texts.Select((x, i) => new LyricLine { t = m.Times[i], x = x }).ToList() }; e.Options = new List<LyricResult> { e.Pick }; e.Pick.Words = Hearing.Words(e.Pick.Lines);
                e.Shift = m.Shift; e.Sure = true; e.Agreed = 1; e.Lang = m.Lang ?? ""; return;
            }
            if (model == "small" && m.Model == "base" || m.All == null || m.Covered == null) return; // the sharper model can do better
            e.All.AddRange(m.All); e.Covered.AddRange(m.Covered.Where(c => c != null && c.Length == 2)); e.Lang = m.Lang ?? "";
        }
        public static EarView View(this SongEar e, int id, double lag)
        {
            var v = new EarView { Id = id, Covered = e.Covered.Select(c => c.ToArray()).ToList(), Lag = lag };
            if (e.Sure) { v.Kind = "sync"; v.Lines = e.Pick.Lines; v.Shift = e.Shift; v.Title = e.Pick.Title; }
            else if (e.Placed != null) { v.Kind = "placed"; v.Lines = e.Placed; }
            else if (!(e.Trusted && e.Pick != null) && e.Voice) { v.Kind = "live"; v.Lines = Hearing.Lines(e.All); }
            return v;
        }
    }
}
