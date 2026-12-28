package com.supercarlos.buddies;

import android.app.Activity;
import android.app.DownloadManager;
import android.app.UiModeManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.Settings;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.core.content.FileProvider;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;

public class MainActivity extends Activity {
    private WebView web;
    private long downloadId = -1;
    private File pendingApk = null;
    private volatile String updateStatus = "";
    private BroadcastReceiver downloadReceiver;

    /** Exposed to the game's JavaScript as window.Android */
    public class Bridge {
        @JavascriptInterface public void exitGame() { runOnUiThread(() -> { finishAndRemoveTask(); System.exit(0); }); }
        @JavascriptInterface public boolean isTV() { return isTvDevice(); }
        @JavascriptInterface public int getVersionCode() {
            try { return (int) getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; }
        }
        @JavascriptInterface public String getVersionName() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "?"; }
        }
        @JavascriptInterface public void downloadUpdate(String url) { runOnUiThread(() -> startDownload(url)); }
        @JavascriptInterface public String updateStatus() { return updateStatus; }
    }

    private boolean isTvDevice() {
        UiModeManager ui = (UiModeManager) getSystemService(Context.UI_MODE_SERVICE);
        if (ui != null && ui.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION) return true;
        PackageManager pm = getPackageManager();
        return pm.hasSystemFeature(PackageManager.FEATURE_LEANBACK) || pm.hasSystemFeature("amazon.hardware.fire_tv")
                || !pm.hasSystemFeature(PackageManager.FEATURE_TOUCHSCREEN);
    }

    // ---------- self-update: download the APK from GitHub and open the installer ----------
    private void startDownload(String url) {
        try {
            File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            File out = new File(dir, "super-carlos-buddies.apk");
            if (out.exists()) out.delete();
            DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url + "?t=" + System.currentTimeMillis()));
            req.setTitle("Super Carlos Buddies update");
            req.setMimeType("application/vnd.android.package-archive");
            req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            req.setDestinationInExternalFilesDir(this, Environment.DIRECTORY_DOWNLOADS, "super-carlos-buddies.apk");
            downloadId = dm.enqueue(req);
            pendingApk = out;
            updateStatus = "DOWNLOADING THE UPDATE...";
        } catch (Exception e) {
            updateStatus = "DOWNLOAD FAILED: " + e.getMessage();
        }
    }

    private void onDownloadDone(long id) {
        if (id != downloadId) return;
        DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
        try (Cursor c = dm.query(new DownloadManager.Query().setFilterById(id))) {
            if (c != null && c.moveToFirst()) {
                int st = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                if (st != DownloadManager.STATUS_SUCCESSFUL) { updateStatus = "DOWNLOAD FAILED. CHECK YOUR INTERNET AND TRY AGAIN."; pendingApk = null; return; }
            }
        } catch (Exception ignored) { }
        installPending();
    }

    private void installPending() {
        if (pendingApk == null || !pendingApk.exists()) return;
        if (Build.VERSION.SDK_INT >= 26 && !getPackageManager().canRequestPackageInstalls()) {
            updateStatus = "ALLOW 'INSTALL UNKNOWN APPS' FOR SUPER CARLOS BUDDIES, THEN COME BACK.";
            startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName())));
            return; // onResume tries again
        }
        Uri uri = FileProvider.getUriForFile(this, getPackageName() + ".fileprovider", pendingApk);
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(uri, "application/vnd.android.package-archive");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        updateStatus = "OPENING THE INSTALLER...";
        pendingApk = null;
        startActivity(i);
    }

    @Override protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
        web = new WebView(this);
        web.setBackgroundColor(0xFF000000);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);                 // save slots + settings
        s.setMediaPlaybackRequiresUserGesture(false); // let game sound start right away (TV remotes)
        s.setAllowFileAccess(false);
        web.addJavascriptInterface(new Bridge(), "Android");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                return loader.shouldInterceptRequest(req.getUrl());
            }
            @Override public void onPageFinished(WebView view, String url) {
                view.evaluateJavascript("window.audioUnlock && audioUnlock()", null);
            }
        });
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        setContentView(web);
        web.requestFocus();
        web.loadUrl("https://appassets.androidplatform.net/assets/index.html");
        hideSystemUi();

        downloadReceiver = new BroadcastReceiver() {
            @Override public void onReceive(Context ctx, Intent intent) {
                onDownloadDone(intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1));
            }
        };
        IntentFilter f = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(downloadReceiver, f, Context.RECEIVER_EXPORTED);
        else registerReceiver(downloadReceiver, f);
    }

    private void hideSystemUi() {
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) { super.onWindowFocusChanged(hasFocus); if (hasFocus) hideSystemUi(); }

    /** Any remote / gamepad press also wakes up the sound (Fire TV). */
    @Override public boolean dispatchKeyEvent(KeyEvent e) {
        if (web == null) return super.dispatchKeyEvent(e);
        // Fire TV remote: Fast Forward = jump (A), Play/Pause = run / throw (B), Rewind = run too
        String btn = null;
        switch (e.getKeyCode()) {
            case KeyEvent.KEYCODE_MEDIA_FAST_FORWARD: btn = "a"; break;
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
            case KeyEvent.KEYCODE_MEDIA_PLAY:
            case KeyEvent.KEYCODE_MEDIA_PAUSE:
            case KeyEvent.KEYCODE_MEDIA_REWIND: btn = "b"; break;
        }
        if (btn != null) {
            boolean down = e.getAction() == KeyEvent.ACTION_DOWN;
            if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() > 0) return true;
            web.evaluateJavascript("window.remoteKey && remoteKey('" + btn + "'," + down + ")", null);
            return true; // don't let the media buttons do anything else
        }
        if (e.getAction() == KeyEvent.ACTION_UP) web.evaluateJavascript("window.audioUnlock && audioUnlock()", null);
        return super.dispatchKeyEvent(e);
    }

    /** Back button / TV remote BACK pauses the game (same as START) instead of quitting. */
    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() { web.evaluateJavascript("window.onAndroidBack && window.onAndroidBack()", null); }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() {
        super.onResume(); web.onResume(); hideSystemUi();
        if (pendingApk != null && (Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls())) installPending();
    }
    @Override protected void onDestroy() {
        try { unregisterReceiver(downloadReceiver); } catch (Exception ignored) { }
        if (web != null) web.destroy();
        super.onDestroy();
    }
}
