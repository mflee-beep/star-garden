/* 大招里的法相：一张大图绑上骨骼。骨头、网格、权重在图包里（xqueen.rig、lg_god.rig），由 法相_加骨骼样板 的脚本生成。
   还是照原来的办法当“粒子”画，叠放顺序、两遍叠光、出场和收场都不变，只是画的时候用骨骼摆好的网格代替一整张方块。
   每根骨头是一个弹簧：翅根先动，中段、翼尖、羽毛一节比一节慢，到位后再荡一下 */
(() => {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, sin = Math.sin;
  const bin = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return T ? new T(u.buffer) : u; };
  const VS = `attribute vec2 a_p; attribute vec2 a_u; attribute float a_h; uniform vec4 u_cam; uniform vec4 u_m; uniform vec2 u_o; uniform vec2 u_a; varying vec2 v_u; varying float v_a; void main(){ vec2 q=vec2(a_p.x*u_m.x-a_p.y*u_m.y, a_p.x*u_m.z+a_p.y*u_m.w)+u_o; gl_Position=vec4(q.x*u_cam.x+u_cam.z, q.y*u_cam.y+u_cam.w, 0., 1.); v_u=a_u; v_a=u_a.x*(1.-a_h*u_a.y); }`;
  const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_u; varying float v_a; uniform sampler2D u_s; uniform vec4 u_c; void main(){ vec4 t=texture2D(u_s,v_u); gl_FragColor=vec4(t.rgb*u_c.rgb*v_a, t.a*v_a*(1.-u_c.a)); }`;
  // 每个画布一份的显卡资料
  const kit = g => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) console.error('法相', g.getShaderInfoLog(h)); g.attachShader(p, h); } ['a_p', 'a_u', 'a_h'].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); const u = {}; for (const n of ['u_cam', 'u_m', 'u_o', 'u_a', 'u_c']) u[n] = g.getUniformLocation(p, n); return { g, p, u }; };
  // 图包里的一份骨骼，解开后大家共用
  const data = o => { if (o.D) return o.D; const n = o.n, xy = bin(o.xy, Int16Array), uv = bin(o.uv, Uint16Array), hd = bin(o.hd), bi = bin(o.bi), bw = bin(o.bw), D = { n, w: o.w, h: o.h, b: o.b, pc: o.pc, tr: bin(o.tr, Uint16Array), x: new Float32Array(n * 2), st: new Float32Array(n * 3), bi, bw: new Float32Array(n * 4) }; for (let i = 0; i < n * 2; i++) D.x[i] = xy[i] / 8; for (let i = 0; i < n; i++) { D.st[i * 3] = uv[i * 2] / 8 / o.tw; D.st[i * 3 + 1] = uv[i * 2 + 1] / 8 / o.th; D.st[i * 3 + 2] = hd[i] / 255; } for (let i = 0; i < n * 4; i++) D.bw[i] = bw[i] / 255; D.ix = {}; o.b.forEach((b, i) => { D.ix[b.n] = i; }); for (const k of ['xy', 'uv', 'hd', 'bi', 'bw', 'tr']) o[k] = ''; return o.D = D; };
  class Rig {
    /* drive(rig, t)：每一步告诉每根骨头想去哪里 —— r 转角、x y 平移、sx sy 大小（都以原图像素、弧度计，站着不动时是 0 和 1） */
    constructor(o, drive) { const D = this.D = data(o), n = D.b.length; this.drive = drive; this.t = 0; this.n = n; for (const k of ['r', 'x', 'y', 'A', 'V', 'W', 'R', 'r0', 'x0', 'y0']) this[k] = new Float32Array(n); this.sx = new Float32Array(n).fill(1); this.sy = new Float32Array(n).fill(1); this.M = new Float32Array(n * 6); this.p = new Float32Array(D.n * 2); this.first = 1; this.S = { open: 0, lift: 0, spread: 0, beat: 1, hot: 0 }; this.to(0); }
    to(t) {
      let d = t - this.t; this.t = t; if (d <= 0 && !this.first) return this; if (d > .1) d = .1; const { D, n, r, r0, A, V, W, R } = this, B = D.b; r0.set(r); this.drive(this, t); const N = this.first ? 1 : Math.max(1, Math.ceil(d * 120)), h = d / N;
      for (let s = 1; s <= N; s++) { const q = s / N; for (let i = 0; i < n; i++) { const b = B[i], P = b.p < 0 ? 0 : W[b.p], g = P + r0[i] + (r[i] - r0[i]) * q; if (!b.hz || this.first) { A[i] = W[i] = g; V[i] = 0; R[i] = g - P; continue; } const w = TAU * b.hz; V[i] += (w * w * (g - A[i]) - 2 * b.z * w * V[i]) * h; A[i] += V[i] * h; const lim = b.lim * .01745, e = A[i] - g, c = lim * Math.tanh(e / lim); W[i] = g + c; R[i] = W[i] - P; } }   // 落后太多时慢慢拦住，不会折断
      this.first = 0; const M = this.M; for (let i = 0; i < n; i++) { const b = B[i], c = Math.cos(R[i]), s = sin(R[i]), a = this.sx[i], e = this.sy[i], m0 = c * a, m1 = -s * e, m2 = s * a, m3 = c * e, tx = b.x + this.x[i] - m0 * b.x - m1 * b.y, ty = b.y + this.y[i] - m2 * b.x - m3 * b.y, o = i * 6; if (b.p < 0) { M[o] = m0; M[o + 1] = m1; M[o + 2] = m2; M[o + 3] = m3; M[o + 4] = tx; M[o + 5] = ty; } else { const p = b.p * 6, p0 = M[p], p1 = M[p + 1], p2 = M[p + 2], p3 = M[p + 3]; M[o] = p0 * m0 + p1 * m2; M[o + 1] = p0 * m1 + p1 * m3; M[o + 2] = p2 * m0 + p3 * m2; M[o + 3] = p2 * m1 + p3 * m3; M[o + 4] = p0 * tx + p1 * ty + M[p + 4]; M[o + 5] = p2 * tx + p3 * ty + M[p + 5]; } }
      const X = D.x, O = this.p, I = D.bi, w = D.bw, cx = D.w / 2, cy = D.h / 2; for (let i = 0, j = 0; i < O.length; i += 2, j += 4) { const x = X[i], y = X[i + 1]; let a = 0, b = 0; for (let k = j; k < j + 4; k++) { const q = w[k]; if (!q) break; const o = I[k] * 6; a += q * (M[o] * x + M[o + 1] * y + M[o + 4]); b += q * (M[o + 2] * x + M[o + 3] * y + M[o + 5]); } O[i] = a - cx; O[i + 1] = b - cy; } this.up = 1; return this;
    }
    // 原图上的一点跟着某根骨头走到哪里（离画中心多远，单位是画高），还有转了多少
    at(name, x, y) { const i = this.D.ix[name], o = i * 6, M = this.M; return [(M[o] * x + M[o + 1] * y + M[o + 4] - this.D.w / 2) / this.D.h, (M[o + 2] * x + M[o + 3] * y + M[o + 5] - this.D.h / 2) / this.D.h, this.W[i]]; }
    // k 是发光的程度，和粒子一样；hide：被身体挡住的翅根少画一点，半透明或发光时不会从身体里透出来
    draw(K, tex, cam, x, y, z, rot, c, a, k, part) {
      const g = K.g, D = this.D, u = K.u; let G = D.G; if (!G || G.K !== K) { G = D.G = { K, vb: g.createBuffer(), sb: g.createBuffer(), ib: g.createBuffer(), by: null }; g.bindBuffer(g.ARRAY_BUFFER, G.vb); g.bufferData(g.ARRAY_BUFFER, this.p.byteLength, g.DYNAMIC_DRAW); g.bindBuffer(g.ARRAY_BUFFER, G.sb); g.bufferData(g.ARRAY_BUFFER, D.st, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, G.ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, D.tr, g.STATIC_DRAW); }   // 同一位法相共用一份显存，放多少次大招都不会多占
      g.useProgram(K.p); g.bindBuffer(g.ARRAY_BUFFER, G.vb); if (this.up || G.by !== this) { g.bufferSubData(g.ARRAY_BUFFER, 0, this.p); this.up = 0; G.by = this; } for (let i = 0; i < 4; i++) i < 3 ? g.enableVertexAttribArray(i) : g.disableVertexAttribArray(i); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, G.sb); g.vertexAttribPointer(1, 2, g.FLOAT, false, 12, 0); g.vertexAttribPointer(2, 1, g.FLOAT, false, 12, 8); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, G.ib); g.bindTexture(g.TEXTURE_2D, tex);
      const q = z / D.h, cs = Math.cos(rot) * q, sn = sin(rot) * q; g.uniform4f(u.u_cam, cam[0], cam[1], cam[2], cam[3]); g.uniform4f(u.u_m, cs, sn, sn, cs); g.uniform2f(u.u_o, x, y); g.uniform2f(u.u_a, a, Math.max(k, a > .9 ? 0 : 1 - a)); g.uniform4f(u.u_c, c[0], c[1], c[2], k); if (!part) g.drawElements(g.TRIANGLES, D.tr.length, g.UNSIGNED_SHORT, 0); else for (const q of D.pc) if (part.includes(q[0])) g.drawElements(g.TRIANGLES, q[2], g.UNSIGNED_SHORT, q[1] * 2);   // part：只画其中几片
    }
  }
  /* 翅膀怎么动：open -1 收拢、0 张开；lift 整片抬高（度）；spread 羽毛散开；beat 平时起伏的幅度。
     一下一下地扇，像一阵波从翅根传到翼尖，再传到一根根羽毛；lay 是第几对，节奏错开 */
  const R1 = Math.PI / 180;
  const wings = (rig, t, o) => {
    const S = rig.S, B = rig.D.b, w = TAU / o.T; for (let i = 0; i < B.length; i++) {
      const b = B[i]; if (b.k !== 'a' && b.k !== 'f' && b.k !== 't') continue; const L = o.lay[b.l], ph = w * t - L.ph - (b.sd < 0 ? .16 : 0), c = Math.max(0, -S.open), am = S.beat * L.amp; let u;
      if (b.k === 'a') u = am * [3.4, 2.3, 2.6, 2.2][b.j] * sin(ph - b.j * .5) + c * L.fold[b.j] + S.lift * L.lift * [.5, .3, .2, .2][b.j];
      else { const q = b.i, tip = b.k === 't'; u = am * (tip ? 2.8 : 2) * Math.min(1, .35 + q * 2.6) * sin(ph - 1.15 - q * 1.5 - (tip ? .6 : 0)) + c * L.shut * (.25 + .75 * q) * (tip ? .6 : 1) - S.spread * (q - .25) * (tip ? .5 : 1) + S.hot * .3 * sin(t * 15 + q * 9 + b.l * 2); }
      rig.r[i] = b.sd * u * R1;
    }
  };
  /* ── 女武神 ── 平时：翅膀慢慢扇，头发从上往下一节节飘，胸口一起一伏，头轻轻偏。
     S.open 出场时翅膀收着，镜头拉开的一刻张开；S.lift 举剑时抬高、斩下时压下去；S.wind 翅膀扇出来的风吹头发；S.hot 睁眼后羽尖轻轻发颤 */
  const QW = { T: 3.7, lay: [{ ph: 0, amp: 1, fold: [13, 11, 9], lift: 1, shut: 15 }, { ph: .55, amp: 1.05, fold: [15, 12, 10, 7], lift: 1.1, shut: 13 }] };
  const queen = (rig, t) => {
    wings(rig, t, QW); const S = rig.S, B = rig.D.b, b = sin(1.7 * t - .9), W = S.wind || 0, L = S.lift, gu = .8 + .35 * sin(.61 * t) + .25 * sin(1.37 * t + 1.1); for (let i = 0; i < B.length; i++) {
      const o = B[i], s = o.sd || 0, j = o.j || 0; switch (o.k) {
        case 'chest': rig.sx[i] = 1 + .006 * b; rig.sy[i] = 1 + .010 * b + .0012 * L; rig.y[i] = -1.5 * b; break;
        case 'head': rig.r[i] = (1.0 * sin(.85 * t + .4) + .4 * sin(1.7 * t - 1.6)) * R1; rig.y[i] = -2 * sin(1.7 * t - 1.3) - .35 * L; break;
        case 'star': rig.y[i] = 3.5 * sin(1.3 * t); rig.sx[i] = rig.sy[i] = 1 + .03 * sin(2.1 * t) + .07 * S.hot; break;
        case 'cw': rig.r[i] = s * (2.6 * sin(1.7 * t - .7) + .9 * sin(4.3 * t + s) - S.open * 9 + .8 * L + 1.2 * S.hot * sin(t * 15)) * R1; break;
        case 'hair': rig.r[i] = s * ([.6, 1.2, 1.1, .6, .4][j] * gu * sin(1.9 * t - j * .8 - (s < 0 ? .6 : 0)) + [.3, .7, .5, 0, 0][j] * W) * R1; break;
        case 'wisp': rig.r[i] = s * ([1.1, 1.9, 2.4][j] * gu * sin(2.3 * t - 1.2 - j * .9 - (s < 0 ? .8 : 0)) + [.7, .9, 1.1][j] * W) * R1; break;
        case 'cape': rig.r[i] = s * ([.8, .8][j] * gu * sin(1.6 * t - .6 - j * .8 - (s < 0 ? .5 : 0)) + [.4, .2][j] * W) * R1; break;
        case 'arm': rig.r[i] = s * (j ? -.5 : .5) * (sin(1.7 * t - 1.2) + .35 * L) * R1; rig.y[i] = j ? 0 : -1.5 * b; break;
      }
    }
  };
  /* ── 圣树女神 ── 三对光翼节奏错开；翅膀出场时垂着，镜头拉开的一刻扬起来。S.arm 是持杖的手转多少（弧度，和原来一样由大招控制） */
  const GW = { T: 3.7, lay: [{ ph: 0, amp: 1, fold: [-12, -8, -7, -5], lift: 1, shut: 13 }, { ph: .8, amp: 1.1, fold: [-11, -7, -6, -5], lift: .9, shut: 11 }, { ph: 1.6, amp: 1, fold: [-8, -6, -5, -4], lift: .7, shut: 9 }] };
  const god = (rig, t) => {
    wings(rig, t, GW); const S = rig.S, B = rig.D.b, b = sin(1.7 * t - .9), W = S.wind || 0, L = S.lift, gu = .8 + .35 * sin(.61 * t) + .25 * sin(1.37 * t + 1.1); for (let i = 0; i < B.length; i++) {
      const o = B[i], s = o.sd || 0, j = o.j || 0, f = s < 0 ? .7 : 0; switch (o.k) {
        case 'chest': rig.sx[i] = 1 + .005 * b; rig.sy[i] = 1 + .008 * b; rig.y[i] = -2 * b; break;
        case 'head': rig.r[i] = (1.3 * sin(.85 * t + .4) + .5 * sin(1.7 * t - 1.6) - .10 * L) * R1; rig.y[i] = -1.5 * sin(1.7 * t - 1.3); break;
        case 'ring': rig.y[i] = 4 * sin(1.25 * t + .6); break;
        case 'hair': rig.r[i] = s * ([1.4, 2.4, 3, 3.4, 3.6][j] * gu * sin(1.9 * t - j * .8 - f) + [1.5, 2.5, 2.5, 2, 2][j] * W) * R1; break;
        case 'lock': rig.r[i] = ([.8, 1.5, 2.2][j] * gu * sin(2.0 * t - j * .8 - f) + s * [.6, 1, 1.4][j] * W) * R1; break;
        case 'slv': rig.r[i] = s * ([1.6, 2.6][j] * gu * sin(1.7 * t - 1 - j * .8 - f) + [2, 2.5][j] * W) * R1; break;
        case 'skirt': rig.r[i] = s * ([.6, 1][j] * gu * sin(1.6 * t - j * .8) + .8 * W) * R1; break;
        case 'arm': rig.r[i] = s * ([.7, .9, 1.8][j] * sin(1.7 * t - 1.2 - j * .5) + [.14, .1, .12][j] * L) * R1; break;
        case 'tree': rig.r[i] = s * ([.8, 1.6, 2.6][j] * sin(1.35 * t - j * .9 - f) + [.5, .8, 1][j] * W) * R1; break;
        case 'staff': rig.r[i] = (S.arm || 0) + (.35 * sin(1.7 * t - 1.2)) * R1; break;
      }
    }
  };
  window.Avatar = { kit, Rig, wings, data, queen, god, R1, TAU };
  // 接到战场的画笔上：粒子带了 rig，或者这张图只有绑了骨骼的版本，就画网格
  const S = window.Stage; if (!S) return; let K = null; const still = {}, set0 = S.setup, big0 = S.big;
  S.setup = function () { set0.call(this); K = null; };
  Avatar.still = {};   // 图名 → 骨骼数据：别处还当一整张图来用时，画站着不动的样子
  S.big = function (cell, z, cam) {
    const q = Avatar.still[cell]; if (!q) return big0.call(this, cell, z, cam); const T = this.tex[q.tex]; if (!T) return;
    for (const p of this.P) if (p.cell === cell && p.z === z && p.dl <= 0) { const k = p.t / p.l, e = p.ease ? p.ease(k) : k, s = p.s0 + (p.s1 - p.s0) * e; let a = p.a; if (k < p.fin) a *= k / p.fin; if (k > p.fout) a *= 1 - (k - p.fout) / (1 - p.fout); if (a <= .002) continue; const R = p.rig || still[cell] || (still[cell] = new Rig(q.rig, () => { })); if (!K || K.g !== this.gl) K = kit(this.gl); R.draw(K, T.t, cam, p.x, p.y, s, p.r, p.c, a, p.k, p.part); }
  };
  // 进战斗载入时登记并准备好（解开数据、编译画笔、空画一次），大招放到一半才准备会卡一下
  Avatar.add = (cell, tex, rig) => { if (!rig) return; Avatar.still[cell] = { tex, rig }; const g = S.gl, T = S.tex[tex]; if (!g || S.lost) return; try { if (!K || K.g !== g) K = kit(g); const R = still[cell] = new Rig(rig, () => { }); if (T) { g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); R.draw(K, T.t, [1e-3, 1e-3, 0, 0], 0, 0, 10, 0, [0, 0, 0], 0, 0); } } catch (e) { console.error(e); } };
  Avatar.godPart = { wingL: ['UL', 'DL', 'ML'], wingR: ['UR', 'DR', 'MR'] };   // 圣树女神：左翼、右翼各由哪几片组成。合击里翅膀和身体分开飞
  Avatar.drop = cell => { delete Avatar.still[cell]; delete still[cell]; };
})();
