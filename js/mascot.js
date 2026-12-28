/* 看板娘瑾虹（Spine 4.3）
   三层叠在一起：① idle 是 16 秒的长循环  ② 随机小动作只写偏移，叠在上面，不打断它  ③ 眨眼、视线、口型由程序实时算。
   点击她不会触发任何动作：hit / touch 只为兼容旧页面保留，永远返回 null。
   首页用到的入口：enter / leave / fit / lookAt / line */
const Mascot = {
  ready: false, on: false, auto: true, al: 1, x: 640, foot: 1420, sc: .56, look: [0, 0], lk: [0, 0], ey: [0, 0], t: 0, lt: 9, talk: 0, op: 0, busy: 0,
  dart: [0, 0], dto: [0, 0], nd: 1, nf: 4, last: '', said: {}, lp: null, trav: 0, pt: '', dn: -1e9,
  LINES: {
    hi: ['你来了。花园今天的风很舒服。', '欢迎回来，队伍已经整装待发。', '早就在等你了，今天去哪里？'],
    few: ['队伍还没满，先去招募几位伙伴吧。', '人手不够呢，打通关卡能拿到招募卷轴。'],
    idle: ['披风又被风吹乱了……没关系，好看就行。', '听说星庭的喷泉会实现愿望，你信吗？', '新来的伙伴，要不要去招募看看？', '剑每天都要擦，信任也是。', '这面盾会记住每一次守护。', '今天的光，落在盾上特别好看。'],
  },
  // 小动作和出现的权重
  BEATS: { b_wind: 1.1, b_sigh: 1, b_grip: .9, b_tilt: 1.2, b_shift: 1, b_flare: .8, b_side: 1, b_proud: .8 },
  CTL: ['look_ctrl', 'ctl_eyes', 'ctl_mood', 'ctl_mouth', 'ctl_brow', 'iris_R', 'iris_L', 'glint_R', 'glint_L'],
  async init() {
    const j = Pack.get('mascot.json'), g = Stage.gl; this.ctx = new spine.ManagedWebGLRenderingContext(g); this.rd = new spine.SceneRenderer(Stage.cv, this.ctx, false); const at = new spine.TextureAtlas(Pack.get('mascot.atlas'));
    // 贴图已经预乘过透明度，要告诉运行库，不然边缘会被再乘一次，出现灰边
    for (const p of at.pages) { const m = await Pack.img(p.name); const t = new spine.GLTexture(this.ctx, m, !!p.pma); p.setTexture(t); t.bind(); if (Stage.g2) { g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const x = g.getExtension('EXT_texture_filter_anisotropic'); if (x) g.texParameterf(g.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4); } }
    const sj = new spine.SkeletonJson(new spine.AtlasAttachmentLoader(at)), d = sj.readSkeletonData(j); this.sk = new spine.Skeleton(d); this.sk.setupPose(); this.st = new spine.AnimationState(new spine.AnimationStateData(d)); this.st.setAnimation(0, 'idle', true); this.B = {}; for (const n of this.CTL) { const b = this.sk.findBone(n); if (b) this.B[n] = { b, x: b.pose.x, y: b.pose.y }; } this.dur = {}; for (const a of d.animations) this.dur[a.name] = a.duration; for (let i = 0; i < 40; i++) this.step(1 / 60); this.ready = true;
  },
  /* ---- 首页用的入口 ---- */
  enter() { this.on = true; this.al = 1; this.nb = 1.1; this.nf = this.met ? 2 + Math.random() * 2 : .9; this.lp = null; this.trav = 0; },
  leave() { this.on = false; this.look = [0, 0]; this.talk = 0; this.lp = null; },
  // 站位：平时在画面左侧，"只看看板娘"时站到中间、拉远看全身。窗口很窄时再往左一点，免得盾牌被右侧按钮盖住。返回新站位
  fit(pure, anim) { const W = App.W, to = pure ? { x: W * .5, sc: .405, foot: 1050 } : { x: Math.max(424, Math.min(W * .335 - 20, W * .55 - 366)), sc: .565, foot: 1428 }; if (anim) Stage.Clock.tween(this, to, .5, Stage.E.io); else Object.assign(this, to); return to; },
  // 眼睛跟着鼠标走。只认连续的移动：点击、手指触摸都不会让她有任何反应
  lookAt(x, y) { const n = performance.now(), p = this.lp; if (this.pt === 'touch' || n - this.dn < 500) { this.lp = null; this.trav = 0; return; } this.lp = [x, y, n]; if (!p || n - p[2] > 260 || Math.hypot(x - p[0], y - p[1]) > 420) { this.trav = 0; return; } this.trav += Math.hypot(x - p[0], y - p[1]); if (this.trav < 16) return; const [hx, hy] = this.bone('head'); this.look = [Math.max(-1, Math.min(1, (x - hx) / 620)), Math.max(-1, Math.min(1, -(y - hy - 60) / 460))]; this.lt = 0; },
  hit() { return null; }, touch() { return null; },
  // 取一句台词（不和上一句重复），同时开始动嘴
  line(k) { const L = this.LINES[k] || this.LINES.idle; let i; do i = Math.floor(Math.random() * L.length); while (L.length > 1 && i === this.said[k]); this.said[k] = i; this.talk = .5 + L[i].length * .11; return L[i]; },
  /* ---- 眨眼 ----  c 闭眼、h 停留、o 睁眼的秒数，p 闭到多少（1 = 全闭），d 左右眼的时间差 */
  bl: null, nb: 1.4, eyeShut: 0,
  KIND: { full: { c: .078, h: .032, o: .205, p: 1 }, half: { c: .07, h: .012, o: .16, p: .6 }, slow: { c: .17, h: .1, o: .40, p: 1 }, quick: { c: .062, h: .016, o: .15, p: 1 } },
  blink(k, again) { this.bl = { ...this.KIND[k], t: 0, d: (Math.random() * 2 - 1) * .011, again }; },
  lid(t, b) { if (t <= 0) return 0; if (t < b.c) { const q = t / b.c; return b.p * q * q * (3 - 2 * q); } t -= b.c; if (t < b.h) return b.p; t -= b.h; if (t < b.o) return b.p * (.5 + .5 * Math.cos(Math.PI * Math.pow(t / b.o, .74))); t -= b.o; return t < .24 ? -.07 * b.p * Math.sin(Math.PI * t / .24) : 0; },     // 睁开后略微睁大一点再回落
  nextBlink() { const r = Math.random(); this.nb = r < .5 ? 1.5 + Math.random() * 1.7 : 2.6 + Math.random() * 2.9; },
  /* ---- 每一步 ---- */
  step(dt) {
    const s = this.sk, B = this.B, add = (n, x, y) => { if (!B[n]) return; const q = B[n].b.pose; q.x += x; q.y += y; }, ease = r => 1 - Math.exp(-dt * r); this.t += dt; const t = this.t; this.st.update(dt); s.setupPoseBones(); this.st.apply(s);      // 每帧先复位，叠加的偏移才不会越积越多
    // 先动眼睛，头慢一拍跟上；没有指针时也有很慢的、不重复的漂移
    for (const i of [0, 1]) { this.ey[i] += (this.look[i] - this.ey[i]) * ease(15); this.lk[i] += (this.look[i] - this.lk[i]) * ease(4.2); this.dart[i] += (this.dto[i] - this.dart[i]) * ease(42); }
    const wx = Math.sin(t * .37) * .6 + Math.sin(t * .61 + 1.3) * .4, wy = Math.sin(t * .43 + 2.1) * .6 + Math.sin(t * .71) * .4, L = this.lk, ex = (this.ey[0] - L[0]) * 2.6 + L[0] * 1.1 + this.dart[0], ey = (this.ey[1] - L[1]) * 1.5 + L[1] * .8 + this.dart[1]; add('iris_R', ex, ey); add('iris_L', ex, ey); add('glint_R', -.16 * ex + .22 * Math.sin(t * 2.3), -.12 * ey + .16 * Math.sin(t * 1.9)); add('glint_L', -.16 * ex + .22 * Math.sin(t * 2.3 + .4), -.12 * ey + .16 * Math.sin(t * 1.9 + .3));
    // 眨眼叠加在动画自己的眼皮上，眼皮也跟着视线上下
    const E = B.ctl_eyes, b = this.bl; let kr = 0, kl = 0; if (b) { b.t += dt; kr = this.lid(b.t, b); kl = this.lid(b.t - b.d, b); if (b.again && b.t > b.c + b.h + b.o * .66) { const a = b.again; this.bl = null; this.blink(a); } else if (b.t > b.c + b.h + b.o + .26) this.bl = null; }
    if (E) { const q = E.b.pose, f = -.045 * ey; let m = 0; for (const [c, k] of [['x', kr], ['y', kl]]) { let v = (q[c] - E[c]) / 100; v = v < .8 ? v + f : v; m = Math.max(m, v); v += (1 - v) * k; q[c] = E[c] + 100 * Math.max(-.3, Math.min(1, v)); } this.eyeShut = m; }
    const kk = Math.max(0, kr); add('look_ctrl', L[0] * 78 + wx * 7, L[1] * 78 + wy * 6 - 7 * kk);
    // 说话：几个不同步的波叠在一起，像在念句子
    if (this.talk > 0) { this.talk -= dt; const a = Math.max(0, .42 * Math.sin(t * 19.1) + .34 * Math.sin(t * 12.7 + 1) + .2 * Math.sin(t * 7.3 + 2)) * Math.min(1, this.talk * 5); this.op += (a * 62 - this.op) * ease(26); } else this.op *= 1 - ease(16); add('ctl_mouth', this.op, 0);
    s.update(dt); s.updateWorldTransform(spine.Physics.update);
  },
  // 叠加一个小动作；指针在动的时候幅度收小，免得和视线打架
  play(n) { if (!this.dur[n] || this.busy > 0) return false; const a = this.st.setAnimation(1, n, false); a.additive = true; a.mixDuration = 0; this.act = a; this.st.addEmptyAnimation(1, .15, 0); this.busy = this.dur[n]; this.last = n; return true; },
  pick() { const L = Object.entries(this.BEATS).filter(([n]) => n !== this.last && this.dur[n]); let r = Math.random() * L.reduce((a, q) => a + q[1], 0); for (const [n, w] of L) if ((r -= w) <= 0) return n; return L[0][0]; },
  frame(dt) {
    if (!this.on || !this.ready) return; dt = Math.min(dt, .1); this.lt += dt; if (this.busy > 0) this.busy -= dt; if (this.lt > 2.5) this.look = [0, 0]; if (this.act && this.busy > 0) { const w = 1 - .55 * Math.min(1, Math.hypot(...this.lk)); this.act.alpha += (w - this.act.alpha) * (1 - Math.exp(-dt * 5)); }
    if (this.auto) {
      if ((this.nb -= dt) <= 0) { if (!this.bl && this.eyeShut < .3) { const r = Math.random(); if (r < .15) this.blink('quick', 'full'); else if (r < .27) this.blink('half'); else if (r < .36) this.blink('slow'); else this.blink('full'); this.nextBlink(); } else this.nb = .5; }
      // 视线小跳动；跳得远时常常顺带眨一下
      if ((this.nd -= dt) <= 0) { const w = this.lt < 2 ? .35 : 1, p = this.dto; this.dto = Math.random() < .35 ? [0, 0] : [(Math.random() * 2 - 1) * 1.6 * w, (Math.random() * 2 - 1) * .65 * w]; this.nd = .45 + Math.random() * 1.9; if (Math.abs(this.dto[0] - p[0]) > 1.5 && this.nb > .6 && this.nb < 3 && Math.random() < .4) this.nb = .02; }
      if ((this.nf -= dt) <= 0) { const n = this.met ? this.pick() : 'b_tilt'; if (this.lt > 1.2 && this.play(n)) { this.met = 1; if (n === 'b_wind' && Fx.gust) Fx.gust(); this.nf = this.busy + 2 + Math.random() * 3.6; } else this.nf = 1.2; }
    }
    const n = Math.max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) this.step(dt / n);
  },
  // 画在背景和前景花瓣之间；和场景共用一个画布
  draw(cam) { if (!this.on || !this.ready || this.al <= .01) return; const g = Stage.gl, s = this.sk, r = this.rd, W = Stage.W, H = Stage.VH; s.scaleX = s.scaleY = this.sc; s.x = this.x + Stage.ox; s.y = H - (this.foot + (H - 1080) / 2); s.color && (s.color.a = this.al); r.camera.setViewport(W, H); r.camera.position.x = W / 2; r.camera.position.y = H / 2; r.camera.zoom = 1; s.updateWorldTransform(spine.Physics.pose); r.begin(); r.drawSkeleton(s); r.end(); g.disable(g.CULL_FACE); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.activeTexture(g.TEXTURE0); },
  bone(n) { const b = this.sk.findBone(n).appliedPose; return [b.worldX - Stage.ox, Stage.VH - b.worldY - (Stage.VH - 1080) / 2]; },
};
addEventListener('pointerdown', e => { Mascot.dn = performance.now(); Mascot.pt = e.pointerType; }, true); addEventListener('pointermove', e => { Mascot.pt = e.pointerType; }, true);
Stage.on.mascot = dt => Mascot.frame(dt); Stage.mid = cam => Mascot.draw(cam);
