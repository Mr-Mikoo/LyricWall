using System;
using NAudio.CoreAudioApi;
using NAudio.Wave;

namespace LyricWall
{
    /// <summary>Listens to what the PC is playing.</summary>
    public class AudioMeter : IDisposable
    {
        public event Action<double, double, double> Level;
        /// <summary>The sound itself, for the listener: mono, 16,000 samples a second. Never stored.</summary>
        public event Action<float[], int> Sound; public Func<bool> Wanted;
        WasapiLoopbackCapture capture; string device; bool broken;

        /// <summary>Call now and then: starts listening, and follows changes such as plugging in headphones.</summary>
        public void Check()
        {
            try
            {
                string id;
                using (var e = new MMDeviceEnumerator()) using (var d = e.GetDefaultAudioEndpoint(DataFlow.Render, Role.Multimedia)) id = d.ID;
                if (capture != null && id == device && !broken) return;
                Stop(); device = id; broken = false;
                var cap = new WasapiLoopbackCapture(); var f = cap.WaveFormat; var split = new BandSplitter(f.SampleRate);
                split.Level += (x, y, z) => Level?.Invoke(x, y, z);
                if (f.BitsPerSample != 32) { cap.Dispose(); return; }
                var thin = new Resampler(f.SampleRate, Tape.Rate);
                cap.DataAvailable += (_, e) =>
                {
                    var hear = Wanted?.Invoke() ?? false;
                    for (int i = 0; i + f.BlockAlign <= e.BytesRecorded; i += f.BlockAlign)
                    {
                        double x = BitConverter.ToSingle(e.Buffer, i);
                        if (f.Channels > 1) x = (x + BitConverter.ToSingle(e.Buffer, i + 4)) / 2;
                        split.Push(x); if (hear) thin.Push(x);
                    }
                    if (hear) thin.Take((b, n) => Sound?.Invoke(b, n));
                };
                cap.RecordingStopped += (_, __) => { if (cap == capture) broken = true; };
                capture = cap; cap.StartRecording();
            }
            catch (Exception e) { Log.Write("audio: " + e.Message); Stop(); }
        }
        void Stop() { var c = capture; capture = null; try { c?.Dispose(); } catch { } }
        public void Dispose() => Stop();
    }
}
