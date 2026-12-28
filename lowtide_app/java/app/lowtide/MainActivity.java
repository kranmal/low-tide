package app.lowtide;

import android.app.Activity;
import android.content.SharedPreferences;
import android.graphics.Insets;
import android.os.Bundle;
import android.os.VibrationAttributes;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Map;

/** Shows the game, which is bundled in assets. Nothing is loaded from the internet: the app has no permission for it. */
public class MainActivity extends Activity {
  // ".invalid" can never be a real site, so nothing outside the app can answer for it.
  private static final String HOST = "lowtide.invalid", HOME = "https://" + HOST + "/index.html";
  private static final Map<String, String> TYPES = Map.of("html", "text/html", "js", "text/javascript", "css", "text/css", "woff2", "font/woff2");
  private WebView web;
  private SharedPreferences store;
  private Vibrator vibrator;
  private volatile String insets = "0,0";
  private boolean backTaken;
  private final OnBackInvokedCallback closeDialog = () -> web.evaluateJavascript("document.querySelector('dialog[open]')?.close()", null);

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    // Tests keep their own saves, so an automatic game never touches a real streak.
    boolean test = "test".equals(getIntent().getStringExtra("store"));
    store = getSharedPreferences(test ? "test" : "game", MODE_PRIVATE);
    vibrator = getSystemService(Vibrator.class);
    WebView.setWebContentsDebuggingEnabled(test);
    if (test) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    getWindow().setDecorFitsSystemWindows(false);
    show();
    WindowInsetsController bars = getWindow().getInsetsController();
    if (bars != null) bars.setSystemBarsAppearance(0, WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
  }

  private void show() {
    web = new WebView(this);
    web.setBackgroundColor(0xff2b2a27);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setVerticalScrollBarEnabled(false);
    web.setHapticFeedbackEnabled(false);
    web.setOnLongClickListener(v -> true);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setMediaPlaybackRequiresUserGesture(false);
    // Larger text is followed as far as one screen has room for.
    s.setTextZoom(Math.round(100 * Math.min(1.15f, getResources().getConfiguration().fontScale)));
    web.addJavascriptInterface(new Phone(), "Phone");
    web.setWebViewClient(new Client());
    web.setOnApplyWindowInsetsListener((v, all) -> {
      Insets i = all.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
      float d = getResources().getDisplayMetrics().density;
      insets = i.top / d + "," + i.bottom / d;
      web.evaluateJavascript("window.fitEdges?.()", null);
      return WindowInsets.CONSUMED;
    });
    setContentView(web);
    web.loadUrl(HOME);
  }

  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  /** Back closes an open panel; otherwise Android handles it and goes home. */
  private void takeBack(boolean take) {
    if (take == backTaken) return;
    backTaken = take;
    OnBackInvokedDispatcher d = getOnBackInvokedDispatcher();
    if (take) d.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, closeDialog); else d.unregisterOnBackInvokedCallback(closeDialog);
  }

  private class Client extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      String path = r.getUrl().getPath(), name = path == null ? "" : path.substring(path.lastIndexOf('/') + 1), type = TYPES.get(name.substring(name.lastIndexOf('.') + 1));
      if (HOST.equals(r.getUrl().getHost()) && type != null) try {
        return new WebResourceResponse(type, type.startsWith("text") ? "utf-8" : null, getAssets().open(name));
      } catch (IOException e) { /* not one of the game's files */ }
      return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", Map.of(), new ByteArrayInputStream(new byte[0]));
    }
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
    // Android may stop the page's process to free memory. The game in progress is saved, so open it again.
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      if (v == web) { takeBack(false); v.destroy(); show(); }
      return true;
    }
  }

  /** What the game's page can ask of the phone. Called off the main thread. */
  private class Phone {
    @JavascriptInterface public String load() { return store.getString("save", "{}"); }
    @JavascriptInterface public void save(String json) { store.edit().putString("save", json).apply(); }
    @JavascriptInterface public String insets() { return insets; }
    @JavascriptInterface public void dialog(boolean open) { runOnUiThread(() -> takeBack(open)); }
    /** Milliseconds on, off, on and so on. A single short one is a crisp tick, as other apps make. */
    @JavascriptInterface public void buzz(String pattern) {
      if (vibrator == null || !vibrator.hasVibrator()) return;
      String[] p = pattern.split(",");
      VibrationEffect e;
      try {
        int first = Integer.parseInt(p[0].trim());
        if (p.length == 1 && first <= 10) e = VibrationEffect.createPredefined(first < 8 ? VibrationEffect.EFFECT_TICK : VibrationEffect.EFFECT_CLICK);
        else {
          long[] t = new long[Math.min(p.length, 20) + 1];
          for (int i = 1; i < t.length; i++) t[i] = Math.max(0, Math.min(400, Integer.parseInt(p[i - 1].trim())));
          e = VibrationEffect.createWaveform(t, -1);
        }
      } catch (NumberFormatException x) { return; }
      vibrator.vibrate(e, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_TOUCH));
    }
  }
}
