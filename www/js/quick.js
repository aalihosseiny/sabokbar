/* پنجره کوچک اندروید: همین که پیامک بانک رسید، می‌پرسد برای چی بوده.
   اینجا چیزی در داده‌های اپ نوشته نمی‌شود؛ پاسخ در صف می‌ماند و خود اپ ثبتش می‌کند. */
(function () {
  'use strict';
  const C = window.Core, X = window.Expense, I = window.Insight, N = window.Native, V = window.Motion;
  const box = document.querySelector('#quick');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const M = n => `<span class="m">${C.money(n)}</span>`;
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  let o = {};
  try { o = JSON.parse(localStorage.getItem('hesabyar.v1')) || {}; } catch (e) { /* هنوز داده‌ای نیست */ }
  X.setCustom(X.normalizeCats(o.cats));
  const settings = o.settings || {}, expenses = X.normalizeExpenses(o.expenses), budgets = I.normalizeBudgets(o.budgets, X.CATS);
  let debts = [];
  try { debts = C.normalize(o.debts); } catch (e) { /* بدهی ثبت نشده */ }
  const light = settings.theme !== 'dark' && (settings.theme !== 'auto' || matchMedia('(prefers-color-scheme: light)').matches);
  document.documentElement.dataset.theme = light ? 'light' : 'dark';
  document.body.classList.toggle('hide-money', Boolean(settings.hide));
  N.raw.theme(light, '#00000000');

  let busy = false;
  const close = () => { box.querySelector('.overlay')?.classList.add('out'); setTimeout(() => N.raw.close(), V.reduced() ? 0 : 220); };

  function show() {
    const list = N.waiting();
    if (!list.length) return close();
    const body = list[0], e = X.parseSms(body.replace(/={3,}/g, ' '), C.todayIso()).items[0];
    if (!e) { N.raw.answer(body, '{}'); return show(); }
    const of = window.Accounts.keyer([...expenses, e]).of;
    const guess = I.suggestCat(expenses, e, of), due = I.dueMatches(debts, [{ ...e, cat: null }])[0];
    const used = {};
    for (const x of expenses.slice(-300)) if (x.cat) used[x.cat] = (used[x.cat] || 0) + 1;
    const keys = Object.keys(X.CATS).filter(k => X.fits(k, e.dir)).sort((a, b) => (X.CATS[a][2] === 'both') - (X.CATS[b][2] === 'both') || (used[b] || 0) - (used[a] || 0));
    const old = box.firstElementChild;
    box.innerHTML = `<div class="overlay ${old ? 'still' : ''}"><div class="sheet" role="dialog" aria-modal="true" aria-label="تراکنش تازه">
      <div class="sheet-head"><h3>${e.dir === 'in' ? 'واریز تازه' : 'برای چی خرج شد؟'}</h3>${list.length > 1 ? `<span class="tagpill">${C.faDigits(list.length)} تراکنش</span>` : ''}<button class="icon-btn" data-a="later" aria-label="بستن">${svg('M6 6l12 12M18 6 6 18')}</button></div>
      <div class="quick-top ${e.dir}"><i>${svg(e.dir === 'in' ? 'M17 7 7 17M7 8v9h9' : 'M7 17 17 7M8 7h9v9')}</i><div><div class="big">${M(e.amount)}<small>تومان</small></div>
        <small>${esc(e.bank)}${e.acct ? ' ' + C.faDigits(e.acct) : ''} · ${C.faDigits(e.time)} · مانده ${M(e.bal)}</small></div></div>
      <input class="input" name="note" maxlength="200" placeholder="توضیح (اختیاری)" aria-label="توضیح" enterkeyhint="done">
      ${due ? `<button class="btn primary block-btn" data-due="${esc(due.it.id)}">${svg('M5 12.5l4.5 4.500L19 7')}${esc(due.d.title)} بود</button>` : ''}
      ${guess ? `<button class="btn ${due ? '' : 'primary'} block-btn" data-cat="${guess}">${X.catIcon(X.CATS[guess][3])}پیشنهاد: ${X.CATS[guess][0]}</button>` : ''}
      <div class="cats short">${keys.map(k => `<button class="cat" data-cat="${k}" style="--c:${X.CATS[k][1]}"><i>${X.catIcon(X.CATS[k][3])}</i>${X.CATS[k][0]}</button>`).join('')}</div>
      <div class="btns">${keys.length > 8 ? '<button class="btn" data-a="all">همه دسته‌ها</button>' : ''}<button class="btn" data-a="later">بعداً</button></div></div></div>`;
    const overlay = box.firstElementChild, sheet = overlay.firstElementChild;
    V.count(sheet.querySelector('.big .m'), 'quick', true);
    V.draggable(sheet, sheet.querySelector('.sheet-head'), close);
    sheet.querySelector('input').addEventListener('keydown', ev => { if (ev.key === 'Enter') ev.target.blur(); });
    busy = false;
    overlay.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (busy) return;
      if (ev.target === overlay || b?.dataset.a === 'later') return close();
      if (!b) return;
      if (b.dataset.a === 'all') { sheet.querySelector('.cats').classList.remove('short'); b.remove(); return; }
      const note = sheet.querySelector('[name=note]').value.trim(), cat = b.dataset.cat;
      if (!cat && !b.dataset.due) return;
      busy = true;
      N.raw.haptic('ok');
      N.raw.answer(body, JSON.stringify(cat ? { cat, note } : { link: b.dataset.due, note }));
      expenses.push({ ...e, cat: cat || 'debt', note });
      done(sheet, e, cat, due);
    });
  }

  // تأیید کوتاه، همراه با وضع بودجه همان دسته
  function done(sheet, e, cat, due) {
    const j = C.iso2j(C.todayIso()), limit = e.dir === 'out' && budgets[cat];
    const spent = limit ? X.monthSummary(expenses, j.jy, j.jm).out.cats.find(c => c[0] === cat)?.[1] || 0 : 0;
    const text = limit ? (spent > limit ? `${M(spent - limit)} تومان بیشتر از بودجه` : `${M(limit - spent)} تومان از بودجه مانده`) : 'ثبت شد';
    sheet.innerHTML = `<div class="quick-done"><span class="tick">${svg('M5 12.5l4.5 4.500L19 7')}</span><b>${cat ? X.CATS[cat][0] : esc(due.d.title)}</b><small class="${limit && spent > limit ? 'late' : ''}">${text}</small>
      ${limit ? `<span class="track limit"><i style="width:${Math.min(100, spent / limit * 100)}%;background:${spent > limit ? 'var(--red)' : X.CATS[cat][1]}"></i></span>` : ''}</div>`;
    setTimeout(show, limit ? 1500 : 850);
  }

  // پیامک بعدی وقتی پنجره باز است: بعد از همین یکی پرسیده می‌شود
  N.on({ more: () => { if (!box.firstElementChild) show(); } });
  show();
})();
