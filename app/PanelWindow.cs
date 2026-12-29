using System;
using System.Collections.Generic;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace LyricWall
{
    /// <summary>The settings window. Closing it only hides it; the wallpaper keeps running.</summary>
    class PanelWindow : Form
    {
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(21, 16, 31) };
        readonly JavaScriptSerializer json = new JavaScriptSerializer(); bool ready; public bool Quitting;
        public event Action<string, object> Changed; public event Action<string> Command;

        public PanelWindow(Icon icon)
        {
            Text = "LyricWall"; Icon = icon; BackColor = web.DefaultBackgroundColor; AutoScaleMode = AutoScaleMode.None; StartPosition = FormStartPosition.CenterScreen; Controls.Add(web);
            var k = DeviceDpi / 96f; var area = Screen.PrimaryScreen.WorkingArea;
            ClientSize = new Size((int)Math.Min(1120 * k, area.Width * .92f), (int)Math.Min(780 * k, area.Height * .88f)); MinimumSize = new Size((int)Math.Min(760 * k, area.Width * .9f), (int)Math.Min(480 * k, area.Height * .8f));
            var dark = 1; try { DwmSetWindowAttribute(Handle, 20, ref dark, 4); } catch { }
        }

        public async Task Start(CoreWebView2Environment env, string folder)
        {
            await web.EnsureCoreWebView2Async(env); var c = web.CoreWebView2;
            c.Settings.AreDefaultContextMenusEnabled = c.Settings.AreDevToolsEnabled = c.Settings.IsStatusBarEnabled = c.Settings.IsZoomControlEnabled = false;
            c.SetVirtualHostNameToFolderMapping("lyricwall.example", folder, CoreWebView2HostResourceAccessKind.Allow);
            c.SetVirtualHostNameToFolderMapping("lyricwall-pictures.example", Pictures.Folder, CoreWebView2HostResourceAccessKind.Allow);
            c.WebMessageReceived += (_, e) =>
            {
                try
                {
                    if (!(json.DeserializeObject(e.WebMessageAsJson) is IDictionary<string, object> m)) return;
                    if (m["k"] as string == "set") Changed?.Invoke(m["key"] as string, m["value"]);
                    else { var name = m["name"] as string; if (name == "ready") ready = true; Command?.Invoke(name); }
                }
                catch (Exception x) { Log.Write("panel: " + x.Message); }
            };
            c.ProcessFailed += (_, e) => { if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) { ready = false; c.Reload(); } };
            await WallpaperWindow.Fresh(c); c.Navigate("https://lyricwall.example/panel.html");
        }
        public void Send(string state) { if (ready && !IsDisposed) web.CoreWebView2.PostWebMessageAsJson(state); }
        public void Open() { Show(); if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Activate(); }
        protected override void OnFormClosing(FormClosingEventArgs e) { if (!Quitting && e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; Hide(); } base.OnFormClosing(e); }
        [DllImport("dwmapi")] static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int size);
    }
}
