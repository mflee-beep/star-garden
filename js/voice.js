/* 角色配音。字幕出现时同时出声，同一时间只有一个人说话。
   谁有配音写在 HAS，声音在 pack/vo_编号.js（tools/voicepack.py 做）。以后加人：做好素材包，在 HAS 里加一个编号就行。
   首页的瑾虹另外用编号 home：最不要紧，有人说话、开着弹窗时她不出声。
   几个人接着说（合击、三誓）用 next：排在后面，前一个说完才轮到。
   没载好、被关掉、还没碰过屏幕时一律不出声，字幕照旧，不影响别的 */
const Voice = {
  HAS: { knight: 1, longyou: 1, lingyu: 1 },
  AT: ['hi', 'go', 'ult1', 'ult2', 'hurt', 'fall', 'max', 'day'],   // 和 G.SAY 里八句的顺序一样
  cur: null, q: [],
  // 谁更要紧：正在说要紧的话时，受伤、出战不插嘴；一样要紧或更要紧的会接过去
  rank: k => /^(hi|few|idle)\d/.test(k) ? 0 : k === 'go' || k === 'hurt' ? 1 : /^(ult|c_)/.test(k) ? 3 : 2,
  has(id) { return id === 'home' || !!this.HAS[id]; },
  load(id) { return this.has(id) ? Pack.load('vo_' + id).catch(() => { }) : Promise.resolve(); },
  ready(L) { for (const id of L || []) this.load(id); },
  can(id) { return !!(this.has(id) && Snd.ctx && Snd.ctx.state === 'running' && Save.d.vo > 0 && !document.hidden); },
  // 说一句，返回这句几秒；不出声时返回 0。part：只说第一小句
  say(id, k, part) {
    if (!this.can(id)) return 0; const n = `vo_${id}_${k}`, r = this.rank(k), t0 = performance.now(); if (this.cur && this.cur.r > r) return 0;
    this.stop(); return this.go(id, k, part, n, r, t0);
  },
  // 接在前一个人后面说
  next(id, k, part) { if (this.cur && this.cur.r === this.rank(k)) { if (this.can(id)) this.q.push([id, k, part]); return 0; } return this.say(id, k, part); },
  // 这句完了：有人排队就轮到他，没有就把音乐放回来
  done(me) { if (this.cur !== me) return; this.cur = null; const x = this.q.shift(); if (x && this.can(x[0])) this.go(x[0], x[1], x[2], `vo_${x[0]}_${x[1]}`, this.rank(x[1]), performance.now()); else { this.q = []; Snd.duck(0); } },
  go(id, k, part, n, r, t0) {
    const me = this.cur = { r, id, k };
    this.load(id).then(() => Snd.dec(n)).then(b => {
      delete Snd.buf[n];   // 解开的声音很占内存，用完就丢
      if (this.cur !== me) return; if (!b || performance.now() - t0 > 1200) { this.done(me); return; }   // 载得太慢，字幕都快没了，就不说了
      const c = Snd.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.connect(g); g.connect(Snd.gv); me.s = s; me.g = g; s.onended = () => this.done(me); Snd.duck(1); const e = part && (Pack.get('vl_' + id) || {})[k + '_1']; if (e) { const t = c.currentTime; g.gain.setValueAtTime(1, t + e - .05); g.gain.linearRampToValueAtTime(0, t + e); s.start(t, 0, e); } else s.start();
    }).catch(() => this.done(me));
    const L = Pack.get('vl_' + id); return L && (part && L[k + '_1'] || L[k]) || 0;
  },
  // 停下。换人说话、离开页面、关掉弹窗时用；轻轻收掉，不会咔一声
  stop() { const m = this.cur; this.cur = null; this.q = []; if (!m || !m.s) return; Snd.duck(0); try { m.s.onended = null; m.g.gain.setTargetAtTime(0, Snd.ctx.currentTime, .03); m.s.stop(Snd.ctx.currentTime + .2); } catch (e) { } },
};
