/* صفحه‌های دنگ و کارت تصویری. ابزارهای مشترک را از app.js می‌گیرد. */
(function (root) {
  'use strict';
  const C = root.Core, X = root.Extra, S = root.Sync;

  root.DongUI = function (app) {
    const { $, $$, esc, fa, M, icon, state, save, render, toast, openSheet, closeSheet, closeAll, ask,
      moneyField, textField, dateField, val, setMoney, dateText, today, sendFile, confetti } = app;

    const find = id => state.groups.find(g => g.id === id);
    const nameOf = (g, id) => g.members.find(m => m.id === id)?.name || '؟';
    const touch = g => { g.updatedAt = Date.now(); save(); later(g); };
    const reopen = id => { closeAll(); render(); openGroup(id); };

    // ---------- فهرست گروه‌ها ----------
    function cards() {
      const list = [...state.groups].sort((a, b) => b.updatedAt - a.updatedAt);
      return `<div class="btns top"><button class="btn primary" data-act="groupNew">${icon('plus')}گروه تازه</button><button class="btn" data-act="groupImport">${icon('down')}دریافت دنگ</button></div>
        <button class="btn block-btn" data-act="syncSetup">${icon('repeat')}${state.settings.sync ? 'همگام‌سازی: متصل' : 'اتصال برای همگام‌سازی'}</button>
        ${list.map((g, i) => {
          const net = g.me ? X.balances(g)[g.me] : null;
          return `<button class="card" style="--c:var(--${['mint', 'lav', 'peach', 'pink'][i % 4]})" data-act="group" data-id="${g.id}">
            <span class="top"><span class="badge">${icon('user')}</span><span class="mid"><b class="t">${esc(g.title)}</b><small>${fa(g.members.length)} نفر · ${fa(X.live(g).length)} ثبت${g.remote ? ' · همگام' : ''}</small></span></span>
            <span class="amounts"><span><small>${net === null ? 'کل خرج' : net > 0 ? 'طلب تو' : net < 0 ? 'بدهی تو' : 'بی‌حسابی'}</small><br><b>${M(net === null ? X.spent(g) : Math.abs(net))}</b> <small>تومان</small></span></span></button>`;
        }).join('') || '<div class="empty boxed"><b>هنوز گروهی نداری</b>برای سفر، مهمانی یا هم‌خانگی یک گروه بساز.</div>'}`;
    }

    // ---------- ساخت و ویرایش گروه ----------
    function openGroupForm(group) {
      const members = group ? group.members.map(m => ({ ...m })) : [];
      const before = new Set(members.map(m => m.id));
      const el = openSheet(group ? 'ویرایش گروه' : 'گروه تازه', `<form novalidate>
        ${textField('title', 'اسم گروه', group?.title, 'placeholder="مثلاً سفر شمال"')}
        ${group ? '' : textField('mine', 'اسم خودت', state.settings.myName)}
        ${textField('member', 'اضافه کردن عضو', '', 'enterkeyhint="done"')}
        <button type="button" class="btn block-btn" data-a="add">${icon('plus')}افزودن به گروه</button>
        <div class="chips names members"></div><p class="note">${group ? 'برای حذف عضو روی اسمش بزن.' : 'لازم نیست کسی را اضافه کنی؛ می‌توانی بعد از ساخت، لینک دعوت بفرستی.'}</p>
        <button type="submit" class="btn primary block-btn">ذخیره</button></form>`);
      const form = $('form', el), input = $('[name=member]', form);
      const draw = () => { $('.members', form).innerHTML = members.map((m, i) => `<button type="button" class="chip" data-i="${i}">${esc(m.name)} ✕</button>`).join(''); };
      const add = () => {
        const name = val(form, 'member');
        if (!name) return;
        if (members.some(m => C.personKey(m.name) === C.personKey(name))) return toast('این اسم هست');
        members.push({ id: C.uid(), name });
        input.value = '';
        draw();
      };
      input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      form.addEventListener('click', e => {
        if (e.target.closest('[data-a=add]')) return add();
        const chip = e.target.closest('[data-i]');
        if (!chip) return;
        const m = members[Number(chip.dataset.i)];
        if (group?.expenses.some(x => !x.deleted && (x.paidBy === m.id || x.among.includes(m.id)))) return toast('این عضو در خرج‌ها هست و حذف نمی‌شود');
        members.splice(Number(chip.dataset.i), 1);
        draw();
      });
      form.addEventListener('submit', e => {
        e.preventDefault();
        add();
        const title = val(form, 'title') || 'دنگ';
        if (group) {
          if (!members.length) return toast('حداقل یک عضو لازم است');
          const kept = new Set(members.map(m => m.id));
          group.removed = [...new Set([...(group.removed || []), ...[...before].filter(id => !kept.has(id))])];
          // عضوی که هم‌زمان از گوشی دیگر رسیده حذف نمی‌شود
          Object.assign(group, { title, members: [...members, ...group.members.filter(m => !before.has(m.id) && !kept.has(m.id))], metaAt: Date.now() });
          touch(group);
          return reopen(group.id);
        }
        const mine = val(form, 'mine') || 'من';
        const others = members.filter(m => C.personKey(m.name) !== C.personKey(mine));
        const me = { id: C.uid(), name: mine };
        const g = { id: C.uid(), title, members: [me, ...others], expenses: [], removed: [], me: me.id, metaAt: Date.now(), updatedAt: Date.now(), remote: null };
        state.settings.myName = mine;
        if (state.settings.sync) g.remote = { ...state.settings.sync, key: S.newKey() };
        state.groups.push(g);
        save();
        reopen(g.id);
        syncGroup(g);
      });
      draw();
    }

    // ---------- صفحه گروه ----------
    function openGroup(id) {
      const g = find(id);
      if (!g) return;
      const bal = X.balances(g), mine = g.me ? bal[g.me] : null, todo = X.settlements(g);
      const history = X.live(g).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.updatedAt - a.updatedAt);
      const sheet = openSheet(g.title, `<div class="pair">
          <button class="pillbtn peach" data-act="expense" data-id="${g.id}"><i>${icon('plus')}</i>خرج تازه</button>
          <span class="link dark">${icon('user')}</span>
          <button class="pillbtn mint" data-act="groupShare" data-id="${g.id}"><i>${icon('up')}</i>ارسال دنگ</button></div>
        ${g.me ? '' : `<p class="note">تو کدام یک هستی؟</p><div class="chips names">${g.members.map(m => `<button class="chip" data-act="groupMe" data-id="${g.id}" data-v="${m.id}">${esc(m.name)}</button>`).join('')}</div>`}
        <div class="center"><div class="label">${mine === null ? 'کل خرج گروه' : mine > 0 ? 'تو طلبکاری' : mine < 0 ? 'تو بدهکاری' : 'حسابت صاف است'}</div><div class="big">${M(mine === null ? X.spent(g) : Math.abs(mine))}<small>تومان</small></div>
          ${mine === null ? '' : `<p class="note">کل خرج گروه: ${M(X.spent(g))} تومان</p>`}</div>
        ${syncBox(g)}
        <h2>وضعیت اعضا</h2><div class="panel">${g.members.map(m => `<div class="kv"><span>${esc(m.name)}</span><span class="${bal[m.id] > 0 ? 'ok' : bal[m.id] < 0 ? 'late' : ''}">${bal[m.id] > 0 ? 'طلبکار ' : bal[m.id] < 0 ? 'بدهکار ' : ''}${M(Math.abs(bal[m.id]))}</span></div>`).join('')}</div>
        ${todo.length ? `<h2>چه کسی به چه کسی بدهد</h2><div class="list block">${todo.map(s => `<div class="row"><span class="mid"><b>${esc(nameOf(g, s.from))} ← ${esc(nameOf(g, s.to))}</b><small>${M(s.amount)} تومان</small></span>
          <button class="mini-btn" data-act="settle" data-id="${g.id}" data-from="${s.from}" data-to="${s.to}" data-v="${s.amount}">پرداخت شد</button></div>`).join('')}</div>` : ''}
        <h2>تاریخچه</h2><div class="list block">${history.map(e => `<button class="row" data-act="expense" data-id="${g.id}" data-e="${e.id}">
          <span class="date-chip" style="--c:${e.kind === 'transfer' ? '#b7e0dc' : '#fbd59c'}">${icon(e.kind === 'transfer' ? 'check' : 'list')}</span>
          <span class="mid"><b>${esc(e.kind === 'transfer' ? `${nameOf(g, e.paidBy)} به ${nameOf(g, e.among[0])} داد` : e.title || 'خرج')}</b><small>${e.kind === 'transfer' ? 'تسویه' : `${esc(nameOf(g, e.paidBy))} داد · ${fa(e.among.length)} نفر`}${e.date ? ' · ' + dateText(e.date) : ''}</small></span>
          <span class="end"><b>${M(e.amount)}</b></span></button>`).join('') || '<div class="empty">هنوز خرجی ثبت نشده.</div>'}</div>
        <div class="btns"><button class="btn" data-act="groupEdit" data-id="${g.id}">ویرایش</button><button class="btn" data-act="groupImage" data-id="${g.id}">تصویر خلاصه</button><button class="btn danger" data-act="groupDelete" data-id="${g.id}">حذف</button></div>`);
      sheet.dataset.group = g.id;
    }

    // ---------- خرج ----------
    function openExpense(groupId, expenseId) {
      const g = find(groupId);
      const e = g.expenses.find(x => x.id === expenseId);
      const current = () => g.expenses.find(x => x.id === expenseId);
      const drop = () => { Object.assign(current(), { deleted: true, updatedAt: Date.now() }); touch(g); reopen(g.id); };
      if (e?.kind === 'transfer') return ask('این تسویه حذف شود؟', 'حذف', drop);
      let paidBy = e?.paidBy || g.me || g.members[0].id;
      let mode = e?.split?.mode || (e?.custom ? 'custom' : 'equal');
      const among = new Set(e ? e.among : g.members.map(m => m.id));
      const weighted = () => mode === 'ratio' || mode === 'percent';
      const number = text => Number(C.enDigits(text).replace(/[٫/،,]/g, '.')) || 0;
      const shown = n => fa(String(n));
      const el = openSheet(e ? 'ویرایش خرج' : 'خرج تازه', `<form novalidate>
        ${textField('title', 'بابت چی؟', e?.title, 'placeholder="شام، بنزین، ویلا…"')}
        ${moneyField('amount', 'مبلغ کل (تومان)', e?.amount || 0)}
        <div class="field"><span>چه کسی پول را داد؟</span><div class="chips names payer">${g.members.map(m => `<button type="button" class="chip ${m.id === paidBy ? 'on' : ''}" data-p="${m.id}">${esc(m.name)}</button>`).join('')}</div></div>
        <div class="field"><span>تقسیم</span><div class="seg">${[['equal', 'مساوی'], ['ratio', 'نسبت'], ['percent', 'درصد'], ['custom', 'مبلغ']].map(([v, l]) => `<button type="button" data-mode="${v}" class="${mode === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
        <div class="split-list">${g.members.map(m => `<div class="share" data-m="${m.id}"><button type="button" class="chip" data-s="${m.id}">${esc(m.name)}</button>
          <input class="input money" name="s_${m.id}" inputmode="numeric" placeholder="۰" value="${e?.custom?.[m.id] ? C.money(e.custom[m.id]) : ''}" aria-label="مبلغ سهم ${esc(m.name)}">
          <input class="input weight" name="w_${m.id}" inputmode="decimal" placeholder="۰" value="${e?.split?.values[m.id] ? shown(e.split.values[m.id]) : ''}" aria-label="نسبت یا درصد ${esc(m.name)}">
          <span class="per"></span></div>`).join('')}</div>
        <p class="note sum" aria-live="polite"></p>
        ${dateField('date', 'تاریخ', e ? e.date : today())}
        <button type="submit" class="btn primary block-btn">ذخیره</button>
        ${e ? '<button type="button" class="btn danger block-btn" data-del>حذف این خرج</button>' : ''}</form>`);
      const form = $('form', el);
      const inOrder = () => g.members.map(m => m.id);
      const read = () => Object.fromEntries(inOrder().map(id => [id, C.parseAmount(val(form, 's_' + id))]).filter(x => x[1]));
      const weights = () => Object.fromEntries(inOrder().map(id => [id, number(val(form, 'w_' + id))]).filter(x => x[1] > 0));
      const total = o => Object.values(o).reduce((s, v) => s + v, 0);
      // مقدار اولیه هنگام رفتن به نسبت یا درصد
      const fill = () => {
        const ids = inOrder().filter(id => among.has(id));
        const start = mode === 'ratio' ? Object.fromEntries(ids.map(id => [id, 1]))
          : Object.fromEntries(Object.entries(X.allocate(10000, Object.fromEntries(ids.map(id => [id, 1])))).map(([id, v]) => [id, v / 100]));
        for (const id of inOrder()) $(`[name="w_${id}"]`, form).value = start[id] ? shown(start[id]) : '';
      };
      const draw = () => {
        const amount = C.parseAmount(val(form, 'amount'));
        const w = weights();
        const parts = !amount ? {} : weighted() ? (total(w) ? X.allocate(amount, w) : {})
          : mode === 'equal' && among.size ? X.shares({ amount, among: inOrder().filter(id => among.has(id)) }) : {};
        for (const row of $$('.share', form)) {
          const id = row.dataset.m;
          $('[data-s]', row).classList.toggle('on', mode === 'custom' || (weighted() ? !!w[id] : among.has(id)));
          $('.money', row).hidden = mode !== 'custom';
          $('.weight', row).hidden = !weighted();
          $('.per', row).hidden = mode === 'custom';
          $('.per', row).textContent = parts[id] ? C.money(parts[id]) : '';
        }
        const rest = amount - total(read());
        const over = 100 - total(w);
        $('.sum', form).textContent = mode === 'equal' ? 'روی اسم کسی که سهم ندارد بزن.'
          : mode === 'ratio' ? 'عدد ۲ یعنی دو برابرِ سهم عدد ۱. برای بدون سهم، خالی بگذار.'
          : mode === 'percent' ? (Math.abs(over) < 0.001 ? 'جمع درصدها ۱۰۰ است.' : `${over > 0 ? 'مانده' : 'اضافه'}: ${shown(Math.round(Math.abs(over) * 100) / 100)} درصد`)
          : rest ? `${rest > 0 ? 'مانده' : 'اضافه'}: ${C.money(Math.abs(rest))} تومان` : 'جمع سهم‌ها درست است.';
      };
      form.addEventListener('input', draw);
      form.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.dataset.p) { paidBy = b.dataset.p; $$('.payer .chip', form).forEach(x => x.classList.toggle('on', x === b)); }
        else if (b.dataset.mode) {
          mode = b.dataset.mode;
          $$('[data-mode]', form).forEach(x => x.classList.toggle('on', x === b));
          if (weighted()) fill();
        }
        else if (b.dataset.s && mode === 'equal') { among.has(b.dataset.s) ? among.delete(b.dataset.s) : among.add(b.dataset.s); }
        else if (b.hasAttribute('data-del')) {
          return ask('این خرج حذف شود؟', 'حذف', drop);
        }
        setTimeout(draw, 0); // دکمه‌های مبلغ سریع بعد از این کلیک مقدار را عوض می‌کنند
      });
      form.addEventListener('submit', ev => {
        ev.preventDefault();
        const amount = C.parseAmount(val(form, 'amount'));
        if (!amount) return toast('مبلغ را وارد کن');
        let shares = null, split = null;
        if (mode === 'custom') {
          shares = read();
          if (total(shares) !== amount) return toast('جمع سهم‌ها با مبلغ کل برابر نیست');
        } else if (weighted()) {
          const values = weights();
          if (!total(values)) return toast('حداقل یک نفر باید سهم داشته باشد');
          if (mode === 'percent' && Math.abs(total(values) - 100) >= 0.001) return toast('جمع درصدها باید ۱۰۰ باشد');
          shares = X.allocate(amount, values);
          split = { mode, values };
        }
        const ids = shares ? Object.keys(shares) : inOrder().filter(id => among.has(id));
        if (!ids.length) return toast('حداقل یک نفر باید سهم داشته باشد');
        const data = { kind: 'expense', title: val(form, 'title'), amount, paidBy, among: ids, custom: shares, split, date: val(form, 'date') || null, deleted: false, updatedAt: Date.now() };
        if (e) Object.assign(current(), data);
        else g.expenses.push({ id: C.uid(), ...data });
        touch(g);
        reopen(g.id);
      });
      draw();
    }

    function settle(b) {
      const g = find(b.dataset.id), amount = Number(b.dataset.v);
      ask(`${nameOf(g, b.dataset.from)} مبلغ ${C.money(amount)} تومان به ${nameOf(g, b.dataset.to)} داده است؟`, 'ثبت', () => {
        g.expenses.push({ id: C.uid(), kind: 'transfer', title: '', amount, paidBy: b.dataset.from, among: [b.dataset.to], custom: null, date: today(), deleted: false, updatedAt: Date.now() });
        touch(g);
        reopen(g.id);
        confetti(X.settlements(g).length ? 70 : 220);
      });
    }

    // ---------- ارسال و دریافت ----------
    function summaryText(g) {
      const todo = X.settlements(g);
      return `دنگ «${g.title}»\nکل خرج: ${C.money(X.spent(g))} تومان\n${todo.map(s => `${nameOf(g, s.from)} به ${nameOf(g, s.to)}: ${C.money(s.amount)} تومان`).join('\n') || 'همه بی‌حساب‌اند.'}`;
    }
    function openShare(id) {
      const g = find(id);
      const el = openSheet('ارسال دنگ', `<p class="note">سبک‌بار سرور ندارد و دنگ خودکار همگام نمی‌شود. کسی که اپ را دارد، کل پیام را کپی می‌کند و در «دریافت دنگ» می‌چسباند. هر وقت چیزی عوض شد دوباره بفرست؛ تغییرها با هم ادغام می‌شوند.</p>
        <button class="btn primary block-btn" data-a="code">ارسال برای کسی که اپ دارد</button>
        <button class="btn block-btn" data-a="text">ارسال خلاصه متنی</button>`);
      el.addEventListener('click', async ev => {
        const a = ev.target.closest('[data-a]')?.dataset.a;
        if (!a) return;
        const text = a === 'code' ? `${summaryText(g)}\n\nبرای دیدن در سبک‌بار این پیام را کپی کن:\n${X.encodeGroup(g)}` : summaryText(g);
        try {
          if (navigator.share) await navigator.share({ text });
          else { await navigator.clipboard.writeText(text); toast('کپی شد'); }
        } catch (err) { if (err.name !== 'AbortError') toast('ارسال ممکن نشد'); }
      });
    }
    function openImport() {
      const el = openSheet('دریافت دنگ', `<form novalidate><label class="field"><span>لینک دعوت یا پیامی که برایت فرستاده‌اند</span><textarea class="input" name="code" rows="6" dir="auto"></textarea></label>
        <button type="submit" class="btn primary block-btn">دریافت</button></form>`);
      const form = $('form', el);
      form.addEventListener('submit', async ev => {
        ev.preventDefault();
        const text = val(form, 'code');
        if (S.isInvite(text)) return join(text);
        let incoming;
        try { incoming = X.decodeGroup(text); }
        catch (err) { return toast('کد دنگ درست نیست؛ کل پیام را کپی کن'); }
        const i = state.groups.findIndex(g => g.id === incoming.id);
        if (i < 0) state.groups.push(incoming);
        else Object.assign(state.groups[i], X.mergeGroup(state.groups[i], incoming));
        save();
        reopen(incoming.id);
        toast(i < 0 ? 'گروه اضافه شد' : 'تغییرها ادغام شد');
      });
    }

    // ---------- همگام‌سازی ----------
    const status = {}, running = new Set(), again = new Set(), timers = {};

    const statusText = g => status[g.id]?.error ? status[g.id].error
      : status[g.id]?.at ? `آخرین همگام‌سازی ${fa(status[g.id].at)}` : 'هنوز همگام نشده';
    function syncBox(g) {
      if (!g.remote) {
        return `<button class="btn block-btn" data-act="${state.settings.sync ? 'syncOn' : 'syncSetup'}" data-id="${g.id}">${icon('repeat')}روشن کردن همگام‌سازی</button>`;
      }
      return `${g.members.length < 2 ? '<p class="note">هنوز کسی عضو نشده؛ لینک دعوت بفرست.</p>' : ''}<p class="note sync-status ${status[g.id]?.error ? 'late' : ''}">${statusText(g)}</p>
        <div class="btns top"><button class="btn primary" data-act="syncInvite" data-id="${g.id}">دعوت دوستان</button><button class="btn" data-act="syncNow" data-id="${g.id}">${icon('repeat')}همگام‌سازی</button></div>`;
    }

    const topSheet = () => [...document.querySelectorAll('#sheets .overlay')].pop();
    function refresh(g, changed) {
      const top = topSheet();
      if (top?.dataset.group === g.id) {
        if (changed) {
          const y = $('.sheet', top).scrollTop;
          reopen(g.id);
          $('.sheet', topSheet()).scrollTop = y;
        } else {
          const line = $('.sync-status', top);
          if (line) { line.textContent = statusText(g); line.classList.toggle('late', !!status[g.id]?.error); }
        }
      } else if (changed && !top) render();
    }

    async function syncGroup(g) {
      if (!g?.remote) return;
      if (running.has(g.id)) return again.add(g.id);
      running.add(g.id);
      let changed = false;
      try {
        const merged = await S.sync(g);
        if (find(g.id) === g) {
          // تغییرهایی که در حین ارسال ثبت شده‌اند هم نگه داشته می‌شوند
          const next = X.mergeGroup(g, merged);
          changed = X.canon(next) !== X.canon(g);
          if (changed) { Object.assign(g, next); save(); }
          status[g.id] = { at: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }) };
        }
      } catch (err) {
        status[g.id] = { error: err.message };
      }
      running.delete(g.id);
      if (find(g.id) === g) refresh(g, changed);
      if (again.delete(g.id)) syncGroup(g);
    }
    // چند تغییر پشت سر هم با یک بار ارسال می‌شوند
    function later(g) {
      clearTimeout(timers[g.id]);
      timers[g.id] = setTimeout(() => syncGroup(g), 1200);
    }
    const syncAll = () => state.groups.forEach(syncGroup);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) syncAll(); });
    setInterval(() => { if (!document.hidden) syncGroup(find(topSheet()?.dataset.group)); }, 30000);
    setTimeout(syncAll, 500);

    function syncOn(id) {
      const g = find(id);
      g.remote = { ...state.settings.sync, key: S.newKey() };
      save();
      reopen(g.id);
      syncGroup(g);
    }

    function openSyncSetup(groupId) {
      const cfg = state.settings.sync;
      const el = openSheet('همگام‌سازی دنگ', `<p class="note">دنگ‌ها رمز می‌شوند و در یک مخزن <b>خصوصی</b> گیت‌هاب تو ذخیره می‌شوند. دوستانی که فقط دعوت می‌شوند به این تنظیم نیاز ندارند.</p>
        <div class="panel">
          <div class="step"><em>${fa(1)}</em><div>در گیت‌هاب یک مخزن تازه <b dir="ltr">Private</b> بساز، مثلاً <b dir="ltr">sabokbar-data</b></div></div>
          <div class="step"><em>${fa(2)}</em><div><b dir="ltr">Settings → Developer settings → Fine-grained tokens</b> و بعد <b dir="ltr">Generate new token</b></div></div>
          <div class="step"><em>${fa(3)}</em><div><b dir="ltr">Only select repositories</b> و فقط همان مخزن. در <b dir="ltr">Repository permissions</b> گزینه <b dir="ltr">Contents</b> را روی <b dir="ltr">Read and write</b> بگذار.</div></div>
          <div class="step"><em>${fa(4)}</em><div>توکن را کپی کن و اینجا بچسبان.</div></div></div>
        <form novalidate>
          ${textField('repo', 'مخزن', cfg?.repo || '', 'dir="ltr" placeholder="username/sabokbar-data" autocapitalize="off" spellcheck="false"')}
          ${textField('token', 'توکن', '', `type="password" dir="ltr" placeholder="${cfg ? 'ذخیره شده؛ برای تغییر توکن تازه بچسبان' : 'github_pat_…'}"`)}
          <button type="submit" class="btn primary block-btn">بررسی و ذخیره</button>
          ${cfg ? '<button type="button" class="btn danger block-btn" data-off>قطع همگام‌سازی در این گوشی</button>' : ''}</form>`);
      const form = $('form', el);
      $('[data-off]', form)?.addEventListener('click', () => ask('همگام‌سازی همه گروه‌ها در این گوشی خاموش و توکن پاک شود؟', 'قطع کن', () => {
        state.settings.sync = null;
        state.groups.forEach(g => { g.remote = null; });
        save(); closeAll(); render();
      }));
      form.addEventListener('submit', async ev => {
        ev.preventDefault();
        const repo = S.repoName(val(form, 'repo'));
        const token = val(form, 'token') || cfg?.token;
        if (!repo) return toast('مخزن را به شکل username/repo بنویس');
        if (!token) return toast('توکن را بچسبان');
        const button = $('[type=submit]', form);
        button.disabled = true;
        try { await S.checkRepo({ repo, token }); }
        catch (err) { button.disabled = false; return toast(err.message); }
        state.settings.sync = { repo, token };
        // توکن تازه به گروه‌های همین مخزن هم داده می‌شود
        state.groups.forEach(g => { if (g.remote?.repo === repo) g.remote = { ...g.remote, token }; });
        save();
        toast('متصل شد');
        if (groupId) syncOn(groupId);
        else { closeAll(); render(); syncAll(); }
      });
    }

    function openInvite(id) {
      const g = find(id);
      const el = openSheet('دعوت دوستان', `<p class="note"><b>این کد را فقط برای اعضای مطمئن بفرست.</b> توکن مخزن داخل آن است و هر کس آن را داشته باشد می‌تواند داده‌های مخزن دنگ را بخواند، تغییر دهد یا پاک کند.</p>
        <p class="note">دوستت روی لینک می‌زند، اسمش را می‌نویسد و عضو می‌شود. در آیفون، اگر اپ را نصب کرده، لینک را کپی کند و در «دریافت دنگ» بچسباند.</p>
        <button class="btn primary block-btn" data-a="send">ارسال لینک دعوت</button>`);
      $('[data-a=send]', el).addEventListener('click', async () => {
        await syncGroup(g);
        if (status[g.id]?.error) return toast(status[g.id].error);
        const text = `دعوت به دنگ «${g.title}» در سبک‌بار\n${S.invite(g, window.Native ? 'https://aalihosseiny.github.io/sabokbar/' : location.origin + location.pathname)}`;
        try {
          if (navigator.share) await navigator.share({ text });
          else { await navigator.clipboard.writeText(text); toast('کپی شد'); }
        } catch (err) {
          if (err.name === 'AbortError') return;
          try { await navigator.clipboard.writeText(text); toast('کپی شد'); }
          catch (e) { toast('دوباره دکمه را بزن'); }
        }
      });
    }

    // ---------- عضو شدن با لینک دعوت ----------
    async function join(text) {
      toast('در حال اتصال…');
      let incoming;
      try { incoming = await S.join(text); }
      catch (err) { return toast(err.message); }
      const mine = find(incoming.id);
      if (mine?.me) {
        Object.assign(mine, X.mergeGroup(mine, incoming), { remote: incoming.remote });
        save(); reopen(mine.id);
        return toast('قبلاً عضو این گروه هستی');
      }
      openJoinSheet(incoming);
    }

    function openJoinSheet(incoming) {
      const el = openSheet(`عضویت در «${incoming.title}»`, `<form novalidate>${textField('name', 'اسم تو', state.settings.myName)}
        <button type="submit" class="btn primary block-btn">عضو می‌شوم</button>
        <p class="note">اگر اسمت از قبل در گروه هست، روی آن بزن:</p>
        <div class="chips names">${incoming.members.map(m => `<button type="button" class="chip" data-v="${m.id}">${esc(m.name)}</button>`).join('')}</div></form>`);
      const form = $('form', el);
      const enter = (memberId, newName) => {
        let g = find(incoming.id);
        if (g) Object.assign(g, X.mergeGroup(g, incoming), { remote: incoming.remote });
        else state.groups.push(g = incoming);
        if (newName) g.members.push({ id: memberId, name: newName });
        g.me = memberId;
        g.updatedAt = Date.now();
        state.settings.myName = newName || nameOf(g, memberId);
        save();
        reopen(g.id);
        toast('عضو شدی');
        syncGroup(g);
      };
      form.addEventListener('click', ev => {
        const id = ev.target.closest('[data-v]')?.dataset.v;
        if (id) enter(id);
      });
      form.addEventListener('submit', ev => {
        ev.preventDefault();
        const name = val(form, 'name');
        if (!name) return toast('اسمت را بنویس');
        if (incoming.members.some(m => C.personKey(m.name) === C.personKey(name))) return toast('این اسم در گروه هست؛ اگر خودتی روی آن بزن');
        enter(C.uid(), name);
      });
    }

    // ---------- کارت تصویری ----------
    async function shareImage({ title, label, big, rows }) {
      try { await Promise.all([400, 700].map(w => document.fonts.load(`${w} 40px YB`, 'ابپ۱۲۳'))); } catch (e) { /* فونت پیش‌فرض */ }
      const W = 1080, rowH = 104, H = 560 + Math.max(1, rows.length) * rowH + 130;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      c.dir = 'rtl';
      const x = c.getContext('2d');
      x.direction = 'rtl';
      const box = (bx, by, w, h, r, color) => { x.fillStyle = color; x.beginPath(); x.roundRect(bx, by, w, h, r); x.fill(); };
      const write = (text, tx, ty, size, color, align = 'right', weight = 400, max = 860) => {
        x.font = `${weight} ${size}px YB, Tahoma, sans-serif`; x.fillStyle = color; x.textAlign = align;
        x.fillText(text, tx, ty, max);
      };
      box(0, 0, W, H, 0, '#f2f3f3');
      write(title, W - 70, 120, 56, '#0f0f11', 'right', 700, 700);
      write(dateText(today(), true), 70, 118, 34, '#6b6e72', 'left');
      box(50, 180, W - 100, 300, 56, '#c2e4e1');
      write(label, W / 2, 270, 38, '#0f0f11', 'center');
      write(big, W / 2, 390, 96, '#0f0f11', 'center', 700, 900);
      write('تومان', W / 2, 448, 32, '#3b3d40', 'center');
      box(50, 510, W - 100, H - 640, 56, '#0f0f11');
      rows.forEach(([right, left], i) => {
        const y = 590 + i * rowH;
        write(right, W - 100, y, 36, '#fff', 'right', 400, 560);
        write(left, 100, y, 38, '#fff', 'left', 700, 320);
        if (i < rows.length - 1) box(100, y + 36, W - 200, 2, 1, '#2c2d31');
      });
      write('ساخته شده با سبک‌بار', W / 2, H - 55, 30, '#6b6e72', 'center');
      const blob = await new Promise(r => c.toBlob(r, 'image/png'));
      await sendFile('sabokbar.png', blob, 'image/png');
    }

    function groupImage(id) {
      const g = find(id), todo = X.settlements(g);
      shareImage({
        title: g.title, label: 'کل خرج گروه', big: C.money(X.spent(g)),
        rows: todo.length ? todo.map(s => [`${nameOf(g, s.from)} به ${nameOf(g, s.to)}`, C.money(s.amount)]) : [['همه بی‌حساب‌اند', '✓']]
      });
    }

    function personImage(p) {
      const rows = p.debts.filter(d => C.remaining(d)).map(d => {
        const n = C.nextItem(d);
        return [`${d.title}${n.due ? ' · ' + dateText(n.due) : ''}`, `${d.dir === 'receive' ? '+' : '−'} ${C.money(C.remaining(d))}`];
      });
      shareImage({
        title: `صورت‌حساب ${p.name}`,
        // متن از دید گیرنده تصویر نوشته می‌شود
        label: p.net > 0 ? 'مانده بدهی شما' : p.net < 0 ? 'مانده طلب شما' : 'حساب‌مان صاف است',
        big: C.money(Math.abs(p.net)), rows: rows.length ? rows : [['مورد بازی نمانده', '✓']]
      });
    }

    function remove(id) {
      const g = find(id);
      ask(`گروه «${g.title}» از این گوشی حذف شود؟`, 'حذف', () => {
        const i = state.groups.indexOf(g);
        state.groups.splice(i, 1);
        save(); closeAll(); render();
        toast('حذف شد', () => { state.groups.splice(i, 0, g); save(); render(); });
      });
    }

    return {
      cards, personImage, join,
      actions: {
        groupNew: () => openGroupForm(),
        groupEdit: b => openGroupForm(find(b.dataset.id)),
        groupImport: openImport,
        group: b => openGroup(b.dataset.id),
        groupShare: b => openShare(b.dataset.id),
        groupImage: b => groupImage(b.dataset.id),
        groupDelete: b => remove(b.dataset.id),
        groupMe: b => { const g = find(b.dataset.id); g.me = b.dataset.v; save(); reopen(g.id); },
        expense: b => openExpense(b.dataset.id, b.dataset.e),
        settle,
        syncSetup: b => openSyncSetup(b.dataset.id),
        syncOn: b => syncOn(b.dataset.id),
        syncNow: b => syncGroup(find(b.dataset.id)),
        syncInvite: b => openInvite(b.dataset.id)
      }
    };
  };
})(this);
