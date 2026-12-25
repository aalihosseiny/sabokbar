package ir.sabokbar.app;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** پاسخ‌هایی که بیرون از برنامه داده شده‌اند، تا اپ در باز شدن بعدی ثبتشان کند؛ به‌علاوه تنظیمات بخش بومی. */
final class Store {
  static SharedPreferences prefs(Context c) { return c.getSharedPreferences("sabok", Context.MODE_PRIVATE); }

  static JSONArray list(Context c, String key) {
    try { return new JSONArray(prefs(c).getString(key, "[]")); } catch (JSONException e) { return new JSONArray(); }
  }
  static JSONObject config(Context c) {
    try { return new JSONObject(prefs(c).getString("config", "{}")); } catch (JSONException e) { return new JSONObject(); }
  }

  static synchronized void answer(Context c, JSONObject a) {
    JSONArray all = list(c, "answers");
    try { a.put("at", System.currentTimeMillis()); } catch (JSONException e) { return; }
    all.put(a);
    prefs(c).edit().putString("answers", all.toString()).commit();
  }
  /** فقط همان تعدادی پاک می‌شود که اپ ثبت کرده؛ شاید در این فاصله پاسخ تازه‌ای آمده باشد. */
  static synchronized void dropAnswers(Context c, int count) {
    JSONArray all = list(c, "answers"), rest = new JSONArray();
    for (int i = count; i < all.length(); i++) rest.put(all.opt(i));
    prefs(c).edit().putString("answers", rest.toString()).commit();
  }
}
