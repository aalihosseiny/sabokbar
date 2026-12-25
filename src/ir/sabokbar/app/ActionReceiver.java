package ir.sabokbar.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.widget.Toast;
import org.json.JSONException;
import org.json.JSONObject;

/** دکمه‌های داخل اعلان، بدون باز شدن برنامه */
public class ActionReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    String action = String.valueOf(i.getAction());
    try {
      if (action.startsWith("cat")) {
        Store.answer(c, new JSONObject().put("body", i.getStringExtra("body")).put("cat", i.getStringExtra("cat")));
      } else if (action.equals("paid")) {
        Store.answer(c, new JSONObject().put("pay", i.getStringExtra("item")));
        Reminders.drop(c, i.getStringExtra("item"));
      } else if (action.equals("later")) {
        Reminders.snooze(c, new JSONObject(i.getStringExtra("json")));
      }
    } catch (JSONException e) { return; }
    Notify.manager(c).cancel(i.getIntExtra("note", 0));
    if (!action.equals("later")) MainActivity.send("answers", "");
    Toast.makeText(c, action.equals("later") ? "فردا یادآوری می‌شود" : "ثبت شد", Toast.LENGTH_SHORT).show();
  }
}
