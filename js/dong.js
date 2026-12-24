/* صفحه‌های دنگ و کارت تصویری. ابزارهای مشترک را از app.js می‌گیرد. */
(function (root) {
  'use strict';
  const C = root.Core, X = root.Extra;

  root.DongUI = function (app) {
    const { $, $$, esc, fa, M, icon, state, save, render, toast, openSheet, closeSheet, closeAll, ask,
      moneyField, textField, dateField, val, setMoney, dateText, today, sendFile, confetti } = app;

    const find = id => state.groups.find(g => g.id === id);
    const nameOf = (g, id) => g.members.find(m => m.id === id)?.name || '؟';
    const touch = g => { g.updatedAt = Date.now(); save(); };
    const reopen = id => { closeAll(); render(); openGroup(id); };

    // ---------- فهرست گروه‌ها ----------
    function cards() {
      const list = [...state.groups].sort((a, b) => b.updatedAt - a.updatedAt);
      return `<div class="btns top"><button class="btn primary" data-act="groupNew">${icon('plus')}گروه تازه</button><button class="btn" data-act="groupImport">${icon('down')}دریافت دنگ</button></div>
        ${list.map((g, i) => {
          const net = g.me ? X.balances(g)[g.me] : null;
          return `<button class="card" style="--c:var(--${['mint', 'lav', 'peach', 'pink'][i % 4]})" data-act="group" data-id="${g.id}">
            <span class="top"><span class="badge">${icon('user')}</span><span class="mid"><b class="t">${esc(g.title)}</b><small>${fa(g.members.length)} نفر · ${fa(X.live(g).length)} ثبت</small></span></span>
            <span class="amounts"><span><small>${net === null ? 'کل خرج' : net > 0 ? 'طلب تو' : net < 0 ? 'بدهی تو' : 'بی‌حسابی'}</small><br><b>${M(net === null ? X.spent(g) : Math.abs(net))}</b> <small>تومان</small></span></span></button>`;
        }).join('') || '<div class="empty boxed"><b>هنوز گروهی نداری</b>برای سفر، مهمانی یا هم‌خانگی یک گروه بساز.</div>'}`;
    }

    // ---------- ساخت و ویرایش گروه ----------
    function openGroupForm(group) {
      const members = group ? group.members.map(m => ({ ...m })) : [];
      const el = openSheet(group ? 'ویرایش گروه' : 'گروه تازه', `<form novalidate>
        ${textField('title', 'اسم گروه', group?.title, 'placeholder="مثلاً سفر شمال"')}
        ${group ? '' : textField('mine', 'اسم خودت', state.settings.myName)}
        ${textField('member', 'اضافه کردن عضو', '', 'enterkeyhint="done"')}
        <button type="button" class="btn block-btn" data-a="add">${icon('plus')}افزودن به گروه</button>
        <div class="chips names members"></div><p class="note">برای حذف عضو روی اسمش بزن.</p>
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
          if (members.length < 2) return toast('حداقل دو عضو لازم است');
          Object.assign(group, { title, members });
          touch(group);
          return reopen(group.id);
        }
        const mine = val(form, 'mine') || 'من';
        const others = members.filter(m => C.personKey(m.name) !== C.personKey(mine));
        if (!others.length) return toast('حداقل یک عضو دیگر اضافه کن');
        const me = { id: C.uid(), name: mine };
        const g = { id: C.uid(), title, members: [me, ...others], expenses: [], me: me.id, updatedAt: Date.now() };
        state.settings.myName = mine;
        state.groups.push(g);
        save();
        reopen(g.id);
      });
      draw();
    }

    // ---------- صفحه گروه ----------
    function openGroup(id) {
      const g = find(id);
      if (!g) return;
      const bal = X.balances(g), mine = g.me ? bal[g.me] : null, todo = X.settlements(g);
      const history = X.live(g).sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.updatedAt - a.updatedAt);
      openSheet(g.title, `<div class="pair">
          <button class="pillbtn peach" data-act="expense" data-id="${g.id}"><i>${icon('plus')}</i>خرج تازه</button>
          <span class="link dark">${icon('user')}</span>
          <button class="pillbtn mint" data-act="groupShare" data-id="${g.id}"><i>${icon('up')}</i>ارسال دنگ</button></div>
        ${g.me ? '' : `<p class="note">تو کدام یک هستی؟</p><div class="chips names">${g.members.map(m => `<button class="chip" data-act="groupMe" data-id="${g.id}" data-v="${m.id}">${esc(m.name)}</button>`).join('')}</div>`}
        <div class="center"><div class="label">${mine === null ? 'کل خرج گروه' : mine > 0 ? 'تو طلبکاری' : mine < 0 ? 'تو بدهکاری' : 'حسابت صاف است'}</div><div class="big">${M(mine === null ? X.spent(g) : Math.abs(mine))}<small>تومان</small></div>
          ${mine === null ? '' : `<p class="note">کل خرج گروه: ${M(X.spent(g))} تومان</p>`}</div>
        <h2>وضعیت اعضا</h2><div class="panel">${g.members.map(m => `<div class="kv"><span>${esc(m.name)}</span><span class="${bal[m.id] > 0 ? 'ok' : bal[m.id] < 0 ? 'late' : ''}">${bal[m.id] > 0 ? 'طلبکار ' : bal[m.id] < 0 ? 'بدهکار ' : ''}${M(Math.abs(bal[m.id]))}</span></div>`).join('')}</div>
        ${todo.length ? `<h2>چه کسی به چه کسی بدهد</h2><div class="list block">${todo.map(s => `<div class="row"><span class="mid"><b>${esc(nameOf(g, s.from))} ← ${esc(nameOf(g, s.to))}</b><small>${M(s.amount)} تومان</small></span>
          <button class="mini-btn" data-act="settle" data-id="${g.id}" data-from="${s.from}" data-to="${s.to}" data-v="${s.amount}">پرداخت شد</button></div>`).join('')}</div>` : ''}
        <h2>تاریخچه</h2><div class="list block">${history.map(e => `<button class="row" data-act="expense" data-id="${g.id}" data-e="${e.id}">
          <span class="date-chip" style="--c:${e.kind === 'transfer' ? '#b7e0dc' : '#fbd59c'}">${icon(e.kind === 'transfer' ? 'check' : 'list')}</span>
          <span class="mid"><b>${esc(e.kind === 'transfer' ? `${nameOf(g, e.paidBy)} به ${nameOf(g, e.among[0])} داد` : e.title || 'خرج')}</b><small>${e.kind === 'transfer' ? 'تسویه' : `${esc(nameOf(g, e.paidBy))} داد · ${fa(e.among.length)} نفر`}${e.date ? ' · ' + dateText(e.date) : ''}</small></span>
          <span class="end"><b>${M(e.amount)}</b></span></button>`).join('') || '<div class="empty">هنوز خرجی ثبت نشده.</div>'}</div>
        <div class="btns"><button class="btn" data-act="groupEdit" data-id="${g.id}">ویرایش</button><button class="btn" data-act="groupImage" data-id="${g.id}">تصویر خلاصه</button><button class="btn danger" data-act="groupDelete" data-id="${g.id}">حذف</button></div>`);
    }

    // ---------- خرج ----------
    function openExpense(groupId, expenseId) {
      const g = find(groupId);
      const e = g.expenses.find(x => x.id === expenseId);
      if (e?.kind === 'transfer') return ask('این تسویه حذف شود؟', 'حذف', () => { e.deleted = true; e.updatedAt = Date.now(); touch(g); reopen(g.id); });
      let paidBy = e?.paidBy || g.me || g.members[0].id;
      let custom = !!e?.custom;
      const among = new Set(e ? e.among : g.members.map(m => m.id));
      const el = openSheet(e ? 'ویرایش خرج' : 'خرج تازه', `<form novalidate>
        ${textField('title', 'بابت چی؟', e?.title, 'placeholder="شام، بنزین، ویلا…"')}
        ${moneyField('amount', 'مبلغ کل (تومان)', e?.amount || 0)}
        <div class="field"><span>چه کسی پول را داد؟</span><div class="chips names payer">${g.members.map(m => `<button type="button" class="chip ${m.id === paidBy ? 'on' : ''}" data-p="${m.id}">${esc(m.name)}</button>`).join('')}</div></div>
        <div class="field"><span>تقسیم</span><div class="seg"><button type="button" data-mode="equal" class="${custom ? '' : 'on'}">مساوی</button><button type="button" data-mode="custom" class="${custom ? 'on' : ''}">مبلغ دلخواه</button></div></div>
        <div class="split-list">${g.members.map(m => `<div class="share" data-m="${m.id}"><button type="button" class="chip ${among.has(m.id) ? 'on' : ''}" data-s="${m.id}">${esc(m.name)}</button>
          <input class="input money" name="s_${m.id}" inputmode="numeric" placeholder="۰" value="${e?.custom?.[m.id] ? C.money(e.custom[m.id]) : ''}" aria-label="سهم ${esc(m.name)}"><span class="per"></span></div>`).join('')}</div>
        <p class="note sum" aria-live="polite"></p>
        ${dateField('date', 'تاریخ', e ? e.date : today())}
        <button type="submit" class="btn primary block-btn">ذخیره</button>
        ${e ? '<button type="button" class="btn danger block-btn" data-del>حذف این خرج</button>' : ''}</form>`);
      const form = $('form', el);
      const read = () => Object.fromEntries(g.members.map(m => [m.id, C.parseAmount(val(form, 's_' + m.id))]).filter(x => x[1]));
      const draw = () => {
        const amount = C.parseAmount(val(form, 'amount'));
        const equal = !custom && among.size && amount ? X.shares({ amount, among: g.members.map(m => m.id).filter(id => among.has(id)) }) : {};
        for (const row of $$('.share', form)) {
          const id = row.dataset.m;
          $('[data-s]', row).classList.toggle('on', custom || among.has(id));
          $('input', row).hidden = !custom;
          $('.per', row).hidden = custom;
          $('.per', row).textContent = equal[id] ? C.money(equal[id]) : '';
        }
        const rest = amount - Object.values(read()).reduce((s, v) => s + v, 0);
        $('.sum', form).textContent = !custom ? 'روی اسم کسی که سهم ندارد بزن.' : rest ? `${rest > 0 ? 'مانده' : 'اضافه'}: ${C.money(Math.abs(rest))} تومان` : 'جمع سهم‌ها درست است.';
      };
      form.addEventListener('input', draw);
      form.addEventListener('click', ev => {
        const b = ev.target.closest('button');
        if (!b) return;
        if (b.dataset.p) { paidBy = b.dataset.p; $$('.payer .chip', form).forEach(x => x.classList.toggle('on', x === b)); }
        else if (b.dataset.mode) { custom = b.dataset.mode === 'custom'; $$('[data-mode]', form).forEach(x => x.classList.toggle('on', x === b)); }
        else if (b.dataset.s && !custom) { among.has(b.dataset.s) ? among.delete(b.dataset.s) : among.add(b.dataset.s); }
        else if (b.hasAttribute('data-del')) {
          return ask('این خرج حذف شود؟', 'حذف', () => { e.deleted = true; e.updatedAt = Date.now(); touch(g); reopen(g.id); });
        }
        setTimeout(draw, 0); // دکمه‌های مبلغ سریع بعد از این کلیک مقدار را عوض می‌کنند
      });
      form.addEventListener('submit', ev => {
        ev.preventDefault();
        const amount = C.parseAmount(val(form, 'amount'));
        if (!amount) return toast('مبلغ را وارد کن');
        const shares = custom ? read() : null;
        const ids = custom ? Object.keys(shares) : g.members.map(m => m.id).filter(id => among.has(id));
        if (!ids.length) return toast('حداقل یک نفر باید سهم داشته باشد');
        if (custom && Object.values(shares).reduce((s, v) => s + v, 0) !== amount) return toast('جمع سهم‌ها با مبلغ کل برابر نیست');
        const data = { kind: 'expense', title: val(form, 'title'), amount, paidBy, among: ids, custom: shares, date: val(form, 'date') || null, deleted: false, updatedAt: Date.now() };
        if (e) Object.assign(e, data);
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
      const el = openSheet('دریافت دنگ', `<form novalidate><label class="field"><span>پیامی که برایت فرستاده‌اند را اینجا بچسبان</span><textarea class="input" name="code" rows="6" dir="auto"></textarea></label>
        <button type="submit" class="btn primary block-btn">دریافت</button></form>`);
      const form = $('form', el);
      form.addEventListener('submit', ev => {
        ev.preventDefault();
        let incoming;
        try { incoming = X.decodeGroup(val(form, 'code')); }
        catch (err) { return toast('کد دنگ درست نیست؛ کل پیام را کپی کن'); }
        const i = state.groups.findIndex(g => g.id === incoming.id);
        if (i < 0) state.groups.push(incoming);
        else state.groups[i] = X.mergeGroup(state.groups[i], incoming);
        save();
        reopen(incoming.id);
        toast(i < 0 ? 'گروه اضافه شد' : 'تغییرها ادغام شد');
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
      cards, personImage,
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
        settle
      }
    };
  };
})(this);
