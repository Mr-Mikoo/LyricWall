using System;
using System.IO;
using System.Web.Script.Serialization;
using Microsoft.Win32;

namespace LyricWall
{
    public class Settings
    {
        public string Style { get; set; } = "auto";
        public double Offset { get; set; }
        public bool AllMonitors { get; set; } = true;
        public bool Browsers { get; set; } = true;
        public bool Mix { get; set; }
        /// <summary>Looks that "Match the song" may use; empty means all.</summary>
        public string[] Pool { get; set; } = new string[0];
        /// <summary>The speech model used for listening: small, base or none.</summary>
        public string Ears { get; set; } = "";
        /// <summary>Write down what is sung when nobody else has.</summary>
        public bool Write { get; set; } = true;
        /// <summary>The character beside the lyrics: auto, a built-in name, or own:file.</summary>
        public string Girl { get; set; } = "auto";
        public string Side { get; set; } = "right";
        public string Car { get; set; } = "auto";
        public string Paint { get; set; } = "real";
        public string Way { get; set; } = "right";
        public int Looks { get; set; } // how many looks existed when this was saved
        public double Size { get; set; } = 1;
        public double Beat { get; set; } = 1;
        public double Dim { get; set; }
        public bool Particles { get; set; } = true;
        public bool Flash { get; set; } = true;
        public bool Info { get; set; } = true;
        public string Tint { get; set; } = "";
        /// <summary>Timing corrections for single songs, mostly videos with a long intro.</summary>
        public System.Collections.Generic.Dictionary<string, double> SongOffsets { get; set; } = new System.Collections.Generic.Dictionary<string, double>();
        public bool Welcomed { get; set; }

        public static readonly string Folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "LyricWall");
        static string FilePath => Path.Combine(Folder, "settings.json");
        public static Settings Load() { try { return Upgrade(new JavaScriptSerializer().Deserialize<Settings>(File.ReadAllText(FilePath)) ?? new Settings()); } catch { return Upgrade(new Settings()); } }
        // A saved mix lists the looks to use, so looks added by an update have to be added to it.
        public static Settings Upgrade(Settings s)
        {
            string added = (s.Looks < 42 ? "aura slash circle mecha eclipse storm torii comet sea sumi skyline snowland deep ending karaoke eyecatch idol shoujo magical vhs " : "") + (s.Looks < 52 ? "mcday mcnight mccherry mccave mcnether mcend mcsign mctoast mcenchant mcsplash " : "") + (s.Looks < 80 ? "girlsky girlnight girlrain girldream girlecho girlmoon girlrose girlcyber girlmeadow girlmanga girlposter girlduo girlmag girlcover aurora galaxy fireworks lanterns train koi papercut kaleido glass windows receipt typewriter terminal ledboard " : "") + (s.Looks < 84 ? "girlwoods girlblossom girlbeach girlstreet " : "") + (s.Looks < 94 ? "carnight cartunnel carcoast cartokyo cardawn cargarage carsmoke carposter carblue cartach" : "");
            if (added != "" && s.Pool != null && s.Pool.Length > 0) s.Pool = System.Linq.Enumerable.ToArray(System.Linq.Enumerable.Union(s.Pool, added.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries)));
            s.Looks = 94; return s;
        }
        public void Save() { try { Directory.CreateDirectory(Folder); File.WriteAllText(FilePath, new JavaScriptSerializer().Serialize(this)); } catch (Exception e) { Log.Write("settings: " + e.Message); } }

        const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
        public static bool StartsWithWindows
        {
            get { using (var k = Registry.CurrentUser.OpenSubKey(RunKey)) return k?.GetValue("LyricWall") != null; }
            set { using (var k = Registry.CurrentUser.CreateSubKey(RunKey)) if (value) k.SetValue("LyricWall", "\"" + System.Windows.Forms.Application.ExecutablePath + "\" --quiet"); else k.DeleteValue("LyricWall", false); }
        }
    }

    static class Log
    {
        static readonly object gate = new object(); static string last;
        public static void Write(string s)
        {
            lock (gate) try
                {
                    if (s == last) return; last = s; Directory.CreateDirectory(Settings.Folder);
                    var f = Path.Combine(Settings.Folder, "log.txt"); if (File.Exists(f) && new FileInfo(f).Length > 200000) File.Delete(f);
                    File.AppendAllText(f, DateTime.Now.ToString("s") + " " + s + Environment.NewLine);
                }
                catch { }
        }
    }
}
