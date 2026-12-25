/* رابط کاربری سبک‌بار */
(function () {
  'use strict';
  const C = window.Core, X = window.Extra, N = window.Native, V = window.Motion;
  const KEY = 'hesabyar.v1';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fa = C.faDigits;
  const M = n => `<span class="m">${C.money(n)}</span>`;

  // ---------- آیکن‌ها ----------
  const P = {
    home: 'M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10',
    list: 'M4 6h16v12H4zM4 10h16M8 14h4',
    plus: 'M12 5v14M5 12h14',
    calendar: 'M4 6h16v15H4zM4 10h16M8 3v5M16 3v5',
    chart: 'M5 21V11M12 21V4M19 21v-7',
    gear: 'M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M8 14.500a2.500 2.500 0 1 0 0 5 2.5 2.5 0 0 0 0-5',
    eye: 'M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
    eyeOff: 'M3 3l18 18M10.500 5.200c.500-.100 1-.200 1.500-.200 6.500 0 10 7 10 7a18 18 0 0 1-3 3.800M6.500 6.500A17 17 0 0 0 2 12s3.500 7 10 7c1.700 0 3.200-.500 4.500-1.200',
    bank: 'M3 9l9-5 9 5zM5 10v7M10 10v7M14 10v7M19 10v7M3 20h18',
    cheque: 'M3 6h18v12H3zM7 10h6M7 14c1-2 2 1 3 0s2 0 3 0M17 14h1',
    user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M5 20c1-4 4-5 7-5s6 1 7 5',
    repeat: 'M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4',
    close: 'M6 6l12 12M18 6 6 18',
    next: 'M15 5l-7 7 7 7', prev: 'M9 5l7 7-7 7',
    alert: 'M12 4 2.500 20h19zM12 10v4M12 17.500v.100',
    check: 'M5 12.500l4.500 4.500L19 7',
    arrowIn: 'M17 7 7 17M7 8v9h9', arrowOut: 'M7 17 17 7M8 7h9v9',
    spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
    phone: 'M7 3h10v18H7zM11 18h2',
    back: 'M9 5 5 9l4 4M5 9h9a5 5 0 0 1 0 10h-3',
    up: 'M12 16V5M8 9l4-4 4 4M5 19h14',
    down: 'M12 4v11M8 11l4 4 4-4M5 19h14',
    link: 'M7 7l10 10M17 7 7 17',
    finger: 'M6 10a6 6 0 0 1 12 0v3M9 20c-2-3-3-6-3-7M12 10v4c0 3 1 5 2 7M9 12v-2a3 3 0 0 1 6 0v4c0 2 .5 3.500 1.500 5',
    slide: 'M13 6l-6 6 6 6M18 6l-6 6 6 6',
    bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4'
  };
  const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;

  // ---------- داده ----------
  const defaults = () => ({ theme: 'light', hide: false, income: 0, pin: null, salt: '', lastBackup: null, exported: {}, myName: '', sync: null, sms: true, askSms: true, popup: true, remindHour: 9, setup: false });
  // دسته‌ها باید پیش از تراکنش‌ها ثبت شوند تا دسته شخصی‌شان معتبر بماند
  function loadCats(list) {
    const cats = window.Expense.normalizeCats(list);
    window.Expense.setCustom(cats);
    return cats;
  }
  const plans = o => ({ budgets: window.Insight.normalizeBudgets(o.budgets, window.Expense.CATS), recurs: window.Insight.normalizeRecurs(o.recurs, window.Expense.CATS) });
  let state = { debts: [], groups: [], expenses: [], cats: [], accounts: [], budgets: {}, recurs: [], settings: defaults() };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const o = JSON.parse(raw);
      state = { debts: C.normalize(o.debts), groups: X.normalizeGroups(o.groups), cats: loadCats(o.cats), expenses: window.Expense.normalizeExpenses(o.expenses), accounts: window.Accounts.normalizeAccounts(o.accounts), ...plans(o), settings: { ...defaults(), ...o.settings } };
    }
  } catch (e) {
    // داده خراب را نگه می‌داریم تا از دست نرود
    try { localStorage.setItem(KEY + '.corrupt', localStorage.getItem(KEY)); } catch (_) { /* فضا پر است */ }
    setTimeout(() => toast('خواندن داده‌ها ناموفق بود؛ یک نسخه از آن نگه داشته شد'), 300);
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast('ذخیره نشد! فضای گوشی را بررسی کن'); }
    updateBadge();
    planNative();
  }
  const today = () => C.todayIso();
  const findDebt = id => state.debts.find(d => d.id === id);

  let tab = 'home', filter = 'all', query = '', listMode = 'items';
  const t0 = C.iso2j(today());
  let cal = { jy: t0.jy, jm: t0.jm, sel: today() };

  // ---------- قالب‌ها ----------
  const dateText = (iso, year) => {
    if (!iso) return 'بدون سررسید';
    const j = C.iso2j(iso);
    return `${fa(j.jd)} ${C.MONTHS[j.jm - 1]}${year || j.jy !== C.iso2j(today()).jy ? ' ' + fa(j.jy) : ''}`;
  };
  function rel(iso) {
    if (!iso) return ['بدون سررسید', ''];
    const n = C.diffDays(iso, today());
    if (n < 0) return [`${fa(-n)} روز گذشته`, 'late'];
    if (n === 0) return ['امروز', 'soon'];
    if (n === 1) return ['فردا', 'soon'];
    return [`${fa(n)} روز دیگر`, n <= 5 ? 'soon' : ''];
  }

  function itemRow({ d, it }) {
    const type = C.TYPES[d.type], [r, cls] = rel(it.due), j = it.due && C.iso2j(it.due);
    const done = !C.left(it);
    const idx = d.items.length > 1 ? ` · ${fa(d.items.indexOf(it) + 1)} از ${fa(d.items.length)}` : '';
    return `<div class="swipe">
      <div class="under"><span>✓ تسویه</span><span>✓ تسویه</span></div>
      <button class="row" style="--c:${type.color}" data-act="item" data-id="${d.id}" data-item="${it.id}" ${done ? '' : 'data-swipe'}>
        <span class="date-chip">${j ? `<b>${fa(j.jd)}</b><small>${C.MONTHS[j.jm - 1]}</small>` : icon(type.icon)}</span>
        <span class="mid"><b>${esc(d.title)}</b><small>${type.label}${idx}${d.dir === 'receive' ? ' · طلب' : ''}</small></span>
        <span class="end"><b class="${d.dir === 'receive' ? 'ok' : ''}">${M(done ? it.amount : C.left(it))}</b><small class="${done ? 'ok' : cls}">${done ? 'پرداخت شد' : r}</small></span>
      </button></div>`;
  }

  function debtCard(d) {
    const type = C.TYPES[d.type], rem = C.remaining(d), tot = C.total(d);
    const pct = Math.round((1 - rem / tot) * 100), n = C.nextItem(d);
    const paid = d.items.filter(i => !C.left(i)).length;
    const sub = [d.party, d.type === 'cheque' ? d.bank : '', d.items.length > 1 ? `${fa(paid)} از ${fa(d.items.length)} پرداخت‌شده` : ''].filter(Boolean).join(' · ');
    return `<button class="card ${d.type === 'cheque' ? 'cheque' : ''}" style="--c:${type.color}" data-act="detail" data-id="${d.id}">
      <span class="top"><span class="badge">${icon(type.icon)}</span>
        <span class="mid"><b class="t">${esc(d.title)}</b><small>${esc(sub || type.label)}</small></span>
        ${!rem ? '<span class="tag">تسویه شد</span>' : d.dir === 'receive' ? '<span class="tag">طلب</span>' : ''}</span>
      <span class="amounts"><span><small>مانده</small><br><b>${M(rem)}</b> <small>تومان</small></span>
        <small class="${n ? rel(n.due)[1] : ''}">${n ? dateText(n.due) : ''}</small></span>
      <span class="progress"><i style="width:${pct}%"></i></span>
    </button>`;
  }

  const empty = (title, text, btn) => `<div class="empty boxed">${icon('spark')}<b>${title}</b>${text}${btn ? '<div class="btns"><button class="btn primary" data-act="add">ثبت اولین مورد</button><button class="btn" data-act="demo">نمونه آزمایشی</button></div>' : ''}</div>`;

  // ---------- صفحه‌ها ----------
  const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const standalone = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  // ستون‌ها: کل سررسید ماه (کم‌رنگ) و مانده آن (مشکی)
  function chartCard(s) {
    const max = Math.max(1, ...s.forecast.map(f => Math.max(f.all, f.amount)));
    return `<div class="chart">
      <div class="chart-head"><b>۶ ماه پیش رو</b><span class="tagpill">تومان</span></div>
      <div class="bars">${s.forecast.map(f => `<div><small class="m">${f.amount ? C.short(f.amount) : '۰'}</small>
        <span class="col"><i class="ghost" style="height:${f.all / max * 100}%"></i><i class="solid" style="height:${f.amount / max * 100}%"></i></span>
        <small>${C.MONTHS[f.jm - 1]}</small></div>`).join('')}</div>
      <div class="key"><span><i></i>مانده</span><span><i></i>کل ماه</span></div></div>`;
  }

  const quickForm = `<form id="quick" class="quickadd" autocomplete="off"><input name="q" enterkeyhint="go" placeholder="بنویس: ۵ میلیون به علی بدهکارم تا ۱۵ بهمن" aria-label="ثبت سریع با یک جمله"><button type="submit" aria-label="ثبت">${icon('plus')}</button></form>`;

  const quickActions = () => `<div class="actions">${[['exSync', 'repeat', 'همگام‌سازی'], ['exAddOut', 'plus', 'خرج تازه'], ['add', 'arrowOut', 'بدهی تازه'], ['receiveNew', 'arrowIn', 'طلب تازه']]
    .map(([act, ic, label]) => `<button data-act="${act}"><i>${icon(ic)}</i>${label}</button>`).join('')}</div>`;
  const bannerHtml = (act, ic, title, small, extra = '') => `<button class="banner ${extra}" data-act="${act}">${icon(ic)}<div><b>${title}</b><small>${small}</small></div>${icon('next')}</button>`;

  function viewHome() {
    const s = C.stats(state.debts, today()), t = C.iso2j(today());
    const open = C.openItems(state.debts);
    const soon = open.filter(x => x.it.due && x.it.due >= today() && C.diffDays(x.it.due, today()) <= 2);
    const upcoming = open.filter(x => x.it.due && x.it.due >= today()).slice(0, 3);
    const needBackup = !state.settings.lastBackup || C.diffDays(today(), state.settings.lastBackup) > 30;
    const waiting = expense.pendingCount(), recent = expense.recent(3);
    const dongNet = state.groups.reduce((sum, g) => sum + (g.me ? X.balances(g)[g.me] : 0), 0);
    const banners = [
      installBanner(),
      expense.alerts(true),
      waiting ? bannerHtml('exSort', 'alert', `${fa(waiting)} تراکنش دسته‌بندی نشده`, 'بزن تا سریع ثبت کنی') : '',
      s.overdue.length ? bannerHtml('overdue', 'alert', `${fa(s.overdue.length)} پرداخت معوق`, `جمعاً ${M(s.overdueTotal)} تومان`, 'danger') : '',
      soon.length ? `<button class="banner" data-act="item" data-id="${soon[0].d.id}" data-item="${soon[0].it.id}">${icon('bell')}<div><b>${esc(soon[0].d.title)}</b><small>${rel(soon[0].it.due)[0]}${soon.length > 1 ? ` و ${fa(soon.length - 1)} مورد دیگر` : ''}</small></div>${icon('next')}</button>` : ''
    ].join('');
    const debts = !state.debts.length ? '' : `<div><h2>سررسیدهای پیش رو <button data-act="tab" data-tab="calendar">تقویم</button></h2>
        <div class="list block">${upcoming.map(itemRow).join('') || '<div class="empty">سررسیدی در پیش نیست.</div>'}</div></div>
      <div class="tiles">
        <button class="tile peach" data-act="tab" data-tab="list"><span>کل بدهی</span><b>${M(s.payTotal)}</b></button>
        <button class="tile lav" data-act="receive"><span>کل طلب</span><b>${M(s.receiveTotal)}</b></button>
        <button class="tile wide" data-act="tab" data-tab="report"><span>مانده پرداخت ${C.MONTHS[t.jm - 1]}</span><b>${M(s.monthTotal - s.monthPaid)} تومان</b></button>
      </div>`;
    return `${expense.homeCard()}
      ${quickActions()}
      ${quickForm}
      <div>${banners}</div>
      ${debts}
      ${recent ? `<div><h2>تراکنش‌های اخیر <button data-act="exAll">همه</button></h2><div class="list block">${recent}</div></div>` : ''}
      ${state.groups.length ? `<div style="margin-top:12px">${bannerHtml('goDong', 'user', 'دنگ', dongNet > 0 ? `طلب تو ${M(dongNet)} تومان` : dongNet < 0 ? `بدهی تو ${M(-dongNet)} تومان` : 'حسابت صاف است')}</div>` : ''}
      ${!state.debts.length && !recent && !state.groups.length ? empty('هنوز چیزی ثبت نشده', 'پیامک‌های بانک را همگام کن، یا قسط، چک و طلبت را ثبت کن.', true) : ''}
      ${needBackup && state.debts.length > 2 ? `<div style="margin-top:12px">${bannerHtml('backup', 'down', 'از داده‌ها پشتیبان بگیر', 'اطلاعات فقط روی همین دستگاه است')}</div>` : ''}`;
  }

  function installBanner() {
    if (N) {
      return (update ? bannerHtml('appUpdate', 'down', 'نسخه تازه آماده است', 'برای دریافت و نصب بزن') : '')
        + (N.access().sms ? '' : bannerHtml('setup', 'phone', 'پیامک‌های بانک خودکار نیست', 'برای روشن کردن بزن'));
    }
    return isIos && !standalone() ? `<button class="banner" data-act="install">${icon('phone')}<div><b>اول برنامه را نصب کن</b><small>داده‌های Safari و برنامه نصب‌شده جدا هستند</small></div>${icon('next')}</button>` : '';
  }

  function listCards() {
    const q = query.trim();
    let list = state.debts.filter(d => {
      if (q && !`${d.title} ${d.party} ${d.bank} ${d.chequeNo} ${d.sayad}`.includes(q)) return false;
      if (filter === 'done') return !C.remaining(d);
      if (!C.remaining(d)) return false;
      if (filter === 'receive') return d.dir === 'receive';
      if (filter === 'overdue') return d.dir === 'pay' && C.nextItem(d).due && C.nextItem(d).due < today();
      return filter === 'all' || d.type === filter;
    });
    const key = d => C.nextItem(d)?.due || '9999';
    list.sort((a, b) => key(a).localeCompare(key(b)));
    return list.map(debtCard).join('') || empty('موردی پیدا نشد', 'فیلتر دیگری را امتحان کن.');
  }

  function peopleCards() {
    const q = C.personKey(query);
    const list = C.people(state.debts).filter(p => !q || p.key.includes(q));
    if (!list.length) return empty('کسی پیدا نشد', 'هنگام ثبت، «طرف حساب» را وارد کن تا اینجا دیده شود.');
    return list.map(p => `<button class="person" data-act="person" data-key="${esc(p.key)}">
      <span class="avatar">${esc([...p.name.trim()][0])}</span>
      <span class="mid"><b>${esc(p.name)}</b><small>${fa(p.debts.length)} مورد</small></span>
      <span class="end"><b class="${p.net > 0 ? 'ok' : p.net < 0 ? 'late' : ''}">${M(Math.abs(p.net))}</b><small>${p.net > 0 ? 'طلبکاری' : p.net < 0 ? 'بدهکاری' : 'بی‌حساب'}</small></span></button>`).join('');
  }

  const listBody = () => (listMode === 'people' ? peopleCards() : listCards());

  function viewList() {
    const modes = `<div class="seg modes">${[['items', 'موارد'], ['people', 'اشخاص'], ['calendar', 'تقویم'], ['report', 'گزارش']].map(([v, l]) => `<button class="${listMode === v ? 'on' : ''}" data-act="mode" data-v="${v}">${l}</button>`).join('')}</div>`;
    if (listMode === 'calendar') return modes + viewCalendar();
    if (listMode === 'report') return modes + viewReport();
    if (listMode === 'people') {
      return `${modes}<input class="search" id="search" placeholder="جستجوی نام…" value="${esc(query)}" aria-label="جستجوی نام">
      <div class="cards" id="cards">${peopleCards()}</div>`;
    }
    const chips = [['all', 'همه'], ['overdue', 'معوق'], ...Object.entries(C.TYPES).map(([k, v]) => [k, v.label]), ['receive', 'طلب‌ها'], ['done', 'تسویه‌شده']];
    return `${modes}<input class="search" id="search" placeholder="جستجوی عنوان، شخص، بانک، شماره چک…" value="${esc(query)}" aria-label="جستجو">
      <div class="chips">${chips.map(([k, l]) => `<button class="chip ${filter === k ? 'on' : ''}" data-act="filter" data-f="${k}">${l}</button>`).join('')}</div>
      <div class="cards" id="cards">${listCards()}</div>`;
  }

  // شبکه ماه برای تقویم و انتخاب تاریخ
  function monthGrid(jy, jm, sel, act, marks = {}) {
    const offset = C.weekday(C.j2iso(jy, jm, 1));
    let h = `<div class="cal-grid">${['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map(x => `<span>${x}</span>`).join('')}${'<i></i>'.repeat(offset)}`;
    for (let d = 1; d <= C.monthLength(jy, jm); d++) {
      const iso = C.j2iso(jy, jm, d);
      const cls = [C.weekday(iso) === 6 && 'fri', iso === today() && 'today', iso === sel && 'sel'].filter(Boolean).join(' ');
      h += `<button type="button" class="day ${cls}" data-act="${act}" data-d="${iso}" aria-label="${dateText(iso, true)}">${fa(d)}<span class="dots">${(marks[iso] || []).slice(0, 3).map(c => `<i style="--c:${c}"></i>`).join('')}</span></button>`;
    }
    return h + '</div>';
  }
  const calHead = (jy, jm, act) => `<div class="cal-head">
    <button type="button" class="icon-btn" data-act="${act}" data-step="-1" aria-label="ماه قبل">${icon('prev')}</button>
    <b>${C.MONTHS[jm - 1]} ${fa(jy)}</b>
    <button type="button" class="icon-btn" data-act="${act}" data-step="1" aria-label="ماه بعد">${icon('next')}</button></div>`;
  const stepMonth = (o, step) => {
    const n = o.jy * 12 + o.jm - 1 + step;
    o.jy = Math.floor(n / 12); o.jm = n - o.jy * 12 + 1;
  };

  function viewCalendar() {
    const marks = {}, all = [];
    for (const d of state.debts) for (const it of d.items) {
      if (!it.due) continue;
      all.push({ d, it });
      if (C.left(it)) (marks[it.due] ||= []).push(C.TYPES[d.type].color);
    }
    const from = C.j2iso(cal.jy, cal.jm, 1), to = C.j2iso(cal.jy, cal.jm, C.monthLength(cal.jy, cal.jm));
    const month = all.filter(x => x.d.dir === 'pay' && x.it.due >= from && x.it.due <= to);
    const rest = month.reduce((s, x) => s + C.left(x.it), 0);
    const day = all.filter(x => x.it.due === cal.sel);
    return `<div class="cal">${calHead(cal.jy, cal.jm, 'calStep')}${monthGrid(cal.jy, cal.jm, cal.sel, 'calDay', marks)}</div>
      <div class="tiles"><div class="tile wide"><span>مانده پرداخت ${C.MONTHS[cal.jm - 1]}</span><b>${M(rest)} تومان</b></div></div>
      <div><h2>${C.WEEKDAYS[C.weekday(cal.sel)]} ${dateText(cal.sel)} <button data-act="add" data-date="${cal.sel}">+ افزودن</button></h2>
      <div class="list block">${day.map(itemRow).join('') || '<div class="empty">در این روز سررسیدی نیست.</div>'}</div></div>`;
  }

  function viewReport() {
    if (!state.debts.length) return empty('گزارشی نیست', 'بعد از ثبت اولین مورد، نمودارها اینجا می‌آیند.', true);
    const s = C.stats(state.debts, today());
    let acc = 0;
    const slices = s.byType.map(x => {
      const from = acc; acc += x.amount / s.payTotal * 360;
      return `${C.TYPES[x.type].color} ${from}deg ${acc}deg`;
    }).join(',');
    const order = C.payoffOrder(state.debts, today()).slice(0, 5);
    const income = state.settings.income;
    const ratio = income ? Math.round(s.monthTotal / income * 100) : 0;
    const verdict = ratio > 60 ? ['فشار مالی زیاد است', 'late'] : ratio > 35 ? ['حواست به خرج‌ها باشد', 'soon'] : ['وضعیت قابل‌مدیریت است', 'ok'];
    return `<div class="panel"><b class="h">ترکیب بدهی</b>${s.byType.length ? `<div class="donut-wrap">
        <div class="donut" style="background:conic-gradient(${slices})" aria-hidden="true"></div>
        <div class="legend">${s.byType.map(x => `<div style="--c:${C.TYPES[x.type].color}"><i></i><span>${C.TYPES[x.type].label}<small>${M(x.amount)} تومان</small></span><b>${fa(Math.round(x.amount / s.payTotal * 100))}٪</b></div>`).join('')}</div></div>` : '<p class="note">بدهی بازی نداری.</p>'}</div>
      <div class="panel"><b class="h">پرداختی ۶ ماه آینده (تومان)</b>${chartCard(s)}<p class="note">مانده ماه جاری شامل معوقه‌ها هم هست.</p></div>
      <div class="panel"><b class="h">نسبت اقساط به درآمد</b>${income ? `<div class="big ${verdict[1]}">${fa(ratio)}٪</div><div class="progress"><i style="width:${Math.min(100, ratio)}%"></i></div><p class="note">${verdict[0]} (سررسیدهای این ماه نسبت به درآمد ماهانه).</p>` : '<p class="note">درآمد ماهانه‌ات را وارد کن تا فشار اقساط را ببینی.</p><button class="btn block-btn" data-act="settings">ثبت درآمد</button>'}</div>
      ${order.length ? `<div class="panel"><b class="h">ترتیب پیشنهادی تسویه</b>${order.map((o, i) => `<button class="step" data-act="detail" data-id="${o.d.id}"><em>${fa(i + 1)}</em><div><b>${esc(o.d.title)}</b><small>${o.why}</small></div><b>${M(C.remaining(o.d))}</b></button>`).join('')}<p class="note">معوق‌ها اول، بعد چک‌های نزدیک، بعد از کوچک‌ترین مانده. سود و جریمه در نظر گرفته نشده.</p></div>` : ''}`;
  }

  const TABS = [['home', 'خانه', 'home'], ['tx', 'حساب‌ها', 'bank'], null, ['list', 'بدهی‌ها', 'list'], ['dong', 'دنگ', 'user']];
  const VIEWS = { home: viewHome, tx: () => expense.view(), list: viewList, dong: () => `<div class="cards">${dong.cards()}</div>` };

  function render(animate) {
    const t = C.iso2j(today());
    const titles = { home: 'سبک‌بار', tx: 'حساب‌ها', list: 'بدهی و طلب', dong: 'دنگ' };
    $('#header').innerHTML = `<div><h1>${titles[tab]}</h1><small>${C.WEEKDAYS[C.weekday(today())]} ${fa(t.jd)} ${C.MONTHS[t.jm - 1]} ${fa(t.jy)}</small></div>
      <div class="tools"><button class="icon-btn" data-act="hide" aria-label="پنهان کردن مبالغ">${icon(state.settings.hide ? 'eyeOff' : 'eye')}</button>
      <button class="icon-btn" data-act="settings" aria-label="تنظیمات">${icon('gear')}</button></div>`;
    const view = $('#view');
    view.className = animate ? 'view-in' : '';
    view.innerHTML = VIEWS[tab]();
    const dock = $('#dock');
    if (!dock.firstChild) {
      dock.innerHTML = TABS.map(x => x
        ? `<button data-act="tab" data-tab="${x[0]}">${icon(x[2])}${x[1]}</button>`
        : `<button class="add" data-act="plus" aria-label="افزودن"><span>${icon('plus')}</span></button>`).join('');
    }
    $$('button[data-tab]', dock).forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    dock.style.setProperty('--i', TABS.findIndex(x => x?.[0] === tab));
    // عدد اصلی صفحه از مقدار قبلی می‌شمارد
    const big = $('.big .m', view);
    if (big) V.count(big, tab + (big.closest('.block')?.firstElementChild?.textContent || ''), animate === true);
  }

  // تقویم و گزارش زیرمجموعه بدهی‌ها هستند
  function go(name, sub) {
    if (name === 'calendar' || name === 'report') { sub = name; name = 'list'; }
    // صفحه از همان سمتی می‌آید که تبش هست
    const at = key => TABS.findIndex(x => x?.[0] === key), step = at(name) - at(tab);
    $('#view').style.setProperty('--dx', `${-Math.sign(step) * 26}px`);
    tab = name;
    expense.reset();
    if (name === 'list') listMode = sub || 'items';
    query = '';
    scrollTo(0, 0);
    render(true);
  }

  // دکمه افزودن: همه چیزهایی که می‌شود ثبت کرد
  function openPlus() {
    const options = [['exAddOut', 'arrowOut', 'خرج'], ['exAddIn', 'arrowIn', 'واریز'], ['newDebt', 'list', 'بدهی، قسط یا چک'], ['newReceive', 'spark', 'طلب'], ['newGroup', 'user', 'گروه دنگ']];
    openSheet('چه چیزی ثبت کنیم؟', `<div class="tiles plus">${options.map(([act, ic, label]) => `<button class="tile" data-act="${act}">${icon(ic)}<b>${label}</b></button>`).join('')}</div>`);
  }

  // ---------- برگه‌ها ----------
  const sheets = [];
  function openSheet(title, body) {
    const el = document.createElement('div');
    el.className = 'overlay';
    el.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-head"><h3>${esc(title)}</h3><button class="icon-btn" data-act="close" aria-label="بستن">${icon('close')}</button></div>${body}</div>`;
    el.addEventListener('click', e => { if (e.target === el) closeSheet(); });
    $('#sheets').append(el);
    sheets.push(el);
    V.draggable(el.firstElementChild, $('.sheet-head', el), () => { if (sheets.at(-1) === el) closeSheet(); });
    document.body.style.overflow = 'hidden';
    return el;
  }
  function closeSheet() {
    const el = sheets.pop();
    if (el) V.leave(el);
    if (!sheets.length) document.body.style.overflow = '';
  }
  function closeAll() { while (sheets.length) closeSheet(); }

  // ---------- فیلدها ----------
  const moneyField = (name, label, value, quick = true) => `<label class="field"><span data-label="${name}">${label}</span>
    <input class="input money" name="${name}" inputmode="numeric" autocomplete="off" value="${value ? C.money(value) : ''}" placeholder="۰">
    <div class="words">${value ? C.toWords(value) + ' تومان' : ''}</div></label>
    ${quick ? `<div class="quick">${[[100000, '۱۰۰ هزار'], [1000000, '۱ میلیون'], [5000000, '۵ میلیون'], [10000000, '۱۰ میلیون']].map(([v, l]) => `<button type="button" class="chip" data-act="quick" data-v="${v}" data-for="${name}">+ ${l}</button>`).join('')}</div>` : ''}`;
  const textField = (name, label, value = '', extra = '') => `<label class="field"><span data-label="${name}">${label}</span><input class="input" name="${name}" value="${esc(value)}" maxlength="200" autocomplete="off" ${extra}></label>`;
  const dateField = (name, label, value) => `<div class="field"><span data-label="${name}">${label}</span><button type="button" class="input" data-act="pick" data-for="${name}">${dateText(value, true)}</button><input type="hidden" name="${name}" value="${value || ''}"></div>`;
  const selectField = (name, label, options, value) => `<label class="field"><span>${label}</span><select class="input" name="${name}">${options.map(([v, l]) => `<option value="${v}" ${String(v) === String(value) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
  const val = (root, name) => ($(`[name="${name}"]`, root)?.value || '').trim();

  function setMoney(input, n) {
    input.value = n ? C.money(n) : '';
    const w = input.parentElement.querySelector('.words');
    if (w) w.textContent = n ? C.toWords(n) + ' تومان' : '';
  }

  // نام‌های قبلی که با متن تایپ‌شده می‌خوانند
  function nameChips(typed) {
    const q = C.personKey(typed);
    const list = C.people(state.debts).filter(p => !q || (p.key.includes(q) && p.name !== typed)).slice(0, 12);
    return list.map(p => `<button type="button" class="chip" data-act="name" data-v="${esc(p.name)}">${esc(p.name)}</button>`).join('');
  }
  // اگر همین شخص قبلاً ثبت شده، همان املای قبلی استفاده می‌شود
  function knownName(typed, exceptId) {
    const name = typed.trim();
    const found = C.people(state.debts.filter(d => d.id !== exceptId)).find(p => p.key === C.personKey(name));
    return found ? found.name : name;
  }

  // ---------- فرم ثبت و ویرایش ----------
  function openForm(debt, date, preset, party, guess) {
    const d = debt || { type: guess?.type || (preset ? 'personal' : 'loan'), dir: preset || 'pay', party, remindDays: 2 };
    const el = openSheet(debt ? 'ویرایش' : 'ثبت جدید', `<form novalidate data-type="${d.type}" data-dir="${d.dir}" data-id="${debt ? debt.id : ''}">
      ${debt ? '' : `<div class="types">${Object.entries(C.TYPES).map(([k, v]) => `<button type="button" class="${k === d.type ? 'on' : ''}" style="--c:${v.color}" data-act="type" data-v="${k}">${icon(v.icon)}${v.label}</button>`).join('')}</div>
      <div class="field" data-show="cheque personal"><div class="seg">${[['pay', 'من باید بدهم'], ['receive', 'من باید بگیرم']].map(([v, l]) => `<button type="button" class="${d.dir === v ? 'on' : ''}" data-act="dir" data-v="${v}">${l}</button>`).join('')}</div></div>`}
      ${textField('title', 'عنوان', d.title, 'placeholder="مثلاً وام مسکن"')}
      ${textField('party', 'طرف حساب (اختیاری)', d.party)}
      <div class="names">${nameChips(d.party)}</div>
      ${debt ? '' : `${moneyField('amount', 'مبلغ', guess?.amount || 0)}
      <div class="grid2">${dateField('first', 'تاریخ', date ?? today())}
        <div data-show="loan bill">${selectField('every', 'هر چند وقت', [[1, 'ماهانه'], [2, 'دو ماه'], [3, 'سه ماه'], [6, 'شش ماه'], [12, 'سالانه']], 1)}</div></div>
      <div class="grid2" data-show="loan bill">${textField('count', 'تعداد', '۱۲', 'inputmode="numeric"')}
        <div data-show="loan">${textField('paid', 'چند قسط قبلاً دادی؟', '', 'inputmode="numeric" placeholder="۰"')}</div></div>`}
      <div data-show="cheque"><div class="grid2">${textField('bank', 'بانک', d.bank)}${textField('chequeNo', 'شماره چک', d.chequeNo, 'inputmode="numeric"')}</div>
        ${textField('sayad', 'شناسه صیادی', d.sayad, 'inputmode="numeric"')}</div>
      ${selectField('remindDays', 'زمان یادآوری', [[0, 'همان روز'], [1, 'یک روز قبل'], [2, 'دو روز قبل'], [3, 'سه روز قبل'], [7, 'یک هفته قبل']], d.remindDays)}
      <label class="field"><span>یادداشت</span><textarea class="input" name="note" rows="2" maxlength="1000">${esc(d.note)}</textarea></label>
      <button class="btn primary block-btn" type="submit">ذخیره</button></form>`);
    const form = $('form', el);
    syncForm(form);
    form.addEventListener('submit', e => { e.preventDefault(); submitForm(form); });
  }

  function syncForm(form) {
    const type = form.dataset.type;
    $$('[data-show]', form).forEach(x => { x.hidden = !x.dataset.show.split(' ').includes(type); });
    const set = (n, t) => { const x = $(`[data-label="${n}"]`, form); if (x) x.textContent = t; };
    set('amount', type === 'loan' ? 'مبلغ هر قسط (تومان)' : type === 'bill' ? 'مبلغ هر دوره (تومان)' : 'مبلغ (تومان)');
    set('first', type === 'loan' ? 'تاریخ قسط اول' : type === 'cheque' ? 'تاریخ چک' : type === 'bill' ? 'اولین سررسید' : 'سررسید');
  }

  function submitForm(form) {
    const existing = findDebt(form.dataset.id);
    const type = existing ? existing.type : form.dataset.type;
    const party = knownName(val(form, 'party'), existing?.id);
    const title = val(form, 'title') || party || C.TYPES[type].label;
    const meta = { title, party, note: val(form, 'note'), bank: val(form, 'bank'), chequeNo: val(form, 'chequeNo'), sayad: val(form, 'sayad'), remindDays: Number(val(form, 'remindDays')) };
    if (existing) {
      Object.assign(existing, meta);
      save(); closeAll(); render(); toast('تغییرات ذخیره شد');
      return;
    }
    const amount = C.parseAmount(val(form, 'amount'));
    if (!amount) return toast('مبلغ را وارد کن');
    const repeat = type === 'loan' || type === 'bill';
    const count = repeat ? C.parseAmount(val(form, 'count')) : 1;
    if (count < 1 || count > 600) return toast('تعداد باید بین ۱ تا ۶۰۰ باشد');
    const first = val(form, 'first') || null;
    if (!first && type !== 'personal') return toast('تاریخ را انتخاب کن');
    const items = C.buildSchedule({ amount, count, first, every: Number(val(form, 'every')) || 1 });
    if (type === 'loan') items.slice(0, C.parseAmount(val(form, 'paid'))).forEach(it => { it.paidAmount = it.amount; it.paidAt = it.due; });
    const dir = type === 'cheque' || type === 'personal' ? form.dataset.dir : 'pay';
    state.debts.push({ id: C.uid(), type, dir, ...meta, items });
    save(); closeAll(); render(true); toast('ثبت شد');
    navigator.storage?.persist?.();
  }

  // ---------- جزئیات ----------
  function openDetail(id) {
    const d = findDebt(id);
    if (!d) return;
    const rem = C.remaining(d), tot = C.total(d), pct = Math.round((1 - rem / tot) * 100), next = C.nextItem(d);
    // ابتدا فقط چند سررسید بعدی؛ بقیه داخل بخش جمع‌شونده
    const open = d.items.filter(C.left);
    const shown = open.length ? open.slice(0, 3) : d.items.slice(-3);
    const info = [['طرف حساب', d.party], ['بانک', d.bank], ['شماره چک', fa(d.chequeNo)], ['شناسه صیادی', fa(d.sayad)], ['یادداشت', d.note]].filter(x => x[1]);
    openSheet(d.title, `<div class="pair">
        <button class="pillbtn peach" data-act="edit" data-id="${d.id}"><i>${icon('gear')}</i>ویرایش</button>
        <span class="link dark">${icon(C.TYPES[d.type].icon)}</span>
        <button class="pillbtn mint" data-act="delete" data-id="${d.id}"><i>${icon('close')}</i>حذف</button></div>
      <div class="center"><div class="label">مانده ${d.dir === 'receive' ? 'طلب' : 'بدهی'}</div><div class="big">${M(rem)}<small>تومان</small></div></div>
      <div class="split"><small>از کل ${M(tot)} تومان</small><small>${M(tot - rem)} تسویه شده</small></div>
      <div class="split-bar"><i style="flex:${pct} 0 auto">${fa(pct)}٪</i><i style="flex:${100 - pct} 0 auto">${fa(100 - pct)}٪</i></div>
      <div class="list block" style="${next ? 'padding-bottom:30px' : ''}">${shown.map(it => itemRow({ d, it })).join('')}</div>
      ${next ? `<button class="round" data-act="item" data-id="${d.id}" data-item="${next.id}" aria-label="ثبت پرداخت بعدی">${icon('down')}</button>` : ''}
      ${d.type === 'bill' ? `<button class="btn block-btn" data-act="extend" data-id="${d.id}">۱۲ دوره دیگر</button>` : ''}
      ${d.items.length > shown.length ? `<details><summary>همه سررسیدها (${fa(d.items.length)})</summary><div class="list block">${d.items.map(it => itemRow({ d, it })).join('')}</div></details>` : ''}
      ${info.map(([k, v]) => `<div class="kv"><span>${k}</span><span>${esc(v)}</span></div>`).join('')}`);
  }

  function openPerson(key) {
    const p = C.people(state.debts).find(x => x.key === key);
    if (!p) return;
    openSheet(p.name, `<div class="pair">
        <button class="pillbtn peach" data-act="add" data-preset="pay" data-party="${esc(p.name)}"><i>${icon('up')}</i>بدهکار شدم</button>
        <span class="link dark">${icon('user')}</span>
        <button class="pillbtn mint" data-act="add" data-preset="receive" data-party="${esc(p.name)}"><i>${icon('down')}</i>طلبکار شدم</button></div>
      <div class="center"><div class="label">${p.net > 0 ? 'در مجموع طلبکاری' : p.net < 0 ? 'در مجموع بدهکاری' : 'حساب‌تان صاف است'}</div><div class="big">${M(Math.abs(p.net))}<small>تومان</small></div></div>
      <div class="kv"><span>من باید بدهم</span><span>${M(p.owe)} تومان</span></div>
      <div class="kv"><span>من باید بگیرم</span><span>${M(p.owed)} تومان</span></div>
      ${p.net > 0 ? `<button class="btn primary block-btn" data-act="nudge" data-key="${esc(p.key)}">${icon('bell')}ارسال پیام یادآوری</button>` : ''}
      <button class="btn block-btn" data-act="statement" data-key="${esc(p.key)}">${icon('down')}صورت‌حساب تصویری</button>
      <h2>سابقه حساب</h2><div class="cards">${p.debts.map(debtCard).join('')}</div>
      <button class="btn block-btn" data-act="rename" data-key="${esc(p.key)}">اصلاح نام یا یکی کردن با شخص دیگر</button>`);
  }

  function openRename(key) {
    const p = C.people(state.debts).find(x => x.key === key);
    if (!p) return;
    const others = C.people(state.debts).filter(x => x.key !== key);
    const el = openSheet('اصلاح نام', `<form novalidate>${textField('newName', 'نام درست', p.name)}
      ${others.length ? `<p class="note">برای یکی کردن، روی نام شخص دیگر بزن:</p><div class="chips names">${others.map(x => `<button type="button" class="chip" data-v="${esc(x.name)}">${esc(x.name)}</button>`).join('')}</div>` : ''}
      <button type="submit" class="btn primary block-btn">ذخیره</button></form>`);
    const form = $('form', el);
    form.addEventListener('click', e => {
      const v = e.target.closest('[data-v]')?.dataset.v;
      if (v) $('[name=newName]', form).value = v;
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const typed = val(form, 'newName');
      if (!typed) return toast('نام را وارد کن');
      const target = others.find(x => x.key === C.personKey(typed));
      const name = target ? target.name : typed;
      const apply = () => {
        p.debts.forEach(d => { d.party = name; });
        save(); closeAll(); render(); toast('ذخیره شد');
      };
      if (target) ask(`حساب «${p.name}» با «${target.name}» یکی شود؟ جدا کردن دوباره باید مورد به مورد انجام شود.`, 'یکی کن', apply);
      else apply();
    });
  }

  // متن در پنجره اشتراک‌گذاری باز می‌شود و ارسال با خود کاربر است
  async function nudge(key) {
    const p = C.people(state.debts).find(x => x.key === key);
    if (!p || p.net <= 0) return;
    const text = `سلام ${p.name} عزیز، وقتت بخیر.\nیک یادآوری دوستانه: مبلغ ${C.money(p.net)} تومان در حساب‌مان مانده است.\nهر زمان برایت مقدور بود ممنون می‌شوم واریز کنی.`;
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); toast('متن پیام کپی شد'); }
    } catch (e) { if (e.name !== 'AbortError') toast('ارسال ممکن نشد'); }
  }

  function openItem(id, itemId) {
    const d = findDebt(id), it = d?.items.find(x => x.id === itemId);
    if (!it) return;
    const rem = C.left(it), type = C.TYPES[d.type], [r] = rel(it.due);
    const verb = d.dir === 'pay' ? 'پرداخت' : 'دریافت';
    const el = openSheet(d.title, `<form novalidate>
      <div class="swap">
        <div class="top-card"><div class="split"><small>${dateText(it.due, true)}</small><small>${rem ? r : 'تسویه شده'}</small></div>
          <div class="split"><b>${type.label}</b><b class="n">${M(it.amount)}</b></div>
          <div class="split"><small>${d.items.length > 1 ? `${fa(d.items.indexOf(it) + 1)} از ${fa(d.items.length)}` : esc(d.party)}</small><small>تومان</small></div></div>
        <span class="link">${icon(rem ? 'down' : 'check')}</span>
        <div class="bottom-card">${rem ? `<div class="split"><small>مبلغ ${verb}</small><span class="mini"><button type="button" data-a="half">نصف</button><button type="button" data-a="max">کل</button></span></div>
          ${moneyField('pay', 'تومان', rem, false)}` : `<div class="center"><small>${verb} شده</small><div class="big">${M(it.paidAmount)}<small>تومان</small></div></div>`}</div>
      </div>
      <div class="kv"><span>مانده این سررسید</span><span>${M(rem)} تومان</span></div>
      <div class="kv"><span>${verb} شده</span><span>${M(it.paidAmount)} تومان</span></div>
      <div class="kv"><span>مانده کل این مورد</span><span>${M(C.remaining(d))} تومان</span></div>
      ${rem ? `<div class="slider"><span>بکش تا ${verb} ثبت شود</span><button type="button" class="knob" aria-label="ثبت ${verb}">${icon('slide')}</button></div>` : ''}
      ${!N && rem && it.due && it.due >= today() ? `<button type="button" class="btn block-btn" data-a="remind">${icon('bell')}یادآور این سررسید</button>` : ''}
      ${it.paidAmount ? `<button type="button" class="btn block-btn" data-a="unpay">لغو ${verb}</button>` : ''}
      <details><summary>ویرایش مبلغ یا تاریخ</summary>${moneyField('amount', 'مبلغ (تومان)', it.amount, false)}${dateField('due', 'تاریخ', it.due)}
        <button type="button" class="btn block-btn" data-a="update">ذخیره تغییر</button></details>
      <button type="button" class="btn block-btn" data-a="open">مشاهده کل این مورد</button></form>`);
    const form = $('form', el);
    form.addEventListener('submit', e => {
      e.preventDefault();
      const n = C.parseAmount(val(form, 'pay'));
      if (!n || n > rem) return toast('مبلغ باید بین ۱ و مانده باشد');
      closeAll(); pay(d, it, n);
    });
    if (rem) slider($('.slider', form), () => form.requestSubmit());
    form.addEventListener('click', e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'half' || a === 'max') { setMoney($('[name=pay]', form), a === 'max' ? rem : Math.ceil(rem / 2)); return; }
      if (a === 'remind') { openReminders(new Set([it.id])); return; }
      if (a === 'unpay') {
        it.paidAmount = 0; it.paidAt = null;
        // تراکنش وصل‌شده آزاد می‌شود
        state.expenses.forEach(x => { if (x.link === it.id) { delete x.link; x.cat = null; } });
      }
      else if (a === 'update') {
        const n = C.parseAmount(val(form, 'amount'));
        if (!n || n < it.paidAmount) return toast('مبلغ از پرداخت‌شده کمتر است');
        it.amount = n; it.due = val(form, 'due') || null;
      } else if (a === 'open') { closeAll(); openDetail(d.id); return; }
      else return;
      save(); closeAll(); render(); toast('ذخیره شد');
    });
  }

  // دستگیره از راست به چپ کشیده می‌شود؛ با صفحه‌کلید هم قابل استفاده است
  function slider(track, done) {
    const knob = $('.knob', track);
    let start = null, dx = 0;
    const max = () => track.clientWidth - knob.offsetWidth - 14;
    knob.addEventListener('pointerdown', e => { start = e.clientX; dx = 0; knob.setPointerCapture?.(e.pointerId); });
    knob.addEventListener('pointermove', e => {
      if (start === null) return;
      dx = Math.max(-max(), Math.min(0, e.clientX - start));
      knob.style.transform = `translateX(${dx}px)`;
    });
    const end = e => {
      if (start === null) return;
      start = null;
      const ok = e.type === 'pointerup' && -dx > max() * .8;
      knob.style.transform = '';
      if (ok) done();
    };
    knob.addEventListener('pointerup', end);
    knob.addEventListener('pointercancel', end);
    // کلیک بدون ماوس (Enter یا VoiceOver)
    knob.addEventListener('click', e => { if (e.detail === 0) done(); });
  }

  function pay(d, it, amount) {
    const before = { paidAmount: it.paidAmount, paidAt: it.paidAt };
    it.paidAmount = Math.min(it.amount, it.paidAmount + amount);
    it.paidAt = today();
    save(); render();
    const done = !C.remaining(d);
    confetti(done ? 220 : 70);
    toast(done ? `«${d.title}» کامل تسویه شد!` : 'ثبت شد', () => { Object.assign(it, before); save(); render(); });
  }

  // ---------- انتخاب تاریخ ----------
  function openPicker(button) {
    const input = button.parentElement.querySelector('input[type=hidden]');
    const j = C.iso2j(input.value || today());
    const o = { jy: j.jy, jm: j.jm };
    const el = openSheet('انتخاب تاریخ', '<div class="picker"></div><div class="btns"><button class="btn" data-a="today">امروز</button><button class="btn" data-a="y-1">سال قبل</button><button class="btn" data-a="y1">سال بعد</button><button class="btn" data-a="none">بدون تاریخ</button></div>');
    const draw = () => { $('.picker', el).innerHTML = calHead(o.jy, o.jm, 'none') + monthGrid(o.jy, o.jm, input.value, 'none'); };
    const set = iso => { input.value = iso; button.textContent = dateText(iso, true); closeSheet(); };
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.d) set(b.dataset.d);
      else if (b.dataset.step) { stepMonth(o, Number(b.dataset.step)); draw(); }
      else if (b.dataset.a === 'today') set(today());
      else if (b.dataset.a === 'none') set('');
      else if (b.dataset.a?.startsWith('y')) { o.jy += Number(b.dataset.a.slice(1)); draw(); }
    });
    draw();
  }

  // ---------- تنظیمات ----------
  const row = (act, title, sub) => `<button class="setting" data-act="${act}"><div>${title}<small>${sub}</small></div>${icon('next')}</button>`;

  function openSettings() {
    const s = state.settings;
    const el = openSheet('تنظیمات', `
      <div class="field"><span>ظاهر</span><div class="seg">${[['auto', 'خودکار'], ['dark', 'تیره'], ['light', 'روشن']].map(([v, l]) => `<button class="${s.theme === v ? 'on' : ''}" data-act="theme" data-v="${v}">${l}</button>`).join('')}</div></div>
      ${moneyField('income', 'درآمد ماهانه (تومان، اختیاری)', s.income, false)}
      <h2>یادآوری</h2>
      ${N ? `${row('setup', 'پیامک، اعلان و پنجره پرسش', 'اجازه‌ها و روشن و خاموش کردن')}
        <div class="field"><span>ساعت یادآوری سررسیدها</span><div class="seg">${[8, 9, 12, 18, 21].map(h => `<button class="${s.remindHour === h ? 'on' : ''}" data-act="remindHour" data-v="${h}">${fa(h)}</button>`).join('')}</div></div>`
        : row('ics', 'یادآور پرداخت‌ها در آیفون', 'اعلان ساعت ۹ صبح، حتی وقتی برنامه بسته است')}
      ${'setAppBadge' in navigator ? row('badge', 'نشان روی آیکن برنامه', 'تعداد معوق و امروز؛ با هر باز شدن برنامه به‌روز می‌شود') : ''}
      <h2>داده‌ها و امنیت</h2>
      ${row('backup', 'گرفتن پشتیبان', s.lastBackup ? 'آخرین: ' + dateText(s.lastBackup, true) : 'هنوز پشتیبان نگرفته‌ای')}
      ${row('restore', 'بازیابی از فایل پشتیبان', 'جایگزین داده‌های فعلی می‌شود')}
      ${window.crypto?.subtle ? row('pin', s.pin ? 'حذف قفل رمز' : 'قفل با رمز ۴ رقمی', 'قفل ظاهری برنامه؛ داده‌ها رمزنگاری نمی‌شوند') : ''}
      ${N ? '' : row('install', 'راهنمای نصب روی آیفون', 'Add to Home Screen')}
      ${row('wipe', '<span class="late">پاک کردن همه داده‌ها</span>', 'غیرقابل بازگشت')}
      <input type="file" id="file" accept=".json,application/json" hidden>`);
    $('[name=income]', el).addEventListener('change', e => { s.income = C.parseAmount(e.target.value); save(); render(); });
    $('#file', el).addEventListener('change', e => restore(e.target.files[0]));
  }

  // اشتراک‌گذاری فایل (آیفون) یا دانلود
  async function sendFile(name, text, type) {
    if (N) return N.save(name, text, type);
    const file = new File([text], name, { type });
    if (isIos && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return true; }
      catch (e) { if (e.name === 'AbortError') return false; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    return true;
  }

  async function exportReminders(ids) {
    const { text, count } = C.buildIcs(state.debts, today(), new Date(), ids);
    if (!count) return toast('سررسیدی در پیش نیست');
    if (!await sendFile('sabokbar.ics', text, 'text/calendar')) return;
    for (const { it } of C.openItems(state.debts)) {
      if (!ids || ids.has(it.id)) state.settings.exported[it.id] = C.reminderSign(it);
    }
    save(); render();
  }

  // متن در کلیپ‌بورد قرار می‌گیرد و میانبر «SabokBar» با آن اجرا می‌شود
  async function runShortcut(lines) {
    try { await navigator.clipboard.writeText(lines.join('\n')); }
    catch (e) { toast('کپی کردن ممکن نشد'); return false; }
    location.href = 'shortcuts://run-shortcut?name=SabokBar&input=clipboard';
    return true;
  }

  function markReminded(ids) {
    for (const { it } of C.openItems(state.debts)) {
      if (ids.has(it.id)) state.settings.exported[it.id] = C.reminderSign(it);
    }
    save(); render();
  }

  function openReminders(only) {
    if (N) return openSetup();
    const all = C.pendingReminders(state.debts, today()).filter(x => !only || only.has(x.it.id));
    if (!all.length) return toast('سررسیدی در پیش نیست');
    const fresh = only ? all : C.pendingReminders(state.debts, today(), state.settings.exported);
    const main = fresh.length ? fresh : all;
    const el = openSheet('یادآور پرداخت‌ها', `<p class="note">یادآورها در برنامه Reminders آیفون ساخته می‌شوند و ساعت ۹ صبح اعلان می‌دهند. بار اول باید میانبر را بسازی.</p>
      <button class="btn primary block-btn" data-a="run">${icon('bell')}ساخت یادآور (${fa(main.length)})</button>
      <div class="confirm" hidden><p class="note">اگر یادآورها در Reminders ساخته شدند، تأیید کن تا دوباره ساخته نشوند.</p>
        <button class="btn block-btn" data-a="done">${icon('check')}بله، ساخته شدند</button></div>
      <button class="btn block-btn" data-a="guide">راهنمای ساخت میانبر</button>
      ${!only && fresh.length && fresh.length < all.length ? `<button class="btn block-btn" data-a="runAll">همه سررسیدها (${fa(all.length)})</button>` : ''}
      <button class="btn block-btn" data-a="file">فایل تقویم (برای Mail)</button>`);
    let sent = null;
    el.addEventListener('click', async e => {
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (!a) return;
      if (a === 'guide') return openShortcutGuide();
      const ids = new Set((a === 'runAll' ? all : main).map(x => x.it.id));
      if (a === 'run' || a === 'runAll') {
        if (await runShortcut(C.buildShortcutLines(state.debts, today(), ids))) {
          sent = ids;
          $('.confirm', el).hidden = false;
        }
      } else if (a === 'done' && sent) { closeSheet(); markReminded(sent); toast('ثبت شد'); }
      else if (a === 'file') { closeSheet(); exportReminders(ids); }
    });
  }

  function openShortcutGuide() {
    const step = (n, html) => `<div class="step"><em>${fa(n)}</em><div>${html}</div></div>`;
    const el = openSheet('ساخت میانبر (یک بار)', `<div class="panel">
      ${step(1, 'برنامه <b>Shortcuts</b> را باز کن و <b>+</b> را بزن.')}
      ${step(2, 'اسم میانبر را دقیقاً <b dir="ltr">SabokBar</b> بگذار.')}
      ${step(3, 'اکشن <b dir="ltr">Split Text</b> را اضافه کن. ورودی: <b dir="ltr">Shortcut Input</b>، جداکننده: <b dir="ltr">New Lines</b>.')}
      ${step(4, 'اکشن <b dir="ltr">Repeat with Each</b> را اضافه کن. قدم‌های ۵ تا ۹ باید <b>داخل</b> آن باشند.')}
      ${step(5, 'اکشن <b dir="ltr">Split Text</b>. ورودی: <b dir="ltr">Repeat Item</b>، جداکننده: <b dir="ltr">Custom</b> و علامت <b dir="ltr">|</b>')}
      ${step(6, 'اکشن <b dir="ltr">Get Item from List</b>: گزینه <b dir="ltr">First Item</b> از Split Text قدم ۵.')}
      ${step(7, 'اکشن <b dir="ltr">Get Dates from Input</b> روی نتیجه قدم ۶.')}
      ${step(8, 'دوباره <b dir="ltr">Get Item from List</b>: گزینه <b dir="ltr">Last Item</b> از Split Text قدم ۵ (نه از تاریخ).')}
      ${step(9, 'اکشن <b dir="ltr">Add New Reminder</b>: متن = نتیجه قدم ۸. <b dir="ltr">Alert</b> را روی <b dir="ltr">At Time</b> و زمان را <b dir="ltr">Dates</b> قدم ۷ بگذار. فهرست دلخواه مثلاً «بدهی‌ها».')}
      </div>
      <button class="btn primary block-btn" data-a="test">آزمایش میانبر با یک یادآور</button>
      <p class="note">باید یک یادآور «آزمایش سبک‌بار» برای فردا ساعت ۹ ساخته شود. تاریخش را نگاه کن و بعد پاکش کن. دفعه اول اجازه‌هایی که آیفون می‌پرسد را تأیید کن.</p>`);
    $('[data-a=test]', el).addEventListener('click', () => runShortcut([`${C.isoLocal(C.addDays(today(), 1))}|آزمایش سبک‌بار`]));
  }

  async function backup() {
    const data = JSON.stringify({ app: 'hesabyar', version: 1, debts: state.debts, expenses: state.expenses, cats: state.cats, accounts: state.accounts, budgets: state.budgets, recurs: state.recurs, groups: state.groups.map(g => ({ ...g, remote: undefined })) }, null, 1);
    if (await sendFile(`sabokbar-backup-${today()}.json`, data, 'application/json')) {
      state.settings.lastBackup = today(); save(); render();
    }
  }

  async function restore(file) {
    if (!file) return;
    try {
      const o = JSON.parse(await file.text());
      if (o.app !== 'hesabyar') throw new Error('این فایل پشتیبان سبک‌بار نیست');
      const debts = C.normalize(o.debts);
      ask(`${fa(debts.length)} مورد بازیابی شود و جای ${fa(state.debts.length)} مورد فعلی را بگیرد؟`, 'بازیابی', () => {
        state.debts = debts;
        state.cats = loadCats(o.cats);
        state.expenses = window.Expense.normalizeExpenses(o.expenses);
        state.accounts = window.Accounts.normalizeAccounts(o.accounts);
        Object.assign(state, plans(o));
        // توکن در فایل پشتیبان نیست؛ اتصال گروه‌های همین گوشی می‌ماند
        state.groups = X.normalizeGroups(o.groups).map(g => ({ ...g, remote: state.groups.find(x => x.id === g.id)?.remote || null }));
        save(); closeAll(); render(true); toast('بازیابی شد');
      });
    } catch (e) { toast('فایل خوانده نشد'); }
  }

  function ask(text, ok, yes) {
    const el = openSheet('مطمئنی؟', `<p>${esc(text)}</p><div class="btns"><button class="btn danger" data-a="yes">${ok}</button><button class="btn" data-act="close">انصراف</button></div>`);
    $('[data-a=yes]', el).addEventListener('click', () => { closeSheet(); yes(); });
  }

  function openInstall() {
    openSheet('نصب روی آیفون', `<p>۱. این صفحه را در <b>Safari</b> باز کن.<br>۲. دکمه <b>Share</b> (مربع با فلش رو به بالا) را بزن.<br>۳. گزینه <b>Add to Home Screen</b> را انتخاب کن.<br>۴. برنامه را از آیکن «سبک‌بار» باز کن و از آنجا داده وارد کن.</p>
      <p class="note">داده‌ها فقط داخل همین برنامه نصب‌شده می‌مانند. با حذف برنامه پاک می‌شوند، پس گاهی پشتیبان بگیر.</p>`);
  }

  function demo() {
    const t = C.iso2j(today());
    const at = (offset, day) => { const o = { ...t }; stepMonth(o, offset); return C.j2iso(o.jy, o.jm, day); };
    const mk = (type, title, party, amount, count, first, paid = 0, extra = {}) => {
      const items = C.buildSchedule({ amount, count, first });
      items.slice(0, paid).forEach(i => { i.paidAmount = i.amount; i.paidAt = i.due; });
      return { id: C.uid(), type, dir: 'pay', title, party, note: 'نمونه آزمایشی', bank: '', chequeNo: '', sayad: '', remindDays: 2, items, ...extra };
    };
    state.debts = [
      mk('loan', 'وام خودرو', 'بانک ملت', 8500000, 24, at(-6, 1), 7),
      mk('cheque', 'چک لوازم خانه', 'فروشگاه نمونه', 45000000, 1, C.addDays(today(), 12), 0, { bank: 'صادرات', chequeNo: '123456' }),
      mk('personal', 'قرض از علی', 'علی', 12000000, 1, C.addDays(today(), -3)),
      mk('bill', 'اجاره خانه', 'صاحب‌خانه', 15000000, 12, C.addDays(today(), 1)),
      mk('personal', 'قرض به سارا', 'سارا', 5000000, 1, C.addDays(today(), 20), 0, { dir: 'receive' })
    ];
    save(); render(true); toast('داده نمونه اضافه شد', () => { state.debts = []; save(); render(true); });
  }

  // ---------- قفل ----------
  async function hash(pin, salt) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + pin));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  function pinScreen(title, onDone, canCancel, finger) {
    const el = $('#lock');
    let pin = '';
    el.hidden = false;
    el.innerHTML = `<b>${title}</b><div class="pin-dots">${'<i></i>'.repeat(4)}</div><div class="pad">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="glass" data-n="${n}">${fa(n)}</button>`).join('')}
      ${finger ? `<button class="glass" data-n="finger" aria-label="اثر انگشت">${icon('finger')}</button>` : '<span></span>'}<button class="glass" data-n="0">۰</button><button class="glass" data-n="del" aria-label="پاک کردن">${icon('back')}</button></div>
      ${canCancel ? '<button class="btn" data-n="cancel">انصراف</button>' : ''}`;
    el.onclick = async e => {
      const n = e.target.closest('[data-n]')?.dataset.n;
      if (!n) return;
      if (n === 'cancel') { el.hidden = true; return; }
      if (n === 'finger') { N.raw.finger(); return; }
      pin = n === 'del' ? pin.slice(0, -1) : (pin + n).slice(0, 4);
      $$('.pin-dots i', el).forEach((x, i) => x.classList.toggle('on', i < pin.length));
      if (pin.length === 4) {
        const p = pin; pin = '';
        if (await onDone(p) !== false) el.hidden = true;
        else { navigator.vibrate?.(150); $$('.pin-dots i', el).forEach(x => x.classList.remove('on')); toast('رمز درست نیست'); }
      }
    };
  }
  // اثر انگشت فقط قفل ورود را باز می‌کند، نه تغییر رمز را
  let unlocking = false;
  function lock() {
    if (!state.settings.pin) return;
    const finger = Boolean(N?.access().finger);
    unlocking = true;
    pinScreen('رمز را وارد کن', async p => {
      const ok = (await hash(p, state.settings.salt)) === state.settings.pin;
      if (ok) unlocking = false;
      return ok;
    }, false, finger);
    if (finger) N.raw.finger();
  }
  function togglePin() {
    const s = state.settings;
    if (s.pin) {
      pinScreen('رمز فعلی', async p => {
        if ((await hash(p, s.salt)) !== s.pin) return false;
        s.pin = null; save(); closeAll(); toast('قفل برداشته شد');
      }, true);
    } else {
      pinScreen('رمز ۴ رقمی جدید', async p => {
        setTimeout(() => pinScreen('تکرار رمز', async q => {
          if (p !== q) return false;
          s.salt = C.uid(); s.pin = await hash(q, s.salt); save(); closeAll(); toast('قفل فعال شد');
        }, true), 0);
      }, true);
    }
  }

  // ---------- جلوه‌ها ----------
  let toastTimer;
  function toast(text, undo) {
    const box = $('#toast');
    box.innerHTML = `<div><span>${esc(text)}</span>${undo ? '<button>برگرداندن</button>' : ''}</div>`;
    if (undo) $('button', box).onclick = () => { undo(); box.innerHTML = ''; };
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.innerHTML = ''; }, undo ? 6000 : 2600);
  }

  function confetti(n) {
    N?.raw.haptic('ok');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const c = $('#confetti'), x = c.getContext('2d');
    c.width = innerWidth; c.height = innerHeight;
    const colors = ['#0f0f11', '#b7e0dc', '#d9c6f6', '#f5c3d3', '#fbd59c'];
    const bits = Array.from({ length: n }, (_, i) => ({ x: c.width / 2, y: c.height * .65, vx: (Math.random() - .5) * 14, vy: -Math.random() * 16 - 4, c: colors[i % 5], s: 4 + Math.random() * 6, r: Math.random() * 6 }));
    let frame = 0;
    (function tick() {
      x.clearRect(0, 0, c.width, c.height);
      if (++frame > 110) return;
      for (const b of bits) {
        b.vy += .45; b.x += b.vx; b.y += b.vy; b.vx *= .98; b.r += .2;
        x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.fillStyle = b.c; x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); x.restore();
      }
      requestAnimationFrame(tick);
    })();
  }

  function updateBadge() {
    if (!('setAppBadge' in navigator)) return;
    const n = C.openItems(state.debts, 'pay').filter(x => x.it.due && x.it.due <= today()).length;
    (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
  }

  function applyTheme() {
    const s = state.settings;
    const light = s.theme === 'light' || (s.theme === 'auto' && matchMedia('(prefers-color-scheme: light)').matches);
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    $('meta[name=theme-color]').content = light ? '#f2f3f3' : '#0c0d0e';
    document.body.classList.toggle('hide-money', s.hide);
    N?.raw.theme(light, light ? '#f2f3f3' : '#0c0d0e');
  }

  // ---------- ثبت سریع ----------
  document.addEventListener('submit', e => {
    if (e.target.id !== 'quick') return;
    e.preventDefault();
    const text = val(e.target, 'q');
    if (!text) return toast('یک جمله بنویس');
    const r = X.parseSentence(text, today(), C.people(state.debts).map(p => p.name));
    if (!r.amount) toast('مبلغ را نفهمیدم؛ خودت واردش کن');
    openForm(null, r.date ?? (r.type === 'personal' ? '' : undefined), r.dir, r.party, r);
  });

  // ---------- رویدادها ----------
  const actions = {
    tab: b => go(b.dataset.tab),
    plus: openPlus,
    newDebt: () => { closeAll(); openForm(); },
    newReceive: () => { closeAll(); openForm(null, undefined, 'receive'); },
    receiveNew: () => openForm(null, undefined, 'receive'),
    newGroup: () => { closeAll(); go('dong'); dong.actions.groupNew(); },
    goDong: () => go('dong'),
    add: b => openForm(null, b.dataset.date, b.dataset.preset, b.dataset.party),
    name: b => {
      const f = b.closest('form');
      $('[name=party]', f).value = b.dataset.v;
      $('.names', f).innerHTML = nameChips(b.dataset.v);
    },
    mode: b => { listMode = b.dataset.v; query = ''; render(true); },
    person: b => openPerson(b.dataset.key),
    close: closeSheet,
    hide: () => { state.settings.hide = !state.settings.hide; save(); applyTheme(); render(); },
    settings: openSettings,
    detail: b => openDetail(b.dataset.id),
    item: b => openItem(b.dataset.id, b.dataset.item),
    edit: b => { closeAll(); openForm(findDebt(b.dataset.id)); },
    delete: b => {
      const d = findDebt(b.dataset.id);
      ask(`«${d.title}» و همه سررسیدهایش حذف شود؟`, 'حذف', () => {
        const i = state.debts.indexOf(d);
        state.debts.splice(i, 1); save(); closeAll(); render();
        toast('حذف شد', () => { state.debts.splice(i, 0, d); save(); render(); });
      });
    },
    extend: b => {
      const d = findDebt(b.dataset.id);
      const dated = d.items.filter(i => i.due).sort((a, c) => a.due.localeCompare(c.due));
      const last = dated[dated.length - 1], prev = dated[dated.length - 2];
      if (!last) return toast('این مورد تاریخ ندارد');
      const a = C.iso2j(last.due), p = prev && C.iso2j(prev.due);
      const every = p ? Math.max(1, (a.jy - p.jy) * 12 + a.jm - p.jm) : 1;
      // مبنای روز، بیشترین روز ثبت‌شده است تا ماه‌های کوتاه روز را جابه‌جا نکنند
      const base = dated.reduce((m, i) => (C.iso2j(i.due).jd > C.iso2j(m.due).jd ? i : m), dated[0]).due;
      const b0 = C.iso2j(base), span = (a.jy - b0.jy) * 12 + a.jm - b0.jm;
      for (let k = 1; k <= 12; k++) d.items.push({ id: C.uid(), due: C.addMonths(base, span + k * every), amount: last.amount, paidAmount: 0, paidAt: null });
      save(); closeAll(); openDetail(d.id); render(); toast('۱۲ دوره اضافه شد');
    },
    type: b => {
      const f = b.closest('form');
      f.dataset.type = b.dataset.v;
      $$('.types button', f).forEach(x => x.classList.toggle('on', x === b));
      syncForm(f);
    },
    dir: b => {
      b.closest('form').dataset.dir = b.dataset.v;
      $$('button', b.parentElement).forEach(x => x.classList.toggle('on', x === b));
    },
    quick: b => {
      const input = $(`[name="${b.dataset.for}"]`, b.closest('form'));
      setMoney(input, C.parseAmount(input.value) + Number(b.dataset.v));
    },
    pick: openPicker,
    filter: b => { filter = b.dataset.f; render(); },
    overdue: () => { filter = 'overdue'; go('list'); },
    receive: () => { filter = 'receive'; go('list'); },
    calStep: b => {
      stepMonth(cal, Number(b.dataset.step));
      cal.sel = C.j2iso(cal.jy, cal.jm, 1);
      render();
    },
    calDay: b => { cal.sel = b.dataset.d; render(); },
    theme: b => {
      state.settings.theme = b.dataset.v; save(); applyTheme();
      $$('button', b.parentElement).forEach(x => x.classList.toggle('on', x === b));
    },
    nudge: b => nudge(b.dataset.key),
    statement: b => dong.personImage(C.people(state.debts).find(x => x.key === b.dataset.key)),
    rename: b => openRename(b.dataset.key),
    ics: () => openReminders(),
    backup,
    restore: () => { const f = $('#file'); f.value = ''; f.click(); },
    pin: togglePin,
    install: openInstall,
    badge: async () => {
      const r = window.Notification ? await Notification.requestPermission() : 'granted';
      updateBadge();
      toast(r === 'granted' ? 'نشان آیکن فعال شد' : 'اجازه اعلان داده نشد');
    },
    setup: openSetup,
    appUpdate: () => N.raw.openUrl(APK),
    remindHour: b => {
      state.settings.remindHour = Number(b.dataset.v); save();
      $$('button', b.parentElement).forEach(x => x.classList.toggle('on', x === b));
    },
    wipe: () => ask('همه بدهی‌ها و طلب‌ها برای همیشه پاک می‌شوند و قابل بازگشت نیستند.', 'پاک کن', () => {
      state.debts = []; state.groups = []; state.expenses = []; state.cats = loadCats([]); state.accounts = []; state.budgets = {}; state.recurs = [];
      // وگرنه در باز شدن بعدی، پیامک‌ها دوباره وارد می‌شدند
      state.settings.sms = false; save(); closeAll(); render(true); toast('پاک شد');
    }),
    demo
  };

  const dong = window.DongUI({
    $, $$, esc, fa, M, icon, state, save, render, toast, openSheet, closeSheet, closeAll, ask,
    moneyField, textField, dateField, val, setMoney, dateText, today, sendFile, confetti
  });
  Object.assign(actions, dong.actions);
  const expense = window.ExpenseUI({
    $, $$, esc, fa, M, icon, state, save, render, toast, openSheet, closeSheet, closeAll, ask,
    moneyField, textField, dateField, val, dateText, today, go, sendFile, nativeSync
  });
  Object.assign(actions, expense.actions);

  let swiped = false;
  document.addEventListener('click', e => {
    if (swiped) { swiped = false; return; }
    const b = e.target.closest('[data-act]');
    if (N && (b || e.target.closest('[data-cat]'))) N.raw.haptic('tap');
    if (b && actions[b.dataset.act]) actions[b.dataset.act](b);
  });

  document.addEventListener('input', e => {
    const t = e.target;
    if (t.classList.contains('money')) setMoney(t, C.parseAmount(t.value));
    else if (t.name === 'party') $('.names', t.closest('form')).innerHTML = nameChips(t.value);
    else if (t.id === 'search') { query = t.value; $('#cards').innerHTML = listBody(); }
  });

  // کشیدن ردیف برای تسویه سریع
  let drag = null;
  document.addEventListener('pointerdown', e => {
    swiped = false;
    const r = e.target.closest('[data-swipe]');
    if (r) drag = { r, x: e.clientX, y: e.clientY, dx: 0 };
  });
  document.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) return;
    drag.dx = dx;
    drag.r.style.transition = 'none';
    drag.r.style.transform = `translateX(${dx}px)`;
    drag.r.previousElementSibling.style.opacity = Math.min(1, Math.abs(dx) / 120);
  });
  function endDrag(e) {
    if (!drag) return;
    const { r, dx } = drag;
    drag = null;
    r.style.transition = r.style.transform = '';
    r.previousElementSibling.style.opacity = 0;
    if (!dx) return;
    // فقط کلیکِ بلافاصله بعد از کشیدن نادیده گرفته می‌شود
    swiped = true;
    setTimeout(() => { swiped = false; }, 50);
    if (e.type === 'pointerup' && Math.abs(dx) > 120) {
      const d = findDebt(r.dataset.id), it = d.items.find(x => x.id === r.dataset.item);
      const inSheet = sheets.length > 0;
      pay(d, it, C.left(it));
      if (inSheet) { closeAll(); openDetail(d.id); }
    }
  }
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

  let hiddenAt = 0, lastDay = today();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 60000 && $('#lock').hidden) lock();
    if (lastDay !== today()) { lastDay = today(); render(); }
    updateBadge();
  });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', applyTheme);

  // ---------- نسخه اندروید ----------
  const SITE = 'https://aalihosseiny.github.io/sabokbar/', APK = SITE + 'android/sabokbar.apk';
  let update = false, planTimer, wantSync = false;

  // یادآورها و تنظیمات اعلان بعد از هر تغییر به گوشی داده می‌شوند
  function planNative() {
    if (!N) return;
    clearTimeout(planTimer);
    planTimer = setTimeout(() => {
      const s = state.settings;
      N.raw.configure(JSON.stringify({ ask: s.askSms, popup: s.popup, out: expense.topCats('out'), in: expense.topCats('in') }));
      N.raw.schedule(JSON.stringify({ list: C.alarms(state.debts, new Date(), s.remindHour), open: C.openItems(state.debts).map(x => x.it.id) }));
    }, 400);
  }

  function takeAnswers() {
    const list = N.answers();
    if (!list.length) return;
    expense.applyAnswers(list);
    save();
    N.raw.dropAnswers(list.length);
    render();
  }
  // پیامک‌هایی که وقتی برنامه بسته بود رسیده‌اند، بی‌صدا وارد می‌شوند
  function catchUp() {
    takeAnswers();
    if (!state.settings.sms || !N.access().sms) return;
    const { fresh } = expense.absorb(N.readSms(state.expenses.some(e => e.bank) ? 45 : 200));
    if (!fresh.length) return;
    save(); render();
    toast(`${fa(fresh.length)} تراکنش تازه`);
  }
  // دکمه همگام‌سازی
  function nativeSync() {
    if (!N.access().sms) { wantSync = true; return N.raw.ask('sms'); }
    state.settings.sms = true;
    const text = N.readSms(200);
    if (!text) return toast('پیامک بانکی پیدا نشد');
    expense.importText(text);
  }

  function openSetup() {
    state.settings.setup = true; save();
    const el = openSheet('همه‌چیز خودکار', '<div data-body></div>');
    el.dataset.setup = '';
    el.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b?.dataset.ask) N.raw.ask(b.dataset.ask);
      else if (b?.dataset.flip) { state.settings[b.dataset.flip] = !state.settings[b.dataset.flip]; save(); drawSetup(); }
    });
    drawSetup();
  }
  let blocked = '';
  function drawSetup() {
    const el = sheets.find(x => 'setup' in x.dataset);
    if (!el) return;
    const a = N.access(), s = state.settings;
    const line = (key, ic, color, title, text, flag) => `<div class="setting access"><em style="--c:${color}">${icon(ic)}</em><span><b>${title}</b><small>${text}</small></span>
      ${!a[key] ? `<button class="mini-btn" data-ask="${key}">اجازه بده</button>` : flag ? `<button class="mini-btn" data-flip="${flag}">${s[flag] ? 'خاموش کن' : 'روشن کن'}</button>` : `<span class="ok">${icon('check')}</span>`}</div>`;
    $('[data-body]', el).innerHTML = `
      ${line('sms', 'list', 'var(--mint)', 'پیامک‌های بانک', 'تراکنش‌ها خودشان وارد می‌شوند. فقط پیامک‌های دارای «مانده» خوانده می‌شوند.', 'sms')}
      ${line('notify', 'bell', 'var(--peach)', 'اعلان‌ها', `یادآوری سررسیدها ساعت ${fa(s.remindHour)}، و پرسیدن درباره هر تراکنش`, 'askSms')}
      ${line('popup', 'spark', 'var(--lav)', 'پنجره پرسش', 'همان لحظه می‌پرسد برای چی خرج شد، بدون باز شدن برنامه', 'popup')}
      ${blocked ? `<div class="panel"><b class="h">گوشی اجازه نداد؟</b>
        <p class="note">در صفحه «اطلاعات برنامه»، اگر سه‌نقطه بالای صفحه گزینه <b dir="ltr">Allow restricted settings</b> داشت آن را بزن. بعد از بخش <b dir="ltr">Permissions</b> اجازه ${blocked === 'sms' ? 'SMS' : 'Notifications'} را روشن کن.</p>
        <button class="btn block-btn" data-ask="settings">اطلاعات برنامه</button></div>` : ''}
      ${/xiaomi|redmi|poco|huawei|honor|oppo|vivo|realme|oneplus/.test(a.maker || '') ? `<div class="panel"><b class="h">برای این گوشی</b>
        <p class="note">اگر پنجره یا یادآور وقتی برنامه بسته است نیامد، در «اطلاعات برنامه» گزینه‌های <b dir="ltr">Autostart</b> و <b dir="ltr">Display pop-up windows while running in the background</b> را روشن و محدودیت باتری را بردار.</p>
        <button class="btn block-btn" data-ask="settings">اطلاعات برنامه</button></div>` : ''}
      <p class="note">پیامک‌ها از گوشی بیرون نمی‌روند.</p>
      <button class="btn primary block-btn" data-act="close">${a.sms && a.notify && a.popup ? 'تمام شد' : 'بستن'}</button>`;
  }

  // متنی که از برنامه دیگر رسیده: لینک دعوت دنگ یا پیامک بانک
  function takeText(text) {
    const link = (text.match(/https:\/\/\S*#j=\S+/) || [])[0];
    if (link) { closeAll(); go('dong'); dong.join(link); }
    else if (expense.isSms(text)) expense.importText(text);
    else if (!text.startsWith(SITE)) toast('لینک دعوت یا پیامک بانکی در متن نبود');
  }

  function startNative() {
    N.on({
      resume: () => { catchUp(); drawSetup(); },
      answers: takeAnswers,
      sms: body => {
        const { items } = expense.absorb(body.replace(/={3,}/g, ' '));
        save(); render();
        // وسط کار دیگری مزاحم نمی‌شویم؛ در خانه منتظر دسته می‌ماند
        const item = items[0] && state.expenses.find(e => e.id === items[0].id);
        if (item && !item.cat && !sheets.length && $('#lock').hidden) expense.sorter(item.id);
        else if (item) toast('تراکنش تازه رسید');
      },
      permission: r => {
        const [what, result] = r.split(':');
        blocked = result === 'blocked' ? what : '';
        if (what === 'sms' && result === 'ok') {
          state.settings.sms = true; save();
          if (wantSync) { wantSync = false; nativeSync(); } else catchUp();
        } else if (blocked && !sheets.some(x => 'setup' in x.dataset)) openSetup();
        render(); drawSetup();
      },
      item: data => { const o = JSON.parse(data); closeAll(); go('home'); openItem(o.debt, o.item); },
      text: takeText,
      finger: () => { if (unlocking) { unlocking = false; $('#lock').hidden = true; } }
    });
    window.nativeBack = () => {
      if (!$('#lock').hidden) return false;
      if (sheets.length) { closeSheet(); return true; }
      if (tab === 'tx' && expense.back()) return true;
      if (tab !== 'home') { go('home'); return true; }
      return false;
    };
    catchUp();
    planNative();
    if (!state.settings.setup && !N.access().sms) openSetup();
    // فقط شماره نسخه از سایت خوانده می‌شود
    fetch(SITE + 'android/version.json', { cache: 'no-store' }).then(r => r.json()).then(v => { if (v.code > N.raw.version()) { update = true; if (tab === 'home') render(); } }).catch(() => {});
  }

  // ---------- لینک دعوت ----------
  // توکن داخل لینک در تاریخچه مرورگر نماند
  function takeInvite() {
    if (!location.hash.startsWith('#j=')) return null;
    const link = location.href;
    history.replaceState(null, '', location.pathname);
    return link;
  }
  function joinFromLink() {
    const link = takeInvite();
    if (!link) return;
    closeAll();
    go('dong');
    dong.join(link);
  }

  // ---------- روی گوشی فقط اپ نصب‌شده کار می‌کند ----------
  const isMobile = /Android|iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  function installGate() {
    let invite = takeInvite();
    const ios = !/Android/.test(navigator.userAgent);
    const steps = ios
      ? ['این صفحه را در <b>Safari</b> باز کن (نه داخل تلگرام یا برنامه دیگر).', 'دکمه <b>Share</b> را بزن.', '<b dir="ltr">Add to Home Screen</b> را انتخاب کن.', 'از آیکن <b>سبک‌بار</b> روی صفحه اصلی وارد شو.']
      : ['دکمه زیر را بزن تا فایل نصب دانلود شود.', 'فایل را باز کن. اگر گوشی پرسید، اجازه نصب از این منبع را بده.', 'از آیکن <b>سبک‌بار</b> وارد شو و اجازه پیامک و اعلان را بده.'];
    const gate = document.createElement('div');
    gate.id = 'gate';
    const draw = () => {
      gate.innerHTML = `<h1>سبک‌بار</h1><p>${ios ? 'برای استفاده، اول سبک‌بار را روی صفحه اصلی گوشی نصب کن.' : 'نسخه اندروید پیامک‌های بانک را خودش می‌خواند و سررسیدها را یادآوری می‌کند.'}</p>
        <div class="panel">${steps.map((t, i) => `<div class="step"><em>${fa(i + 1)}</em><div>${t}</div></div>`).join('')}</div>
        ${ios ? '' : `<a class="btn primary block-btn" href="${APK}" download>${icon('down')}دریافت برنامه اندروید</a>`}
        ${invite ? `<p><b>به یک دنگ دعوت شده‌ای.</b> قبل از نصب لینک را کپی کن، بعد در اپ: دفتر ← دنگ ← دریافت دنگ بچسبان.</p>
          <button class="btn primary block-btn">کپی لینک دعوت</button>` : ''}`;
      $('button', gate)?.addEventListener('click', async e => {
        const button = e.currentTarget;
        try { await navigator.clipboard.writeText(invite); button.textContent = 'کپی شد'; }
        catch (err) { button.textContent = 'کپی ممکن نشد؛ لینک را از پیام کپی کن'; }
      });
    };
    window.addEventListener('hashchange', () => { invite = takeInvite() || invite; draw(); });
    draw();
    document.body.classList.add('gated');
    document.body.append(gate);
  }

  applyTheme();
  if (isMobile && !standalone() && !N) installGate();
  else {
    window.addEventListener('hashchange', joinFromLink);
    render(true);
    lock();
    joinFromLink();
  }
  updateBadge();
  if (N) startNative();
  if (!N && 'serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
