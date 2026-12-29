using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Turner's Row")]
[assembly: AssemblyProduct("Turner's Row")]
[assembly: AssemblyVersion("1.4.0.0")]

static class Program {
    public static readonly string Dir = AppDomain.CurrentDomain.BaseDirectory;

    [STAThread]
    static void Main() {
        Application.EnableVisualStyles();
        foreach (string f in new[] { "game\\index.html", "Microsoft.Web.WebView2.Core.dll", "Microsoft.Web.WebView2.WinForms.dll", "WebView2Loader.dll" })
            if (!File.Exists(Path.Combine(Dir, f))) {
                MessageBox.Show("Some game files are missing. Right-click the zip file, choose Extract All, then open Turner's Row from the extracted folder.", "Turner's Row");
                return;
            }
        Run();
    }

    [MethodImpl(MethodImplOptions.NoInlining)]
    static void Run() { Application.Run(new GameWindow()); }
}

class GameWindow : Form {
    const string Home = "https://turnersrow.example/";
    readonly WebView2 web = new WebView2();
    bool full; FormWindowState before;

    public GameWindow() {
        Text = "Turner's Row";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = web.DefaultBackgroundColor = Color.FromArgb(0x24, 0x57, 0x4f);
        AutoScaleMode = AutoScaleMode.None;
        Rectangle a = Screen.PrimaryScreen.WorkingArea;
        Size = new Size(a.Width * 85 / 100, a.Height * 88 / 100);
        MinimumSize = new Size(Math.Min(420, a.Width), Math.Min(560, a.Height));
        StartPosition = FormStartPosition.CenterScreen;
        web.Dock = DockStyle.Fill;
        web.KeyDown += delegate(object s, KeyEventArgs e) { if (e.KeyCode == Keys.F11) { e.Handled = true; ToggleFull(); } };
        Controls.Add(web);
        Load += Start;
    }

    async void Start(object sender, EventArgs e) {
        try {
            string save = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TurnersRow");
            await web.EnsureCoreWebView2Async(await CoreWebView2Environment.CreateAsync(null, save));
            CoreWebView2 c = web.CoreWebView2;
            c.Settings.AreDefaultContextMenusEnabled = false;
            c.Settings.AreDevToolsEnabled = false;
            c.Settings.AreBrowserAcceleratorKeysEnabled = false;
            c.Settings.IsStatusBarEnabled = false;
            c.Settings.IsZoomControlEnabled = false;
            c.Settings.IsPinchZoomEnabled = false;
            c.SetVirtualHostNameToFolderMapping("turnersrow.example", Path.Combine(Program.Dir, "game"), CoreWebView2HostResourceAccessKind.Deny);
            c.NavigationStarting += delegate(object s, CoreWebView2NavigationStartingEventArgs n) { if (!n.Uri.StartsWith(Home)) n.Cancel = true; };
            c.NewWindowRequested += delegate(object s, CoreWebView2NewWindowRequestedEventArgs n) { n.Handled = true; };
            c.Navigate(Home + "index.html");
            web.Focus();
        } catch (Exception x) {
            /* no WebView2 on this PC: play in the normal browser instead */
            MessageBox.Show("The game window could not start, so the game will open in your browser instead.\n\n" + x.Message, "Turner's Row");
            Process.Start(Path.Combine(Program.Dir, "game", "index.html"));
            Close();
        }
    }

    void ToggleFull() {
        full = !full;
        if (full) { before = WindowState; WindowState = FormWindowState.Normal; FormBorderStyle = FormBorderStyle.None; WindowState = FormWindowState.Maximized; }
        else { FormBorderStyle = FormBorderStyle.Sizable; WindowState = before; }
    }
}
