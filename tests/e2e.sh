#!/usr/bin/env bash
# نصب و امتحان روی شبیه‌ساز: پنجره پرسش، ثبت پاسخ، اعلان و یادآور
set -x
P=ir.sabokbar.app; mkdir -p shots; n=0
shot() { n=$((n+1)); adb exec-out screencap -p > "shots/$n-$1.png"; }
sms() { adb emu sms send 1000 "$1"; }
tap() { # لمس عنصری که این متن را دارد
  adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb pull -q /sdcard/u.xml u.xml
  python3 - "$1" <<'PY' > xy
import re,sys
s=open('u.xml',encoding='utf-8').read()
for m in re.finditer(r'<node [^>]*?>',s):
    t=m.group(0)
    if sys.argv[1] in re.sub(r'bounds=.*','',t):
        a=list(map(int,re.search(r'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"',t).groups()))
        if a[3]>a[1]: last=((a[0]+a[2])//2,(a[1]+a[3])//2)
print(*last) if 'last' in globals() else print('MISSING',sys.argv[1],file=sys.stderr)
PY
  [ -s xy ] && adb shell input tap $(cat xy); }
# تا دیده شدن متن صبر می‌کند (حداکثر ۴۰ ثانیه)
see() { for i in $(seq 1 12); do adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; adb shell cat /sdcard/u.xml | grep -q "$1" && { echo "SEEN $1 try $i"; return; }; sleep 2; done; echo "NOT SEEN $1"; }
adb logcat -c
adb install -r dist/sabokbar.apk || exit 1
for x in READ_SMS RECEIVE_SMS POST_NOTIFICATIONS; do adb shell pm grant $P android.permission.$x; done
adb shell appops set $P SYSTEM_ALERT_WINDOW allow
adb shell am start -W -n $P/.MainActivity; sleep 8; shot first
adb shell input keyevent KEYCODE_HOME; sleep 2
sms 'بانک ملی\nبرداشت:1,875,000-\nحساب:1111\nمانده:452,125,000\n1003-08:30'; see 'برای چی خرج شد'; sleep 1; shot popup
tap 'خوراک'; sleep 1; shot answered; sleep 3; shot after
adb shell am start -W -n $P/.MainActivity; sleep 5; shot home
# برنامه باز است: همان‌جا می‌پرسد
sms 'بانک ملی\nبرداشت:2,500,000-\nحساب:1111\nمانده:449,625,000\n1003-09:30'; see 'تراکنش تازه'; sleep 1; shot inside
adb shell input keyevent KEYCODE_BACK; sleep 1; adb shell input keyevent KEYCODE_HOME
# بدون اجازه پنجره: اعلان با دکمه دسته
adb shell appops set $P SYSTEM_ALERT_WINDOW deny
sms 'بانک ملی\nواریز:10,000,000+\nحساب:1111\nمانده:459,625,000\n1003-10:30'; sleep 5
adb shell cmd statusbar expand-notifications; sleep 2; shot note
tap 'حقوق'; sleep 2; adb shell cmd statusbar collapse
# یادآور: زمانش گذشته، با اعلام راه‌اندازی گوشی نشان داده می‌شود
adb root; sleep 3
adb shell cat /data/data/$P/shared_prefs/sabok.xml
adb shell am force-stop $P
NOW=$(($(date +%s)*1000-60000))
adb shell "cat > /data/data/$P/shared_prefs/sabok.xml" <<X
<?xml version='1.0' encoding='utf-8' standalone='yes' ?>
<map><string name="answers">$(adb shell cat /data/data/$P/shared_prefs/sabok.xml | sed -n 's/.*name="answers">\(.*\)<\/string>.*/\1/p')</string><string name="due">[{&quot;at&quot;:$NOW,&quot;item&quot;:&quot;i1&quot;,&quot;debt&quot;:&quot;d1&quot;,&quot;title&quot;:&quot;پرداخت قسط وام · ۵٬۰۰۰٬۰۰۰ تومان&quot;,&quot;text&quot;:&quot;امروز سررسید است&quot;,&quot;verb&quot;:&quot;پرداخت شد&quot;}]</string></map>
X
adb shell am broadcast -a android.intent.action.MY_PACKAGE_REPLACED -n $P/.BootReceiver; sleep 4
adb shell cmd statusbar expand-notifications; sleep 2; shot due; adb shell cmd statusbar collapse
adb shell am start -W -n $P/.MainActivity; see 'همگام‌سازی'; sleep 1; shot final
adb shell dumpsys alarm | grep -A3 "$P" | head -20
adb shell content query --uri content://sms/inbox
adb logcat -d | grep -iE 'sms|SabokBar|ActivityTaskManager.*sabok' | grep -v 'I am_\|SmsRetriever' | tail -40
adb logcat -d | grep -E "AndroidRuntime|chromium.*(CONSOLE|ERROR)|BackgroundLaunch|Background activity" | tail -40 > errors.txt
