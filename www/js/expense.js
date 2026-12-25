/* تراکنش‌ها و حساب‌ها: خواندن پیامک بانک، دسته‌بندی، موجودی و مغایرت. */
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : root.Core;
  const A = typeof module !== 'undefined' ? require('./accounts.js') : root.Accounts;
  const I = typeof module !== 'undefined' ? require('./insight.js') : root.Insight;

  const ICONS = {
    food: 'M7 3v7a2 2 0 0 0 4 0V3M9 3v18M17 21V3c-2 1-3 4-3 8h3',
    cup: 'M5 8h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 10h2a2.5 2.5 0 0 1 0 5h-2M9 2v3M13 2v3',
    car: 'M5 16v-4l2-5h10l2 5v4zM5 12h14M7 16v3M17 16v3',
    bag: 'M5 8h14l-1 13H6zM9 10V6a3 3 0 0 1 6 0v4',
    bolt: 'M13 2 5 14h6l-1 8 9-12h-6z',
    house: 'M3 11.5 12 4l9 7.5M5 10v10h14V10M10 20v-5h4v5',
    heart: 'M12 20C6 16 3 13 3 9a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 4-3 7-9 11z',
    game: 'M7 8h10a5 5 0 0 1 4 8c-1 2-3 2-5-1H8c-2 3-4 3-5 1a5 5 0 0 1 4-8zM8 11v3M6.5 12.5h3M16 12h.1',
    gift: 'M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7C9 7 7 3 10 3c1.5 0 2 4 2 4s.5-4 2-4c3 0 1 4-2 4z',
    card: 'M3 6h18v12H3zM3 10h18M7 15h4',
    dots: 'M6 12h.1M12 12h.1M18 12h.1',
    money: 'M3 7h18v11H3zM12 10a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M6 12.500h.1M18 12.500h.1',
    work: 'M4 8h16v12H4zM9 8V5h6v3M4 13h16',
    back: 'M9 5 5 9l4 4M5 9h9a5 5 0 0 1 0 10h-3',
    swap: 'M7 7h13l-4-4M17 17H4l4 4',
    ban: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M6 6l12 12',
    plane: 'M21 3 3 10l7 3 3 7zM10 13l5-5',
    book: 'M5 4h13v16H6a2 2 0 0 1 0-4h12M9 8h5',
    phone: 'M7 3h10v18H7zM11 18h2',
    paw: 'M8 17c0-2 2-4 4-4s4 2 4 4-2 2-4 2-4 0-4-2zM6 11h.1M9 7h.1M15 7h.1M18 11h.1',
    sport: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
    shirt: 'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3c-1 3-7 3-8 0z',
    star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z'
  };
  const catIcon = name => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[name] || ICONS.dots}"/></svg>`;
  const COLORS = ['#fbd59c', '#f5c3d3', '#b7e0dc', '#d9c6f6', '#c9d9f5', '#e6d3bd', '#c7e8c0', '#f6e59a', '#f3bfb3', '#cfd3d8'];

  // [نام، رنگ، جهت، آیکن] — in برای واریز، out برای خرج، both برای هر دو
  const CATS = {
    food: ['خوراک', '#fbd59c', 'out', 'food'], cafe: ['کافه و رستوران', '#f5c3d3', 'out', 'cup'], transport: ['رفت‌وآمد', '#b7e0dc', 'out', 'car'], shopping: ['خرید', '#d9c6f6', 'out', 'bag'],
    bills: ['قبض و شارژ', '#c9d9f5', 'out', 'bolt'], home: ['خانه', '#e6d3bd', 'out', 'house'], health: ['سلامت', '#c7e8c0', 'out', 'heart'], fun: ['تفریح', '#f6e59a', 'out', 'game'],
    gift: ['هدیه و کمک', '#f3bfb3', 'out', 'gift'], debt: ['قسط و بدهی', '#cfd3d8', 'out', 'card'], other: ['سایر', '#dfe2e4', 'out', 'dots'],
    salary: ['حقوق', '#bfe8c8', 'in', 'money'], work: ['درآمد کاری', '#b7e0dc', 'in', 'work'], collect: ['وصول طلب', '#d9c6f6', 'in', 'back'],
    giftin: ['هدیه', '#f5c3d3', 'in', 'gift'], otherin: ['سایر واریز', '#dfe2e4', 'in', 'dots'],
    // این دو در جمع‌ها حساب نمی‌شوند
    transfer: ['بین حساب‌های خودم', '#eeeeee', 'both', 'swap'], ignore: ['حساب نشود', '#eeeeee', 'both', 'ban']
  };
  const fits = (cat, dir) => Object.hasOwn(CATS, cat) && (CATS[cat][2] === dir || CATS[cat][2] === 'both');

  // دسته‌های شخصی کنار دسته‌های آماده قرار می‌گیرند
  function normalizeCats(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(c => c && /^c_\w{1,30}$/.test(c.id) && typeof c.label === 'string' && c.label.trim())
      .map(c => ({ id: c.id, label: c.label.trim().slice(0, 30), color: /^#[0-9a-f]{6}$/i.test(c.color) ? c.color : COLORS[0], dir: c.dir === 'in' ? 'in' : 'out', icon: Object.hasOwn(ICONS, c.icon) ? c.icon : 'star' }));
  }
  function setCustom(list) {
    for (const k of Object.keys(CATS)) if (k.startsWith('c_')) delete CATS[k];
    // متن داخل HTML می‌آید، پس نشانه‌های خطرناک خنثی می‌شوند
    for (const c of list) CATS[c.id] = [c.label.replace(/[&<>"']/g, ' '), c.color, c.dir, c.icon];
  }

  const clean = s => C.enDigits(String(s)).replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/(\d)[٬,](?=\d)/g, '$1');

  // تاریخ پیامک: «۱۴۰۵.۱۰.۰۳» (بلو)، یا بدون سال «۰۹۳۰-۲۰:۴۹» (ملی) و «09/24_19:24» (رسالت)
  function smsDate(text, today) {
    const full = text.match(/\b(1[34]\d\d)[./-](\d{1,2})[./-](\d{1,2})\b/);
    const short = full ? null : text.match(/\b(\d\d)(\d\d)-(\d{1,2}:\d\d)\b/) || text.match(/(?<![\d/.])(\d\d)\/(\d\d)[_ -]+(\d{1,2}:\d\d)\b/);
    const time = short ? short[3] : (text.match(/\b(\d{1,2}:\d\d)\b/) || [])[1] || '';
    let y, m, d;
    if (full) [y, m, d] = full.slice(1).map(Number);
    else if (short) { y = C.iso2j(today).jy; m = Number(short[1]); d = Number(short[2]); }
    else return null;
    if (m < 1 || m > 12 || d < 1 || d > C.monthLength(y, m)) return null;
    let date = C.j2iso(y, m, d);
    if (short && date > today) date = C.j2iso(y - 1, m, Math.min(d, C.monthLength(y - 1, m)));
    return time ? { date, time: time.padStart(5, '0') } : { date, time: '' };
  }

  // تبلیغ‌ها: لینک، «لغو۱۱» یا تخفیف
  const AD = /https?:|www\.|\.(?:ir|com)\b|لغو\s*\d|تخفیف|کد هدیه/i;
  const BALANCE = /(?:^|\n)[ \t]*(?:مانده|موجودی)(?:[ \t]*(?:حساب|فعلی|قابل برداشت))?[ \t]*:?[ \t]*(\d+)[^\n]*/;

  // همه پیامک‌ها «برداشت» یا «واریز» ندارند؛ علامت کنار مبلغ هم جهت را نشان می‌دهد
  function findAmount(text) {
    const first = list => { for (const re of list) { const m = text.match(re); if (m) return m[1]; } return null; };
    const out = first([/(\d{4,})\s*(?:ریال|تومان)?\s*از حساب/, /برداشت\s*(?:مبلغ)?\s*:?\s*(\d{4,})(?![\d+])/,
      /(?<![\d/.-])(\d{4,})-(?!\d)/, /(?<![\d/.])-(\d{4,})(?![\d:/-])/]);
    if (out) return { dir: 'out', value: out };
    const inn = first([/(\d{4,})\s*(?:ریال|تومان)?\s*به حساب/, /(?<![\d/.-])(\d{4,})\+/, /\+(\d{4,})(?![\d:/])/, /واریز[^\d\n]{0,25}(\d{4,})(?![\d-])/]);
    if (inn) return { dir: 'in', value: inn };
    const other = first([/(?:خرید|انتقال|پرداخت|کارمزد)[^\d\n+]{0,25}(\d{4,})(?![\d+])/]);
    return other ? { dir: 'out', value: other } : null;
  }

  // الگوی اکشن Match Text در میانبر؛ با PATTERN در tools/build_shortcut.py یکی باشد
  const PATTERN = '[^=]*(?:مانده|موجودی)[^=0-9۰-۹\\n]{0,20}[0-9۰-۹][^=]*';
  const BANKS = ['بلو', 'ملی', 'ملت', 'صادرات', 'تجارت', 'سپه', 'پاسارگاد', 'سامان', 'پارسیان', 'کشاورزی', 'مسکن', 'رفاه', 'رسالت', 'مهر', 'آینده', 'شهر', 'سینا', 'اقتصاد نوین', 'پست'];

  // پیامک بانکی خط «مانده» و ساعت دارد؛ کد تأیید، تبلیغ و پیام‌های دیگر رد می‌شوند
  function parseOne(message, today) {
    const text = clean(message);
    const balance = text.match(BALANCE);
    if (!balance || AD.test(text)) return null;
    const found = findAmount(text.replace(BALANCE, '\n'));
    const when = smsDate(text, today);
    if (!found || !when || !when.time) return null;
    const toman = /تومان/.test(text) && !/ریال/.test(text);
    const amount = Math.round(Number(found.value) / (toman ? 1 : 10));
    if (!amount) return null;
    // رسالت اسم بانک ندارد و با شماره حساب سه‌بخشی شروع می‌شود
    const resalat = text.match(/^[ \t]*\d{1,3}\.(\d{5,})\.\d{1,3}[ \t]*$/m);
    const bank = resalat ? 'رسالت' : BANKS.find(name => new RegExp(`(?:بانک[ \\t]*|^[ \\t]*)${name}(?![\u0600-\u06ff])`, 'm').test(text)) || (/بلوبانک/.test(text) ? 'بلو' : 'بانک');
    // فقط چهار رقم آخر حساب یا کارت نگه داشته می‌شود
    const acct = resalat ? resalat[1].slice(-4) : ((text.match(/(?:حساب|کارت)[ \t]*:?[ \t]*[\d*.-]*?(\d{3,4})(?![\d*.-])/) || [])[1]) || '';
    const bal = Math.round(Number(balance[1]) / (toman ? 1 : 10));
    // «و 60,000 ریال هم رند شد»: بلو این مبلغ را جدا از برداشت کنار می‌گذارد
    const extra = Math.round(Number((text.match(/(\d{3,})\s*ریال هم رند/) || [])[1] || 0) / 10);
    return { id: `${bank}-${when.date}-${when.time}-${amount}-${balance[1]}`.replace(/[:\s]/g, ''), amount, dir: found.dir, bank, acct, bal, extra, ...when };
  }

  // پیام‌ها با خطی از علامت = از هم جدا می‌شوند (جداکننده میانبر)
  function parseSms(text, today) {
    const items = [], seen = new Set();
    let skipped = 0;
    for (const part of String(text).split(/={3,}/)) {
      if (!part.trim()) continue;
      const x = parseOne(part, today);
      if (!x) skipped++;
      else if (!seen.has(x.id)) { seen.add(x.id); items.push(x); }
    }
    return { items, skipped };
  }

  const ID = /^[^"'<>&\s]{1,80}$/;
  function normalizeExpenses(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(e => e && typeof e.id === 'string' && ID.test(e.id) && Number.isFinite(+e.amount) && +e.amount > 0 && /^\d{4}-\d\d-\d\d$/.test(e.date))
      .map(e => {
        const dir = e.dir === 'in' ? 'in' : 'out';
        const bank = String(e.bank || '').slice(0, 20);
        // رکوردهای قدیمی مانده جدا ندارند، ولی آخر شناسه‌شان مانده به ریال است
        const old = bank && /-(\d+)$/.exec(e.id);
        const bal = Number.isFinite(e.bal) ? Math.round(e.bal) : old ? Math.round(Number(old[1]) / 10) : null;
        const more = {};
        if (bank && bal !== null) more.bal = bal;
        if (+e.extra > 0) more.extra = Math.round(+e.extra);
        if (!bank && typeof e.acc === 'string' && A.KEY.test(e.acc)) more.acc = e.acc;
        if (typeof e.before === 'string' && ID.test(e.before)) more.before = e.before;
        if (e.noPair) more.noPair = true;
        // سررسیدی که با این تراکنش پرداخت شده، و سررسیدهایی که کاربر رد کرده
        if (typeof e.link === 'string' && ID.test(e.link)) more.link = e.link;
        if (Array.isArray(e.skip)) more.skip = e.skip.filter(x => typeof x === 'string' && ID.test(x)).slice(0, 20);
        return {
          ...more, id: e.id, amount: Math.round(+e.amount), dir, date: e.date, time: /^\d\d:\d\d$/.test(e.time) ? e.time : '',
          bank, acct: /^\d{3,4}$/.test(e.acct) ? e.acct : '', cat: fits(e.cat, dir) ? e.cat : null, note: String(e.note || '').slice(0, 200)
        };
      });
  }

  const newest = (a, b) => (b.date + b.time).localeCompare(a.date + a.time);
  // جمع ماه شمسی. دسته‌بندی‌نشده‌ها هم در جمع واریز و خرج می‌آیند
  function monthSummary(list, jy, jm) {
    const items = list.filter(e => { const j = C.iso2j(e.date); return j.jy === jy && j.jm === jm && e.cat !== 'ignore'; }).sort(newest);
    const sum = dir => {
      const by = {};
      let total = 0;
      for (const e of items) {
        if (e.dir !== dir || e.cat === 'transfer') continue;
        total += e.amount;
        by[e.cat || ''] = (by[e.cat || ''] || 0) + e.amount;
      }
      return { total, cats: Object.entries(by).sort((a, b) => b[1] - a[1]) };
    };
    return { items, out: sum('out'), in: sum('in') };
  }

  const api = { PATTERN, CATS, ICONS, catIcon, fits, normalizeCats, setCustom, parseSms, normalizeExpenses, monthSummary };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  root.Expense = api;

  // ---------- صفحه‌ها ----------
  root.ExpenseUI = function (app) {
    const { $, $$, esc, fa, M, icon, state, save, render, toast, openSheet, closeSheet, closeAll, ask,
      moneyField, textField, dateField, val, dateText, today, go, sendFile } = app;
    const SHORTCUT = 'SabokSMS';
    const now = () => { const { jy, jm } = C.iso2j(today()); return { jy, jm }; };
    let month = now(), kind = 'all', mode = 'accounts', catFilter = null, account = null, page = null, search = '', picked = null;

    const find = id => state.expenses.find(e => e.id === id);
    const pending = () => state.expenses.filter(e => !e.cat).sort(newest);
    // ---------- حساب‌ها ----------
    const n = (x, sign) => `${x < 0 ? '−' : sign && x > 0 ? '+' : ''}${M(Math.abs(x))}`;
    let book = null;
    // همه حساب‌ها با دفترشان؛ در هر بار نمایش یک بار ساخته می‌شود
    function accounts() {
      if (book) return book;
      const { of, resolve } = A.keyer(state.expenses);
      const groups = new Map(), metas = new Map();
      const manual = state.accounts.filter(a => !a.key.includes('|'));
      for (const a of state.accounts) metas.set(resolve(a.key), a);
      // اول حساب‌های بانکی، بعد دستی‌ها؛ تا رنگ بانک‌ها با ساخت حساب تازه عوض نشود
      for (const e of state.expenses) if (e.bank) groups.set(of(e), []);
      for (const a of manual) groups.set(a.key, []);
      for (const e of state.expenses) groups.get(of(e))?.push(e);
      const list = [...groups].map(([key, items], i) => {
        const meta = metas.get(key), [bank, acct] = key.split('|');
        return { key, meta, manual: !key.includes('|'), out: Boolean(meta?.out), color: meta?.color || COLORS[(i * 2 + 2) % COLORS.length],
          name: meta?.name || (acct ? `${bank} ${fa(acct)}` : bank), ...A.ledger(items, meta?.opening) };
      });
      Promise.resolve().then(() => { book = null; });
      return (book = { list, of, total: list.filter(a => !a.out).reduce((sum, a) => sum + a.balance, 0) });
    }
    const byKey = key => accounts().list.find(a => a.key === key);
    const nameOf = e => byKey(accounts().of(e))?.name || '';
    function accountChips() {
      const { list } = accounts();
      if (list.length < 2) return '';
      return `<div class="chips">${[null, ...list].map(a => `<button class="chip ${account === (a && a.key) ? 'on' : ''}" data-act="exAccount"${a ? ` data-v="${esc(a.key)}"` : ''}>${a ? esc(a.name) : 'همه حساب‌ها'}</button>`).join('')}</div>`;
    }
    const lastSeen = a => (a.last ? `تا ${dateText(a.last.date)}${a.last.time ? ' · ' + fa(a.last.time) : ''}` : 'بدون تراکنش');
    const syncButton = () => `<div class="btns"><button class="btn primary" data-act="exSync">${icon('repeat')}همگام‌سازی پیامک‌ها</button></div>${window.Native ? '' : `
        <p class="note"><button class="link-btn" data-act="exGuide">راهنمای ساخت میانبر پیامک</button></p>`}`;

    function accountsView() {
      const { list, total } = accounts();
      const s = monthSummary(state.expenses, now().jy, now().jm), d = C.stats(state.debts, today());
      const pairs = transfers().length;
      const cards = list.map(a => `<button class="card acc" style="--c:${a.color}" data-act="exOpen" data-key="${esc(a.key)}">
          <span class="acc-top"><b>${esc(a.name)}</b><small>${a.out ? 'خارج از جمع کل' : a.manual ? 'حساب دستی' : ''}</small></span>
          <span class="acc-bal">${n(a.balance)}<small>تومان</small></span>
          <span class="acc-top"><small>${lastSeen(a)}</small>${a.sms > 1 ? `<small class="tag ${a.gaps.length ? 'bad' : ''}">${a.gaps.length ? `${fa(a.gaps.length)} مورد گم‌شده` : 'کامل است'}</small>` : ''}</span></button>`).join('');
      return `${summaryCard(s, 'موجودی همه حساب‌ها', total)}
        ${alerts()}
        ${d.receiveTotal || d.payTotal ? `<div class="panel">
          <div class="kv"><span>موجودی</span><span>${n(total)}</span></div>
          <div class="kv"><span>طلب از دیگران</span><span class="ok">${n(d.receiveTotal, true)}</span></div>
          <div class="kv"><span>بدهی و قسط</span><span class="late">${n(-d.payTotal)}</span></div>
          <div class="kv"><span>دارایی خالص</span><b>${n(total + d.receiveTotal - d.payTotal)} تومان</b></div></div>` : ''}
        ${pairs ? `<button class="banner" data-act="exPairs">${icon('repeat')}<div><b>${fa(pairs)} انتقال بین حساب‌های خودت؟</b><small>تأیید کن تا خرج و درآمد حساب نشود</small></div>${icon('next')}</button>` : ''}
        ${cards ? `<div class="cards">${cards}</div>` : '<div class="empty boxed"><b>هنوز حسابی نیست</b>پیامک‌های بانک را همگام کن تا حساب‌ها و موجودی‌شان خودکار ساخته شوند.</div>'}
        <div class="btns"><button class="btn" data-act="exNewAccount">${icon('plus')}حساب دستی</button><button class="btn" data-act="exPlan">${icon('chart')}پیش‌بینی</button></div>
        ${syncButton()}`;
    }

    // نمودار کوچک موجودی در طول ماه
    function spark(points) {
      if (points.length < 3) return '';
      const min = Math.min(...points), span = Math.max(...points) - min || 1;
      return `<svg class="spark" viewBox="0 0 300 60" preserveAspectRatio="none" aria-hidden="true"><polyline points="${points.map((v, i) => `${(i / (points.length - 1) * 300).toFixed(1)},${(56 - (v - min) / span * 52).toFixed(1)}`).join(' ')}"/></svg>`;
    }

    const gapRow = r => `<button class="row gap-row" data-act="exGap" data-id="${esc(r.e.id)}"><span class="date-chip" style="--c:var(--red)">${icon('alert')}</span>
      <span class="mid"><b>${r.gap < 0 ? 'برداشت' : 'واریز'} گم‌شده</b><small>پیامکش در اپ نیست · بزن تا ثبت شود</small></span><span class="end"><b class="late">${n(r.gap, true)}</b></span></button>`;

    function accountPage(a) {
      const m = A.monthOf(a, month.jy, month.jm);
      const days = new Map();
      for (const r of [...m.rows].reverse()) (days.get(r.e.date) || days.set(r.e.date, []).get(r.e.date)).push(r);
      const kv = (label, value, cls = '') => `<div class="kv"><span>${label}</span><span class="${cls}">${value}</span></div>`;
      return `<button class="btn back-btn" data-act="exBack">${icon('back')}همه حساب‌ها</button>
        <div class="money block"><small>${esc(a.name)} · ${lastSeen(a)}</small>
          <div class="big">${n(a.balance)}<small>تومان</small></div>${spark(m.rows.filter(r => r.after !== null).map(r => r.after))}
          <div class="btns"><button class="btn" data-act="exAccOut">${icon('arrowOut')}خرج</button><button class="btn" data-act="exAccIn">${icon('arrowIn')}واریز</button><button class="btn" data-act="exEditAccount">${icon('gear')}ویرایش</button></div></div>
        ${a.gaps.length ? `<button class="banner danger" data-act="exGaps">${icon('alert')}<div><b>${fa(a.gaps.length)} مورد گم‌شده</b><small>جمعاً ${n(a.gaps.reduce((t, r) => t + r.gap, 0), true)} تومان ثبت نشده</small></div>${icon('next')}</button>` : ''}
        <div class="chips">${monthChips()}</div>
        <div class="panel"><b class="h">صورت‌حساب ${C.MONTHS[month.jm - 1]}</b>
          ${kv('موجودی اول', n(m.open))}${kv('واریز', n(m.in, true), 'ok')}${kv('برداشت', n(-m.out), 'late')}
          ${m.round ? kv('رند شده', n(-m.round)) : ''}${m.gap ? kv('ثبت نشده', n(m.gap, true), 'late') : ''}${kv('موجودی آخر', `<b>${n(m.close)}</b>`)}
          <button class="btn block-btn" data-act="exExport">${icon('down')}خروجی اکسل این حساب</button></div>
        ${[...days].map(([date, rows]) => `<div><h2 class="day-head">${C.WEEKDAYS[C.weekday(date)]} ${dateText(date)}</h2><div class="list block">${rows.map(r => row(r.e, false, r) + (r.gap ? gapRow(r) : '')).join('')}</div></div>`).join('') || '<div class="empty boxed">در این ماه تراکنشی نیست.</div>'}`;
    }

    // همه موردهای گم‌شده یک حساب، در همه ماه‌ها
    function gapsSheet() {
      const a = byKey(page);
      openSheet('موردهای گم‌شده', `<p class="note">مانده این پیامک‌ها با پیامک قبلی نمی‌خواند، پس بینشان یک یا چند تراکنش هست که پیامکش به اپ نرسیده. اگر پیامک‌ها هنوز در گوشی‌ات هستند، عدد Limit را در میانبر بیشتر کن و دوباره همگام کن.</p>
        <div class="list block">${[...a.gaps].reverse().map(r => `<button class="row" data-act="exGap" data-id="${esc(r.e.id)}"><span class="date-chip" style="--c:var(--red)">${icon('alert')}</span>
          <span class="mid"><b>${r.gap < 0 ? 'برداشت' : 'واریز'} گم‌شده</b><small>پیش از ${dateText(r.e.date)} · ${fa(r.e.time)}</small></span><span class="end"><b class="late">${n(r.gap, true)}</b></span></button>`).join('')}</div>`);
    }

    function gapSheet(id) {
      const a = byKey(accounts().of(find(id))), i = a.rows.findIndex(r => r.e.id === id), r = a.rows[i];
      if (!r?.gap) return;
      let prev = i - 1;
      while (prev >= 0 && a.rows[prev].after === null) prev--;
      const before = a.rows[prev], dir = r.gap < 0 ? 'out' : 'in';
      closeAll();
      const el = openSheet(`${dir === 'out' ? 'برداشت' : 'واریز'} گم‌شده`, `<div class="center"><div class="big late">${n(r.gap, true)}<small>تومان</small></div></div>
        <div class="panel"><div class="kv"><span>${dateText(before.e.date)} ${fa(before.e.time)}</span><span>مانده ${n(before.after)}</span></div>
          <div class="kv"><span>${dateText(r.e.date)} ${fa(r.e.time)}</span><span>${r.e.dir === 'in' ? 'واریز' : 'برداشت'} ${M(r.e.amount)}</span></div>
          <div class="kv"><span>باید می‌ماند</span><span>${n(r.after - r.gap)}</span></div>
          <div class="kv"><span>مانده پیامک</span><b>${n(r.after)}</b></div></div>
        <p class="note">ممکن است یک تراکنش باشد یا جمع چند تا. اگر چند تا بوده، مبلغ یکی را ثبت کن؛ بقیه‌اش همین‌جا می‌ماند.</p>
        <button class="btn primary block-btn" data-a="fill">ثبت این تراکنش</button>`);
      $('[data-a=fill]', el).addEventListener('click', () => { closeSheet(); add(dir, { amount: Math.abs(r.gap), acc: a.key, before: id, date: r.e.date, time: r.e.time }); });
    }

    const transfers = () => A.transferPairs(state.expenses, accounts().of);
    function pairsSheet() {
      const pairs = transfers();
      if (!pairs.length) return;
      const el = openSheet('انتقال بین حساب‌ها', `<p class="note">این برداشت و واریزها هم‌مبلغ و نزدیک به هم‌اند. اگر پول را بین حساب‌های خودت جابه‌جا کرده‌ای، تأیید کن.</p>
        ${pairs.map(([a, b], i) => `<div class="setting"><span><b>${M(a.amount)} تومان</b><small>از ${esc(nameOf(a))} به ${esc(nameOf(b))} · ${dateText(a.date)}</small></span>
          <span><button class="mini-btn" data-yes="${i}">تأیید</button> <button class="mini-btn" data-no="${i}">نه</button></span></div>`).join('')}
        ${pairs.length > 1 ? '<button class="btn primary block-btn" data-all>تأیید همه</button>' : ''}`);
      el.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b || b.dataset.act) return;
        const yes = pair => pair.forEach(e => { e.cat = 'transfer'; });
        if (b.hasAttribute('data-all')) pairs.forEach(yes);
        else if (b.dataset.yes) yes(pairs[b.dataset.yes]);
        else if (b.dataset.no) pairs[b.dataset.no][0].noPair = true;
        else return;
        save(); closeSheet(); render(); pairsSheet();
      });
    }

    // بدون کلید: ساخت حساب دستی
    function accountForm(key) {
      const a = key ? byKey(key) : null, manual = !a || a.manual;
      let color = a?.color || COLORS[state.accounts.length % COLORS.length], out = Boolean(a?.out);
      const el = openSheet(a ? 'ویرایش حساب' : 'حساب تازه', `<form novalidate>
        ${textField('name', 'اسم حساب', a ? a.name : '', 'maxlength="30" placeholder="مثلاً پول نقد"')}
        ${manual ? moneyField('balance', 'موجودی الان (تومان)', a ? Math.max(0, a.balance) : 0, false) : '<p class="note">موجودی این حساب از آخرین پیامک بانک خوانده می‌شود.</p>'}
        <div class="field"><span>در جمع موجودی</span><div class="seg"><button type="button" data-out="" class="${out ? '' : 'on'}">حساب شود</button><button type="button" data-out="1" class="${out ? 'on' : ''}">حساب نشود</button></div></div>
        <div class="field"><span>رنگ</span><div class="colors">${COLORS.map(v => `<button type="button" data-color="${v}" class="${color === v ? 'on' : ''}" style="--c:${v}" aria-label="رنگ"></button>`).join('')}</div></div>
        <button type="submit" class="btn primary block-btn">ذخیره</button>
        ${a && a.manual ? '<button type="button" class="btn danger block-btn" data-del>حذف حساب</button>' : ''}</form>`);
      const form = $('form', el);
      form.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.dataset.color) { color = b.dataset.color; $$('[data-color]', form).forEach(x => x.classList.toggle('on', x === b)); }
        else if ('out' in b.dataset) { out = Boolean(b.dataset.out); $$('[data-out]', form).forEach(x => x.classList.toggle('on', x === b)); }
        else if ('del' in b.dataset) ask('این حساب حذف شود؟ تراکنش‌هایش می‌مانند ولی به حسابی وصل نیستند.', 'حذف', () => {
          state.expenses.forEach(e => { if (e.acc === key) delete e.acc; });
          state.accounts.splice(state.accounts.indexOf(a.meta), 1);
          page = null; mode = 'accounts';
          save(); closeAll(); render();
        });
      });
      form.addEventListener('submit', ev => {
        ev.preventDefault();
        const name = val(form, 'name');
        if (!name) return toast('اسم حساب را بنویس');
        const meta = a?.meta || { key: a ? a.key : 'm_' + C.uid().replace(/\W/g, ''), opening: 0 };
        Object.assign(meta, { name, color, out });
        // تراکنش‌های ثبت‌شده دست نمی‌خورند؛ فقط موجودی اولیه جابه‌جا می‌شود
        if (manual) meta.opening += C.parseAmount(val(form, 'balance')) - (a ? Math.max(0, a.balance) : 0);
        if (!a?.meta) state.accounts.push(meta);
        save(); closeAll(); render(); toast('ذخیره شد');
      });
    }

    const when = e => `${dateText(e.date)}${e.time ? ' · ' + fa(e.time) : ''}${nameOf(e) ? ' · ' + esc(nameOf(e)) : ''}`;
    const catName = e => (e.cat ? CATS[e.cat][0] : 'دسته‌بندی نشده');
    const signed = e => `<b class="${e.dir === 'in' ? 'ok' : ''}">${e.dir === 'in' ? '+' : ''}${M(e.amount)}</b>`;

    // r: ردیف دفتر حساب؛ به‌جای اسم حساب، مانده بعد از تراکنش را نشان می‌دهد
    const row = (e, withDate, r, pick) => `<button class="row ${pick && picked?.has(e.id) ? 'picked' : ''}" data-act="${pick && picked ? 'exPick' : 'exItem'}" data-id="${esc(e.id)}">
      <span class="date-chip" style="--c:${e.cat ? CATS[e.cat][1] : '#ffab4a'}">${e.cat ? catIcon(CATS[e.cat][3]) : icon('alert')}</span>
      <span class="mid"><b>${esc(e.note || catName(e))}</b><small>${e.note ? catName(e) + ' · ' : ''}${withDate ? when(e) : [e.time && fa(e.time), !r && esc(nameOf(e)), r && !e.bank && 'دستی'].filter(Boolean).join(' · ')}</small></span>
      <span class="end">${signed(e)}${!r ? '' : r.loose ? '<small class="soon">شاید تکراری</small>' : `<small>مانده ${n(r.after)}</small>`}</span></button>`;

    // ردیف‌ها به تفکیک روز
    function byDay(items) {
      const days = new Map();
      for (const e of items) (days.get(e.date) || days.set(e.date, []).get(e.date)).push(e);
      return [...days].map(([date, list]) => {
        const net = list.filter(e => e.cat !== 'transfer').reduce((s, e) => s + (e.dir === 'in' ? e.amount : -e.amount), 0);
        return `<div><h2 class="day-head">${C.WEEKDAYS[C.weekday(date)]} ${dateText(date)}<small class="${net > 0 ? 'ok' : ''}">${net > 0 ? '+' : net < 0 ? '−' : ''}${M(Math.abs(net))}</small></h2>
          <div class="list block">${list.map(e => row(e, false, null, true)).join('')}</div></div>`;
      }).join('');
    }

    function monthChips() {
      const all = new Map([[`${now().jy}-${now().jm}`, now()], [`${month.jy}-${month.jm}`, month]]);
      for (const e of state.expenses) { const { jy, jm } = C.iso2j(e.date); all.set(`${jy}-${jm}`, { jy, jm }); }
      return [...all.values()].sort((a, b) => b.jy - a.jy || b.jm - a.jm)
        .map(m => `<button class="chip ${m.jy === month.jy && m.jm === month.jm ? 'on' : ''}" data-act="exMonth" data-jy="${m.jy}" data-jm="${m.jm}">${C.MONTHS[m.jm - 1]}${m.jy === now().jy ? '' : ' ' + fa(m.jy)}</button>`).join('');
    }

    function summaryCard(s, title, value) {
      const net = value ?? s.in.total - s.out.total, when = value === undefined ? '' : ' ' + C.MONTHS[now().jm - 1];
      return `<div class="money block"><small>${title}</small>
        <div class="big">${net < 0 ? '−' : ''}${M(Math.abs(net))}<small>تومان</small></div>
        <div class="money-split"><div><span>${icon('arrowIn')}واریز${when}</span><b class="ok">${M(s.in.total)}</b></div>
          <div><span>${icon('arrowOut')}خرج${when}</span><b class="late">${M(s.out.total)}</b></div></div></div>`;
    }

    function catPanel(title, data, dir) {
      const budgets = dir === 'out' && account === null ? state.budgets : {};
      const cats = [...data.cats, ...Object.keys(budgets).filter(k => !data.cats.some(c => c[0] === k)).map(k => [k, 0])];
      if (!cats.length) return '';
      const top = cats[0][1] || 1, limit = k => (Object.hasOwn(budgets, k) ? budgets[k] : 0);
      return `<div class="panel"><b class="h">${title}</b>${cats.map(([k, v]) => `<button class="ex-cat" data-act="exCat" data-cat="${k}" data-dir="${dir}">
        <span class="kv"><span><em style="--c:${k ? CATS[k][1] : '#ffab4a'}">${k ? catIcon(CATS[k][3]) : icon('alert')}</em>${k ? CATS[k][0] : 'دسته‌بندی نشده'}</span>${limit(k) ? `<span class="${v > limit(k) ? 'late' : ''}">${M(v)} از ${M(limit(k))}</span>` : `<span>${M(v)} · ${fa(Math.round(v / (data.total || 1) * 100))}٪</span>`}</span>
        <span class="track ${limit(k) ? 'limit' : ''}"><i style="width:${Math.min(100, Math.max(v && 3, Math.round(v / (limit(k) || top) * 100)))}%;background:${v > limit(k) && limit(k) ? 'var(--red)' : k ? CATS[k][1] : '#ffab4a'}"></i></span></button>`).join('')}</div>`;
    }

    function view() {
      book = null;
      const a = page && byKey(page);
      if (a) return accountPage(a);
      const modes = `<div class="seg modes">${[['accounts', 'حساب‌ها'], ['list', 'تراکنش‌ها'], ['cats', 'دسته‌ها']].map(([v, l]) => `<button class="${mode === v ? 'on' : ''}" data-act="exMode" data-v="${v}">${l}</button>`).join('')}</div>`;
      if (mode === 'accounts') return modes + accountsView();
      const list0 = account === null ? state.expenses : state.expenses.filter(e => accounts().of(e) === account);
      const s = monthSummary(list0, month.jy, month.jm);
      const waiting = pending().length;
      const head = `${modes}<div class="chips">${monthChips()}</div>${accountChips()}`;
      if (mode === 'cats') return head + summaryCard(s, `تراز ${C.MONTHS[month.jm - 1]}`) + catsView(list0, s);
      return `${head}
        <input class="search" id="exSearch" placeholder="جستجوی توضیح، دسته، مبلغ…" value="${esc(search)}" aria-label="جستجوی تراکنش">
        ${summaryCard(s, `تراز ${C.MONTHS[month.jm - 1]}`)}
        ${waiting ? `<button class="banner" data-act="exSort">${icon('alert')}<div><b>${fa(waiting)} تراکنش دسته‌بندی نشده</b><small>یکی‌یکی و سریع ثبت کن</small></div>${icon('next')}</button>` : ''}
        <div class="chips">${[['all', 'همه'], ['out', 'خرج'], ['in', 'واریز'], ['new', 'دسته‌بندی نشده']].map(([k, l]) => `<button class="chip ${kind === k ? 'on' : ''}" data-act="exKind" data-v="${k}">${l}</button>`).join('')}
          ${catFilter === null ? '' : `<button class="chip on" data-act="exKind" data-v="${kind}">${catFilter ? CATS[catFilter][0] : 'بی‌دسته'} ✕</button>`}</div>
        <div class="btns top"><button class="btn" data-act="exPicking">${icon('check')}${picked ? 'پایان انتخاب' : 'انتخاب چندتایی'}</button><button class="btn" data-act="exExport">${icon('down')}خروجی اکسل</button></div>
        <div id="exList">${listHtml()}</div>
        ${picked ? `<div class="pickbar"><b>${fa(picked.size)} انتخاب</b><button class="mini-btn" data-act="exPickAll">همه</button><button class="mini-btn" data-act="exPickCat">انتخاب دسته</button></div>` : ''}`;
    }

    // تراکنش‌هایی که در فهرست دیده می‌شوند. جستجو در همه ماه‌هاست
    const fold = t => clean(String(t)).toLowerCase().replace(/\u200c/g, ' ');
    function shown() {
      const of = accounts().of, q = fold(search).trim();
      let list = account === null ? state.expenses : state.expenses.filter(e => of(e) === account);
      if (q) {
        const digits = q.replace(/[٬,\s]/g, '');
        list = list.filter(e => fold(`${e.note} ${catName(e)} ${nameOf(e)}`).includes(q) || (/^\d+$/.test(digits) && String(e.amount).includes(digits))).sort(newest);
      } else list = monthSummary(list, month.jy, month.jm).items;
      return list.filter(e => (kind === 'all' || (kind === 'new' ? !e.cat : e.dir === kind)) && (catFilter === null || (e.cat || '') === catFilter));
    }
    function listHtml() {
      const list = shown();
      return (byDay(list.slice(0, 300)) || '<div class="empty boxed">تراکنشی پیدا نشد.</div>') + (list.length > 300 ? `<p class="note">${fa(300)} مورد از ${fa(list.length)} نشان داده شد.</p>` : '');
    }
    document.addEventListener('input', ev => {
      if (ev.target.id === 'exSearch') { search = ev.target.value; $('#exList').innerHTML = listHtml(); }
    });

    // ---------- دسته‌ها: نمودار، مقایسه و بودجه ----------
    function catsView(list, s) {
      const six = I.sixMonths(list, month.jy, month.jm), max = Math.max(1, ...six.flatMap(m => [m.in, m.out]));
      const c = I.compare(list, month.jy, month.jm, today());
      const diff = c.before ? Math.round((c.now - c.before) / c.before * 100) : 0;
      const changes = c.cats.filter(x => x.now !== x.before).slice(0, 4);
      return `<div class="chart"><div class="chart-head"><b>۶ ماه اخیر</b><span class="tagpill">تومان</span></div>
          <div class="bars two">${six.map(m => `<div><small class="m">${C.short(m.out)}</small><span class="col"><i class="ghost" style="height:${m.in / max * 100}%"></i>${m.out ? `<i class="solid" style="height:${m.out / max * 100}%"></i>` : ''}</span><small>${C.MONTHS[m.jm - 1]}</small></div>`).join('')}</div>
          <div class="key"><span><i></i>خرج</span><span><i></i>واریز</span></div></div>
        ${c.before ? `<div class="panel" style="margin-top:12px"><b class="h">نسبت به ${c.current ? 'همین روز ' : ''}ماه قبل</b>
          <div class="kv"><span>کل خرج</span><span class="${diff > 0 ? 'late' : 'ok'}">${diff ? `${fa(Math.abs(diff))}٪ ${diff > 0 ? 'بیشتر' : 'کمتر'}` : 'بدون تغییر'}</span></div>
          ${changes.map(x => `<div class="kv"><span>${CATS[x.cat][0]}</span><span class="${x.now > x.before ? 'late' : 'ok'}">${M(Math.abs(x.now - x.before))} ${x.now > x.before ? 'بیشتر' : 'کمتر'}</span></div>`).join('')}</div>` : ''}
        <div style="margin-top:12px">${catPanel('خرج‌ها به تفکیک دسته', s.out, 'out') + catPanel('واریزها به تفکیک دسته', s.in, 'in') || '<div class="empty boxed">در این ماه تراکنشی ثبت نشده.</div>'}</div>
        <div class="btns"><button class="btn primary" data-act="exBudgets">${icon('chart')}بودجه ماهانه</button><button class="btn" data-act="exCats">${icon('gear')}دسته‌های من</button></div>`;
    }

    function budgetsSheet() {
      const spent = Object.fromEntries(monthSummary(state.expenses, now().jy, now().jm).out.cats);
      openSheet('بودجه ماهانه', `<p class="note">برای هر دسته سقف خرج ماهانه بگذار. وقتی ۸۰٪ آن خرج شود، در خانه خبر می‌دهیم.</p>
        ${Object.keys(CATS).filter(k => CATS[k][2] === 'out').map(k => `<button class="setting" data-act="exBudget" data-cat="${k}"><span class="cat-line"><em style="--c:${CATS[k][1]}">${catIcon(CATS[k][3])}</em><span>${CATS[k][0]}<small>این ماه ${M(spent[k] || 0)}</small></span></span>
          <b>${state.budgets[k] ? M(state.budgets[k]) : 'بدون سقف'}</b></button>`).join('')}`);
    }
    function budgetForm(k) {
      const el = openSheet(`بودجه ${CATS[k][0]}`, `<form novalidate>${moneyField('amount', 'سقف ماهانه (تومان)', state.budgets[k] || 0)}
        <button type="submit" class="btn primary block-btn">ذخیره</button>${state.budgets[k] ? '<button type="button" class="btn danger block-btn" data-del>برداشتن سقف</button>' : ''}</form>`);
      const done = amount => { if (amount) state.budgets[k] = amount; else delete state.budgets[k]; save(); closeAll(); render(); budgetsSheet(); };
      $('form', el).addEventListener('submit', ev => { ev.preventDefault(); done(C.parseAmount(val(el, 'amount'))); });
      $('[data-del]', el)?.addEventListener('click', () => done(0));
    }

    // ---------- پیش‌بینی و تکراری‌ها ----------
    const plan = () => I.forecast({ balance: accounts().total, debts: state.debts, recurs: state.recurs, list: state.expenses, today: today() });
    function planBanner() {
      if (!accounts().list.length) return '';
      const f = plan();
      if (!f.events.length) return '';
      const dues = f.events.filter(v => v.amount < 0).length;
      return `<button class="banner ${f.short ? 'danger' : ''}" data-act="exPlan">${icon(f.short ? 'alert' : 'chart')}<div><b>${f.short ? `${M(-f.short.after)} تومان کم داری` : `روزی ${M(f.daily)} تومان می‌توانی خرج کنی`}</b>
        <small>${f.short ? `برای «${esc(f.short.title)}» · ${dateText(f.short.date)}` : `با کنار گذاشتن ${fa(dues)} پرداخت ۳۰ روز آینده`}</small></div>${icon('next')}</button>`;
    }
    function planSheet() {
      const f = plan();
      openSheet('۳۰ روز آینده', `<div class="panel"><div class="kv"><span>موجودی الان</span><span>${n(accounts().total)}</span></div>
          <div class="kv"><span>موجودی آخر دوره</span><b class="${f.end < 0 ? 'late' : ''}">${n(f.end)}</b></div>
          <div class="kv"><span>خرج روزانه مجاز</span><b>${M(f.daily)} تومان</b></div></div>
        <div class="list block">${f.events.map(v => `<div class="row"><span class="mid"><b>${esc(v.title || 'بدون عنوان')}</b><small>${v.late ? 'معوق' : dateText(v.date)}${v.recur ? ' · تکراری' : ''}</small></span>
          <span class="end"><b class="${v.amount > 0 ? 'ok' : ''}">${n(v.amount, true)}</b><small class="${v.after < 0 ? 'late' : ''}">می‌ماند ${n(v.after)}</small></span></div>`).join('') || '<div class="empty">پرداختی در پیش نیست.</div>'}</div>
        <p class="note">خرج‌های روزمره و طلب‌هایی که هنوز نرسیده‌اند در این حساب نیستند.</p>
        <button class="btn block-btn" data-act="exRecurs">${icon('repeat')}تکراری‌های ماهانه</button>`);
    }

    const recurIdeas = () => I.findRecurring(state.expenses, state.recurs, today(), accounts().of);
    const recurTitle = r => r.title || (r.cat ? CATS[r.cat][0] : r.dir === 'in' ? 'واریز ماهانه' : 'خرج ماهانه');
    function recursSheet() {
      const ideas = recurIdeas(), mine = state.recurs.filter(r => !r.off);
      const line = r => `<span><b>${esc(recurTitle(r))}</b><small>${r.dir === 'in' ? 'واریز' : 'خرج'} ${M(r.amount)} · روز ${fa(r.day)} هر ماه${r.months ? ` · ${fa(r.months)} ماه پشت سر هم` : ''}</small></span>`;
      const el = openSheet('تکراری‌های ماهانه', `<p class="note">حقوق، اجاره، اشتراک و قبض‌هایی که هر ماه تکرار می‌شوند در پیش‌بینی موجودی حساب می‌شوند. قسط و چک را اینجا نیاور؛ خودشان حساب شده‌اند.</p>
        ${ideas.length ? `<h2>پیدا شده</h2>${ideas.map((r, i) => `<div class="setting">${line(r)}<span><button class="mini-btn" data-yes="${i}">افزودن</button> <button class="mini-btn" data-no="${i}">نه</button></span></div>`).join('')}` : ''}
        ${mine.length ? `<h2>ثبت‌شده</h2>${mine.map(r => `<div class="setting">${line(r)}<button class="mini-btn" data-edit="${r.id}">ویرایش</button></div>`).join('')}` : ''}
        ${ideas.length || mine.length ? '' : '<div class="empty boxed">هنوز موردی نیست. بعد از سه ماه سابقه، خودکار پیدا می‌شوند.</div>'}
        <button class="btn primary block-btn" data-new>${icon('plus')}مورد تازه</button>`);
      el.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b || b.dataset.act) return;
        if ('new' in b.dataset) return recurForm();
        if (b.dataset.edit) return recurForm(state.recurs.find(r => r.id === b.dataset.edit));
        const { months, ...idea } = ideas[b.dataset.yes ?? b.dataset.no];
        state.recurs.push({ ...idea, title: recurTitle(idea), id: C.uid(), off: 'no' in b.dataset });
        save(); closeAll(); render(); recursSheet();
      });
    }
    // preset: مورد موجود، یا مشخصات اولیه بدون شناسه
    function recurForm(preset = {}) {
      let dir = preset.dir || 'out';
      const el = openSheet(preset.id ? 'ویرایش تکراری' : 'تکراری تازه', `<form novalidate>${textField('title', 'عنوان', preset.title || '', 'maxlength="60" placeholder="مثلاً اجاره"')}
        <div class="field"><span>نوع</span><div class="seg">${[['out', 'خرج'], ['in', 'واریز']].map(([v, l]) => `<button type="button" data-way="${v}" class="${dir === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        ${moneyField('amount', 'مبلغ (تومان)', preset.amount || 0, false)}${textField('day', 'روز ماه (۱ تا ۳۱)', preset.day ? fa(preset.day) : '', 'inputmode="numeric" maxlength="2"')}
        <button type="submit" class="btn primary block-btn">ذخیره</button>${preset.id ? '<button type="button" class="btn danger block-btn" data-del>حذف</button>' : ''}</form>`);
      const form = $('form', el);
      const done = () => { save(); closeAll(); render(); recursSheet(); };
      form.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (b?.dataset.way) { dir = b.dataset.way; $$('[data-way]', form).forEach(x => x.classList.toggle('on', x === b)); }
        else if (b && 'del' in b.dataset) { state.recurs.splice(state.recurs.indexOf(preset), 1); done(); }
      });
      form.addEventListener('submit', ev => {
        ev.preventDefault();
        const title = val(form, 'title'), amount = C.parseAmount(val(form, 'amount')), day = C.parseAmount(val(form, 'day'));
        if (!title) return toast('عنوان را بنویس');
        if (!amount) return toast('مبلغ را وارد کن');
        if (day < 1 || day > 31) return toast('روز باید بین ۱ و ۳۱ باشد');
        const item = { title, amount, day, dir, cat: preset.cat || null, off: false };
        if (preset.id) Object.assign(preset, item); else state.recurs.push({ id: C.uid(), ...item });
        done();
      });
    }

    // ---------- قسط و طلب پرداخت‌شده ----------
    const dues = () => I.dueMatches(state.debts, state.expenses);
    function settle(m) {
      m.it.paidAmount = m.it.amount; m.it.paidAt = m.e.date;
      m.e.link = m.it.id; m.e.cat = m.e.dir === 'out' ? 'debt' : 'collect'; m.e.note = m.e.note || m.d.title;
    }
    function duesSheet() {
      const list = dues();
      if (!list.length) return;
      const el = openSheet('این‌ها پرداخت شده‌اند؟', `<p class="note">مبلغ این تراکنش‌ها با سررسیدهایت یکی است. با تأیید، سررسید تسویه می‌شود.</p>
        ${list.map((m, i) => `<div class="setting"><span><b>${esc(m.d.title)} · ${M(m.e.amount)}</b><small>سررسید ${dateText(m.it.due)} · ${m.e.dir === 'in' ? 'واریز' : 'برداشت'} ${dateText(m.e.date)}${nameOf(m.e) ? ' · ' + esc(nameOf(m.e)) : ''}</small></span>
          <span><button class="mini-btn" data-yes="${i}">تأیید</button> <button class="mini-btn" data-no="${i}">نه</button></span></div>`).join('')}
        ${list.length > 1 ? '<button class="btn primary block-btn" data-all>تأیید همه</button>' : ''}`);
      el.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b || b.dataset.act) return;
        if ('all' in b.dataset) list.forEach(settle);
        else if (b.dataset.yes) settle(list[b.dataset.yes]);
        else { const m = list[b.dataset.no]; m.e.skip = [...(m.e.skip || []), m.it.id]; }
        save(); closeAll(); render(); duesSheet();
      });
    }

    // پیام‌های خانه و صفحه حساب‌ها
    function alerts(home) {
      const banner = (act, ic, title, small, cls = '') => `<button class="banner ${cls}" data-act="${act}">${icon(ic)}<div><b>${title}</b><small>${small}</small></div>${icon('next')}</button>`;
      const found = dues().length, ideas = home ? 0 : recurIdeas().length;
      const spent = Object.fromEntries(monthSummary(state.expenses, now().jy, now().jm).out.cats);
      const over = Object.entries(state.budgets).filter(([k, v]) => (spent[k] || 0) >= v * 0.8).sort((a, b) => spent[b[0]] / b[1] - spent[a[0]] / a[1]);
      const [k, limit] = over[0] || [], left = k ? limit - spent[k] : 0;
      return planBanner()
        + (found ? banner('exDues', 'check', `${fa(found)} سررسید پرداخت شده؟`, 'تراکنش هم‌مبلغش پیدا شد') : '')
        + (k ? banner('exBudgetView', 'alert', left < 0 ? `بودجه ${CATS[k][0]} رد شد` : `${M(left)} از بودجه ${CATS[k][0]} مانده`, `${M(spent[k])} از ${M(limit)}${over.length > 1 ? ` · و ${fa(over.length - 1)} دسته دیگر` : ''}`, left < 0 ? 'danger' : '') : '')
        + (ideas ? banner('exRecurs', 'repeat', `${fa(ideas)} مورد تکراری ماهانه`, 'به پیش‌بینی اضافه شود؟') : '');
    }

    // ---------- انتخاب چندتایی و خروجی ----------
    function pickCat() {
      const items = state.expenses.filter(e => picked.has(e.id));
      if (!items.length) return toast('اول چند تراکنش را انتخاب کن');
      const dir = items[0].dir;
      if (items.some(e => e.dir !== dir)) return toast('فقط خرج‌ها یا فقط واریزها را انتخاب کن');
      const el = openSheet(`دسته برای ${fa(items.length)} تراکنش`, chips(dir, null));
      const choose = cat => { items.forEach(e => { e.cat = cat; }); picked = null; save(); closeAll(); render(); toast('دسته‌بندی شد'); };
      el.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (b?.dataset.cat) choose(b.dataset.cat);
        else if (b?.hasAttribute('data-newcat')) catForm(dir, null, c => { if (c.dir === dir) choose(c.id); });
      });
    }
    const csvDate = iso => { const j = C.iso2j(iso); return `${j.jy}/${String(j.jm).padStart(2, '0')}/${String(j.jd).padStart(2, '0')}`; };
    function exportCsv(rows, name) {
      if (!rows.length) return toast('تراکنشی برای خروجی نیست');
      sendFile(`sabokbar-${name}.csv`, I.toCsv([['تاریخ', 'ساعت', 'حساب', 'نوع', 'مبلغ (تومان)', 'دسته', 'توضیح', 'مانده'],
        ...rows.map(({ e, after }) => [csvDate(e.date), e.time, C.enDigits(nameOf(e)), e.dir === 'in' ? 'واریز' : 'خرج', e.amount, catName(e), e.note, after ?? e.bal ?? ''])]), 'text/csv');
    }

    // ---------- دریافت پیامک ----------
    function merge(items) {
      const have = new Set(state.expenses.map(e => e.id));
      const fresh = items.filter(x => !have.has(x.id));
      for (const x of items) {
        const old = find(x.id);
        if (old) Object.assign(old, { acct: old.acct || x.acct, bal: x.bal }, x.extra ? { extra: x.extra } : {});
      }
      state.expenses.push(...fresh.map(x => ({ ...x, cat: null, note: '' })));
      return fresh;
    }
    // بی‌صدا: صفحه‌ای باز نمی‌شود و ماه انتخاب‌شده عوض نمی‌شود
    function absorb(text, day = today()) {
      const { items } = parseSms(text, day);
      return { items, fresh: merge(items) };
    }
    // پاسخ‌هایی که در پنجره یا اعلان اندروید داده شده‌اند
    function applyAnswers(list) {
      for (const a of list) {
        if (a.pay) {
          const x = C.openItems(state.debts).find(o => o.it.id === a.pay);
          if (x) { x.it.paidAmount = x.it.amount; x.it.paidAt = C.dayOf(a.at); }
        }
        const got = a.body && absorb(String(a.body).replace(/={3,}/g, ' '), C.dayOf(a.at)).items[0], e = got && find(got.id);
        if (!e) continue;
        const x = a.link && C.openItems(state.debts).find(o => o.it.id === a.link);
        if (x) settle({ ...x, e }); else if (fits(a.cat, e.dir)) e.cat = a.cat;
        if (a.note) e.note = String(a.note).slice(0, 200);
      }
    }
    const topCats = dir => {
      const used = {};
      for (const e of state.expenses) if (e.dir === dir && e.cat && fits(e.cat, dir) && CATS[e.cat][2] === dir) used[e.cat] = (used[e.cat] || 0) + 1;
      const first = dir === 'out' ? ['food', 'shopping'] : ['salary', 'work'];
      return [...new Set([...Object.keys(used).sort((a, b) => used[b] - used[a]), ...first])].slice(0, 2).map(id => ({ id, label: CATS[id][0] }));
    };

    function importText(text) {
      const { items, skipped } = parseSms(text, today());
      if (!items.length) { toast('پیامک بانکی در متن پیدا نشد'); return false; }
      const fresh = merge(items);
      // ماه تازه‌ترین پیامک نشان داده می‌شود
      kind = 'all'; catFilter = null; account = null;
      const j = C.iso2j(items.reduce((a, b) => (b.date > a.date ? b : a)).date);
      month = { jy: j.jy, jm: j.jm };
      save(); closeAll(); render();
      toast(fresh.length ? `${fa(fresh.length)} تراکنش تازه${skipped ? ` · ${fa(skipped)} پیام نامربوط` : ''}` : 'همه قبلاً ثبت شده‌اند');
      search = ''; picked = null;
      if (transfers().length) pairsSheet();
      else if (dues().length) duesSheet();
      else if (fresh.length) sorter();
      return true;
    }

    function openPaste() {
      const el = openSheet('چسباندن پیامک‌ها', `<form novalidate><label class="field"><span>متن کپی‌شده را اینجا بچسبان</span><textarea class="input" name="sms" rows="7" dir="auto"></textarea></label>
        <button type="submit" class="btn primary block-btn">خواندن</button></form>`);
      const form = $('form', el);
      form.addEventListener('submit', ev => { ev.preventDefault(); importText(val(form, 'sms')); });
    }
    const WAIT = 'sabok.smsSync';
    const readClipboard = async () => { try { return await navigator.clipboard.readText(); } catch (e) { return null; } };
    // دکمه همگام‌سازی: میانبر اجرا می‌شود و وقتی کاربر برگشت، ادامه می‌دهیم
    function sync() {
      if (window.Native) return app.nativeSync();
      localStorage.setItem(WAIT, Date.now());
      location.href = 'shortcuts://run-shortcut?name=' + SHORTCUT;
    }
    async function resume() {
      const started = Number(localStorage.getItem(WAIT));
      if (!started || document.hidden) return;
      localStorage.removeItem(WAIT);
      if (Date.now() - started > 10 * 60000) return;
      const text = await readClipboard();
      if (text && parseSms(text, today()).items.length) return importText(text);
      // آیفون خواندن کلیپ‌بورد را بدون یک لمس اجازه نمی‌دهد
      closeAll();
      const el = openSheet('پیامک‌ها آماده‌اند', `<p class="note">برای وارد کردن، دکمه زیر را بزن. اگر آیفون «Paste» را نشان داد، آن را انتخاب کن.</p>
        <button class="btn primary block-btn" data-a="get">${icon('down')}دریافت پیامک‌ها</button>`);
      $('[data-a=get]', el).addEventListener('click', async () => {
        const got = await readClipboard();
        if (got === null) return openPaste();
        importText(got);
      });
    }
    document.addEventListener('visibilitychange', () => setTimeout(resume, 300));
    setTimeout(resume, 600);

    function guide() {
      const step = (n, html) => `<div class="step"><em>${fa(n)}</em><div>${html}</div></div>`;
      openSheet('گرفتن پیامک‌های بانک', `<p class="note">یک بار این پنج اکشن را در برنامه <b>Shortcuts</b> بساز (iOS 26 یا بالاتر). اسم میانبر دقیقاً <b dir="ltr">${SHORTCUT}</b> باشد و فقط یکی با این اسم داشته باشی.</p><div class="panel">
        ${step(1, '<b dir="ltr">Find Message</b> بدون فیلتر. <b dir="ltr">Sort by: Date</b>، <b dir="ltr">Latest First</b>، <b dir="ltr">Limit: 300</b>')}
        ${step(2, '<b dir="ltr">Combine Text</b> روی <b dir="ltr">Body</b> پیام‌ها، با جداکننده <b dir="ltr">Custom</b>: <b dir="ltr">=====</b>')}
        ${step(3, '<b dir="ltr">Match Text</b>: الگو را از دکمه زیر کپی کن و در <b dir="ltr">Pattern</b> بچسبان. ورودی‌اش <b dir="ltr">Combined Text</b> باشد.')}
        ${step(4, '<b dir="ltr">Combine Text</b> روی <b dir="ltr">Matches</b>، باز با جداکننده <b dir="ltr">=====</b>')}
        ${step(5, '<b dir="ltr">Copy to Clipboard</b> با ورودی <b dir="ltr">Combined Text</b> مرحله ۴')}</div>
        <button class="btn primary block-btn" data-act="exPattern">${icon('list')}کپی الگو</button>
        <p class="note">الگو فقط پیامک‌های دارای «مانده» یا «موجودی» را نگه می‌دارد. هر بار «همگام‌سازی» را بزن و بعد به سبک‌بار برگرد. متن پیامک‌ها در اپ نگه داشته نمی‌شود، فقط مبلغ، زمان، بانک و مانده.</p>
        <button class="btn block-btn" data-act="exPaste">وارد کردن دستی متن</button>`);
    }

    // ---------- دسته‌بندی ----------
    const chips = (dir, selected) => {
      // «بین حساب‌ها» و «حساب نشود» همیشه آخر
      const keys = Object.keys(CATS).filter(k => fits(k, dir)).sort((a, b) => (CATS[a][2] === 'both') - (CATS[b][2] === 'both'));
      return `<div class="cats">${keys.map(k => `<button type="button" class="cat ${selected === k ? 'on' : ''}" data-cat="${k}" style="--c:${CATS[k][1]}"><i>${catIcon(CATS[k][3])}</i>${CATS[k][0]}</button>`).join('')}
        <button type="button" class="cat new" data-newcat><i>${icon('plus')}</i>دسته تازه</button></div>`;
    };

    // ---------- دسته‌های شخصی ----------
    function applyCats() { setCustom(state.cats); save(); }

    function catForm(dir, existing, done) {
      const c = existing || { label: '', color: COLORS[0], icon: 'star', dir };
      let { color, icon: chosen } = c;
      let way = c.dir;
      const el = openSheet(existing ? 'ویرایش دسته' : 'دسته تازه', `<form novalidate>
        ${textField('label', 'اسم دسته', c.label, 'maxlength="30"')}
        ${existing ? '' : `<div class="field"><span>برای</span><div class="seg">${[['out', 'خرج'], ['in', 'واریز']].map(([v, l]) => `<button type="button" data-way="${v}" class="${way === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>`}
        <div class="field"><span>آیکن</span><div class="icon-grid">${Object.keys(ICONS).filter(k => k !== 'ban').map(k => `<button type="button" data-ic="${k}" class="${chosen === k ? 'on' : ''}" aria-label="آیکن ${k}">${catIcon(k)}</button>`).join('')}</div></div>
        <div class="field"><span>رنگ</span><div class="colors">${COLORS.map(v => `<button type="button" data-color="${v}" class="${color === v ? 'on' : ''}" style="--c:${v}" aria-label="رنگ"></button>`).join('')}</div></div>
        <button type="submit" class="btn primary block-btn">ذخیره</button></form>`);
      const form = $('form', el);
      const mark = (attr, button) => $$(`[data-${attr}]`, form).forEach(x => x.classList.toggle('on', x === button));
      form.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.dataset.way) { way = b.dataset.way; mark('way', b); }
        else if (b.dataset.ic) { chosen = b.dataset.ic; mark('ic', b); }
        else if (b.dataset.color) { color = b.dataset.color; mark('color', b); }
      });
      form.addEventListener('submit', ev => {
        ev.preventDefault();
        const label = val(form, 'label');
        if (!label) return toast('اسم دسته را بنویس');
        if (Object.entries(CATS).some(([k, v]) => k !== existing?.id && v[0] === label && v[2] === way)) return toast('دسته‌ای با این اسم هست');
        const item = { id: existing?.id || 'c_' + C.uid().replace(/\W/g, ''), label, color, icon: chosen, dir: way };
        if (existing) Object.assign(existing, item);
        else state.cats.push(item);
        applyCats();
        closeSheet();
        done(item);
      });
    }

    function manageCats() {
      const el = openSheet('دسته‌های من', `${state.cats.map(c => `<div class="setting"><span class="cat-line"><em style="--c:${c.color}">${catIcon(c.icon)}</em><span>${esc(c.label)}<small>${c.dir === 'in' ? 'واریز' : 'خرج'}</small></span></span>
          <span><button class="mini-btn" data-edit="${c.id}">ویرایش</button> <button class="mini-btn" data-del="${c.id}">حذف</button></span></div>`).join('') || '<div class="empty boxed"><b>دسته شخصی نداری</b>دسته‌های خودت را بساز، مثلاً «حیوان خانگی».</div>'}
        <button class="btn primary block-btn" data-add>${icon('plus')}دسته تازه</button>`);
      const reopen = () => { closeSheet(); render(); manageCats(); };
      el.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.hasAttribute('data-add')) catForm('out', null, reopen);
        else if (b.dataset.edit) catForm(null, state.cats.find(c => c.id === b.dataset.edit), reopen);
        else if (b.dataset.del) {
          ask('این دسته حذف شود؟ تراکنش‌هایش «دسته‌بندی نشده» می‌شوند.', 'حذف', () => {
            state.cats.splice(state.cats.findIndex(c => c.id === b.dataset.del), 1);
            state.expenses.forEach(e => { if (e.cat === b.dataset.del) e.cat = null; });
            state.recurs.forEach(r => { if (r.cat === b.dataset.del) r.cat = null; });
            delete state.budgets[b.dataset.del];
            applyCats();
            catFilter = null;
            reopen();
          });
        }
      });
    }

    // بدون شناسه: موارد دسته‌بندی‌نشده پشت سر هم
    function sorter(id, skip = new Set()) {
      const queue = pending().filter(e => !skip.has(e.id));
      const e = id ? find(id) : queue[0];
      if (!e) { toast('همه دسته‌بندی شدند'); return; }
      const guess = e.cat ? null : I.suggestCat(state.expenses, e, accounts().of);
      const el = openSheet(id ? (e.cat ? 'ویرایش تراکنش' : 'تراکنش تازه') : `دسته‌بندی · ${fa(queue.length)} مانده`, `<div class="center"><div class="label">${e.dir === 'in' ? 'واریز' : 'برداشت'}</div><div class="big ${e.dir === 'in' ? 'ok' : ''}">${M(e.amount)}<small>تومان</small></div><p class="note">${when(e)}</p></div>
        ${textField('note', 'بابت چی؟ (اختیاری، قبل از انتخاب دسته)', e.note)}
        ${guess ? `<button class="btn primary block-btn" data-cat="${guess}">${catIcon(CATS[guess][3])}پیشنهاد: ${CATS[guess][0]}</button>` : ''}
        ${chips(e.dir, e.cat)}
        ${id && !e.link ? `<button class="btn block-btn" data-a="recur">${icon('repeat')}هر ماه تکرار می‌شود</button>` : ''}
        <div class="btns">${id ? '<button class="btn primary" data-a="save">ذخیره</button><button class="btn danger" data-a="delete">حذف</button>' : '<button class="btn" data-a="skip">بعداً</button>'}</div>`);
      const next = () => { closeSheet(); render(); if (!id) sorter(null, skip); };
      const choose = cat => { e.cat = cat; e.note = val(el, 'note'); save(); next(); };
      el.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.hasAttribute('data-newcat')) catForm(e.dir, null, c => { if (c.dir === e.dir) choose(c.id); });
        else if (b.dataset.cat) choose(b.dataset.cat);
        else if (b.dataset.a === 'recur') { const note = val(el, 'note'); closeSheet(); recurForm({ title: note || (e.cat ? CATS[e.cat][0] : ''), amount: e.amount, dir: e.dir, day: C.iso2j(e.date).jd, cat: e.cat }); }
        else if (b.dataset.a === 'skip') { skip.add(e.id); next(); }
        else if (b.dataset.a === 'save') { e.note = val(el, 'note'); save(); next(); }
        else if (b.dataset.a === 'delete') {
          // پیامک حذف‌شده «حساب نشود» می‌ماند تا دوباره وارد نشود
          ask('این تراکنش حذف شود؟', 'حذف', () => {
            if (e.bank) e.cat = 'ignore';
            else state.expenses.splice(state.expenses.indexOf(e), 1);
            save(); next();
          });
        }
      });
    }

    // preset: پر کردن جای خالی یک حساب، یا ثبت از صفحه حساب
    function add(dir, preset = {}) {
      let cat = dir === 'in' ? 'otherin' : 'other', acc = preset.acc || '';
      const { list } = accounts();
      const el = openSheet(dir === 'in' ? 'واریز دستی' : 'خرج دستی', `<form novalidate>${moneyField('amount', 'مبلغ (تومان)', preset.amount || 0, !preset.before)}
        ${list.length ? `<div class="field"><span>حساب</span><div class="chips names">${[{ key: '', name: 'بدون حساب' }, ...list].map(a => `<button type="button" class="chip ${acc === a.key ? 'on' : ''}" data-acc="${esc(a.key)}">${esc(a.name)}</button>`).join('')}</div></div>` : ''}
        ${textField('note', 'بابت چی؟')}
        ${chips(dir, cat)}
        ${dateField('date', 'تاریخ', preset.date || today())}
        <button type="submit" class="btn primary block-btn">ذخیره</button></form>`);
      const form = $('form', el);
      form.addEventListener('click', ev => {
        if (ev.target.closest('[data-newcat]')) {
          return catForm(dir, null, c => {
            if (c.dir !== dir) return;
            cat = c.id;
            $('.cats', form).outerHTML = chips(dir, cat);
          });
        }
        const chip = ev.target.closest('[data-acc]');
        if (chip) { acc = chip.dataset.acc; $$('[data-acc]', form).forEach(x => x.classList.toggle('on', x === chip)); return; }
        const b = ev.target.closest('[data-cat]');
        if (!b) return;
        cat = b.dataset.cat;
        $$('[data-cat]', form).forEach(x => x.classList.toggle('on', x === b));
      });
      form.addEventListener('submit', ev => {
        ev.preventDefault();
        const amount = C.parseAmount(val(form, 'amount'));
        if (!amount) return toast('مبلغ را وارد کن');
        const date = val(form, 'date') || today();
        const fills = preset.before && acc === preset.acc;
        state.expenses.push({ id: C.uid(), amount, dir, date, time: fills && date === preset.date ? preset.time : '', bank: '', acct: '', cat, note: val(form, 'note'),
          ...(acc ? { acc } : {}), ...(fills ? { before: preset.before } : {}) });
        const j = C.iso2j(date);
        month = { jy: j.jy, jm: j.jm };
        save(); closeAll(); render(); toast('ثبت شد');
      });
    }

    return {
      view,
      pendingCount: () => pending().length,
      // برای خانه
      homeCard: () => {
        book = null;
        const s = monthSummary(state.expenses, now().jy, now().jm), { list, total } = accounts();
        return `<button class="plain" data-act="exAccounts">${list.length ? summaryCard(s, `موجودی ${fa(list.length)} حساب`, total) : summaryCard(s, `تراز ${C.MONTHS[now().jm - 1]}`)}</button>`;
      },
      alerts, importText, absorb, applyAnswers, topCats, sorter,
      isSms: text => parseSms(text, today()).items.length > 0,
      back: () => { if (page === null) return false; page = null; render(true); return true; },
      reset: () => { page = null; search = ''; picked = null; },
      recent: n => state.expenses.filter(e => e.cat !== 'ignore').sort(newest).slice(0, n).map(e => row(e, true)).join(''),
      actions: {
        exSync: sync,
        exCats: manageCats,
        exPaste: () => { closeAll(); openPaste(); },
        exGuide: guide,
        exPattern: async () => {
          try { await navigator.clipboard.writeText(PATTERN); toast('الگو کپی شد'); } catch (e) { toast('کپی نشد'); }
        },
        exAccounts: () => { mode = 'accounts'; go('tx'); },
        exAll: () => { mode = 'list'; account = null; go('tx'); },
        exOpen: b => { page = b.dataset.key; const last = byKey(page).last; if (last) { const j = C.iso2j(last.date); month = { jy: j.jy, jm: j.jm }; } scrollTo(0, 0); render(true); },
        exBack: () => { page = null; scrollTo(0, 0); render(true); },
        exNewAccount: () => accountForm(),
        exEditAccount: () => accountForm(page),
        exAccOut: () => add('out', { acc: page }),
        exAccIn: () => add('in', { acc: page }),
        exGaps: gapsSheet,
        exGap: b => gapSheet(b.dataset.id),
        exPairs: pairsSheet,
        exDues: duesSheet,
        exPlan: planSheet,
        exRecurs: () => { closeAll(); recursSheet(); },
        exBudgets: budgetsSheet,
        exBudget: b => budgetForm(b.dataset.cat),
        exBudgetView: () => { mode = 'cats'; account = null; month = now(); go('tx'); },
        exPicking: () => { picked = picked ? null : new Set(); render(); },
        exPick: b => { if (!picked.delete(b.dataset.id)) picked.add(b.dataset.id); render(); },
        exPickAll: () => { shown().forEach(e => picked.add(e.id)); render(); },
        exPickCat: pickCat,
        exExport: () => {
          const a = page && byKey(page);
          if (a) exportCsv(a.rows, C.enDigits(a.name).replace(/[^\w\u0600-\u06ff]+/g, '-'));
          else exportCsv(shown().map(e => ({ e })), search ? 'search' : `${month.jy}-${month.jm}`);
        },
        exSort: () => sorter(),
        exItem: b => sorter(b.dataset.id),
        exAddOut: () => { closeAll(); add('out'); },
        exAddIn: () => { closeAll(); add('in'); },
        exAccount: b => { account = b.dataset.v ?? null; render(); },
        exMonth: b => { month = { jy: Number(b.dataset.jy), jm: Number(b.dataset.jm) }; catFilter = null; render(); },
        exKind: b => { kind = b.dataset.v; catFilter = null; render(); },
        exMode: b => { mode = b.dataset.v; search = ''; picked = null; render(); },
        exCat: b => { mode = 'list'; kind = b.dataset.dir; catFilter = b.dataset.cat; search = ''; scrollTo(0, 0); render(); }
      }
    };
  };
})(this);
