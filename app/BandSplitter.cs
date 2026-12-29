using System;

namespace LyricWall
{
    /// <summary>Splits a sound stream into bass / mid / treble loudness, about 30 times a second.</summary>
    public class BandSplitter
    {
        readonly double kLow, kHigh; readonly int block; double low, mid, a, b, c; int n;
        public event Action<double, double, double> Level;
        public BandSplitter(int rate)
        {
            kLow = 1 - Math.Exp(-2 * Math.PI * 140 / rate); kHigh = 1 - Math.Exp(-2 * Math.PI * 2600 / rate); block = rate / 30;
        }
        public void Push(double x)
        {
            low += (x - low) * kLow; mid += (x - mid) * kHigh;
            double m = mid - low, h = x - mid; a += low * low; b += m * m; c += h * h;
            if (++n < block) return;
            Level?.Invoke(Math.Sqrt(a / n), Math.Sqrt(b / n), Math.Sqrt(c / n)); a = b = c = 0; n = 0;
        }
    }
}
