using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;

namespace LyricWall
{
    /// <summary>The user's own character and car pictures. Cars start with "car".</summary>
    public static class Pictures
    {
        public static string Folder { get { var f = Path.Combine(Settings.Folder, "pictures"); Directory.CreateDirectory(f); return f; } }
        public static string[] All() { try { return Directory.GetFiles(Folder).Where(f => Regex.IsMatch(f, @"\.(png|jpe?g|webp|gif)$", RegexOptions.IgnoreCase)).OrderBy(File.GetCreationTimeUtc).Select(Path.GetFileName).ToArray(); } catch { return new string[0]; } }

        /// <summary>Copies a picture in, removing a plain background if it has one. Names say "cut" when they have a see-through background.</summary>
        public static string Add(string path, bool car = false)
        {
            var id = DateTime.UtcNow.Ticks.ToString("x"); var ext = Path.GetExtension(path).ToLowerInvariant();
            if (ext == ".webp" || ext == ".gif") { var n = (car ? "car" : "") + "cut-" + id + ext; File.Copy(path, Path.Combine(Folder, n)); return n; } // may be animated, so left alone
            using (var src = Image.FromFile(path)) return Add(src, car);
        }

        /// <summary>A picture copied in a browser or from a folder. Null when the clipboard holds none.</summary>
        public static string Paste(bool car = false)
        {
            var d = System.Windows.Forms.Clipboard.GetDataObject(); if (d == null) return null;
            if (d.GetData("FileDrop") is string[] files && files.Length > 0 && Regex.IsMatch(files[0], @"\.(png|jpe?g|webp|gif)$", RegexOptions.IgnoreCase)) return Add(files[0], car);
            if (d.GetData("PNG") is Stream png) using (var i = Image.FromStream(png)) return Add(i, car); // keeps see-through backgrounds
            using (var i = System.Windows.Forms.Clipboard.GetImage()) return i == null ? null : Add(i, car);
        }

        static string Add(Image src, bool car)
        {
            var id = DateTime.UtcNow.Ticks.ToString("x");
            {
                var k = Math.Min(1, 1500.0 / Math.Max(src.Width, src.Height)); int w = Math.Max(1, (int)(src.Width * k)), h = Math.Max(1, (int)(src.Height * k));
                using (var b = new Bitmap(w, h, PixelFormat.Format32bppArgb))
                {
                    using (var g = Graphics.FromImage(b)) { g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.DrawImage(src, 0, 0, w, h); }
                    var d = b.LockBits(new Rectangle(0, 0, w, h), ImageLockMode.ReadWrite, PixelFormat.Format32bppArgb); var p = new int[w * h]; Marshal.Copy(d.Scan0, p, 0, p.Length); var clear = Cut(p, w, h); Marshal.Copy(p, 0, d.Scan0, p.Length); b.UnlockBits(d);
                    var n = (car ? "car" : "") + (clear ? "cut-" : "pic-") + id + ".png"; b.Save(Path.Combine(Folder, n), ImageFormat.Png); return n;
                }
            }
        }
        public static void Remove(string name) { if (All().Contains(name)) File.Delete(Path.Combine(Folder, name)); }

        /// <summary>Makes a plain backdrop see-through, working inwards from the edges. Returns whether the picture has a see-through background afterwards.</summary>
        public static bool Cut(int[] p, int w, int h)
        {
            int seeThrough = p.Count(c => (c >> 24 & 255) < 20); if (seeThrough > p.Length * .06) return true;
            var edge = new List<int>(); for (int x = 0; x < w; x++) edge.Add(x); for (int y = 0; y < h * .7; y++) { edge.Add(y * w); edge.Add(y * w + w - 1); } // the figure usually touches the bottom
            int[] Mid(Func<int, int> ch) => edge.Select(i => ch(p[i])).OrderBy(v => v).ToArray(); int r = Mid(c => c >> 16 & 255)[edge.Count / 2], g = Mid(c => c >> 8 & 255)[edge.Count / 2], b = Mid(c => c & 255)[edge.Count / 2];
            int Off(int c) => Math.Max(Math.Abs((c >> 16 & 255) - r), Math.Max(Math.Abs((c >> 8 & 255) - g), Math.Abs((c & 255) - b)));
            if (edge.Count(i => Off(p[i]) < 22) < edge.Count * .8) return false; // a real scene, not a backdrop
            var gone = new bool[p.Length]; var q = new Queue<int>(); foreach (var i in edge) if (!gone[i] && Off(p[i]) < 26) { gone[i] = true; q.Enqueue(i); }
            while (q.Count > 0) { var i = q.Dequeue(); int x = i % w; void Go(int j) { if (!gone[j] && Off(p[j]) < 26) { gone[j] = true; q.Enqueue(j); } } if (x > 0) Go(i - 1); if (x < w - 1) Go(i + 1); if (i >= w) Go(i - w); if (i + w < p.Length) Go(i + w); }
            for (int i = 0; i < p.Length; i++)
            {
                if (gone[i]) { p[i] = 0; continue; } int x = i % w; bool rim = x > 0 && gone[i - 1] || x < w - 1 && gone[i + 1] || i >= w && gone[i - w] || i + w < p.Length && gone[i + w];
                if (rim) p[i] = p[i] & 0xffffff | Math.Max(60, Math.Min(255, Off(p[i]) * 3)) << 24; // soften the outline
            }
            return true;
        }
    }
}
