/* حساب‌ها: موجودی از روی مانده پیامک‌ها، دفتر حساب و پیدا کردن تراکنش‌های گم‌شده. */
(function (root) {
  'use strict';
  const C = typeof module !== 'undefined' ? require('./core.js') : root.Core;

  const signed = e => (e.dir === 'in' ? e.amount : -e.amount);
  // مبلغ و مانده جدا از ریال به تومان گرد می‌شوند
  const near = (a, b) => Math.abs(a - b) <= 2;
  const stamp = e => e.date + (e.time || '');

  // «بانک|چهار رقم آخر». اگر پیامکی شماره حساب ندارد و بانک فقط یک حساب دارد، همان است
  function keyer(list) {
    const known = {};
    for (const e of list) if (e.bank && e.acct) (known[e.bank] = known[e.bank] || new Set()).add(e.acct);
    const resolve = key => {
      const [bank, acct] = key.split('|');
      return acct === '' && known[bank]?.size === 1 ? `${bank}|${[...known[bank]][0]}` : key;
    };
    const of = e => (e.acc ? resolve(e.acc) : e.bank ? resolve(`${e.bank}|${e.acct || ''}`) : '');
    return { of, resolve };
  }

  // آیا مانده e ادامه مانده قبلی است؟ «رند» بلو جدا از مبلغ برداشت کم می‌شود
  const follows = (prev, e) => near(prev + signed(e), e.bal) || Boolean(e.extra && near(prev + signed(e) - e.extra, e.bal));

  // پیامک‌های یک دقیقه ترتیب مشخصی ندارند؛ از روی مانده‌ها مرتب می‌شوند
  function chain(list) {
    const groups = new Map();
    for (const e of [...list].sort((a, b) => stamp(a).localeCompare(stamp(b)))) (groups.get(stamp(e)) || groups.set(stamp(e), []).get(stamp(e))).push(e);
    const out = [];
    for (const group of groups.values()) {
      const rest = [...group];
      while (rest.length) {
        const prev = out[out.length - 1];
        const next = (prev && rest.find(e => follows(prev.bal, e))) || rest.find(e => !rest.some(o => o !== e && follows(o.bal, e))) || rest[0];
        out.push(next);
        rest.splice(rest.indexOf(next), 1);
      }
    }
    return out;
  }

  /* دفتر یک حساب، از قدیم به جدید. هر ردیف: { e, after, gap, round, loose }
     gap: مبلغ علامت‌داری که پیش از این تراکنش گم شده؛ loose: ثبت دستی که مانده پیامک‌ها جایی برایش ندارد. */
  function ledger(list, opening = 0) {
    const sms = chain(list.filter(e => Number.isFinite(e.bal)));
    const manual = list.filter(e => !Number.isFinite(e.bal)).sort((a, b) => stamp(a).localeCompare(stamp(b)));
    const rows = [], tail = [], head = [];
    if (sms.length) {
      const first = sms[0], last = sms[sms.length - 1];
      const slots = sms.map((e, i) => {
        const diff = i ? e.bal - signed(e) - sms[i - 1].bal : 0;
        const round = Boolean(i && e.extra && near(diff, -e.extra));
        return { e, round: round ? e.extra : 0, gap: round || near(diff, 0) ? 0 : diff, fill: [] };
      });
      const put = (slot, e) => { slot.fill.push(e); slot.gap -= signed(e); if (near(slot.gap, 0)) slot.gap = 0; };
      const free = manual.filter(e => {
        const slot = e.before && slots.find(s => s.e.id === e.before);
        if (slot) put(slot, e);
        return !slot;
      });
      for (const e of free) {
        const slot = slots.find((s, i) => i && s.gap && near(s.gap, signed(e)) && s.e.date >= e.date && sms[i - 1].date <= e.date);
        if (slot) put(slot, e);
        else if (e.date > last.date || (e.date === last.date && (!e.time || e.time > last.time))) tail.push(e);
        else head.push(e);
      }
      opening = first.bal - signed(first);
      let run = opening;
      for (const s of slots) {
        for (const e of s.fill) rows.push({ e, after: run += signed(e), gap: 0, round: 0, loose: false });
        rows.push({ e: s.e, after: run = s.e.bal, gap: s.gap, round: s.round, loose: false });
      }
      for (const e of head) {
        const at = rows.findIndex(r => stamp(r.e) > stamp(e));
        rows.splice(at < 0 ? rows.length : at, 0, { e, after: null, gap: 0, round: 0, loose: true });
      }
    } else tail.push(...manual);
    let run = sms.length ? sms[sms.length - 1].bal : opening;
    for (const e of tail) rows.push({ e, after: run += signed(e), gap: 0, round: 0, loose: false });
    return { rows, opening, balance: run, gaps: rows.filter(r => r.gap), last: rows.length ? rows[rows.length - 1].e : null, sms: sms.length };
  }

  // خلاصه یک ماه: موجودی اول + واریز − برداشت − رند + گم‌شده = موجودی آخر
  function monthOf(book, jy, jm) {
    const from = C.j2iso(jy, jm, 1), to = C.j2iso(jy, jm, C.monthLength(jy, jm));
    const s = { rows: [], open: book.opening, close: book.opening, in: 0, out: 0, round: 0, gap: 0 };
    for (const r of book.rows) {
      if (r.e.date > to) break;
      if (r.e.date < from) { if (r.after !== null) s.open = s.close = r.after; continue; }
      s.rows.push(r);
      if (r.loose) continue;
      s[r.e.dir] += r.e.amount; s.round += r.round; s.gap += r.gap; s.close = r.after;
    }
    return s;
  }

  // برداشت از یک حساب و واریز هم‌مبلغ به حساب دیگر، با حداکثر یک روز فاصله
  function transferPairs(list, of) {
    const open = list.filter(e => !e.cat && of(e)).sort((a, b) => stamp(a).localeCompare(stamp(b)));
    const used = new Set(), pairs = [];
    for (const out of open) {
      if (out.dir !== 'out' || out.noPair) continue;
      const inn = open.filter(e => e.dir === 'in' && !used.has(e) && e.amount === out.amount && of(e) !== of(out) && Math.abs(C.diffDays(e.date, out.date)) <= 1)
        .sort((a, b) => Math.abs(C.diffDays(a.date, out.date)) - Math.abs(C.diffDays(b.date, out.date)))[0];
      if (inn) { used.add(inn); pairs.push([out, inn]); }
    }
    return pairs;
  }

  const KEY = /^[^"'<>&]{1,40}$/;
  function normalizeAccounts(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    return list.filter(a => a && typeof a.key === 'string' && KEY.test(a.key) && !seen.has(a.key) && seen.add(a.key)).map(a => ({
      key: a.key, name: String(a.name || '').trim().slice(0, 30), color: /^#[0-9a-f]{6}$/i.test(a.color) ? a.color : '', out: Boolean(a.out),
      opening: Number.isFinite(a.opening) ? Math.round(a.opening) : 0
    }));
  }

  const api = { signed, keyer, ledger, monthOf, transferPairs, normalizeAccounts, KEY };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Accounts = api;
})(this);
