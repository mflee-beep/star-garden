/* 竖着拿手机时整个画面转了 90 度，浏览器自带的滑动会失灵。这里按手指在画面里的位移来滚动，松手后带一点惯性。
   横着拿、用电脑时什么都不做 */
(() => {
  let g = null, x = 0, y = 0, vx = 0, vy = 0, t = 0, raf = 0, on = false;
  const box = e => { for (; e && e.id !== 'stage'; e = e.parentElement) { const c = getComputedStyle(e), v = /auto|scroll/.test(c.overflowY) && e.scrollHeight > e.clientHeight + 1, h = /auto|scroll/.test(c.overflowX) && e.scrollWidth > e.clientWidth + 1; if (v || h) return { e, v, h }; } return null; };
  const by = (dx, dy) => { const z = App.z; if (g.h) g.e.scrollLeft -= dx * z; if (g.v) g.e.scrollTop -= dy * z; };
  addEventListener('touchstart', e => { cancelAnimationFrame(raf); g = App.rot && e.touches.length === 1 && e.target.tagName !== 'INPUT' ? box(e.target) : null; if (!g) return; [x, y] = App.pt(e.touches[0]); vx = vy = 0; on = false; t = performance.now(); }, { passive: true });
  addEventListener('touchmove', e => {
    if (!g || e.touches.length !== 1) return; if (e.cancelable) e.preventDefault(); const [a, b] = App.pt(e.touches[0]), n = performance.now(), dx = a - x, dy = b - y; if (!on) { if (Math.hypot(dx, dy) < 12) return; on = true; } else { by(dx, dy); const k = Math.max(4, n - t), w = Math.min(1, k / 60); vx += (dx / k - vx) * w; vy += (dy / k - vy) * w; } x = a; y = b; t = n;
  }, { passive: false });
  addEventListener('touchend', () => {
    if (!g || !on || performance.now() - t > 90) return; let l = performance.now(); const go = n => { const d = Math.min(40, n - l); l = n; by(vx * d, vy * d); const k = Math.pow(.9965, d); vx *= k; vy *= k; if (Math.hypot(vx, vy) > .03) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go);
  });
})();
