using System;
using System.Drawing;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace LyricWall
{
    /// <summary>One monitor's lyric wallpaper.</summary>
    class WallpaperWindow : Form
    {
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.Black };
        readonly Screen screen; readonly IntPtr handle; bool ready, running = true;
        public event Action<WallpaperWindow> Ready;

        public WallpaperWindow(Screen s)
        {
            screen = s; AutoScaleMode = AutoScaleMode.None; FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false;
            StartPosition = FormStartPosition.Manual; BackColor = Color.Black;
            Bounds = new Rectangle(-32000, -32000, s.Bounds.Width, s.Bounds.Height); // off screen until attached
            Controls.Add(web); handle = Handle; var _ = web.Handle;
        }
        protected override bool ShowWithoutActivation => true;
        protected override CreateParams CreateParams { get { var p = base.CreateParams; p.ExStyle |= 0x08000080; return p; } } // no focus, no Alt+Tab

        public bool Lost => IsDisposed || !Desktop.Alive(handle);

        public async Task Start(CoreWebView2Environment env, string folder)
        {
            if (!Desktop.Attach(handle, screen.Bounds)) throw new InvalidOperationException("Could not attach to the desktop");
            await web.EnsureCoreWebView2Async(env);
            var c = web.CoreWebView2;
            c.Settings.AreDefaultContextMenusEnabled = c.Settings.AreDevToolsEnabled = c.Settings.IsStatusBarEnabled = c.Settings.IsZoomControlEnabled = false;
            c.SetVirtualHostNameToFolderMapping("lyricwall.example", folder, CoreWebView2HostResourceAccessKind.Allow);
            c.SetVirtualHostNameToFolderMapping("lyricwall-pictures.example", Pictures.Folder, CoreWebView2HostResourceAccessKind.Allow);
            c.WebMessageReceived += (_, __) => { ready = true; running = true; Ready?.Invoke(this); };
            c.ProcessFailed += (_, e) => { Log.Write("webview: " + e.ProcessFailedKind); if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) c.Reload(); };
            await Fresh(c); Go(false);
        }
        static Task cleared;
        /// <summary>Drops pages the browser part saved from an earlier version. Once per start.</summary>
        public static async Task Fresh(CoreWebView2 c)
        {
            try { if (cleared == null) cleared = c.Profile.ClearBrowsingDataAsync(CoreWebView2BrowsingDataKinds.DiskCache); await Task.WhenAny(cleared, Task.Delay(4000)); } catch (Exception e) { Log.Write("cache: " + e.Message); }
        }
        public void Go(bool demo) { ready = false; web.CoreWebView2?.Navigate("https://lyricwall.example/index.html" + (demo ? "?demo" : "")); }
        public void Send(string json) { if (ready && !Lost) web.CoreWebView2.PostWebMessageAsJson(json); }

        /// <summary>Shows or hides the wallpaper, re-seating it in case Explorer rearranged its windows.</summary>
        public void Display(bool on) { Visible = on; if (on) Desktop.Attach(handle, screen.Bounds); Rest(); }

        /// <summary>Taskbar height in page pixels, so the song name sits above it.</summary>
        public int TaskbarInset { get { using (var g = Graphics.FromHwnd(handle)) return (int)((screen.Bounds.Bottom - screen.WorkingArea.Bottom) * 96 / Math.Max(96, web.DeviceDpi)); } }

        public void Rest() { var run = Visible && !Desktop.Covered(screen.Bounds); if (run == running || !ready) return; running = run; Send("{\"k\":\"run\",\"on\":" + (run ? "true" : "false") + "}"); }
    }
}
