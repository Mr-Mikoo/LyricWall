using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.CompilerServices;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Win32;

namespace LyricWall
{
    static class Program
    {
        [STAThread]
        static void Main(string[] args)
        {
            using (var one = new Mutex(true, "LyricWall.Running", out var fresh))
            {
                Application.EnableVisualStyles();
                var show = new EventWaitHandle(false, EventResetMode.AutoReset, "LyricWall.Show");
                var home = AppDomain.CurrentDomain.BaseDirectory;
                var needed = new[] { "web\\index.html", "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll", "NAudio.Wasapi.dll", "NAudio.Core.dll" };
                if (needed.Any(f => !File.Exists(Path.Combine(home, f))))
                {
                    MessageBox.Show("Some files are missing. Right-click the zip, choose Extract All, then open LyricWall.exe from the extracted folder.", "LyricWall"); return;
                }
                if (!fresh && (args.Contains("--quiet") || !TakeOver(one))) { show.Set(); return; } // the running copy opens its window
                AppDomain.CurrentDomain.UnhandledException += (_, e) => Log.Write("crash: " + e.ExceptionObject);
                Application.ThreadException += (_, e) => Log.Write("error: " + e.Exception);
                Launch(home, show, args.Contains("--quiet"));
            }
        }
        /// <summary>Opening LyricWall from a different folder replaces the copy that is still running, which is nearly always the version before.</summary>
        static bool TakeOver(Mutex one)
        {
            try
            {
                using (var me = Process.GetCurrentProcess())
                {
                    var mine = me.MainModule.FileName; var others = Process.GetProcessesByName(me.ProcessName).Where(p => p.Id != me.Id && p.SessionId == me.SessionId).ToList();
                    if (others.Count == 0 || others.Any(p => string.Equals(p.MainModule.FileName, mine, StringComparison.OrdinalIgnoreCase))) return false;
                    foreach (var p in others) { Log.Write("replacing " + p.MainModule.FileName); p.Kill(); p.WaitForExit(5000); }
                }
                try { if (!one.WaitOne(5000)) return false; } catch (AbandonedMutexException) { } // ours now
                Thread.Sleep(1500); return true; // its browser processes need a moment to close
            }
            catch (Exception e) { Log.Write("take over: " + e.Message); return false; }
        }
        [MethodImpl(MethodImplOptions.NoInlining)] static void Launch(string home, EventWaitHandle show, bool quiet) => Application.Run(new App(home, show, quiet));
    }

    class App : ApplicationContext
    {
        readonly string home; readonly Settings set = Settings.Load(); readonly Control ui = new Control();
        readonly NotifyIcon tray = new NotifyIcon(); readonly List<WallpaperWindow> walls = new List<WallpaperWindow>();
        readonly MediaWatcher media = new MediaWatcher(); readonly AudioMeter audio = new AudioMeter();
        readonly LyricFinder finder = new LyricFinder(Path.Combine(Settings.Folder, "lyrics"));
        readonly Ears ears; EarView heard; string moreMsg; double lag;
        readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer { Interval = 1000 };
        readonly CancellationTokenSource quit = new CancellationTokenSource(); CancellationTokenSource search;
        readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
        CoreWebView2Environment env; Track track; string trackMsg, lyricMsg, found = ""; double pos; bool playing, off, demo, building, shown, allowed; DateTime lastPlaying; int beat; readonly bool quiet; PanelWindow panel; string sentState;

        public App(string home, EventWaitHandle show, bool quiet)
        {
            this.quiet = quiet; ThreadPool.RegisterWaitForSingleObject(show, (_, __) => Ui(OpenPanel), null, -1, false);
            this.home = home; var _ = ui.Handle; ears = new Ears(Path.Combine(Settings.Folder, "hearing"), finder); ears.Changed += v => Ui(() => OnHeard(v)); audio.Wanted = () => ears.Wants; audio.Sound += ears.Sound; if (set.Ears.Length > 0) ears.Use(set.Ears);
            using (var s = typeof(App).Assembly.GetManifestResourceStream("icon.ico")) tray.Icon = new Icon(s, SystemInformation.SmallIconSize);
            tray.Text = "LyricWall"; tray.ContextMenuStrip = Menu(); tray.Visible = true;
            tray.MouseUp += (__, e) => { if (e.Button == MouseButtons.Left) OpenPanel(); };

            media.TrackChanged += t => Ui(() => OnTrack(t));
            media.LengthChanged += t => Ui(() => { if (t == track) Lookup(t); });
            media.ArtChanged += t => Ui(() => { if (t == track) { trackMsg = TrackJson(t); Send(json.Serialize(new { k = "art", id = t.Id, art = t.Art })); } });
            media.Tick += (t, p, on) => Ui(() => { if (t != track) return; pos = p; playing = on; if (on) lastPlaying = DateTime.UtcNow; ears.Time(p, on && !off); SendTime(); Show(); });
            audio.Level += (a, b, c) => Ui(() => { if (shown && playing && !demo) Send(json.Serialize(new { k = "audio", v = new[] { Math.Round(a, 4), Math.Round(b, 4), Math.Round(c, 4) } })); });
            timer.Tick += (__, ___) => OnSecond(); timer.Start();
            SystemEvents.DisplaySettingsChanged += OnDisplays;
            Start();
        }

        async void Start()
        {
            try
            {
                var o = new CoreWebView2EnvironmentOptions("--disable-features=CalculateNativeWinOcclusion --disable-background-timer-throttling --disable-renderer-backgrounding");
                env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Settings.Folder, "webview"), o);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                if (MessageBox.Show("LyricWall needs Microsoft's free WebView2 runtime, which this PC is missing. Open the download page?", "LyricWall", MessageBoxButtons.YesNo) == DialogResult.Yes)
                    Process.Start("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
                Quit(); return;
            }
            catch (Exception e) { Log.Write("start: " + e); MessageBox.Show("LyricWall could not start: " + e.Message, "LyricWall"); Quit(); return; }
            await Build(); var _ = Task.Run(() => media.Run(quit.Token));
            if (!quiet) OpenPanel(); if (Settings.StartsWithWindows) Settings.StartsWithWindows = true; // refresh the path if the folder moved
            if (!set.Welcomed) { set.Welcomed = true; set.Save(); tray.ShowBalloonTip(8000, "LyricWall is running", "Play a song in Spotify or YouTube Music and look at your desktop. Click this icon for settings.", ToolTipIcon.None); }
        }

        async Task Build()
        {
            if (building || env == null) return; building = true;
            try
            {
                foreach (var w in walls) try { w.Dispose(); } catch { }
                walls.Clear(); shown = false;
                foreach (var s in set.AllMonitors ? Screen.AllScreens : new[] { Screen.PrimaryScreen })
                {
                    var w = new WallpaperWindow(s); walls.Add(w); w.Ready += Replay;
                    await w.Start(env, Path.Combine(home, "web")); if (demo) w.Go(true);
                }
            }
            catch (Exception e) { Log.Write("window: " + e); foreach (var w in walls) try { w.Dispose(); } catch { } walls.Clear(); } // retried by the timer
            finally { building = false; }
            Show();
        }

        void OnTrack(Track t)
        {
            search?.Cancel(); search = null; track = t; lyricMsg = null; moreMsg = null; heard = null; lag = 0; trackMsg = null; allowed = false;
            if (t == null) { playing = false; ears.Song(0, default); SendTime(); Show(); return; }
            trackMsg = TrackJson(t); Send(trackMsg); Configure(); Lookup(t);
        }

        void Lookup(Track t)
        {
            search?.Cancel(); found = ""; heard = null; moreMsg = null; lag = 0;
            if (t.Unsure && !set.Browsers) { allowed = false; found = "browser videos are off"; ears.Song(0, default); Show(); return; }
            ears.Song(t.Id, new LyricFinder.Track1 { Title = t.Title, Artist = t.Artist, Duration = t.Duration });
            if (t.Unsure && t.Duration > 900) { allowed = false; found = set.Write && ears.Ready ? "listening for words" : "too long for a song"; Show(); return; } // its title isn't looked up online
            if (!t.Unsure) allowed = true;
            found = "looking for lyrics"; search = new CancellationTokenSource(); FindLyrics(t, search.Token);
        }

        async void FindLyrics(Track t, CancellationToken stop)
        {
            try
            {
                for (var wait = 2; ; wait = Math.Min(60, wait * 3))
                {
                    var r = await Task.Run(() => finder.Find(t.Title, t.Artist, t.Album, t.Duration, stop, t.Source != "Spotify"), stop);
                    if (stop.IsCancellationRequested) return;
                    if (r == null) { found = "can't reach the lyrics site"; await Task.Delay(wait * 1000, stop); continue; } // offline: try again shortly
                    allowed = r.Found || !t.Unsure || LyricFinder.LooksMusical(t.Title, t.Artist);
                    found = r.Lines.Count > 0 ? "timed lyrics" : r.Found ? "lyrics without timing" : "no lyrics found"; Log.Write(t.Source + " " + Math.Round(t.Duration) + "s: " + found);
                    var options = new List<LyricResult>(); if (r.Found) options.Add(r); options.AddRange(r.Others); ears.Offer(t.Id, options, r.Found);
                    if (!r.Found && ears.Ready) { found = r.Others.Count > 0 ? "listening to find out which song this is" : "listening for words"; }
                    else if (!r.Found && ears.State == "off") found = "no lyrics found, turn on Listening to hear them";
                    if (heard != null && (heard.Kind == "sync" || heard.Kind == "placed" || heard.Kind == "live" && set.Write && !r.Found)) { OnHeard(heard); return; }
                    moreMsg = null; if (heard != null) { heard = null; Steer(); } // what was written by ear gives way to real lyrics
                    lyricMsg = json.Serialize(new { k = "lyrics", id = t.Id, lines = r.Lines, plain = r.Plain }); Send(lyricMsg); Show(); return;
                }
            }
            catch (OperationCanceledException) { }
            catch (Exception e) { Log.Write("lyrics: " + e.Message); }
        }

        /// <summary>Listening found something out: how far the lyrics are off, which song it is, or the words themselves.</summary>
        void OnHeard(EarView v)
        {
            if (track == null || v.Id != track.Id) return; heard = v; if (v.Kind.Length == 0 || v.Kind == "live" && !set.Write) return;
            allowed = true; found = v.Kind == "sync" ? "lyrics in step" : v.Kind == "placed" ? "lyrics timed by ear" : "words written by ear";
            var m = json.Serialize(new { k = "more", id = v.Id, lines = v.Lines }); if (m != moreMsg) { moreMsg = m; lyricMsg = null; Send(m); }
            Steer(); Show();
        }
        /// <summary>Words heard for the first time can only appear after they were sung, so the lines then run a few seconds behind.</summary>
        double Correction
        {
            get
            {
                if (heard == null) return 0; if (heard.Kind == "sync") return -heard.Shift; if (heard.Kind != "live") return 0;
                var known = heard.Covered.Any(c => pos >= c[0] - 1 && pos + 5 < c[1]); return known ? 0 : -Math.Round(heard.Lag);
            }
        }
        void Steer() { var c = Math.Round(Correction, 1); if (Math.Abs(c - lag) >= .2) { lag = c; foreach (var w in walls) if (!w.Lost) w.Send(Config(w)); } }

        /// <summary>The normal wallpaper returns when music has been stopped for half a minute.</summary>
        void Show()
        {
            var want = demo || !off && track != null && allowed && (playing || DateTime.UtcNow - lastPlaying < TimeSpan.FromSeconds(30));
            if (want == shown || building) return; shown = want;
            foreach (var w in walls) if (!w.Lost) w.Display(want);
        }

        async void OnSecond()
        {
            Show(); beat++; Collect(); Refresh(); if (heard != null && heard.Kind == "live") Steer();
            if ((shown || ears.Wants) && beat % 3 == 0) audio.Check();
            foreach (var w in walls) if (!w.Lost) w.Rest();
            if (env != null && !building && beat % 3 == 0 && (walls.Count == 0 || walls.Any(w => w.Lost))) await Build(); // Explorer restarted
        }
        void OnDisplays(object s, EventArgs e) => Ui(async () => { await Task.Delay(1500); await Build(); });

        string TrackJson(Track t) => json.Serialize(new { k = "track", id = t.Id, title = t.Title, artist = t.Artist, duration = t.Duration, art = t.Art });
        string Config(WallpaperWindow w) => json.Serialize(new { k = "cfg", style = set.Style, mix = set.Mix, pool = set.Pool, size = set.Size, beat = set.Beat, dim = set.Dim, particles = set.Particles, flash = set.Flash, info = set.Info, tint = set.Tint, offset = set.Offset + SongOffset + lag, girl = set.Girl, side = set.Side, car = set.Car, paint = set.Paint, way = set.Way, own = Pictures.All(), bottom = w.TaskbarInset });
        void SendTime() => Send(json.Serialize(new { k = "time", pos, playing }));
        void Send(string m) { if (m != null && !demo) foreach (var w in walls) try { w.Send(m); } catch (Exception e) { Log.Write("send: " + e.Message); } }
        void Configure() { set.Save(); foreach (var w in walls) if (!w.Lost) w.Send(Config(w)); }
        void Replay(WallpaperWindow w) { w.Send(Config(w)); if (demo) return; if (trackMsg != null) w.Send(trackMsg); if (lyricMsg != null) w.Send(lyricMsg); if (moreMsg != null) w.Send(moreMsg); SendTime(); }
        void Ui(Action a) { try { if (!ui.IsDisposed) ui.BeginInvoke(a); } catch (InvalidOperationException) { } }

        void Toggle(bool hide) { off = hide; Show(); }
        void PlayDemo() { demo = !demo; foreach (var w in walls) if (!w.Lost) w.Go(demo); Show(); }
        async void Monitors(bool all) { set.AllMonitors = all; set.Save(); await Build(); }
        void Browsers(bool use) { set.Browsers = use; set.Save(); if (track != null && track.Unsure) Lookup(track); Show(); }

        async void OpenPanel()
        {
            if (env == null) return; // still starting; the window opens by itself
            if (panel != null) { panel.Open(); sentState = null; Refresh(); return; }
            panel = new PanelWindow(tray.Icon); panel.Changed += OnPanel; panel.Command += OnCommand; panel.VisibleChanged += (_, __) => { if (panel != null && !panel.Quitting) { sentState = null; Refresh(true); } };
            panel.Open(); try { await panel.Start(env, Path.Combine(home, "web")); } catch (Exception e) { Log.Write("panel: " + e); }
        }

        /// <summary>Keeps the settings window in step, sending only what changed.</summary>
        void Refresh(bool force = false)
        {
            if (panel == null || !panel.Visible && !force) return;
            object now = track == null ? null : new { title = track.Title, artist = track.Artist, source = track.Source, found, art = track.Art, offset = SongOffset };
            var s = json.Serialize(new { k = "state", hidden = !panel.Visible, on = !off, demo, style = set.Style, pool = set.Pool ?? new string[0], size = set.Size, beat = set.Beat, dim = set.Dim, particles = set.Particles, flash = set.Flash, info = set.Info, mix = set.Mix, tint = set.Tint ?? "", browsers = set.Browsers, monitors = set.AllMonitors, startup = Settings.StartsWithWindows, offset = set.Offset, girl = set.Girl, side = set.Side, car = set.Car, paint = set.Paint, way = set.Way, own = Pictures.All(), write = set.Write, ears = new { state = ears.State, model = ears.Model, progress = Math.Round(ears.Progress, 2), problem = ears.Problem }, now });
            if (s != sentState) { sentState = s; panel.Send(s); }
        }

        void OnPanel(string key, object v)
        {
            bool b = v is bool x && x; double n = v is bool || v is string || v is object[] || v == null ? 0 : Convert.ToDouble(v);
            switch (key)
            {
                case "style": set.Style = v as string ?? "auto"; break;
                case "pool": set.Pool = (v as object[] ?? new object[0]).OfType<string>().ToArray(); break;
                case "size": set.Size = Math.Max(.75, Math.Min(1.2, n)); break;
                case "beat": set.Beat = Math.Max(0, Math.Min(1.6, n)); break;
                case "dim": set.Dim = Math.Max(0, Math.Min(.7, n)); break;
                case "tint": set.Tint = v as string ?? ""; break;
                case "particles": set.Particles = b; break;
                case "flash": set.Flash = b; break;
                case "info": set.Info = b; break;
                case "mix": set.Mix = b; break;
                case "girl": set.Girl = v as string ?? "auto"; break;
                case "side": set.Side = v as string == "left" ? "left" : "right"; break;
                case "car": set.Car = v as string ?? "auto"; break;
                case "paint": set.Paint = v as string == "cover" ? "cover" : "real"; break;
                case "way": set.Way = v as string == "left" ? "left" : "right"; break;
                case "findCar": Find(v as string, " side view transparent png"); forCar = true; copied = GetClipboardSequenceNumber(); collectUntil = DateTime.UtcNow.AddMinutes(5); return;
                case "find": Find(v as string, " anime transparent png"); forCar = false; copied = GetClipboardSequenceNumber(); collectUntil = DateTime.UtcNow.AddMinutes(5); return;
                case "write": set.Write = b; if (track != null) Lookup(track); break;
                case "ears": set.Ears = v as string ?? ""; set.Save(); ears.Use(set.Ears); if (track != null) Lookup(track); return;
                case "removePicture": Pictures.Remove(v as string ?? ""); if (set.Girl == "own:" + v) set.Girl = "auto"; if (set.Car == "own:" + v) set.Car = "auto"; break;
                case "on": Toggle(!b); return;
                case "browsers": Browsers(b); return;
                case "monitors": Monitors(b); return;
                case "startup": Settings.StartsWithWindows = b; return;
            }
            Configure();
        }

        void OnCommand(string name)
        {
            switch (name)
            {
                case "ready": sentState = null; break;
                case "demo": PlayDemo(); break;
                case "songEarlier": ShiftSong(.5); break;
                case "songLater": ShiftSong(-.5); break;
                case "allEarlier": Shift(.25); break;
                case "allLater": Shift(-.25); break;
                case "pastePicture": Ui(() => PastePicture(false)); return;
                case "pasteCar": Ui(() => PastePicture(true)); return;
                case "addCar": Ui(() => AddPicture(true)); return;
                case "addPicture": Ui(() => AddPicture(false)); return; // a dialog can't open inside the window's own callback
                case "quit": Ui(Quit); return; // not from inside the window's own callback
            }
            Refresh();
        }

        // After Find, pictures the user copies are added without having to come back and press Paste.
        [System.Runtime.InteropServices.DllImport("user32")] static extern uint GetClipboardSequenceNumber();
        uint copied; bool forCar; DateTime collectUntil;
        void Collect()
        {
            if (DateTime.UtcNow > collectUntil) return; var now = GetClipboardSequenceNumber(); if (now == copied) return; copied = now;
            try { var p = Pictures.Paste(forCar); if (p != null) Wear(p); } catch (Exception e) { Log.Write("copied picture: " + e.Message); }
        }
        void PastePicture(bool car)
        {
            var last = Pictures.All().LastOrDefault(); if (forCar == car && DateTime.UtcNow < collectUntil && copied == GetClipboardSequenceNumber() && last != null) { Wear(last); return; } // already added
            string added = null; try { added = Pictures.Paste(car); } catch (Exception e) { Log.Write("paste: " + e.Message); }
            if (added == null) { MessageBox.Show(panel, "There is no picture on the clipboard. In your browser, right-click a picture, choose Copy image, then press Paste here.", "LyricWall"); return; }
            Wear(added);
        }
        void Wear(string picture)
        {
            if (picture.StartsWith("car")) { set.Car = "own:" + picture; if (!set.Style.StartsWith("car")) set.Style = "carnight"; set.Save(); Configure(); Refresh(); return; }
            set.Girl = "own:" + picture; if (!set.Style.StartsWith("girl")) set.Style = "girlsky"; set.Save(); Configure(); Refresh(); }

        /// <summary>Opens a picture search for a character or a car in the normal browser.</summary>
        static void Find(string name, string more)
        {
            if (string.IsNullOrWhiteSpace(name) || name.Length > 80) return;
            try { System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("https://www.google.com/search?tbm=isch&q=" + Uri.EscapeDataString(name + more)) { UseShellExecute = true }); } catch (Exception e) { Log.Write("search: " + e.Message); }
        }

        void AddPicture(bool car)
        {
            using (var d = new OpenFileDialog { Title = car ? "Choose car pictures" : "Choose character pictures", Filter = "Pictures|*.png;*.jpg;*.jpeg;*.webp;*.gif", Multiselect = true })
            {
                if (d.ShowDialog(panel) != DialogResult.OK) return; string last = null;
                foreach (var f in d.FileNames) try { last = Pictures.Add(f, car); } catch (Exception e) { Log.Write("picture: " + e.Message); MessageBox.Show(panel, Path.GetFileName(f) + " could not be opened as a picture.", "LyricWall"); }
                if (last != null) Wear(last);
            }
        }

        ContextMenuStrip Menu()
        {
            var m = new ContextMenuStrip(); var open = new ToolStripMenuItem("Open LyricWall"); open.Font = new Font(open.Font, FontStyle.Bold); open.Click += (_, __) => OpenPanel(); m.Items.Add(open);
            ToolStripMenuItem Item(string text, Action click, Func<bool> tick = null)
            {
                var i = new ToolStripMenuItem(text); i.Click += (_, __) => click(); if (tick != null) m.Opening += (_, __) => i.Checked = tick(); return i;
            }
            var now = new ToolStripMenuItem { Enabled = false }; m.Items.Add(now); m.Items.Add(new ToolStripSeparator());
            m.Opening += (_, __) => now.Text = track == null ? "Nothing playing" : (Short(track.Title) + "  (" + track.Source + ", " + found + ")").Replace("&", "&&");
            m.Items.Add(Item("Show lyrics", () => Toggle(!off), () => !off));
            m.Items.Add(Item("Play demo", PlayDemo, () => demo));
            m.Items.Add(new ToolStripSeparator());
            var look = new ToolStripMenuItem("Look"); m.Items.Add(look);
            look.DropDownItems.Add(Item("Match the song", () => { set.Style = "auto"; Configure(); }, () => set.Style == "auto"));
            foreach (var g in new[] {
                "Cars:carnight|Night highway,cartunnel|Tunnel run,carcoast|Coast road,cartokyo|Neon street,cardawn|Mountain pass,cargarage|Showroom,carsmoke|Burnout,carposter|Racing poster,carblue|Blueprint,cartach|Rev counter",
                "Anime girls:girlwoods|Snowy evening,girlblossom|Cherry lane,girlbeach|Sunset beach,girlstreet|Rainy street,girlsky|After school,girlnight|Night city,girlrain|Rain on glass,girldream|Daydream,girlecho|Echo edit,girlmoon|Under the moon,girlrose|Dark roses,girlcyber|Cyber girl,girlmeadow|Meadow,girlmanga|Manga panel,girlposter|Pastel poster,girlduo|Two-tone,girlmag|Magazine cover,girlcover|Out of the cover",
                "New scenery:aurora|Northern lights,galaxy|Galaxy,fireworks|Fireworks,lanterns|Sky lanterns,train|Last train home,koi|Koi pond,papercut|Paper cut,kaleido|Kaleidoscope",
                "Anime action:edit|Anime edit,aura|Power up,slash|Blade slash,circle|Magic circle,manga|Manga page,mecha|Mecha cockpit,eclipse|Black sun,storm|Thunderstorm,title|Title card",
                "Anime scenery:sakura|Sakura moon,torii|Shrine gates,comet|Comet lake,sea|Summer sea,sumi|Ink painting,skyline|Midnight city,snowland|Snow country,deep|Deep sea,lofi|Rainy window",
                "Anime show:opening|Anime opening,ending|Anime ending,karaoke|Fansub karaoke,eyecatch|Eyecatch,idol|Idol stage,shoujo|Shoujo dream,magical|Transformation",
                "Minecraft style:mcday|Block world,mcnight|Village night,mccherry|Cherry grove,mccave|Diamond cave,mcnether|Nether,mcend|The End,mcenchant|Enchanting library,mcsign|Wooden sign,mctoast|Achievement,mcsplash|Splash text",
                "Edits:phonk|Phonk,cyber|Cyber city,warp|Hyperspace,vhs|Old tape",
                "Mood:velvet|Velvet,y2k|Y2K chrome,game|Game dialogue,neon|Neon sign,retro|Retro sunset",
                "Objects:glass|Glass player,windows|Old desktop,receipt|Receipt,typewriter|Typewriter,terminal|Terminal,ledboard|LED board,chat|Text bubbles,notebook|Notebook,cutout|Cut-out letters,vinyl|Vinyl,film|Film subtitles",
                "Simple:calm|Calm,glow|Glow,bold|Bold poster",
            })
            {
                var part = g.Split(':'); var group = new ToolStripMenuItem(part[0]); look.DropDownItems.Add(group);
                foreach (var s in part[1].Split(',')) { var p = s.Split('|'); group.DropDownItems.Add(Item(p[1], () => { set.Style = p[0]; Configure(); }, () => set.Style == p[0])); }
            }
            m.Items.Add(Item("Keep switching looks", () => { set.Mix = !set.Mix; Configure(); }, () => set.Mix));
            var sync = new ToolStripMenuItem("Timing"); m.Items.Add(sync);
            sync.DropDownItems.Add(Item("This song: earlier", () => ShiftSong(.5))); sync.DropDownItems.Add(Item("This song: later", () => ShiftSong(-.5)));
            var one = Item("Reset this song", () => ShiftSong(-SongOffset)); sync.DropDownItems.Add(one); m.Opening += (_, __) => one.Text = "Reset this song" + Told(SongOffset);
            sync.DropDownItems.Add(new ToolStripSeparator());
            sync.DropDownItems.Add(Item("All songs: earlier", () => Shift(.25))); sync.DropDownItems.Add(Item("All songs: later", () => Shift(-.25)));
            var reset = Item("Reset all songs", () => Shift(-set.Offset)); sync.DropDownItems.Add(reset);
            m.Opening += (_, __) => reset.Text = "Reset all songs" + Told(set.Offset);
            m.Items.Add(new ToolStripSeparator());
            m.Items.Add(Item("All monitors", () => Monitors(!set.AllMonitors), () => set.AllMonitors));
            m.Items.Add(Item("YouTube and browser videos", () => Browsers(!set.Browsers), () => set.Browsers));
            m.Items.Add(Item("Start with Windows", () => Settings.StartsWithWindows = !Settings.StartsWithWindows, () => Settings.StartsWithWindows));
            m.Items.Add(new ToolStripSeparator());
            m.Items.Add(Item("Quit", Quit));
            return m;
        }
        static string Told(double s) => s == 0 ? "" : " (now " + Math.Abs(s) + " s " + (s > 0 ? "earlier)" : "later)");
        static string Short(string s) => s.Length > 44 ? s.Substring(0, 42) + "…" : s;
        string SongKey => track == null ? "" : track.Artist + "|" + track.Title;
        double SongOffset => set.SongOffsets != null && set.SongOffsets.TryGetValue(SongKey, out var v) ? v : 0;
        void ShiftSong(double by)
        {
            if (track == null) return; var v = Math.Round(SongOffset + by, 2); if (set.SongOffsets == null) set.SongOffsets = new Dictionary<string, double>();
            if (v == 0) set.SongOffsets.Remove(SongKey); else set.SongOffsets[SongKey] = v; Configure();
        }
        void Shift(double by) { set.Offset = Math.Round(set.Offset + by, 2); Configure(); }
        void Quit()
        { ears.Dispose();
            quit.Cancel(); timer.Stop(); if (panel != null) { panel.Quitting = true; panel.Dispose(); } tray.Visible = false; audio.Dispose(); SystemEvents.DisplaySettingsChanged -= OnDisplays;
            foreach (var w in walls) try { w.Dispose(); } catch { }
            ExitThread();
        }
    }
}
