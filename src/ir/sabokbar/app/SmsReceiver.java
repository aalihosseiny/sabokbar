package ir.sabokbar.app;

import android.app.KeyguardManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.PowerManager;
import android.provider.Settings;
import android.provider.Telephony;
import android.telephony.SmsMessage;

public class SmsReceiver extends BroadcastReceiver {
  @Override public void onReceive(Context c, Intent i) {
    if (!Telephony.Sms.Intents.SMS_RECEIVED_ACTION.equals(i.getAction())) return;
    SmsMessage[] parts = Telephony.Sms.Intents.getMessagesFromIntent(i);
    if (parts == null) return;
    StringBuilder text = new StringBuilder();
    for (SmsMessage m : parts) if (m != null && m.getMessageBody() != null) text.append(m.getMessageBody());
    String body = text.toString();
    BankSms x = BankSms.parse(body);
    if (x == null || !Store.config(c).optBoolean("ask", true)) return;
    // اگر خود برنامه باز است، همان‌جا می‌پرسد
    if (MainActivity.send("sms", body)) return;
    Notify.bank(c, body, x, false);
    boolean free = c.getSystemService(PowerManager.class).isInteractive() && !c.getSystemService(KeyguardManager.class).isKeyguardLocked();
    if (free && Settings.canDrawOverlays(c) && Store.config(c).optBoolean("popup", true)) {
      // اگر گوشی اجازه باز شدن پنجره را ندهد، اعلان بالا می‌ماند
      try { c.startActivity(Notify.quick(c, body)); } catch (RuntimeException e) { /* اعلان کافی است */ }
    }
  }
}
