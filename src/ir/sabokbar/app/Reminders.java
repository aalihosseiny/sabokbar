package ir.sabokbar.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** فهرست یادآورها را اپ می‌سازد؛ اینجا فقط نزدیک‌ترینشان برای زنگ بعدی تنظیم می‌شود. */
final class Reminders {
  private static final long DAY = 86400000L;

  static synchronized void set(Context c, JSONObject data) {
    JSONArray open = data.optJSONArray("open"), later = Store.list(c, "later"), kept = new JSONArray();
    Set<String> ids = new HashSet<>();
    for (int i = 0; open != null && i < open.length(); i++) ids.add(open.optString(i));
    for (int i = 0; i < later.length(); i++) if (ids.contains(later.optJSONObject(i).optString("item"))) kept.put(later.opt(i));
    JSONArray list = data.optJSONArray("list");
    Store.prefs(c).edit().putString("due", String.valueOf(list == null ? new JSONArray() : list)).putString("later", kept.toString()).commit();
    plan(c);
  }

  static synchronized void snooze(Context c, JSONObject r) throws JSONException {
    JSONArray later = Store.list(c, "later");
    later.put(r.put("at", System.currentTimeMillis() + DAY));
    Store.prefs(c).edit().putString("later", later.toString()).commit();
    plan(c);
  }

  static synchronized void drop(Context c, String item) {
    for (String key : new String[] { "due", "later" }) {
      JSONArray all = Store.list(c, key), rest = new JSONArray();
      for (int i = 0; i < all.length(); i++) if (!all.optJSONObject(i).optString("item").equals(item)) rest.put(all.opt(i));
      Store.prefs(c).edit().putString(key, rest.toString()).commit();
    }
    plan(c);
  }

  /** هرچه وقتش رسیده نشان داده می‌شود؛ یادآور کهنه‌تر از یک روز (گوشی خاموش بوده) دور ریخته می‌شود. */
  static synchronized void fire(Context c) {
    long now = System.currentTimeMillis();
    for (String key : new String[] { "due", "later" }) {
      JSONArray all = Store.list(c, key), rest = new JSONArray();
      for (int i = 0; i < all.length(); i++) {
        JSONObject r = all.optJSONObject(i);
        if (r == null) continue;
        long at = r.optLong("at");
        if (at > now) rest.put(r);
        else if (now - at < DAY) Notify.due(c, r);
      }
      Store.prefs(c).edit().putString(key, rest.toString()).commit();
    }
    plan(c);
  }

  private static void plan(Context c) {
    long next = Long.MAX_VALUE;
    for (String key : new String[] { "due", "later" }) {
      JSONArray all = Store.list(c, key);
      for (int i = 0; i < all.length(); i++) next = Math.min(next, all.optJSONObject(i).optLong("at", Long.MAX_VALUE));
    }
    AlarmManager m = c.getSystemService(AlarmManager.class);
    PendingIntent p = PendingIntent.getBroadcast(c, 1, new Intent(c, AlarmReceiver.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    if (next == Long.MAX_VALUE) m.cancel(p);
    else m.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, p);
  }
}
