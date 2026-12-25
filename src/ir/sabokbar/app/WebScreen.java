package ir.sabokbar.app;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;
import org.json.JSONObject;

/** یک صفحه وب که فایل‌هایش داخل خود برنامه‌اند. هر دو صفحه یک نشانی دارند، پس داده‌هایشان مشترک است. */
abstract class WebScreen extends Activity {
  static final String HOST = "appassets.androidplatform.net";
  WebView web;
  private float top, bottom;
  private boolean ready;

  abstract String page();
  abstract Object bridge();

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.setBackgroundColor(Color.TRANSPARENT);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.addJavascriptInterface(bridge(), "SabokNative");
    web.setWebViewClient(new Client());
    FrameLayout root = new FrameLayout(this);
    root.addView(web, new FrameLayout.LayoutParams(-1, -1));
    setContentView(root);
    if (Build.VERSION.SDK_INT >= 30) getWindow().setDecorFitsSystemWindows(false);
    else root.setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
    root.setOnApplyWindowInsetsListener((v, in) -> { insets(v, in); return Build.VERSION.SDK_INT >= 30 ? WindowInsets.CONSUMED : in.consumeSystemWindowInsets(); });
    web.loadUrl("https://" + HOST + "/" + page());
  }

  /** فاصله از نوار بالا و پایین به CSS داده می‌شود؛ کیبورد خود صفحه را کوچک می‌کند. */
  @SuppressWarnings("deprecation")
  private void insets(View root, WindowInsets in) {
    int t, b, l, r, key;
    if (Build.VERSION.SDK_INT >= 30) {
      Insets bars = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
      t = bars.top; b = bars.bottom; l = bars.left; r = bars.right;
      key = in.getInsets(WindowInsets.Type.ime()).bottom;
    } else {
      t = in.getSystemWindowInsetTop(); b = in.getSystemWindowInsetBottom(); l = in.getSystemWindowInsetLeft(); r = in.getSystemWindowInsetRight();
      key = b > 150 * getResources().getDisplayMetrics().density ? b : 0;
    }
    root.setPadding(l, 0, r, key);
    float d = getResources().getDisplayMetrics().density;
    top = t / d;
    bottom = key > 0 ? 0 : b / d;
    pushInsets();
  }
  private void pushInsets() {
    if (ready) web.evaluateJavascript("document.documentElement.style.setProperty('--sat','" + top + "px');document.documentElement.style.setProperty('--sab','" + bottom + "px')", null);
  }

  void bars(boolean light) {
    if (Build.VERSION.SDK_INT >= 30) {
      int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
      WindowInsetsController c = getWindow().getInsetsController();
      if (c != null) c.setSystemBarsAppearance(light ? mask : 0, mask);
    } else {
      View v = getWindow().getDecorView();
      int f = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
      v.setSystemUiVisibility(light ? v.getSystemUiVisibility() | f : v.getSystemUiVisibility() & ~f);
    }
  }

  void event(String name, String data) {
    runOnUiThread(() -> { if (web != null) web.evaluateJavascript("window.nativeEvent&&nativeEvent(" + JSONObject.quote(name) + "," + JSONObject.quote(data) + ")", null); });
  }

  void open(Uri uri) {
    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (RuntimeException e) { /* برنامه‌ای برای این لینک نیست */ }
  }

  @Override protected void onDestroy() {
    if (web != null) { ((FrameLayout) web.getParent()).removeView(web); web.destroy(); web = null; }
    super.onDestroy();
  }

  /** بخش مشترک پل بین صفحه و گوشی */
  class Common {
    @JavascriptInterface public String config() { return Store.config(WebScreen.this).toString(); }
    @JavascriptInterface public void theme(boolean light, String color) {
      runOnUiThread(() -> { bars(light); background(light, color); });
    }
    @JavascriptInterface public void haptic(String kind) {
      int type = kind.equals("ok") && Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.CONFIRM : kind.equals("bad") && Build.VERSION.SDK_INT >= 30 ? HapticFeedbackConstants.REJECT : HapticFeedbackConstants.VIRTUAL_KEY;
      runOnUiThread(() -> { if (web != null) web.performHapticFeedback(type); });
    }
  }
  void background(boolean light, String color) { }

  private static final Map<String, String> TYPES = new HashMap<>();
  static {
    TYPES.put("html", "text/html"); TYPES.put("css", "text/css"); TYPES.put("js", "text/javascript"); TYPES.put("woff", "font/woff");
    TYPES.put("png", "image/png"); TYPES.put("webmanifest", "application/manifest+json");
  }

  private class Client extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
      Uri u = q.getUrl();
      if (!HOST.equals(u.getHost())) return null;
      String path = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
      String type = TYPES.get(path.substring(path.lastIndexOf('.') + 1));
      try {
        InputStream in = getAssets().open("www" + path);
        return new WebResourceResponse(type == null ? "application/octet-stream" : type, type != null && (type.startsWith("text") || type.contains("json")) ? "utf-8" : null, in);
      } catch (IOException e) {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<>(), new ByteArrayInputStream(new byte[0]));
      }
    }
    /** صفحه دیگری داخل برنامه باز نمی‌شود، چون به پیامک‌ها دسترسی پیدا می‌کرد. */
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
      if (HOST.equals(q.getUrl().getHost())) return false;
      String s = q.getUrl().getScheme();
      if (q.hasGesture() && ("https".equals(s) || "tel".equals(s) || "sms".equals(s))) open(q.getUrl());
      return true;
    }
    @Override public void onPageCommitVisible(WebView v, String url) { ready = true; pushInsets(); }
    @Override public void onPageFinished(WebView v, String url) { ready = true; pushInsets(); loaded(); }
  }
  void loaded() { }
}
