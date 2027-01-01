using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;

class DesktopBridge {
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extra);
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    struct StartupInfo {
        public int cb;
        public string reserved, desktop, title;
        public int x, y, xSize, ySize, xChars, yChars, fill, flags;
        public short show, reservedSize;
        public IntPtr reservedPtr, stdin, stdout, stderr;
    }
    [StructLayout(LayoutKind.Sequential)]
    struct ProcessInfo { public IntPtr process, thread; public int processId, threadId; }
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode, SetLastError = true)]
    static extern bool CreateProcess(string app, StringBuilder command, IntPtr pa, IntPtr ta,
        bool inherit, uint flags, IntPtr env, string directory, ref StartupInfo startup, out ProcessInfo process);
    [DllImport("kernel32.dll")] static extern uint WaitForSingleObject(IntPtr handle, uint timeout);
    [DllImport("kernel32.dll")] static extern bool GetExitCodeProcess(IntPtr handle, out uint code);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr handle);

    static int LaunchConsole(string python, string runner, string directory) {
        StartupInfo startup = new StartupInfo();
        startup.cb = Marshal.SizeOf(typeof(StartupInfo));
        ProcessInfo process;
        StringBuilder command = new StringBuilder("\"" + python + "\" \"" + runner + "\"");
        if (!CreateProcess(python, command, IntPtr.Zero, IntPtr.Zero, false, 0x10, IntPtr.Zero,
                directory, ref startup, out process))
            throw new System.ComponentModel.Win32Exception(Marshal.GetLastWin32Error());
        try {
            WaitForSingleObject(process.process, 0xffffffff);
            uint code;
            if (!GetExitCodeProcess(process.process, out code)) return 1;
            return (int)code;
        } finally { CloseHandle(process.thread); CloseHandle(process.process); }
    }

    static void PointAt(string sx, string sy) {
        int x = Int32.Parse(sx), y = Int32.Parse(sy);
        Rectangle bounds = Screen.PrimaryScreen.Bounds;
        if (x < 0 || y < 0 || x >= bounds.Width || y >= bounds.Height) throw new ArgumentException("Point outside primary screen.");
        Cursor.Position = new Point(bounds.X + x, bounds.Y + y);
    }
    static string EscapeKeys(string text) {
        if (text.Length > 1000) throw new ArgumentException("Text too long.");
        StringBuilder b = new StringBuilder();
        foreach (char c in text) {
            if (c < 32 || c > 126) throw new ArgumentException("Only printable ASCII is supported.");
            if ("+^%~(){}[]".IndexOf(c) >= 0) b.Append('{').Append(c).Append('}');
            else b.Append(c);
        }
        return b.ToString();
    }
    [STAThread]
    static int Main(string[] args) {
        try {
            SetProcessDPIAware();
            if (args.Length == 0) throw new ArgumentException("Missing action.");
            switch (args[0]) {
                case "freefall":
                    return LaunchConsole(args[1], args[2], args[3]);
                case "size":
                    Rectangle b = Screen.PrimaryScreen.Bounds;
                    Console.Write("{\"width\":" + b.Width + ",\"height\":" + b.Height + "}");
                    break;
                case "click":
                    PointAt(args[1], args[2]);
                    mouse_event(2, 0, 0, 0, UIntPtr.Zero);
                    mouse_event(4, 0, 0, 0, UIntPtr.Zero);
                    break;
                case "scroll":
                    PointAt(args[1], args[2]);
                    if (args[3] != "up" && args[3] != "down") throw new ArgumentException("Invalid direction.");
                    uint amount = args[3] == "up" ? 360u : unchecked((uint)(-360));
                    mouse_event(0x0800, 0, 0, amount, UIntPtr.Zero);
                    break;
                case "type":
                    string text = Encoding.UTF8.GetString(Convert.FromBase64String(args[1]));
                    SendKeys.SendWait(EscapeKeys(text));
                    break;
                case "key":
                    string key = args[1];
                    if (key != "Enter" && key != "Tab" && key != "Escape" && key != "Up" &&
                        key != "Down" && key != "Left" && key != "Right") throw new ArgumentException("Unsupported key.");
                    SendKeys.SendWait("{" + key.ToUpperInvariant() + "}");
                    break;
                default: throw new ArgumentException("Unknown action.");
            }
            return 0;
        } catch (Exception e) {
            Console.Error.WriteLine(e.Message);
            return 1;
        }
    }
}
