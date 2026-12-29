"""Builds dist/TurnersRow-Web.zip, dist/TurnersRow-Windows.zip and dist/TurnersRow.apk.

python packaging/build.py TOOLS      (needs Pillow, a JDK and Windows)

TOOLS is a folder holding three unzipped downloads:
  bt/  Android build-tools 34     pf/  Android platform 34     wv/  the Microsoft.Web.WebView2 NuGet package
Raise versionCode in android/AndroidManifest.xml before sending out an update.
"""
import os, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent; ROOT = HERE.parent; DIST = ROOT / 'dist'
TOOLS = Path(sys.argv[1]).resolve(); BT = TOOLS / 'bt/android-14'; PF = TOOLS / 'pf/android-34/android.jar'; WV = TOOLS / 'wv'
GAME = ['index.html', 'css', 'js', 'lib', 'fonts']
def run(*a, **k): subprocess.run([str(x) for x in a], check=True, **k)

def jdk():
    out = subprocess.run(['java', '-XshowSettings:properties', '-version'], capture_output=True, text=True).stderr
    return Path(next(l.split('=', 1)[1].strip() for l in out.splitlines() if l.strip().startswith('java.home'))) / 'bin'

def icon(size, pad=0.0, back=True):
    """the gold spindle from the page icon"""
    S = size * 4; im = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im); k = S * (1 - 2 * pad) / 32; o = S * pad
    if back: d.rounded_rectangle((0, 0, S - 1, S - 1), 7 * S / 32, fill='#24574f')
    curves = [((12, 27), (10, 22), (14, 20), (14, 16)), ((14, 16), (14, 12), (11, 12), (11, 8)), ((21, 8), (21, 12), (18, 12), (18, 16)), ((18, 16), (18, 20), (22, 22), (20, 27))]
    pts = [tuple(o + k * ((1-t)**3*a[i] + 3*(1-t)**2*t*b[i] + 3*(1-t)*t*t*c[i] + t**3*e[i]) for i in (0, 1)) for a, b, c, e in curves for t in (n / 24 for n in range(25))]
    d.polygon(pts, fill='#f4bf1d'); return im.resize((size, size), Image.LANCZOS)

def copy_game(to):
    to.mkdir(parents=True)
    for g in GAME: (shutil.copytree if (ROOT / g).is_dir() else shutil.copy2)(ROOT / g, to / g)

def web(tmp):
    """for itch.io, CrazyGames and other sites: index.html sits at the top of the zip"""
    out = tmp / 'web'; copy_game(out)
    with zipfile.ZipFile(DIST / 'TurnersRow-Web.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(out.rglob('*')):
            if f.is_file(): z.write(f, f.relative_to(out).as_posix())

def windows(tmp):
    out = tmp / "Turner's Row"; copy_game(out / 'game'); src = HERE / 'windows'
    icon(256).save(tmp / 'app.ico', sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
    lib = WV / 'lib/net462'; dlls = [lib / 'Microsoft.Web.WebView2.Core.dll', lib / 'Microsoft.Web.WebView2.WinForms.dll']
    run(Path(os.environ['WINDIR']) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe', '/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/warnaserror+',
        f"/out:{out / 'TurnersRow.exe'}", f"/win32icon:{tmp / 'app.ico'}", f"/win32manifest:{src / 'app.manifest'}", *[f'/r:{x}' for x in dlls], src / 'Program.cs')
    (out / 'TurnersRow.exe').rename(out / "Turner's Row.exe"); shutil.copy2(src / 'app.config', out / "Turner's Row.exe.config")
    for x in dlls + [WV / 'runtimes/win-x64/native/WebView2Loader.dll', src / 'How to play.txt']: shutil.copy2(x, out)
    shutil.copy2(WV / 'LICENSE.txt', out / 'WebView2-LICENSE.txt')
    with zipfile.ZipFile(DIST / 'TurnersRow-Windows.zip', 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(out.rglob('*')):
            if f.is_file(): z.write(f, f.relative_to(tmp).as_posix())

def android(tmp):
    J = jdk(); src = HERE / 'android'; res = tmp / 'res'; shutil.copytree(src / 'res', res); copy_game(tmp / 'assets/game')
    for n, s in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
        d = res / f'mipmap-{n}'; d.mkdir(); icon(int(48 * s)).save(d / 'icon.png'); icon(int(108 * s), 0.2, False).save(d / 'icon_fg.png')
    run(BT / 'aapt2.exe', 'compile', '--dir', res, '-o', tmp / 'res.zip')
    run(BT / 'aapt2.exe', 'link', '-o', tmp / 'a.apk', '-I', PF, '--manifest', src / 'AndroidManifest.xml', '-A', tmp / 'assets', tmp / 'res.zip')
    java = list((src / 'src').rglob('*.java')); cls = tmp / 'cls'; cls.mkdir()
    run(J / 'javac.exe', '--release', '11', '-Xlint:-options', '-cp', PF, '-d', cls, *java)
    run(J / 'java.exe', '-cp', BT / 'lib/d8.jar', 'com.android.tools.r8.D8', '--release', '--min-api', '24', '--lib', PF, '--output', tmp, *cls.rglob('*.class'))
    with zipfile.ZipFile(tmp / 'a.apk', 'a', zipfile.ZIP_DEFLATED) as z: z.write(tmp / 'classes.dex', 'classes.dex')
    run(BT / 'zipalign.exe', '-f', '-p', '4', tmp / 'a.apk', tmp / 'b.apk')
    # Signing keys never live in this repository. GitHub Actions passes them in from encrypted secrets.
    env = os.environ
    if not Path(env.get('ANDROID_KEYSTORE_PATH', '')).is_file() or not env.get('ANDROID_KEYSTORE_PASSWORD'):
        shutil.copy2(tmp / 'b.apk', DIST / 'TurnersRow-unsigned.apk'); print('No signing key here, so the APK is unsigned. The GitHub workflow makes the signed one.'); return
    new = ['--ks', env['ANDROID_KEYSTORE_PATH'], '--ks-pass', 'env:ANDROID_KEYSTORE_PASSWORD', '--ks-key-alias', 'game']; sign = new
    if env.get('ANDROID_OLD_KEYSTORE_PATH'): # proves to phones that the new key replaced the first one, so updates keep a player's progress
        sign = ['--ks', env['ANDROID_OLD_KEYSTORE_PATH'], '--ks-pass', 'env:ANDROID_OLD_KEYSTORE_PASSWORD', '--ks-key-alias', 'game', '--next-signer', *new, '--lineage', env['ANDROID_LINEAGE_PATH'], '--rotation-min-sdk-version', '28']
    run(J / 'java.exe', '-jar', BT / 'lib/apksigner.jar', 'sign', '--v4-signing-enabled', 'false', *sign, '--out', DIST / 'TurnersRow.apk', tmp / 'b.apk')

DIST.mkdir(exist_ok=True)
for f in (web, windows, android):
    with tempfile.TemporaryDirectory() as t: f(Path(t))
    print(f.__name__, 'built')
