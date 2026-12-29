using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;

namespace LyricWall
{
    /// <summary>Places a window between the Windows wallpaper and the desktop icons.</summary>
    static class Desktop
    {
        public static bool Attach(IntPtr hwnd, Rectangle screen)
        {
            var progman = FindWindow("Progman", null); if (progman == IntPtr.Zero) return false;
            // Asks Explorer to give the wallpaper its own window behind the icons.
            SendMessageTimeout(progman, 0x052C, new IntPtr(0xD), new IntPtr(1), 0, 1000, out _);

            // Windows 11 24H2 and later keep icons and wallpaper together inside Progman.
            var raised = (GetWindowLongPtr(progman, GWL_EXSTYLE).ToInt64() & WS_EX_NOREDIRECTIONBITMAP) != 0;
            IntPtr parent = IntPtr.Zero, icons = IntPtr.Zero, back = IntPtr.Zero;
            EnumWindows((top, _) =>
            {
                var view = FindWindowEx(top, IntPtr.Zero, "SHELLDLL_DefView", null);
                if (view != IntPtr.Zero) { icons = view; parent = FindWindowEx(IntPtr.Zero, top, "WorkerW", null); }
                return true;
            }, IntPtr.Zero);
            if (raised) { parent = progman; back = FindWindowEx(progman, IntPtr.Zero, "WorkerW", null); if (icons == IntPtr.Zero) return false; }
            if (parent == IntPtr.Zero) parent = progman;

            var style = GetWindowLongPtr(hwnd, GWL_STYLE).ToInt64();
            SetWindowLongPtr(hwnd, GWL_STYLE, new IntPtr((style & ~WS_POPUP) | WS_CHILD));
            if (raised)
            {
                SetWindowLongPtr(hwnd, GWL_EXSTYLE, new IntPtr(GetWindowLongPtr(hwnd, GWL_EXSTYLE).ToInt64() | WS_EX_LAYERED));
                SetLayeredWindowAttributes(hwnd, 0, 255, 2);
            }
            SetParent(hwnd, parent);
            if (GetAncestor(hwnd, 1) != parent) return false;

            var p = new[] { new POINT { X = screen.X, Y = screen.Y } };
            MapWindowPoints(IntPtr.Zero, parent, p, 1);
            SetWindowPos(hwnd, raised ? icons : IntPtr.Zero, p[0].X, p[0].Y, screen.Width, screen.Height, SWP_NOACTIVATE);
            if (raised && back != IntPtr.Zero) SetWindowPos(back, new IntPtr(1), 0, 0, 0, 0, SWP_NOACTIVATE | SWP_NOMOVE | SWP_NOSIZE);
            return true;
        }

        public static bool Alive(IntPtr h) => IsWindow(h);

        /// <summary>True when a maximised or full-screen window hides this monitor's desktop.</summary>
        public static bool Covered(Rectangle screen)
        {
            var w = GetForegroundWindow(); if (w == IntPtr.Zero || IsIconic(w)) return false;
            var name = new StringBuilder(64); GetClassName(w, name, 64);
            switch (name.ToString()) { case "Progman": case "WorkerW": case "Shell_TrayWnd": return false; }
            if (!GetWindowRect(w, out var r)) return false;
            var hit = Rectangle.Intersect(screen, Rectangle.FromLTRB(r.L, r.T, r.R, r.B));
            return hit.Width >= screen.Width * .98 && hit.Height >= screen.Height * .9 && (IsZoomed(w) || hit.Height >= screen.Height);
        }

        const int GWL_STYLE = -16, GWL_EXSTYLE = -20;
        const long WS_CHILD = 0x40000000, WS_POPUP = 0x80000000, WS_EX_LAYERED = 0x80000, WS_EX_NOREDIRECTIONBITMAP = 0x200000;
        const uint SWP_NOSIZE = 1, SWP_NOMOVE = 2, SWP_NOACTIVATE = 0x10;
        struct POINT { public int X, Y; }
        struct RECT { public int L, T, R, B; }
        delegate bool EnumProc(IntPtr h, IntPtr l);
        [DllImport("user32", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string c, string t);
        [DllImport("user32", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr p, IntPtr after, string c, string t);
        [DllImport("user32", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
        [DllImport("user32")] static extern bool EnumWindows(EnumProc f, IntPtr l);
        [DllImport("user32", CharSet = CharSet.Unicode)] static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, IntPtr l, uint f, uint ms, out IntPtr r);
        [DllImport("user32", EntryPoint = "GetWindowLongPtrW")] static extern IntPtr GetWindowLongPtr(IntPtr h, int i);
        [DllImport("user32", EntryPoint = "SetWindowLongPtrW")] static extern IntPtr SetWindowLongPtr(IntPtr h, int i, IntPtr v);
        [DllImport("user32")] static extern bool SetLayeredWindowAttributes(IntPtr h, uint key, byte a, uint f);
        [DllImport("user32")] static extern IntPtr SetParent(IntPtr h, IntPtr p);
        [DllImport("user32")] static extern IntPtr GetAncestor(IntPtr h, uint f);
        [DllImport("user32")] static extern int MapWindowPoints(IntPtr a, IntPtr b, [In, Out] POINT[] p, uint n);
        [DllImport("user32")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int w, int hh, uint f);
        [DllImport("user32")] static extern bool IsWindow(IntPtr h);
        [DllImport("user32")] static extern bool IsIconic(IntPtr h);
        [DllImport("user32")] static extern bool IsZoomed(IntPtr h);
        [DllImport("user32")] static extern IntPtr GetForegroundWindow();
        [DllImport("user32")] static extern bool GetWindowRect(IntPtr h, out RECT r);
    }
}
