package ir.sabokbar.app;

import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import org.json.JSONArray;
import org.json.JSONObject;

final class Notify {
  private static final int FLAGS = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
  static NotificationManager manager(Context c) { return c.getSystemService(NotificationManager.class); }
  static int id(String key) { return key.hashCode(); }

  private static Notification.Builder base(Context c, String channel, String title, String text) {
    // روی صفحه قفل، مبلغ دیده نمی‌شود
    Notification hidden = new Notification.Builder(c, channel).setSmallIcon(R.drawable.ic_note).setContentTitle("سبک‌بار").setContentText("یک پیام تازه").build();
    return new Notification.Builder(c, channel).setSmallIcon(R.drawable.ic_note).setColor(0xff0f0f11)
      .setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
      .setAutoCancel(true).setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(hidden);
  }

  static Intent quick(Context c, String body) {
    return new Intent(c, QuickActivity.class).putExtra("body", body).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
  }

  static void bank(Context c, String body, BankSms x, boolean quiet) {
    int id = id(body);
    Notification.Builder b = base(c, quiet ? App.QUIET : App.BANK, (x.in ? "واریز " : "برداشت ") + x.money() + " تومان", x.bank + " · " + (x.in ? "بابت چی بود؟" : "برای چی خرج شد؟"));
    b.setContentIntent(PendingIntent.getActivity(c, id, quick(c, body), FLAGS));
    // دو دسته پرکاربرد، همان‌جا در اعلان
    JSONArray cats = Store.config(c).optJSONArray(x.in ? "in" : "out");
    for (int i = 0; cats != null && i < Math.min(2, cats.length()); i++) {
      JSONObject cat = cats.optJSONObject(i);
      if (cat == null) continue;
      Intent act = new Intent(c, ActionReceiver.class).setAction("cat" + i).putExtra("body", body).putExtra("cat", cat.optString("id")).putExtra("note", id);
      b.addAction(new Notification.Action.Builder(null, cat.optString("label"), PendingIntent.getBroadcast(c, id + i + 1, act, FLAGS)).build());
    }
    b.addAction(new Notification.Action.Builder(null, "بیشتر…", PendingIntent.getActivity(c, id, quick(c, body), FLAGS)).build());
    manager(c).notify(id, b.build());
  }

  static void due(Context c, JSONObject r) {
    String item = r.optString("item");
    int id = id("due" + item);
    Intent open = new Intent(c, MainActivity.class).putExtra("item", item).putExtra("debt", r.optString("debt")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
    Notification.Builder b = base(c, App.DUE, r.optString("title"), r.optString("text")).setContentIntent(PendingIntent.getActivity(c, id, open, FLAGS));
    if (!item.isEmpty()) {
      Intent paid = new Intent(c, ActionReceiver.class).setAction("paid").putExtra("item", item).putExtra("note", id);
      Intent later = new Intent(c, ActionReceiver.class).setAction("later").putExtra("json", r.toString()).putExtra("note", id);
      b.addAction(new Notification.Action.Builder(null, r.optString("verb", "پرداخت شد"), PendingIntent.getBroadcast(c, id + 1, paid, FLAGS)).build());
      b.addAction(new Notification.Action.Builder(null, "فردا یادم بنداز", PendingIntent.getBroadcast(c, id + 2, later, FLAGS)).build());
    }
    manager(c).notify(id, b.build());
  }
}
