using System;
using System.Collections.Generic;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;

namespace LyricWall
{
    /// <summary>OpenAI's Whisper speech recogniser, running on this PC through sherpa-onnx.</summary>
    public sealed class Whisper : IDisposable
    {
        [DllImport("sherpa-onnx-c-api", CallingConvention = CallingConvention.Cdecl)] static extern IntPtr SherpaOnnxGetOfflineStreamResultAsJson(IntPtr stream);
        [DllImport("sherpa-onnx-c-api", CallingConvention = CallingConvention.Cdecl)] static extern void SherpaOnnxDestroyOfflineStreamResultJson(IntPtr json);
        readonly SherpaOnnx.OfflineRecognizer model; readonly Func<string, object> parse;

        /// <param name="folder">Holds the model. File names are passed relative to it, because the library can't open paths with letters such as ş.</param>
        public Whisper(string folder, string name, int threads, Func<string, object> parse)
        {
            this.parse = parse; var c = new SherpaOnnx.OfflineRecognizerConfig(); c.ModelConfig.Whisper.Encoder = name + "-encoder.int8.onnx"; c.ModelConfig.Whisper.Decoder = name + "-decoder.int8.onnx"; c.ModelConfig.Tokens = name + "-tokens.txt";
            c.ModelConfig.Whisper.Language = ""; c.ModelConfig.Whisper.Task = "transcribe"; c.ModelConfig.Whisper.EnableSegmentTimestamps = 1; c.ModelConfig.NumThreads = threads; c.ModelConfig.Provider = "cpu"; c.ModelConfig.Debug = 0; c.DecodingMethod = "greedy_search";
            var was = Environment.CurrentDirectory; try { Environment.CurrentDirectory = folder; model = new SherpaOnnx.OfflineRecognizer(c); } finally { Environment.CurrentDirectory = was; }
        }

        public Recognised Hear(float[] x, string lang)
        {
            using (var s = model.CreateStream())
            {
                if (!string.IsNullOrEmpty(lang)) s.SetOption("language", lang); s.SetOption("max_tokens_per_second", "9"); s.AcceptWaveform(Tape.Rate, x); model.Decode(s);
                var p = SherpaOnnxGetOfflineStreamResultAsJson(s.Handle); if (p == IntPtr.Zero) return new Recognised(); string json;
                try { int n = 0; while (Marshal.ReadByte(p, n) != 0) n++; var b = new byte[n]; Marshal.Copy(p, b, 0, n); json = Encoding.UTF8.GetString(b); } finally { SherpaOnnxDestroyOfflineStreamResultJson(p); }
                return Read(parse(json) as IDictionary<string, object>, x.Length / (double)Tape.Rate);
            }
        }
        public static Recognised Read(IDictionary<string, object> d, double length)
        {
            var r = new Recognised(); if (d == null) return r; object G(string k) => d.TryGetValue(k, out var v) ? v : null; r.Lang = Regex.Replace(G("lang") as string ?? "", @"[^a-z]", "");
            double[] Nums(string k) => (G(k) as System.Collections.IEnumerable)?.Cast<object>().Select(Convert.ToDouble).ToArray() ?? new double[0]; double[] t = Nums("segment_timestamps"), len = Nums("segment_durations"); var x = (G("segment_texts") as System.Collections.IEnumerable)?.Cast<object>().Select(o => o as string).ToArray() ?? new string[0];
            for (int i = 0; i < x.Length && i < t.Length && i < len.Length; i++) if (!string.IsNullOrWhiteSpace(x[i])) r.Phrases.Add(new Heard { t = t[i], d = len[i], x = x[i].Trim() });
            if (r.Phrases.Count == 0 && G("text") is string all && all.Trim().Length > 0) r.Phrases.Add(new Heard { t = 0, d = length, x = all.Trim() });
            return r;
        }
        public void Dispose() => model.Dispose();
    }
}
