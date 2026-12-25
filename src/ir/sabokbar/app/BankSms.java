package ir.sabokbar.app;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** تشخیص سریع پیامک بانک برای متن اعلان. خواندن کامل در js/expense.js است؛ آزمون CI این دو را با هم مقایسه می‌کند. */
final class BankSms {
  final boolean in;
  final long toman;
  final String bank;

  private BankSms(boolean in, long toman, String bank) { this.in = in; this.toman = toman; this.bank = bank; }

  private static Pattern p(String s) { return Pattern.compile(s); }
  private static final Pattern AD = Pattern.compile("https?:|www\\.|\\.(?:ir|com)(?![0-9A-Za-z_])|لغو\\s*[0-9]|تخفیف|کد هدیه", Pattern.CASE_INSENSITIVE);
  private static final Pattern BALANCE = p("(?:^|\\n)[ \\t]*(?:مانده|موجودی)(?:[ \\t]*(?:حساب|فعلی|قابل برداشت))?[ \\t]*:?[ \\t]*([0-9]+)[^\\n]*");
  private static final Pattern TIME = p("(?<![0-9])[0-9]{1,2}:[0-9]{2}(?![0-9])");
  private static final Pattern FULL = p("(?<![0-9])1[34][0-9]{2}[./-][0-9]{1,2}[./-][0-9]{1,2}(?![0-9])");
  private static final Pattern SHORT = p("(?<![0-9])[0-9]{4}-[0-9]{1,2}:[0-9]{2}(?![0-9])|(?<![0-9/.])[0-9]{2}/[0-9]{2}[_ -]+[0-9]{1,2}:[0-9]{2}(?![0-9])");
  private static final Pattern RESALAT = Pattern.compile("^[ \\t]*[0-9]{1,3}\\.[0-9]{5,}\\.[0-9]{1,3}[ \\t]*$", Pattern.MULTILINE);
  private static final Pattern[] OUT = {
    p("([0-9]{4,})\\s*(?:ریال|تومان)?\\s*از حساب"), p("برداشت\\s*(?:مبلغ)?\\s*:?\\s*([0-9]{4,})(?![0-9+])"),
    p("(?<![0-9/.-])([0-9]{4,})-(?![0-9])"), p("(?<![0-9/.])-([0-9]{4,})(?![0-9:/-])") };
  private static final Pattern[] IN = {
    p("([0-9]{4,})\\s*(?:ریال|تومان)?\\s*به حساب"), p("(?<![0-9/.-])([0-9]{4,})\\+"),
    p("\\+([0-9]{4,})(?![0-9:/])"), p("واریز[^0-9\\n]{0,25}([0-9]{4,})(?![0-9-])") };
  private static final Pattern[] OTHER = { p("(?:خرید|انتقال|پرداخت|کارمزد)[^0-9\\n+]{0,25}([0-9]{4,})(?![0-9+])") };
  private static final String[] BANKS = { "بلو", "ملی", "ملت", "صادرات", "تجارت", "سپه", "پاسارگاد", "سامان", "پارسیان", "کشاورزی", "مسکن", "رفاه", "رسالت", "مهر", "آینده", "شهر", "سینا", "اقتصاد نوین", "پست" };

  private static String clean(String s) {
    StringBuilder b = new StringBuilder(s.length());
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (c >= '۰' && c <= '۹') c = (char) (c - '۰' + '0');
      else if (c >= '٠' && c <= '٩') c = (char) (c - '٠' + '0');
      else if (c == 'ي' || c == 'ى') c = 'ی';
      else if (c == 'ك') c = 'ک';
      else if (c == '\u200e' || c == '\u200f' || (c >= '\u202a' && c <= '\u202e') || (c >= '\u2066' && c <= '\u2069')) continue;
      b.append(c);
    }
    return b.toString().replaceAll("([0-9])[٬,](?=[0-9])", "$1");
  }

  private static String first(Pattern[] list, String text) {
    for (Pattern x : list) { Matcher m = x.matcher(text); if (m.find()) return m.group(1); }
    return null;
  }

  static BankSms parse(String message) {
    String text = clean(message);
    if (AD.matcher(text).find() || !BALANCE.matcher(text).find()) return null;
    if (!TIME.matcher(text).find() || !(FULL.matcher(text).find() || SHORT.matcher(text).find())) return null;
    String body = BALANCE.matcher(text).replaceFirst("\n");
    boolean in = false;
    String value = first(OUT, body);
    if (value == null) { value = first(IN, body); in = value != null; }
    if (value == null) value = first(OTHER, body);
    if (value == null || value.length() > 17) return null;
    boolean toman = text.contains("تومان") && !text.contains("ریال");
    long amount = toman ? Long.parseLong(value) : Math.round(Long.parseLong(value) / 10.0);
    if (amount == 0) return null;
    String bank = RESALAT.matcher(text).find() ? "رسالت" : null;
    for (int i = 0; bank == null && i < BANKS.length; i++) {
      if (Pattern.compile("(?:بانک[ \\t]*|^[ \\t]*)" + BANKS[i] + "(?![\u0600-\u06ff])", Pattern.MULTILINE).matcher(text).find()) bank = BANKS[i];
    }
    return new BankSms(in, amount, bank == null ? "بانک" : bank);
  }

  static String fa(String s) {
    StringBuilder b = new StringBuilder();
    for (char c : s.toCharArray()) b.append(c >= '0' && c <= '9' ? (char) (c - '0' + '۰') : c);
    return b.toString();
  }
  String money() { return fa(Long.toString(toman).replaceAll("\\B(?=([0-9]{3})+(?![0-9]))", "٬")); }
}
