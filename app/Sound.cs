using System;

namespace LyricWall
{
    /// <summary>The last half minute of sound, labelled with its place in the song. Kept in memory only.</summary>
    public class Tape
    {
        public const int Rate = 16000; readonly float[] ring = new float[Rate * 40]; long written; double start; readonly object gate = new object();
        public void Clear() { lock (gate) written = 0; }
        /// <param name="end">The place in the song where this block ends.</param>
        public void Add(float[] x, int n, double end)
        {
            lock (gate)
            {
                var at = end - n / (double)Rate; var off = at - (start + written / (double)Rate); if (written > 0 && Math.Abs(off) > 1.2) written = 0; else start += off * Math.Min(1, n / (Rate * 2.0)); // a jump is a skip or a new song; players also report their position a little unevenly, so ease along
                if (written == 0) start = at; for (int i = 0; i < n; i++) ring[(written + i) % ring.Length] = x[i]; written += n;
            }
        }
        public double Start { get { lock (gate) return start + Math.Max(0, written - ring.Length) / (double)Rate; } }
        public double End { get { lock (gate) return start + written / (double)Rate; } }
        public float[] Read(double a, double b)
        {
            lock (gate)
            {
                long i = Math.Max(Math.Max(0, written - ring.Length), (long)((a - start) * Rate)), j = Math.Min(written, (long)((b - start) * Rate)); if (j <= i) return new float[0];
                var o = new float[j - i]; for (long k = i; k < j; k++) o[k - i] = ring[k % ring.Length]; return o;
            }
        }
    }

    /// <summary>Lowers the sample rate, filtering out what the lower rate can't hold.</summary>
    public class Resampler
    {
        readonly double step; readonly double[] hold = new double[4096]; long n; double next; float[] ready = new float[16000]; int count; const int Half = 24; readonly double cut;
        public Resampler(int from, int to) { step = from / (double)to; cut = Math.Min(1, .92 / step); next = Half; }
        public void Push(double x)
        {
            hold[n++ & 4095] = x;
            while (next + Half < n)
            {
                var c = (long)next; double sum = 0, weight = 0;
                for (long k = c - Half + 1; k <= c + Half; k++) { var d = k - next; var w = (d == 0 ? 1 : Math.Sin(Math.PI * d * cut) / (Math.PI * d * cut)) * (.5 + .5 * Math.Cos(Math.PI * d / (Half + 1))); weight += w; if (k >= 0) sum += w * hold[k & 4095]; }
                if (count == ready.Length) Array.Resize(ref ready, count * 2); ready[count++] = (float)(sum / weight); next += step;
            }
        }
        public void Take(Action<float[], int> give) { if (count > 0) give(ready, count); count = 0; }
    }
}
