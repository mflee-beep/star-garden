/* 画面核心：背景、会呼吸和飘动的角色、粒子特效。
   角色是一张网格，在显卡上按姿势参数变形：呼吸、转头、头发和裙摆滞后摆动、前倾、挤压、伸手。 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const E = {
    lin: t => t, out: t => 1 - (1 - t) ** 3, out4: t => 1 - (1 - t) ** 4, in: t => t * t * t, in2: t => t * t, io: t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, sin: t => .5 - .5 * Math.cos(Math.PI * t),
    back: t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, inback: t => 2.7 * t * t * t - 1.7 * t * t, el: t => t === 0 || t === 1 ? t : 2 ** (-9 * t) * Math.sin((t * 9 - .75) * TAU / 3) + 1,
  };
  /* ---------- 时钟：所有动作都走它，倍速和暂停只改一个数 ---------- */
  const Clock = {
    t: 0, speed: 1, tw: [], ws: [],
    tween(o, to, d, e) {
      if (!(d > 0 || d <= 0)) d = .05; e = e || E.out; for (const q of this.tw) if (q.o === o) for (const k in to) delete q.to[k];
      return new Promise(r => { const from = {}; for (const k in to) from[k] = o[k]; if (d <= 0) { Object.assign(o, to); r(); return; } this.tw.push({ o, to: { ...to }, from, d, e, t: 0, r }); });
    },
    wait(d) { return d <= 0 ? Promise.resolve() : new Promise(r => this.ws.push({ d: d > 0 ? d : .05, r })); },   // 时间写错（不是数字）时当作 0.05 秒，不会永远等下去
    step(dt) {
      this.t += dt; const A = this.tw, done = [];
      for (let i = 0; i < A.length; i++) { const q = A[i]; q.t += dt; const k = q.t >= q.d ? 1 : q.e(q.t / q.d); for (const p in q.to) q.o[p] = q.from[p] + (q.to[p] - q.from[p]) * k; if (q.t >= q.d) { q.dead = 1; done.push(q.r); } }
      if (done.length) this.tw = A.filter(q => !q.dead);
      for (const w of this.ws) { w.d -= dt; if (w.d <= 0) { w.dead = 1; done.push(w.r); } } this.ws = this.ws.filter(w => !w.dead); for (const r of done) r();
    },
    flush() { const r = [...this.tw.map(q => { Object.assign(q.o, q.to); return q.r; }), ...this.ws.map(w => w.r)]; this.tw = []; this.ws = []; for (const f of r) f(); },
  };
  /* ---------- 着色器 ---------- */
  const VS = `
attribute vec2 a_p; uniform vec4 u_cam; uniform vec4 u_box; uniform vec4 u_a; uniform vec4 u_b; uniform vec4 u_rig; uniform vec4 u_c; uniform float u_t; uniform vec2 u_inv; varying vec2 v_uv; varying vec2 v_p;
void main(){
  vec2 p=a_p; vec2 q=p; float cx=u_rig.x, nk=u_rig.y, kind=u_rig.z, amt=u_rig.w; float br=u_a.x, sw=u_a.y, lean=u_a.z, sq=u_a.w; float head=u_b.x, reach=u_b.y, flap=u_b.z, wob=u_b.w; float asp=u_box.z/u_box.w;
  float up=smoothstep(.03,.22,p.y);
  if(kind>8.5){ q.x+=lean*p.y*.30/asp; } else if(kind<.5){
    float back=smoothstep(cx+.02,cx-.42,p.x), frt=smoothstep(cx+.03,cx+.21,p.x);
    float chest=exp(-pow((p.y-nk*.74)/.15,2.));
    q.x+=(p.x-cx)*br*.024*chest; q.y+=br*.0085*smoothstep(.05,nk,p.y);
    float hd=smoothstep(nk-.05,nk+.11,p.y); float an=head*hd; vec2 d=q-vec2(cx,nk); d.x*=asp; float c=cos(an), s=sin(an); d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y); d.x/=asp; q=vec2(cx,nk)+d;
    float low=.30+.70*(1.-smoothstep(.12,.98,p.y)); float rip=sin(u_t*2.3-p.y*6.0-back*2.4);
    q.x+=amt*back*up*(sw*.115*low+rip*.0125*low); q.y+=amt*back*up*(cos(u_t*1.9-p.y*4.5-back*2.)*.0065+abs(sw)*.018*low);
    float sk=smoothstep(nk*.86,nk*.25,p.y)*smoothstep(.015,.10,p.y); q.x+=sk*(sw*.045+(p.x-cx)*sin(u_t*2.05+p.y*7.)*.022);
    float arm=frt*exp(-pow((p.y-nk*.78)/.27,4.)); q.x+=reach*arm*.115; q.y+=reach*arm*.035+frt*exp(-pow((p.y-nk*.78)/.24,2.))*sin(u_t*1.55+.8)*.0055;
    q.x+=lean*pow(p.y,1.25)*.34/asp;
  } else if(kind<1.5){
    float w=sin(u_t*3.1-p.y*2.6)*.030+wob*sin(u_t*15.-p.y*5.)*.075; q.y*=1.+w*(.35+.65*p.y); q.x=cx+(q.x-cx)*(1.-w*.85+sin(p.y*5.-u_t*2.6)*.012); q.x+=lean*p.y*p.y*.34/asp+sw*.05*p.y*p.y;
  } else if(kind<2.5){
    float r=abs(p.x-cx); float wing=smoothstep(.02,.45,r)*smoothstep(nk-.12,nk+.32,p.y); q.y-=wing*(flap*.5+.5)*.30*(p.y-nk+.25); q.x+=wing*flap*.05*sign(p.x-cx); q.y+=sin(u_t*2.4-p.x*4.)*.016; float tail=smoothstep(cx+.05,1.,p.x)*smoothstep(nk+.05,nk-.25,p.y); q.x+=tail*sin(u_t*2.6-p.x*5.)*.02; q.y+=tail*sin(u_t*2.6-p.x*6.)*.03; q.x+=lean*p.y*.34/asp;
  } else {
    float chest=smoothstep(.2,.8,p.y); q.y+=br*.012*chest; q.x+=(p.x-cx)*br*.012*chest; float an=head*smoothstep(nk-.12,nk+.1,p.y)*(1.-smoothstep(cx-.1,cx+.25,p.x)); vec2 d=q-vec2(cx-.1,nk); d.x*=asp; float c=cos(an), s=sin(an); d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y); d.x/=asp; q=vec2(cx-.1,nk)+d; q.x+=lean*pow(p.y,1.4)*.34/asp+sin(u_t*1.3-p.y*3.)*.004*chest; q.x+=amt*sin(u_t*1.8-p.y*5.+p.x*3.)*.012*up;
  }
  q.y*=1.+sq; q.x=cx+(q.x-cx)*(1.-sq*.62);
  vec2 w=vec2((q.x-cx)*u_box.z*u_c.x, q.y*u_box.w); float c2=cos(u_c.y), s2=sin(u_c.y); vec2 pv=vec2(0.,u_box.w*.45); w-=pv; w=vec2(c2*w.x-s2*w.y,s2*w.x+c2*w.y)+pv;
  vec2 P=vec2(u_box.x+w.x, u_box.y-w.y*u_c.z); gl_Position=vec4(P.x*u_cam.x+u_cam.z, P.y*u_cam.y+u_cam.w, 0., 1.); v_uv=vec2(p.x,kind>8.5?p.y:1.-p.y); v_p=p;
}`;
  const HP = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`;   // 手机上低精度的贴图坐标会让边缘发糊，能用高精度就用
  const FS = HP + `varying vec2 v_uv; varying vec2 v_p; uniform sampler2D u_s; uniform vec4 u_tint; uniform vec4 u_ol; uniform vec4 u_d; uniform vec2 u_inv; uniform vec4 u_q;
vec4 tap(float x, float y){ return texture2D(u_s, v_uv + vec2(x, y) * u_q.xy); }
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
// 骨骼小人的画布是屏幕的两倍大：一个屏幕像素里转个角度取四点，再把线条提清楚一点
void main(){ vec4 c; if(u_q.w>.5){ c=.25*(tap(.125,.375)+tap(.375,-.125)+tap(-.125,-.375)+tap(-.375,.125)); vec4 b=.25*(tap(1.,0.)+tap(-1.,0.)+tap(0.,1.)+tap(0.,-1.)); c.rgb=clamp(c.rgb+(c.rgb-b.rgb/max(b.a,.004)*c.a)*u_q.z,0.,c.a); } else c=texture2D(u_s,v_uv); if(u_d.w>0.){ c.rgb*=u_d.w; }
  c.rgb=mix(c.rgb,u_tint.rgb*c.a,u_tint.a);
  if(u_d.x>0.){ float k=n(v_uv*9.)*.62+n(v_uv*23.)*.28+(1.-v_p.y)*.10; float e=smoothstep(u_d.x-.012,u_d.x+.012,k); float g=1.-smoothstep(u_d.x,u_d.x+.09,k); c.rgb=mix(c.rgb,(u_ol.rgb*1.2+.25)*c.a,g); c*=e; }
  if(u_ol.a>0.){ float a=0.; for(int i=0;i<8;i++){ float t=float(i)*.7854; a=max(a,texture2D(u_s,v_uv+vec2(cos(t),sin(t))*u_inv).a); } float o=a*(1.-c.a)*u_ol.a; c+=vec4(u_ol.rgb*o,o); }
  gl_FragColor=c*u_d.y; }`;
  const PV = `attribute vec2 a_p; attribute vec2 a_u; attribute vec4 a_c; attribute float a_k; uniform vec4 u_cam; varying vec2 v_u; varying vec4 v_c; varying float v_k; void main(){ gl_Position=vec4(a_p.x*u_cam.x+u_cam.z,a_p.y*u_cam.y+u_cam.w,0.,1.); v_u=a_u; v_c=a_c; v_k=a_k; }`;
  const PF = HP + `varying vec2 v_u; varying vec4 v_c; varying float v_k; uniform sampler2D u_s; uniform float u_f; void main(){ vec4 t=texture2D(u_s,v_u); float a=t.a*v_c.a; vec3 c=mix(v_c.rgb,vec3(1.),t.r*t.r*v_k*.85); if(u_f>.5) c=t.rgb/max(t.a,.004)*v_c.rgb; gl_FragColor=vec4(c*a,a*(1.-v_k)); }`;
  const BV = `attribute vec2 a_p; uniform vec4 u_r; varying vec2 v_u; void main(){ v_u=u_r.xy+vec2(a_p.x,1.-a_p.y)*u_r.zw; gl_Position=vec4(a_p*2.-1.,0.,1.); }`;
  const BF = HP + `varying vec2 v_u; uniform sampler2D u_s; uniform vec4 u_k; void main(){ vec3 c=texture2D(u_s,v_u).rgb; c=mix(c,u_k.rgb,u_k.a); gl_FragColor=vec4(c,1.); }`;
  /* ---------- 粒子图集 ---------- */
  function atlas() {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), R = {}; let i = 0;
    const cell = (n, fn, s = 1) => { const x = (i % 4) * 256, y = Math.floor(i / 4) * 256; i++; g.save(); g.beginPath(); g.rect(x, y, 256, 256); g.clip(); g.translate(x + 128, y + 128); fn(); g.restore(); R[n] = [(x + 2) / 1024, (y + 2) / 1024, 252 / 1024, 252 / 1024]; };
    const rad = (r, st) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); for (const [k, a, l] of st) q.addColorStop(k, `rgba(${l == null ? 255 : l},${l == null ? 255 : l},${l == null ? 255 : l},${a})`); return q; };
    cell('glow', () => { g.fillStyle = rad(124, [[0, 1], [.18, .72], [.45, .24], [.75, .05], [1, 0]]); g.fillRect(-128, -128, 256, 256); });
    cell('spark', () => { g.scale(1, .16); g.fillStyle = rad(122, [[0, 1], [.35, .8], [1, 0]]); g.beginPath(); g.arc(0, 0, 122, 0, TAU); g.fill(); });
    cell('star', () => { g.fillStyle = rad(60, [[0, 1], [1, 0]]); g.globalAlpha = .55; g.fillRect(-60, -60, 120, 120); g.globalAlpha = 1; g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 15 : 120, a = k * TAU / 8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
    cell('ring', () => { const q = g.createRadialGradient(0, 0, 78, 0, 0, 122); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.62, 'rgba(255,255,255,.35)'); q.addColorStop(.84, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-128, -128, 256, 256); });
    cell('petal', () => { const q = g.createLinearGradient(-90, 0, 90, 0); q.addColorStop(0, 'rgba(150,150,150,1)'); q.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = q; g.beginPath(); g.moveTo(-104, 0); g.bezierCurveTo(-50, -92, 60, -78, 104, -14); g.bezierCurveTo(86, -2, 86, 8, 104, 18); g.bezierCurveTo(56, 72, -50, 78, -104, 0); g.fill(); });
    cell('feather', () => { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.moveTo(-118, 6); g.bezierCurveTo(-60, -44, 40, -46, 116, 0); g.bezierCurveTo(50, 30, -40, 36, -118, 6); g.fill(); g.strokeStyle = 'rgba(120,120,120,.7)'; g.lineWidth = 4; g.beginPath(); g.moveTo(-122, 8); g.quadraticCurveTo(0, -10, 112, 0); g.stroke(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 5; for (const x of [-40, 10, 52]) { g.beginPath(); g.moveTo(x, 2); g.lineTo(x - 26, 44); g.stroke(); } });
    cell('smoke', () => { for (const [x, y, r, a] of [[0, 0, 96, .5], [-34, 14, 62, .4], [36, -10, 66, .4], [8, 34, 56, .35], [-10, -36, 58, .35]]) { g.save(); g.translate(x, y); g.fillStyle = rad(r, [[0, a, 230], [.5, a * .6, 220], [1, 0, 200]]); g.fillRect(-128, -128, 256, 256); g.restore(); } });
    cell('arc', () => { g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 40, 116, Math.PI * 1.06, Math.PI * 1.94); g.arc(0, 78, 128, Math.PI * 1.86, Math.PI * 1.14, true); g.closePath(); g.shadowColor = '#fff'; g.shadowBlur = 14; g.fill(); });
    cell('flame', () => { const q = g.createRadialGradient(0, 44, 8, 0, 20, 118); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.45, 'rgba(200,200,200,.85)'); q.addColorStop(1, 'rgba(90,90,90,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(4, -120); g.bezierCurveTo(30, -60, 92, -18, 76, 48); g.bezierCurveTo(62, 112, -62, 112, -76, 48); g.bezierCurveTo(-86, 2, -44, -18, -36, -56); g.bezierCurveTo(-20, -36, -8, -60, 4, -120); g.fill(); });
    cell('drop', () => { const q = g.createRadialGradient(-14, 26, 6, 0, 30, 74); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(190,190,190,.9)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -112); g.bezierCurveTo(18, -50, 66, -10, 62, 36); g.bezierCurveTo(56, 104, -56, 104, -62, 36); g.bezierCurveTo(-66, -10, -18, -50, 0, -112); g.fill(); });
    cell('ice', () => { g.beginPath(); g.moveTo(0, -122); g.lineTo(30, -30); g.lineTo(22, 118); g.lineTo(-22, 118); g.lineTo(-30, -30); g.closePath(); const q = g.createLinearGradient(-30, 0, 30, 0); q.addColorStop(0, 'rgba(170,170,170,.95)'); q.addColorStop(.48, 'rgba(255,255,255,1)'); q.addColorStop(.52, 'rgba(120,120,120,.95)'); q.addColorStop(1, 'rgba(210,210,210,.95)'); g.fillStyle = q; g.fill(); });
    cell('burst', () => { g.fillStyle = '#fff'; g.beginPath(); for (let k = 0; k < 28; k++) { const r = k % 2 ? 26 + (k * 7 % 11) : 78 + (k * 37 % 44), a = k * TAU / 28; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); });
    cell('note', () => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-38, 62, 32, 24, -.4, 0, TAU); g.fill(); g.beginPath(); g.ellipse(54, 44, 32, 24, -.4, 0, TAU); g.fill(); g.fillRect(-14, -84, 12, 150); g.fillRect(74, -104, 12, 150); g.beginPath(); g.moveTo(-14, -84); g.lineTo(86, -106); g.lineTo(86, -66); g.lineTo(-14, -44); g.fill(); });
    cell('page', () => { g.fillStyle = 'rgba(255,255,255,.96)'; g.beginPath(); g.moveTo(-70, -92); g.quadraticCurveTo(10, -112, 76, -84); g.lineTo(66, 92); g.quadraticCurveTo(-6, 70, -80, 90); g.fill(); g.strokeStyle = 'rgba(110,110,110,.6)'; g.lineWidth = 6; for (let y = -56; y < 64; y += 26) { g.beginPath(); g.moveTo(-50, y); g.lineTo(46, y - 4); g.stroke(); } });
    cell('plus', () => { g.fillStyle = '#fff'; const r = 34, l = 98; g.beginPath(); g.moveTo(-r, -l); g.lineTo(r, -l); g.lineTo(r, -r); g.lineTo(l, -r); g.lineTo(l, r); g.lineTo(r, r); g.lineTo(r, l); g.lineTo(-r, l); g.lineTo(-r, r); g.lineTo(-l, r); g.lineTo(-l, -r); g.lineTo(-r, -r); g.fill(); });
    cell('solid', () => { g.fillStyle = '#fff'; g.fillRect(-128, -128, 256, 256); });
    return [c, R];
  }
  function circleTex() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256); g.strokeStyle = g.fillStyle = '#fff'; g.shadowColor = '#fff'; g.shadowBlur = 9;
    const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }; ring(244, 5); ring(228, 2); ring(176, 3); ring(104, 2.5); ring(92, 1.5);
    for (const o of [0, TAU / 12]) { g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k * TAU / 3 * (k > 3 ? 1 : 1) + o * 2; if (k < 4) g.lineTo(Math.cos(a - Math.PI / 2) * 176, Math.sin(a - Math.PI / 2) * 176); } g.stroke(); }
    for (let k = 0; k < 36; k++) { g.save(); g.rotate(k * TAU / 36); g.fillRect(-1.5, -222, 3, k % 3 ? 10 : 24); g.restore(); }
    for (let k = 0; k < 12; k++) { g.save(); g.rotate(k * TAU / 12); g.translate(0, -202); g.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? 3 : (k % 2 ? 9 : 14), a = j * TAU / 8; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.restore(); }
    for (let k = 0; k < 6; k++) { g.save(); g.rotate(k * TAU / 6); g.lineWidth = 2; g.beginPath(); g.ellipse(0, -54, 17, 40, 0, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, -138, 12, 0, TAU); g.stroke(); g.restore(); } return c;
  }
  // 拖尾贴图：横向是新旧，纵向是刀尖到刀根。刀尖一线最亮，里面有一丝丝的流光
  function trailTex() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'), I = g.createImageData(256, 64), d = I.data; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, L = Array.from({ length: 64 }, () => rnd());
    for (let y = 0; y < 64; y++) for (let x = 0; x < 256; x++) { const v = y / 63, u = x / 255, e = Math.exp(-(((v - .07) / .06) ** 2)), w = (1 - v) ** 1.35, s = .62 + .38 * L[y] * (1 - u * .4), a = clamp(e + w * s * .82, 0, 1) * Math.min(1, v * 30), i = (y * 256 + x) * 4, r = Math.round(255 * clamp(e * 1.1 + w * .35, 0, 1)); d[i] = d[i + 1] = d[i + 2] = r; d[i + 3] = Math.round(255 * a); } g.putImageData(I, 0, 0); return c;
  }
  // 幻彩光盾：和瑾虹手里的盾同一个样子，半透明的虹彩水晶，边是白的，正中一颗八角星
  function aegisTex() {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.translate(256, 256); g.lineJoin = 'round';
    const half = [[0, -236], [58, -198], [126, -188], [150, -170], [150, -34], [136, 60], [86, 156], [0, 240]], P = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])], poly = (L, k = 1) => { g.beginPath(); L.forEach(([x, y], i) => i ? g.lineTo(x * k, y * k) : g.moveTo(x * k, y * k)); g.closePath(); };
    // 羽翼在盾后面
    for (const m of [-1, 1]) for (let k = 3; k >= 0; k--) { g.beginPath(); g.moveTo(m * 140, -160 + k * 46); g.quadraticCurveTo(m * (204 + k * 2), -200 + k * 50, m * (240 - k * 17), -232 + k * 64); g.quadraticCurveTo(m * (214 - k * 10), -140 + k * 50, m * 138, -112 + k * 46); g.closePath(); const q = g.createLinearGradient(m * 140, 0, m * 236, -60); q.addColorStop(0, 'rgba(214,200,255,.85)'); q.addColorStop(1, 'rgba(255,255,255,.95)'); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(150,130,215,.9)'; g.lineWidth = 3; g.stroke(); }
    const f = g.createLinearGradient(-150, -210, 150, 230); [['255,206,232', 0], ['255,238,186', .2], ['196,250,220', .4], ['176,224,255', .6], ['214,190,255', .8], ['255,204,234', 1]].forEach(([q, k]) => f.addColorStop(k, `rgba(${q},.66)`)); poly(P); g.fillStyle = f; g.fill();
    // 切面：从中心向外的一块块三角，明暗不一样
    P.forEach((p, i) => { const q = P[(i + 1) % P.length]; g.beginPath(); g.moveTo(0, -20); g.lineTo(...p); g.lineTo(...q); g.closePath(); g.fillStyle = `rgba(255,255,255,${[.34, .06, .22, .02, .28, .1, .36][i % 7]})`; g.fill(); }); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.beginPath(); for (const p of P) { g.moveTo(0, -20); g.lineTo(...p); } g.stroke();
    g.shadowColor = '#b79bff'; g.shadowBlur = 14; g.strokeStyle = '#ffffff'; g.lineWidth = 11; poly(P); g.stroke(); g.shadowBlur = 0; g.strokeStyle = 'rgba(168,140,232,.95)'; g.lineWidth = 2.5; poly(P, 1.028); g.stroke(); g.strokeStyle = 'rgba(236,200,120,.95)'; g.lineWidth = 4; poly(P, .9); g.stroke();
    const st = (r0, r1, r2, col) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8 - Math.PI / 2, r = k % 2 ? r0 : k % 4 ? r1 : r2; g.lineTo(Math.cos(a) * r, -20 + Math.sin(a) * r); } g.closePath(); g.fill(); }; st(28, 62, 98, 'rgba(176,150,236,.95)'); st(23, 54, 88, '#ffffff'); return c;
  }
  const BIG = { circle: '_circle', aegis: '_aegis' }, OWN = { _aegis: 1 };   // 图案大、单独占一张贴图的粒子
  const hex = {}; const rgb = c => hex[c] || (hex[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255));
  /* ---------- 舞台 ---------- */
  const GX = 18, GY = 22, MAXP = 1400;
  const Stage = {
    E, Clock, rgb, lerp, clamp, W: 1920, H: 1080, VH: 1080, ox: 0, cam: { x: 0, y: 0, z: 1, sh: 0, r: 0 }, tex: {}, actors: [], P: [], bg: { a: null, b: null, k: 1 }, dim: { a: 0, r: .05, g: .06, b: .2 }, amb: null, q: 1, on: {}, ready: false,
    init(canvas) {
      this.cv = canvas; const o = { alpha: false, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: false }; let g = canvas.getContext('webgl2', o); this.g2 = !!g; if (!g) g = canvas.getContext('webgl', o) || canvas.getContext('experimental-webgl', o); if (!g) return false; this.gl = g;
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.drd = null; this.setup(); for (const k in this.tex) this.upload(k, this.tex[k].img); });
      this.setup(); return true;
    },
    setup() {
      const g = this.gl, mk = (v, f, at) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) console.error('shader', g.getShaderInfoLog(h)); g.attachShader(p, h); } at.forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); const u = {}; const N = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < N; i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); } return { p, u }; };
      this.ps = mk(VS, FS, ['a_p']); this.pp = mk(PV, PF, ['a_p', 'a_u', 'a_c', 'a_k']); this.pb = mk(BV, BF, ['a_p']);
      const v = [], ix = []; for (let y = 0; y <= GY; y++) for (let x = 0; x <= GX; x++) v.push(x / GX, y / GY); for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const a = y * (GX + 1) + x; ix.push(a, a + 1, a + GX + 1, a + 1, a + GX + 2, a + GX + 1); }
      this.vb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.vb); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW); this.ib = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), g.STATIC_DRAW); this.ni = ix.length;
      this.qb = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.qb); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW);
      this.pv = new Float32Array(MAXP * 4 * 9); this.pbuf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.pbuf); g.bufferData(g.ARRAY_BUFFER, this.pv.byteLength, g.DYNAMIC_DRAW); const pi = new Uint16Array(MAXP * 6); for (let i = 0; i < MAXP; i++) pi.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6); this.pib = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.pib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, pi, g.STATIC_DRAW);
      const [ac, R] = atlas(); this.R = R; this.upload('_atlas', ac); this.upload('_circle', circleTex()); this.upload('_aegis', aegisTex()); this.upload('_trail', trailTex()); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.disable(g.DEPTH_TEST);
    },
    /* 手机屏幕小、显存少：招式特效图缩到六成再交给显卡，看不出差别，显存省六成。小人自己的贴图不缩，脸和衣服照样清楚 */
    lite: matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 600,
    small(k, img) { const W = img.naturalWidth || img.width, H = img.naturalHeight || img.height; if (!this.lite || !/^(q|k|ty|cl|fy|el|wt)_/.test(k) || Math.max(W, H) < 300) return img; const c = document.createElement('canvas'), x = c.getContext('2d'); if (!x) return img; c.width = Math.round(W * .62); c.height = Math.round(H * .62); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c; },
    upload(k, img) {
      const g = this.gl, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const src = this.small(k, img); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); const w = src.naturalWidth || src.width, h = src.naturalHeight || src.height; if (src !== img) src.width = src.height = 0; const pot = !(w & (w - 1)) && !(h & (h - 1)), mip = this.g2 || pot;
      if (mip) g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return this.tex[k] = { t, w, h, img };
    },
    // 登记一张大图当粒子用。own：1 保留图自己的颜色，0 按粒子颜色染色
    sheet(n, k, own) { BIG[n] = k; OWN[k] = own ? 1 : 0; },
    /* 打击感：stop 是命中瞬间的停顿，slow 是慢动作。都按真实时间算，倍速越高越短 */
    hs: 0, slo: 0, slk: 1, stop(t) { this.hs = Math.max(this.hs, t / Math.max(1, Clock.speed)); }, slow(k, t) { this.slk = k; this.slo = t / Math.max(1, Clock.speed); },
    // 武器拖尾：每一步记下刀身两端的位置，连成一条会淡出的彩带。cols 是沿着彩带变化的颜色
    T: [], trail(o) { const q = { p: [], l: .16, cols: [[1, 1, 1]], k: .8, a: 1, on: 1, z: 1, ...o }; this.T.push(q); return q; },
    ribbons(z, cam, dt) {
      for (const q of this.T) { if (q.z !== z || q.p.length < 2) continue; this.n = 0; const P = q.p, C = q.cols, m = C.length; for (let i = 1; i < P.length; i++) { const A = P[i - 1], B = P[i], u0 = clamp(A.t / q.l, 0, 1), u1 = clamp(B.t / q.l, 0, 1); if (this.n >= MAXP) break; const v = this.pv; let o = this.n++ * 36; for (let j = 0; j < 4; j++) { const s = j & 1 ? B : A, u = j & 1 ? u1 : u0, e = j & 2, w = (u * (m - 1) + (e ? 0 : .7) + this.rt * 1.2) % m, i0 = Math.floor(w), f = w - i0, c0 = C[i0 % m], c1 = C[(i0 + 1) % m], sh = e ? 0 : u * u * .45; v[o++] = e ? s.x1 : s.x0 + (s.x1 - s.x0) * sh; v[o++] = e ? s.y1 : s.y0 + (s.y1 - s.y0) * sh; v[o++] = .01 + u * .98; v[o++] = e ? .02 : .98; for (let h = 0; h < 3; h++) v[o++] = c0[h] + (c1[h] - c0[h]) * f; v[o++] = q.a * (1 - u) ** 1.25; v[o++] = q.k; } } this.flushP('_trail', cam); }
    },
    // 用不到的大图从显存里删掉；要再用时重新上传
    drop(k) { const t = this.tex[k]; if (t) { this.gl.deleteTexture(t.t); delete this.tex[k]; for (const n in BIG) if (BIG[n] === k) { delete BIG[n]; delete OWN[k]; } } },
    size(W, cssW, cssH, dpr) { this.W = W; const cap = this.cap || (this.lite ? 4.2e6 : 6.4e6); let r = dpr * this.q; if (cssW * cssH * r * r > cap) r = Math.sqrt(cap / (cssW * cssH)); const w = Math.max(2, Math.round(cssW * r)), h = Math.max(2, Math.round(cssH * r)); if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; } },
    setBg(k, d = .6) { if (this.bg.b === k) return; this.bg.a = this.bg.b || k; this.bg.b = k; this.bg.k = this.bg.a === k ? 1 : 0; Clock.tween(this.bg, { k: 1 }, d, E.sin); },
    shake(v) { this.cam.sh = Math.min(46, Math.max(this.cam.sh, v)); },
    // 巨物砸地：震得比平时狠，手机也跟着震一下（iPhone 不支持，会自动跳过）
    quake(v) { this.cam.sh = Math.max(this.cam.sh, v); if (this.lite && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) try { navigator.vibrate(Math.round(v * 2.4)); } catch (e) { } },
    /* 粒子：x,y 位置 v 速度 g 重力 dr 阻力 l 寿命 s0→s1 大小 r 角度 vr 旋转 c 颜色 a 不透明度 k 1=发光 st 拉伸 dl 延迟 */
    fk: 1, add(o) { if (this.P.length >= MAXP - 60) return null; const p = { cell: 'glow', x: 0, y: 0, vx: 0, vy: 0, g: 0, dr: 0, l: .5, t: 0, s0: 30, s1: 0, r: 0, vr: 0, c: '#ffffff', a: 1, k: 1, st: 1, dl: 0, fin: .08, fout: .5, z: 1, ease: null, wob: 0, ...o }; if (typeof p.c === 'string') p.c = rgb(p.c); if (this.fk !== 1 && !p.raw) { p.s0 *= this.fk; p.s1 *= this.fk; } this.P.push(p); return p; },
    burst(n, fn) { n = Math.round(n * this.q ** .5); for (let i = 0; i < n; i++) this.add(fn(i, n)); },
    actor(o) { const a = new Actor(o); this.actors.push(a); return a; },
    /* 法相登场的云海：底下厚、上面薄。veil 是一层“看不见的演员”，把 z 为 .5 的特效画在法相前面、人物后面；unmist 换回战场时一起收走 */
    veil() { const v = { u: { id: '_veil', st: {} }, top: -.5, vis: 1, x: 0, y: 0, w: 1, h: 1, dy: 0, ox: 0, oy: 0, noShadow: 1, nm: '', update() { }, draw(g, S, cam) { S.n = 0; for (const p of S.P) if (p.z === .5 && p.dl <= 0) S.pp1(p); S.flushP('_atlas', cam); S.circ(.5, cam); } }; this.actors.push(v); return v; },
    mist(c, c2, a = .8, z = .5) { const W = this.W, N = this.lite ? 16 : 32, R = (a, b) => a + Math.random() * (b - a); for (let i = 0; i < N; i++) { const q = i / (N - 1), s = R(360, 620) * (.8 + q * .5); this.add({ raw: 1, mi: 1, cell: 'q_puff', x: R(-80, W + 80), y: 800 + q * 300 + R(-18, 18), vx: R(-22, 22), l: R(7.5, 9.5), s0: s, s1: s * 1.2, st: 1.5, sy: .55, r: R(-.25, .25), vr: R(-.03, .03), c: i % 3 ? c : c2, k: .04, a: a * (.16 + .62 * q), fin: .07, fout: .82, z }); } },
    unmist() { for (const p of this.P) if (p.mi) p.l = 0; },
    remove(a) { const i = this.actors.indexOf(a); if (i >= 0) this.actors.splice(i, 1); },
    clear() { this.actors.length = 0; this.P.length = 0; this.T.length = 0; this.hs = this.slo = 0; Object.assign(this.dim, { a: 0, r: .05, g: .06, b: .2 }); Object.assign(this.cam, { x: 0, y: 0, z: 1, sh: 0, r: 0 }); this.amb = null; },
    // 小人贴图按屏幕大小载入：手机屏幕小，先缩小再交给显卡，省显存；电脑和平板用原尺寸
    async fit(im) { const z = Math.max(.5, this.cv.height / 1400), W = im.naturalWidth || im.width, H = im.naturalHeight || im.height; if (z > .86 || W < 900 || !window.createImageBitmap) return im; try { return await createImageBitmap(im, { resizeWidth: Math.round(W * z), resizeHeight: Math.round(H * z), resizeQuality: 'high', premultiplyAlpha: 'none' }); } catch (e) { return im; } },
    /* 骨骼小人用的取样参数：一个屏幕像素是贴图坐标的多少。w、h 是小人画布在舞台上的大小 */
    dollq(g, u, cam, w, h) { if (u.u_q) { const kx = Math.abs(cam[0]) * this.cv.width / 2 * w, ky = Math.abs(cam[1]) * this.cv.height / 2 * h; g.uniform4f(u.u_q, 1 / Math.max(8, kx), 1 / Math.max(8, ky), this.shp ?? .45, 1); } },
    // 小人画布该多大：屏幕上的两倍，16 的倍数
    dollpx(h, U, cap = 2048) { return Math.max(384, Math.min(cap, Math.ceil(this.cv.height / this.VH * h * U * 2 / 16) * 16)); },
    // 小人专用的 Spine 画笔：高精度坐标，贴图取清楚的那一层
    dollrd() { if (this.drd) return this.drd; const g = this.gl, o = g.shaderSource; g.shaderSource = (s, t) => o.call(g, s, t.replace('precision mediump float;', 'precision highp float;').replace('texture2D(u_texture, v_texCoords);\n}', 'texture2D(u_texture, v_texCoords, -0.3);\n}').replace(/v_color \* texture2D\(u_texture, v_texCoords\)/, 'v_color * texture2D(u_texture, v_texCoords, -0.3)')); try { this.drd = new spine.SceneRenderer(this.cv, Mascot.ctx, false); } finally { delete g.shaderSource; if (g.shaderSource !== o) g.shaderSource = o; } return this.drd; },
    camv() { const c = this.cam, t = this.rt * 34, sx = c.sh ? (Math.sin(t * 1.7) + Math.sin(t * 2.9 + 1)) * .5 * c.sh : 0, sy = c.sh ? (Math.sin(t * 2.1 + 2) + Math.sin(t * 3.3)) * .5 * c.sh : 0; const z = c.z, X = this.W / 2 - this.ox + c.x + sx, Y = 540 + c.y + sy, kx = 2 / this.W * z, ky = 2 / this.VH * z; return [kx, -ky, -X * kx, Y * ky, sx, sy]; },
    rt: 0, tilt: 0,   // tilt：地面的俯视程度，0 是平视；影子和法阵按它压扁
    frame(dt) {
      if (this.lost) return; this.rt += dt; let sk = 1; if (this.hs > 0) { this.hs -= dt; sk = .025; } else if (this.slo > 0) { this.slo -= dt; sk = this.slk; } const sdt = dt * Clock.speed * sk; Clock.step(sdt); const c = this.cam; c.sh *= Math.exp(-sdt * 9); if (c.sh < .3) c.sh = 0; for (const f in this.on) this.on[f](sdt, dt); for (const a of this.actors) try { a.update(sdt, dt); } catch (e) { if (!a.bug) { a.bug = 1; console.error('小人动作出错', a.id || (a.u && a.u.id) || '', e); } } this.parts(sdt); for (const q of this.T) { for (const p of q.p) p.t += sdt; while (q.p.length && q.p[0].t > q.l) q.p.shift(); } this.T = this.T.filter(q => q.on || q.p.length > 1); this.draw();
    },
    parts(dt) { const P = this.P; let j = 0; for (let i = 0; i < P.length; i++) { const p = P[i]; if (p.dl > 0) { p.dl -= dt; P[j++] = p; continue; } p.t += dt; if (p.t >= p.l) { if (p.end) p.end(p); continue; } if (p.path) p.path(p, p.t / p.l); else { const d = Math.exp(-p.dr * dt); p.vx *= d; p.vy = p.vy * d + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.wob) p.x += Math.sin(p.t * 3 + p.wob) * 26 * dt; } p.r += p.vr * dt; if (p.trail && (p.tt = (p.tt || 0) + dt) > .012) { p.tt = 0; p.trail(p); } P[j++] = p; } P.length = j; },
    draw() {
      const g = this.gl, W = this.W, cam = this.camv(); for (const a of this.actors) if (a.pre && a.vis > .004) a.pre(g, this); g.viewport(0, 0, this.cv.width, this.cv.height);
      const B = this.bg; g.disable(g.BLEND); if (B.b && this.tex[B.b]) { if (B.k < 1 && this.tex[B.a]) { this.quad(B.a, cam, 1, 0); g.enable(g.BLEND); g.blendColor(0, 0, 0, B.k); g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA); this.quad(B.b, cam, 1, 1); } else this.quad(B.b, cam, 1, 1); } else { g.clearColor(.55, .74, .93, 1); g.clear(g.COLOR_BUFFER_BIT); }
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); const A = this.actors.filter(a => a.vis > .004).sort((a, b) => (a.top || 0) - (b.top || 0) || a.y + a.dy - b.y - b.dy);
      // 影子和角色后面的特效
      this.n = 0; for (const a of A) if (!a.noShadow) { const f = a.fly ? .62 : 1 - clamp(a.oy, 0, 200) / 320; const sw = Math.min(a.w, a.h * .95) * (this.tilt ? .92 : .62) * f, sh = this.tilt ? sw * this.tilt : a.h * .105 * f; this.push(this.R.glow, a.x + a.ox, a.y + a.dy + (a.fly ? 74 : this.tilt ? -4 : 0), sw, sh, 0, [.05, .05, .16], (this.tilt ? .85 : .62) * a.vis * f, 0); }
      for (const p of this.P) if (p.z === 0 && p.dl <= 0) this.pp1(p); this.flushP('_atlas', cam); this.circ(0, cam); this.ribbons(0, cam);
      for (const a of A) { const c = a.cut != null; if (c) { const y = ((a.cut * cam[1] + cam[3]) + 1) / 2 * this.cv.height; g.enable(g.SCISSOR_TEST); g.scissor(0, Math.max(0, Math.round(y)), this.cv.width, this.cv.height); } a.draw(g, this, cam); if (c) g.disable(g.SCISSOR_TEST); } if (this.mid) this.mid(cam);   // cut：从地里升起来时，地面线以下不画
      this.n = 0; for (const p of this.P) if (p.z === 1 && p.dl <= 0) this.pp1(p); this.flushP('_atlas', cam); this.circ(1, cam); this.ribbons(1, cam); if (this.P.some(p => p.z === 2)) { this.n = 0; for (const p of this.P) if (p.z === 2 && p.dl <= 0) this.pp1(p); this.flushP('_atlas', cam); this.circ(2, cam); }
    },
    quad(k, cam) { const g = this.gl, t = this.tex[k], P = this.pb; g.useProgram(P.p); g.bindBuffer(g.ARRAY_BUFFER, this.qb); this.attr(1); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindTexture(g.TEXTURE_2D, t.t); const va = this.W / this.VH, ta = t.w / t.h, pr = this.par || .72, over = 1.035 * (1 + (this.cam.z - 1) * pr); let sw = 1 / over, sh = 1 / over; if (va > ta) sh *= ta / va; else sw *= va / ta; const px = (this.cam.x * pr + cam[4] * .8) / this.W * sw, py = (this.cam.y * pr + cam[5] * .8) / this.VH * sh; const fx = this.bgx == null ? .5 : this.bgx, fy = va > ta ? .82 : .5; g.uniform4f(P.u.u_r, clamp((1 - sw) * fx + px, 0, 1 - sw), clamp((1 - sh) * fy + py, 0, 1 - sh), sw, sh); const d = this.dim; g.uniform4f(P.u.u_k, d.r, d.g, d.b, d.a); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); },
    attr(n) { const g = this.gl; for (let i = 0; i < 4; i++) i < n ? g.enableVertexAttribArray(i) : g.disableVertexAttribArray(i); },
    pp1(p) { if (BIG[p.cell]) return; const k = p.t / p.l, e = p.ease ? p.ease(k) : k, s = p.s0 + (p.s1 - p.s0) * e; let a = p.a; if (k < p.fin) a *= k / p.fin; if (k > p.fout) a *= 1 - (k - p.fout) / (1 - p.fout); if (p.tw) a *= .55 + .45 * Math.sin(p.t * p.tw + p.x); this.push(this.R[p.cell], p.x, p.y, s * p.st, s * (p.sy || 1), p.face ? Math.atan2(p.vy, p.vx) : p.r, p.c, a, p.k); },
    push(R, x, y, w, h, r, c, a, k) { if (this.n >= MAXP || a <= .002) return; const v = this.pv; let o = this.n++ * 36; const cs = Math.cos(r), sn = Math.sin(r), hw = w / 2, hh = h / 2; for (let i = 0; i < 4; i++) { const X = i & 1 ? hw : -hw, Y = i & 2 ? hh : -hh; v[o++] = x + X * cs - Y * sn; v[o++] = y + X * sn + Y * cs; v[o++] = R[0] + (i & 1 ? R[2] : 0); v[o++] = R[1] + (i & 2 ? R[3] : 0); v[o++] = c[0]; v[o++] = c[1]; v[o++] = c[2]; v[o++] = a; v[o++] = k; } },
    flushP(tex, cam) { const n = this.n, g = this.gl; this.n = 0; if (!n) return; const P = this.pp; g.useProgram(P.p); g.bindBuffer(g.ARRAY_BUFFER, this.pbuf); g.bufferSubData(g.ARRAY_BUFFER, 0, this.pv.subarray(0, n * 36)); this.attr(4); g.vertexAttribPointer(0, 2, g.FLOAT, false, 36, 0); g.vertexAttribPointer(1, 2, g.FLOAT, false, 36, 8); g.vertexAttribPointer(2, 4, g.FLOAT, false, 36, 16); g.vertexAttribPointer(3, 1, g.FLOAT, false, 36, 32); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, this.pib); g.bindTexture(g.TEXTURE_2D, this.tex[tex].t); g.uniform4f(P.u.u_cam, cam[0], cam[1], cam[2], cam[3]); g.uniform1f(P.u.u_f, OWN[tex] ? 1 : 0); g.drawElements(g.TRIANGLES, n * 6, g.UNSIGNED_SHORT, 0); },
    circ(z, cam) { for (const c in BIG) this.big(c, z, cam); },
    big(cell, z, cam) { this.n = 0; for (const p of this.P) if (p.cell === cell && p.z === z && p.dl <= 0) { const k = p.t / p.l, e = p.ease ? p.ease(k) : k, s = p.s0 + (p.s1 - p.s0) * e; let a = p.a; if (k < p.fin) a *= k / p.fin; if (k > p.fout) a *= 1 - (k - p.fout) / (1 - p.fout); const v0 = this.n; this.push([0, 0, 1, 1], 0, 0, s * p.st, s, p.r, p.c, a, p.k); if (this.n > v0) { let o = v0 * 36; for (let i = 0; i < 4; i++, o += 9) { this.pv[o] += p.x; this.pv[o + 1] = this.pv[o + 1] * (p.sy || 1) + p.y; } } } this.flushP(BIG[cell], cam); },
  };
  /* ---------- 角色 ---------- */
  class Actor {
    constructor(o) {
      Object.assign(this, { x: 0, y: 0, h: 245, ox: 0, oy: 0, dy: 0, hx: 0, lean: 0, sq: 0, head: 0, reach: 0, rot: 0, vis: 1, flash: 0, fc: [1, 1, 1], dis: 0, dc: [1, .8, .5], ol: 0, oc: [1, 1, 1], lit: 0, face: 1, kind: 0, cx: .5, nk: .45, amt: 1, wob: 0, fly: 0, sw: 0, sv: 0, ph: Math.random() * TAU, idle: 1, sc: 1, br: 0 }, o);
      const t = Stage.tex[this.tex]; this.w = this.h * t.w / t.h; this.px = this.x + this.ox; this.pl = 0;
    }
    to(p, d, e) { return Clock.tween(this, p, d, e); }
    // 头发和裙摆是一个弹簧：身体动得越快，甩得越远，停下后再荡回来
    update(dt) {
      const X = this.x + this.ox, v = dt > 0 ? (X - this.px) / dt : 0; this.px = X; const vl = dt > 0 ? (this.lean - this.pl) / dt : 0; this.pl = this.lean; const n = Math.max(1, Math.ceil(dt / .012)), h = dt / n, wind = Math.sin(Stage.rt * .9 + this.ph) * .22 + Math.sin(Stage.rt * .37 + this.ph * 2) * .16;
      const tg = clamp(-v * this.face * .0011 - vl * .10 + wind * .55 * this.idle, -1.7, 1.7); for (let i = 0; i < n; i++) { this.sv += ((tg - this.sw) * 95 - this.sv * 9.5) * h; this.sw += this.sv * h; } this.sw = clamp(this.sw, -1.8, 1.8);
      if (this.wob > 0) this.wob = Math.max(0, this.wob - dt * 1.6); if (this.flash > 0 && !this.keep) this.flash = Math.max(0, this.flash - dt * 6);
    }
    get cy() { return this.y + this.dy - this.oy - this.h * .45; }
    draw(g, S, cam) {
      const P = S.ps, u = P.u, t = S.tex[this.tex], T = S.rt + this.ph; g.useProgram(P.p); g.bindBuffer(g.ARRAY_BUFFER, S.vb); S.attr(1); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, S.ib); g.bindTexture(g.TEXTURE_2D, t.t);
      const I = this.idle, br = Math.sin(T * 2.15) * I, hd = (Math.sin(T * 1.08 - .7) * .022 + Math.sin(T * .43) * .016) * I, bob = this.fly ? Math.sin(T * 2.4) * 13 : 0;
      g.uniform4f(u.u_cam, cam[0], cam[1], cam[2], cam[3]); g.uniform4f(u.u_box, this.x + this.ox, this.y + this.dy - this.oy - bob, this.w * this.sc, this.h * this.sc); g.uniform4f(u.u_a, br, this.sw, this.lean, this.sq); g.uniform4f(u.u_b, this.head + hd, this.reach, Math.sin(T * 6.4), this.wob); g.uniform4f(u.u_rig, this.cx, this.nk, this.kind, this.amt); g.uniform4f(u.u_c, this.face, this.rot * this.face * -1, 1, 0); g.uniform1f(u.u_t, T);
      const f = this.flash, dm = S.dim.a * (1 - this.lit) * .62; g.uniform4f(u.u_tint, f > .01 ? this.fc[0] : S.dim.r, f > .01 ? this.fc[1] : S.dim.g, f > .01 ? this.fc[2] : S.dim.b, f > .01 ? Math.min(.92, f) : dm); g.uniform4f(u.u_ol, ...(this.dis > 0 ? this.dc : this.oc), this.dis > 0 ? 0 : this.ol * (.62 + .38 * Math.sin(S.rt * 6))); g.uniform4f(u.u_d, this.dis, this.vis, 0, 1); if (u.u_q) g.uniform4f(u.u_q, 0, 0, 0, 0); if (u.u_inv) g.uniform2f(u.u_inv, 5 / t.w * (t.h / 560), 5 / t.h * (t.h / 560)); g.drawElements(g.TRIANGLES, S.ni, g.UNSIGNED_SHORT, 0);
    }
  }
  /* ---------- 活的感觉 ----------
     叠在骨骼动作上面的一层小动作：重心慢慢左右移、随机眨眼、头看向正在出手的人、头发和衣摆跟着阵风起伏；残血时垂头喘气。
     只在待机时生效，出手、挨打时自动让开，每个人的节奏都不一样 */
  const Life = {
    on: 1, look: null,   // look：大家正在看哪里（舞台坐标），没有就各看各的
    // 阵风从右往左扫过场地，站在前面的人先被吹到
    gust(t, x) { const p = t + x / 2200; return .45 + Math.max(0, Math.sin(p * .61) + .5 * Math.sin(p * 1.37 + 1.1)) * .8 + Math.sin(p * 2.6) * .12; },
    // 每条头发、飘带按软硬和长短分风力：头发飘得最明显，披风次之，裙摆只轻轻动，不会把腿露出来；拖到地上的长发风力减小，免得扫到脚下
    windy(sd, id) { const lg = id === 'xuezhi' ? .3 : 1, C = sd.constraints.filter(c => c.setupPose && c.setupPose.inertia != null && c.setupPose.wind === 0 && !/^phys_(wing|crown|plume|ear[NF])/.test(c.name)), k = c => c.name.replace(/[0-9_]+$/, ''), n = {}; const len = {}, BL = {}; for (const b of sd.bones) BL[b.name] = b.length; for (const c of C) { n[k(c)] = (n[k(c)] || 0) + 1; len[k(c)] = (len[k(c)] || 0) + (BL[c.name.replace(/^phys_/, '')] || 0); } const P = {}; for (const b of sd.bones) P[b.name] = b.parent && b.parent.name; const on = new Set(C.map(c => c.name.replace(/^phys_/, ''))), top = b => { while (b && on.has(b)) b = P[b]; return b || ''; }, soft = b => b === 'head' ? 1 : b === 'chest' ? .28 : /^(hip|body|move)$/.test(b) ? .26 : .35; for (const c of C) c.setupPose.wind = c.setupPose.strength / 70 * Math.min(1, 2.6 / n[k(c)]) * Math.min(1, 560 / (len[k(c)] || 1)) * lg * soft(top(c.name.replace(/^phys_/, ''))); },
    init(a) {
      const s = a.sk, f = n => s.findBone(n), r = Math.random, hip = f('hip') || f('body'), fs = s.findSlot('face'); let cl = null; if (fs) { try { cl = s.getAttachment(fs.data.index, 'face_closed'); } catch (e) { } }
      return a.lifeFx = { move: f('move'), hip, chest: f('hip') ? f('chest') : null, head: f('head'), leg: !!f('hip'), fs, cl, t: r() * 40, p: r() * 6.28, sp: .92 + r() * .16, w: 0, hy: 0, hv: 0, gz: 0, gt: r() * 3, nb: .6 + r() * 3, ob: 0, db: 0, low: 0, wind: (s.physics || []).length > 0 };
    },
    step(a, dt) {
      const L = a.lifeFx || this.init(a), s = a.sk, m = L.move && L.move.pose; if (m && Math.abs(m.scaleX) < .36) m.scaleX = m.scaleX < 0 ? -.36 : .36;   // 转身时不会薄成一条线
      const e = a.st.tracks[0], u = a.u || {}, idle = this.on && a.nm === 'idle' && e && e.animation.name === 'idle' && !(u.st && u.st.stun) && !a.dying; L.t += dt; L.w += ((idle ? 1 : 0) - L.w) * (1 - Math.exp(-dt * (idle ? 3.2 : 14)));
      const hp = u.mhp ? u.hp / u.mhp : 1, lo = idle && hp > 0 ? clamp((.34 - hp) / .16, 0, 1) : 0; L.low += (lo - L.low) * (1 - Math.exp(-dt * 2.5)); if (idle) e.timeScale = L.sp * (1 + .5 * L.low);
      if (L.wind) s.windX = -this.gust(Stage.rt, a.x + a.ox) * (this.wk ?? 5.5) * a.face; if (L.w < .004) return;
      const t = L.t, w = L.w, q = L.low, sx = (Math.sin(t * 1.13 + L.p) + .55 * Math.sin(t * .47 + L.p * 2.3)) * (1 - .4 * q), br = Math.sin(t * 6.4) * q;
      if (L.hip) { const b = L.hip.pose, k = L.leg ? 1 : .55; b.x += sx * 8.5 * w * k; b.y += (Math.sin(t * .83 + L.p * 1.7) * 3.2 - 9 * q + br * 2.5) * w * k; if (!L.leg) b.rotation += sx * .35 * w; }
      if (L.chest) L.chest.pose.rotation += (-sx * .95 - 6.5 * q + br * 1.5) * w;
      if (L.head) {   // 看人：点头抬头的幅度，用弹簧跟过去
        if ((L.gt -= dt) < 0) { L.gt = 2.2 + Math.random() * 4; L.gz = Math.random() < .35 ? 0 : Math.random() * 6.6 - 2.9; } let g = L.gz; const k = this.look; if (k) { const dx = (k.x - a.x - a.ox) * a.face, dy = a.y + a.dy - a.h * .7 - k.y; g = Math.abs(dx) + Math.abs(dy) < a.h * .5 ? L.gz : clamp(Math.atan2(dy, Math.max(a.h * .9, Math.abs(dx))) * 57.3 * .34, -9, 9) * (dx < 0 ? .45 : 1); }
        L.hv += ((g - L.hy) * 46 - L.hv * 9.5) * dt; L.hy += L.hv * dt; L.head.pose.rotation += (L.hy + sx * .8 - 8 * q - br * .8) * w;
      }
      if (L.cl && idle) {   // 眨眼：间隔有长有短，偶尔连眨两下
        const p = L.fs.pose; if (!p.attachment || p.attachment === L.cl) { if (L.ob > 0) { L.ob -= dt; p.attachment = L.cl; if (L.ob <= 0) L.nb = L.db > 0 ? .13 : 1.3 - Math.log(1 - Math.random() * .95) * 1.7; } else { p.attachment = null; if ((L.nb -= dt) < 0) { L.ob = .08 + Math.random() * .05; L.db = L.db > 0 ? 0 : Math.random() < .22 ? 1 : 0; } } }
      }
    },
  };
  Stage.Life = Life; Stage.Actor = Actor; window.Stage = Stage;
})();
