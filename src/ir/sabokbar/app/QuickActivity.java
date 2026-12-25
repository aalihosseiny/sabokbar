package ir.sabokbar.app;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** پنجره «برای چی خرج شد؟» که بدون باز شدن خود برنامه می‌آید. */
public class QuickActivity extends WebScreen {
  private final List<String> waiting = new ArrayList<>();

  @Override String page() { return "quick.html"; }
  @Override Object bridge() { return new Bridge(); }

  @Override protected void onCreate(Bundle state) {
    take(getIntent());
    super.onCreate(state);
    overridePendingTransition(0, 0);
  }
  @Override protected void onNewIntent(Intent i) {
    super.onNewIntent(i);
    take(i);
    event("more", "");
  }
  private void take(Intent i) {
    String body = i.getStringExtra("body");
    if (body == null) return;
    synchronized (waiting) { if (!waiting.contains(body)) waiting.add(body); }
    Notify.manager(this).cancel(Notify.id(body));
  }

  @Override public void onBackPressed() { finish(); }
  @Override protected void onStop() { super.onStop(); if (!isChangingConfigurations()) finish(); }
  @Override public void finish() { super.finish(); overridePendingTransition(0, 0); }
  /** پاسخ داده نشد: بی‌صدا در نوار اعلان می‌ماند. */
  @Override protected void onDestroy() {
    if (isFinishing()) synchronized (waiting) {
      for (String body : waiting) { BankSms x = BankSms.parse(body); if (x != null) Notify.bank(this, body, x, true); }
      waiting.clear();
    }
    super.onDestroy();
  }

  class Bridge extends Common {
    @JavascriptInterface public String waiting() { synchronized (waiting) { return new JSONArray(waiting).toString(); } }
    @JavascriptInterface public void answer(String body, String json) {
      try { Store.answer(QuickActivity.this, new JSONObject(json).put("body", body)); } catch (JSONException e) { return; }
      synchronized (waiting) { waiting.remove(body); }
      MainActivity.send("answers", "");
    }
    @JavascriptInterface public void close() { runOnUiThread(QuickActivity.this::finish); }
  }
}
