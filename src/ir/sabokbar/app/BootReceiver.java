package ir.sabokbar.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** زنگ‌ها با خاموش شدن گوشی یا به‌روزرسانی برنامه پاک می‌شوند و باید دوباره تنظیم شوند. */
public class BootReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) { Reminders.fire(c); }
}
