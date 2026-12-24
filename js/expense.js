/* هزینه‌ها: خواندن پیامک برداشت بانک و دسته‌بندی سریع. */
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : root.Core;

  // [نام، رنگ، جهت] — in برای واریز، out برای خرج، both برای هر دو
  const CATS = {
    food: ['خوراک', '#fbd59c', 'out'], cafe: ['کافه و رستوران', '#f5c3d3', 'out'], transport: ['رفت‌وآمد', '#b7e0dc', 'out'], shopping: ['خرید', '#d9c6f6', 'out'],
    bills: ['قبض و شارژ', '#c9d9f5', 'out'], home: ['خانه', '#e6d3bd', 'out'], health: ['سلامت', '#c7e8c0', 'out'], fun: ['تفریح', '#f6e59a', 'out'],
    gift: ['هدیه و کمک', '#f3bfb3', 'out'], debt: ['قسط و بدهی', '#cfd3d8', 'out'], other: ['سایر', '#dfe2e4', 'out'],
    salary: ['حقوق', '#bfe8c8', 'in'], work: ['درآمد کاری', '#b7e0dc', 'in'], collect: ['وصول طلب', '#d9c6f6', 'in'],
    giftin: ['هدیه', '#f5c3d3', 'in'], otherin: ['سایر واریز', '#dfe2e4', 'in'],
    // این دو در جمع‌ها حساب نمی‌شوند
    transfer: ['بین حساب‌های خودم', '#eeeeee', 'both'], ignore: ['حساب نشود', '#eeeeee', 'both']
  };
  const fits = (cat, dir) => Object.hasOwn(CATS, cat) && (CATS[cat][2] === dir || CATS[cat][2] === 'both');

  const clean = s => C.enDigits(String(s)).replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/(\d)[٬,](?=\d)/g, '$1');

  // تاریخ پیامک: «۱۴۰۵.۱۰.۰۳» (بلو) یا «۰۹۳۰-۲۰:۴۹» بدون سال (ملی)
  function smsDate(text, today) {
    const full = text.match(/\b(1[34]\d\d)[./-](\d{1,2})[./-](\d{1,2})\b/);
    const short = full ? null : text.match(/\b(\d\d)(\d\d)-(\d{1,2}:\d\d)\b/);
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
      /(?<![\d/.:-])(\d{4,})-(?!\d)/, /(?<![\d/.])-(\d{4,})(?![\d:/-])/]);
    if (out) return { dir: 'out', value: out };
    const inn = first([/(\d{4,})\s*(?:ریال|تومان)?\s*به حساب/, /(?<![\d/.:-])(\d{4,})\+/, /\+(\d{4,})(?![\d:/])/, /واریز[^\d\n]{0,25}(\d{4,})(?![\d-])/]);
    if (inn) return { dir: 'in', value: inn };
    const other = first([/(?:خرید|انتقال|پرداخت|کارمزد)[^\d\n+]{0,25}(\d{4,})(?![\d+])/]);
    return other ? { dir: 'out', value: other } : null;
  }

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
    const bank = BANKS.find(name => new RegExp(`(?:بانک[ \\t]*|^[ \\t]*)${name}(?![\u0600-\u06ff])`, 'm').test(text)) || (/بلوبانک/.test(text) ? 'بلو' : 'بانک');
    // فقط چهار رقم آخر حساب یا کارت نگه داشته می‌شود
    const acct = ((text.match(/(?:حساب|کارت)[ \t]*:?[ \t]*[\d*.-]*?(\d{3,4})(?![\d*.-])/) || [])[1]) || '';
    return { id: `${bank}-${when.date}-${when.time}-${amount}-${balance[1]}`.replace(/:/g, ''), amount, dir: found.dir, bank, acct, ...when };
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

  function normalizeExpenses(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(e => e && typeof e.id === 'string' && /^[^"'<>&\s]{1,80}$/.test(e.id) && Number.isFinite(+e.amount) && +e.amount > 0 && /^\d{4}-\d\d-\d\d$/.test(e.date))
      .map(e => {
        const dir = e.dir === 'in' ? 'in' : 'out';
        return {
          id: e.id, amount: Math.round(+e.amount), dir, date: e.date, time: /^\d\d:\d\d$/.test(e.time) ? e.time : '',
          bank: String(e.bank || '').slice(0, 20), acct: /^\d{3,4}$/.test(e.acct) ? e.acct : '', cat: fits(e.cat, dir) ? e.cat : null, note: String(e.note || '').slice(0, 200)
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

  const api = { CATS, fits, parseSms, normalizeExpenses, monthSummary };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  root.Expense = api;

  // ---------- صفحه‌ها ----------
  root.ExpenseUI = function (app) {
    const { $, $$, esc, fa, M, icon, state, save, render, toast, openSheet, closeSheet, closeAll, ask,
      moneyField, textField, dateField, val, dateText, today } = app;
    const SHORTCUT = 'SabokSMS';
    const now = () => { const { jy, jm } = C.iso2j(today()); return { jy, jm }; };
    let month = now(), kind = 'all', mode = 'list', catFilter = null, account = null;

    const find = id => state.expenses.find(e => e.id === id);
    const pending = () => state.expenses.filter(e => !e.cat).sort(newest);
    const accountKey = e => (e.bank ? `${e.bank}|${e.acct || ''}` : '');
    const accountName = key => { const [bank, acct] = key.split('|'); return acct ? `${bank} ${fa(acct)}` : bank; };
    function accountChips() {
      const keys = [...new Set(state.expenses.map(accountKey).filter(Boolean))];
      if (keys.length < 2) return '';
      return `<div class="chips">${[null, ...keys].map(k => `<button class="chip ${account === k ? 'on' : ''}" data-act="exAccount"${k === null ? '' : ` data-v="${esc(k)}"`}>${k === null ? 'همه حساب‌ها' : esc(accountName(k))}</button>`).join('')}</div>`;
    }
    const when = e => `${dateText(e.date)}${e.time ? ' · ' + fa(e.time) : ''}${e.bank ? ' · ' + esc(e.bank) : ''}`;
    const catName = e => (e.cat ? CATS[e.cat][0] : 'دسته‌بندی نشده');
    const signed = e => `<b class="${e.dir === 'in' ? 'ok' : ''}">${e.dir === 'in' ? '+' : ''}${M(e.amount)}</b>`;

    const row = (e, withDate) => `<button class="row" data-act="exItem" data-id="${esc(e.id)}">
      <span class="date-chip" style="--c:${e.cat ? CATS[e.cat][1] : '#ffab4a'}">${icon(!e.cat ? 'alert' : e.dir === 'in' ? 'arrowIn' : 'arrowOut')}</span>
      <span class="mid"><b>${esc(e.note || catName(e))}</b><small>${e.note ? catName(e) + ' · ' : ''}${withDate ? when(e) : [e.time && fa(e.time), e.bank && esc(e.bank)].filter(Boolean).join(' · ')}</small></span>
      <span class="end">${signed(e)}</span></button>`;

    // ردیف‌ها به تفکیک روز
    function byDay(items) {
      const days = new Map();
      for (const e of items) (days.get(e.date) || days.set(e.date, []).get(e.date)).push(e);
      return [...days].map(([date, list]) => {
        const net = list.filter(e => e.cat !== 'transfer').reduce((s, e) => s + (e.dir === 'in' ? e.amount : -e.amount), 0);
        return `<div><h2 class="day-head">${C.WEEKDAYS[C.weekday(date)]} ${dateText(date)}<small class="${net > 0 ? 'ok' : ''}">${net > 0 ? '+' : net < 0 ? '−' : ''}${M(Math.abs(net))}</small></h2>
          <div class="list block">${list.map(e => row(e)).join('')}</div></div>`;
      }).join('');
    }

    function monthChips() {
      const all = new Map([[`${now().jy}-${now().jm}`, now()], [`${month.jy}-${month.jm}`, month]]);
      for (const e of state.expenses) { const { jy, jm } = C.iso2j(e.date); all.set(`${jy}-${jm}`, { jy, jm }); }
      return [...all.values()].sort((a, b) => b.jy - a.jy || b.jm - a.jm)
        .map(m => `<button class="chip ${m.jy === month.jy && m.jm === month.jm ? 'on' : ''}" data-act="exMonth" data-jy="${m.jy}" data-jm="${m.jm}">${C.MONTHS[m.jm - 1]}${m.jy === now().jy ? '' : ' ' + fa(m.jy)}</button>`).join('');
    }

    function summaryCard(s, title) {
      const net = s.in.total - s.out.total;
      return `<div class="money block"><small>${title}</small>
        <div class="big">${net < 0 ? '−' : ''}${M(Math.abs(net))}<small>تومان</small></div>
        <div class="money-split"><div><span>${icon('arrowIn')}واریز</span><b class="ok">${M(s.in.total)}</b></div>
          <div><span>${icon('arrowOut')}خرج</span><b class="late">${M(s.out.total)}</b></div></div></div>`;
    }

    function catPanel(title, data, dir) {
      if (!data.cats.length) return '';
      return `<div class="panel"><b class="h">${title}</b>${data.cats.map(([k, v]) => `<button class="ex-cat" data-act="exCat" data-cat="${k}" data-dir="${dir}">
        <span class="kv"><span>${k ? CATS[k][0] : 'دسته‌بندی نشده'}</span><span>${M(v)} · ${fa(Math.round(v / data.total * 100))}٪</span></span>
        <i style="width:${Math.max(3, Math.round(v / data.cats[0][1] * 100))}%;background:${k ? CATS[k][1] : '#ffab4a'}"></i></button>`).join('')}</div>`;
    }

    function view() {
      const list0 = account === null ? state.expenses : state.expenses.filter(e => accountKey(e) === account);
      const s = monthSummary(list0, month.jy, month.jm);
      const waiting = pending().length;
      const shown = s.items.filter(e => (kind === 'all' || (kind === 'new' ? !e.cat : e.dir === kind)) && (catFilter === null || (e.cat || '') === catFilter));
      const list = mode === 'cats'
        ? (catPanel('خرج‌ها به تفکیک دسته', s.out, 'out') + catPanel('واریزها به تفکیک دسته', s.in, 'in') || '<div class="empty boxed">در این ماه تراکنشی ثبت نشده.</div>')
        : `<div class="chips">${[['all', 'همه'], ['out', 'خرج'], ['in', 'واریز'], ['new', 'دسته‌بندی نشده']].map(([k, l]) => `<button class="chip ${kind === k ? 'on' : ''}" data-act="exKind" data-v="${k}">${l}</button>`).join('')}
            ${catFilter === null ? '' : `<button class="chip on" data-act="exKind" data-v="${kind}">${catFilter ? CATS[catFilter][0] : 'بی‌دسته'} ✕</button>`}</div>
          ${byDay(shown) || '<div class="empty boxed">تراکنشی با این فیلتر نیست.</div>'}`;
      return `<div class="chips">${monthChips()}</div>
        ${accountChips()}
        ${summaryCard(s, `تراز ${C.MONTHS[month.jm - 1]}`)}
        <div class="btns"><button class="btn primary" data-act="exSync">${icon('repeat')}همگام‌سازی پیامک‌ها</button></div>
        <p class="note"><button class="link-btn" data-act="exGuide">راهنمای ساخت میانبر پیامک</button></p>
        ${waiting ? `<button class="banner" data-act="exSort">${icon('alert')}<div><b>${fa(waiting)} تراکنش دسته‌بندی نشده</b><small>یکی‌یکی و سریع ثبت کن</small></div>${icon('next')}</button>` : ''}
        <div class="seg modes">${[['list', 'فهرست'], ['cats', 'دسته‌ها']].map(([v, l]) => `<button class="${mode === v ? 'on' : ''}" data-act="exMode" data-v="${v}">${l}</button>`).join('')}</div>
        ${list}`;
    }

    // ---------- دریافت پیامک ----------
    function importText(text) {
      const { items, skipped } = parseSms(text, today());
      if (!items.length) { toast('پیامک بانکی در متن پیدا نشد'); return false; }
      const have = new Set(state.expenses.map(e => e.id));
      const fresh = items.filter(x => !have.has(x.id));
      for (const x of items) { const old = find(x.id); if (old && !old.acct) old.acct = x.acct; }
      state.expenses.push(...fresh.map(x => ({ ...x, cat: null, note: '' })));
      // ماه تازه‌ترین پیامک نشان داده می‌شود
      kind = 'all'; catFilter = null; account = null;
      const j = C.iso2j(items.reduce((a, b) => (b.date > a.date ? b : a)).date);
      month = { jy: j.jy, jm: j.jm };
      save(); closeAll(); render();
      toast(fresh.length ? `${fa(fresh.length)} تراکنش تازه${skipped ? ` · ${fa(skipped)} پیام نامربوط` : ''}` : 'همه قبلاً ثبت شده‌اند');
      if (fresh.length) sorter();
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
      openSheet('گرفتن پیامک‌های بانک', `<p class="note">یک بار میانبر را در برنامه <b>Shortcuts</b> بساز (iOS 26 یا بالاتر).</p><div class="panel">
        ${step(1, `اسم میانبر دقیقاً <b dir="ltr">${SHORTCUT}</b> باشد.`)}
        ${step(2, '<b dir="ltr">Find Message</b> با دو فیلتر <b dir="ltr">Body contains</b>: «مانده» و «موجودی»، و گزینه بالای فیلترها روی <b dir="ltr">Any</b>. مرتب‌سازی بر اساس تاریخ، جدیدترین اول، و <b dir="ltr">Limit</b> روی ۵۰.')}
        ${step(3, '<b dir="ltr">Combine Text</b> روی نتیجه، با جداکننده <b dir="ltr">Custom</b>: <b dir="ltr">=====</b>')}
        ${step(4, '<b dir="ltr">Copy to Clipboard</b>')}</div>
        <p class="note">هر بار «همگام‌سازی» را بزن و بعد از اجرای میانبر به سبک‌بار برگرد. پیامک تکراری دوباره ثبت نمی‌شود و متن پیامک‌ها نگه داشته نمی‌شود.</p>
        <button class="btn block-btn" data-act="exPaste">وارد کردن دستی متن</button>`);
    }

    // ---------- دسته‌بندی ----------
    const chips = (dir, selected) => `<div class="chips names cats">${Object.keys(CATS).filter(k => fits(k, dir)).map(k => `<button type="button" class="chip ${selected === k ? 'on' : ''}" data-cat="${k}" style="--c:${CATS[k][1]}">${CATS[k][0]}</button>`).join('')}</div>`;

    // بدون شناسه: موارد دسته‌بندی‌نشده پشت سر هم
    function sorter(id, skip = new Set()) {
      const queue = pending().filter(e => !skip.has(e.id));
      const e = id ? find(id) : queue[0];
      if (!e) { toast('همه دسته‌بندی شدند'); return; }
      const el = openSheet(id ? 'ویرایش تراکنش' : `دسته‌بندی · ${fa(queue.length)} مانده`, `<div class="center"><div class="label">${e.dir === 'in' ? 'واریز' : 'برداشت'}</div><div class="big ${e.dir === 'in' ? 'ok' : ''}">${M(e.amount)}<small>تومان</small></div><p class="note">${when(e)}</p></div>
        ${textField('note', 'بابت چی؟ (اختیاری، قبل از انتخاب دسته)', e.note)}
        ${chips(e.dir, e.cat)}
        <div class="btns">${id ? '<button class="btn primary" data-a="save">ذخیره</button><button class="btn danger" data-a="delete">حذف</button>' : '<button class="btn" data-a="skip">بعداً</button>'}</div>`);
      const next = () => { closeSheet(); render(); if (!id) sorter(null, skip); };
      el.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.dataset.cat) { e.cat = b.dataset.cat; e.note = val(el, 'note'); save(); next(); }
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

    function add(dir) {
      let cat = dir === 'in' ? 'otherin' : 'other';
      const el = openSheet(dir === 'in' ? 'واریز دستی' : 'خرج دستی', `<form novalidate>${moneyField('amount', 'مبلغ (تومان)', 0)}
        ${textField('note', 'بابت چی؟')}
        ${chips(dir, cat)}
        ${dateField('date', 'تاریخ', today())}
        <button type="submit" class="btn primary block-btn">ذخیره</button></form>`);
      const form = $('form', el);
      form.addEventListener('click', ev => {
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
        state.expenses.push({ id: C.uid(), amount, dir, date, time: '', bank: '', cat, note: val(form, 'note') });
        const j = C.iso2j(date);
        month = { jy: j.jy, jm: j.jm };
        save(); closeAll(); render(); toast('ثبت شد');
      });
    }

    return {
      view,
      pendingCount: () => pending().length,
      // برای خانه
      homeCard: () => summaryCard(monthSummary(state.expenses, now().jy, now().jm), `تراز ${C.MONTHS[now().jm - 1]}`),
      recent: n => state.expenses.filter(e => e.cat !== 'ignore').sort(newest).slice(0, n).map(e => row(e, true)).join(''),
      actions: {
        exSync: sync,
        exPaste: () => { closeAll(); openPaste(); },
        exGuide: guide,
        exSort: () => sorter(),
        exItem: b => sorter(b.dataset.id),
        exAddOut: () => { closeAll(); add('out'); },
        exAddIn: () => { closeAll(); add('in'); },
        exAccount: b => { account = b.dataset.v ?? null; render(); },
        exMonth: b => { month = { jy: Number(b.dataset.jy), jm: Number(b.dataset.jm) }; catFilter = null; render(); },
        exKind: b => { kind = b.dataset.v; catFilter = null; render(); },
        exMode: b => { mode = b.dataset.v; render(); },
        exCat: b => { mode = 'list'; kind = b.dataset.dir; catFilter = b.dataset.cat; render(); }
      }
    };
  };
})(this);
