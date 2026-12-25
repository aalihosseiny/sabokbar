/* نتیجه‌گیری از تراکنش‌ها: قسط پرداخت‌شده، پیش‌بینی موجودی، تکراری‌ها، مقایسه ماه‌ها و پیشنهاد دسته. */
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : root.Core;

  const similar = (a, b, share) => Math.abs(a - b) <= Math.max(a, b) * share;
  const real = e => e.cat !== 'transfer' && e.cat !== 'ignore';
  const days = (a, b) => Math.abs(C.diffDays(a, b));

  // برداشت یا واریزی که مبلغش با مانده یک سررسید برابر و تاریخش حداکثر ده روز دور است
  function dueMatches(debts, list) {
    const open = C.openItems(debts).filter(x => x.it.due);
    const all = [];
    for (const e of list) {
      if (e.link || (e.cat && e.cat !== (e.dir === 'out' ? 'debt' : 'collect'))) continue;
      for (const x of open) {
        if ((x.d.dir === 'pay') !== (e.dir === 'out') || Math.abs(C.left(x.it) - e.amount) > 2 || e.skip?.includes(x.it.id)) continue;
        const gap = days(e.date, x.it.due);
        if (gap <= 10) all.push({ e, ...x, gap });
      }
    }
    const used = new Set();
    return all.sort((a, b) => a.gap - b.gap).filter(m => !used.has(m.e) && !used.has(m.it) && used.add(m.e) && used.add(m.it));
  }

  // سررسیدهای یک مورد ماهانه تا تاریخ to؛ ماهی که تراکنشش آمده حساب نمی‌شود
  function recurDates(r, list, today, to) {
    const out = [];
    let { jy, jm } = C.iso2j(today);
    for (let i = 0; i < 14; i++) {
      const date = C.j2iso(jy, jm, Math.min(r.day, C.monthLength(jy, jm)));
      if (date > to) break;
      const seen = list.some(e => e.dir === r.dir && real(e) && similar(e.amount, r.amount, 0.1) && days(e.date, date) <= 7);
      if (!seen && (date >= today || days(date, today) <= 7)) out.push(date < today ? today : date);
      if (++jm > 12) { jm = 1; jy++; }
    }
    return out;
  }

  /* موجودی منهای پرداخت‌های پیش رو. طلب‌ها حساب نمی‌شوند چون قطعی نیستند.
     daily: بیشترین خرج روزانه‌ای که هیچ پرداختی را بی‌پول نمی‌گذارد. */
  function forecast({ balance, debts, recurs, list, today, span = 30 }) {
    const to = C.addDays(today, span);
    const events = C.openItems(debts, 'pay').filter(x => x.it.due && x.it.due <= to)
      .map(x => ({ date: x.it.due < today ? today : x.it.due, amount: -C.left(x.it), title: x.d.title, late: x.it.due < today }));
    for (const r of recurs) {
      if (r.off) continue;
      for (const date of recurDates(r, list, today, to)) events.push({ date, amount: r.dir === 'in' ? r.amount : -r.amount, title: r.title, recur: true });
    }
    events.sort((a, b) => a.date.localeCompare(b.date) || a.amount - b.amount);
    let run = balance, daily = Infinity;
    for (const v of events) {
      // پول باید تا رسیدن واریز هم برسد
      const wait = C.diffDays(v.date, today);
      if (v.amount > 0 && wait) daily = Math.min(daily, run / wait);
      run += v.amount;
      v.after = run;
      daily = Math.min(daily, v.after / (wait + 1));
    }
    daily = Math.max(0, Math.floor(Math.min(daily, run / (span + 1)) / 1000) * 1000);
    return { events, end: run, daily, to, short: events.find(v => v.after < 0) || null };
  }

  // دست‌کم سه ماه پشت سر هم، با مبلغ و روز نزدیک. خریدهای پرتکرار هم‌مبلغ کنار گذاشته می‌شوند
  function findRecurring(list, recurs, today, of) {
    const month = e => { const j = C.iso2j(e.date); return j.jy * 12 + j.jm; };
    const pool = list.filter(e => real(e) && !e.link && e.cat !== 'debt' && e.cat !== 'collect').map(e => ({ e, m: month(e), d: C.iso2j(e.date).jd, k: of(e) }))
      .sort((a, b) => b.e.date.localeCompare(a.e.date));
    const now = month({ date: today }), used = new Set(), found = [];
    for (const x of pool) {
      if (x.m < now - 1) break;
      if (used.has(x)) continue;
      const line = [x];
      for (let m = x.m - 1; ; m--) {
        const same = pool.filter(y => y.m === m && y.e.dir === x.e.dir && y.k === x.k && similar(y.e.amount, x.e.amount, 0.1));
        const hit = same.length <= 2 && same.find(y => Math.abs(y.d - x.d) <= 4 && (!y.e.cat || !x.e.cat || y.e.cat === x.e.cat));
        if (!hit) break;
        line.push(hit);
      }
      if (line.length < 3) continue;
      line.forEach(y => used.add(y));
      if (recurs.some(r => r.dir === x.e.dir && similar(r.amount, x.e.amount, 0.1) && Math.abs(r.day - x.d) <= 7)) continue;
      const src = line.map(y => y.e);
      found.push({ dir: x.e.dir, amount: x.e.amount, day: x.d, cat: src.find(e => e.cat)?.cat || null, title: src.find(e => e.note)?.note || '', months: line.length });
    }
    return found;
  }

  // ماه انتخاب‌شده با ماه قبل. ماه جاری فقط تا همین روز مقایسه می‌شود
  function compare(list, jy, jm, today) {
    const t = C.iso2j(today), current = t.jy === jy && t.jm === jm;
    const [py, pm] = jm === 1 ? [jy - 1, 12] : [jy, jm - 1];
    const by = {};
    let before = 0, now = 0;
    for (const e of list) {
      if (e.dir !== 'out' || !real(e)) continue;
      const j = C.iso2j(e.date), cat = e.cat || '';
      const slot = j.jy === jy && j.jm === jm ? 'now' : j.jy === py && j.jm === pm && (!current || j.jd <= t.jd) ? 'before' : null;
      if (!slot) continue;
      by[cat] = by[cat] || { cat, now: 0, before: 0 };
      by[cat][slot] += e.amount;
      if (slot === 'now') now += e.amount; else before += e.amount;
    }
    return { now, before, current, cats: Object.values(by).filter(c => c.cat).sort((a, b) => Math.abs(b.now - b.before) - Math.abs(a.now - a.before)) };
  }

  function sixMonths(list, jy, jm) {
    const out = Array.from({ length: 6 }, (_, i) => { const n = jy * 12 + jm - 1 - (5 - i); return { jy: Math.floor(n / 12), jm: n % 12 + 1, in: 0, out: 0 }; });
    for (const e of list) {
      if (!real(e)) continue;
      const j = C.iso2j(e.date), slot = out.find(m => m.jy === j.jy && m.jm === j.jm);
      if (slot) slot[e.dir] += e.amount;
    }
    return out;
  }

  // پیامک اسم فروشگاه ندارد؛ فقط از مبلغ و حساب تراکنش‌های قبلی حدس می‌زنیم
  function suggestCat(list, e, of) {
    const past = list.filter(x => x !== e && x.dir === e.dir && x.cat && x.cat !== 'ignore');
    const tiers = [x => x.amount === e.amount && of(x) === of(e), x => x.amount === e.amount, x => similar(x.amount, e.amount, 0.03) && of(x) === of(e)];
    for (const [i, test] of tiers.entries()) {
      const hits = past.filter(test);
      // یک نمونه فقط وقتی کافی است که مبلغ عیناً همان و غیررُند باشد
      if (hits.length < 2 && !(hits.length && i < 2 && e.amount % 10000)) continue;
      const count = {};
      for (const x of hits) count[x.cat] = (count[x.cat] || 0) + 1;
      const [cat, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0];
      if (n / hits.length >= 0.7) return cat;
    }
    return null;
  }

  // اکسل خانه‌ای را که با = + - @ شروع شود فرمول می‌خواند
  const cell = v => { const s = typeof v === 'number' ? String(v) : String(v).replace(/^([=+\-@\t\r])/, "'$1"); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const toCsv = rows => '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n');

  function normalizeBudgets(o, cats) {
    const out = {};
    if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (Object.hasOwn(cats, k) && Number.isFinite(+v) && +v > 0) out[k] = Math.round(+v);
    return out;
  }
  function normalizeRecurs(list, cats) {
    if (!Array.isArray(list)) return [];
    return list.filter(r => r && /^[\w-]{1,40}$/.test(r.id) && Number.isFinite(+r.amount) && +r.amount > 0 && +r.day >= 1 && +r.day <= 31).map(r => ({
      id: r.id, title: String(r.title || '').slice(0, 60), amount: Math.round(+r.amount), dir: r.dir === 'in' ? 'in' : 'out', day: Math.round(+r.day),
      cat: Object.hasOwn(cats, r.cat) ? r.cat : null, off: Boolean(r.off)
    }));
  }

  const api = { dueMatches, recurDates, forecast, findRecurring, compare, sixMonths, suggestCat, toCsv, normalizeBudgets, normalizeRecurs };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Insight = api;
})(this);
