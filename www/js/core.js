/* منطق خالص برنامه: تاریخ شمسی، اعداد، اقساط، آمار و تقویم. بدون وابستگی به DOM. */
(function (root) {
  'use strict';

  // ---------- تقویم جلالی (الگوریتم بورکوفسکی) ----------
  const BREAKS = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const div = (a, b) => Math.trunc(a / b);
  const mod = (a, b) => a - Math.trunc(a / b) * b;

  function jalCal(jy) {
    const gy = jy + 621;
    let leapJ = -14, jp = BREAKS[0], jump = 0;
    for (let i = 1; i < BREAKS.length; i++) {
      const jm = BREAKS[i];
      jump = jm - jp;
      if (jy < jm) break;
      leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
      jp = jm;
    }
    let n = jy - jp;
    leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) leapJ++;
    const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    const march = 20 + leapJ - leapG;
    if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
    let leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;
    return { leap, gy, march };
  }
  function g2d(gy, gm, gd) {
    const d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
    return d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  }
  function d2g(jdn) {
    let j = 4 * jdn + 139361631;
    j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div(mod(j, 1461), 4) * 5 + 308;
    const gd = div(mod(i, 153), 5) + 1;
    const gm = mod(div(i, 153), 12) + 1;
    return { gy: div(j, 1461) - 100100 + div(8 - gm, 6), gm, gd };
  }
  function toJalali(gy, gm, gd) {
    const jdn = g2d(gy, gm, gd);
    let jy = d2g(jdn).gy - 621;
    const r = jalCal(jy);
    let k = jdn - g2d(r.gy, 3, r.march);
    if (k >= 0) {
      if (k <= 185) return { jy, jm: 1 + div(k, 31), jd: mod(k, 31) + 1 };
      k -= 186;
    } else {
      jy -= 1;
      k += 179;
      if (r.leap === 1) k += 1;
    }
    return { jy, jm: 7 + div(k, 30), jd: mod(k, 30) + 1 };
  }
  function toGregorian(jy, jm, jd) {
    const r = jalCal(jy);
    return d2g(g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1);
  }
  const monthLength = (jy, jm) => (jm <= 6 ? 31 : jm <= 11 ? 30 : jalCal(jy).leap === 0 ? 30 : 29);

  const pad = n => String(n).padStart(2, '0');
  // تاریخ‌ها به صورت رشته میلادی YYYY-MM-DD ذخیره می‌شوند
  function j2iso(jy, jm, jd) {
    const g = toGregorian(jy, jm, jd);
    return `${g.gy}-${pad(g.gm)}-${pad(g.gd)}`;
  }
  function iso2j(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return toJalali(y, m, d);
  }
  function todayIso(now = new Date()) {
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  }
  const utc = iso => Date.parse(iso + 'T00:00:00Z');
  const diffDays = (a, b) => Math.round((utc(a) - utc(b)) / 864e5);
  const addDays = (iso, n) => new Date(utc(iso) + n * 864e5).toISOString().slice(0, 10);
  const weekday = iso => (new Date(utc(iso)).getUTCDay() + 1) % 7; // شنبه = 0
  function addMonths(iso, n) {
    const { jy, jm, jd } = iso2j(iso);
    const t = jy * 12 + (jm - 1) + n;
    const y = Math.floor(t / 12), m = t - y * 12 + 1;
    return j2iso(y, m, Math.min(jd, monthLength(y, m)));
  }

  const MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];
  const WEEKDAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

  // ---------- اعداد ----------
  const faDigits = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const enDigits = s => String(s)
    .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 1776)
    .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632);
  const parseAmount = s => Number(enDigits(s).replace(/\D/g, '').slice(0, 15)) || 0;
  const money = n => faDigits(Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '٬'));
  // نمایش کوتاه برای نمودار و تقویم
  function short(n) {
    const f = (v, u) => faDigits(String(Math.round(v * 10) / 10).replace('.', '٫')) + u;
    return n >= 1e9 ? f(n / 1e9, ' میلیارد') : n >= 1e6 ? f(n / 1e6, ' م') : n >= 1e3 ? f(n / 1e3, ' هـ') : faDigits(n);
  }

  function toWords(n) {
    n = Math.floor(n);
    if (!n) return 'صفر';
    const ones = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه', 'ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
    const tens = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
    const hundreds = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
    const scales = ['', ' هزار', ' میلیون', ' میلیارد', ' تریلیون'];
    const three = x => {
      const p = [];
      if (x >= 100) p.push(hundreds[Math.floor(x / 100)]);
      x %= 100;
      if (x >= 20) { p.push(tens[Math.floor(x / 10)]); x %= 10; }
      if (x) p.push(ones[x]);
      return p.join(' و ');
    };
    const parts = [];
    for (let i = 0; n > 0 && i < scales.length; i++, n = Math.floor(n / 1000)) {
      if (n % 1000) parts.unshift(three(n % 1000) + scales[i]);
    }
    return parts.join(' و ');
  }

  // ---------- بدهی‌ها ----------
  const TYPES = {
    loan: { label: 'قسط و وام', color: '#d9c6f6', icon: 'bank' },
    cheque: { label: 'چک', color: '#b7e0dc', icon: 'cheque' },
    personal: { label: 'بدهی شخصی', color: '#fbd59c', icon: 'user' },
    bill: { label: 'هزینه ثابت', color: '#f5c3d3', icon: 'repeat' }
  };

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function buildSchedule({ amount, count = 1, first = null, every = 1 }) {
    return Array.from({ length: count }, (_, i) => ({
      id: uid(), due: first ? addMonths(first, i * every) : null, amount, paidAmount: 0, paidAt: null
    }));
  }

  const left = it => Math.max(0, it.amount - it.paidAmount);
  const remaining = d => d.items.reduce((s, i) => s + left(i), 0);
  const total = d => d.items.reduce((s, i) => s + i.amount, 0);
  const byDue = (a, b) => (a.due || '9999').localeCompare(b.due || '9999');
  const nextItem = d => d.items.filter(i => left(i) > 0).sort(byDue)[0] || null;

  function openItems(debts, dir) {
    const out = [];
    for (const d of debts) {
      if (dir && d.dir !== dir) continue;
      for (const it of d.items) if (left(it) > 0) out.push({ d, it });
    }
    return out.sort((a, b) => byDue(a.it, b.it));
  }

  function stats(debts, today) {
    const t = iso2j(today);
    const monthStart = j2iso(t.jy, t.jm, 1);
    const monthEnd = j2iso(t.jy, t.jm, monthLength(t.jy, t.jm));
    const pay = openItems(debts, 'pay');
    const sum = list => list.reduce((s, x) => s + left(x.it), 0);
    const overdue = pay.filter(x => x.it.due && x.it.due < today);

    let monthTotal = 0, monthPaid = 0;
    for (const d of debts) {
      if (d.dir !== 'pay') continue;
      for (const it of d.items) {
        if (it.due && it.due >= monthStart && it.due <= monthEnd) {
          monthTotal += it.amount;
          monthPaid += Math.min(it.paidAmount, it.amount);
        }
      }
    }

    const forecast = Array.from({ length: 6 }, (_, i) => {
      const start = addMonths(monthStart, i), j = iso2j(start);
      const end = j2iso(j.jy, j.jm, monthLength(j.jy, j.jm));
      // ماه جاری معوقه‌ها را هم شامل می‌شود
      const all = debts.filter(d => d.dir === 'pay').flatMap(d => d.items)
        .filter(it => it.due && it.due >= start && it.due <= end).reduce((s, it) => s + it.amount, 0);
      return { jm: j.jm, jy: j.jy, all, amount: sum(pay.filter(x => x.it.due && x.it.due <= end && (i === 0 || x.it.due >= start))) };
    });

    const byType = Object.keys(TYPES)
      .map(type => ({ type, amount: sum(pay.filter(x => x.d.type === type)) }))
      .filter(x => x.amount > 0);

    const freeDates = pay.filter(x => x.d.type !== 'bill' && x.it.due).map(x => x.it.due);

    return {
      payTotal: sum(pay),
      receiveTotal: sum(openItems(debts, 'receive')),
      overdue, overdueTotal: sum(overdue),
      monthTotal, monthPaid,
      forecast, byType,
      freeDate: freeDates.length ? freeDates[freeDates.length - 1] : null
    };
  }

  // ترتیب پیشنهادی تسویه: معوق‌ها، سپس چک‌های نزدیک، سپس کوچک‌ترین مانده (روش گلوله‌برفی)
  function payoffOrder(debts, today) {
    const rank = d => {
      const n = nextItem(d);
      if (n.due && n.due < today) return [0, 'سررسید گذشته'];
      if (d.type === 'cheque' && n.due && diffDays(n.due, today) <= 30) return [1, 'چک نزدیک، خطر برگشت'];
      return [2, 'مانده کمتر، تسویه سریع‌تر'];
    };
    return debts.filter(d => d.dir === 'pay' && d.type !== 'bill' && remaining(d) > 0)
      .map(d => { const [r, why] = rank(d); return { d, r, why }; })
      .sort((a, b) => a.r - b.r || remaining(a.d) - remaining(b.d));
  }

  // ---------- دفتر اشخاص ----------
  // نام‌ها با وجود تفاوت ی/ک عربی، آ/ا، فاصله و نیم‌فاصله یک نفر حساب می‌شوند
  const personKey = s => String(s || '').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[آأإ]/g, 'ا').replace(/[\s\u200c]+/g, '');

  function people(debts) {
    const map = new Map();
    for (const d of debts) {
      const key = personKey(d.party);
      if (!key) continue;
      const p = map.get(key) || { key, name: d.party.trim(), owe: 0, owed: 0, debts: [] };
      p[d.dir === 'receive' ? 'owed' : 'owe'] += remaining(d);
      p.debts.push(d);
      map.set(key, p);
    }
    return [...map.values()].map(p => ({ ...p, net: p.owed - p.owe }))
      .sort((a, b) => (b.owe + b.owed) - (a.owe + a.owed) || a.key.localeCompare(b.key, 'fa'));
  }

  // ---------- خروجی تقویم (یادآور بومی آیفون) ----------
  const icsText = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

  function fold(line) {
    const enc = new TextEncoder();
    let out = '', cur = '', size = 0;
    for (const ch of line) {
      const b = enc.encode(ch).length;
      if (size + b > 74) { out += cur + '\r\n '; cur = ''; size = 1; }
      cur += ch; size += b;
    }
    return out + cur;
  }

  // سررسیدهایی که هنوز (یا بعد از تغییر) به تقویم داده نشده‌اند
  const reminderSign = it => `${it.due}:${it.amount}`;
  const pendingReminders = (debts, today, exported = {}) => openItems(debts)
    .filter(({ it }) => it.due && it.due >= today && exported[it.id] !== reminderSign(it));

  function buildIcs(debts, today, now = new Date(), only = null) {
    const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//hesabyar//FA', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:سررسیدها'];
    let count = 0;
    for (const { d, it } of openItems(debts)) {
      if (!it.due || it.due < today || (only && !only.has(it.id))) continue;
      const verb = d.dir === 'pay' ? 'پرداخت' : 'دریافت';
      const before = Number.isInteger(d.remindDays) ? d.remindDays : 2;
      const title = `${verb} ${d.title} - ${money(left(it))} تومان`;
      L.push('BEGIN:VEVENT', `UID:${it.id}@hesabyar`, `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${it.due.replace(/-/g, '')}`,
        `DTEND;VALUE=DATE:${addDays(it.due, 1).replace(/-/g, '')}`,
        `SUMMARY:${icsText(title)}`);
      // ساعت ۹ صبح: روز سررسید و در صورت انتخاب، چند روز قبل
      for (const n of [...new Set([before, 0])]) {
        const hours = 9 - n * 24;
        L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsText(title)}`,
          `TRIGGER:${hours < 0 ? '-' : ''}PT${Math.abs(hours)}H`, 'END:VALARM');
      }
      L.push('END:VEVENT');
      count++;
    }
    L.push('END:VCALENDAR');
    return { text: L.map(fold).join('\r\n') + '\r\n', count };
  }

  // ---------- ورودی میانبر Shortcuts: هر خط «زمان هشدار|عنوان» ----------
  // زمان به شکل ISO با اختلاف ساعت محلی تا تقویم گوشی آن را اشتباه نخواند
  function isoLocal(iso, hour = 9) {
    const [y, m, d] = iso.split('-').map(Number);
    const off = -new Date(y, m - 1, d, hour).getTimezoneOffset();
    const abs = Math.abs(off);
    return `${iso}T${pad(hour)}:00:00${off < 0 ? '-' : '+'}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
  }

  function buildShortcutLines(debts, today, only = null) {
    return openItems(debts)
      .filter(({ it }) => it.due && it.due >= today && (!only || only.has(it.id)))
      .map(({ d, it }) => {
        const before = Number.isInteger(d.remindDays) ? d.remindDays : 2;
        const early = addDays(it.due, -before);
        const j = iso2j(it.due);
        const title = `${d.dir === 'pay' ? 'پرداخت' : 'دریافت'} ${d.title} - ${money(left(it))} تومان (سررسید ${faDigits(j.jd)} ${MONTHS[j.jm - 1]})`;
        // جداکننده و خط تازه نباید داخل عنوان باشند
        return `${isoLocal(early < today ? it.due : early)}|${title.replace(/[|\r\n]+/g, ' ')}`;
      });
  }

  // ---------- یادآورهای اندروید: چند روز قبل، روز سررسید و فردای آن اگر تسویه نشده ----------
  function alarms(debts, now = new Date(), hour = 9) {
    const out = [];
    for (const { d, it } of openItems(debts)) {
      if (!it.due) continue;
      const [y, m, day] = it.due.split('-').map(Number), j = iso2j(it.due), when = `${faDigits(j.jd)} ${MONTHS[j.jm - 1]}`;
      for (const n of new Set([Number.isInteger(d.remindDays) ? d.remindDays : 2, 0, -1])) {
        const at = new Date(y, m - 1, day - n, hour).getTime();
        if (at <= now.getTime()) continue;
        out.push({
          at, item: it.id, debt: d.id, title: `${d.dir === 'pay' ? 'پرداخت' : 'دریافت'} ${d.title} · ${money(left(it))} تومان`,
          text: n < 0 ? `سررسیدش دیروز بود (${when})` : n === 0 ? 'امروز سررسید است' : `${n === 1 ? 'فردا' : faDigits(n) + ' روز دیگر'}، ${when}`,
          verb: d.dir === 'pay' ? 'پرداخت شد' : 'دریافت شد'
        });
      }
    }
    return out.sort((a, b) => a.at - b.at).slice(0, 300);
  }

  // ---------- اعتبارسنجی داده (برای بازیابی پشتیبان) ----------
  const dayOf = ms => { const t = new Date(ms); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
  const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(utc(s));
  const num = n => (Number.isFinite(+n) && +n > 0 ? Math.round(+n) : 0);
  const str = (s, max = 200) => (typeof s === 'string' ? s.slice(0, max) : '');
  const safeId = s => (typeof s === 'string' && /^[\w-]{1,40}$/.test(s) ? s : uid());

  function normalize(list) {
    if (!Array.isArray(list)) throw new Error('فرمت فایل درست نیست');
    return list.filter(d => d && Object.hasOwn(TYPES, d.type) && Array.isArray(d.items)).map(d => ({
      id: safeId(d.id), type: d.type, dir: d.dir === 'receive' ? 'receive' : 'pay',
      title: str(d.title), party: str(d.party), note: str(d.note, 1000),
      bank: str(d.bank), chequeNo: str(d.chequeNo, 40), sayad: str(d.sayad, 40),
      remindDays: [0, 1, 2, 3, 7].includes(d.remindDays) ? d.remindDays : 2,
      items: d.items.filter(i => i && num(i.amount)).map(i => ({
        id: safeId(i.id), due: isDate(i.due) ? i.due : null, amount: num(i.amount),
        paidAmount: Math.min(num(i.paidAmount), num(i.amount)), paidAt: isDate(i.paidAt) ? i.paidAt : null
      }))
    })).filter(d => d.items.length);
  }

  const api = {
    toJalali, toGregorian, monthLength, j2iso, iso2j, todayIso, diffDays, addDays, addMonths, weekday,
    MONTHS, WEEKDAYS, TYPES, faDigits, enDigits, parseAmount, money, short, toWords,
    uid, buildSchedule, left, remaining, total, nextItem, openItems, stats, payoffOrder, personKey, people, reminderSign, pendingReminders, buildIcs, isoLocal, buildShortcutLines, alarms, dayOf, normalize
  };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Core = api;
})(this);
