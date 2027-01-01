/* 角色详情页（图鉴、队伍、招募等处点开的）立绘的待机。用户 2027-01-01 定：动作大、头发飘逸；说话时嘴不动，只有瑾虹会微笑；点人物没有反应。
   图还是原来那一张，切成小格子，每一帧只挪格子的角，不重画。每位一份清单在 pack/idle.js，由 tools/idlepack.py 从 W/图鉴待机样板 打包，坐标都是原图的像素：
     breath  呼吸：y0 腰（不动）、y1 肩（整个上移 up 像素），cx 身体中线，wide 肩膀撑开多少；sway 整个人左右摆几像素
     strands 会飘的：p 从根到尾的折线，r 粗细（根、尾），a 尾巴最多摆几像素，lag 尾巴慢多久，k 根部多稳
     bits    画里飘着的小东西（花瓣、碎晶）：c 中心，r 半径，a 浮动几像素；on 跟着哪一点飘，m 越大边上过渡越窄
     holds   硬的、不许弯的：poly 或 c+r，at 跟着哪一点走，f 边上过渡几像素；hd 跟着头走
     eyes    眼睛：b 方框，pt 闭眼图在小图里的位置；tc、sc 是每一列上眼线和闭眼线的高度，眼皮照着从上往下盖
     glow    小亮点：orb 圆球里流光、sweep 一道光扫过、twinkle 闪一下、pulse 火光一明一暗
     head    头偏、转；layers 分层、mouth 微笑只有瑾虹有
   整个游戏只用一块画布，换角色时接着用（手机画布太多会丢掉旧的）。没载好、显卡不支持、画布丢了、系统开了「减少动态效果」，都照旧显示原来不动的图 */
class IdleArt {
  constructor(H, D, o = {}) {
    this.cv = H.cv; this.D = D; this.t = 0; this.amp = 0; this.bufs = []; this.tx = {}; this.L = this.E = this.G = []; this.M = {}; this.seed = o.seed || 7; this.next = o.blinkAt || 1.6; this.bl = null; this.mood = { smile: 0, want: 0, at: o.smileAt || 5.5 }; this.pose = { x: 0, y: 0, r: 0 }; this.to = { x: 0, y: 0, r: 0 }; this.turnAt = 2.4; this.g = H.g;
  }
  // 一步一步准备，每步之间让一让，按钮和进场动画不会顿。rest 让出一格，回 false 就是不用做了
  async ready(H, im, rest) {
    if (!H.p1) this.make(H); const P = [H.p1, H.p2, H.p3], x = this.g.getExtension('KHR_parallel_shader_compile'); for (const q of P) { if (q.ok) continue; for (let i = 0; x && i < 200 && !this.g.getProgramParameter(q.p, x.COMPLETION_STATUS_KHR); i++) if (!await rest()) return false; this.done(q); if (!await rest()) return false; } this.p1 = H.p1; this.p2 = H.p2; this.p3 = H.p3;
    for (const k in im) { this.tx[k] = this.tex(im[k]); if (im[k].close) im[k].close(); if (!await rest()) return false; }
    this.build(); return rest();
  }
  // 三段画法只编一次，换角色时接着用
  make(H) {
    const g = this.g; H.p1 = this.prog(`attribute vec2 a;attribute vec2 u;uniform vec2 s;varying vec2 v;varying vec2 w;void main(){v=u;w=a/s;gl_Position=vec4(w.x*2.-1.,1.-w.y*2.,0.,1.);}`,
      `precision mediump float;varying vec2 v;uniform sampler2D m,k;uniform vec4 c;uniform vec4 f;uniform float o;void main(){vec4 q=texture2D(m,v);float a=o;if(c.w>-1.)a*=clamp(dot(texture2D(k,v).rgb,c.rgb)+c.w,0.,1.);if(f.z>0.){vec2 d=(v-f.xy)/f.zw;a*=1.-smoothstep(.62,1.,length(d));}gl_FragColor=q*a;}`);
    H.p2 = this.prog(`attribute vec2 a;attribute vec2 u;uniform vec2 s;varying vec2 v;varying vec2 z;void main(){v=u;z=a;vec2 w=a/s;gl_Position=vec4(w.x*2.-1.,1.-w.y*2.,0.,1.);}`,
      `precision mediump float;varying vec2 v;uniform vec3 q;uniform float t,n,o;uniform vec3 h,h2;
      float r(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
      void main(){vec2 d=v;float l=length(d);vec3 e=vec3(0.);
        if(n<.5){float i=1.-smoothstep(.86,.98,l);vec2 p=d*(1.+.25*l*l);float a=t*.42;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;float w=sin(p.x*4.2+sin(p.y*3.1+t*.7)*1.3+t*.5)*.5+.5;w*=sin(p.y*3.6-t*.6+sin(p.x*2.7)*1.2)*.5+.5;e=h*w*w*.42*i;float b=.5+.5*sin(t*1.25);e+=h2*(.05+.13*b)*(1.-smoothstep(0.,.95,l));
          for(int j=0;j<7;j++){float J=float(j);float y=fract(t*(.05+.018*mod(J,3.))+J*.37);vec2 c2=vec2(sin(J*2.4+t*.35)*.55*(1.-abs(y-.5)*.7),.78-y*1.5);float g=length(d-c2);e+=h2*.9*i*sin(y*3.1416)*smoothstep(.065,.0,g)*(.55+.45*sin(t*3.+J*2.));}
          e+=h*(.10+.10*b)*smoothstep(1.32,.96,l)*(1.-i)*.9;}
        else if(n<1.5){float s=dot(d,normalize(vec2(1.,.42)));float x=(s-q.x)/.17;float b=exp(-x*x)+.35*exp(-pow((s-q.x+.34)/.08,2.));e=mix(h,h2,.5+.5*sin(d.y*5.+t))*b*.62;float w=sin(d.x*7.+t*.8)*sin(d.y*6.-t*.6);e+=mix(h2,h,.5+.5*sin(t*.5+d.y*4.))*max(0.,w)*.10;}
        else{float a=max(0.,1.-l);float x=max(0.,1.-abs(d.x)*9.)*max(0.,1.-abs(d.y));float y=max(0.,1.-abs(d.y)*9.)*max(0.,1.-abs(d.x));e=n>2.5?h*a*a*q.x:h*(a*a*a*.55+x*x+y*y)*q.x;}
        e*=o;gl_FragColor=vec4(e,n>1.5&&n<2.5?max(e.r,max(e.g,e.b))*.6:0.);}`);
    // 流光只落在盾上：另用一个带遮罩的版本
    H.p3 = this.prog(`attribute vec2 a;attribute vec2 u;uniform vec2 s;uniform vec4 b;varying vec2 v;varying vec2 z;void main(){v=u;z=(u*s-b.xy)/b.zw;vec2 w=a/s;gl_Position=vec4(w.x*2.-1.,1.-w.y*2.,0.,1.);}`,
      `precision mediump float;varying vec2 v,z;uniform sampler2D m,k;uniform vec4 c;uniform float x,t,o;uniform vec3 h,h2;void main(){vec4 q=texture2D(m,v);float a=q.a*clamp(dot(texture2D(k,v).rgb,c.rgb)+c.w,0.,1.);float s=dot(z,vec2(.922,.387));float y=(s-x)/.16;float b=exp(-y*y)+.4*exp(-pow((s-x+.33)/.07,2.));vec3 r=.5+.5*cos(6.283*(s*.9+z.y*.35+t*.06+vec3(0.,.33,.67)));float lum=dot(q.rgb,vec3(.3,.59,.11));vec3 e=mix(h,r,.6)*b*(.10+.24*lum)*(1.15-q.rgb*.75)+r*(.03+.02*sin(t*.9))*lum;gl_FragColor=vec4(e*a*o,0.);}`);
    g.enable(g.BLEND); g.disable(g.DEPTH_TEST);
  }
  // 换人、关掉时把图和格子从显存里清掉
  free() { const g = this.g; for (const k in this.tx) g.deleteTexture(this.tx[k]); for (const b of this.bufs) g.deleteBuffer(b); this.tx = {}; this.bufs = []; this.L = this.E = this.G = []; this.M = {}; this.dead = 1; }
  // 编译交给浏览器后台做，done 里才去问结果；一交上去就问的话，主线程要干等
  prog(v, f) { const g = this.g, p = g.createProgram(), S = []; for (const [k, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(k); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); S.push(h); } g.bindAttribLocation(p, 0, 'a'); g.bindAttribLocation(p, 1, 'u'); g.linkProgram(p); return { p, S, U: {} }; }
  done(q) { const g = this.g, p = q.p; if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) || q.S.map(h => g.getShaderInfoLog(h)).join()); const n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const x = g.getActiveUniform(p, i).name; q.U[x] = g.getUniformLocation(p, x); } q.ok = 1; }
  tex(im) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); t.w = im.width; t.h = im.height; return t; }

  /* ---- 一次算好：每个格角受哪几样影响、各占多少 ---- */
  static sm(x) { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  // 点到折线最近处：[走了几成, 离多远, 那里的横向]
  static near(L, x, y) {
    let best = [0, 1e9, 0, 0], done = 0; for (let i = 0; i + 1 < L.p.length; i++) { const [ax, ay] = L.p[i], [bx, by] = L.p[i + 1], dx = bx - ax, dy = by - ay, n = dx * dx + dy * dy, q = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / n)), l = Math.sqrt(n), d = Math.hypot(x - ax - dx * q, y - ay - dy * q); if (d < best[1]) best = [(done + l * q) / L.len, d, -dy / l, dx / l]; done += l; } return best;
  }
  static inside(P, x, y) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if (P[i][1] > y !== P[j][1] > y && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; }
  static edge(P, x, y) { let d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], q = Math.max(0, Math.min(1, ((x - P[j][0]) * dx + (y - P[j][1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - P[j][0] - dx * q, y - P[j][1] - dy * q)); } return d; }
  holdW(h, x, y) { const f = h.f || 24; if (h.c) { const d = Math.hypot((x - h.c[0]) / (h.r[0] || h.r), (y - h.c[1]) / (h.r[1] || h.r)), R = h.r[0] || h.r; return IdleArt.sm(1 - (d - 1) * R / f); } const i = IdleArt.inside(h.poly, x, y), d = IdleArt.edge(h.poly, x, y); return i ? 1 : IdleArt.sm(1 - d / f); }
  // 一个点的全部影响
  infl(x, y, L, bare) {
    const D = this.D, S = IdleArt, v = { x, y, st: [], bi: null, h: null, hw: 0, z: 0 };
    let W = 0; for (const s of D.strands) { if (L && L.st && !L.st.includes(s.g || 'all')) continue; const [q, d, nx, ny] = S.near(s, x, y), r = s.r[0] + (s.r[1] - s.r[0]) * q, w = S.sm((1 - d / r) * 1.25); if (w <= 0) continue; const e = Math.pow(q, s.k || 1.7) * w; if (e > .002) { const ax = nx * .2 + s.n[0] * .8, ay = ny * .2 + s.n[1] * .8; v.st.push([s, q, e, ax, ay]); W += w; } } if (W > 1) for (const q of v.st) q[2] /= W;
    for (const b of D.bits || []) { const w = S.sm((1 - Math.hypot(x - b.c[0], y - b.c[1]) / b.r) * (b.m || 2.2)); if (w > 0 && !bare && !(v.bi && v.bi[1] >= w)) { const k = L ? L.n : ''; b.at = b.at || {}; v.bi = [b, w, b.at[k] || (b.at[k] = this.infl(...(b.on || b.c), L, true))]; } }
    let hw = 0; for (const h of D.holds || []) { if (L && h.on && !h.on.includes(L.n)) continue; const w = this.holdW(h, x, y); if (w > hw) { hw = w; v.h = [h, w]; } } let hz = null; if (v.h && v.h[0].hd) { hz = v.h; v.h = null; for (const q of v.st) q[2] *= 1 - hz[1]; }
    const H = D.head; if (H) { let w = S.sm((H.neck[1] - y) / (H.neck[1] - H.neck[0])); if (L && L.hw != null) w *= L.hw; if (L && L.out) w *= S.sm(1 - (Math.hypot((x - H.c[0]) / H.r[0], (y - H.c[1]) / H.r[1]) - 1) / L.out); let z = L && L.z != null ? L.z : .5; const q = ((x - H.c[0]) / H.r[0]) ** 2 + ((y - H.c[1]) / H.r[1]) ** 2; z += (L && L.bulge || 0) * Math.max(0, 1 - q); if (hz) z += (hz[0].hd - z) * hz[1]; let q2 = 0; for (const s of v.st) q2 = Math.max(q2, s[2]); v.hw = w * (1 - .55 * q2); v.z = z; }
    return v;
  }
  build() {
    const D = this.D, g = this.g, st = D.step || 20; for (const s of D.strands) { s.r = [s.r[0], Math.max(s.r[1], s.a * 2.2)]; s.len = 0; { const a = s.p[0], b = s.p[s.p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; s.nm = s.n; s.n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }   // 整缕朝同一个方向摆。摆得越大，带动的范围越宽，不然格子会被挤翻
      for (let i = 0; i + 1 < s.p.length; i++) s.len += Math.hypot(s.p[i + 1][0] - s.p[i][0], s.p[i + 1][1] - s.p[i][1]); }
    const nx = Math.round(D.w / st), ny = Math.round(D.h / st), Ls = D.layers || [{ n: 'all' }], bit = (s, n) => parseInt(s[n >> 2], 16) >> (n & 3) & 1; this.L = Ls.map(l => {
      const b = l.box || [0, 0, D.w, D.h], s = l.step || st, X = Math.max(2, Math.round((b[2] - b[0]) / s)), Y = Math.max(2, Math.round((b[3] - b[1]) / s)), V = [], I = [], id = {}, at = (i, j) => { const k = i + j * (X + 1); if (id[k] == null) { id[k] = V.length; V.push(this.infl(b[0] + (b[2] - b[0]) * i / X, b[1] + (b[3] - b[1]) * j / Y, l)); } return id[k]; };
      const cov = l.on || D.on; for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { if (!bit(cov, i + j * X)) continue; const a = at(i, j), c = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); I.push(a, c, d, c, e, d); }
      return this.mesh(l, V, I);
    });
    // 眼睛、嘴：小方块，跟着底下那一层走
    const top = Ls.find(l => l.n === 'face') || Ls[0], quad = (b, n, m) => { const V = [], I = []; for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const v = this.infl(b[0] + b[2] * i / n, b[1] + b[3] * j / m, top); v.st = []; V.push(v); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = i + j * (n + 1); I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } return [V, I]; };
    this.E = (D.eyes || []).map(e => { const o = this.mesh(e, ...quad(e.b, 10, 10)); if (e.tc) o.ld = this.lid2(e, top); else if (e.pt) o.pq = this.mesh(e, ...quad(e.b, 3, 3), e.pt); return o; });
    this.M = D.mouth ? Object.fromEntries(Object.entries(D.mouth.pt).map(([k, pt]) => [k, this.mesh(D.mouth, ...quad(D.mouth.b, 4, 4), pt)])) : {};
    this.G = (D.glow || []).map(q => { const [x, y] = q.c, R = q.r * (q.k === 'orb' ? 1.35 : 1), f = q.k === 'orb' ? 1.35 : 1, l = Ls.find(a => a.n === q.on) || Ls[Ls.length - 1], V = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const v = this.infl(x, y, l); v.ox = a * R; v.oy = b * R; v.u = a * f; v.v = b * f; return v; }); if (q.k === 'sweep') return { q, l: this.L.find(a => a.l.n === q.on) || this.L[0] }; return { q, m: this.mesh(q, V, [0, 1, 2, 1, 3, 2], null, 1) }; });
  }
  // 眼皮：每一列记着上眼线在哪（tc）、闭上后眼线在哪（sc），眨眼时整片从上往下盖
  lid2(e, top) { const V = [], I = [], b = e.b, n = e.tc.length - 1, R = 7, th = e.th || 3; for (let j = 0; j < R; j++) for (let i = 0; i <= n; i++) { const x = b[0] + b[2] * i / n, T = e.tc[i], S = e.sc[i], y = [b[1], T, T + (S - T) * .33, T + (S - T) * .67, S + th, S + th + (b[1] + b[3] - S - th) * .5, b[1] + b[3]][j], v = this.infl(x, y, top); v.st = []; v.T = T; v.S = S + th; v.j = j; V.push(v); } for (let j = 0; j + 1 < R; j++) for (let i = 0; i < n; i++) { const a = i + j * (n + 1); I.push(a, a + 1, a + n + 1, a + 1, a + n + 2, a + n + 1); } return this.mesh(e, V, I, e.pt); }
  mesh(l, V, I, pt, raw) { const g = this.g, D = this.D, n = V.length, uv = new Float32Array(n * 2), T = this.tx.patch, b = l.b; V.forEach((v, i) => { if (raw) { uv[i * 2] = v.u; uv[i * 2 + 1] = v.v; } else if (pt) { uv[i * 2] = (pt[0] + (v.x - b[0]) / b[2] * pt[2]) / T.w; uv[i * 2 + 1] = (pt[1] + (v.y - b[1]) / b[3] * pt[3]) / T.h; } else { uv[i * 2] = v.x / D.w; uv[i * 2 + 1] = v.y / D.h; } }); const m = { l, V, n: I.length, P: new Float32Array(n * 2), vb: g.createBuffer(), ub: g.createBuffer(), ib: g.createBuffer() }; this.bufs.push(m.vb, m.ub, m.ib); g.bindBuffer(g.ARRAY_BUFFER, m.vb); g.bufferData(g.ARRAY_BUFFER, m.P, g.DYNAMIC_DRAW); g.bindBuffer(g.ARRAY_BUFFER, m.ub); g.bufferData(g.ARRAY_BUFFER, uv, g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), g.STATIC_DRAW); return m; }

  /* ---- 每一帧 ---- */
  rnd() { this.seed = this.seed * 16807 % 2147483647; return this.seed / 2147483647; }
  // 风：几个对不上拍的慢波，不会看出重复
  wind(t) { return .5 * Math.sin(t * .95) + .32 * Math.sin(t * 1.57 + 1.1) + .18 * Math.sin(t * 2.43 + 2.6); }
  // 一阵一阵的风：平时小，隔几秒大一阵，从发根往发尾传过去
  gust(t) { const g = .5 + .5 * Math.sin(t * .47 + .8 * Math.sin(t * .19)); return .78 + .5 * g * g; }
  // 吸气比呼气快一点，呼完停一下
  air(t) { const T = this.D.breath.T || 4.4, q = (t % T) / T; return q < .4 ? IdleArt.sm(q / .4) : q < .92 ? 1 - IdleArt.sm((q - .4) / .52) : 0; }
  body(x, y, b, sw, o) { const B = this.D.breath, k = IdleArt.sm((B.y0 - y) / (B.y0 - B.y1)), sh = Math.max(0, 1 - Math.abs(y - B.y1) / (B.y0 - B.y1)); o[0] = (x - B.cx) * (B.wide || .004) * b * sh + sw * k; o[1] = -B.up * b * k; }
  at(v, t, b, sw, o) {
    let dx, dy, x = v.x, y = v.y; this.body(x, y, b, sw, o); dx = o[0]; dy = o[1];
    if (v.hw) { const H = this.D.head, p = this.pose, c = this.cr, s = this.sr, rx = x - H.pivot[0], ry = y - H.pivot[1]; dx += v.hw * (p.x * (H.turn * v.z + (H.sx || 0)) + rx * c - ry * s); dy += v.hw * (p.y * (H.nod * v.z + (H.sy || 0)) + rx * s + ry * c); }
    let sx = 0, sy = 0; for (let i = 0; i < v.st.length; i++) { const q = v.st[i], s = q[0], T = t - (s.lag || 1.1) * q[1], w = (this.wind(T + (s.ph || 0) * .35) * .62 + .38 * Math.sin(T * (s.f || 1.9) - q[1] * 2.1 + (s.ph || 0) * 2.1)) * this.gust(T), a = s.a * q[2] * w; sx += q[3] * a; sy += q[4] * a; }
    if (v.bi) { const [e, w, c] = v.bi; if (c.ft !== t || c.fb !== b) { const q = [0, 0]; this.at(c, t, b, sw, q); c.ft = t; c.fb = b; c.fx = q[0] - c.x; c.fy = q[1] - c.y; } sx *= 1 - w; sy *= 1 - w; const h = e.c[0] * .013 + e.c[1] * .007, r = w * .07 * Math.sin(t * .7 + h * 5) * (e.rot == null ? 1 : e.rot); sx += w * e.a * Math.sin(t * .55 + h * 9) - (y - e.c[1]) * r; sy += w * e.a * .8 * Math.sin(t * .72 + h * 7) + (x - e.c[0]) * r; dx += (c.fx - dx) * w; dy += (c.fy - dy) * w; }   // 整朵跟着中心那一点走，自己不会被旁边的头发拉扁
    if (v.h) { const [h, w] = v.h; this.body(h.at[0], h.at[1], b, sw, o); const fx = h.fx ? h.fx * this.wind(t * .8 + 2) : 0, fy = h.fy ? h.fy * Math.sin(t * .95 + .6) : 0, r = h.rot ? h.rot * Math.sin(t * .62 + .9) : 0; dx += (o[0] + fx - (y - h.at[1]) * r - dx) * w; dy += (o[1] + fy + (x - h.at[0]) * r - dy) * w; sx *= 1 - w; sy *= 1 - w; }
    o[0] = x + dx + sx; o[1] = y + dy + sy; const lo = (this.D.h - y) / 150; if (lo < 1 && o[1] < y) o[1] = y + (o[1] - y) * lo;   // 贴着图底边的衣角不往上提，不然会露出底边
  }
  static lid(t) { const c = .085, h = .035, o = .19; return t < c ? IdleArt.sm(t / c) : t < c + h ? 1 : t < c + h + o ? 1 - IdleArt.sm((t - c - h) / o) : 0; }
  step(dt) {
    const t = this.t += dt; // 眨眼
    if (this.bl) { this.bl.t += dt; if (this.bl.t > .34) { if (this.bl.again) this.bl = { t: 0 }; else this.bl = null; } } else if ((this.next -= dt) <= 0) { this.bl = { t: 0, again: this.rnd() < .22 }; this.next = 2.6 + this.rnd() * 3.6; }
    this.eye = this.force != null ? this.force : this.bl ? IdleArt.lid(this.bl.t) : 0;
    const H = this.D.head; if (H) {
      if ((this.turnAt -= dt) <= 0) { const r = this.rnd(); this.to = r < .4 ? { x: 0, y: 0, r: 0 } : { x: (this.rnd() * 2 - 1), y: (this.rnd() * 2 - 1) * .6, r: (this.rnd() * 2 - 1) }; this.turnAt = 2.6 + this.rnd() * 3.2; }
      const e = 1 - Math.exp(-dt * 1.9), q = this.pose, w = this.lock || this.to; this.vel = this.vel || { x: 0, y: 0, r: 0 }; for (const k of ['x', 'y', 'r']) { this.vel[k] += (w[k] - this.vel[k]) * e; q[k] += (this.vel[k] - q[k]) * (1 - Math.exp(-dt * 3.4)); }
      const a = q.r * H.tilt + .0035 * Math.sin(t * .47); this.cr = Math.cos(a) - 1; this.sr = Math.sin(a);
      const m = this.mood; if ((m.at -= dt) <= 0) { m.want = m.want ? 0 : 1; m.at = m.want ? 2.4 + this.rnd() * 1.4 : 7 + this.rnd() * 6; } m.smile += ((this.hold != null ? this.hold : m.want) - m.smile) * (1 - Math.exp(-dt * 5));
    }
    this.amp = Math.min(1, this.amp + dt / .9);   // 刚打开时从原图的样子慢慢动起来，不会跳一下
  }
  draw() {
    const g = this.g, D = this.D, t = this.t, b = this.air(t), sw = (D.sway == null ? 1.6 : D.sway) * Math.sin(t * .52), o = [0, 0], am = IdleArt.sm(this.amp); if (this.cr == null) { this.cr = this.sr = 0; }
    g.viewport(0, 0, this.cv.width, this.cv.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    const move = (m, f) => { const V = m.V, P = m.P; for (let i = 0; i < V.length; i++) { this.at(V[i], t, b, sw, o); if (am < 1) { o[0] = V[i].x + (o[0] - V[i].x) * am; o[1] = V[i].y + (o[1] - V[i].y) * am; } if (f) f(V[i], o); P[i * 2] = o[0] + (V[i].ox || 0); P[i * 2 + 1] = o[1] + (V[i].oy || 0); } g.bindBuffer(g.ARRAY_BUFFER, m.vb); g.bufferSubData(g.ARRAY_BUFFER, 0, P); };
    const go = (m, p) => { g.bindBuffer(g.ARRAY_BUFFER, m.vb); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ARRAY_BUFFER, m.ub); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, m.ib); g.uniform2f(p.U.s, D.w, D.h); g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_SHORT, 0); };
    const img = (m, tx, ch, al, f) => { const p = this.p1; g.useProgram(p.p); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tx); g.uniform1i(p.U.m, 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tx.mask || tx); g.uniform1i(p.U.k, 1); g.uniform4fv(p.U.c, ch || [0, 0, 0, -2]); g.uniform4fv(p.U.f, f || [0, 0, 0, 0]); g.uniform1f(p.U.o, al == null ? 1 : al); go(m, p); };
    const face = () => {
      const c = Math.max(this.eye || 0, this.M.smile ? .2 * this.mood.smile : 0); for (const e of this.E) {
        if (e.ld) { if (c > .02) { const z = IdleArt.sm((c - .8) / .2); move(e.ld, (v, q) => { if (v.j < 2) return; const S = v.T + (v.S - v.T) * c; q[1] += (v.j < 5 ? v.T + (v.y - v.T) * c : S + (v.y - v.S) * z) - v.y; }); img(e.ld, this.tx.patch, null, Math.min(1, c * 6)); } continue; }
        const [x, y, w, h] = e.l.b, up = e.l.up, lo = e.l.lo, cx = x + w / 2;
        if (c > .01) { // 上眼线带着眼皮往下走，眼珠被挤到眼线底下
          move(e, (v, q) => { const k = 1 - Math.pow(Math.abs(v.x - cx) / (w / 2), 2.4), L = up + (e.l.sl || 0) * (v.x - cx), B = lo + (e.l.sl2 == null ? e.l.sl || 0 : e.l.sl2) * (v.x - cx); let d = 0; if (v.y <= L) d = (B - L) * IdleArt.sm((v.y - y) / Math.max(1, L - y)); else if (v.y < B) d = B - v.y; q[1] += d * c * Math.max(0, k); });
          img(e, this.tx.base, null, 1, [cx / D.w, (y + h / 2) / D.h, w / 2 / D.w, h / 2 / D.h]);
        }
        if (c > .3 && e.pq) { move(e.pq); img(e.pq, this.tx.patch, null, IdleArt.sm((c - .42) / .4)); }
      }
      const M = this.M, sm = this.mood.smile; if (M.smile && sm > .01) { move(M.smile); img(M.smile, this.tx.patch, null, sm); }
    };
    for (const m of this.L) { move(m); const l = m.l; if (l.under) img(m, this.tx[l.under], null, 1); img(m, this.tx.base, l.ch, 1); if (l.n === 'face' || this.L.length === 1) face(); for (const q of this.G) if (q.q.k === 'sweep' && q.l === m) this.sweep(q, go); }
    for (const q of this.G) if (q.m) { const p = this.p2, e = q.q; move(q.m); g.useProgram(p.p); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); const tw = e.k === 'twinkle', pu = e.k === 'pulse', T = e.T || 5, z = ((t + (e.ph || 0)) % T) / .9, a = tw ? (z < 1 ? Math.sin(Math.PI * z) ** 2 : 0) : pu ? .34 + .15 * Math.sin(t * 2.1 + e.c[0]) + .08 * Math.sin(t * 5.3 + e.c[1]) : 1; if (tw && a <= 0) continue; g.uniform1f(p.U.t, t); g.uniform1f(p.U.n, tw ? 2 : pu ? 3 : 0); g.uniform1f(p.U.o, (e.o == null ? 1 : e.o) * am); g.uniform3fv(p.U.h, e.h); g.uniform3fv(p.U.h2, e.h2 || e.h); if (p.U.q) g.uniform3f(p.U.q, a, 0, 0); go(q.m, p); }
  }
  sweep(q, go) { const g = this.g, p = this.p3, e = q.q, T = e.T || 6.5, z = (this.t + (e.ph || 0)) % T, x = z / 1.7 * 3 - 1.5; g.useProgram(p.p); g.blendFunc(g.ONE, g.ONE); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tx.base); g.uniform1i(p.U.m, 0); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, this.tx.mask); g.uniform1i(p.U.k, 1); g.uniform4fv(p.U.c, q.l.l.ch); g.uniform4f(p.U.b, e.c[0], e.c[1], e.r, e.r); g.uniform1f(p.U.x, x); g.uniform1f(p.U.t, this.t); g.uniform1f(p.U.o, (e.o || 1) * this.amp); g.uniform3fv(p.U.h, e.h); g.uniform3fv(p.U.h2, e.h2 || e.h); go(q.l, p); }
}
const Idle = {
  H: null, A: null, run: 0, tok: 0, q: 1,   // H 画布和画法，A 正在动的这一位，q 画布清晰度：太卡时自动降一点
  calm: matchMedia('(prefers-reduced-motion: reduce)'),
  hold() {
    if (this.H) return this.H; const mk = () => Object.assign(document.createElement('canvas'), { className: 'id-cv' }), cv = mk(), g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) throw new Error('没有 WebGL');
    const H = this.H = { cv, g, c2: mk() }; H.g2 = H.c2.getContext('2d'); cv.addEventListener('webglcontextlost', () => { if (this.H !== H) return; this.H = null; const p = this.pic, id = this.id; this.bare(); this.A = null; if (p && p.isConnected && !this.lost) { this.lost = 1; setTimeout(() => { if (this.id === id && p.isConnected) this.on(p, id); }, 1500); } }); return H;   // 手机切走太久会丢画布：先退回原图，再试着重来一次
  },
  // 开画布要占住画面一下子（有的电脑半秒多），所以在游戏开头的载入画面里先开好。flush 是马上送去显卡做。end 是载入快完时再来一次，把编译结果问清楚：拖到打开详情页才问，显卡正忙着准备面板的大图，要干等
  boot(end) { if (this.calm.matches) return; try { const H = this.hold(), A = new IdleArt(H, null); if (end) { for (const q of [H.p1, H.p2, H.p3]) if (!q.ok) A.done(q); return; } H.cv.width = H.cv.height = H.c2.width = H.c2.height = 1; A.make(H); H.g.clear(H.g.COLOR_BUFFER_BIT); H.g.flush(); } catch (e) { console.warn('待机的画布没开起来', e.message); } },
  // 等到连着四格都顺，最多等两秒半。显卡还在忙的时候动手，画面会被拖住
  calmed() { return new Promise(r => { const t0 = performance.now(); let l = t0, n = 0; const f = () => { const t = performance.now(); n = t - l < 40 ? n + 1 : 0; l = t; n >= 4 || t - t0 > 2500 ? r() : requestAnimationFrame(f); }; requestAnimationFrame(f); }); },
  // 图放到后台解开，不占主线程（只有 Chrome 系用，其他浏览器照旧）
  async pic_(n) { const m = await Pack.img(n); if (navigator.userAgentData && window.createImageBitmap) try { return await createImageBitmap(m, { premultiplyAlpha: 'premultiply' }); } catch (e) { } return m; },
  // pic 是详情页左边放立绘的那一格，id 是谁，enter 是刚打开（不是翻页）
  async on(pic, id, enter) {
    const tok = ++this.tok, t0 = performance.now(); this.stop(); this.pic = pic; this.id = id; if (this.calm.matches) { this.clear(); return; }
    try {
      await Pack.load('idle'); const src = Pack.get('idle_' + id), ia = pic.querySelector('.d-ch.a img'); if (!src || !ia || tok !== this.tok) { if (tok === this.tok) this.clear(); return; }
      const D = JSON.parse(JSON.stringify(src)), ok = () => tok === this.tok && pic.isConnected, rest = () => new Promise(r => setTimeout(() => r(ok()), 12)), im = { base: await this.pic_(Pack.get('c_' + id) ? 'c_' + id : 'p_' + id) }; for (const k in D.files) im[k] = await this.pic_(D.files[k]);
      const w = 950 - (performance.now() - t0); if (enter) { if (w > 0) await sleep(w / 1000); await this.calmed(); } if (!ok()) return;   // 刚打开时等卡片飞进来、画面顺了再开始准备
      this.clear(); const H = this.hold(); if (!await rest()) return; const A = new IdleArt(H, D, { seed: 1 + Math.floor(Math.random() * 1e6), blinkAt: 1.4 + Math.random() }); if (!await A.ready(H, im, rest) || this.H !== H) { A.free(); return; }
      this.A = A; this.ia = ia; this.ib = pic.querySelector('.d-ch.b img'); this.size(1); A.step(0); this.draw(); pic.querySelector('.d-ch.a').appendChild(H.cv); pic.querySelector('.d-ch.b').appendChild(H.c2); pic.classList.add('id-on'); this.play();
    } catch (e) { if (tok === this.tok) { this.clear(); console.warn('待机没开起来', e.message); } }
  },
  size(f) { const H = this.H, D = this.A.D, w = Math.min(D.w, Math.max(200, Math.round(this.ia.offsetWidth * (App.real ? 1 : App.S) * Math.min(3, devicePixelRatio || 1) * this.q * (App.lite ? .6 : 1)))); if (!f && Math.abs(w - H.cv.width) < 8) return; H.cv.width = H.c2.width = w; H.cv.height = H.c2.height = Math.round(w * D.h / D.w); },
  // 框里一层、探出框外一层，用同一次画出来的画面，前后关系照旧。框外那层下半截本来就看不见，不用搬
  draw() { const H = this.H, c = H.c2, h = Math.ceil(c.height * .8); this.A.draw(); H.g2.clearRect(0, 0, c.width, h); H.g2.drawImage(H.cv, 0, 0, c.width, h, 0, 0, c.width, h); },
  play() {
    if (this.run || !this.A || document.hidden || this.calm.matches) return; const me = this.run = {}; let last = 0, n = 0, s = 0; const f = t => {
      if (this.run !== me) return; if (!this.pic.isConnected) { this.off(); return; } const d = last ? (t - last) / 1000 : 0; last = t;
      if (d > 0 && d < .5) { n++; s += d; if (n >= 90) { if (s / n > .03 && this.q > .5) this.q = Math.max(.5, this.q * .8); n = s = 0; } }   // 平均不到 33 帧就把画布降小一级
      if (d > 0) { this.A.step(Math.min(.05, d)); this.size(); this.draw(); } requestAnimationFrame(f);
    }; requestAnimationFrame(f);
  },
  stop() { this.run = 0; },
  bare() { this.run = 0; if (this.pic) this.pic.classList.remove('id-on'); document.querySelectorAll('.id-cv').forEach(c => c.remove()); },
  clear() { this.bare(); if (this.A) { this.A.free(); this.A = null; } const H = this.H; if (H) H.cv.width = H.cv.height = H.c2.width = H.c2.height = 1; },
  // 关掉详情页：先停在最后一格，等窗口淡出完再清，不会闪一下
  off() { const tok = ++this.tok; this.stop(); setTimeout(() => { if (tok !== this.tok) return; this.clear(); this.pic = this.id = null; this.lost = 0; }, 400); },
};
document.addEventListener('visibilitychange', () => document.hidden ? Idle.stop() : Idle.play());
if (Idle.calm.addEventListener) Idle.calm.addEventListener('change', () => { if (!Idle.pic || !Idle.pic.isConnected) return; Idle.on(Idle.pic, Idle.id); });
