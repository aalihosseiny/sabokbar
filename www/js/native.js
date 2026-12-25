/* پل نسخه اندروید. در نسخه وب، window.Native خالی است و هیچ‌چیز عوض نمی‌شود. */
(function () {
  'use strict';
  const N = window.SabokNative;
  window.Native = null;
  if (!N) return;
  const json = (text, fallback) => { try { return JSON.parse(text); } catch (e) { return fallback; } };
  const handlers = {};
  let saved = null;
  window.nativeEvent = (name, data) => {
    if (name === 'saved') { saved?.(data === 'ok'); saved = null; } else handlers[name]?.(data);
  };
  window.Native = {
    raw: N,
    on: map => Object.assign(handlers, map),
    access: () => json(N.access(), {}),
    // پیام‌ها با همان جداکننده میانبر آیفون به هم وصل می‌شوند
    readSms: days => json(N.readSms(days), []).map(t => t.replace(/={3,}/g, ' ')).join('\n=====\n'),
    answers: () => json(N.answers(), []),
    waiting: () => json(N.waiting(), []),
    async save(name, data, type) {
      const bytes = new Uint8Array(await new Blob([data]).arrayBuffer());
      let bin = '';
      for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
      return new Promise(done => { saved?.(false); saved = done; N.save(name, type, btoa(bin)); });
    }
  };
  const define = (key, value) => Object.defineProperty(navigator, key, { configurable: true, value });
  define('share', async ({ text, url }) => N.share([text, url].filter(Boolean).join('\n')));
  define('clipboard', { writeText: async t => N.copy(t), readText: async () => { throw new Error('unavailable'); } });
})();
