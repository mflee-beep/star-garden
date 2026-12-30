/* 新声效（真实录音，用户 2026-12-30 逐个听过选定的第一批）。声音在 pack/sfx2.js，由 tools/sfxpack.py 从 W/音效 打包。
   别的文件照旧写 Snd.play('hit')，这里接过去换成新声音；没换的名字、素材包没载好时，照旧放老声音。
   加新声音：mp3 放进 W/音效/第几批/，重新打包，在 SFX 里加一行；要接管老名字就在 MAP 里加一行。
   大招蓄力（ult_charge）、护盾破碎（shield_break）用户选了用回旧的，不要换 */
const Sfx = (() => {
  // n 几个版本轮流放，g 音量，gap 几秒内只响一次，small 小声音：大招时让路、太挤时不响，ref 老代码写的常用音量（写得更大更小就跟着变一点），at 从第几秒放起
  const SFX = {
    tap: { n: 4, g: .24 }, confirm: { n: 3, g: .44 }, back: { n: 3, g: .25 }, tab: { n: 4, g: .2 }, deny: { n: 3, g: .34, gap: .15 },
    swing: { n: 4, g: .38, gap: .14, small: 1, ref: .55 }, hit: { n: 4, g: .85, gap: .13, small: 1, ref: .65 }, crit: { n: 3, g: 1.1, gap: .28, ref: .65 }, hurt: { n: 3, g: .9, gap: .3, ref: .75 },
    heal: { n: 3, g: .36, gap: .45, small: 1, ref: .55 }, ready: { n: 1, g: .3, gap: .6 }, go: { n: 1, g: .85, gap: .6, ref: .7 }, boom: { n: 1, g: 1, gap: .9, ref: .85, at: .16 }, fall: { n: 3, g: 1.05, gap: .17 }, roar: { n: 1, g: 1.05, gap: 1 },
  };
  // 老名字换成哪个新声音。同一刻一起来的命中、暴击、挨打、爆炸只留最重的一个（见 LV）
  const MAP = { deny: 'deny', swing: 'swing', hit: 'hit', hit_big: 'crit', hit_me: 'hurt', heal: 'heal', ult_go: 'go', hit_ult: 'boom', fall: 'fall', dragon: 'roar' }, OLD = { fall: 'hit_big', dragon: 'roar' }, LV = { hit: 1, crit: 2, hurt: 3, boom: 4 }, UI = ['tap', 'confirm', 'back', 'tab', 'deny'], TOP = 6;
  const play0 = Snd.play, vol0 = Snd.vol, load0 = Pack.load, turn = {}, last = {}; let live = [], wait = null, ult = -9;
  const now = () => Snd.ctx.currentTime, has = k => !!Pack.get('s2_' + k + '1');
  function sound(k, o = {}) {
    const S = SFX[k], t = now(); if (t - (last[k] ?? -9) < (S.gap || .03)) return false; live = live.filter(e => e > t); if (S.small && live.length >= TOP) return true; last[k] = t; const i = turn[k] = ((turn[k] ?? -1) + 1) % S.n;
    const v = S.ref && o.vol != null ? Math.max(.6, Math.min(1.15, o.vol / S.ref)) : 1, dim = S.small && t - ult < 3 ? .55 : 1;
    Snd.dec('s2_' + k + (i + 1)).then(b => { if (!b || !Snd.ctx) return; const c = Snd.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = (o.rate || 1) ** .35 * (.98 + Math.random() * .04); g.gain.value = S.g * v * dim; s.connect(g); g.connect(Snd.gs); s.start(0, S.at || 0); live.push(c.currentTime + Math.min(.6, b.duration)); }); return true;
  }
  // 命中这几种先等 12 毫秒，看看同一刻还有没有更重的
  function heavy(k, o) { if (!wait) { wait = []; setTimeout(() => { const L = wait; wait = null; if (!Snd.ctx) return; const top = L.reduce((a, b) => LV[b[0]] > LV[a[0]] ? b : a); if (!sound(...top) && top[0] === 'boom') sound('crit', { vol: .6 }); }, 12); } wait.push([k, o]); }
  Snd.play = function (n, o) {
    if (!this.ctx || Save.d.sfx <= 0) return; if (n === 'click' && !o && has('tap')) return click();
    let k = MAP[n]; if (n === 'energy' && o && o.vol === .7 && !o.rate) k = 'ready';   // 能量攒满那一下；别处的聚能还是老声音
    if (n === 'ult_go' && App.cur === 'tour') k = null; if (n === 'ult_charge') ult = this.ctx.currentTime; if (!k || !has(k)) return play0.call(this, OLD[n] || n, o); if (LV[k]) heavy(k, o); else sound(k, o);
  };
  // 有人说话时，音效再让一点，话听得更清楚
  Snd.vol = function () { vol0.call(this); if (this.ctx && this.dk) this.gs.gain.setTargetAtTime(Save.d.sfx ** 2 * .42, this.ctx.currentTime, .06); };
  // 老声效包载好以后接着拿新的；声音开着时先把按钮声解开，第一下就不会慢
  const warm = () => { if (Snd.ctx && has('tap')) for (const k of UI) for (let i = 1; i <= SFX[k].n; i++) Snd.dec('s2_' + k + i); };
  Pack.load = function (n) { const p = load0.call(this, n); if (n === 'sfx') p.then(() => load0.call(this, 'sfx2')).then(warm).catch(() => { }); return p; }; const boot0 = Snd.boot; Snd.boot = function () { const had = this.ctx; boot0.call(this); if (!had) warm(); };
  /* ---------- 按钮：手指一按下去就响 ----------
     原来松手才响，慢约 0.09 秒。按下时先放，等按钮自己的代码再叫 Snd.play('click') 时就不重复。
     能滑动的列表里、能拖的地图上，按下可能是要滑，所以还是松手确定点到了才响 */
  let press = null, said = -9; const HIT = 'button,[role=button],[data-go],.veil', TAB = '.tabs button,.seg button,.tiers button,.cx-tb button,.sh-tb button,.gr-tb button,.xt-tabs button', word = e => (e.getAttribute('aria-label') || e.textContent || '').trim();
  const kind = e => e.matches(TAB) ? 'tab' : e.matches('.back,.veil') || /^(返回|关闭|取消|再想想|放弃)/.test(word(e)) ? 'back' : e.matches('.m1,.m2,.btn.go,[data-y],.xt-start,.xt-main,.sq-go') || /^(出战|出发|确认|确定|开始|下一关|收下|领取|全部领取)/.test(word(e)) ? 'confirm' : 'tap';
  // 按下时不该先响：点不动的、锁着的、战斗里点人、在能滑能拖的地方
  const slide = e => { for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (/auto|scroll/.test(c.overflowY) && x.scrollHeight > x.clientHeight + 2 || /auto|scroll/.test(c.overflowX) && x.scrollWidth > x.clientWidth + 2) return true; if (c.touchAction === 'none' || x.draggable && x.tagName !== 'IMG' && x.tagName !== 'A') return true; } return false; };
  const mute = e => e.disabled || e.matches('.hb,.lock,.no,[aria-disabled=true]') || e.matches('.veil') && e.closest('.modal') && e.closest('.modal').lock;
  function click() { const t = performance.now(); if (press && press.on) { press.on = 0; said = t; return; } if (t - said < 250) return; said = t; sound(press ? press.k : 'tap'); }
  addEventListener('pointerdown', e => {
    press = null; if (e.button) return; const b = e.target.closest && e.target.closest(HIT); if (!b) return; press = { e: b, k: kind(b), t: performance.now(), on: 0 }; if (!Snd.ctx || Snd.ctx.state !== 'running' || Save.d.sfx <= 0 || !has('tap') || mute(b) || slide(b)) return; press.on = 1; sound(press.k);
  }, true);
  // 点完就作废：以后代码自己叫的点按声不能被当成这一下
  addEventListener('click', () => { const p = press; setTimeout(() => { if (press === p) press = null; }, 0); }, true); addEventListener('pointercancel', () => { press = null; }, true);
  return { SFX, MAP, sound, kind, get live() { return live.length; } };
})();
window.Sfx = Sfx;
