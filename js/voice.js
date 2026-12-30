/* 角色配音。字幕出现时同时出声，同一时间只有一个人说话。
   谁有配音写在 HAS，声音在 pack/vo_编号.js（tools/voicepack.py 做）。以后加人：做好素材包，在 HAS 里加一个编号就行。
   没载好、被关掉、还没碰过屏幕时一律不出声，字幕照旧，不影响别的 */
const Voice = {
  HAS: { longyou: 1 },
  AT: ['hi', 'go', 'ult1', 'ult2', 'hurt', 'fall', 'max', 'day'],   // 和 G.SAY 里八句的顺序一样
  cur: null,
  // 谁更要紧：正在说要紧的话时，受伤、出战不插嘴；一样要紧或更要紧的会接过去
  rank: k => k === 'go' || k === 'hurt' ? 1 : /^(ult|c_)/.test(k) ? 3 : 2,
  load(id) { return this.HAS[id] ? Pack.load('vo_' + id).catch(() => { }) : Promise.resolve(); },
  ready(L) { for (const id of L || []) this.load(id); },
  can(id) { return !!(this.HAS[id] && Snd.ctx && Save.d.vo > 0 && !document.hidden); },
  // 说一句，返回这句几秒；不出声时返回 0
  say(id, k) {
    if (!this.can(id)) return 0; const n = `vo_${id}_${k}`, r = this.rank(k), t0 = performance.now(); if (this.cur && this.cur.r > r) return 0;
    this.stop(); const me = this.cur = { r, id, k };
    this.load(id).then(() => Snd.dec(n)).then(b => {
      delete Snd.buf[n];   // 解开的声音很占内存，用完就丢
      if (this.cur !== me) return; if (!b || performance.now() - t0 > 1200) { this.cur = null; return; }   // 载得太慢，字幕都快没了，就不说了
      const c = Snd.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.connect(g); g.connect(Snd.gv); me.s = s; me.g = g; s.onended = () => { if (this.cur === me) { this.cur = null; Snd.duck(0); } }; Snd.duck(1); s.start();
    }).catch(() => { if (this.cur === me) this.cur = null; });
    const L = Pack.get('vl_' + id); return L && L[k] || 0;
  },
  // 停下。换人说话、离开页面、关掉弹窗时用；轻轻收掉，不会咔一声
  stop() { const m = this.cur; this.cur = null; if (!m || !m.s) return; Snd.duck(0); try { m.s.onended = null; m.g.gain.setTargetAtTime(0, Snd.ctx.currentTime, .03); m.s.stop(Snd.ctx.currentTime + .2); } catch (e) { } },
};
