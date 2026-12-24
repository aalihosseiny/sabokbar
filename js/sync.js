/* همگام‌سازی دنگ با یک مخزن خصوصی گیت‌هاب. داده‌ها قبل از ارسال رمز می‌شوند. */
(function (root) {
  'use strict';
  const X = typeof module !== 'undefined' ? require('./extra.js') : root.Extra;
  const PREFIX = 'SBKS1:';

  const toB64 = bytes => btoa(String.fromCharCode(...bytes));
  const fromB64 = s => Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0));

  const newKey = () => toB64(crypto.getRandomValues(new Uint8Array(32)));
  const importKey = k => crypto.subtle.importKey('raw', fromB64(k), 'AES-GCM', false, ['encrypt', 'decrypt']);

  async function seal(obj, key) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await importKey(key), new TextEncoder().encode(JSON.stringify(obj)));
    const out = new Uint8Array(12 + data.byteLength);
    out.set(iv);
    out.set(new Uint8Array(data), 12);
    return toB64(out);
  }
  async function unseal(text, key) {
    const bytes = fromB64(text);
    const data = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, await importKey(key), bytes.slice(12));
    return JSON.parse(new TextDecoder().decode(data));
  }

  // نشانی مخزن را هم به شکل «نام/مخزن» و هم لینک کامل می‌پذیرد
  function repoName(input) {
    const s = String(input || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/(\.git)?\/*$/, '');
    return /^[\w-]+\/[\w.-]+$/.test(s) ? s : null;
  }

  async function call(fetchFn, token, path, options = {}) {
    try {
      return await fetchFn('https://api.github.com/repos/' + path, {
        ...options, cache: 'no-store',
        headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' }
      });
    } catch (e) { throw new Error('اتصال به گیت‌هاب برقرار نشد'); }
  }
  function fail(status) {
    if (status === 401) return new Error('توکن معتبر نیست یا منقضی شده');
    if (status === 403) return new Error('توکن اجازه نوشتن ندارد یا درخواست‌ها زیاد شده');
    if (status === 404) return new Error('مخزن پیدا نشد یا توکن به آن دسترسی ندارد');
    return new Error('خطای گیت‌هاب ' + status);
  }

  async function checkRepo({ repo, token }, fetchFn = fetch) {
    const res = await call(fetchFn, token, repo);
    if (!res.ok) throw fail(res.status);
    const info = await res.json();
    if (!info.private) throw new Error('این مخزن عمومی است؛ مخزن باید Private باشد');
  }

  const file = g => `${g.remote.repo}/contents/dong/${g.id}.enc`;

  async function download(g, fetchFn) {
    const res = await call(fetchFn, g.remote.token, file(g));
    if (res.status === 404) return null;
    if (!res.ok) throw fail(res.status);
    const body = await res.json();
    let data;
    try { data = await unseal(atob(body.content.replace(/\s/g, '')), g.remote.key); }
    catch (e) { throw new Error('کلید این گروه با فایل همخوان نیست'); }
    const [group] = X.normalizeGroups([{ ...data, remote: null, me: null }]);
    if (!group || group.id !== g.id) throw new Error('فایل گروه خراب است');
    return { group, sha: body.sha };
  }

  // دریافت، ادغام و در صورت نیاز ارسال؛ اگر هم‌زمان کسی نوشته باشد دوباره تلاش می‌شود
  async function sync(g, fetchFn = fetch) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const found = await download(g, fetchFn);
      const merged = found ? X.mergeGroup(g, found.group) : g;
      if (found && X.canon(merged) === X.canon(found.group)) return merged;
      const content = btoa(await seal({ ...merged, me: null, remote: undefined }, g.remote.key));
      const res = await call(fetchFn, g.remote.token, file(g), { method: 'PUT', body: JSON.stringify({ message: 'sync', content, sha: found?.sha }) });
      if (res.ok) return merged;
      if (res.status !== 409 && res.status !== 422) throw fail(res.status);
    }
    throw new Error('چند نفر هم‌زمان ثبت کردند؛ دوباره امتحان کن');
  }

  // کد دعوت: نشانی مخزن، توکن، کلید رمز و شناسه گروه
  const invite = g => PREFIX + btoa(JSON.stringify({ r: g.remote.repo, t: g.remote.token, k: g.remote.key, g: g.id }));

  async function join(text, fetchFn = fetch) {
    const m = String(text).match(/SBKS1:([A-Za-z0-9+/=]+)/);
    let o;
    try { o = JSON.parse(atob(m[1])); } catch (e) { throw new Error('کد دعوت درست نیست'); }
    const [probe] = X.normalizeGroups([{ id: o.g, members: [{ id: 'x', name: 'x' }], expenses: [], remote: { repo: o.r, token: o.t, key: o.k } }]);
    if (!probe?.remote) throw new Error('کد دعوت درست نیست');
    const found = await download(probe, fetchFn);
    if (!found) throw new Error('گروه در مخزن پیدا نشد');
    return { ...found.group, remote: probe.remote };
  }

  const api = { newKey, seal, unseal, repoName, checkRepo, sync, invite, join };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Sync = api;
})(this);
