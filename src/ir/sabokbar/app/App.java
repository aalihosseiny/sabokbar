package ir.sabokbar.app;

import android.app.Application;
import android.app.NotificationChannel;
import android.app.NotificationManager;

public class App extends Application {
  static final String BANK = "bank", QUIET = "bank_quiet", DUE = "due";

  @Override public void onCreate() {
    super.onCreate();
    NotificationManager m = getSystemService(NotificationManager.class);
    m.createNotificationChannel(channel(BANK, "تراکنش تازه", NotificationManager.IMPORTANCE_HIGH, "پرسیدن اینکه تراکنش برای چه بوده"));
    m.createNotificationChannel(channel(QUIET, "تراکنش‌های بی‌پاسخ", NotificationManager.IMPORTANCE_LOW, "تراکنش‌هایی که هنوز دسته ندارند"));
    m.createNotificationChannel(channel(DUE, "یادآوری پرداخت‌ها", NotificationManager.IMPORTANCE_HIGH, "سررسید قسط، چک، بدهی و طلب"));
  }

  private static NotificationChannel channel(String id, String name, int importance, String about) {
    NotificationChannel c = new NotificationChannel(id, name, importance);
    c.setDescription(about);
    return c;
  }
}
