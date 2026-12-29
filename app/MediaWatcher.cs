using System;
using System.IO;
using System.Linq;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Windows.Media.Control;
using Session = Windows.Media.Control.GlobalSystemMediaTransportControlsSession;
using Status = Windows.Media.Control.GlobalSystemMediaTransportControlsSessionPlaybackStatus;

namespace LyricWall
{
    public class Track
    {
        public int Id; public string Title, Artist, Album, Art, Source; public double Duration;
        /// <summary>An ordinary browser tab that may not be music at all; shown only once lyrics are found.</summary>
        public bool Unsure;
    }

    /// <summary>Reads the song from the same Windows feature that feeds the media keys pop-up.</summary>
    public class MediaWatcher
    {
        public event Action<Track> TrackChanged;
        public event Action<Track> ArtChanged;
        public event Action<Track, double, bool> Tick;
        /// <summary>The length was corrected, typically when a YouTube ad ends and the real video starts.</summary>
        public event Action<Track> LengthChanged;

        readonly PlayClock clock = new PlayClock();
        Track track; string key; int ids; DateTime changed; int artTries;

        public async Task Run(CancellationToken stop)
        {
            GlobalSystemMediaTransportControlsSessionManager manager = null; var first = true;
            while (!stop.IsCancellationRequested)
            {
                try
                {
                    if (manager == null) manager = await GlobalSystemMediaTransportControlsSessionManager.RequestAsync();
                    await Poll(manager, first); first = false;
                }
                catch (Exception e) { Log.Write("media: " + e.Message); manager = null; await Task.Delay(1500); }
                await Task.Delay(400);
            }
        }

        // Browsers identify themselves in many ways (Firefox uses a code that varies), so rather than
        // list them all, skip the players that are certainly not one.
        static bool IsIgnored(string id) => Regex.IsMatch(id, "ZuneVideo|vlc|mpc-hc|mpv|potplayer|netflix|primevideo|disney|discord|teams|whatsapp|telegram", RegexOptions.IgnoreCase);
        static string NameOf(string id)
        {
            var m = Regex.Match(id, "spotify|youtube.?music|chrome|msedge|firefox|brave|opera|vivaldi", RegexOptions.IgnoreCase); if (!m.Success) return "browser";
            var n = m.Value.ToLowerInvariant(); return n == "msedge" ? "Edge" : char.ToUpperInvariant(n[0]) + n.Substring(1);
        }
        static bool IsMusicApp(string id) => Regex.IsMatch(id, "spotify|youtube.?music|ytmusic|ytmdesktop|cinhimbnkkaeohfgghhklpknlkffjgod", RegexOptions.IgnoreCase);

        async Task Poll(GlobalSystemMediaTransportControlsSessionManager manager, bool first)
        {
            var sessions = manager.GetSessions().Where(s => !IsIgnored(s.SourceAppUserModelId ?? "")).ToList();
            Log.Write("players: " + string.Join(", ", sessions.Select(s => s.SourceAppUserModelId + (Playing(s) ? " (playing)" : ""))));
            Session s0 = sessions.OrderByDescending(s => (Playing(s) ? 4 : 0) + (IsMusicApp(s.SourceAppUserModelId) ? 2 : 0)).FirstOrDefault();
            if (s0 == null) { Clear(); return; }

            var p = await s0.TryGetMediaPropertiesAsync();
            if (p == null || string.IsNullOrWhiteSpace(p.Title)) { Clear(); return; }
            var line = s0.GetTimelineProperties(); var info = s0.GetPlaybackInfo();
            var duration = line == null ? 0 : (line.EndTime - line.StartTime).TotalSeconds;
            var now = DateTime.UtcNow; var playing = Playing(s0);

            var artist = string.IsNullOrWhiteSpace(p.Artist) ? p.AlbumArtist ?? "" : p.Artist;
            var k = s0.SourceAppUserModelId + "|" + p.Title + "|" + artist;
            if (k != key)
            {
                key = k; changed = now; artTries = 0; clock.NewTrack(now, !first);
                track = new Track { Id = ++ids, Title = p.Title.Trim(), Artist = artist.Trim(), Album = p.AlbumTitle ?? "", Duration = duration, Source = NameOf(s0.SourceAppUserModelId) };
                track.Unsure = !IsMusicApp(s0.SourceAppUserModelId) && track.Album.Length == 0;
                await Task.Delay(250); // the length usually arrives a moment after the title
                try { track.Duration = (s0.GetTimelineProperties().EndTime - s0.GetTimelineProperties().StartTime).TotalSeconds; } catch { }
                track.Art = await ReadArt(p); // may still be the previous cover; rechecked below
                TrackChanged?.Invoke(track);
                line = s0.GetTimelineProperties(); now = DateTime.UtcNow;
            }
            else if (artTries < 3 && now - changed > TimeSpan.FromSeconds(1.2 * (artTries + 1)))
            {
                artTries++; var art = await ReadArt(p);
                if (art != null && art != track.Art) { track.Art = art; ArtChanged?.Invoke(track); }
            }
            if (duration > 0 && Math.Abs(duration - track.Duration) > 2) { track.Duration = duration; LengthChanged?.Invoke(track); }
            var pos = clock.Update(now, playing, line == null ? 0 : line.Position.TotalSeconds, line == null ? DateTime.MinValue : line.LastUpdatedTime.UtcDateTime, info?.PlaybackRate ?? 1, track.Duration);
            Tick?.Invoke(track, pos, playing);
        }

        void Clear() { if (key == null) return; key = null; track = null; TrackChanged?.Invoke(null); }
        static bool Playing(Session s) { try { return s.GetPlaybackInfo()?.PlaybackStatus == Status.Playing; } catch { return false; } }

        static async Task<string> ReadArt(GlobalSystemMediaTransportControlsSessionMediaProperties p)
        {
            try
            {
                if (p.Thumbnail == null) return null;
                using (var r = await p.Thumbnail.OpenReadAsync())
                using (var s = r.AsStreamForRead())
                using (var m = new MemoryStream())
                {
                    await s.CopyToAsync(m); if (m.Length == 0) return null;
                    var type = (r.ContentType ?? "").Split(',')[0]; if (!type.StartsWith("image/")) type = "image/png";
                    return "data:" + type + ";base64," + Convert.ToBase64String(m.ToArray());
                }
            }
            catch { return null; }
        }
    }
}
