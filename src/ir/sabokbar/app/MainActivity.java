package ir.sabokbar.app;

import android.Manifest;
import android.app.NotificationManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.provider.Settings;
import android.provider.Telephony;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import java.io.IOException;
import java.io.OutputStream;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends WebScreen {
  private static final int SMS = 1, NOTE = 2, SAVE = 3, PICK = 4;
  private static MainActivity shown;
  private String saveText;
  private ValueCallback<Uri[]> picker;
  private Intent pending;

  @Override String page() { return "index.html"; }
  @Override Object bridge() { return new Bridge(); }

  /** اگر برنامه همین حالا جلوی کاربر است، رویداد را می‌گیرد. */
  static boolean send(String name, String data) {
    MainActivity a = shown;
    if (a == null) return false;
    a.event(name, data);
    return true;
  }

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    web.setWebChromeClient(new WebChromeClient() {
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> done, FileChooserParams p) {
        if (picker != null) picker.onReceiveValue(null);
        picker = done;
        try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), PICK); }
        catch (RuntimeException e) { picker = null; return false; }
        return true;
      }
    });
    if (state == null) pending = getIntent();
  }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); pending = i; deliver(); }
  @Override protected void onResume() { super.onResume(); shown = this; event("resume", ""); }
  @Override protected void onPause() { shown = null; super.onPause(); }
  @Override void loaded() { deliver(); }
  @Override void background(boolean light, String color) { getWindow().setBackgroundDrawable(new ColorDrawable(Color.parseColor(color))); }

  /** باز شدن از یادآور، لینک دعوت یا اشتراک‌گذاری متن */
  private void deliver() {
    Intent i = pending;
    pending = null;
    if (i == null) return;
    if (i.hasExtra("item")) {
      try { event("item", new JSONObject().put("debt", i.getStringExtra("debt")).put("item", i.getStringExtra("item")).toString()); } catch (JSONException e) { /* نمی‌شود */ }
    } else if (Intent.ACTION_VIEW.equals(i.getAction()) && i.getDataString() != null) event("text", i.getDataString());
    else if (Intent.ACTION_SEND.equals(i.getAction()) && i.getStringExtra(Intent.EXTRA_TEXT) != null) event("text", i.getStringExtra(Intent.EXTRA_TEXT));
  }

  @Override public void onBackPressed() {
    web.evaluateJavascript("!!(window.nativeBack&&nativeBack())", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
  }

  @Override public void onRequestPermissionsResult(int code, String[] names, int[] result) {
    boolean ok = result.length > 0 && result[0] == PackageManager.PERMISSION_GRANTED;
    String name = code == SMS ? "sms" : "notify";
    // وقتی اندروید دیگر نمی‌پرسد، باید از تنظیمات گوشی اجازه داد
    boolean blocked = !ok && names.length > 0 && !shouldShowRequestPermissionRationale(names[0]);
    event("permission", name + ":" + (ok ? "ok" : blocked ? "blocked" : "no"));
  }

  @Override protected void onActivityResult(int code, int result, Intent data) {
    super.onActivityResult(code, result, data);
    Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
    if (code == PICK && picker != null) { picker.onReceiveValue(uri == null ? null : new Uri[] { uri }); picker = null; }
    if (code == SAVE) {
      boolean ok = false;
      if (uri != null && saveText != null) {
        try (OutputStream out = getContentResolver().openOutputStream(uri, "wt")) { out.write(Base64.decode(saveText, Base64.DEFAULT)); ok = true; }
        catch (IOException | RuntimeException e) { ok = false; }
      }
      saveText = null;
      event("saved", ok ? "ok" : "no");
    }
  }

  private boolean has(String p) { return checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED; }
  private void settings(String action, boolean own) {
    Intent i = new Intent(action);
    if (own) i.setData(Uri.parse("package:" + getPackageName()));
    else i.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
    runOnUiThread(() -> { try { startActivity(i); } catch (RuntimeException e) { startActivity(new Intent(Settings.ACTION_SETTINGS)); } });
  }

  class Bridge extends Common {
    @JavascriptInterface public int version() {
      try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (PackageManager.NameNotFoundException e) { return 0; }
    }
    @JavascriptInterface public String access() {
      JSONObject o = new JSONObject();
      try {
        o.put("sms", has(Manifest.permission.READ_SMS) && has(Manifest.permission.RECEIVE_SMS));
        o.put("notify", getSystemService(NotificationManager.class).areNotificationsEnabled());
        o.put("popup", Settings.canDrawOverlays(MainActivity.this));
        o.put("finger", Build.VERSION.SDK_INT >= 29 && getSystemService(BiometricManager.class).canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS);
        o.put("maker", Build.MANUFACTURER.toLowerCase());
      } catch (JSONException e) { /* نمی‌شود */ }
      return o.toString();
    }
    @JavascriptInterface public void ask(String what) {
      if (what.equals("sms")) runOnUiThread(() -> requestPermissions(new String[] { Manifest.permission.READ_SMS, Manifest.permission.RECEIVE_SMS }, SMS));
      else if (what.equals("notify") && Build.VERSION.SDK_INT >= 33) runOnUiThread(() -> requestPermissions(new String[] { Manifest.permission.POST_NOTIFICATIONS }, NOTE));
      else if (what.equals("notify")) settings(Settings.ACTION_APP_NOTIFICATION_SETTINGS, false);
      else if (what.equals("popup")) settings(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, true);
      else settings(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, true);
    }
    /** فقط پیامک‌هایی که «مانده» یا «موجودی» دارند به صفحه داده می‌شوند. */
    @JavascriptInterface public String readSms(int days) {
      JSONArray out = new JSONArray();
      if (!has(Manifest.permission.READ_SMS)) return "[]";
      String from = String.valueOf(System.currentTimeMillis() - days * 86400000L);
      try (Cursor c = getContentResolver().query(Telephony.Sms.Inbox.CONTENT_URI, new String[] { "body" }, "date > ?", new String[] { from }, "date DESC")) {
        while (c != null && c.moveToNext()) {
          String body = c.getString(0);
          if (body != null && (body.contains("مانده") || body.contains("موجودی") || body.contains("موجودي"))) out.put(body);
        }
      } catch (RuntimeException e) { return "[]"; }
      return out.toString();
    }
    @JavascriptInterface public String answers() { return Store.list(MainActivity.this, "answers").toString(); }
    @JavascriptInterface public void dropAnswers(int count) { Store.dropAnswers(MainActivity.this, count); }
    @JavascriptInterface public void configure(String json) { Store.prefs(MainActivity.this).edit().putString("config", json).apply(); }
    @JavascriptInterface public void schedule(String json) {
      try { Reminders.set(getApplicationContext(), new JSONObject(json)); } catch (JSONException e) { /* نمی‌شود */ }
    }
    /** اعلان تراکنشی که حالا در خود برنامه جواب گرفته */
    @JavascriptInterface public void clearNotes() { getSystemService(NotificationManager.class).cancelAll(); }
    @JavascriptInterface public void copy(String text) { runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("", text))); }
    @JavascriptInterface public void share(String text) {
      runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)));
    }
    @JavascriptInterface public void save(String name, String type, String text) {
      runOnUiThread(() -> {
        saveText = text;
        try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(type).putExtra(Intent.EXTRA_TITLE, name), SAVE); }
        catch (RuntimeException e) { saveText = null; event("saved", "no"); }
      });
    }
    @JavascriptInterface public void openUrl(String url) { if (url.startsWith("https://")) runOnUiThread(() -> open(Uri.parse(url))); }
    @JavascriptInterface public void finger() {
      if (Build.VERSION.SDK_INT < 29) return;
      runOnUiThread(() -> new BiometricPrompt.Builder(MainActivity.this).setTitle("باز کردن سبک‌بار").setNegativeButton("رمز", getMainExecutor(), (d, w) -> { }).build()
        .authenticate(new CancellationSignal(), getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
          @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) { event("finger", "ok"); }
        }));
    }
  }
}
