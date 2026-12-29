package com.turnersrow.game;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.IOException;

/** Shows the game full screen. Every file comes from inside the app, so it needs no internet permission. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        /* a phone held sideways is too short for the lathe and its controls; tablets may rotate */
        if (getResources().getConfiguration().smallestScreenWidthDp < 600) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(0xff24574f);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setLongClickable(true);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        s.setSupportZoom(false);
        s.setUseWideViewPort(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new Client(this));
        setContentView(web);
        hideBars();
        checkEngine();
        web.loadUrl("https://" + HOST + "/index.html");
    }

    /* static on purpose: the Android 34 dex tool cannot read inner classes from recent JDKs */
    private static final class Client extends WebViewClient {
        private final MainActivity app;
        Client(MainActivity a) { app = a; }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String p = u.getPath();
            if (HOST.equals(u.getHost()) && p != null && p.length() > 1) {
                try {
                    String type = type(p);
                    return new WebResourceResponse(type, type.startsWith("text/") ? "utf-8" : null, app.getAssets().open("game" + p));
                } catch (IOException e) { /* answered below */ }
            }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", null, new ByteArrayInputStream(new byte[0]));
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
        /* Android may close the page's process to free memory. The game is saved, so start it again. */
        @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            if (app.web != null) { app.web.destroy(); app.web = null; }
            app.recreate();
            return true;
        }
    }

    private static String type(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "text/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "text/plain";
    }

    private void checkEngine() {
        if (Build.VERSION.SDK_INT < 26) return;
        try {
            PackageInfo i = WebView.getCurrentWebViewPackage();
            if (i != null && Integer.parseInt(i.versionName.split("\\.")[0]) < 108)
                Toast.makeText(this, "If the game looks wrong, update Android System WebView and Chrome in the Play Store.", Toast.LENGTH_LONG).show();
        } catch (RuntimeException e) { /* unknown version name */ }
    }

    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getDecorView().getWindowInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean focus) { super.onWindowFocusChanged(focus); if (focus) hideBars(); }
    @Override protected void onPause() { if (web != null) web.onPause(); super.onPause(); }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() { if (web != null) { web.destroy(); web = null; } super.onDestroy(); }

    /* Back closes an open window in the game, otherwise it leaves the app */
    @Override public void onBackPressed() {
        if (web == null) { finish(); return; }
        web.evaluateJavascript("(function(){var m=document.getElementById('modal');if(!m||m.hidden)return 0;dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));return 1})()",
            r -> { if (!"1".equals(r)) moveTaskToBack(true); });
    }
}
