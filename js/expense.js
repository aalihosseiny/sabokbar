/* هزینه‌ها: خواندن پیامک برداشت بانک و دسته‌بندی سریع. */
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : root.Core;

  const CATS = {
    food: ['خوراک', '#fbd59c'], cafe: ['کافه و رستوران', '#f5c3d3'], transport: ['رفت‌وآمد', '#b7e0dc'], shopping: ['خرید', '#d9c6f6'],
    bills: ['قبض و شارژ', '#c9d9f5'], home: ['خانه', '#e6d3bd'], health: ['سلامت', '#c7e8c0'], fun: ['تفریح', '#f6e59a'],
    gift: ['هدیه و کمک', '#f3bfb3'], debt: ['قسط و بدهی', '#cfd3d8'], other: ['سایر', '#dfe2e4'],
    // این دو در جمع هزینه‌ها حساب نمی‌شوند
    transfer: ['انتقال به حساب خودم', '#eeeeee'], ignore: ['هزینه نیست', '#eeeeee']
  };
  const counted = e => e.cat && e.cat !== 'transfer' && e.cat !== 'ignore';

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
    return { date, time: time.padStart(5, '0') };
  }

  // فقط پیامکی که مانده حساب دارد تراکنش بانکی است؛ کد تأیید و پیام‌های دیگر رد می‌شوند
  function parseOne(message, today) {
    const text = clean(message);
    const balance = text.match(/(?:مانده|موجودی)\s*:?\s*(\d+)/);
    // همه پیامک‌ها کلمه «برداشت» ندارند؛ خرید و انتقال یا علامت منفی کنار مبلغ هم برداشت است. واریز هزینه نیست
    const found = text.match(/(\d{4,})\s*(?:ریال|تومان)?\s*از حساب/)
      || text.match(/برداشت\s*(?:مبلغ)?\s*:?\s*(\d{4,})/)
      || (/واریز/.test(text) ? null : text.match(/(?:خرید|انتقال|پرداخت|کارمزد)[^\d\n+]{0,25}(\d{4,})(?![\d+])/))
      || text.match(/(?<![\d/.:-])(\d{4,})-(?!\d)/) || text.match(/(?<![\d/.])-(\d{4,})(?![\d:/-])/);
    const when = smsDate(text, today);
    if (!balance || !found || !when) return null;
    const toman = /تومان/.test(text) && !/ریال/.test(text);
    const amount = Math.round(Number(found[1]) / (toman ? 1 : 10));
    if (!amount) return null;
    const bank = /بلو/.test(text) ? 'بلو' : /ملی/.test(text) ? 'ملی' : 'بانک';
    return { id: `${bank}-${when.date}-${when.time}-${amount}-${balance[1]}`.replace(/:/g, ''), amount, bank, ...when };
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
      .map(e => ({
        id: e.id, amount: Math.round(+e.amount), date: e.date, time: /^\d\d:\d\d$/.test(e.time) ? e.time : '',
        bank: String(e.bank || '').slice(0, 20), cat: Object.hasOwn(CATS, e.cat) ? e.cat : null, note: String(e.note || '').slice(0, 200)
      }));
  }

  // جمع ماه شمسی به تفکیک دسته
  function monthSummary(list, jy, jm) {
    const items = list.filter(e => { const j = C.iso2j(e.date); return j.jy === jy && j.jm === jm; })
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const by = {};
    for (const e of items) if (counted(e)) by[e.cat] = (by[e.cat] || 0) + e.amount;
    return { items, cats: Object.entries(by).sort((a, b) => b[1] - a[1]), total: Object.values(by).reduce((s, v) => s + v, 0) };
  }

  const api = { CATS, parseSms, normalizeExpenses, monthSummary };
  if (typeof module !== 'undefined') { module.exports = api; return; }
  root.Expense = api;

  // ---------- صفحه‌ها ----------
  root.ExpenseUI = function (app) {
    const { $, $$, esc, fa, M, icon, state, save, render, toast, openSheet, closeSheet, closeAll, ask,
      moneyField, textField, dateField, val, dateText, today } = app;
    const SHORTCUT = 'SabokSMS';
    let month = (({ jy, jm }) => ({ jy, jm }))(C.iso2j(today()));

    const find = id => state.expenses.find(e => e.id === id);
    const pending = () => state.expenses.filter(e => !e.cat).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    const when = e => `${dateText(e.date)}${e.time ? ' · ' + fa(e.time) : ''}${e.bank ? ' · ' + esc(e.bank) : ''}`;

    const row = e => `<button class="row" data-act="exItem" data-id="${esc(e.id)}">
      <span class="date-chip" style="--c:${e.cat ? CATS[e.cat][1] : '#fff'}">${icon(e.cat ? 'check' : 'alert')}</span>
      <span class="mid"><b>${esc(e.note || (e.cat ? CATS[e.cat][0] : 'دسته‌بندی نشده'))}</b><small>${e.note && e.cat ? CATS[e.cat][0] + ' · ' : ''}${when(e)}</small></span>
      <span class="end"><b>${M(e.amount)}</b></span></button>`;

    function view() {
      const s = monthSummary(state.expenses, month.jy, month.jm);
      const waiting = pending().length;
      const shown = s.items.filter(e => e.cat !== 'ignore');
      return `<div class="btns top"><button class="btn primary" data-act="exFetch">${icon('down')}گرفتن پیامک‌ها</button><button class="btn" data-act="exPaste">${icon('list')}چسباندن</button></div>
        ${waiting ? `<button class="banner" data-act="exSort">${icon('alert')}<div><b>${fa(waiting)} هزینه دسته‌بندی نشده</b><small>بزن تا یکی‌یکی و سریع ثبت کنی</small></div>${icon('next')}</button>` : ''}
        <div class="ex-month"><button class="icon-btn" data-act="exMonth" data-d="-1" aria-label="ماه قبل">${icon('prev')}</button><b>${C.MONTHS[month.jm - 1]} ${fa(month.jy)}</b><button class="icon-btn" data-act="exMonth" data-d="1" aria-label="ماه بعد">${icon('next')}</button></div>
        <div class="center"><div class="label">هزینه این ماه</div><div class="big">${M(s.total)}<small>تومان</small></div></div>
        ${s.cats.length ? `<div class="panel">${s.cats.map(([k, v]) => `<div class="ex-cat"><div class="kv"><span>${CATS[k][0]}</span><span>${M(v)}</span></div><i style="width:${Math.max(3, Math.round(v / s.cats[0][1] * 100))}%;background:${CATS[k][1]}"></i></div>`).join('')}</div>` : ''}
        <div class="btns"><button class="btn" data-act="exAdd">${icon('plus')}هزینه دستی</button><button class="btn" data-act="exGuide">راهنمای پیامک</button></div>
        <div class="list block">${shown.map(row).join('') || '<div class="empty">در این ماه هزینه‌ای ثبت نشده.</div>'}</div>`;
    }

    // ---------- دریافت پیامک ----------
    function importText(text) {
      const { items, skipped } = parseSms(text, today());
      if (!items.length) { toast('پیامک برداشتی در متن پیدا نشد'); return false; }
      const have = new Set(state.expenses.map(e => e.id));
      const fresh = items.filter(x => !have.has(x.id));
      state.expenses.push(...fresh.map(x => ({ ...x, cat: null, note: '' })));
      // ماه تازه‌ترین پیامک نشان داده می‌شود
      const j = C.iso2j(items.reduce((a, b) => (b.date > a.date ? b : a)).date);
      month = { jy: j.jy, jm: j.jm };
      save(); closeAll(); render();
      toast(fresh.length ? `${fa(fresh.length)} هزینه تازه${skipped ? ` · ${fa(skipped)} پیام نامربوط` : ''}` : 'همه قبلاً ثبت شده‌اند');
      if (fresh.length) sorter();
      return true;
    }

    function openPaste() {
      const el = openSheet('چسباندن پیامک‌ها', `<form novalidate><label class="field"><span>متن کپی‌شده را اینجا بچسبان</span><textarea class="input" name="sms" rows="7" dir="auto"></textarea></label>
        <button type="submit" class="btn primary block-btn">خواندن</button></form>`);
      const form = $('form', el);
      form.addEventListener('submit', ev => { ev.preventDefault(); importText(val(form, 'sms')); });
    }
    // اگر آیفون اجازه خواندن کلیپ‌بورد را بدهد یک لمس کافی است
    async function paste() {
      try {
        const text = await navigator.clipboard.readText();
        if (text && importText(text)) return;
      } catch (e) { /* چسباندن دستی */ }
      openPaste();
    }

    function guide() {
      const step = (n, html) => `<div class="step"><em>${fa(n)}</em><div>${html}</div></div>`;
      openSheet('گرفتن پیامک‌های بانک', `<p class="note">یک بار میانبر را در برنامه <b>Shortcuts</b> بساز (iOS 26 یا بالاتر).</p><div class="panel">
        ${step(1, `اسم میانبر دقیقاً <b dir="ltr">${SHORTCUT}</b> باشد.`)}
        ${step(2, '<b dir="ltr">Find Message</b> با دو فیلتر <b dir="ltr">Body contains</b>: «مانده» و «موجودی»، و گزینه بالای فیلترها روی <b dir="ltr">Any</b>. مرتب‌سازی بر اساس تاریخ، جدیدترین اول، و <b dir="ltr">Limit</b> روی ۵۰.')}
        ${step(3, '<b dir="ltr">Combine Text</b> روی نتیجه، با جداکننده <b dir="ltr">Custom</b>: <b dir="ltr">=====</b>')}
        ${step(4, '<b dir="ltr">Copy to Clipboard</b>')}</div>
        <p class="note">هر بار: «گرفتن پیامک‌ها» را بزن، بعد به سبک‌بار برگرد و «چسباندن» را بزن. پیامک تکراری دوباره ثبت نمی‌شود و متن پیامک‌ها نگه داشته نمی‌شود.</p>`);
    }

    // ---------- دسته‌بندی ----------
    const chips = selected => `<div class="chips names cats">${Object.entries(CATS).map(([k, [label, color]]) => `<button type="button" class="chip ${selected === k ? 'on' : ''}" data-cat="${k}" style="--c:${color}">${label}</button>`).join('')}</div>`;

    // بدون شناسه: موارد دسته‌بندی‌نشده پشت سر هم
    function sorter(id, skip = new Set()) {
      const queue = pending().filter(e => !skip.has(e.id));
      const e = id ? find(id) : queue[0];
      if (!e) { toast('همه دسته‌بندی شدند'); return; }
      const el = openSheet(id ? 'ویرایش هزینه' : `دسته‌بندی · ${fa(queue.length)} مانده`, `<div class="center"><div class="big">${M(e.amount)}<small>تومان</small></div><p class="note">${when(e)}</p></div>
        ${textField('note', 'بابت چی؟ (اختیاری، قبل از انتخاب دسته)', e.note)}
        ${chips(e.cat)}
        <div class="btns">${id ? '<button class="btn primary" data-a="save">ذخیره</button><button class="btn danger" data-a="delete">حذف</button>' : '<button class="btn" data-a="skip">بعداً</button>'}</div>`);
      const next = () => { closeSheet(); render(); if (!id) sorter(null, skip); };
      el.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.dataset.cat) { e.cat = b.dataset.cat; e.note = val(el, 'note'); save(); next(); }
        else if (b.dataset.a === 'skip') { skip.add(e.id); next(); }
        else if (b.dataset.a === 'save') { e.note = val(el, 'note'); save(); next(); }
        else if (b.dataset.a === 'delete') {
          // پیامک حذف‌شده «هزینه نیست» می‌ماند تا دوباره وارد نشود
          ask('این هزینه حذف شود؟', 'حذف', () => {
            if (e.bank) e.cat = 'ignore';
            else state.expenses.splice(state.expenses.indexOf(e), 1);
            save(); next();
          });
        }
      });
    }

    function add() {
      let cat = 'other';
      const el = openSheet('هزینه دستی', `<form novalidate>${moneyField('amount', 'مبلغ (تومان)', 0)}
        ${textField('note', 'بابت چی؟')}
        ${chips(cat)}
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
        state.expenses.push({ id: C.uid(), amount, date, time: '', bank: '', cat, note: val(form, 'note') });
        const j = C.iso2j(date);
        month = { jy: j.jy, jm: j.jm };
        save(); closeAll(); render(); toast('ثبت شد');
      });
    }

    return {
      view,
      pendingCount: () => pending().length,
      monthTotal: () => { const j = C.iso2j(today()); return monthSummary(state.expenses, j.jy, j.jm).total; },
      actions: {
        exFetch: () => { location.href = 'shortcuts://run-shortcut?name=' + SHORTCUT; },
        exPaste: paste,
        exGuide: guide,
        exSort: () => sorter(),
        exItem: b => sorter(b.dataset.id),
        exAdd: add,
        exMonth: b => {
          let jm = month.jm + Number(b.dataset.d), jy = month.jy;
          if (jm < 1) { jm = 12; jy--; }
          if (jm > 12) { jm = 1; jy++; }
          month = { jy, jm };
          render();
        }
      }
    };
  };
})(this);
