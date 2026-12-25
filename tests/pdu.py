"""پیامک ساختگی یونیکد برای شبیه‌ساز (SMS-DELIVER)."""
import sys, time
text = sys.argv[1].replace('\\n', '\n').encode('utf-16-be')
assert len(text) <= 140
stamp = ''.join(x[::-1] for x in time.strftime('%y %m %d %H %M %S').split()) + '00'
print('00' + '04' + '0481' + '0100' + '00' + '08' + stamp + f'{len(text):02X}' + text.hex().upper())
