/* منطق خالص دنگ و ثبت سریع با جمله. بدون وابستگی به DOM. */
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : root.Core;

  // ---------- دنگ ----------
  // تقسیم مساوی؛ تومان‌های باقی‌مانده یکی‌یکی به نفرات اول می‌رسد
  function shares(e) {
    if (e.custom) return e.custom;
    const n = e.among.length, base = Math.floor(e.amount / n);
    return Object.fromEntries(e.among.map((id, i) => [id, base + (i < e.amount - base * n ? 1 : 0)]));
  }

  // تقسیم به نسبت وزن‌ها (نسبت یا درصد)؛ تومان باقی‌مانده به بزرگ‌ترین کسرها می‌رسد
  function allocate(amount, weights) {
    const list = Object.entries(weights).filter(([, w]) => w > 0);
    const total = list.reduce((s, [, w]) => s + w, 0);
    const parts = list.map(([id, w]) => ({ id, v: Math.floor(amount * w / total), rest: (amount * w / total) % 1 }));
    let left = amount - parts.reduce((s, p) => s + p.v, 0);
    for (const p of [...parts].sort((a, b) => b.rest - a.rest)) if (left-- > 0) p.v++;
    return Object.fromEntries(parts.filter(p => p.v > 0).map(p => [p.id, p.v]));
  }

  const live = g => g.expenses.filter(e => !e.deleted);
  const spent = g => live(g).filter(e => e.kind === 'expense').reduce((s, e) => s + e.amount, 0);

  // net مثبت یعنی طلبکار
  function balances(g) {
    const net = Object.fromEntries(g.members.map(m => [m.id, 0]));
    for (const e of live(g)) {
      net[e.paidBy] += e.amount;
      for (const [id, v] of Object.entries(shares(e))) net[id] -= v;
    }
    return net;
  }

  // کمترین جابه‌جایی پول به روش حریصانه
  function settlements(g) {
    const list = Object.entries(balances(g)).map(([id, v]) => ({ id, v }));
    const out = [];
    for (;;) {
      list.sort((a, b) => b.v - a.v);
      const to = list[0], from = list[list.length - 1];
      if (!to || to.v <= 0 || from.v >= 0) return out;
      const amount = Math.min(to.v, -from.v);
      out.push({ from: from.id, to: to.id, amount });
      to.v -= amount;
      from.v += amount;
    }
  }

  const safeId = s => (typeof s === 'string' && /^[\w-]{1,40}$/.test(s) ? s : null);
  const str = (s, max = 100) => (typeof s === 'string' ? s.slice(0, max) : '');
  const int = n => (Number.isFinite(+n) && +n > 0 ? Math.round(+n) : 0);
  const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);

  function normalizeGroups(list) {
    if (!Array.isArray(list)) return [];
    return list.map(g => {
      if (!g || !safeId(g.id) || !Array.isArray(g.members) || !Array.isArray(g.expenses)) return null;
      const members = g.members.filter(m => m && safeId(m.id) && str(m.name)).map(m => ({ id: m.id, name: str(m.name) }));
      const ids = new Set(members.map(m => m.id));
      const expenses = g.expenses.map(e => {
        if (!e || !safeId(e.id) || !ids.has(e.paidBy) || !int(e.amount)) return null;
        let custom = null, among = [];
        if (e.custom && typeof e.custom === 'object') {
          custom = Object.fromEntries(Object.entries(e.custom).filter(([id, v]) => ids.has(id) && int(v)).map(([id, v]) => [id, int(v)]));
          if (Object.values(custom).reduce((s, v) => s + v, 0) !== int(e.amount)) return null;
          among = Object.keys(custom);
        } else among = (Array.isArray(e.among) ? e.among : []).filter(id => ids.has(id));
        if (!among.length) return null;
        // نسبت یا درصد واردشده، فقط برای ویرایش دوباره
        let split = null;
        if (custom && (e.split?.mode === 'ratio' || e.split?.mode === 'percent')) {
          const values = Object.entries(e.split.values || {}).filter(([id, v]) => ids.has(id) && Number.isFinite(v) && v > 0);
          split = { mode: e.split.mode, values: Object.fromEntries(values) };
        }
        return {
          id: e.id, kind: e.kind === 'transfer' ? 'transfer' : 'expense', title: str(e.title), amount: int(e.amount),
          paidBy: e.paidBy, among, custom, split, date: isDate(e.date) ? e.date : null, deleted: !!e.deleted, updatedAt: int(e.updatedAt)
        };
      }).filter(Boolean);
      const r = g.remote;
      const remote = r && /^[\w-]+\/[\w.-]+$/.test(r.repo) && /^[\w-]{8,255}$/.test(r.token) && /^[A-Za-z0-9+/]{43}=$/.test(r.key)
        ? { repo: r.repo, token: r.token, key: r.key } : null;
      const removed = (Array.isArray(g.removed) ? g.removed : []).filter(safeId);
      return members.length ? { id: g.id, title: str(g.title), members, expenses, removed, me: ids.has(g.me) ? g.me : null, metaAt: int(g.metaAt), updatedAt: int(g.updatedAt), remote } : null;
    }).filter(Boolean);
  }

  // ---------- جابه‌جایی گروه بین دو گوشی (بدون سرور) ----------
  const PREFIX = 'SBK1:';
  function encodeGroup(g) {
    const bytes = new TextEncoder().encode(JSON.stringify({ ...g, me: null, remote: undefined }));
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return PREFIX + btoa(bin);
  }
  // کد می‌تواند وسط متن پیام باشد
  function decodeGroup(text) {
    const m = String(text).match(/SBK1:([A-Za-z0-9+/=]+)/);
    if (!m) throw new Error('کد دنگ پیدا نشد');
    const bytes = Uint8Array.from(atob(m[1]), c => c.charCodeAt(0));
    const [g] = normalizeGroups([{ ...JSON.parse(new TextDecoder().decode(bytes)), remote: null }]);
    if (!g) throw new Error('کد دنگ ناقص است');
    return g;
  }

  // اجتماع اعضا و خرج‌ها؛ برای هر خرج نسخه تازه‌تر (حتی حذف‌شده) می‌ماند
  function mergeGroup(mine, theirs) {
    // نام گروه و اعضا از نسخه‌ای که آخرین بار ویرایش شده
    const [older, newer] = (theirs.metaAt || 0) > (mine.metaAt || 0) ? [mine, theirs] : [theirs, mine];
    const expenses = new Map(mine.expenses.map(e => [e.id, e]));
    for (const e of theirs.expenses) if (!expenses.has(e.id) || e.updatedAt > expenses.get(e.id).updatedAt) expenses.set(e.id, e);
    const list = [...expenses.values()];
    const removed = [...new Set([...(mine.removed || []), ...(theirs.removed || [])])];
    const used = new Set(list.flatMap(e => [e.paidBy, ...e.among]));
    const members = [...new Map([...older.members, ...newer.members].map(m => [m.id, m])).values()]
      .filter(m => used.has(m.id) || !removed.includes(m.id));
    return {
      id: mine.id, title: newer.title, me: mine.me, remote: mine.remote || null, members, expenses: list, removed,
      metaAt: newer.metaAt || 0, updatedAt: Math.max(mine.updatedAt, theirs.updatedAt)
    };
  }

  // شکل یکتای داده مشترک گروه، برای تشخیص تغییر
  function canon(g) {
    const [c] = normalizeGroups([g]);
    const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    return JSON.stringify([c.title, c.metaAt, c.updatedAt, c.members.sort(byId), c.removed.sort(),
      c.expenses.sort(byId).map(e => ({ ...e, custom: e.custom && Object.entries(e.custom).sort(), among: e.custom ? [...e.among].sort() : e.among }))]);
  }

  // ---------- ثبت سریع با جمله ----------
  const WORDS = { یک: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, شیش: 6, هفت: 7, هشت: 8, نه: 9, ده: 10, پانزده: 15, پونزده: 15, بیست: 20, سی: 30, چهل: 40, پنجاه: 50, شصت: 60, هفتاد: 70, هشتاد: 80, نود: 90, صد: 100, دویست: 200, سیصد: 300, چهارصد: 400, پانصد: 500, پونصد: 500, ششصد: 600, هفتصد: 700, هشتصد: 800, نهصد: 900 };
  const UNITS = { هزار: 1e3, تومن: 1, تومان: 1, میلیون: 1e6, ملیون: 1e6, میلیارد: 1e9 };

  const clean = s => C.enDigits(String(s)).replace(/ي/g, 'ی').replace(/ك/g, 'ک')
    .replace(/(\d)[٬,](?=\d)/g, '$1').replace(/(\d)[٫/](?=\d)/g, '$1.').replace(/[،.!؟?]+(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim();

  function findAmount(tokens) {
    let best = 0, total = 0, cur = 0, unit = 0, scaled = false;
    const flush = () => {
      const v = total + cur;
      if ((scaled || v >= 1000) && v > best) best = v;
      total = cur = unit = 0;
      scaled = false;
    };
    tokens.forEach((t, i) => {
      const n = /^\d+(\.\d+)?$/.test(t) ? Number(t) : Object.hasOwn(WORDS, t) ? WORDS[t] : null;
      if (n !== null) {
        if (C.MONTHS.includes(tokens[i + 1])) flush(); // روزِ تاریخ است، نه مبلغ
        else cur += n;
      } else if (t === 'نیم') {
        if (cur) cur += 0.5;
        else if (unit) total += unit / 2;
        else cur = 0.5;
      } else if (Object.hasOwn(UNITS, t) && (cur || total)) {
        if (UNITS[t] > 1) { total += (cur || 1) * UNITS[t]; unit = UNITS[t]; cur = 0; }
        scaled = true;
      } else if (t !== 'و') flush();
    });
    flush();
    return Math.round(best);
  }

  function findDate(text, today) {
    const m = text.match(new RegExp(`(\\d{1,2})\\s*(?:ام\\s+)?(${C.MONTHS.join('|')})(?:\\s+(1[34]\\d\\d))?`));
    if (m) {
      const month = C.MONTHS.indexOf(m[2]) + 1;
      let year = m[3] ? Number(m[3]) : C.iso2j(today).jy;
      const make = y => C.j2iso(y, month, Math.min(Number(m[1]), C.monthLength(y, month)));
      if (!m[3] && make(year) < today) year++;
      return make(year);
    }
    if (/پس[\s\u200c]?فردا/.test(text)) return C.addDays(today, 2);
    if (/فردا/.test(text)) return C.addDays(today, 1);
    const days = text.match(/(\d+)\s*روز\s*(دیگه|دیگر|بعد)/);
    if (days) return C.addDays(today, Number(days[1]));
    if (/هفته[\s\u200c]*(ی\s*)?(بعد|دیگه|دیگر|آینده)/.test(text)) return C.addDays(today, 7);
    if (/ماه[\s\u200c]*(ی\s*)?(بعد|دیگه|دیگر|آینده)/.test(text)) return C.addMonths(today, 1);
    if (/امروز/.test(text)) return today;
    return null;
  }

  const STOP = new Set(['من', 'به', 'از', 'تا', 'برای', 'بابت', 'که', 'رو', 'را', 'یه', 'چک', 'قسط', 'وام', 'مبلغ']);

  function findPerson(text, tokens, names) {
    const key = C.personKey(text);
    const known = names.filter(n => C.personKey(n) && key.includes(C.personKey(n))).sort((a, b) => b.length - a.length)[0];
    if (known) return known;
    const isName = t => t && !STOP.has(t) && !/\d/.test(t) && !Object.hasOwn(WORDS, t) && !Object.hasOwn(UNITS, t);
    for (let i = 0; i < tokens.length; i++) {
      if ((tokens[i] === 'به' || tokens[i] === 'از') && isName(tokens[i + 1])) return tokens[i + 1];
    }
    // «علی ۲ میلیون بهم بدهکاره»
    return /بهم|بده|بدهکار(ه| است)/.test(text) && isName(tokens[0]) && !/^(باید|طلب|قرض)/.test(tokens[0]) ? tokens[0] : '';
  }

  function parseSentence(sentence, today, names = []) {
    const text = clean(sentence);
    const tokens = text.split(' ');
    const receive = !/بدهکارم|قرض گرفتم/.test(text) && /طلب|قرض دادم|بهم|بدهکاره|بدهکار است|باید (بده|بدهد)(?![م\u200cه])/.test(text);
    const type = /چک/.test(text) ? 'cheque' : /قسط|وام/.test(text) ? 'loan' : /اجاره|قبض|شارژ|اشتراک/.test(text) ? 'bill' : 'personal';
    return {
      type, dir: receive && (type === 'cheque' || type === 'personal') ? 'receive' : 'pay',
      amount: findAmount(tokens), date: findDate(text, today), party: findPerson(text, tokens, names)
    };
  }

  const api = { shares, allocate, live, spent, balances, settlements, normalizeGroups, encodeGroup, decodeGroup, mergeGroup, canon, parseSentence };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Extra = api;
})(this);
