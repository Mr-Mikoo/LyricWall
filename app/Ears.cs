using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;
using ICSharpCode.SharpZipLib.BZip2;
using ICSharpCode.SharpZipLib.Tar;

namespace LyricWall
{
    /// <summary>Runs the listener in the background and looks after its speech model.</summary>
    public sealed class Ears : IDisposable
    {
        public class ModelInfo { public string Name, Label; public long Size; public Dictionary<string, string> Files; }
        const string Tokens = "b34b360dbb493e781e479794586d661700670d65564001f23024971d1f2fa126";
        public static readonly ModelInfo[] Models = {
            new ModelInfo { Name = "small", Size = 639387718, Files = new Dictionary<string, string> { ["small-encoder.int8.onnx"] = "4cbe7b22fa9026b843b60a68640c747de05bafb1a11b57edc0e66c232d9f33a9", ["small-decoder.int8.onnx"] = "acad50b5c782696e91b55914cc5ab4f756f1532f76e22aa6fc615f39fb69a8ee", ["small-tokens.txt"] = Tokens } },
            new ModelInfo { Name = "base", Size = 207557382, Files = new Dictionary<string, string> { ["base-encoder.int8.onnx"] = "0b8fb1304b6109976038efff5ace81720e00386f3ff6b54ee8c75291ca0a1e11", ["base-decoder.int8.onnx"] = "9759d217388a01b3a4c7c15533201067b48ae819c4daafc8624e64b9409dc02d", ["base-tokens.txt"] = Tokens } } };

        public string State = "off", Problem = "", Model = ""; public double Progress; public event Action<EarView> Changed;
        readonly string home; readonly LyricFinder store; readonly Tape tape = new Tape(); readonly ConcurrentQueue<Action> todo = new ConcurrentQueue<Action>(); readonly CancellationTokenSource quit = new CancellationTokenSource();
        CancellationTokenSource getting; Whisper whisper; Listener listener; SongEar ear; LyricFinder.Track1 song; int id; bool dirty; DateTime saved; Thread thread;
        double pos; DateTime posAt; volatile bool playing, wanted; readonly object clock = new object();

        public Ears(string home, LyricFinder store) { this.home = home; this.store = store; Directory.CreateDirectory(home); }
        string Folder(string m) => Path.Combine(home, m);
        public bool Has(string m) { var i = Models.FirstOrDefault(x => x.Name == m); return i != null && i.Files.Keys.All(f => File.Exists(Path.Combine(Folder(m), f))); }
        public bool Ready => State == "ready";

        /// <summary>Uses a model that is already here, or fetches it first.</summary>
        public void Use(string m)
        {
            getting?.Cancel(); Problem = ""; if (Models.All(x => x.Name != m)) { State = "off"; Model = ""; todo.Enqueue(Unload); return; }
            Model = m; if (Has(m)) Load(m); else { getting = new CancellationTokenSource(); var _ = Fetch(m, getting.Token); }
        }
        void Unload() { whisper?.Dispose(); whisper = null; listener = null; }

        void Load(string m)
        {
            State = "loading"; if (thread == null) { thread = new Thread(Run) { IsBackground = true, Priority = ThreadPriority.BelowNormal, Name = "ears" }; thread.Start(); }
            todo.Enqueue(() =>
            {
                try { Unload(); whisper = new Whisper(Folder(m), m, Math.Max(1, Math.Min(4, Environment.ProcessorCount / 2)), LyricFinder.Parse); listener = new Listener(tape, whisper.Hear); if (Model == m) State = "ready"; Log.Write("ears: " + m); }
                catch (Exception e) { Log.Write("ears: " + e); State = "failed"; Problem = e is DllNotFoundException || e is BadImageFormatException || e is FileLoadException || e is TypeInitializationException ? "Windows blocked the listening part" : "the speech model didn't load"; }
            });
        }

        async Task Fetch(string m, CancellationToken stop)
        {
            State = "downloading"; Progress = 0; var info = Models.First(x => x.Name == m); var part = Folder(m) + ".part";
            try
            {
                await Task.Run(async () =>
                {
                    if (Directory.Exists(part)) Directory.Delete(part, true); Directory.CreateDirectory(part);
                    if (new DriveInfo(Path.GetPathRoot(home)).AvailableFreeSpace < info.Size) throw new IOException("not enough free disk space");
                    using (var http = new HttpClient { Timeout = Timeout.InfiniteTimeSpan })
                    using (var r = await http.GetAsync("https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-" + m + ".tar.bz2", HttpCompletionOption.ResponseHeadersRead, stop))
                    {
                        r.EnsureSuccessStatusCode();
                        using (var net = new Counting(await r.Content.ReadAsStreamAsync(), n => Progress = Math.Min(1, n / (double)info.Size), stop)) Unpack(net, info.Files, part);
                    }
                    if (Directory.Exists(Folder(m))) Directory.Delete(Folder(m), true); Directory.Move(part, Folder(m));
                }, stop);
                if (Model == m) Load(m);
            }
            catch (Exception e) { if (stop.IsCancellationRequested) return; Log.Write("model: " + e); State = "failed"; Problem = e.Message.Contains("disk space") ? "not enough free disk space" : "the download stopped"; }
        }

        /// <summary>Unpacks only the wanted files and makes sure each is exactly the file that was tested.</summary>
        public static void Unpack(Stream packed, IDictionary<string, string> files, string to)
        {
            var left = new HashSet<string>(files.Keys); var buf = new byte[1 << 17];
            using (var bz = new BZip2InputStream(packed)) using (var tar = new TarInputStream(bz, System.Text.Encoding.UTF8))
                for (TarEntry e; left.Count > 0 && (e = tar.GetNextEntry()) != null;)
                {
                    var name = Path.GetFileName(e.Name); if (e.IsDirectory || !left.Contains(name)) continue;
                    using (var sha = SHA256.Create()) using (var f = File.Create(Path.Combine(to, name)))
                    {
                        for (int n; (n = tar.Read(buf, 0, buf.Length)) > 0;) { f.Write(buf, 0, n); sha.TransformBlock(buf, 0, n, null, 0); }
                        sha.TransformFinalBlock(buf, 0, 0); if (BitConverter.ToString(sha.Hash).Replace("-", "").ToLowerInvariant() != files[name]) throw new InvalidDataException(name + " is damaged");
                    }
                    left.Remove(name);
                }
            if (left.Count > 0) throw new InvalidDataException("missing " + left.First());
        }

        class Counting : Stream
        {
            readonly Stream s; readonly Action<long> tell; readonly CancellationToken stop; long n;
            public Counting(Stream s, Action<long> tell, CancellationToken stop) { this.s = s; this.tell = tell; this.stop = stop; }
            public override int Read(byte[] b, int o, int c)
            {
                stop.ThrowIfCancellationRequested(); var t = s.ReadAsync(b, o, c, stop); if (!t.Wait(60000)) throw new IOException("the connection stalled"); n += t.Result; tell(n); return t.Result;
            }
            public override bool CanRead => true; public override bool CanSeek => false; public override bool CanWrite => false; public override long Length => throw new NotSupportedException();
            public override long Position { get => n; set => throw new NotSupportedException(); }
            public override void Flush() { } public override long Seek(long o, SeekOrigin w) => throw new NotSupportedException(); public override void SetLength(long v) => throw new NotSupportedException(); public override void Write(byte[] b, int o, int c) => throw new NotSupportedException();
            protected override void Dispose(bool d) { if (d) s.Dispose(); base.Dispose(d); }
        }

        // ---- called by the app ----
        public void Song(int newId, LyricFinder.Track1 k)
        {
            wanted = newId > 0; todo.Enqueue(() =>
            {
                Save(); tape.Clear(); listener?.Reset(); ear = null; id = newId; song = k; if (newId <= 0) return;
                ear = new SongEar { Duration = k.Duration }; var m = store.Recall(k); if (m != null) ear.Restore(m, Model); saved = DateTime.UtcNow; dirty = false; Tell();
            });
        }
        public void Offer(int forId, List<LyricResult> options, bool trusted) => todo.Enqueue(() => { if (forId != id || ear == null) return; ear.Offer(options, trusted); Tell(); });
        public void Time(double p, bool on) { lock (clock) { pos = p; posAt = DateTime.UtcNow; } playing = on; }
        public bool Wants => Ready && wanted && playing;
        public void Sound(float[] x, int n) { if (!Wants) return; double p; lock (clock) { var age = (DateTime.UtcNow - posAt).TotalSeconds; if (age > 3) return; p = pos + age; } tape.Add(x, n, p); }

        void Run()
        {
            while (!quit.IsCancellationRequested)
            {
                try
                {
                    while (todo.TryDequeue(out var a)) a();
                    if (whisper != null && listener != null && ear != null && playing && listener.Step(ear)) { dirty = true; Tell(); }
                    if (dirty && DateTime.UtcNow - saved > TimeSpan.FromSeconds(25)) Save();
                }
                catch (Exception e) { Log.Write("listening: " + e); Thread.Sleep(3000); }
                Thread.Sleep(200);
            }
            try { Save(); Unload(); } catch { }
        }
        void Save() { if (!dirty || ear == null || !ear.Sure && !ear.Voice) return; dirty = false; saved = DateTime.UtcNow; store.Remember(song, ear.Memory(Model)); }
        void Tell() { var v = ear.View(id, listener?.Lag ?? 6); Changed?.Invoke(v); }
        public void Dispose() { quit.Cancel(); getting?.Cancel(); thread?.Join(1500); }
    }
}
