/* 应用骨架：屏幕适配、素材包、声音、存档、界面切换 */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const sleep = s => new Promise(r => setTimeout(r, s * 1000));
/* ---------- 素材包：每个包是一个 js 文件，双击打开和网页托管都能用 ---------- */
const Pack = {
  q: {}, u: {},
  load(n) { return this.q[n] || (this.q[n] = (App.real ? this.grab(n).catch(() => this.tag(n)) : this.tag(n)).catch(e => { delete this.q[n]; throw e; })); },
  src: n => `pack/${n}.js` + (window.PV && PV[n] ? '?v=' + PV[n] : ''),   // PV 是网页版的素材版本号，由 web/build.py 写进 index.html
  tag(n) { return new Promise((ok, no) => { const s = document.createElement('script'); s.src = this.src(n); s.onload = () => { if (App.real) s.remove(); ok(); }; s.onerror = () => no(new Error('素材包加载失败：' + n)); document.head.appendChild(s); }); },
  // 手机上当文字读进来再拆开。用 script 标签载入的话，浏览器会一直留着整份原文，玩久了多占几十兆内存。读不了就退回 script 标签
  async grab(n) { const r = await fetch(this.src(n)); if (!r.ok) throw new Error(n); const t = await r.text(), P = window.PACK = window.PACK || {}, k = 'window.PACK,{', L = []; for (let i = t.indexOf(k); i >= 0;) { const j = t.indexOf(k, i + k.length), e = t.lastIndexOf('}', j < 0 ? t.length : j); L.push(JSON.parse(t.slice(i + k.length - 1, e + 1))); i = j; } if (!L.length) throw new Error(n); for (const o of L) Object.assign(P, o); if (n === 'frames') CardArt.put(); },   // 只取了数据，包末尾那句“装上卡框”要自己补
  get(n) { return (window.PACK || {})[n]; },
  // 图片转成 blob 地址，同一张图多处使用时只解码一次
  url(n) { if (this.u[n]) return this.u[n]; const d = this.get(n); if (!d) return ''; const i = d.indexOf(','), b = atob(d.slice(i + 1)), a = new Uint8Array(b.length); for (let j = 0; j < b.length; j++) a[j] = b.charCodeAt(j); const v = this.u[n] = URL.createObjectURL(new Blob([a], { type: d.slice(5, d.indexOf(';')) })); if (App.real) window.PACK[n] = 1; return v; },
  img(n) { return new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => no(new Error('图片损坏：' + n)); m.src = App.real ? this.url(n) : this.get(n); }); },
  async tex(n) { if (Stage.tex[n]) return; const m = await this.img(n); Stage.upload(n, m); },
};
/* ---------- 声音 ---------- */
const Snd = {
  ctx: null, buf: {}, cur: null, want: null, last: {},
  boot() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } const X = window.AudioContext || window.webkitAudioContext; if (!X) return; try { const c = this.ctx = new X(); this.out = c.createDynamicsCompressor(); this.out.threshold.value = -12; this.out.ratio.value = 4; this.lim = c.createGain(); this.lim.gain.value = .72; this.out.connect(this.lim); this.lim.connect(c.destination); this.gm = c.createGain(); this.gs = c.createGain(); this.gv = c.createGain(); this.gm.connect(this.out); this.gs.connect(this.out); this.gv.connect(this.out); this.vol(); if (this.want) this.music(this.want); } catch (e) { this.ctx = null; } },
  vol() { if (!this.ctx) return; const t = this.ctx.currentTime, m = Save.d.mus, s = Save.d.sfx, v = Save.d.vo, d = this.dk; this.gm.gain.setTargetAtTime(this.hush ? 0 : m * m * (d ? .34 : .8), t, d || this.hush ? .06 : .16); this.gs.gain.setTargetAtTime(s * s * (d ? .72 : 1.1), t, d ? .06 : .16); this.gv.gain.setTargetAtTime(v * v * 1.35, t, .05); },
  duck(on) { this.dk = on; this.vol(); },   // 有人说话时，音乐和音效让一让。hush：合击演出时音乐先收到没声
  dec(n) { if (this.buf[n]) return this.buf[n]; const d = Pack.get(n); if (!d || !this.ctx) return Promise.resolve(null); const b = atob(d), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return this.buf[n] = new Promise(r => { try { const p = this.ctx.decodeAudioData(u.buffer, r, () => r(null)); if (p && p.catch) p.catch(() => r(null)); } catch (e) { r(null); } }); },
  play(n, o = {}) { if (!this.ctx || Save.d.sfx <= 0) return; if (!Pack.get('s_' + n)) { if (Pack.get('s_' + n + '1')) n += 1 + Math.floor(Math.random() * 2); else return; } const t = this.ctx.currentTime; if (t - (this.last[n] || -1) < .04) return; this.last[n] = t; this.dec('s_' + n).then(b => { if (!b) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (.97 + Math.random() * .06); g.gain.value = o.vol == null ? 1 : o.vol; s.connect(g); g.connect(this.gs); s.start(); }); },
  // 战斗曲和首领曲都是每分钟 150 拍：[第一个重拍在第几秒, 一小节几秒]。换曲子时要一起改，循环长度必须是整小节
  BEAT: { battle: [0.021, 1.6], boss: [0, 1.6] },
  fade(o, t, q) { const c = this.ctx, n = c.currentTime; o.g.gain.cancelScheduledValues(n); o.g.gain.setTargetAtTime(0, t || n, q || .35); setTimeout(() => { try { o.s.stop(); } catch (e) { } if (App.real && (!this.cur || this.cur.n !== o.n)) delete this.buf['bgm_' + o.n]; }, (t ? t - n : 0) * 1000 + 1800); },
  // 两首都有拍子时，旧的先继续放，等新的准备好，在下一个重拍换过去；其他照旧淡出再淡入
  music(n) {
    this.want = n; if (!this.ctx) return; const c = this.ctx, old = this.cur; if (old && old.n === n) return;
    const A = old && old.t0 != null && this.BEAT[old.n], B = this.BEAT[n], join = !!(A && B); if (old) { if (old.prev) this.fade(old.prev); if (!join) this.fade(old); } this.cur = null; if (!n) return;
    const g = c.createGain(); g.gain.value = 0; g.connect(this.gm); const me = this.cur = { n, g, s: { stop() { } }, prev: join ? old : null }, fail = () => { if (this.cur === me) this.cur = me.prev; };
    Pack.load('bgm_' + n).then(() => this.dec('bgm_' + n)).then(b => {
      if (!b || this.cur !== me) return fail(); const s = c.createBufferSource(), L = Pack.get('loop_' + n), now = c.currentTime; s.buffer = b; s.loop = true; s.loopStart = 0.05; s.loopEnd = Math.min(b.duration, 0.05 + L); s.connect(g); me.s = s;
      if (!join) { s.start(0, .05); me.t0 = now; g.gain.setTargetAtTime(1, now, .5); return; }
      const w = (A[0] - (now + .08 - old.t0)) % A[1], t = now + .08 + (w + A[1]) % A[1]; s.start(t, .05 + B[0]); me.t0 = t - B[0]; g.gain.setValueAtTime(1, t); this.fade(old, t, .07); setTimeout(() => { me.prev = null; }, (t - now) * 1000 + 400);
    }).catch(fail);
  },
};
/* ---------- 存档：本机保存；在 claude.ai 上打开时再同步到自己的账号，电脑和手机共用 ---------- */
const Save = {
  // 两个存档位，互不相干：1 是原来的，2 是后来加的。这台设备现在用哪个记在 star-garden-slot
  slot: (() => { try { return +localStorage.getItem('star-garden-slot') === 2 ? 2 : 1; } catch (e) { return 1; } })(), get key() { return 'star-garden-' + this.slot; }, cloud: null, d: null,
  // 2026-12-27 全员重新开始：重置时间早于 EPOCH 的存档一律当作新玩家。声音设置留着，旧存档在本机另存一份 star-garden-old，以备恢复
  EPOCH: 1798386900000,
  // 新玩法各管各的存档段：Save.mod(名字, { fresh() 新存档里是什么, fix(d) 补齐和检查, join(r, a, b) 两份合并, pack(d)、unpack(d, v) 进出存档码 })。数据放在 Save.d[名字]
  mods: {}, mod(k, o) { this.mods[k] = o; }, each(f) { for (const k in this.mods) try { f(this.mods[k], k); } catch (e) { console.warn('存档段 ' + k + '：', e); } },
  fresh() { const own = {}, md = {}; for (const k of G.STARTER) own[k] = 1; this.each((m, k) => { md[k] = m.fresh(); }); return { ...md, coin: 0, cc: 1, v: 1, t: 0, rz: this.EPOCH, own, lv: {}, pool: 0, tier: 0, team: G.STARTER.slice(), pulls: 0, pg: 0, pr: 0, pp: 0, cnt: { blue: 0, purple: 0, gold: 0, red: 0, prism: 0 }, best: {}, endless: 0, hist: [], gem: 0, sc: 0, st: 0, dust: 0, bag: {}, bn: 0, eq: {}, brk: {}, day: null, sr: {}, dry: 0, fp: 0, gift: 0, ec: 1, gn: 1, mus: .7, sfx: .8, vo: .9, spd: 1, auto: 1, seen: {} }; },
  fix(d) { const f = this.fresh(); if ((d.rz || 0) < this.EPOCH) d = { ...f, mus: d.mus ?? f.mus, sfx: d.sfx ?? f.sfx, vo: d.vo ?? f.vo }; const old = !d.ec, nc = !d.cc; if (old) d.gn = 0; for (const k in f) if (d[k] === undefined || d[k] === null) d[k] = f[k]; for (const k in f.cnt) if (!d.cnt[k]) d.cnt[k] = 0; d.hist = d.hist.filter(q => G.HERO[q[0]]); for (const k of ['gem', 'sc', 'st', 'dust', 'pool']) if (!(d[k] >= 0)) d[k] = 0; for (const i in d.bag) { const x = d.bag[i]; if (!x || !G.SET[x.s] || !(x.p >= 0 && x.p < 3) || !(x.q >= 0 && x.q < 5) || !(x.l >= 1 && x.l <= Gear.TOP)) delete d.bag[i]; } this.quit(d); d.team = d.team.filter(k => d.own[k]); for (const k in d.own) { const q = d.lv[k]; if (!Array.isArray(q) || !(q[0] >= 1)) d.lv[k] = [1, 0]; while (d.lv[k][0] > Grow.cap(d, k)) d.brk[k] = (d.brk[k] || 0) + 1; }
    { const on = new Set(); for (const h in d.eq) { if (!d.own[h] || !Array.isArray(d.eq[h])) { delete d.eq[h]; continue; } d.eq[h] = [0, 1, 2].map(p => { const i = d.eq[h][p], x = d.bag[i]; if (!x || x.p !== p || on.has(i)) return 0; on.add(i); return i; }); if (!d.eq[h].some(Boolean)) delete d.eq[h]; } }
    if (old) { const b = Loot.back(d, Object.keys(d.best)); if (b[0] || b[1]) d.bp = b; }   // 取消无限抽之前打过的关，补发首通的钻石和卷轴
    this.each(m => m.fix(d)); if (nc) { const c = Purse.back(d, Object.keys(d.best)); d.cc = 1; if (c) d.bc = c; }   // 加金币之前打过的关，补发首通的金币
    if (!d.team.length) d.team = Core.best(d); return d; },
  // 已经下架的角色：从存档里去掉，花在他们身上的经验退回备用经验；正在队里的，换上最强的人补位
  quit(d) {
    let n = 0, back = 0; for (const k in d.own) if (!G.HERO[k]) { const q = d.lv[k]; if (Array.isArray(q)) { back += q[1] || 0; for (let l = 1; l < q[0]; l++) back += G.LV.need(l); } delete d.own[k]; delete d.lv[k]; n++; } if (!n) return;
    d.pool += back; const had = d.team.length, T = d.team.filter(k => d.own[k]); for (const k of [...Core.best(d), ...Object.keys(d.own).sort((a, b) => Core.mine(d, b) - Core.mine(d, a))]) if (T.length < had && !T.includes(k)) T.push(k); d.team = T; this.gone = { n, back };
  },
  // 每次存都另存一份副本（键后面加 b）；主存档万一不见了或坏了，就用副本
  local(k) { for (const q of [k, k + 'b']) try { const d = JSON.parse(localStorage.getItem(q)); if (d && d.own) return d; } catch (e) { } return null; },
  write() { const s = JSON.stringify(this.d); for (const q of [this.key, this.key + 'b']) try { localStorage.setItem(q, s); } catch (e) { } },
  // 嵌在别的网站里（claude.ai 的链接就是），又是苹果的浏览器：它只把存档放在内存里，浏览器一关就没了
  get lost() { return !this.cloud && window.top !== window.self && (App.ios || /^((?!chrome|android|edg).)*safari/i.test(navigator.userAgent)); },
  // 手动保存：存完再读一遍，真的写进去了才返回 true
  keep() { this.put(); const d = this.local(this.key); return !!d && d.t === this.d.t; },
  load() { let d = this.local(this.key); if (d && (d.rz || 0) < this.EPOCH) { this.anew = 1; try { localStorage.setItem('star-garden-old', JSON.stringify(d)); } catch (e) { } } this.d = this.fix(d || this.fresh()); if (this.anew) this.put(); },
  put() { this.d.t = Date.now(); this.write(); if (this.cloud) { clearTimeout(this.tm); this.tm = setTimeout(() => this.push(), 1500); } },
  // 两边都玩过时取各自更好的那份，不会互相覆盖
  // rz：存档重置的时间。两份不一样时，重置得晚的那份整个说了算，别的设备上的旧进度和旧角色不会再合并回来
  merge(a, b) { if ((a.rz || 0) !== (b.rz || 0)) return { ...JSON.parse(JSON.stringify((a.rz || 0) > (b.rz || 0) ? a : b)), mus: a.mus, sfx: a.sfx, vo: a.vo }; const [n, o] = this.pick(a, b), r = JSON.parse(JSON.stringify(n)); for (const k in o.own) r.own[k] = Math.max(r.own[k] || 0, o.own[k]); const more = Object.keys(o.best).filter(k => !r.best[k]); for (const k in o.best) r.best[k] = Math.max(r.best[k] || 0, o.best[k]); if (more.length) { Loot.back(r, more); Purse.back(r, more); } for (const k in o.brk || {}) r.brk[k] = Math.max(r.brk[k] || 0, o.brk[k]); if (o.fp) r.fp = 1; if (o.gift) r.gift = 1; r.sr = { ...o.sr, ...r.sr }; for (const k in o.lv || {}) { const p = r.lv[k], q = o.lv[k]; if (!p || q[0] > p[0] || q[0] === p[0] && q[1] > p[1]) r.lv[k] = q; } r.endless = Math.max(a.endless || 0, b.endless || 0); if ((o.pulls || 0) > (r.pulls || 0)) for (const k of ['pulls', 'pg', 'pr', 'pp', 'cnt', 'hist']) r[k] = o[k]; r.mus = a.mus; r.sfx = a.sfx; r.vo = a.vo; r.seen = { ...(o.seen || {}), ...(r.seen || {}) }; const bx = { ...((a.seen || {}).box), ...((b.seen || {}).box) }; if (Object.keys(bx).length) r.seen.box = bx; this.each(m => m.join(r, n, o)); return r; },
  // 以谁为主（钻石、装备、队伍跟它）：平常是新的那份。可新的那份进度连一半都不到，说明它是另起炉灶的（刚装的设备、断网时玩的），就以走得更远的为主
  pick(a, b) { const N = d => Object.keys(d.best || {}).length, [n, o] = a.t >= b.t ? [a, b] : [b, a], far = d => N(d) * 20 + (d.pulls || 0); return far(n) * 2 < far(o) ? [o, n] : [n, o]; },
  // 读云端的存档并合并进来；读到的只是本机缓存时返回 false，等真正读到再同步，免得盖掉另一台设备的进度
  async pull(ref) { const s = await ref.get(); if (!s || s.metadata && s.metadata.fromCache) return false; if (s.exists) { const c = s.data(); if (c && c.json && c.t !== this.seen) { this.seen = c.t; Object.assign(this.d, this.fix(this.merge(this.d, this.fix(JSON.parse(c.json))))); this.write(); } } return true; },
  async sync() {
    try {
      if (!window.claude || !window.claude.use) return; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return; const ref = db.doc('data/users/' + id + '/save' + (this.slot > 1 ? this.slot : ''));
      for (let i = 0; i < 4; i++) { if (await this.pull(ref)) { this.cloud = ref; if (await this.push()) App.toast('进度已和你的账号同步'); if (App.cur === 'home' && !$('.modal')) await App.go('home', { quiet: 1 }); App.hello(); return; } await sleep(4); }
    } catch (e) { this.cloud = null; }
  },
  // 换到另一个存档位：先把现在这份存好，再重新打开页面，两份进度不会混在一起
  async swap(n) { if (n === this.slot) return; Back.on = 0; this.put(); clearTimeout(this.tm); await Promise.race([this.push(), sleep(3)]); try { localStorage.setItem('star-garden-slot', n); } catch (e) { Back.on = 1; Back.sync(); return App.toast('这个浏览器不能保存，换不了存档'); } Back.reload(); },
  // 存档 2 重新开始。云端那份也要盖掉，盖好了再重新打开页面
  async wipe() { if (this.slot !== 2) return; Back.on = 0; const d = this.fresh(); d.rz = Date.now(); d.mus = this.d.mus; d.sfx = this.d.sfx; d.vo = this.d.vo; this.d = this.fix(d); this.put(); clearTimeout(this.tm); await Promise.race([this.push(), sleep(4)]); Back.reload(); },
  // 存到账号。存成了返回 true。拿到分享链接的外人没有写入权限，连着三次存不进去就不再试，进度照样留在他自己的浏览器里
  async push() { if (!this.cloud) return false; if (this.busy) { this.more = 1; return true; } this.busy = 1; let ok = false; try { if (await this.pull(this.cloud)) { const t = this.d.t || Date.now(); await this.cloud.set({ json: JSON.stringify(this.d), t }); this.seen = t; ok = true; } } catch (e) { } this.busy = 0; this.miss = ok ? 0 : (this.miss || 0) + 1; if (this.miss >= 3) this.cloud = null; if (this.more) { this.more = 0; this.push(); } return ok; },
};
/* ---------- 应用 ---------- */
const App = {
  ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1,
  W: 1920, cur: null, scr: {}, S: 1, K: 1, z: 1, real: 0,   // z：一个设计尺寸等于多少网页像素。电脑上画面整体缩放，恒为 1；手机上按实际大小排版，等于缩放比例
  /* 手机上不整体缩放画面，改成按实际大小排版：把样式里的每个 px 换成 calc(数字*var(--u))。
     苹果浏览器给每个动画图层留内存时，只看缩放之前的大小：画面缩到三成，就多占十倍内存，招募特写、角色详情会因此闪退。
     脚本里给网页元素写位置和大小，用 calc(数字*var(--u)) 或者数字乘 App.z，不要直接写 px；从网页元素读到的大小要除以 App.z。
     换算失败就退回整体缩放，照样能玩。地址后面加 ?u=1、?u=0 可以强制开、关，测试用 */
  async unit() {
    const q = /[?&]u=([01])/.exec(location.search); if (q ? q[1] === '0' : !matchMedia('(pointer:coarse)').matches) return;
    try { const L = $$('link[rel=stylesheet]'), T = await Promise.all(L.map(l => fetch(l.href).then(r => { if (!r.ok) throw new Error(l.href); return r.text(); }))), s = document.createElement('style'); d = el('<div style="position:absolute;visibility:hidden;font-size:100px;line-height:normal">国Ag</div>'); document.body.appendChild(d); const lh = d.offsetHeight / 100; d.remove();   // 字变小后，浏览器会把默认行高凑成整数，每行差一点点；这里按字体本来的比例写明
      s.textContent = T.map(this.toU).join('\n') + `\n#stage{line-height:${lh > 1 && lh < 2 ? lh : 1.4}}`; L[0].before(s); L.forEach(l => l.remove()); this.real = 1; } catch (e) { console.warn('没有换成按实际大小排版：', e); }
  },
  /* 手机上的保险：玩的时候每两秒记一次时间，正常离开就清掉。打开时发现十五秒内还有记号，说明刚才是被系统强行关掉的（多半是内存不够），
     就换成省内存模式：招募不弹全屏特写，收起只为好看的光效，画布清晰度降一档。一天内没再出事就恢复 */
  guard() {
    if (!this.real) return; let n = 0; const L = localStorage, now = Date.now();
    try { const t = +L.getItem('sg-alive') || 0, [c, d] = JSON.parse(L.getItem('sg-kill') || '[0,0]'); n = now - d < 864e5 ? c : 0; if (t && now - t < 15e3) L.setItem('sg-kill', JSON.stringify([++n, now])); const on = () => { if (!document.hidden) L.setItem('sg-alive', Date.now()); }, off = () => L.removeItem('sg-alive'); on(); setInterval(on, 2000); addEventListener('pagehide', off); document.addEventListener('visibilitychange', () => document.hidden ? off() : on()); } catch (e) { }
    if (n) { this.lite = 1; $('#stage').classList.add('u-lite'); Stage.q = .75; }
  },
  toU: t => t.split(/(\/\*[\s\S]*?\*\/|url\((?:"[^"]*"|'[^']*'|[^)]*)\))/).map((x, i) => i % 2 ? x : x.replace(/(^|[^\w#.-])(-?(?:\d+\.?\d*|\.\d+))px\b/g, (m, a, n) => a + (+n ? `calc(${n}*var(--u))` : '0px'))).join(''),
  // 画面固定高 1080，宽度随屏幕变；手机竖着拿时整个画面转 90 度
  fit() {
    const vw = window.innerWidth, vh = window.innerHeight, touch = matchMedia('(pointer:coarse)').matches, rot = vh > vw * 1.02 && touch, W = rot ? vh : vw, H = rot ? vw : vh; if (!W || !H) return;
    const cs = getComputedStyle($('#safe')), p = ['Top', 'Right', 'Bottom', 'Left'].map(k => parseFloat(cs['padding' + k]) || 0), [t, r, b, l] = rot ? [p[1], p[2], p[3], p[0]] : p;
    const SW = Math.max(1440, Math.min(2560, 1080 * W / H)), s = Math.min(W / SW, H / 1080), root = $('#root'), st = $('#stage'); this.W = SW; this.S = s; this.rot = rot; this.K = Math.max(1, Math.min(1.5, .58 / s));
    const real = this.real, z = this.z = real ? s : 1, px = v => (real ? (v * z).toFixed(3) : v) + 'px';
    root.style.cssText = `width:${W}px;height:${H}px;` + (rot ? `transform:translate(${vw}px,0) rotate(90deg);transform-origin:0 0` : ''); st.style.cssText = `width:${px(SW)};height:${px(1080)};transform:translate(${(W - SW * s) / 2}px,${(H - 1080 * s) / 2}px)${real ? '' : ` scale(${s})`};${real ? `--u:${s}px;` : ''}--k:${this.K};--tap:${px(+Math.max(62, Math.min(112, 38 / s)).toFixed(1))};--sl:${px(Math.max(0, l - (W - SW * s) / 2) / s)};--sr:${px(Math.max(0, r - (W - SW * s) / 2) / s)};--st:${px(Math.max(0, t - (H - 1080 * s) / 2) / s)};--sb:${px(Math.max(0, b - (H - 1080 * s) / 2) / s)};--W:${px(+SW.toFixed(1))};--ex:${px(+(Math.max(0, W - SW * s) / 2 / s).toFixed(1))};--ey:${px(+(Math.max(0, H - 1080 * s) / 2 / s).toFixed(1))}`;
    document.body.classList.toggle('phone', this.K > 1.15); const cv = $('#gl'); cv.style.width = W + 'px'; cv.style.height = H + 'px'; Stage.full = [W / s, H / s]; Stage.size(W / s, W, H, Math.min(window.devicePixelRatio || 1, 2.5)); Stage.VH = H / s; Stage.ox = (W / s - SW) / 2; if (this.scr[this.cur] && this.scr[this.cur].fit) this.scr[this.cur].fit();
  },
  // 屏幕坐标换算到画面坐标（考虑旋转和缩放）
  pt(e) { const vw = window.innerWidth; let x = e.clientX, y = e.clientY; if (this.rot) [x, y] = [y, vw - x]; const W = this.rot ? window.innerHeight : vw, H = this.rot ? vw : window.innerHeight; return [(x - (W - this.W * this.S) / 2) / this.S, (y - (H - 1080 * this.S) / 2) / this.S]; },
  async boot() {
    Save.load(); if (/[?&]app=1/.test(location.search)) Snd.boot(); const cv = $('#gl'); if (!Stage.init(cv)) { $('#tip').textContent = '这个浏览器打不开 WebGL，换 Chrome、Edge 或 Safari 试试'; return; } await this.unit(); this.guard(); this.fit(); let tm; addEventListener('resize', () => { clearTimeout(tm); this.fit(); tm = setTimeout(() => this.fit(), 250); }); addEventListener('orientationchange', () => setTimeout(() => this.fit(), 300)); document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
    addEventListener('pointerdown', () => Snd.boot(), true); addEventListener('touchend', () => Snd.boot(), true); addEventListener('keydown', () => Snd.boot(), true); document.addEventListener('visibilitychange', () => { if (!Snd.ctx) return; document.hidden ? Snd.ctx.suspend() : Snd.ctx.resume(); });
    const L = ['home', 'homeui', 'homeart', 'frames', 'mascot'], bar = $('#bar'); let n = 0; const step = () => bar.style.width = (++n / (L.length + 2) * 100) + '%';
    try { const P = Promise.all(L.map(p => Pack.load(p).then(step))); Idle.boot(); await P; await Pack.tex('bg_home'); step(); await Mascot.init(); Idle.boot(1); step(); } catch (e) { console.error(e); $('#tip').textContent = e.message + '。请刷新重试'; return; }
    let last = performance.now(), slow = 0, cnt = 0; const loop = t => { requestAnimationFrame(loop); const dt = Math.min(.05, Math.max(0, (t - last) / 1000)); last = t; if (dt > .026) slow++; if (++cnt >= 90) { if (slow > 45 && Stage.q > .55) { Stage.q *= .84; this.fit(); } cnt = slow = 0; } Stage.frame(dt); }; requestAnimationFrame(loop); Stage.ready = true;
    Back.boot(); $('#load').classList.add('done'); setTimeout(() => $('#load').remove(), 700); this.go('home', { quiet: 1 }).then(() => this.hello()); Save.sync(); if (this.lite) setTimeout(() => this.toast('刚才被手机强行关掉了，已换成省内存模式'), 1200); if (Save.anew) setTimeout(() => this.toast('游戏已全新开始，进度从头计算', 5000), 1200); if (Save.gone && Save.gone.back) { Save.put(); setTimeout(() => this.toast(`有 ${Save.gone.n} 名角色已下架，经验 ${fmt(Save.gone.back)} 退回备用经验`), 1600); }
    // 停在首页时先把下一步用得到的下好。立绘、图鉴、每首音乐都是一份一个包，要看谁才下载谁；手机上再少下几样，省流量
    for (const p of ['cast', 'cast2', 'isles', 'foes2', 'battle', 'maps', 'trail', 'sfx', ...(Save.d.vo > 0 ? ['vo_home'] : []), ...Save.d.team.filter(k => Voice.HAS[k]).map(k => 'vo_' + k), ...(this.real ? [] : ['panels', 'names', 'bgm_battle', 'bgm_boss', ...Save.d.team.map(k => 'p_' + k)])]) { try { await Pack.load(p); } catch (e) { } if (this.cur === 'home') this.scr.home.fill(); }
  },
  async go(n, o = {}) { const old = this.scr[this.cur]; if (this.moving) return; this.moving = 1; const scr = $('#scr'); if (!o.quiet) { Snd.play('click'); scr.classList.add('out'); await sleep(.16); }
    const busy = $('#busy'), tm = setTimeout(() => busy.classList.add('on'), 220), done = () => { clearTimeout(tm); busy.classList.remove('on'); }; try { const nd = this.scr[n].need || []; await Promise.all((typeof nd === 'function' ? nd(o) : nd).map(p => Pack.load(p))); } catch (e) { done(); scr.classList.remove('out'); this.moving = 0; this.toast('素材没有加载完，检查网络后再点一次', 6000); return; } done(); Voice.stop(); if (old && old.leave) old.leave(); scr.innerHTML = ''; $('#over').innerHTML = ''; this.from = this.cur; this.cur = n; scr.classList.remove('out'); scr.className = 's-' + n; try { await this.scr[n].enter(scr, o); } finally { this.moving = 0; } Back.sync(); Guide.hook('go', n); },
  // 进首页以后：老存档说一声补发了什么；新存档开始教程
  hello() { const d = Save.d, b = d.bp; if (b && this.cur === 'home' && !$('.modal')) { delete d.bp; Save.put(); Eco.old(b); } else if (d.bc && this.cur === 'home' && !$('.modal')) { const c = d.bc; delete d.bc; Save.put(); Eco.news(c); } Guide.boot(); },
  // 停留超过默认时长的提示去重，避免连点叠出多条
  toast(s, ms = 2600) { const box = $('#toast'), t = el('<div></div>'); t.textContent = s; if (ms > 2600) $$('div', box).forEach(x => { if (x.textContent === t.textContent) x.remove(); }); if (ms !== 2600) t.style.animationDuration = ms + 'ms'; box.appendChild(t); setTimeout(() => t.remove(), ms); },
  modal(html, cls = '') { const m = el(`<div class="modal ${cls}"><div class="veil"></div><div class="box">${html}</div></div>`); m.close = () => { m.classList.add('bye'); setTimeout(() => m.remove(), 220); if (m.onclose) m.onclose(); Back.sync(); }; $('.veil', m).onclick = () => { if (!m.lock) { Snd.play('click'); m.close(); } }; $$('[data-x]', m).forEach(b => b.onclick = () => { Snd.play('click'); m.close(); }); $('#over').appendChild(m); Back.sync(); return m; },
  full() { const d = document, e = d.documentElement; if (!e.requestFullscreen && !e.webkitRequestFullscreen) { if (window.Web) Web.tip(); else this.toast(this.ios ? 'iPhone 的浏览器不允许网页全屏' : '这个浏览器不支持全屏'); return; } try { if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const p = (e.requestFullscreen || e.webkitRequestFullscreen).call(e); if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (x) { } }).catch(() => this.toast('这个浏览器不支持全屏')); } } catch (x) { this.toast('这个浏览器不支持全屏'); } },
};
/* ---------- 返回键 ----------
   手机的返回键、浏览器的后退：先关弹窗，再退回上一页，战斗里是暂停，在首页才离开游戏。
   做法：离首页每远一层，就在浏览记录里垫一格，按返回键只吃掉一格。界面自己退回来时，把多垫的收掉 */
const Back = {
  d: 0, skip: 0, on: 1,
  tops: () => $$('#over .modal:not(.bye)'),
  // 现在离首页几层
  deep() { const c = App.cur; return (!c || c === 'home' ? 0 : c === 'fight' ? 3 : c === 'map' && Trail.on ? 2 : 1) + this.tops().length + ($('#over .pull:not(.bye)') ? 1 : 0); },
  boot() { this.d = history.state && history.state.sg || 0; this.d0 = this.d; addEventListener('popstate', e => { const n = e.state && e.state.sg || 0; this.d = n; if (this.skip) { this.skip = 0; return; } if (n - this.d0 < this.deep()) this.step(); this.sync(); }); addEventListener('keydown', e => { if (e.key === 'Escape' && !e.repeat && !App.moving && !Guide.block() && this.shut()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true); },
  sync() { clearTimeout(this.tm); this.tm = setTimeout(() => { if (!this.on || App.moving) return; try { const n = this.d0 + this.deep(); if (this.d < this.d0) this.d0 = this.d; while (this.d < n) history.pushState({ sg: ++this.d }, ''); if (this.d > n) { this.skip = 1; clearTimeout(this.ts); this.ts = setTimeout(() => { this.skip = 0; }, 900); history.go(n - this.d); } } catch (e) { this.on = 0; } }, 150); },
  // 重新打开页面：先把弹窗垫的几格收掉，收好了再重新打开。直接重新打开的话，关弹窗后的那次后退会把它取消，画面停在「载入中」。等存档写好的时候 on 先设成 0，免得中途又后退
  reload() { this.on = 0; clearTimeout(this.tm); let k = 0; const go = () => { if (!k++) location.reload(); }, n = this.d - this.d0; if (n <= 0) return go(); this.skip = 1; clearTimeout(this.ts); addEventListener('popstate', () => setTimeout(go, 30), { once: true }); setTimeout(go, 800); try { history.go(-n); } catch (e) { go(); } },
  // 关掉最上面的弹窗，关了返回 true。战斗结算不能直接关，等于点「返回关卡」
  shut() { const L = this.tops(), m = L[L.length - 1]; if (!m) return false; if (m.lock) { const b = $('[data-b=map]', m); if (b) b.click(); } else { Snd.play('click'); m.close(); } return true; },
  // 退一步
  step() {
    if (App.moving || Guide.block() || this.shut()) return; const p = $('#over .pull:not(.bye)'), c = App.cur; if (p) { $(p.classList.contains('fin') ? '[data-a=ok]' : '.skip', p).click(); return; }
    if (c === 'fight') $('.s-fight .ps0').click(); else if (c === 'map' && Trail.on) Trail.close(); else if (c !== 'home') { const b = $('.top .back'); b ? b.click() : App.go('home'); }
  },
};
/* ---------- 通用小部件 ---------- */
const ICON = {
  bak: '<path d="M4 3h13l4 4v14H4z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/><path d="M8 3h7v5.500H8zM7.500 13h9.500v8H7.500z"/>',
  atk: '<path d="M14 3l7-1-1 7-9 9-3-1-4 4-2-2 4-4-1-3z"/><path d="M4 13l7 7-2 1-6-6z"/>', def: '<path d="M12 2l9 3v7c0 5-4 8-9 10-5-2-9-5-9-10V5z"/>', heal: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  back: '<path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>', snd: '<path d="M3 9h4l6-5v16l-6-5H3z"/><path d="M16 8c2 2 2 6 0 8M19 5c4 4 4 10 0 14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>', help: '<path d="M8.5 9a3.5 3.5 0 116 2.4c-1.3 1.2-2.5 1.7-2.5 3.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="19" r="1.7"/>', eye: '<path d="M2 12c4-7 16-7 20 0-4 7-16 7-20 0z" fill="none" stroke="currentColor" stroke-width="2.3"/><circle cx="12" cy="12" r="3.4"/>',
  sword: '<path d="M13 3l8-1-1 8-8 8-7-7z"/><path d="M3 14l7 7-2 1-3-3-3 3-1-1 3-3-3-3z"/>', star: '<path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z"/>', book: '<path d="M3 4c4-1 7 0 9 2 2-2 5-3 9-2v15c-4-1-7 0-9 2-2-2-5-3-9-2z"/>', team: '<circle cx="8" cy="8" r="4"/><circle cx="17" cy="9" r="3"/><path d="M1 21c0-6 3-8 7-8s7 2 7 8zM16 21c0-3-.5-5-1.6-6.8C19 13 23 15 23 21z"/>', x: '<path d="M5 5l14 14M19 5L5 19" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/>', pause: '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>', skip: '<path d="M4 4l9 8-9 8zM12 4l7 6.2V4h3v16h-3v-6.2L12 20z"/>', hp: '<path d="M12 21C4 15 2 11 2 7.600 2 4.500 4.300 2.500 7 2.500c2 0 3.700 1 5 3 1.300-2 3-3 5-3 2.700 0 5 2 5 5.100 0 3.400-2 7.400-10 13.400z"/>', spd: '<path d="M13.500 1.500L4 13.500h6.200L8.500 22.500 20 9.500h-6.800z"/>', aim: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 1v6M12 17v6M1 12h6M17 12h6" stroke="currentColor" stroke-width="2.4"/>',
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[n]}</svg>`;
const elm = (k, c = '') => `<i class="elm ${c}" style="--a:${G.EL[k].c};--b:${G.EL[k].d}">${G.EL[k].n}</i>`;
const stars = n => `<span class="stars">${'<b></b>'.repeat(n)}${'<i></i>'.repeat(G.MAXSTAR - n)}</span>`;
const card = (id, o = {}) => { const h = G.HERO[id], n = o.star == null ? (Save.d.own[id] || 0) : o.star; return `<div class="card r-${h.r} ${o.cls || ''}" data-id="${id}"><div class="art"><img src="${Pack.url('f_' + id)}" alt="" draggable="false"></div>${frame(h.r)}${elm(h.el)}${o.star == null && n ? `<i class="lvt">Lv ${Grow.lv(Save.d, id)}</i>` : ''}<span class="role">${ic(h.role)}</span><div class="ft"><b>${h.n}</b>${n ? stars(n) : '<em>未获得</em>'}</div>${o.x || ''}</div>`; };
const topbar = (t, back = 'home') => `<header class="top"><button class="back" data-go="${back}" aria-label="返回">${sym('compass', 'cmp', '0 0 120 120')}${ic('back')}</button><h2>${t}</h2></header>`;
const wire = r => $$('[data-go]', r).forEach(b => b.onclick = () => App.go(b.dataset.go));
// 技能说明：由数据直接生成，数字和战斗里用的是同一份
const TG = { front: '最前排的敌人', back: '最后排的敌人', any: '一名敌人', rand: '随机敌人', all: '全体敌人', ally: '生命最少的队友（含自己）', party: '全体队友', self: '自己' };
function desc(sk, atk) {
  const L = [], n = v => `<b>${Math.round(atk * v)}</b>`, foe = !['ally', 'party', 'self'].includes(sk.t); if (sk.t === 'ace') return `为攻击最高的${'零一两三四五'[sk.n1 || 1]}名队友点亮圣烛：<u>暴击率</u> +<b>${Math.round(sk.st[0][1] * 100)}%</b>，持续到他们下次出手；大招能量 <b>+${sk.en}</b>`; if (sk.t === 'mate') return `按攻击力的 <b>${Math.round(sk.heal * 100)}%</b>，随机为${'零一两三四五'[sk.n1 || 1]}名队友各恢复 ${n(sk.heal)} 点生命；受伤的人优先，伤得越重越容易被选中`; if (sk.m) L.push(`对${TG[sk.t]}造成 ${n(sk.m)} 点伤害${sk.hits ? `，共 ${sk.hits} 次` : ''}`); if (sk.low) L.push('优先打血少的敌人'); if (sk.pierce) L.push('无视护盾'); if (sk.per) L.push(`敌人身上每有一种负面状态，伤害再加 ${n(sk.per)}`); if (sk.det) L.push('引爆目标身上的灼烧，立即结算'); if (sk.or) return `复活一名倒下的队友，并恢复其 <b>${Math.round(sk.revive * 100)}%</b> 生命；没有队友倒下时，改为给全体队友恢复 ${n(sk.heal)} 点生命`; if (sk.heal) L.push(`为${TG[sk.t]}恢复 ${n(sk.heal)} 点生命`); if (sk.aid) L.push(`同时为生命最少的队友恢复 ${n(sk.aid)} 点生命`); if (sk.revive) L.push(`并救起${sk.rall ? '所有' : '一名'}倒下的队友（${sk.revive * 100}% 生命）`); if (sk.shield) L.push(`给${TG[sk.t]}加 ${n(sk.shield)} 点护盾`); if (sk.shp) L.push(`给${TG[sk.t]}加最大生命 <b>${Math.round(sk.shp * 100)}%</b> 的护盾`); if (sk.cl) L.push('去除所有负面状态');
  const st = (s, who) => { const [k, v, t, p] = s, S = G.ST[k]; const amt = k === 'burn' || k === 'regen' ? `（每次 ${n(v)}）` : ['vuln', 'weak', 'atk', 'guard', 'crit', 'cdmg'].includes(k) ? ` ${Math.round(v * 100)}%` : ''; return `${p ? `${p * 100}% 几率` : ''}${who}<u>${S[0]}</u>${amt}，${t} 回合`; }; for (const s of sk.st || []) L.push(st(s, foe ? '附加' : sk.t === 'party' && !L.length ? '全体队友获得' : '获得')); for (const s of sk.self || []) L.push(st(s, '自己获得')); if (sk.drain) L.push(`把伤害的 ${sk.drain * 100}% 变成自己的生命`); if (sk.party && sk.party.shield) L.push(`全体队友获得 ${n(sk.party.shield)} 点护盾`); for (const s of sk.party && sk.party.st || []) L.push(st(s, '全体队友获得')); if (sk.en) L.push(`队友大招能量 +${sk.en}`); return L.join('；');
}
// 首领的特性：前两条六只都一样，第三条各不相同，第四条只在深渊难度有
const bossDesc = f => { const p = f.pas || {}, c = v => `<b>${+(v * 100).toFixed(1)}%</b>`, x = f.sk.find(s => s.x2), u = f.sk.find(s => s.ult); return [['巨物之躯', '独自登场，每回合行动 <b>2</b> 次，不会连续被冻结'], ['狂暴', `生命首次低于 ${c(G.RAGE.at)} 时，甩掉负面状态，攻击 +${c(G.RAGE.atk)}${p.ward ? '，补满护甲' : ''}，立刻放${u ? `「${u.n}」` : '大招'}`], p.n ? [p.n, p.ward ? `登场带最大生命 ${c(p.ward)} 的护盾，有盾时少受 ${c(p.shell)} 伤害。打碎护盾会露出<u>破绽</u>：下一次行动作废，2 回合内多受 ${c(G.RAGE.open)} 伤害` : p.garden ? `每回合先回血：对手每有一人在<u>灼烧</u>，恢复最大生命 ${c(p.garden)}` : p.rise ? `第一次倒下后，带着 ${c(p.rise)} 的生命重新站起来` : p.up ? `每次攻击后攻击 +${c(p.up)}，最多 <b>${p.max}</b> 层，拖得越久越危险` : p.scorch ? `用单体攻击打他的人，${c(p.sp)} 几率被<u>灼烧</u>；「${f.sk.find(s => s.det).n}」会引爆灼烧` : x ? `每回合的第二次行动固定是「${x.n}」：触腕随机抽打 <b>${x.hits}</b> 次` : ''] : null, G.DEEP && G.DEEP[f.img] ? ['深渊 · ' + G.DEEP[f.img].n, G.DEEP[f.img].d] : null].filter(Boolean); };
// 被动「护卫」的说明
const pasDesc = (p, atk) => { const n = v => `<b>${Math.round(atk * v)}</b>`; if (p.up) return `每次攻击后，自己的攻击力提高 <b>${Math.round(p.up * 100)}%</b>，最多叠 <b>${p.max}</b> 层，持续整场战斗。普通攻击、技能和大招都算，一次出手叠一层；倒下后重新叠`; if (p.leaf) return `治疗超出满血的部分，<b>${Math.round(p.over * 100)}%</b> 变成护盾，最多到该队友最大生命的 <b>${Math.round(p.cap * 100)}%</b>。队友被打到生命低于 <b>${Math.round(p.low * 100)}%</b> 时，立刻飞出光羽为他恢复 ${n(p.leaf)} 点生命，每回合最多一次；被冻结或倒下时无效`; return `队友受到攻击时，闪到队友身前替其挡下伤害。不管打的是队友还是自己，都会给自己加 ${n(p.shield)} 点护盾、恢复 ${n(p.heal)} 点生命，并且<u>必定反击</u>，造成 ${n(p.m)} 点伤害。遇到全体攻击时，护住生命最少的队友${p.last ? `。<u>不屈</u>：每场战斗一次，受到致命伤时不会倒下，留 1 点生命并获得最大生命 <b>${Math.round(p.last * 100)}%</b> 的护盾` : ''}`; };
window.App = App;
