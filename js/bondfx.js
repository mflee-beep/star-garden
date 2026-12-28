/* 羁绊合击的战斗演出：开战对白、17 组通用合击。天穹三誓在这个文件的后半，出错或没有载入时走通用的。
   规则和数值在 bond.js，这里只管画面。fight.js 进场时调用 BondFx.make(接口)，之后用 open、play、free。
   立绘拼板不用网页图层：先在小画布上拼好（底色、属性花纹、立绘、斜边），当一张贴图交给战斗画布画，放完立刻删掉。
   这样暂停、调速、震屏都跟着战斗走，手机也不会多出几张全屏大图层 */
const BondFx = (() => {
  'use strict';
  const S = Stage, E = S.E, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], add = o => S.add({ raw: 1, ...o }), til = () => S.tilt || .4;
  /* ---------- 画布最上面多两层：3 是立绘拼板，4 是拼板上面的光 ---------- */
  const draw0 = S.draw; S.draw = function () { if (this.reel) return; draw0.call(this); for (const z of [3, 4]) { if (!this.P.some(p => p.z === z)) continue; const cam = this.camv(); this.n = 0; for (const p of this.P) if (p.z === z && p.dl <= 0) this.pp1(p); this.flushP('_atlas', cam); this.circ(z, cam); } };
  /* ---------- 每组的样子 ----------
     c 四个颜色：最亮、主色、副色、暗底   b 飘散的小东西   act 用哪一套动手的演出 */
  const FX = {
    dawn: { c: ['#fffbe0', '#ffe08a', '#7fdc8c', '#1f5a3a'], b: 'q_xleaf', act: 'bless', big: 'q_xvine' },
    wing: { c: ['#ffffff', '#ffe6a8', '#c9b8ff', '#3a3f8a'], b: 'k_xfeather', act: 'bless', big: 'k_xaegis' },
    castle: { c: ['#ffd8c8', '#ff4a48', '#b03cff', '#2a0618'], b: 'q_xdark', act: 'castle' },
    twin: { c: ['#fff4c0', '#ffb030', '#ff4a20', '#4a0a08'], b: 'q_xflame', act: 'twin' },
    stars: { c: ['#ffffff', '#ffe58a', '#9a8cff', '#140f3c'], b: 'star', act: 'stars' },
    shade: { c: ['#fff0ff', '#ff9ad8', '#8a5aff', '#12061e'], b: 'petal', act: 'shade' },
    bell: { c: ['#ffffff', '#fff0b0', '#ffd0a0', '#7a5a2a'], b: 'star', act: 'bless', big: 'q_xray' },
    duet: { c: ['#ffffff', '#9af0e0', '#ffb8e0', '#1f4a6a'], b: 'note', act: 'bless', big: 'q_wind' },
    forge: { c: ['#fff2c0', '#ffb040', '#ff6a28', '#3a1a10'], b: 'q_xstone', act: 'forge', big: 'q_xrock' },
    gale: { c: ['#ffffff', '#a8f8e0', '#5ad8a0', '#0c4a44'], b: 'q_xleaf', act: 'gale' },
    prey: { c: ['#ffffff', '#ffe58a', '#a878ff', '#120a26'], b: 'page', act: 'prey' },
    rush: { c: ['#ffffff', '#ffe04a', '#ff8a3a', '#26356a'], b: 'burst', act: 'rush' },
    tea: { c: ['#fffaf0', '#ffc8d8', '#ffd88a', '#8a4a5a'], b: 'petal', act: 'bless', big: 'q_xvine' },
    snow: { c: ['#ffffff', '#c8f0ff', '#7ac0ff', '#12305e'], b: 'q_xshard', act: 'snow' },
    tide: { c: ['#ffffff', '#a8e8ff', '#3fa0ff', '#0a2a5a'], b: 'q_xdrop', act: 'tide' },
    market: { c: ['#fffbe8', '#ffd27a', '#ff9a5a', '#7a3a1a'], b: 'star', act: 'bless', big: 'q_xray' },
    night: { c: ['#f4e8ff', '#b88aff', '#5a3aff', '#0a0418'], b: 'q_xdark', act: 'night' },
    vow: { c: ['#ffffff', '#ffe08a', '#c8a8ff', '#1a1240'], b: 'k_xfeather', act: 'storm', big: 'k_xnova' },
  };
  /* ---------- 过场动画 ----------
     有动画的组写在这里，视频放 cut/组编号.mp4（和 pack 平级）。没写的、播不了的、1 秒内没开始的，都退回立绘拼板。
     写法：编号: 5（只写大约几秒，声音不放），或者 编号: { snd: [[第几秒, 声音名, 音量, 快慢], …], name: 组名第几秒砸下来（不写是结尾前 0.9 秒，0 不显示）, cry: 0 不显示喊话 }
     视频：H.264、yuv420p、没有声音、faststart，横幅 16:7.2 左右，铺满画面时四边会裁掉一点。声音由 snd 按视频的时间点放 */
  const CUT = {
  };
  // 拼板上的大花纹，按属性选
  const DECO = { fire: 'q_xflame', water: 'q_xsplash', wood: 'q_xvine', wind: 'q_xgust', ice: 'q_xrime', earth: 'q_xrock', dark: 'q_xdark', light: 'q_xray', thunder: 'q_bolt1', blade: 'k_xnova' };
  const cell = k => S.R[k] ? k : S.tex[k] ? k.startsWith('k_') ? k.slice(2) : k : 'star';   // 贴图没载入时退回星星，不会报错。瑾虹的特效图登记的名字不带 k_
  const KEYS = ['bx0', 'bx1', 'bx2'], free = () => { for (const k of KEYS) S.drop(k); for (const p of S.P) if (KEYS.includes(p.cell)) p.l = 0; };
  /* 拼一块立绘板。w、h 是在舞台上的大小，P 是斜边的四个角（板子自己的坐标），face 是脸要落在哪里、多大 */
  async function bake(key, id, w, h, P, face) {
    const hero = G.HERO[id], q = S.lite ? .5 : Math.min(1, S.cv.height / 1080), el = G.EL[hero.el], im = await Pack.img(Pack.get('p_' + id) ? 'p_' + id : 'f_' + id), c = document.createElement('canvas'), g = c.getContext('2d'), [fx, fy, fz] = hero.fc;
    c.width = Math.round(w * q); c.height = Math.round(h * q); g.scale(q, q); const path = () => { g.beginPath(); P.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }; g.save(); path(); g.clip();
    const [cx, cy0, cw] = face, z = cw / (fz * im.naturalWidth), cy = Math.min(cy0, fy * im.naturalHeight * z + (h > 1330 ? 120 : 4)), bg = g.createLinearGradient(0, 0, w * .4, h); for (const [k, c] of hero.bg ? [[0, '#1a2450'], [.5, '#131c40'], [1, '#0c0a22']] : [[0, el.d], [.55, el.c], [1, '#0c0a22']]) bg.addColorStop(k, c); g.fillStyle = bg; g.fillRect(0, 0, w, h); const rl = g.createRadialGradient(cx, cy, 20, cx, cy, h * .62); rl.addColorStop(0, hero.bg ? '#9fb4ff50' : '#ffffffd0'); rl.addColorStop(.35, hero.bg ? '#6a80ff22' : '#ffffff40'); rl.addColorStop(1, '#ffffff00'); g.fillStyle = rl; g.fillRect(0, 0, w, h);
    const dk = DECO[hero.el], dt = S.tex[dk] && S.tex[dk].img; if (dt && (dt.naturalWidth || dt.width)) { const W0 = dt.naturalWidth || dt.width, H0 = dt.naturalHeight || dt.height, z = h * .95 / H0; g.save(); g.globalAlpha = .42; g.globalCompositeOperation = 'screen'; g.translate(cx, cy + h * .16); g.rotate(-.2); g.drawImage(dt, -W0 * z / 2, -H0 * z / 2, W0 * z, H0 * z); g.restore(); }
    g.save(); g.globalAlpha = .16; g.fillStyle = '#fff'; g.translate(cx, cy); for (let i = 0; i < 40; i++) { g.rotate(TAU / 40); const a = 3 + (i * 7 % 5) * 5; g.beginPath(); g.moveTo(h * .3, 0); g.lineTo(h * 1.5, -a); g.lineTo(h * 1.5, a); g.fill(); } g.restore();
    const W0 = im.naturalWidth, H0 = im.naturalHeight;
    if (hero.bg) {   // 自带背景的立绘：四边淡出，融进底色
      const t = document.createElement('canvas'), x = t.getContext('2d'); t.width = Math.round(W0 * z * q); t.height = Math.round(H0 * z * q); x.drawImage(im, 0, 0, t.width, t.height); x.globalCompositeOperation = 'destination-in'; for (const [x1, y1, a] of [[t.width, 0, .2], [0, t.height, .04]]) { const m = x.createLinearGradient(0, 0, x1, y1); m.addColorStop(0, '#0000'); m.addColorStop(a, '#000'); m.addColorStop(1 - a, '#000'); m.addColorStop(1, '#0000'); x.fillStyle = m; x.fillRect(0, 0, t.width, t.height); } g.drawImage(t, cx - fx * W0 * z, cy - fy * H0 * z, W0 * z, H0 * z); t.width = t.height = 0;
    } else {
      let src = im; const X0 = cx - fx * W0 * z, bot = cy - fy * H0 * z + H0 * z < h + 4, up = cy - fy * H0 * z > 8, lf = X0 > 0, rt = X0 + W0 * z < w; if (bot || up || lf || rt) {   // 图的下边、左右边露在板里时淡出，不留切口
         src = document.createElement('canvas'); src.width = Math.round(W0 * z * q); src.height = Math.round(H0 * z * q); const x = src.getContext('2d'); x.drawImage(im, 0, 0, src.width, src.height); x.globalCompositeOperation = 'destination-in'; for (const [ok, x0, y0, x1, y1] of [[bot, 0, .74, 0, .99], [up, 0, .03, 0, .002], [lf, .07, 0, .005, 0], [rt, .93, 0, .995, 0]]) { if (!ok) continue; const m = x.createLinearGradient(x0 * src.width, y0 * src.height, x1 * src.width, y1 * src.height); m.addColorStop(0, '#000'); m.addColorStop(1, '#0000'); x.fillStyle = m; x.fillRect(0, 0, src.width, src.height); } }
      g.save(); g.shadowColor = '#000a'; g.shadowBlur = 40 * q; g.shadowOffsetX = 14 * q; g.shadowOffsetY = 10 * q; g.drawImage(src, cx - fx * W0 * z, cy - fy * H0 * z, W0 * z, H0 * z); g.restore(); if (src !== im) src.width = src.height = 0;
    }
    const ft = g.createLinearGradient(0, h * .58, 0, h); ft.addColorStop(0, '#0000'); ft.addColorStop(1, '#060414e6'); g.fillStyle = ft; g.fillRect(0, 0, w, h); g.restore();
    g.lineJoin = 'round'; path(); g.strokeStyle = el.c; g.lineWidth = 26; g.globalAlpha = .55; g.stroke(); g.globalAlpha = 1; g.strokeStyle = '#fff6dc'; g.lineWidth = 9; g.stroke();
    S.upload(key, c); S.sheet(key, key, 1); S.tex[key].img = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }); c.width = c.height = 0;   // 交给显卡以后画布马上清空
  }
  /* ================= 接口 =================
     o：K 时钟、wait、mid、act、num、apply、bubble、root 画面、A 角色表、over 是否已离开、speed 现在该用的倍速、quit 是否点了跳过 */
  function make(o) {
    const { K, wait, mid, act, num, apply } = o, root = o.root, $r = s => root().querySelector(s), nums = () => $r('.nums');
    const cl = (v, m) => Math.max(-m, Math.min(m, v)), cam = (x, y, z, d, e = E.out) => { const q = (1.035 * z - 1) / 2; return K.tween(S.cam, { x: cl(x - App.W / 2, q * App.W), y: cl(y - 540, q * 1080), z }, d, e); }, camBack = (d = .4) => K.tween(S.cam, { x: 0, y: 0, z: 1 }, d, E.io);
    const every = (t, f) => { let on = 1; const end = S.Clock.t + 14; (async () => { while (on && S.Clock.t < end) { f(); await wait(t); } })(); return () => { on = 0; }; }, live = () => [...o.A().values()], hud = v => { for (const q of ['.inf0', '.que', '.bars']) { const n = $r(q); if (n) n.classList.toggle('bx-hide', !v); } };
    const lite = S.lite ? .5 : 1, N = n => Math.max(1, Math.round(n * lite));
    /* ---------- 点一下跳过 ----------
       不会跳过结算：只是把剩下的演出一口气放完，盖一层白光。第一次看这一组时不能跳 */
    let layer = null, turbo = 0, reel = null, films = {}, gone = 0; const own1 = () => o.speed();   // 和大招同一个速度，跟着玩家选的三档走（2026-12-28 用户要求：原来调快了，看不清）
    function tap(can, fn) { const n = el('<div class="bx-tap"></div>'); n.onclick = () => { if (!can || turbo || o.over() || K.speed === 0) return; if (reel) { reel.cut = 1; return; } fn(); };   /* 过场动画里点一下只跳动画，后面出招照样看 */ const h = $r('.hud'); h ? h.before(n) : root().appendChild(n); return () => n.remove(); }
    // 网页上的字跟着战斗一起停：暂停时动画停住
    S.on.bondfx = () => { if (layer) layer.classList.toggle('bx-stop', K.speed === 0); };
    const text = h => { if (layer) layer.remove(); layer = el(h); layer.style.setProperty('--sp', Math.max(.2, K.speed)); nums().appendChild(layer); return layer; }, wipe = () => { if (layer) layer.remove(); layer = null; };
    /* ---------- 零件 ---------- */
    const flash = (c = '#ffffff', a = .9, l = .3, z = 4) => add({ cell: 'solid', x: App.W / 2, y: 540, l, s0: 4800, s1: 4800, c, k: 0, a, z, fin: .04, fout: .12 });
    const ring = (x, y, s, C, u = {}) => C.slice(0, 3).forEach((c, i) => add({ cell: cell('q_shock'), x, y, l: .5 + i * .1, s0: s * .12, s1: s * (1 + i * .35), c, k: .8, a: (u.a ?? .9) * (1 - i * .24), ease: E.out, fin: .02, fout: .3, dl: i * .05 + (u.dl || 0), sy: u.flat ? til() : 1, z: u.z ?? (u.flat ? 0 : 1) }));
    const bits = (x, y, n, v, F, u = {}) => S.burst(N(n), i => { const own = /^(q_x|k_x|lu_)/.test(F.b), z = u.z || 1; return { raw: 1, cell: i % 3 ? cell(F.b) : 'glow', x: x + R(-1, 1) * (u.w || 20), y: y + R(-1, 1) * (u.h || 20), vx: R(-1, 1) * v, vy: R(-1, .5) * v - (u.up || 0), g: u.g ?? 300, dr: 1.6, wob: R(0, 5), l: R(.6, 1.3) * (u.l || 1), s0: (i % 3 ? R(34, 74) : R(12, 30)) * z, s1: i % 3 ? 14 : 0, st: { q_xleaf: .5, q_xshard: .43, k_xfeather: .265, q_xflame: .56, q_xdrop: .96 }[F.b] || 1, r: R(0, TAU), vr: R(-6, 6), c: own && i % 3 ? '#ffffff' : pick(F.c), k: own && i % 3 ? .2 : 1, a: 1, fout: .6, dl: R(0, u.dl || 0), z: u.zo ?? 1 }; });
    const pillar = (x, y, w, h, c, u = {}) => add({ cell: cell('q_beam'), x, y: y - h / 2 + 20, l: u.l || .7, s0: h, s1: h * 1.06, st: w / h, c, k: .85, a: u.a ?? .85, z: u.z ?? 0, fin: .08, fout: .35, dl: u.dl || 0 });
    const own = (k, x, y, s, l, u = {}) => add({ cell: cell(k), x, y, l, s0: s * (u.from ?? .3), s1: s, st: u.st || 1, r: u.r || 0, vr: u.vr || 0, k: u.k ?? .15, a: u.a ?? 1, z: u.z ?? 1, ease: u.ease || E.out4, fin: u.fin ?? .03, fout: u.fout ?? .5, dl: u.dl || 0, c: u.c || '#ffffff', sy: u.sy || 1 });
    // 从地里长出来：冰晶、岩石、暗花
    const grow = (k, x, y, h, l, u = {}) => add({ cell: cell(k), x, y, l, s0: h, s1: h, k: u.k ?? .12, a: 1, z: u.z ?? 1, fin: .02, fout: .72, dl: u.dl || 0, r: u.r || 0, st: u.st || 1, path(p) { const e = E.back(Math.min(1, p.t / .2)); p.sy = Math.max(.02, e); p.y = y + h * .12 - h * .5 * p.sy; } });
    const seal = (x, y, s, l, c, u = {}) => add({ cell: 'circle', x, y, l, s0: s * .3, s1: s, sy: til(), c, k: .8, a: u.a ?? .9, vr: u.vr ?? 1.2, z: 0, ease: E.out4, fin: .06, fout: .65, dl: u.dl || 0 });
    const hitf = (x, y, z, F, gy) => { add({ x, y, l: .12, s0: 420 * z, s1: 120, c: F.c[0], a: .9 }); own('q_flare', x, y, 640 * z, .3, { c: F.c[0], k: 1, from: .5, fout: .3 }); ring(x, y, 480 * z, F.c, { a: .55 }); if (gy) { ring(x, gy, 640 * z, F.c, { flat: 1, a: .5 }); add({ cell: cell('q_crack'), x, y: gy, l: 1.1, s0: 220 * z, s1: 400 * z, sy: til(), r: R(0, 6), c: F.c[1], k: .75, a: .9, z: 0, ease: E.out4, fout: .45 }); } bits(x, y, 12 * z, 620, F, { up: 160 }); };
    const cen = T => { const L = T.map(mid); return { x: L.reduce((p, q) => p + q.x, 0) / L.length, y: L.reduce((p, q) => p + q.y, 0) / L.length, g: T.reduce((p, t) => p + t.y, 0) / T.length }; };
    // 成员摆出出招的动作。骨架小人用自己的技能动作，瑾虹用举剑
    // 播一个动作；没有这个名字的就换相近的，都没有就算了，绝不能报错卡住战斗
    const anim = (a, k, u = {}) => { if (!a.sp || a.dying) return; const n = [k, 's1', 's2', 'a', 'a1', 'dash'].find(q => a.st.data.skeletonData.findAnimation(q)); if (n) try { a.play(n, u); } catch (e) { } };
    const pose = (a, k = 's2') => { if (a.dying) return; try { if (a.sp) anim(a, k, { mix: .12 }); else if (a.kn) a.play('flair', { mix: .12 }); else K.tween(a, { lean: .8, sq: .04 }, .15, E.out).then(() => K.tween(a, { lean: 0, sq: 0 }, .4, E.io)); } catch (e) { } };
    const back = L => L.forEach(a => { a.hx = 0; if (!a.dying) K.tween(a, { ox: 0, dy: 0, oy: 0, vis: 1 }, .25, E.io); a.top = 0; a.lit = 0; });
    /* ---------- 过场动画 ----------
       进战场时只下载这一队用得到的，存成一块数据；轮到它才建播放器，播完马上拆掉，手机上不会占着几个解码器 */
    for (const d of Bond.of(Save.d.team)) if (CUT[d.id]) { const f = films[d.id] = {}, src = `cut/${d.id}.mp4`; if (location.protocol === 'file:') { f.url = src; continue; } /* 双击打开的离线版读不了数据，直接给地址 */ fetch(src).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => { if (!gone) f.url = URL.createObjectURL(b.type === 'video/mp4' ? b : new Blob([b], { type: 'video/mp4' })); }).catch(() => { }); }
    const unreel = f => { if (reel) { const v = reel.v; reel = null; S.reel = 0; v.onerror = null; try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e) { } v.remove(); } if (f && f.url && f.url.startsWith('blob:')) { URL.revokeObjectURL(f.url); f.url = ''; } };
    const hasFilm = d => !!(CUT[d.id] && films[d.id] && films[d.id].url && !turbo && !o.quit());
    // 播一段。播过了（或被点掉）返回 true；没有、播不了、1 秒内没开始返回 false
    async function film(d) {
      if (!hasFilm(d) || o.over()) return false; const c = CUT[d.id], f = films[d.id], v = document.createElement('video'), stop = () => o.over() || o.quit() || turbo; v.muted = v.defaultMuted = true; v.playsInline = true; for (const k of ['muted', 'playsinline', 'webkit-playsinline', 'disablepictureinpicture', 'disableremoteplayback']) v.setAttribute(k, ''); v.preload = 'auto'; v.className = 'bx-film'; v.src = f.url; const at = $r('.bx-tap') || $r('.hud'); at ? at.before(v) : root().appendChild(v); const me = reel = { v, cut: 0 }; let bad = 0, on = 0; v.onerror = () => { bad = 1; };
      const go = () => { const p = v.play(); if (p && p.catch) p.catch(e => { if (e.name !== 'AbortError') bad = 1; }); }, rate = () => o.speed() > 1.5 ? 1.6 : o.speed() > 1 ? 1.25 : 1, S0 = (c.snd || []).slice().sort((a, b) => a[0] - b[0]);
      try {
        go(); let t0 = performance.now(), last = -1, still = 0, l = t0;
        while (!stop()) {
          await sleep(on ? .02 : .03); const n = performance.now(), dt = Math.min(.2, (n - l) / 1000); l = n; if (K.speed === 0 || document.hidden) { if (!v.paused) v.pause(); t0 += dt * 1000; continue; }   // 暂停、切到后台：视频跟着停
          if (v.paused && !v.ended && !bad) go(); if (v.playbackRate !== rate()) v.playbackRate = rate();
          if (!on) { if (bad || n - t0 > 1000) return false; if (v.currentTime > .01 && v.videoWidth) { on = 1; S.reel = 1; v.classList.add('on'); nums().querySelectorAll('.num').forEach(n => n.remove()); const D = isFinite(v.duration) ? v.duration : 2.5, F = FX[d.id] || FX.vow, nm = c.name === 0 ? 0 : c.name || Math.max(.2, D - .9), sp = rate(), m = d.m.length, gap = Math.max(.3, (nm || D) - .15) / m; text(`<div class="bx bx-ft" style="--a:${F.c[1]};--b:${F.c[3]}">${c.cry === 0 ? '' : (d.big ? [2, 1, 0] : d.m.map((_, i) => i)).map((k, i) => `<q class="bx-sub" style="--dl:${(.1 + i * gap).toFixed(2)}s;--du:${gap.toFixed(2)}s"><small>${G.HERO[d.m[k]].n}</small>${d.cry[k]}</q>`).join('')}${nm ? `<div class="bx-n" style="--dn:${nm.toFixed(2)}s"><b>${[...d.n].map((x, i) => `<i style="--i:${i}">${x}</i>`).join('')}</b></div>` : ''}</div>`).style.setProperty('--sp', sp); } continue; }
          while (S0.length && v.currentTime >= S0[0][0]) { const q = S0.shift(); Snd.play(q[1], { vol: q[2] ?? .7, rate: q[3] || 1 }); }
          if (v.ended || me.cut) break; still = v.currentTime === last ? still + dt : 0; last = v.currentTime; if (bad || still > 1.5) break;   // 播到一半卡死：不等了，接着出招
        } return !o.over() && (on || turbo) ? true : false;
      } catch (e) { console.error(e); return !!on; } finally { if (reel === me) unreel(f); wipe(); if (on && !o.over()) flash('#ffffff', .85, .22); }
    }
    // 过场前的一小段：成员脚下起光，画面暗下来
    async function lead(L, F) { hud(0); K.tween(S.dim, { a: .8, r: .02, g: .02, b: .07 }, .22); L.forEach((a, i) => { a.lit = 1; a.top = 1; const c = G.EL[a.u.el].c; pillar(a.x, a.y, 150, S.VH * 1.1, c, { l: .8, z: 1, dl: i * .05 }); seal(a.x, a.y, a.h * 1.7, .9, c); bits(a.x, a.y - 40, 9, 260, F, { up: 260, g: -120 }); }); Snd.play('ult_charge', { vol: .7, rate: 1.1 }); await wait(.34); }
    /* ---------- 立绘登场 ---------- */
    async function intro(d, M, F) {
      const W = App.W, VH = S.VH, L = M.map(act), n = M.length, top = 540 - VH / 2, H = VH + 90, cy = 540, sk = VH * .2, el0 = L.map(a => G.EL[a.u.el]);
      hud(0); K.tween(S.dim, { a: .74, r: .03, g: .02, b: .08 }, .2); L.forEach((a, i) => { a.lit = 1; a.top = 1; pillar(a.x, a.y, 150, VH * 1.1, el0[i].c, { l: 1.1, z: 1, dl: i * .05 }); seal(a.x, a.y, a.h * 1.7, 1.2, el0[i].c); bits(a.x, a.y - 40, 9, 260, F, { up: 260, g: -120 }); }); Snd.play('ult_charge', { vol: .7, rate: 1.1 });
      // 每块板的大小、斜边和脸的位置。双人一左一右，三人三段；板比画面高一截，震屏时不露边
      const PL = n < 3 ? [0, 1].map(i => { const w = W / 2 + sk / 2 + 40, x0 = i ? W - w + 40 : -40; return { w, x: x0 + w / 2, P: i ? [[sk, 0], [w, 0], [w, H], [0, H]] : [[0, 0], [w, 0], [w - sk, H], [0, H]], f: [i ? w * (VH > 1240 ? .4 : .54) : w * .43, H * .36, Math.min(w * .62, H * .52)], from: [i ? 1 : -1, 0] }; })
        : [0, 1, 2].map(i => { const u = (W + sk) / 3, w = u + sk + (i === 1 ? 0 : 50), x0 = i * u - sk - (i ? 0 : 50) + (i ? 0 : 0); return { w, x: x0 + w / 2, P: i ? [[sk, 0], [w, 0], [w - (i === 2 ? 0 : sk), H], [0, H]] : [[0, 0], [w, 0], [w - sk, H], [0, H]], f: [w * (i === 0 ? .52 : i === 2 && VH > 1240 ? .42 : .5), H * .34, Math.min(u * .78, H * .46)], from: [0, i % 2 ? 1 : -1] }; });
      await Promise.all([wait(.26), ...PL.map((q, i) => bake(KEYS[i], M[i].id, q.w, H, q.P, q.f).catch(e => console.error(e)))]); if (o.over()) return () => { };
      const Q = PL.map(() => ({ v: 1, o: 0 })), ps = PL.map((q, i) => S.tex[KEYS[i]] ? add({ cell: KEYS[i], x: -9999, y: cy, l: 30, s0: H, s1: H, st: q.w / H, k: 0, a: 1, fin: 0, fout: 1, z: 3, path(p) { const e = Q[i].v, u = Q[i].o; p.x = q.x + q.from[0] * (e * (W * .6) + u * W * .72); p.y = cy + q.from[1] * (e + u) * H * 1.12; } }) : null);
      for (let i = 0; i < n; i++) { wait(i * .1).then(() => { Snd.play('swing_big', { vol: .6, rate: 1 + i * .12 }); K.tween(Q[i], { v: 0 }, .2, E.out).then(() => { S.shake(20); const x = PL[i].x; S.burst(N(10), () => ({ raw: 1, cell: cell('q_streak'), x: R(x - 300, x + 300), y: R(top, top + VH), vx: (PL[i].from[0] || .3) * -1800, vy: PL[i].from[1] * -1800, face: 1, l: .3, s0: R(20, 40), s1: 8, st: 9, c: el0[i].c, k: 1, a: .8, z: 4 })); }); }); }
      wait(.2 + n * .1).then(() => { flash('#ffffff', .55, .22); });
      const z = App.z, t = text(`<div class="bx ${n > 2 ? 'bx3' : 'bx2'}" style="--a:${F.c[1]};--b:${F.c[3]}">${M.map((u, i) => `<q class="bx-q bx-q${i}" style="left:${(PL[i].x + (n > 2 ? 0 : i ? 40 : -40)) * z}px;--w:${(n > 2 ? W / 3 - 70 : W / 2 - 170) * z}px;--dl:${.32 + i * .16}s"><small>${u.n}</small>${d.cry[i]}</q>`).join('')}<div class="bx-n"><small>羁绊合击</small><b>${[...d.n].map((x, i) => `<i style="--i:${i}">${x}</i>`).join('')}</b></div></div>`);
      await wait(.62); Snd.play('hit_ult', { vol: .75, rate: 1.05 }); S.stop(.05); S.shake(26); own('q_flare', W / 2, cy + 40, 1500, .5, { c: F.c[1], k: 1, z: 4, from: .3 }); ring(W / 2, cy + 40, 900, F.c, { z: 4 }); bits(W / 2, cy + 40, 26, 900, F, { zo: 4, z: 1.2, w: 200, h: 60 });
      await wait(n > 2 ? 1.6 : 1.3);   // 立绘多停一会儿，每人那句话都看得完
      // 拼板向两边劈开，露出战场
      return () => { Snd.play('ult_go', { vol: .8 }); t.classList.add('bx-out'); setTimeout(() => { if (layer === t) wipe(); else t.remove(); }, 260); flash(F.c[0], .62, .2); Q.forEach(q => K.tween(q, { o: 1 }, .24, E.in2)); wait(.3).then(() => { ps.forEach(p => { if (p) p.l = 0; }); free(); }); };
    }
    /* ---------- 动手 ----------
       x：L 成员、T 打谁、hit(t) 结算打在他身上的、ally() 结算队友身上的、shots 连打的每一下 */
    const ACT = {
      // 纯辅助：成员脚下连成一个大法阵，光点飞向每一名队友
      async bless(x, F) {
        const { L, H } = x, c = cen(H); L.forEach(a => pose(a)); seal(c.x, c.g, 1150, 1.7, F.c[1], { vr: .8 }); seal(c.x, c.g, 700, 1.7, F.c[2], { vr: -1.4 }); Snd.play('energy', { vol: .7 }); if (F.big) own(F.big, c.x, c.y - 40, F.big === 'k_xaegis' ? 760 : 900, 1.1, { st: F.big === 'k_xaegis' ? 1.46 : 1, vr: /wind|vine/.test(F.big) ? .9 : 0, z: 0, a: .9 });
        const off = every(.05, () => bits(c.x, c.g, 3, 120, F, { w: 420, h: 60, up: 330, g: -160 })); await wait(.42);
        H.forEach((t, i) => { const a = L[i % L.length], p = mid(a), q = mid(t); for (let j = 0; j < N(7); j++) { const h = R(-260, -60); add({ cell: j % 2 ? cell(F.b) : 'glow', x: p.x, y: p.y, l: .4, dl: j * .025, s0: j % 2 ? 62 : 36, s1: 26, st: { q_xleaf: .5, k_xfeather: .265 }[F.b] && j % 2 ? { q_xleaf: .5, k_xfeather: .265 }[F.b] : 1, vr: 8, c: /^(q_x|k_x)/.test(F.b) && j % 2 ? '#ffffff' : pick(F.c), k: /^(q_x|k_x)/.test(F.b) && j % 2 ? .2 : 1, a: 1, fin: .1, fout: .85, path(s, k) { const e = k * k * (3 - 2 * k); s.x = p.x + (q.x - p.x) * e; s.y = p.y + (q.y - p.y) * e + h * Math.sin(Math.PI * k); } }); } });
        await wait(.4); off(); Snd.play('cast', { vol: .7 }); Snd.play('star', { vol: .6 }); S.shake(12);
        for (let i = 0; i < H.length; i++) { const t = H[i], q = mid(t); pillar(t.x, t.y, 210, 1100, F.c[1], { z: 1, a: .7 }); ring(t.x, t.y, 420, F.c, { flat: 1 }); bits(q.x, q.y, 8, 280, F, { up: 200, g: -60 }); x.hit(t); await wait(.09); } await wait(.45);
      },
      // 炉火与烛光：两人合力一锤，护壁升起，火浪滚向敌人
      async forge(x, F) {
        const { L, H, T } = x, c = cen(L), X = (cen(H).x + cen(T).x) / 2, y = cen(H).g; L.forEach(a => pose(a)); const off = every(.03, () => bits(X, y - 260, 2, 200, F, { w: 160, h: 160, g: 0 })); own('q_flare', X, y - 300, 700, .6, { c: F.c[1], k: 1, ease: null }); Snd.play('energy', { vol: .6 }); await wait(.5); off();
        for (let i = 0; i < N(6); i++) add({ cell: cell('q_xplume'), x: X, y: y - 700, l: .2, s0: 300, s1: 260, r: 2.3, k: .4, a: .9, dl: i * .01, path(p, k) { p.y = y - 760 + 700 * k * k; } }); await wait(.18); Snd.play('hit_ult', { vol: .9, rate: .8 }); S.stop(.09); S.quake(44); grow('q_xrock', X, y + 20, 620, 1.1); hitf(X, y - 60, 1.5, F, y); for (let i = -2; i < 3; i++) grow('q_xrock', X + i * 180, y + 30 + Math.abs(i) * 16, 300 - Math.abs(i) * 50, .9, { dl: .05 + Math.abs(i) * .05 });
        H.forEach((t, i) => wait(.1 + i * .06).then(() => { const q = mid(t); own('q_disc', q.x, q.y, t.h * 1.5, .7, { c: F.c[1], k: .7, from: .7 }); x.hit(t); })); for (let i = 0; i < N(26); i++) { const v = i / N(26), T0 = cen(T); add({ cell: cell('q_xflame'), x: X + (T0.x - X) * v * 1.5, y: y - 60 + R(-110, 90), l: R(.5, .8), dl: v * .4, s0: R(150, 280), s1: 90, st: .56 * pick([-1, 1]), vy: -R(80, 200), k: .3, a: 1, fin: .1, fout: .4 }); } await wait(.36); Snd.play('fire', { vol: .8 }); for (const t of T) { hitf(mid(t).x, mid(t).y, .9, F, t.y); x.hit(t); await wait(.07); } await wait(.45);
      },
      // 古堡夜宴：血月升起，龙焰卷过，地上开出一片暗色蔷薇
      async castle(x, F) {
        const { L, T } = x, c = cen(T), W = App.W; L.forEach((a, i) => pose(a, i ? 's2' : 's2')); K.tween(S.dim, { a: .82, r: .14, g: 0, b: .05 }, .2); Snd.play('dark', { vol: .8, rate: .7 }); add({ cell: cell('q_disc'), x: c.x, y: 300, l: 2.1, s0: 300, s1: 620, c: '#ff2a30', k: .5, a: .95, z: 0, ease: E.out, fin: .15, fout: .8 }); add({ cell: 'glow', x: c.x, y: 300, l: 2.1, s0: 700, s1: 1300, c: '#ff1a28', a: .6, z: 0, fin: .2, fout: .8 }); await wait(.34);
        const a = L[0], p = mid(a); Snd.play('roar', { vol: .7, rate: 1.1 }); Snd.play('fire', { vol: .8 }); for (let i = 0; i < N(44); i++) { const v = i / N(44); add({ cell: i % 3 ? cell('q_xflame') : cell('q_puff'), x: p.x, y: p.y, l: .55, dl: v * .42, s0: 90, s1: R(260, 420), st: i % 3 ? .56 : 1, c: i % 3 ? '#ffffff' : F.c[1], k: .3, a: .9, r: R(-.5, .5), fin: .08, fout: .45, path(s, k) { const e = E.out(k); s.x = p.x + (c.x + 200 - p.x) * e * (.6 + v * .5); s.y = p.y + (c.y - p.y) * e + Math.sin(k * 5 + i) * 60; } }); } S.shake(20); await wait(.4);
        Snd.play('hit_ult', { vol: .9, rate: .8 }); S.stop(.08); S.quake(50); T.forEach((t, i) => { grow('q_xdark', t.x, t.y + 24, t.h * 1.35 + 120, 1.2, { dl: i * .05, k: .3 }); }); for (let i = -3; i < 4; i++) grow('q_xdark', c.x + i * 170, c.g + 50 - Math.abs(i) * 14, 260, 1, { dl: .1 + Math.abs(i) * .05, k: .35 }); own('k_xnova2', c.x, c.y, 1700, .8, { c: '#ff5a6a', a: S.tex.k_xnova2 ? .6 : 0 }); for (const t of T) { hitf(mid(t).x, mid(t).y, 1.2, F, t.y); x.hit(t); await wait(.08); } await wait(.6);
      },
      // 双生火：两股火绕着圈汇到一起，开成一朵火莲，再炸一次
      async twin(x, F) {
        const { L, T } = x, c = cen(T); L.forEach(a => pose(a)); Snd.play('fire', { vol: .8 }); K.tween(S.dim, { a: .7, r: .16, g: .03, b: .01 }, .2); L.forEach((a, j) => { const p = mid(a); for (let i = 0; i < N(26); i++) { const s = j ? 1 : -1, col = j ? '#ffffff' : '#ffd0a0'; add({ cell: cell('q_xflame'), x: p.x, y: p.y, l: .62, dl: i * .012, s0: 190 - i * 3, s1: 120, st: .56, c: col, k: .35, a: .95, fin: .06, fout: .8, path(q, k) { const e = k * k * (3 - 2 * k), an = k * 7 * s + (j ? 0 : Math.PI), r = 210 * Math.sin(Math.PI * k), X = p.x + (c.x - p.x) * e, Y = p.y + (c.y - p.y) * e; const nx = X + Math.cos(an) * r * .5, ny = Y + Math.sin(an) * r; q.r = Math.atan2(ny - q.y, nx - q.x) + Math.PI / 2; q.x = nx; q.y = ny; } }); } }); await wait(.8);
        const lotus = (z, l) => { for (const [n, r, s, w] of [[10, .52, 1, 0], [8, .30, .8, .3]]) for (let i = 0; i < n; i++) { const an = i * TAU / n + w; add({ cell: cell('q_xflame'), x: c.x, y: c.y, l, s0: 420 * z * s, s1: 420 * z * s, st: .7, r: an + Math.PI / 2, k: .3, a: 1, fin: .03, fout: .5, path(p) { const e = E.out4(Math.min(1, p.t / .3)); p.x = c.x + Math.cos(an + p.t * .5) * 420 * z * r * e; p.y = c.y + Math.sin(an + p.t * .5) * 420 * z * r * e; p.r = an + p.t * .5 + Math.PI / 2; } }); } }; lotus(1, 1.1); Snd.play('hit_ult', { vol: .85 }); S.stop(.06); S.shake(30); hitf(c.x, c.y, 1.4, F, c.g); T.forEach(t => x.hit(t, 0)); await wait(.42); lotus(1.7, .9); flash('#ffcf80', .5, .26, 1); Snd.play('hit_ult', { vol: 1, rate: .75 }); S.stop(.1); S.quake(60); hitf(c.x, c.y, 2.1, F, c.g); T.forEach(t => { pillar(t.x, t.y, 260, 1300, F.c[1], { z: 1 }); x.hit(t); }); await wait(.65);
      },
      // 观星夜话：星空压下来，一颗接一颗砸中
      async stars(x, F) {
        const { L, shots } = x, W = App.W; L.forEach(a => pose(a)); K.tween(S.dim, { a: .84, r: .05, g: .03, b: .2 }, .2); Snd.play('star', { vol: .8 }); S.burst(N(60), () => ({ raw: 1, cell: 'star', x: R(0, W), y: R(0, 560), l: R(1.4, 2.2), s0: R(8, 30), s1: 6, c: pick(F.c.slice(0, 3)), k: 1, a: .9, tw: R(4, 9), z: 0, fin: .3 })); seal(W * .5, 170, 900, 2.2, F.c[2], { vr: .5 }); await wait(.4);
        await x.run(.1, (s, go) => { const t = s.t, q = mid(t), X = q.x + R(-60, 60), Y = q.y + R(-30, 50), D = .34; for (let j = 0; j < 2; j++) add({ cell: 'star', x: X - 520, y: Y - 900, l: D, s0: 190 - j * 70, s1: 150 - j * 60, vr: 9, c: j ? F.c[0] : F.c[1], k: 1, a: 1, fin: .02, fout: .98, path(p, k) { const e = k * k; p.x = X - 520 * (1 - e); p.y = Y - 900 * (1 - e); if (!j) add({ x: p.x, y: p.y, l: .35, s0: 90, s1: 6, c: F.c[2], a: .75 }); } }); wait(D).then(() => { hitf(X, Y, .85, F, t.y); Snd.play(s.i % 2 ? 'star' : 'hit_big', { vol: .55 }); S.shake(14); go(); }); }); await wait(.75);
      },
      // 花影夜行：画面一黑，两道刀光交叉，停一下才散开
      async shade(x, F) {
        const { L, T } = x, t = T[0], q = mid(t), W = App.W; K.tween(S.dim, { a: .92, r: .03, g: .0, b: .06 }, .15); L.forEach((a, i) => { a.ghost && a.ghost(.4, F.c[1 + i], .7); K.tween(a, { vis: 0 }, .12); bits(mid(a).x, mid(a).y, 12, 380, F); }); Snd.play('swing', { vol: .6, rate: 1.4 }); await wait(.34);
        for (let i = 0; i < 2; i++) { const a = L[i], s = i ? -1 : 1, x0 = q.x - s * 460, x1 = q.x + s * 330; pose(a, 's1'); a.hx = 0; a.ox = x0 - a.x; a.dy = t.y - a.y; a.vis = 1; a.top = 1; const off = every(.02, () => a.ghost && a.ghost(.3, F.c[1 + i], .6)); Snd.play('swing_big', { vol: .8, rate: 1.1 + i * .2 }); K.tween(a, { ox: x1 - a.x }, .12, E.in2); await wait(.07); const r = i ? .62 : -.5; for (const [w, c] of [[.05, F.c[0]], [.13, F.c[1 + i]]]) add({ cell: 'spark', x: q.x, y: q.y, l: .8 - i * .25, s0: 1500, s1: 2100, sy: w * 3, r, c, k: 1, a: 1, ease: E.out4, fin: .02, fout: .6 }); await wait(.09); off(); }
        flash('#0a0412', .55, .3, 1); S.stop(.16); await wait(.24); Snd.play('hit_ult', { vol: 1, rate: .9 }); Snd.play('shield_break', { vol: .5 }); S.quake(58); own('k_xnova2', q.x, q.y, 1500, .8, { c: '#ff9ae0', a: S.tex.k_xnova2 ? .8 : 0 }); own('q_xdark', q.x, q.y, 900, .9, { k: .4 }); hitf(q.x, q.y, 1.9, F, t.y); bits(q.x, q.y, 34, 1000, { ...F, b: 'petal' }, { g: 160, z: 1.2 }); T.forEach(a => x.hit(a)); L.forEach(a => K.tween(a, { vis: 0 }, .15)); await wait(.55);
      },
      // 林间追风：风卷过前排头顶，箭雨和剑气一起落在后排
      async gale(x, F) {
        const { L, T } = x, c = cen(T), p = cen(L); L.forEach(a => pose(a)); Snd.play('wave', { vol: .7, rate: 1.4 }); Snd.play('swing_big', { vol: .5 }); own('q_xgust', p.x, p.y, 620, .7, { vr: 5 }); await wait(.3); add({ cell: cell('q_xgust'), x: p.x, y: p.y, l: 1.3, s0: 300, s1: 1050, vr: 7, k: .25, a: .95, fin: .05, fout: .7, path(q, k) { const e = Math.min(1, k * 1.7), v = e * e * (3 - 2 * e); q.x = p.x + (c.x - p.x) * v; q.y = p.y + (c.y - p.y) * v - 200 * Math.sin(Math.PI * e); } });
        for (let i = 0; i < N(26); i++) { const t = T[i % T.length], q = mid(t), X = q.x + R(-90, 90), Y = q.y + R(-90, 90), y0 = p.y - R(0, 260); add({ cell: cell('q_streak'), x: p.x, y: y0, l: .3, dl: .12 + i * .022, s0: 30, s1: 34, st: 8, c: pick(F.c.slice(0, 3)), k: 1, a: 1, fin: .05, fout: .9, path(s, k) { const h = -330 * Math.sin(Math.PI * k), nx = p.x + (X - p.x) * k, ny = y0 + (Y - y0) * k + h; s.r = Math.atan2(ny - s.y, nx - s.x); s.x = nx; s.y = ny; } }); } await wait(.72); Snd.play('hit_ult', { vol: .85, rate: 1.1 }); S.stop(.07); S.shake(32); for (const t of T) { const q = mid(t); own('q_xgust', q.x, q.y, 760, .8, { vr: -6 }); for (let j = 0; j < 3; j++) own('q_arc', q.x, q.y, 620, .35, { c: F.c[j], k: .8, r: R(0, 6), dl: j * .05, vr: 5 }); hitf(q.x, q.y, 1.25, F, t.y); x.hit(t); await wait(.09); } await wait(.5);
      },
      // 弱点猎杀：书页标出破绽，准星收拢，一箭穿过全场
      async prey(x, F) {
        const { L, T } = x, t = T[0], q = mid(t), a = L[1] || L[0], h = mid(a), W = App.W; pose(L[0]); K.tween(S.dim, { a: .86, r: .03, g: .02, b: .1 }, .2); for (let i = 0; i < N(14); i++) { const an = i * TAU / 14; add({ cell: 'page', x: q.x, y: q.y, l: 1.0, s0: 74, s1: 54, c: '#fff4d8', k: .2, a: .95, r: an, vr: 2, fin: .12, fout: .8, path(p, k) { const r = 420 * (1 - k * .62); p.x = q.x + Math.cos(an + k * 2.4) * r; p.y = q.y + Math.sin(an + k * 2.4) * r * .8; } }); } for (const [s0, s1, c, v] of [[1100, 330, F.c[1], 2.4], [1500, 460, F.c[2], -2]]) add({ cell: 'circle', x: q.x, y: q.y, l: 1.0, s0, s1, c, k: .9, a: 1, vr: v, ease: E.out, fin: .15, fout: .85 }); Snd.play('draw', { vol: .8 }); await wait(.45); pose(a, 's1'); cam(q.x, q.y, 1.16, .3); const gz = every(.025, () => { for (let i = 0; i < 2; i++) { const an = R(0, TAU), d = R(120, 260); add({ x: h.x + Math.cos(an) * d, y: h.y + Math.sin(an) * d, vx: -Math.cos(an) * d * 4, vy: -Math.sin(an) * d * 4, l: .24, s0: 26, s1: 4, c: pick(F.c), a: .9 }); } }); await wait(.4); gz();
        Snd.play('arrow', { vol: 1 }); Snd.play('hit_ult', { vol: 1 }); const X = (h.x + q.x) / 2 + 200, Y = (h.y + q.y) / 2, r = Math.atan2(q.y - h.y, q.x - h.x), Z = Math.hypot(q.x - h.x, q.y - h.y) + 1100; for (const [w, c, l] of [[.26, F.c[2], .55], [.13, F.c[1], .45], [.05, F.c[0], .4]]) add({ cell: 'spark', x: X, y: Y, l, s0: Z * 1.5, s1: Z * 1.9, sy: w * 2, r, c, k: 1, a: 1, ease: E.out4, fin: .01, fout: .4 }); S.stop(.14); S.quake(54); camBack(.35); own('q_rays', q.x, q.y, 1300, .5, { c: F.c[1], k: 1 }); hitf(q.x, q.y, 1.9, F, t.y); own('q_xdark', q.x, q.y, 760, .8, { k: .4 }); T.forEach(b => x.hit(b)); await wait(.65);
      },
      // 加急爆单：雀儿满场闪，琥珀的药剂一瓶瓶炸开
      async rush(x, F) {
        const { L, shots } = x; const c = L[0], h = L[1] || L[0]; pose(h); K.tween(S.dim, { a: .55, r: .1, g: .07, b: .16 }, .2); await wait(.12);
        await x.run(.13, (s, go) => { const t = s.t, q = mid(t); if (s.i % 2 === 0 && c.u.id === 'courier') { const sd = pick([-1, 1]); c.ox = q.x - sd * 260 - c.x; c.dy = t.y + R(-60, 40) - c.y; c.top = 1; c.vis = 1; c.ghost && c.ghost(.3, F.c[1], .7); anim(c, 's1', { mix: .03, rate: 1.6 }); K.tween(c, { ox: q.x + sd * 200 - c.x }, .1, E.io); add({ cell: cell('q_bolt' + s.i % 3), x: q.x, y: q.y - 330, l: .22, s0: 900, s1: 900, st: .4, c: F.c[1], k: 1, a: 1, fin: .02, fout: .4 }); wait(.06).then(() => { hitf(q.x, q.y, .8, F); own('q_spark' + s.i % 2, q.x, q.y, 460, .3, { c: F.c[0], k: 1, r: R(0, 6) }); Snd.play('hit_big', { vol: .5, rate: 1.3 }); S.shake(12); go(); }); } else { const p = mid(h), D = .28, hh = R(-420, -260); add({ cell: 'drop', x: p.x, y: p.y, l: D, s0: 84, s1: 84, vr: 16, c: pick(['#7dff9a', '#ff8ad0', '#ffb040']), k: .3, a: 1, fin: .02, fout: .97, path(b, k) { b.x = p.x + (q.x - p.x) * k; b.y = p.y + (q.y - p.y) * k + hh * Math.sin(Math.PI * k); } }); wait(D).then(() => { add({ cell: 'burst', x: q.x, y: q.y, l: .3, s0: 160, s1: 520, r: R(0, 6), c: F.c[1], k: .5, a: 1, ease: E.out4 }); hitf(q.x, q.y, 1, F, t.y); S.burst(N(5), () => ({ raw: 1, cell: cell('q_puff'), x: q.x + R(-60, 60), y: q.y + R(-40, 40), vy: -R(40, 160), l: R(.5, .9), s0: 90, s1: 260, c: pick(['#ffd8a0', '#ff9a70', '#ffe9c8']), k: .1, a: .6, r: R(0, 6) })); Snd.play('hit_big', { vol: .65, rate: .9 }); S.shake(18); go(); }); } }); await wait(.5);
      },
      // 雪国来信：风雪横扫，冰从脚下刺出来
      async snow(x, F) {
        const { L, T } = x, c = cen(T), W = App.W; L.forEach(a => pose(a)); K.tween(S.dim, { a: .66, r: .04, g: .1, b: .24 }, .25); Snd.play('wave', { vol: .7, rate: 1.2 }); Snd.play('ice', { vol: .6 }); const off = every(.03, () => { for (let i = 0; i < N(4); i++) add({ cell: i % 2 ? cell('q_streak') : cell('q_xshard'), x: -200, y: R(60, 1000), vx: R(2200, 3400), vy: R(60, 380), face: 1, l: R(.7, 1), s0: i % 2 ? R(14, 30) : R(40, 90), s1: 10, st: i % 2 ? 9 : 2.2, c: '#ffffff', k: i % 2 ? 1 : .2, a: .85, fin: .1, fout: .7, z: i % 3 ? 1 : 0 }); add({ cell: cell('q_puff'), x: -200, y: R(200, 1000), vx: R(1500, 2300), l: 1.2, s0: 300, s1: 700, c: '#dff4ff', k: .2, a: .32, r: R(0, 6) }); }); await wait(.62);
        for (let i = 0; i < 9; i++) grow('q_xice', c.x - 560 + i * 130, c.g + 60 + (i % 3) * 14, 200 + (i % 3) * 70, 1.2 - i * .03, { dl: i * .03, z: i % 3 ? 0 : 1 }); await wait(.24); Snd.play('hit_ult', { vol: .8, rate: 1.2 }); Snd.play('ice', { vol: 1 }); S.stop(.12); S.quake(46); own('q_xrime', c.x, c.y, 1500, .9, { a: .9 }); for (const t of T) { const q = mid(t); grow('q_xice', t.x, t.y + 26, t.h * 1.25 + 90, 1.3); own('q_xrime', q.x, q.y, 620, .6, { r: R(0, 6) }); hitf(q.x, q.y, 1.1, F, t.y); x.hit(t); await wait(.08); } off(); await wait(.6);
      },
      // 听潮：大浪从左边压过来，把敌人整个盖住
      async tide(x, F) {
        const { L, T, H } = x, c = cen(T), W = App.W; L.forEach(a => pose(a)); K.tween(S.dim, { a: .5, r: .02, g: .09, b: .26 }, .25); Snd.play('water', { vol: .9, rate: .8 }); const D = 1.0, t0 = S.Clock.t; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) add({ cell: cell('q_xsplash'), x: 0, y: 0, l: D + .35, dl: j * .09, s0: 560 + i * 60, s1: 620 + i * 60, k: .12, a: .95 - j * .2, z: j === 0 ? 1 : 0, fin: .05, fout: .75, path(p, k) { const e = Math.min(1, p.t / D), v = e * e * (3 - 2 * e); p.x = -500 - i * 130 + (c.x + 560 + 200) * v; p.y = 860 - i * 60 - j * 40 - Math.sin(v * Math.PI * .8) * 150 + Math.sin(p.t * 9 + i) * 16; } }); const off = every(.03, () => { const k = Math.min(1, (S.Clock.t - t0) / D), v = k * k * (3 - 2 * k), X = -400 + (c.x + 700) * v; bits(X, 560, 3, 520, F, { w: 120, h: 240, up: 200, g: 900 }); S.burst(N(3), () => ({ raw: 1, cell: cell('q_puff'), x: X + R(-200, 60), y: R(420, 900), vx: 500, l: .5, s0: 120, s1: 340, c: '#e8fbff', k: .3, a: .5, r: R(0, 6) })); S.shake(9); }); await wait(D * .8);
        Snd.play('hit_ult', { vol: .9, rate: .75 }); S.stop(.08); S.quake(56); T.forEach(t => { K.tween(t, { ox: t.hx + 60 }, .12, E.out).then(() => K.tween(t, { ox: t.hx }, .4, E.io)); }); for (const t of T) { const q = mid(t); grow('q_xsplash', t.x, t.y + 40, t.h * 1.4 + 160, .9); hitf(q.x, q.y, 1.15, F, t.y); x.hit(t); await wait(.07); } off(); await wait(.2); for (const t of H) { const q = mid(t); own('q_disc', q.x, q.y, t.h * 1.5, .7, { c: F.c[1], k: .6, from: .7 }); x.hit(t); await wait(.05); } await wait(.4);
      },
      // 夜行三影：全黑，只看见刀光一道接一道
      async night(x, F) {
        const { L } = x; K.tween(S.dim, { a: .95, r: .02, g: .01, b: .05 }, .15); L.forEach(a => { bits(mid(a).x, mid(a).y, 8, 300, { ...F, b: 'glow' }); K.tween(a, { vis: 0 }, .12); }); Snd.play('dark', { vol: .7 }); await wait(.3);
        await x.run(.095, (s, go) => { const t = s.t, q = mid(t), a = s.a, sd = s.i % 2 ? -1 : 1, X = q.x + R(-50, 50), Y = q.y + R(-70, 60), r = R(-1.1, 1.1); a.top = 1; a.ox = q.x - sd * 240 - a.x; a.dy = t.y - a.y; a.vis = .9; a.ghost && a.ghost(.26, F.c[1], .8); anim(a, 's1', { mix: .02, rate: 1.7 }); K.tween(a, { ox: q.x + sd * 260 - a.x, vis: 0 }, .16, E.io); for (const [w, c] of [[.06, F.c[0]], [.16, F.c[1 + s.i % 2]]]) add({ cell: 'spark', x: X, y: Y, l: .34, s0: 760, s1: 1080, sy: w * 3, r, c, k: 1, a: 1, ease: E.out4, fin: .02, fout: .4 }); own('q_arc', X, Y, 560, .3, { c: F.c[1], k: .9, r: r + (sd > 0 ? 0 : Math.PI), vr: 4 * sd, from: .7 }); wait(.04).then(() => { bits(X, Y, 6, 520, { ...F, b: 'glow' }); Snd.play(s.i % 3 ? 'swing' : 'hit_big', { vol: .5, rate: 1 + s.i * .03 }); S.shake(11); S.stop(.012); go(); }); }); await wait(.2);
        const q = cen(x.T); Snd.play('hit_ult', { vol: .9 }); S.stop(.1); S.quake(44); own('q_xdark', q.x, q.y, 1300, .9, { k: .4 }); ring(q.x, q.y, 1100, F.c); bits(q.x, q.y, 24, 900, { ...F, b: 'glow' }); await wait(.5);
      },
      // 没有单独写的：一次全体爆发
      async storm(x, F) { const { L, T } = x, c = cen(T); L.forEach(a => pose(a)); await wait(.4); Snd.play('hit_ult', { vol: 1 }); S.quake(60); if (F.big) own(F.big, c.x, c.y, 1800, 1); hitf(c.x, c.y, 2, F, c.g); T.forEach(t => x.hit(t)); await wait(.7); },
    };
    /* ---------- 一次合击从头到尾 ---------- */
    async function play(e, tail) {
      const d = e.d, F = FX[d.id] || FX.vow, L = e.M.map(act), seen = (Save.d.seen.bond || (Save.d.seen.bond = {})), can = !!seen[d.id], big = d.big && window.BondVow; if (o.over()) return;
      // 事件按打在谁身上分好；连打的按每一下分
      const by = new Map(), shots = [], once = new Set(); let cur = null; for (const v of tail) { if (v.t === 'shot') { shots.push(cur = { t: act(v.T[0]), a: act(v.by) || L[0], i: v.i, ev: [] }); continue; } if (cur && v.u && v.u.side) { const q = v.t === 'st' && v.u.id + v.u.i + v.k; if (q) { if (once.has(q)) continue; once.add(q); } cur.ev.push(v); continue; } if (v.t === 'heal' && !v.d) continue; const k = v.u || e.u; if (!by.has(k)) by.set(k, []); by.get(k).push(v); }
      const done = t => { const q = by.get(t.u); if (!q) return; by.delete(t.u); q.forEach(apply); }, foes = e.T.filter(u => u.side).map(act).filter(Boolean), allies = [...o.A().values()].filter(a => !a.u.side && (!a.dying || by.has(a.u)) && a.vis > -1), team = allies.filter(a => by.has(a.u));
      const x = { d, L, film: () => film(d), T: foes, H: team.length ? team : L, all: allies, shots, hit(t, part) { if (part === 0) { const q = by.get(t.u) || [], i = q.findIndex(v => v.t === 'hit'); if (i >= 0) { apply(q[i]); q.splice(i, 1); } return; } done(t); },
        async run(gap, f) { let n = shots.length; const all = new Promise(r => { if (!n) r(); shots.forEach((s, i) => wait(i * gap).then(() => { let ok = 0; const go = () => { if (ok) return; ok = 1; s.ev.forEach(apply); s.ev = []; if (!--n) r(); }; try { f(s, go); } catch (err) { console.error(err); go(); } })); }); await Promise.race([all, wait(n * gap + 1.2)]); } };
      if (!foes.length && e.foe) x.T = live().filter(a => a.u.side && !a.dying);
      const fast = () => { turbo = 1; K.speed = 16; wipe(); add({ cell: 'solid', x: App.W / 2, y: 540, l: 12, s0: 4800, s1: 4800, c: '#ffffff', k: 0, a: .92, z: 4, fin: .06, fout: .8 }); }, off = tap(can, fast); let cut = null;
      if (can && !o.quit()) { const n = el('<i class="bx-skip">点一下跳过</i>'); nums().appendChild(n); setTimeout(() => n.remove(), 1800); }
      if (K.speed !== 0 && !o.quit()) K.speed = own1(); await Promise.all(L.map(a => a.back)); L.forEach(a => { a.hx = 0; });
      try { if (big) await window.BondVow.play({ ...x, e, F, api: o, t: tools, fast: () => turbo }); else { if (hasFilm(d)) { await lead(L, F); cut = await film(d) ? () => { } : null; } if (o.over()) return; if (!cut) cut = await intro(d, e.M, F); if (o.over()) return; cut(); await wait(.12); await Promise.race([(ACT[F.act] || ACT.storm)(x, F).catch(err => console.error('合击演出出错', d.id, err)), wait(7)]); } }
      catch (err) { console.error('合击演出出错', d.id, err); }
      if (o.over()) return; off(); wipe(); free();
      // 没轮到的结算全部补上，绝不漏
      for (const q of by.values()) q.forEach(apply); for (const s of shots) { s.ev.forEach(apply); s.ev = []; } by.clear();
      if (turbo) for (const p of S.P) if (p.z === 4) { p.fout = 0; p.l = Math.min(p.l, p.t + .3); } turbo = 0; if (K.speed !== 0 && !o.quit()) K.speed = o.speed();
      back(L); K.tween(S.dim, { a: 0 }, .3); camBack(.3); hud(1); if (!seen[d.id]) { seen[d.id] = 1; Save.put(); } await wait(.22);
    }
    /* ---------- 开战对白 ----------
       同一组说过以后，隔 8 场才再说一次。几组都凑齐时先说人多的 */
    async function open(L) {
      cnt++; const q = L.filter(b => said[b.d.id] == null || cnt - said[b.d.id] >= 8).sort((a, b) => (b.d.big || 0) - (a.d.big || 0) || b.M.length - a.M.length)[0]; if (!q || o.over() || o.quit()) return false; said[q.d.id] = cnt; let go = 1, wake = null; const off = tap(1, () => { go = 0; if (wake) wake(); });
      for (const [id, s] of q.d.open) { const u = q.M.find(m => m.id === id); if (!go || o.over() || o.quit() || !u) break; const n = o.bubble(u, s), a = act(u); if (a && !a.dying) { a.ol = .8; a.oc = [1, .92, .6]; } await Promise.race([wait((K.speed > 1.5 ? 1 : 1.35) * Math.max(.3, K.speed)), new Promise(r => { wake = r; })]); if (a) a.ol = 0; if (n) n.remove(); } off(); return true;
    }
    const tools = { add, own, grow, ring, bits, pillar, seal, hitf, flash, cen, cam, camBack, every, hud, text, wipe, pose, bake, free, cell, N, E, R, pick, TAU, S, K, wait, mid, act, num, live, til, FX };
    if (window.BondVow && root() && Save.d.team && Bond.of(Save.d.team).some(q => q.big)) window.BondVow.ready();
    return { play, open, free() { gone = 1; unreel(); for (const k in films) unreel(films[k]); wipe(); free(); delete S.on.bondfx; if (window.BondVow) window.BondVow.free(); } };
  }
  const said = {}; let cnt = 0;
  return { make, FX, CUT, bake, KEYS };
})();
window.BondFx = BondFx;

/* ================= 天穹三誓（瑾虹 + 龙幽 + 灵羽）=================
   一 心跳：天黑，音乐停，三道光从脚下冲上天
   二 三誓：灵羽身后圣树女神升起，龙幽身后巨龙张翼，瑾虹举起虹盾，一人一句
   三 合体：三人同框；圣树的光缠住巨龙，巨龙化成七彩飞进剑里，天裂开，贯穿天地的虹光巨剑
   四 一剑：静止半秒，劈下，白光、碎地、七彩冲击波
   五 收剑：羽毛和花瓣飘落，三人背对敌人，最后才跳出伤害数字
   用的都是三位幻彩自己的特效图，战斗开始时就在内存里了；另外只多两张：裂开的天（pack/bd_fx.js 的 bv_sky）、三人同框（pack/bd_vow.js 的 bd_vow，没有就用三张立绘拼）。
   放完、跳过、中途退出，都会把多出来的贴图和龙皇的画布马上删掉 */
const BondVow = (() => {
  'use strict';
  const S = Stage, E = S.E, TAU = Math.PI * 2, CO = ['#ff6f91', '#ffb35c', '#ffe66d', '#7dffa8', '#6fd8ff', '#8f9bff', '#d58bff'], TX = ['bxv', 'bxs'];
  S.sheet('bxshield', '_aegis', 1);   // 引擎自带的水晶盾，另起一个名字：原来的名字被瑾虹自己的盾占了
  let V = null, pins = [], duck = 0;
  const has = k => (window.PACK || {})[k] || Pack.u[k];
  // 战斗开始时先把两张图的文件取来；没有就算了
  const ready = () => { for (const n of ['bd_fx']) Pack.load(n).catch(() => { }); };
  // 图先缩到够用的大小再交给显卡，手机上小得多。用完就删
  async function big(key, name, W, bg) { if (!has(name)) return 0; try { const im = await Pack.img(name), z = Math.min(1, W / im.naturalWidth), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * z); c.height = Math.round(im.naturalHeight * z); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); S.upload(key, c); if (!bg) S.sheet(key, key, 1); S.tex[key].img = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }); const r = c.width / c.height; c.width = c.height = 0; return r; } catch (e) { return 0; } }
  const mute = v => { duck = v; if (!Snd.ctx || !Snd.gm) return; if (v) Snd.gm.gain.setTargetAtTime(0, Snd.ctx.currentTime, .06); else Snd.vol(); };   // 音乐只是压到没声，不重新载入
  const free = () => { for (const p of pins) p.l = 0; pins = []; if (V) { S.remove(V); try { V.free(); } catch (e) { } V = null; } for (const k of TX) S.drop(k); if (duck) mute(0); };
  async function play(x) {
    const { t, api: o, F } = x, { add, own, grow, ring, bits, pillar, flash, cen, cam, camBack, every, hud, text, wipe, bake, free: freeP, cell, N, R, pick, K, wait, act } = t, W = App.W, VH = S.VH, top = 540 - VH / 2, U = VH / 1080, KN = x.L[0], LY = x.L[1], LU = x.L[2], three = [KN, LY, LU], all = t.live(), rest = all.filter(a => !three.includes(a)), T = x.T, BG = S.bg.b, til = t.til();
    const st0 = all.map(a => [a, { h: a.h, w: a.w, top: a.top, face: a.face }]), stops = [], ev = (d, f) => { const s = every(d, f); stops.push(s); return s; }, dead = () => o.over();
    const pin = (q, f) => { const p = add({ x: 0, y: 0, l: 40, fin: 0, fout: .999, s0: 1, s1: 1, k: .05, a: 0, ...q, path(p) { let v = 1; if (p.off != null) { v = Math.max(0, 1 - (p.t - p.off) / p.od); if (v <= 0) { p.l = 0; return; } } f(p, p.t); p.a *= v; } }); if (p) pins.push(p); return p; }, off = (L, d = .3) => [L].flat(9).forEach(p => { if (p && p.off == null) { p.off = p.t; p.od = d; } });
    const solid = (c, a, l, u = {}) => add({ cell: 'solid', x: W / 2, y: 540, l, s0: 4800, s1: 4800, c, k: 0, a, z: 4, fin: .04, fout: .2, ...u }), dim = (a, r, g, b) => Object.assign(S.dim, { a, r, g, b }), show = L => all.forEach(a => { a.vis = L.includes(a) ? 1 : 0; });
    const feathers = (x0, y0, n, v, u = {}) => S.burst(N(n), i => ({ raw: 1, cell: cell(i % 3 === 2 ? 'lu_feather' : 'k_xfeather'), x: x0 + R(-1, 1) * (u.w || 40), y: y0 + R(-1, 1) * (u.h || 40), vx: R(-1, 1) * v, vy: R(-1, .3) * v - (u.up || 0), g: u.g ?? 140, dr: 1.4, wob: R(1, 6), l: R(1.1, 2.2) * (u.l || 1), s0: R(60, 130) * (u.z || 1), s1: 44, st: .3, r: R(0, 6), vr: R(-3, 3), k: .15, a: 1, fin: .05, fout: .6, z: u.zo ?? (i % 2) }));
    const petals = (x0, y0, n, v, u = {}) => S.burst(N(n), i => ({ raw: 1, cell: cell(i % 4 ? 'petal' : 'lu_flower'), x: x0 + R(-1, 1) * (u.w || 40), y: y0 + R(-1, 1) * (u.h || 40), vx: R(-1, 1) * v, vy: R(-1, .4) * v - (u.up || 0), g: u.g ?? 60, dr: 1.2, wob: R(1, 6), l: R(1.1, 2.1), s0: R(22, 46), s1: 12, r: R(0, 6), vr: R(-4, 4), c: pick(['#ffd8ea', '#fff6df', '#ffb8d6']), k: .2, a: 1, fin: .06, fout: .6, z: u.zo ?? 1 }));
    const thunder = (v = .9, r = .5) => { Snd.play('hit_ult', { vol: v, rate: r }); Snd.play('wave', { vol: v * .6, rate: .5 }); };
    // 剑：图上剑尖朝下，th 是剑尖指的方向，(x, y) 是握剑的手
    const blade = (p, x0, y0, th, L) => { p.s0 = p.s1 = L; p.x = x0 + Math.cos(th) * L * .43; p.y = y0 + Math.sin(th) * L * .43; p.r = th - Math.PI / 2; };
    // 龙皇：没建过就建一个，放完由 free 删
    const dragon = x0 => { if (V) return V; if (!Crimson.ready('lyd')) return null; V = new Crimson.Actor({ u: { id: 'lyd', side: 0, st: {} }, x: x0, y: 1100, h: 1100 * U, tex: '_atlas' }, 'lyd'); S.actors.push(V); return V; };
    let veil = null, words = null; const lite = S.lite ? .6 : 1;
    const say = (u, s, side) => { const k = s.indexOf('，'), a = k > 0 ? s.slice(0, k) : u.n, b = k > 0 ? s.slice(k + 1) : s; words = text(`<div class="bx bx-vow bx-${side}" style="--a:${G.EL[u.el].c};--b:${G.EL[u.el].d}"><small>${u.n}</small><em>${a}</em><b>${b.split(/(?<=[，。！])/).filter(Boolean).map((q, i) => `<i style="--i:${i}">${q}</i>`).join('')}</b></div>`); };
    try {
      /* ---------- 一 心跳 ---------- */
      const sky = big('bxs', 'bv_sky', S.lite ? 1152 : 1920, 1), art = big('bxv', 'bd_vow', S.lite ? 1200 : 1920);
      hud(0); mute(1); K.tween(S.dim, { a: 1, r: .008, g: .008, b: .025 }, .16); rest.forEach(a => K.tween(a, { vis: 0 }, .14)); three.forEach((a, i) => { a.lit = 1; a.top = 1; a.hx = 0; K.tween(a, { ox: W / 2 + [0, -330, 330][i] - a.x, dy: [830, 880, 880][i] - a.y }, .3, E.io); });
      const beat = r => { Snd.play('hit_big', { vol: 1, rate: r }); add({ cell: 'glow', x: W / 2, y: 700, l: .45, s0: 500, s1: 1500, c: '#b01838', a: .55, z: 0, fin: .1, fout: .2 }); add({ cell: cell('q_shock'), x: W / 2, y: 760, l: .5, s0: 200, s1: 1700, sy: til, c: '#ff5a78', k: .8, a: .5, z: 0, ease: E.out }); K.tween(S.cam, { z: 1.045 }, .05, E.out).then(() => K.tween(S.cam, { z: 1 }, .22, E.io)); S.shake(10); };
      await wait(.1); beat(.42); await wait(.15); beat(.36); await wait(.26); beat(.42); await wait(.12); beat(.36); await wait(.1); if (dead()) return;
      const LC = ['#ffdf8a', '#ff4a3a', '#7dffa0'], shake1 = ev(.04, () => S.shake(16)); three.forEach((a, i) => { const x0 = a.x + a.ox, y0 = a.y + a.dy; for (const [w, c, k] of [[420, LC[i], .8], [150, '#ffffff', 1]]) add({ cell: cell('q_beam'), x: x0, y: y0 - VH * .75, l: .75, s0: VH * 1.7, s1: VH * 1.9, st: w / (VH * 1.8), c, k, a: 1, z: 1, fin: .08, fout: .6, dl: i * .04, path(p, q) { p.st = w / (VH * 1.8) * Math.min(1, q * 9) * (1 + .08 * Math.sin(p.t * 50)); } }); own(['k_xhalo', 'ly_circle', 'lu_circle'][i], x0, y0, 620, .8, { sy: til, z: 0, vr: 2, k: .6 }); bits(x0, y0 - 40, 16, 420, { ...F, c: [LC[i], '#ffffff', LC[i]], b: 'star' }, { up: 700, g: -500 }); }); three.forEach(a => t.pose(a)); thunder(.9, .7); Snd.play('ult_go', { vol: 1, rate: .8 }); await wait(.38); shake1();
      /* ---------- 二 三誓 ---------- */
      const sk = VH * .26, H = VH + 90, pw = W * .5 + sk * .5 + 40, side = { R: { x: W - pw / 2 + 40, P: [[sk, 0], [pw, 0], [pw, H], [0, H]], f: [pw * (VH > 1240 ? .37 : .56), H * .34, Math.min(pw * .62, H * .56)], d: 1 }   /* 高屏上让开右上角的按钮 */, L: { x: pw / 2 - 40, P: [[0, 0], [pw, 0], [pw - sk, H], [0, H]], f: [pw * .43, H * .34, Math.min(pw * .62, H * .56)], d: -1 } };
      const SET = [[LU, 'R', 'bx0'], [LY, 'L', 'bx1'], [KN, 'R', 'bx2']], cry = u => x.d.cry[x.d.m.indexOf(u.id)], ready1 = i => bake(SET[i][2], SET[i][0].u.id, pw, H, side[SET[i][1]].P, side[SET[i][1]].f).catch(e => console.error(e));
      const filmed = await x.film(); if (dead()) return; let next = filmed ? null : ready1(0);   // 有过场动画：三誓和三人同框都在动画里
      // 立绘从一边劈进来，慢慢往里推；对面留给身后的法相
      const panel = (key, d) => { const q = { v: 1 }; const p = S.tex[key] ? pin({ cell: key, z: 3, k: 0, s0: H, s1: H, st: pw / H }, (p, u) => { p.x = d.x + d.d * (q.v * W * .75 - Math.min(1, u) * 22); p.y = 540; p.a = 1; }) : null; K.tween(q, { v: 0 }, .13, E.out).then(() => { S.shake(34); }); return p; };
      const cut = () => { solid('#ffffff', 1, .2, { fin: .01, fout: .1 }); add({ cell: 'spark', x: W / 2, y: 540, l: .3, s0: W * 1.5, s1: W * 2, sy: .1, r: -.62, c: '#ffffff', k: 1, a: 1, z: 4, fout: .3 }); };
      const scene = async (i, bg, d, fn) => {
        await next; if (dead()) return; const [a, sd, key] = SET[i], q = side[sd]; if (i < 2) next = ready1(i + 1); cut(); show([]); S.setBg(S.tex[bg] ? bg : BG, .01); dim(...d); S.cam.z = 1.14; camBack(1.1); const cx = sd === 'R' ? W * .26 : W * .74, L = fn(cx); thunder(1, .62 + i * .06); Snd.play('swing_big', { vol: .9, rate: .8 }); const p = panel(key, q); say(a.u, cry(a.u), sd === 'R' ? 'l' : 'r'); await wait(1.08); if (p) p.l = 0; S.drop(key); off(L, .05);
      };
      if (!filmed) {
      // 灵羽：圣树秘境，根须破土，女神升起
      const GOD = { wingL: [-507.67, -10.67, 674, 998.67], wingR: [478.67, -12.33, 738.67, 996.67], body: [44.67, 11, 1044, 1183.33], arm: [-367.33, -3, 302.67, 1147.33] };
      await scene(0, 'lu_sky', [.16, .02, .1, .05], cx => {
        const v = { y: 260, w: -.32 }, Z = .74 * U; K.tween(v, { y: 0 }, .5, E.out4); K.tween(v, { w: .04 }, .55, E.back); Snd.play('heal', { vol: .8, rate: .7 }); Snd.play('star', { vol: .7 }); own('lu_bloom', cx, 420, 1900 * U, .8, { z: 0, vr: .3, k: .3, a: .55 }); const L = [pin({ cell: cell('lu_circle'), z: 0, k: .7 }, (p, q) => { p.x = cx; p.y = 330; p.s0 = p.s1 = 940 * U * Math.min(1, .3 + q * 3); p.r = q * .5; p.a = .8; })];
        for (const n of ['wingL', 'wingR', 'body', 'arm']) if (S.tex['lg_' + n]) for (const j of [0, 1]) { const [dx, dy, w, h] = GOD[n], s = n === 'wingL' ? 1 : n === 'wingR' ? -1 : 0; L.push(pin({ cell: 'lg_' + n, z: 0, k: j ? 1 : .05 }, (p, q) => { const r = s * (v.w + Math.sin(q * 3) * .03), px = s ? -s * 140 : 0, ex = dx - px, c = Math.cos(r), sn = Math.sin(r); p.x = cx + (px + ex * c - dy * sn) * Z; p.y = 520 + v.y + (ex * sn + dy * c) * Z; p.r = r; p.s0 = p.s1 = h * Z; p.st = w / h; p.a = j ? Math.max(0, .75 - q * 1.6) : 1; })); }
        for (let i = 0; i < N(9); i++) { const X = cx + (i - 4) * 130 + R(-30, 30); grow('q_xvine', X, 1010 + R(-20, 30), R(260, 460) * U, 1.2, { dl: i % 5 * .04, z: i % 2, k: .3 }); pillar(X, 1040, 90, R(500, 1100), i % 2 ? '#7dffa0' : '#ffe89a', { l: .8, z: 0, dl: i * .02, a: .6 }); } petals(cx, 560, 34, 900, { up: 200, w: 260, h: 200 }); S.burst(N(16), i => ({ raw: 1, cell: cell('lu_fly'), x: cx + R(-420, 420), y: R(300, 900), vx: R(-60, 60), vy: -R(90, 260), wob: R(3, 9), l: R(.8, 1.4), s0: R(40, 80), s1: 24, st: 1.2, k: .3, a: 1, path: null })); S.quake(46); return L;
      }); if (dead()) return;
      // 龙幽：天幕裂红，巨龙张翼
      await scene(1, 'ly_sky', [.1, .14, .01, .03], cx => {
        Snd.play('roar', { vol: 1, rate: .74 }); Snd.play('fire', { vol: .8, rate: .8 }); const L = [pin({ cell: cell('ly_ring'), z: 0, k: .6 }, (p, q) => { p.x = cx; p.y = 430; p.s0 = p.s1 = 1180 * U * (.4 + .6 * E.out4(Math.min(1, q / .4))); p.r = q * .7; p.a = .95; })];
        if (dragon(cx)) { const vh = 1180 * U; Object.assign(V, { w: vh * V.d.asp, vis: 1, flash: .92, fc: [.9, .1, .04], keep: 1, lit: 1, ol: 1, oc: [1, .3, .1], top: -1, noShadow: 1, face: -1 }); V.play('awake', { mix: 0, next: 'idle', rate: 1.25 }); K.tween(V, { flash: 0 }, .3, E.out); }
        for (let i = 0; i < N(18); i++) add({ cell: cell('ly_flame'), x: cx + R(-520, 520), y: 1010 + R(-20, 40), vy: -R(80, 260), l: R(.5, 1), s0: R(260, 460), s1: 120, st: .55 * pick([-1, 1]), k: .35, a: .95, fin: .1, fout: .4, dl: R(0, .4), z: i % 2 }); S.burst(N(40), () => ({ raw: 1, cell: 'glow', x: cx + R(-600, 600), y: 1080, vx: R(-80, 80), vy: -R(300, 900), l: R(.6, 1.2), s0: R(10, 30), s1: 0, c: pick(['#ffc65a', '#ff5a2a', '#ff2a1a']), a: 1, wob: R(1, 6), dl: R(0, .4) })); wait(.3).then(() => { for (let i = 0; i < 4; i++) ring(cx, 420, 1300, ['#ffd0a0', '#ff5a30', '#c81a10'], { dl: i * .08, a: .7 }); S.quake(60); }); S.quake(50); return L;
      }); if (V) V.vis = 0; if (dead()) return;
      // 瑾虹：王庭，虹盾从天而降，女武神在盾后睁眼
      await scene(2, 'k_xcourt', [.62, .05, .035, .16], cx => {
        Snd.play('shield', { vol: 1, rate: .7 }); Snd.play('ice', { vol: .5 }); const g = { v: 0 }; K.tween(g, { v: 1 }, .22, E.back); const L = [pin({ cell: cell('k_xhalo'), z: 0, k: .55 }, (p, q) => { p.x = cx; p.y = 400; p.s0 = p.s1 = 1150 * U * (.5 + .5 * g.v); p.r = q * .4; p.a = .7; }), pin({ cell: cell('k_xqueen'), z: 0, k: .04, st: 1.5 }, (p, q) => { p.x = cx; p.y = 420 + (1 - Math.min(1, q * 2)) * 120; p.s0 = p.s1 = 980 * U; p.a = Math.min(1, q * 3); }), pin({ cell: 'glow', z: 1, k: 0, c: S.rgb('#140c34') }, (p, q) => { p.x = cx; p.y = 600; p.s0 = p.s1 = 1500 * U; p.a = .8 * Math.min(1, q * 6); })];
        for (const j of [0, 1]) L.push(pin({ cell: 'bxshield', z: 1, k: j ? .9 : 0 }, (p, q) => { p.x = cx; p.y = 560 - (1 - g.v) * 800; p.s0 = p.s1 = 900 * U * (j ? 1.05 : 1); p.a = j ? .05 + .05 * Math.sin(q * 9) : 1; p.r = (1 - g.v) * .5; })); wait(.16).then(() => { S.quake(66); S.stop(.05); Snd.play('hit_ult', { vol: .9, rate: .9 }); own('k_xnova', cx, 560, 1900 * U, .5, { k: .05, z: 0, a: .6 }); CO.forEach((c, i) => add({ cell: cell('q_beam'), x: cx, y: 640, l: .7, s0: 2400, s1: 2700, st: .07, r: (i - 3) * .22, c, k: .85, a: .5, z: 0, fin: .08, fout: .4, dl: Math.abs(i - 3) * .03 })); ring(cx, 640, 1200, ['#ffffff', '#ffe08a', '#c8a8ff']); feathers(cx, 620, 26, 1100, { up: 200 }); }); return L;
      }); }
      freeP(); wipe(); if (dead()) return;
      /* ---------- 三 合体 ---------- */
      const ar = await art, sr = await sky; if (dead()) return; const title = s => { words = text(`<div class="bx bx-vow bx-t"><b>${[...x.d.n].map((q, i) => `<i style="--i:${i}" data-t="${q}">${q}</i>`).join('')}</b></div>`); }; cut(); show([]); S.setBg(sr ? 'bxs' : S.tex.ly_sky ? 'ly_sky' : BG, .01); dim(sr ? .0 : .3, .05, .03, .12);
      if (!filmed) {
      if (ar) { const z0 = Math.max(H * ar, W * 1.02) / ar; pin({ cell: 'bxv', z: 3, k: 0, st: ar }, (p, q) => { const k = E.out4(Math.min(1, q / .9)); p.s0 = p.s1 = z0 * (1.2 - .14 * k); p.x = W / 2; p.y = 540; p.a = 1; }); }
      else { const M = [LY, KN, LU], u = (W + sk) / 3; await Promise.all(M.map((a, i) => { const w = u + sk + (i === 1 ? 0 : 50); return bake('bx' + i, a.u.id, w, H, i ? [[sk, 0], [w, 0], [w - (i === 2 ? 0 : sk), H], [0, H]] : [[0, 0], [w, 0], [w - sk, H], [0, H]], [w * .51, H * .34, Math.min(u * .8, H * .46)]).then(() => { const q = { v: 1 }, X = i * u - sk - (i ? 0 : 50) + w / 2; pin({ cell: 'bx' + i, z: 3, k: 0, st: w / H }, p => { p.s0 = p.s1 = H; p.x = X; p.y = 540 + (i % 2 ? 1 : -1) * q.v * H; p.a = 1; }); K.tween(q, { v: 0 }, .14, E.out); }).catch(e => console.error(e)); })); }
      title(); thunder(1, .6); Snd.play('ult_go', { vol: 1, rate: .7 }); Snd.play('star', { vol: .9, rate: .7 }); S.quake(70); solid('#ffffff', .8, .3, { fin: .01, fout: .05 }); const glit = ev(.03, () => { S.burst(N(4), () => ({ raw: 1, cell: 'star', x: R(0, W), y: R(top, top + VH), vy: -R(60, 260), l: R(.4, .9), s0: R(16, 60), s1: 4, c: pick(CO), k: 1, a: .95, tw: R(6, 14), z: 4 })); }); wait(.2).then(() => { S.shake(30); own('q_flare', W / 2, 640, 2600, .6, { c: '#fff0c0', k: 1, z: 4 }); }); await wait(.86); glit(); if (dead()) return; }
      // 圣树的光缠住巨龙，巨龙化成七彩，飞进剑里
      cut(); wipe(); for (const p of pins) if (p.z === 3) p.l = 0; S.drop('bxv'); freeP(); const CX = W * .5, HY = 905, sc = .82; three.forEach((a, i) => { const [, s0] = st0.find(q => q[0] === a); a.h = s0.h * sc; a.w = s0.w * sc; a.ox = CX + [0, -230, 215][i] - a.x; a.dy = HY + [0, 46, 46][i] - a.y; a.oy = 0; a.ol = .9; a.oc = [1, .95, .7]; }); show(three); veil = S.veil(); S.mist('#8f8ad8', '#e8c8ff', .8); if (KN.kn) KN.play('sky', { hold: 1, mix: .06 }); t.pose(LY, 'omen'); t.pose(LU, 'pray'); const tip = () => KN.kn && KN.blade ? KN.blade(.9) : [CX, HY - KN.h];
      const rum = ev(.04, () => S.shake(13)); Snd.play('energy', { vol: 1, rate: .6 }); Snd.play('ult_charge', { vol: .9, rate: .7 }); if (!filmed && dragon(CX)) { const vh = 1060 * U; Object.assign(V, { x: CX, y: 960, h: vh, w: vh * V.d.asp, face: 1, vis: 1, flash: .15, fc: [1, 1, 1], ol: .9, oc: [.6, 1, .7], keep: 1, lit: 1, noShadow: 1, top: -1 }); V.play('roar', { mix: .05, next: 'idle', rate: 1.2 }); Snd.play('roar', { vol: .9, rate: .8 }); K.tween(V, { flash: .92 }, .42, E.in2); }
      if (!filmed) {   // 有过场动画：巨龙化剑也算在动画里，播完直接是巨剑和落剑
      const vines = [0, 1, 2, 3].map(i => pin({ cell: cell('q_xvine'), z: 1, k: .55 }, (p, q) => { const v = Math.max(0, Math.min(1, (q - i * .06) / .4)); p.x = CX; p.y = 960 - v * (190 + i * 200) * U; p.s0 = p.s1 = (1050 - i * 150) * U * E.out(v); p.sy = .34; p.r = q * 7 + i; p.a = Math.min(1, v * 3); }));
      for (let j = 0; j < 2; j++) for (let i = 0; i < N(30); i++) { const w0 = j * Math.PI + i * .16; add({ cell: i % 3 ? 'glow' : cell('lu_leaf'), x: CX, y: 1000, l: .62, dl: i * .009, s0: i % 3 ? 110 : 120, s1: 40, st: i % 3 ? 1 : .5, c: i % 2 ? '#7dffa0' : '#fff0a0', k: i % 3 ? 1 : .2, a: 1, fin: .1, fout: .8, path(p, k) { const y = 980 - k * 820 * U, r = 420 * U * (1 - k * .35); p.x = CX + Math.cos(w0 + k * 9) * r; p.y = y; p.z = Math.sin(w0 + k * 9) > 0 ? 1 : 0; p.r = k * 8; } }); } await wait(.46); if (dead()) return;
      off(vines, .18); if (V) K.tween(V, { vis: 0 }, .2); solid('#ffffff', .5, .22, { z: 1 }); ring(CX, 470, 1500, ['#ffffff', '#ffe08a', '#c8a8ff']); Snd.play('hit_ult', { vol: .8, rate: 1.1 }); for (let i = 0; i < N(76); i++) { const c = CO[i % 7], an = R(0, TAU), d = R(180, 640) * U, X = CX + Math.cos(an) * d * 1.3, Y = 470 + Math.sin(an) * d * .75, sw = R(-1, 1) * 340; add({ cell: i % 5 ? 'glow' : cell('k_xfeather'), x: X, y: Y, l: R(.34, .52), dl: i * .0035, s0: i % 5 ? R(80, 150) : 170, s1: 30, st: i % 5 ? 1 : .27, c: i % 5 ? c : '#ffffff', k: i % 5 ? 1 : .2, a: 1, fin: .08, fout: .92, path(p, k) { const [bx, by] = tip(), q = k * k * (3 - 2 * k); p.x = X + (bx - X) * q + sw * Math.sin(Math.PI * k); p.y = Y + (by - Y) * q; p.r += .1; if (i % 5 && Math.random() < .5) add({ x: p.x, y: p.y, l: .22, s0: 30, s1: 2, c, a: .7 }); } }); } await wait(.3); }
      // 巨剑：从剑尖一直长到天上，三道誓约的光环套在剑上
      const B = { v: 0, th: -Math.PI / 2, L: 1090 * U, x: CX, y: HY - 90 }, SW = [0, 1].map(j => pin({ cell: S.tex.k_xsword ? 'xsword' : 'spark', st: .2857, k: j ? .92 : .05, z: 1 }, (p, q) => { const [bx, by] = B.go ? [B.x, B.y] : tip(); blade(p, bx, by + (B.go ? 0 : 60), B.th, B.L * (.12 + .88 * E.out4(Math.min(1, B.v))) * (j ? 1.02 : 1)); p.a = Math.min(1, B.v * 3) * (j ? .32 + .12 * Math.sin(q * 24) : 1); }));
      const shaft = [['#ffffff', .10, 1], ['#ffe9a8', .2, .8], ['#b48cff', .36, .5]].map(([c, w, a]) => pin({ cell: cell('q_beam'), z: 0, k: .9, c: S.rgb(c) }, (p, q) => { p.x = CX; p.y = 400; p.s0 = p.s1 = 2700 * U; p.st = w * B.v * (1 + .1 * Math.sin(q * 34)); p.a = a * B.v; })), halos = [['k_xhalo', 700, 0], ['lu_circle', 480, .08], ['ly_ring', 250, .16]].map(([k, y, dl], i) => pin({ cell: cell(k), z: 1, k: .6 }, (p, q) => { const v = Math.max(0, Math.min(1, (B.v - dl) * 2)); p.x = CX; p.y = 540 + (y - 540) * U; p.s0 = p.s1 = (760 - i * 90) * U * E.back(v); p.sy = .3; p.r = q * (i % 2 ? -3 : 3); p.a = v; }));
      Snd.play('ult_go', { vol: 1, rate: .6 }); thunder(1, .5); S.quake(88); K.tween(B, { v: 1 }, .34, E.out); CO.forEach((c, i) => add({ cell: cell('q_shock'), x: CX, y: HY, l: .6, s0: 200, s1: 2200 + i * 200, sy: til, c, k: .8, a: .8, z: 0, dl: i * .03, ease: E.out })); feathers(CX, 600, 40, 1300, { up: 200, w: 120, h: 400 }); const suck = ev(.02, () => { for (let i = 0; i < N(3); i++) { const y = R(top, 860), d = R(260, 900) * pick([-1, 1]); add({ cell: 'star', x: CX + d, y, vx: -d * 3.4, l: .28, s0: R(20, 54), s1: 4, c: pick(CO), k: 1, a: 1 }); } }); await wait(filmed ? .36 : .44); if (dead()) return;
      /* ---------- 四 一剑 ---------- */
      suck(); rum(); S.cam.sh = 0; const nT = T.length, X1 = W * .775, Y1 = 950, gap = Math.min(210, W * .5 / Math.max(1, nT)); T.forEach((a, i) => { const [, s0] = st0.find(q => q[0] === a), k = a.u.at && a.u.at.big ? .45 : .8; a.h = s0.h * k; a.w = s0.w * k; a.hx = a.ox = X1 + (i - (nT - 1) / 2) * gap - a.x; a.dy = Y1 + (nT > 1 ? [6, -56, 12][i % 3] : 0) - a.y; a.lit = 1; a.top = .5; a.vis = 1; }); K.tween(S.dim, { a: .62, r: .02, g: .015, b: .06 }, .08); add({ cell: 'glow', x: CX, y: 300, l: .6, s0: 900, s1: 1300, c: '#ffffff', a: .35, z: 0 });
      await wait(.05); S.stop(.5); await wait(.03);   // 静止半秒
      if (dead()) return; B.go = 1; B.x = CX; B.y = HY - 90; off(halos, .12); off(shaft, .1); if (KN.kn) KN.play('dive', { mix: .03 }); Snd.play('swing_big', { vol: 1, rate: .5 }); Snd.play('swing_big', { vol: 1, rate: .72 }); K.tween(B, { th: .06, L: 2700 * U }, .15, E.in2); for (let i = 1; i < 10; i++) wait(i * .015).then(() => { const th = B.th; add({ cell: S.tex.k_xsword ? 'xsword' : 'spark', x: 0, y: 0, l: .24, s0: 1, s1: 1, st: .2857, k: .9, a: .4, fin: .01, fout: .2, c: S.rgb(CO[i % 7]), path: p => blade(p, B.x, B.y, th, B.L) }); }); add({ cell: S.tex.k_xarc ? 'xarc' : cell('q_arc'), x: CX, y: HY - 90, l: .5, s0: 2600 * U, s1: 3600 * U, r: -.7, vr: 5, k: .3, a: 1, ease: E.out }); await wait(.15);
      // 先黑一瞬，只剩一道光；再整个白掉
      solid('#05030f', 1, .13, { fin: .01, fout: .7 }); for (const [y, c, w] of [[-16, '#ff7fd0', .1], [16, '#62d8ff', .1], [0, '#ffffff', .06]]) add({ cell: 'spark', x: W / 2, y: 830 + y, l: .3, s0: W * 1.7, s1: W * 2.2, sy: w, r: .03, c, k: 1, a: 1, z: 4, fin: .01, fout: .5 }); thunder(1, .45); S.stop(.12); await wait(.1);
      solid('#ffffff', 1, .44, { fin: .01, fout: .2 }); Snd.play('hit_ult', { vol: 1, rate: .6 }); Snd.play('hit_ult', { vol: 1, rate: .85 }); Snd.play('shield_break', { vol: .9, rate: .7 }); Snd.play('roar', { vol: .7, rate: .6 }); off(SW, .1); S.stop(.1); S.quake(130); dim(.06, .3, .22, .34); const cx = X1, cy = Y1 - 170;
      for (const [k, s, l, r, a, kk] of [['k_xnova', 2900, 1.3, 0, 1, .04], ['k_xnova2', 2400, 1.1, .8, .9, .08], ['ly_nova', 1700, .8, .4, .55, .3], ['lu_bloom', 1300, .8, .2, .35, .5]]) own(k, cx, cy, s * U, l, { r, a, k: kk, vr: .12, from: .16, fout: .35 }); CO.forEach((c, i) => { add({ cell: cell('q_shock'), x: cx, y: cy, l: .8 + i * .07, s0: 200, s1: 2000 + i * 460, c, k: .75, a: 1, ease: E.out, fin: .02, fout: .3, dl: i * .055, z: 1 }); add({ cell: cell('q_shock'), x: cx, y: Y1, l: .9, s0: 300, s1: 3000 + i * 300, sy: til, c, k: .75, a: .8, ease: E.out, dl: i * .05, z: 0 }); pillar(cx + (i - 3) * 250, Y1 + 40, 300, 1900, c, { l: 1.0, z: 0, dl: Math.abs(i - 3) * .05, a: .9 }); });
      for (let i = 0; i < 5; i++) add({ cell: cell('q_crack'), x: cx - 640 + i * 320, y: Y1 + 10, l: 1.8, s0: 420, s1: 1000, sy: til, r: R(0, 6), c: pick(['#fff0c0', '#ffd0f0', '#c0f0ff']), k: .8, a: 1, z: 0, ease: E.out4, fin: .01, fout: .6, dl: i * .02 }); for (let i = -4; i < 5; i++) grow('k_xspire', cx + i * 190, Y1 + 44 - Math.abs(i) * 8, (620 - Math.abs(i) * 80) * U, 1.4, { dl: Math.abs(i) * .035, z: i % 2 ? 0 : 1, r: i * .05 }); S.burst(N(70), i => ({ raw: 1, cell: i % 2 ? cell('q_xshard') : 'star', x: cx, y: cy, vx: R(-1, 1) * 2600, vy: R(-1, .3) * 2100, g: 900, dr: 1.1, l: R(.7, 1.5), s0: R(40, 110), s1: 10, st: i % 2 ? .43 : 1, r: R(0, 6), vr: R(-12, 12), c: pick(CO), k: i % 2 ? .4 : 1, a: 1, fout: .6 })); feathers(cx, cy, 40, 1700, { up: 300, z: 1.3 }); T.forEach(a => { a.flash = .92; a.fc = [1, 1, 1]; K.tween(a, { ox: a.hx + 90 }, .1, E.out).then(() => K.tween(a, { ox: a.hx }, .6, E.io)); }); const sh = ev(.05, () => S.shake(24)); await wait(.4); sh(); await wait(.32); if (dead()) return;
      /* ---------- 五 收剑 ---------- */
      solid('#fff6e4', 1, .62, { fin: .32, fout: .42 }); await wait(.21); tidy(); if (dead()) return; const at = [[.43, 740], [.33, 660], [.33, 850]]; three.forEach((a, i) => { a.vis = 1; a.lit = 1; a.top = 1; a.face = -1; a.ox = W * at[i][0] - a.x; a.dy = at[i][1] - a.y; a.hx = a.ox; if (a.kn) a.play('idle', { mix: 0 }); else if (a.sp) a.play('idle', { mix: 0 }); }); dim(.5, .12, .1, .24); K.tween(S.dim, { a: .22 }, .9); const fall = ev(.045, () => { feathers(R(0, W), top - 40, 1, 40, { g: 70, l: 1.3 }); petals(R(0, W), top - 30, 1, 50, { g: 90 }); }); Snd.play('star', { vol: .5, rate: .8 }); await wait(.46); if (dead()) return;
      Snd.play('hit_big', { vol: 1, rate: .6 }); S.quake(50); S.stop(.08); T.forEach(a => { const m = t.mid(a); own('k_xstar', m.x, m.y, 700, .5, { k: .5 }); own('k_xnova2', m.x, m.y, 760, .6, { k: .3, r: R(0, 6) }); ring(m.x, m.y, 620, ['#ffffff', '#ffe08a', '#c8a8ff'], { a: .7 }); x.hit(a); }); await wait(.2); for (const a of x.H) { pillar(a.x + a.ox, a.y + a.dy, 200, 1000, '#fff0b0', { z: 1, a: .6 }); x.hit(a); await wait(.05); } Snd.play('heal', { vol: .7 }); await wait(.36); fall();
    } finally { stops.forEach(s => s()); if (!dead()) { tidy(); three.forEach(a => { a.face = 1; a.hx = 0; if (!a.dying) K.tween(a, { ox: 0, dy: 0 }, .3, E.io); }); } wipe(); free(); }
    // 把场面还原成战斗的样子。正常放完、出错、跳过都走这里；重复叫没关系
    function tidy() {
      for (const p of pins) p.l = 0; pins = []; if (V) V.vis = 0; if (veil) { S.remove(veil); veil = null; } S.unmist(); if (S.bg.b !== BG) S.setBg(BG, .01); Object.assign(S.cam, { x: 0, y: 0, z: 1 });
      for (const [a, s] of st0) { a.h = s.h; a.w = s.w; a.top = s.top || 0; a.face = s.face; a.ol = 0; a.lit = 0; a.hx = 0; a.vis = a.dying ? 0 : 1; if (!a.dying && !three.includes(a)) { a.ox = 0; a.dy = 0; a.oy = 0; } } mute(0);
    }
  }
  return { play, free, ready, TX, get busy() { return !!V || pins.length > 0; } };
})();
window.BondVow = BondVow;
