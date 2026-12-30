/* 属性元素点缀：角色放技能、大招时，在原来的特效上再带一点自己属性的元素（火苗、水花、旋风、藤叶、闪电、冰晶、岩刺、圣光、暗影）。
   幻彩三人不加，普通攻击不加。属性现查 G.HERO 的 el，改了属性会自动换。图在 pack/h_base.js 里 q_bolt、q_spark、q_x 开头的那些。
   Z 是各卡色的分量，越高级越大；想整体加重或减轻就改它 */
const Elfx = (() => {
  'use strict';
  const S = Stage, E = S.E, TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const Z = { red: 1, gold: .88, purple: .76, blue: .64 }, NU = { red: 6, gold: 5, purple: 4, blue: 3 };
  // 闪电的颜色：外圈光、里面的芯。三个颜色是电光、芯、外圈。夜璃金电带紫边，紫鸢紫电带金芯，雀儿、琥珀是金电
  const BOLT = { witch: ['#ffc21f', '#fffce6', '#8a2be8'], ziyuan: ['#b45cff', '#fff6c8', '#6a1fd0'], courier: ['#ffb81f', '#fffce6', '#ff7a1a'], hupo: ['#ffa62a', '#fff6cc', '#ff6a1a'] };
  const top = o => ({ raw: 1, ...o, z: o.z === 0 ? 0 : 2 }), add = o => S.add(top(o)), burst = (n, f) => S.burst(n, i => top(f(i))), til = () => S.tilt || .4, N = n => Math.max(1, Math.round(n * (S.lite ? .6 : 1)));
  const SND = { fire: ['fire', 1.15], water: ['wave', 1.35], wind: ['swing', .75], wood: ['swing', 1.25], thunder: ['energy', 1.7], ice: ['star', .85], earth: ['hit_big', .6], light: ['star', 1.25], dark: ['dark', 1.15] };
  // 打在敌人身上。x,y 身体中间，g 脚下，z 大小，c 闪电颜色，dl 晚多久
  const HIT = {
    thunder(x, y, g, z, c, dl = 0) {
      const strike = (d, k, w, dx) => { const L = 680 * Math.max(z, .56) * k, i = Math.floor(R(0, 3)), o = { x: x + dx * z, y: g + 14 - L * .47, s0: L, s1: L, st: (.46 + .10 * (1 - Math.min(1, z))) * pick([1, -1]), fin: .02, fout: .5, dl: dl + d }; add({ ...o, cell: 'q_bhal' + i, l: w * 1.7, c: c[2], k: .08, a: .9 }); add({ ...o, cell: 'q_blit' + i, l: w * 1.45, c: c[0], k: .05, a: 1 }); add({ ...o, cell: 'q_bolt' + i, l: w, c: c[1], k: .3, a: 1 }); }; strike(.05, 1, .20, 0); strike(.17, .9, .16, R(-70, 70)); strike(.29, .82, .14, R(-90, 90)); for (let i = 0; i < N(6); i++) add({ cell: 'q_spark' + i % 2, x: x + R(-90, 90) * z, y: y + R(-90, 90) * z, l: .16, s0: R(190, 270) * z, s1: R(260, 350) * z, r: R(0, TAU), c: i % 3 ? c[0] : c[1], k: .15, a: 1, fin: .02, fout: .5, dl: dl + .04 + i * .075 });
      add({ cell: 'q_flare', x, y: g - 6, l: .2, s0: 420 * z, s1: 140 * z, c: c[1], k: 1, a: .8, dl }); add({ cell: 'q_crack', x, y: g, l: .42, s0: 170 * z, s1: 330 * z, sy: til(), r: R(0, TAU), c: c[0], k: .8, a: .95, z: 0, ease: E.out4, fin: .02, fout: .4, dl });
    },
    fire(x, y, g, z, c, dl = 0) {
      for (let i = 0; i < N(6); i++) { const q = R(-1, 1), h = R(110, 190) * z * (1.1 - Math.abs(q) * .4); add({ cell: 'q_xflame', x: x + q * 96 * z, y: g - h * .42, vy: -R(20, 60), l: R(.38, .6), s0: h * .55, s1: h, st: .56 * pick([1, -1]), r: q * .16, k: .32, a: 1, ease: E.out, fin: .1, fout: .5, z: q * q > .3 ? 0 : 1, dl: dl + R(0, .12) }); }
      burst(N(12), i => ({ raw: 1, cell: i % 3 ? 'glow' : 'star', x: x + R(-60, 60) * z, y: g - R(10, 90) * z, vx: R(-160, 160) * z, vy: -R(180, 460) * z, dr: 1.2, l: R(.4, .9), s0: R(9, 22) * z, s1: 1, c: pick(['#ffe08a', '#ff9a3a', '#ff5a2a']), a: 1, dl: dl + R(0, .12) }));
    },
    water(x, y, g, z, c, dl = 0) {
      add({ cell: 'q_xsplash', x, y: g - 118 * z, l: .55, s0: 170 * z, s1: 370 * z, k: .18, a: .96, ease: E.out4, fin: .05, fout: .5, dl }); add({ cell: 'q_shock', x, y: g, l: .5, s0: 60 * z, s1: 460 * z, sy: til(), c: '#7fd4ff', k: .6, a: .9, z: 0, ease: E.out, fout: .3, dl });
      burst(N(11), i => ({ raw: 1, cell: 'q_xdrop', x: x + R(-30, 30) * z, y: g - R(20, 90) * z, vx: R(-260, 260) * z, vy: -R(260, 560) * z, g: 1150 * z, l: R(.45, .75), s0: R(18, 34) * z, s1: R(10, 18) * z, r: R(-.4, .4), k: .12, a: 1, fin: .02, fout: .75, dl: dl + R(0, .06) }));
    },
    wind(x, y, g, z, c, dl = 0) {
      add({ cell: 'q_xgust', x, y, l: .55, s0: 160 * z, s1: 430 * z, vr: 9, k: .08, a: 1, ease: E.out4, fin: .05, fout: .45, dl }); for (let i = 0; i < 4; i++) add({ cell: 'q_wind', x: x + R(-10, 10), y: g - i * 58 * z, l: .55, s0: (120 + i * 46) * z, s1: (210 + i * 66) * z, sy: til() * .95, r: R(0, 6), vr: 13 - i * 2, c: i % 2 ? '#7df0dc' : '#12a894', k: .15, a: .95, z: i ? 1 : 0, fin: .1, fout: .5, dl: dl + i * .03 });
      for (let i = 0; i < N(3); i++) { const th = R(0, TAU); add({ cell: 'q_arc', x: x + Math.cos(th) * 40 * z, y: y + Math.sin(th) * 40 * z, vx: Math.cos(th) * 420 * z, vy: Math.sin(th) * 300 * z, l: .26, s0: 120 * z, s1: 210 * z, r: th, c: '#3fd6c0', k: .25, a: .95, fin: .05, fout: .5, dl: dl + .05 + i * .05 }); }
    },
    wood(x, y, g, z, c, dl = 0) {
      add({ cell: 'q_xvine', x, y, l: .7, s0: 120 * z, s1: 350 * z, vr: 2.4, k: .28, a: .95, ease: E.out4, fin: .06, fout: .5, dl }); add({ cell: 'q_xvine', x, y: g, l: .8, s0: 90 * z, s1: 400 * z, sy: til(), vr: -1.6, k: .4, a: .75, z: 0, ease: E.out4, fin: .06, fout: .5, dl });
      burst(N(12), i => ({ raw: 1, cell: 'q_xleaf', x: x + R(-40, 40) * z, y: y + R(-40, 60) * z, vx: R(-300, 300) * z, vy: -R(60, 380) * z, g: 300, dr: 1.6, wob: R(1, 6), l: R(.7, 1.3), s0: R(30, 52) * z, s1: R(20, 30) * z, st: .5, r: R(0, TAU), vr: R(-6, 6), k: .06, a: 1, fin: .03, fout: .65, dl: dl + R(0, .08) }));
    },
    ice(x, y, g, z, c, dl = 0) {
      for (const [q, h, d] of [[0, 1, 0], [-.62, .66, .04], [.62, .7, .07]]) { const H = 210 * z * h; add({ cell: 'q_xice', x: x + q * 130 * z, y: g + 6, l: .85, s0: H, s1: H, k: .06, a: .97, z: q ? 0 : 1, fin: .02, fout: .72, dl: dl + d, path(p) { const e = E.back(Math.min(1, p.t / .16)); p.s0 = p.s1 = H * (.15 + .85 * e); p.y = g + 8 - p.s0 * .46; } }); }
      add({ cell: 'q_xrime', x, y, l: .38, s0: 130 * z, s1: 360 * z, r: R(0, TAU), k: .4, a: .95, ease: E.out4, fin: .03, fout: .4, dl }); burst(N(8), i => ({ raw: 1, cell: 'q_xshard', x, y: y + R(-20, 40) * z, vx: R(-420, 420) * z, vy: -R(80, 420) * z, g: 700, l: R(.4, .7), s0: R(34, 58) * z, s1: R(20, 30) * z, st: .43, r: R(0, TAU), vr: R(-9, 9), k: .1, a: 1, fin: .02, fout: .7, dl }));
      for (let i = 0; i < N(2); i++) add({ cell: 'q_puff', x: x + R(-50, 50) * z, y: g - 10, vy: -14, l: .9, s0: 120 * z, s1: 280 * z, sy: .5, r: R(0, 6), c: '#cfefff', k: .15, a: .4, z: 0, fin: .15, fout: .4, dl });
    },
    earth(x, y, g, z, c, dl = 0) {
      for (const [q, h, d] of [[0, 1, 0], [-.7, .58, .05], [.7, .62, .08]]) { const H = 225 * z * h; add({ cell: 'q_xrock', x: x + q * 135 * z, y: g, l: .8, s0: H, s1: H, k: .05, a: 1, z: q ? 0 : 1, fin: .02, fout: .74, dl: dl + d, path(p) { const e = E.back(Math.min(1, p.t / .15)); p.s0 = p.s1 = H * (.12 + .88 * e); p.y = g + 12 - p.s0 * .46; } }); }
      add({ cell: 'q_crack', x, y: g, l: .9, s0: 160 * z, s1: 400 * z, sy: til(), r: R(0, TAU), c: '#ffb45a', k: .6, a: .85, z: 0, ease: E.out4, fin: .02, fout: .5, dl }); burst(N(10), i => ({ raw: 1, cell: 'q_xstone', x: x + R(-40, 40) * z, y: g - R(10, 60) * z, vx: R(-330, 330) * z, vy: -R(260, 620) * z, g: 1300 * z, l: R(.5, .8), s0: R(18, 44) * z, s1: R(14, 30) * z, r: R(0, TAU), vr: R(-9, 9), k: .02, a: 1, fin: .02, fout: .8, dl }));
      for (let i = 0; i < N(3); i++) add({ cell: 'q_puff', x: x + R(-70, 70) * z, y: g - 12, vx: R(-50, 50), vy: -22, l: 1, s0: 120 * z, s1: 300 * z, sy: .55, r: R(0, 6), c: '#a87a48', k: 0, a: .42, z: i % 2, fin: .1, fout: .35, dl });
    },
    light(x, y, g, z, c, dl = 0) {
      add({ cell: 'q_beam', x, y: g - 330 * z, l: .42, s0: 700 * z, s1: 760 * z, st: .17, c: '#ffe39a', k: .85, a: .9, z: 0, fin: .06, fout: .4, dl }); add({ cell: 'q_xray', x, y: g - 140 * z, l: .55, s0: 210 * z, s1: 370 * z, k: .6, a: .95, ease: E.out4, fin: .05, fout: .45, dl }); add({ cell: 'q_shock', x, y: g, l: .5, s0: 60 * z, s1: 430 * z, sy: til(), c: '#ffd76a', k: .7, a: .9, z: 0, ease: E.out, fout: .3, dl });
      burst(N(5), i => ({ raw: 1, cell: 'q_xplume', x: x + R(-90, 90) * z, y: y - R(20, 150) * z, vx: R(-40, 40), vy: R(20, 70), wob: R(1, 5), l: R(.8, 1.3), s0: R(34, 56) * z, s1: R(24, 36) * z, r: R(0, TAU), vr: R(-1.5, 1.5), k: .3, a: 1, fin: .1, fout: .6, dl: dl + R(0, .15) })); burst(N(8), i => ({ raw: 1, cell: 'star', x: x + R(-90, 90) * z, y: g - R(0, 160) * z, vy: -R(40, 170), l: R(.5, 1), s0: R(12, 28) * z, s1: 0, c: pick(['#fff3c4', '#ffd76a']), a: 1, dl: dl + R(0, .2) }));
    },
    dark(x, y, g, z, c, dl = 0) {
      for (let i = 0; i < N(4); i++) add({ cell: 'q_puff', x: x + R(-60, 60) * z, y: g - R(0, 110) * z, vy: -R(20, 60), l: R(.6, 1), s0: 110 * z, s1: 280 * z, r: R(0, 6), vr: R(-1, 1), c: i % 2 ? '#1c0b34' : '#43207a', k: 0, a: .5, z: i % 2, fin: .1, fout: .35, dl: dl + i * .03 });
      add({ cell: 'q_xdark', x, y: y - 10 * z, l: .6, s0: 150 * z, s1: 380 * z, k: .22, a: 1, ease: E.out4, fin: .05, fout: .5, dl }); for (let i = 0; i < N(9); i++) { const th = R(0, TAU), d = R(130, 230) * z; add({ x, y, l: .34, s0: R(16, 34) * z, s1: 5, c: pick(['#b06aff', '#7a35e0', '#e0b8ff']), a: 1, fin: .2, dl: dl + R(0, .16), path(p, k) { const w = 1 - k * k; p.x = x + Math.cos(th + k * 2) * d * w; p.y = y + Math.sin(th + k * 2) * d * w; } }); }
    },
  };
  // 落在自己人身上的柔和版：只有几点元素从脚边升起来，加一圈淡淡的地纹，不会劈到人
  const RING = { fire: ['q_shock', '#ff9a4a'], water: ['q_shock', '#6fc8ff'], wind: ['q_wind', '#5fe6cf'], wood: ['q_xvine'], thunder: ['q_crack', '#ffd23a'], ice: ['q_xrime'], earth: ['q_crack', '#ffb45a'], light: ['q_shock', '#ffd76a'], dark: ['q_shock', '#8a4dff'] };
  const soft = (el, x, g, h, z, c, dl = 0) => {
    const [cell, col] = RING[el], f = Math.min(h, 260); z *= 1.15; add({ cell, x, y: g, l: .95, s0: 80 * z, s1: 400 * z, sy: til(), vr: 1.6, c: el === 'thunder' ? c[0] : col || '#ffffff', k: .18, a: .95, z: 0, ease: E.out4, fin: .08, fout: .45, dl });
    // 身后立一个小图案：火苗、水花、旋风、藤环、冰、石、光、月影；雷只有电弧
    const back = (o, up = .3) => add({ x, y: g - f * up, l: .8, a: .95, z: 0, ease: E.out4, fin: .08, fout: .5, k: .12, dl, ...o }), side = (cl, H, w) => [-1, 1].forEach((q, i) => add({ cell: cl, x: x + q * f * w, y: g, l: .9, s0: H, s1: H, k: .05, a: 1, z: 0, fin: .02, fout: .7, dl: dl + i * .06, path(p) { const e = E.back(Math.min(1, p.t / .18)); p.s0 = p.s1 = H * (.12 + .88 * e); p.y = g + 4 - p.s0 * .46; } }));
    ({ fire() { [-1, -.5, .5, 1].forEach((q, i) => add({ cell: 'q_xflame', x: x + q * f * .36, y: g - 40 * z, vy: -26, l: .65, s0: 60 * z, s1: (118 + 26 * (i % 2)) * z, st: .56 * (q < 0 ? 1 : -1), k: .2, a: 1, z: i % 2, ease: E.out, fin: .1, fout: .5, dl: dl + i * .05 })); }, water() { back({ cell: 'q_xsplash', s0: 130 * z, s1: 300 * z }, .28); }, wind() { back({ cell: 'q_xgust', s0: 130 * z, s1: 330 * z, vr: 7 }, .45); }, wood() { back({ cell: 'q_xvine', s0: 120 * z, s1: 310 * z, vr: 2 }, .45); }, thunder() { back({ cell: 'q_flare', s0: 340 * z, s1: 120 * z, c: c[0], k: .5, l: .3 }, .4); }, ice() { side('q_xice', 128 * z, .34); }, earth() { side('q_xrock', 130 * z, .36); }, light() { back({ cell: 'q_xray', s0: 190 * z, s1: 360 * z, k: .3 }, .5); }, dark() { back({ cell: 'q_xdark', s0: 140 * z, s1: 300 * z }, .45); } })[el]();
    const n = N(9), up = (o, i) => add({ x: x + Math.cos(i / n * TAU) * f * .36 * R(.8, 1.25), y: g - R(0, .2) * f, vy: -R(80, 180), l: R(.7, 1.1), a: 1, fin: .12, fout: .55, z: Math.sin(i / n * TAU) > 0 ? 1 : 0, dl: dl + R(0, .25), ...o });
    for (let i = 0; i < n; i++) ({
      fire: () => up({ cell: 'glow', s0: R(16, 34) * z, s1: 1, c: pick(['#ffd27a', '#ff8a3a', '#ff5a2a']) }, i), water: () => up({ cell: 'q_xdrop', s0: R(26, 44) * z, s1: 12, k: .1 }, i), wind: () => up(i % 2 ? { cell: 'q_wind', s0: 120 * z, s1: 260 * z, sy: til(), vr: 10, c: '#16b09b', k: .15, a: .9 } : { cell: 'glow', s0: 22 * z, s1: 1, c: '#4fe0c8' }, i),
      wood: () => up({ cell: 'q_xleaf', s0: R(38, 60) * z, s1: 30 * z, st: .5, r: R(0, TAU), vr: R(-4, 4), wob: R(1, 6), k: .04 }, i), thunder: () => up({ cell: 'q_spark' + i % 2, s0: R(130, 190) * z, s1: R(170, 240) * z, r: R(0, TAU), c: c[i % 3 ? 0 : 1], k: .15, l: .18, vy: -30, y: g - R(.05, .8) * f, dl: dl + i * .085, fin: .02 }, i), ice: () => up(i % 2 ? { cell: 'q_xshard', s0: R(36, 60) * z, s1: 24 * z, st: .43, vr: R(-3, 3), k: .08 } : { cell: 'star', s0: R(20, 36) * z, s1: 1, c: '#bfe9ff' }, i),
      earth: () => up({ cell: 'q_xstone', s0: R(26, 46) * z, s1: 18 * z, r: R(0, TAU), vr: R(-3, 3), k: .02 }, i), light: () => up(i % 2 ? { cell: 'q_xplume', s0: R(38, 60) * z, s1: 28 * z, r: R(0, TAU), wob: R(1, 5), k: .2, vy: -R(30, 70) } : { cell: 'star', s0: R(20, 38) * z, s1: 1, c: '#ffcf4a' }, i), dark: () => up(i % 2 ? { cell: 'q_puff', s0: 80 * z, s1: 190 * z, c: '#43207a', k: 0, a: .5 } : { cell: 'glow', s0: R(18, 38) * z, s1: 2, c: pick(['#b06aff', '#7a35e0']) }, i),
    })[el]();
  };
  // 出招途中身边带一点点
  const mote = (el, a, z, c) => { const x = a.x + a.ox + R(-.34, .34) * a.h, y = a.y + a.dy - a.oy - R(.08, .8) * a.h, o = { x, y, l: R(.35, .6), a: 1, fin: .1, fout: .5, z: Math.random() < .5 ? 0 : 1 }; add({ thunder: { ...o, cell: 'q_spark' + Math.floor(R(0, 2)), s0: 70 * z, s1: 120 * z, r: R(0, TAU), c: pick(c), k: .75, l: .13 }, fire: { ...o, cell: 'q_xflame', s0: 30 * z, s1: 66 * z, st: .56, vy: -60, k: .32 }, water: { ...o, cell: 'q_xdrop', s0: 22 * z, s1: 8, vy: -60, k: .15 }, wind: { ...o, cell: 'q_wind', s0: 50 * z, s1: 130 * z, sy: .5, vr: 12, c: '#9ff5e4', k: .7, a: .7 }, wood: { ...o, cell: 'q_xleaf', s0: 32 * z, s1: 20 * z, st: .5, r: R(0, TAU), vr: R(-5, 5), vy: -30, wob: 3, k: .06, l: .8 }, ice: { ...o, cell: 'q_xshard', s0: 34 * z, s1: 14 * z, st: .43, r: R(0, TAU), vr: 3, vy: -30, k: .12 }, earth: { ...o, cell: 'q_xstone', s0: 26 * z, s1: 12 * z, r: R(0, TAU), vr: 4, vy: -50, k: .02 }, light: { ...o, cell: 'star', s0: 28 * z, s1: 2, vy: -40, c: '#ffe08a' }, dark: { ...o, s0: 34 * z, s1: 3, vy: -34, c: pick(['#b06aff', '#6a2ad0']) } }[el]); };
  /* 包住一次出招：a 出招的人，T 目标，on 每个目标结算时要做的事，ult 是不是大招。返回新的 on 和收尾用的 end */
  const start = (a, T, on, ult, wait, mid) => {
    const h = G.HERO[a.u.id]; if (!h || h.r === 'prism' || !HIT[h.el] || !Crimson.has(a.u.id)) return null;
    const el = h.el, c = BOLT[a.u.id] || ['#ffc62e', '#fffbe0', '#7a4dff'], z0 = Z[h.r] || .64, pal = t => !t.u.side === !a.u.side, many = on.length > 4 ? .66 : on.length > 2 && new Set(T).size < 2 ? .74 : 1, z = z0 * (ult ? 1.12 : .82) * many; let live = 1, last = -1, n = 0;
    const t0 = S.Clock.t, cap = ult ? 2.6 : 1.2; (async () => { await wait(ult ? .45 : .12); while (live && S.Clock.t - t0 < cap) { mote(el, a, z0 * (ult ? 1.25 : 1), c); await wait(S.lite ? .16 : .1); } })();
    const land = i => {
      const t = T[i] || T[0]; if (!t) return; const now = S.Clock.t, dl = Math.max(0, last + .04 - now); last = now + dl; const m = mid(t), g = t.y + (t.dy || 0), big = t.u.at && t.u.at.big ? 1.3 : 1;
      me.n++; if (!n++) { const s = SND[el]; Snd.play(s[0], { vol: ult ? .4 : .28, rate: s[1], el }); }
      if (pal(t)) return soft(el, m.x, g, t.h, z0 * (ult ? 1.25 : .95), c, Math.min(dl, .3)); if (n > 6) return; HIT[el](m.x, m.y, g, z * big, c, Math.min(dl, .3));
      if (ult && n === 1) { const k = NU[h.r], X = T.reduce((q, w) => q + w.x, 0) / T.length, Y = T.reduce((q, w) => q + w.y, 0) / T.length, w = new Set(T).size > 1 ? 330 : 250; for (let j = 0; j < k; j++) { const th = (j + .5) / k * TAU, x = X + Math.cos(th) * w, y = Y + Math.sin(th) * w * til(); HIT[el](x, y - 150, y, z * .66, c, .2 + j * .1); } }
    };
    return { on: on.map((f, i) => () => { f(); try { land(i); } catch (e) { console.error(e); } }), end() { live = 0; } };
  };
  const me = { start, HIT, soft, Z, n: 0 }; return me;   // n：元素落下过几次，测试用
})();
