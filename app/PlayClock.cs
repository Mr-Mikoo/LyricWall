using System;

namespace LyricWall
{
    /// <summary>
    /// Works out the true playback position. Players only report it now and then, some never do,
    /// and right after a skip many still report the previous song's position.
    /// </summary>
    public class PlayClock
    {
        double pos; DateTime at; bool playing; DateTime started; bool sawChange; DateTime lastReport;

        public void NewTrack(DateTime now, bool witnessed) { pos = 0; at = started = now; sawChange = witnessed; lastReport = DateTime.MinValue; }

        public double Update(DateTime now, bool isPlaying, double reported, DateTime reportedAt, double rate, double duration)
        {
            if (playing) pos += (now - at).TotalSeconds;
            at = now; playing = isPlaying;
            var valid = reportedAt.Year > 2000 && reportedAt <= now.AddSeconds(5);
            var stale = sawChange && reportedAt < started.AddSeconds(-1.5);
            if (valid && !stale)
            {
                if (isPlaying) pos = reported + Math.Max(0, (now - reportedAt).TotalSeconds) * (rate > 0 ? rate : 1);
                else if (reportedAt != lastReport) pos = reported;
                lastReport = reportedAt;
            }
            if (duration > 0 && pos > duration) pos = duration;
            return Math.Max(0, pos);
        }
    }
}
