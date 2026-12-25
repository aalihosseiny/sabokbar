/* حرکت‌های مشترک: شمارش عددها و بستن برگه با کشیدن */
(function () {
  'use strict';
  const C = window.Core, last = {};
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // عدد از مقدار قبلی به مقدار تازه می‌رسد. پایان با تایمر قطعی است، چون در پس‌زمینه فریمی اجرا نمی‌شود
  function count(el, key, replay) {
    if (!el) return;
    const text = el.textContent, to = C.parseAmount(text), from = replay ? 0 : last[key] ?? 0;
    last[key] = to;
    if (from === to || reduced()) return;
    const start = performance.now(), time = 650;
    let over = false;
    const step = now => {
      if (over) return;
      const p = Math.min(1, Math.max(0, (now - start) / time));
      el.textContent = C.money(from + (to - from) * (1 - (1 - p) ** 4));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(() => { over = true; el.textContent = text; }, time + 30);
  }

  function leave(el) {
    if (reduced() || document.hidden) return el.remove();
    el.classList.add('out');
    setTimeout(() => el.remove(), 240);
  }

  // کشیدن سر برگه به پایین آن را می‌بندد
  function draggable(sheet, head, close) {
    let y = null, dy = 0, at = 0;
    head.addEventListener('pointerdown', e => {
      if (e.target.closest('button')) return;
      y = e.clientY; dy = 0; at = Date.now();
      head.setPointerCapture(e.pointerId);
      sheet.style.transition = 'none'; sheet.style.animation = 'none';
    });
    head.addEventListener('pointermove', e => { if (y !== null) { dy = Math.max(0, e.clientY - y); sheet.style.transform = `translateY(${dy}px)`; } });
    const end = e => {
      if (y === null) return;
      y = null;
      if (e.type === 'pointerup' && (dy > 110 || (dy > 30 && dy / (Date.now() - at) > .6))) return close();
      sheet.style.transition = ''; sheet.style.transform = '';
    };
    head.addEventListener('pointerup', end);
    head.addEventListener('pointercancel', end);
  }
  window.Motion = { count, leave, draggable, reduced };
})();
