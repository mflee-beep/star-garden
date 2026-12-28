/* 星蓝角色的战斗小人：骨架和贴图在 pack/h_编号.js，用 crimson.js 里同一套演员。
   特效等级：最简单的一档。技能是一两种共用光效加自己的一样小东西（箭、书页、面包……），大招比技能大一号，一段演完。
   战场不变暗，没有自己的大图。动作名字人人一样：a1 a2 普攻，s1 s2 技能，u1 大招 */
(() => {
  'use strict';
  // 放大招时游戏会先把场地压暗；星蓝这一档不变暗，起手（光圈大一号）时放亮回来
  const base = (api, C) => { const B = Crimson.fxsoft(api, C); return { ...B, ring: (A, z = 1) => { if (z > 1.2) api.K.tween(api.S.dim, { a: .1 }, .22); B.ring(A, z); } }; };
  // 近身打一下：冲过去、挥、命中
  const hitf = (B, api) => async (A, T, on, o = {}) => { const { wait, mid, dir, S } = api, t = T[0], s = dir(A); await B.rush(A, t, { d: .19, ...o.rush }); const c = mid(t), n = A.alt = !A.alt, m = A.play(o.clip || (n ? 'a1' : 'a2'), { mix: .05 }); await wait(m.hit); if (o.fx) o.fx(c, s, n, t); Snd.play(o.big ? 'hit_big' : 'hit', { vol: .8, rate: o.rate || 1 }); S.stop(o.big ? .065 : .045); S.shake(o.big ? 12 : 8); B.hitf(c.x, c.y, o.big ? .95 : .62, { dx: 190 * s, gy: o.big ? t.y : 0 }); on.forEach(f => f()); await wait(o.big ? .36 : .28); };

  // 瞄准：上半身按目标的高低抬起来或压下去。角度叠在动作上面，头只跟一小半
  { const L = Stage.Life, f = L.step; L.step = function (a, dt) { f.call(this, a, dt); if (a.pitch) { const c = a.sk.findBone('chest'), h = a.sk.findBone('head'); c.pose.rotation += a.pitch; h.pose.rotation -= a.pitch * .55; } }; }

  /* ---------- 青禾：狼耳猎人，弓箭 ---------- */
  Crimson.define('hunter', { asp: .86, hat: 18 }, api => {
    const { K, wait, mid, dir, snap, every, floor, hold, stop, S, E, R, add } = api, C = ['#fbffe8', '#cdf08a', '#7cc850', '#3f8a4a'], B = base(api, C), { bits, hitf, each, ring, shoot } = B, leaf = (x, y, n, v) => bits(x, y, n, v, { cell: 'ht_leaf', s: 32, g: 90, l: 1.2 }), bow = A => A.bone('wp', 0, 0);
    // aim：朝目标抬弓，a 是这个动作本来就抬的角度；rest：放完箭收回来
    const aim = (A, c, a = 0, d = .16) => { const [x, y] = bow(A), v = -Math.atan2(c.y - y, Math.max(60, (c.x - x) * dir(A))) * 57.3 - a; A.pitch = A.pitch || 0; K.tween(A, { pitch: Math.max(-30, Math.min(30, v)) }, d, E.io); }, rest = (A, d = .3) => K.tween(A, { pitch: 0 }, d, E.io);
    const arrow = async (A, c, o = {}) => { const [x, y] = bow(A); add({ cell: 'q_flare', x, y, l: .16, s0: 50, s1: 240 * (o.z || 1), c: C[1] }); Snd.play('swing', { vol: .5, rate: 1.5 }); await shoot({ cell: 'ht_arrow', s0: 150 * (o.z || 1), s1: 150 * (o.z || 1), k: .1 }, x, y, c.x + (o.dx || 0), c.y + (o.dy || 0), o.t || .16, o.arc || -14, 30 * (o.z || 1)); };
    return {
      async a(A, T, on) { const t = T[0], c = mid(t), n = A.alt = !A.alt, m = A.play(n ? 'a1' : 'a2', { mix: .08 }); aim(A, c, n ? 0 : 13, .22); await wait(m.hit); await arrow(A, c); Snd.play('hit', { vol: .75 }); S.stop(.04); S.shake(7); hitf(c.x, c.y, .58, { dx: 200 * dir(A) }); on.forEach(f => f()); rest(A); await wait(.28); },
      // 穿叶箭：一箭穿过前排，带起一串叶子
      async s1(A, T, on) { const t = T[0], c = mid(t), m = A.play('s1', { mix: .08 }); ring(A); aim(A, c, 2, .36); await wait(m.hit); const [x, y] = bow(A), s = dir(A); for (let i = 0; i < 7; i++) wait(i * .02).then(() => leaf(x + (c.x - x) * i / 6, y + (c.y - y) * i / 6, 2, 150)); add({ cell: 'q_streak', x: (x + c.x) / 2, y: (y + c.y) / 2, l: .3, s0: 34, s1: 6, st: Math.hypot(c.x - x, c.y - y) / 40, r: Math.atan2(c.y - y, c.x - x), c: C[1], k: .9 - .4 * floor(), a: .8, fin: .2, fout: .4 }); await arrow(A, c, { z: 1.25, t: .15 }); Snd.play('hit_big', { vol: .6, rate: 1.1 }); S.stop(.06); S.shake(11); hitf(c.x, c.y, .9, { dx: 240 * s, gy: t.y }); leaf(c.x, c.y, 7, 300); on.forEach(f => f()); rest(A); await wait(.36); },
      // 散射：四箭连发
      async s2(A, T, on) { const m = A.play('s2', { mix: .08 }); ring(A); let now = 0; await Promise.all(on.map(async (f, i) => { const h = (m.hit[Math.min(i, 3)]) + Math.max(0, i - 3) * .1; const t = T[i] || T[0]; await wait(Math.max(0, h - .11)); const c = mid(t); aim(A, c, [9, -8, 13, -2][i % 4], .09); await wait(Math.min(h, .11)); await arrow(A, c, { t: .17, arc: i % 2 ? 26 : -40, dy: R(-14, 14) }); Snd.play('hit', { vol: .6, rate: 1 + i * .06 }); S.shake(6); hitf(c.x, c.y, .55); f(); })); rest(A); await wait(.3); },
      // 鹰眼：瞄准圈收紧，一支大箭
      async ult(A, T, on) { const t = T[0], c = mid(t), m = A.play('u1', { mix: .1 }); ring(A, 1.3); aim(A, c, 3, .5); Snd.play('energy', { vol: .35, rate: 1.3 }); const u = floor(); [0, 1].forEach(i => add({ cell: 'q_shock', x: c.x, y: c.y, l: m.hit, s0: 620 - i * 160, s1: 150 - i * 50, c: C[1], k: .85 - .4 * u, a: .9, fin: .2, fout: .9, ease: E.io })); await wait(m.hit); S.shake(6); leaf(...bow(A), 8, 260); await arrow(A, c, { z: 1.9, t: .15 }); add({ cell: 'q_streak', x: c.x, y: c.y, l: .3, s0: 90, s1: 12, st: 12, c: C[0], k: 1, a: 1, fout: .3 }); Snd.play('hit_ult', { vol: .55 }); S.stop(.08); S.shake(17); snap(1.05); hitf(c.x, c.y, 1.3, { dx: 260 * dir(A), gy: t.y }); leaf(c.x, c.y, 12, 420); on.forEach(f => f()); rest(A, .4); await wait(.45); },
    };
  });

  /* ---------- 书遥：害羞的学者，书页就是武器 ---------- */
  Crimson.define('scholar', { asp: .9 }, api => {
    const { wait, mid, dir, snap, cen, every, floor, hold, stop, S, E, R, TAU, add } = api, C = ['#fffdf2', '#ffe2a6', '#c79bff', '#6a5ad0'], B = base(api, C), { bits, flat, hitf, each, ring, shoot, pillar } = B, page = (x, y, n, v, o = {}) => bits(x, y, n, v, { cell: 'sc_page', s: 40, g: 60, dr: 1.4, l: 1.4, ...o }), book = A => A.bone('wp', 30, 0);
    return {
      async a(A, T, on) { const t = T[0], c = mid(t), n = A.alt = !A.alt, m = A.play(n ? 'a1' : 'a2', { mix: .08 }); await wait(m.hit); const [x, y] = book(A); Snd.play('swing', { vol: .4, rate: 1.6 }); await shoot({ cell: 'sc_page', s0: 74, s1: 82, aim: 0, vr: 13, k: .05 }, x, y, c.x, c.y, .26, n ? -60 : 60); Snd.play('hit', { vol: .7 }); S.stop(.035); S.shake(6); hitf(c.x, c.y, .56); page(c.x, c.y, 3, 220); on.forEach(f => f()); await wait(.28); },
      // 弱点笔记：在敌人身上画圈打叉
      async s1(A, T, on) { const t = T[0], c = mid(t), m = A.play('s1', { mix: .1 }), u = floor(); ring(A); page(...book(A), 4, 150); await wait(m.hit - .3); Snd.play('click', { vol: .5 }); add({ cell: 'q_shock', x: c.x, y: c.y, l: .85, s0: 360, s1: 220, c: '#ff8a7a', k: .8 - .4 * u, a: 1, ease: E.out4, fin: .08, fout: .7 }); await wait(.16); [.78, -.78].forEach((r, i) => add({ cell: 'q_streak', x: c.x, y: c.y, l: .5, s0: 40, s1: 30, st: 5, r, c: '#ff8a7a', k: .9 - .4 * u, a: 1, dl: i * .07, fin: .06, fout: .6 })); await wait(.14); Snd.play('hit_big', { vol: .55, rate: 1.2 }); S.stop(.055); S.shake(10); hitf(c.x, c.y, .85, { gy: t.y }); page(c.x, c.y, 5, 280); on.forEach(f => f()); await wait(.38); },
      // 书页风暴：书一翻，纸页卷过所有敌人
      async s2(A, T, on) { const m = A.play('s2', { mix: .1 }), q = cen(T); ring(A); await wait(m.hit); Snd.play('swing', { vol: .5, rate: .9 }); const [x, y] = book(A), s = dir(A); S.burst(16, i => ({ raw: 1, cell: 'sc_page', x, y, l: .8, s0: 34, s1: 46, r: i, vr: 9, k: .05, a: 1, dl: i * .016, fin: .05, fout: .75, path(p, k) { const th = i * .8 + k * 9; p.x = x + (q.x + 160 * s - x) * k + Math.cos(th) * 110 * k; p.y = y + (q.y - y) * k + Math.sin(th) * 90 * k; } })); flat('q_wind', q.x, q.g, .9, 200, 760, { c: C[1], vr: 5, k: .8 - .4 * floor(), a: .8, dl: .2 }); await wait(.36); await each(T, on, .06, async (t, i, c) => { hitf(c.x, c.y, .68, { gy: t.y }); page(c.x, c.y, 3, 260); Snd.play('hit', { vol: .5, rate: 1.1 + i * .06 }); S.shake(6); }); await wait(.36); },
      // 禁书残页：写满字的残页围住敌人，一起亮
      async ult(A, T, on) { const m = A.play('u1', { mix: .1 }), q = cen(T); ring(A, 1.3); Snd.play('energy', { vol: .35, rate: 1.2 }); const D = m.hit - .1; await wait(.1); const pg = [0, 1, 2, 3, 4, 5, 6, 7].map(i => hold({ cell: 'sc_page', k: .1, a: 1, up: .15 }, p => { const th = i / 8 * TAU + p.t * 4.4, r = 330 - 80 * Math.min(1, p.t / D); p.z = Math.sin(th) > 0 ? 1 : 0; return [q.x + Math.cos(th) * r, q.y - 10 + Math.sin(th) * r * .36, Math.sin(p.t * 5 + i) * .4]; }, p => { p.s0 = p.s1 = 84; })); await wait(D); stop(pg, .12); Snd.play('hit_ult', { vol: .5 }); S.stop(.07); S.shake(15); T.forEach(t => { const c = mid(t); pillar(t.x, t.y, .8); hitf(c.x, c.y, .9, { gy: t.y }); page(c.x, c.y, 5, 340, { up: 120 }); }); on.forEach(f => f()); await wait(.5); },
    };
  });

  /* ---------- 浣溪：海边长大的渔女，三叉戟和渔网 ---------- */
  Crimson.define('fisher', { asp: .94, hat: 22 }, api => {
    const { wait, mid, dir, snap, cen, every, floor, S, E, R, add } = api, C = ['#f4ffff', '#a4ecff', '#3fb4e8', '#2a74c8'], B = base(api, C), { bits, show, flat, hitf: H, each, ring, shoot } = B, near = hitf(B, api), drops = (x, y, n, v, o = {}) => bits(x, y, n, v, { cell: 'drop', c: C[1], s: 24, g: 700, dr: .6, l: .8, ...o });
    const stab = (c, s, z = 1) => { [-22, 0, 22].forEach(d => add({ cell: 'q_streak', x: c.x - 70 * s, y: c.y + d * z, l: .22, s0: 32 * z, s1: 6, st: 11, c: C[d ? 1 : 0], k: 1, a: 1, fin: .02, fout: .3 })); drops(c.x, c.y, Math.round(7 * z), 330 * z, { up: 110 }); };
    // 一道浪：几层弧光加水雾，从左推到右
    const wave = (x, y, X, d, z = 1) => { [[3, 560, -104, 0, .8], [2, 545, -66, .06, .95], [1, 500, -26, .18, .95], [0, 462, 8, .5, .8]].forEach(([c, s1, dx, k, a], i) => add({ cell: 'q_arc', x, y, l: d + .22, s0: s1 * .62 * z, s1: s1 * z, sy: 1.1, c: C[c], k, a, fin: .1, fout: .72, path(p) { const e = Math.min(1, p.t / d); p.x = x + (X - x) * e + dx * z; p.y = y + Math.sin(p.t * 9 + i) * 7; p.r = Math.sin(p.t * 7 + i * .6) * .07; } })); let f = 0; return every(.028, () => { const e = Math.min(1, (f += .028) / d); drops(x + (X - x) * e, y + R(-60, 150) * z, 2, 230, { up: 170 }); bits(x + (X - x) * e + 120 * z, y + R(-190, 190) * z, 2, 120, { cell: 'glow', c: C[0], s: 26, k: .3, l: .5, up: 40 }); add({ cell: 'q_puff', x: x + (X - x) * e - 70, y: y + 120 * z, l: .6, s0: 80, s1: 240 * z, sy: .6, c: C[1], k: .3, a: .45, z: 0, fout: .3 }); }); };
    return {
      a: (A, T, on) => near(A, T, on, { rush: { far: .16 }, fx: (c, s) => stab(c, s, .8) }),
      s1: (A, T, on) => { ring(A); return near(A, T, on, { clip: 's1', big: 1, rush: { far: .2, d: .22 }, fx: (c, s) => stab(c, s, 1.4) }); },
      // 撒网：一张网甩出去，在敌人头上张开落下
      async s2(A, T, on) { const m = A.play('s2', { mix: .1 }), q = cen(T); ring(A); await wait(m.hit); const [x, y] = A.bone('handF', 60, 0); Snd.play('swing', { vol: .5, rate: .8 }); await new Promise(r => add({ cell: 'fs_net', x, y, l: .42, s0: 70, s1: 760, k: .15, a: 1, fin: .05, fout: .99, sy: .62, path(p, k) { const e = E.out(k); p.x = x + (q.x - x) * e; p.y = y + (q.y - 10 - y) * k - Math.sin(Math.PI * k) * 190; }, end: r }) || r()); show('fs_net', q.x, q.y, .6, 760, 700, { sy: .62, k: .15, fout: .4 }); await each(T, on, .05, async (t, i, c) => { H(c.x, c.y, .6, { gy: t.y }); drops(c.x, c.y, 5, 260, { up: 100 }); Snd.play('hit', { vol: .5, rate: 1 + i * .06 }); S.shake(6); }); await wait(.36); },
      // 大潮：把三叉戟往地上一顿，一排浪推过去
      async ult(A, T, on) { const m = A.play('u1', { mix: .1 }), q = cen(T), s = dir(A); ring(A, 1.3); await wait(m.hit); Snd.play('hit', { vol: .5, rate: .7 }); Snd.play('swing_big', { vol: .6, rate: .8 }); S.shake(8); drops(A.x + 60 * s, A.y - 20, 14, 420, { up: 260 }); const x0 = A.x + 80 * s, X = Math.max(...T.map(t => t.x * s)) * s + 200 * s, D = .55, off = wave(x0, q.y, X, D, 1.35); await Promise.all(T.map((t, i) => wait(D * Math.max(0, Math.min(1, (t.x - x0) / (X - x0)))).then(() => { const c = mid(t); H(c.x, c.y, .95, { gy: t.y, dx: 220 * s }); drops(c.x, c.y, 10, 440, { up: 220 }); Snd.play('hit', { vol: .65, rate: .9 + i * .06 }); S.stop(.03); S.shake(12); if (on[i]) on[i](); }))); off(); await wait(.42); },
    };
  });

  /* ---------- 雀儿：全队跑得最快的信使 ---------- */
  Crimson.define('courier', { asp: .84 }, api => {
    const { K, wait, mid, dir, snap, every, floor, S, E, R, add } = api, C = ['#fffbe8', '#ffd874', '#ff9d4a', '#d2602c'], B = base(api, C), { bits, show, hitf: H, rush, ring, slash } = B, near = hitf(B, api), mail = (x, y, n, v) => bits(x, y, n, v, { cell: 'cr_letter', s: 34, g: 200, dr: 1.2, l: 1.2 }), dust = (A, n = 3) => S.burst(n, () => ({ raw: 1, cell: 'q_puff', x: A.x + A.ox + R(-20, 20), y: A.y + A.dy - 14, vx: -R(40, 160) * dir(A), vy: -R(10, 60), l: R(.35, .6), s0: 40, s1: 130, sy: .7, c: '#ffe9c4', k: .1, a: .5, z: 0, fout: .3 }));
    return {
      a: (A, T, on) => near(A, T, on, { rush: { d: .14, quick: 1, rate: 1.5 }, fx: (c, s, n) => slash(c.x, c.y, n ? .5 : -.6, .8) }),
      // 快递：踩着烟尘冲到后排，把信拍在对方脸上
      async s1(A, T, on) { ring(A); dust(A, 5); const off = every(.03, () => dust(A, 1)); const p = near(A, T, on, { clip: 's1', big: 1, rush: { d: .22, hop: .12, rate: 1.4 }, fx: (c, s) => { slash(c.x, c.y, -.3, 1.2); mail(c.x, c.y, 6, 320); } }); await wait(.32); off(); await p; },
      // 连刺：三下
      async s2(A, T, on) { const t = T[0], s = dir(A); ring(A); await rush(A, t, { d: .15, quick: 1, rate: 1.4 }); const m = A.play('s2', { mix: .04 }); let now = 0; for (let i = 0; i < on.length; i++) { const h = m.hit[Math.min(2, i)]; await wait(Math.max(0, h - now)); now = h; const c = mid(T[i] || t), y = c.y + [-18, 16, 0][i % 3]; add({ cell: 'q_streak', x: c.x - 50 * s, y, l: .2, s0: 34, s1: 6, st: 10, r: [-.1, .12, 0][i % 3], c: C[0], k: 1, a: 1, fout: .3 }); H(c.x, c.y, i === 2 ? .8 : .45, { dx: 200 * s }); Snd.play('hit', { vol: .6, rate: 1.1 + i * .1 }); S.stop(.03); S.shake(6 + i * 2); on[i](); } await wait(.32); },
      // 加急件：在敌人之间来回折返，六下
      async ult(A, T, on) { ring(A, 1.3); Snd.play('ult_go', { vol: .3 }); const s = dir(A), F = Math.abs(A.face); let d = 1; const off = every(.03, () => { A.ghost(.22, C[1], .35); }); for (let i = 0; i < on.length; i++) { const t = T[i] || T[0], c = mid(t), last = i === on.length - 1; dust(A, 2); const X = Math.max(90, Math.min(App.W - 90, t.x - d * s * (t.w * .3 + A.h * .36))) - A.x; A.play('dash', { mix: .02 }); A.face = F * d * s; await K.tween(A, { ox: X, dy: t.y - A.y }, .085, E.io); A.hx = A.ox; A.play(i % 2 ? 'a2' : 'a1', { mix: .02, rate: 1.7, at: .06 }); await wait(.03); slash(c.x, c.y, d > 0 ? .4 : 2.7, last ? 1.3 : .85); H(c.x, c.y, last ? .95 : .5, { dx: 200 * d, gy: last ? t.y : 0 }); mail(c.x, c.y, last ? 7 : 2, 280); Snd.play(last ? 'hit_big' : 'hit', { vol: .6, rate: 1 + i * .06 }); S.stop(last ? .07 : .02); S.shake(last ? 14 : 6); on[i](); await wait(last ? .12 : .05); d = -d; } off(); A.face = F * s; await wait(.3); },
    };
  });

  /* ---------- 铁心：又硬又能扛的铁匠 ---------- */
  Crimson.define('smith', { asp: .9 }, api => {
    const { wait, mid, dir, snap, tick, floor, S, E, R, add, til } = api, C = ['#fff8e0', '#ffcf6a', '#ff8a32', '#b0481c'], B = base(api, C), { bits, flat, hitf: H, rush, ring, bubble } = B, near = hitf(B, api), spark = (x, y, n, v, o = {}) => S.burst(n, () => { const a = R(-2.8, -.3); return { raw: 1, cell: 'spark', x, y, vx: Math.cos(a) * v * R(.4, 1), vy: Math.sin(a) * v * R(.4, 1), g: 900, dr: .6, l: R(.3, .7), s0: R(26, 60), s1: 6, r: a, c: C[Math.floor(R(0, 3))], k: 1, a: 1, ...o }; }), crack = (x, y, z) => add({ cell: 'q_crack', x, y, l: .8, s0: 180 * z, s1: 300 * z, sy: til(), r: R(0, 6), c: C[1], k: .7, a: .9, z: 0, ease: E.out4, fin: .01, fout: .45 });
    return {
      a: (A, T, on) => near(A, T, on, { rush: { far: .1, d: .22, rate: .9 }, fx: c => spark(c.x, c.y, 7, 460) }),
      // 淬甲：锤子往地上一顿，火星溅起，自己罩上一层铁光
      async s1(A, T, on) { const m = A.play('s1', { mix: .1 }); ring(A); await wait(m.hit); const s = dir(A), x = A.x + 70 * s; Snd.play('hit', { vol: .7, rate: .8 }); Snd.play('shield', { vol: .5 }); S.shake(8); crack(x, A.y, .9); spark(x, A.y - 10, 14, 620); bubble(A, { z: 1.1 }); flat('q_shock', A.x, A.y, .6, 80, 460, { c: C[1], k: .8 - .4 * floor(), a: .9 }); on.forEach(f => f()); await wait(.5); },
      s2: (A, T, on) => { ring(A); return near(A, T, on, { clip: 's2', big: 1, rush: { far: .12, d: .24, rate: .8 }, fx: (c, s, n, t) => { crack(t.x, t.y, 1); spark(c.x, c.y, 13, 620); } }); },
      // 千锤：两下轻的，第三下抡圆了砸
      async ult(A, T, on) { const t = T[0], s = dir(A); ring(A, 1.3); await rush(A, t, { far: .12, d: .22, rate: .8 }); const m = A.play('u1', { mix: .06 }); let now = 0; for (let i = 0; i < 3; i++) { await wait(m.hit[i] - now); now = m.hit[i]; const c = mid(t), last = i === 2; spark(c.x, c.y, last ? 24 : 9, last ? 860 : 500); H(c.x, c.y, last ? 1.3 : .6, { gy: last ? t.y : 0, dx: 160 * s }); Snd.play(last ? 'hit_ult' : 'hit', { vol: last ? .55 : .7, rate: last ? 1 : .8 + i * .1 }); S.stop(last ? .09 : .04); S.shake(last ? 19 : 9); if (last) { crack(t.x, t.y, 1.5); snap(1.05); on.forEach(f => f()); } else tick(t, .7, [1, .8, .5]); } await wait(.46); },
    };
  });

  /* ---------- 阿棠：热面包能补血 ---------- */
  Crimson.define('baker', { asp: .84 }, api => {
    const { wait, mid, dir, cen, every, floor, S, E, R, add } = api, C = ['#fffbea', '#ffdf9a', '#ffb45a', '#d87a34'], B = base(api, C), { bits, hitf: H, each, ring, grace, shoot } = B, near = hitf(B, api), steam = (x, y, n) => S.burst(n, () => ({ raw: 1, cell: 'q_puff', x: x + R(-30, 30), y: y + R(-10, 10), vy: -R(50, 130), wob: R(1, 4), l: R(.6, 1), s0: 40, s1: 130, c: '#ffffff', k: .2, a: .4, fin: .15, fout: .3 }));
    const feed = async (A, t, i, z = 1) => { const [x, y] = A.bone('handF', 60, 0); await shoot({ cell: ['bk_bun', 'bk_bread'][i % 2], s0: 84 * z, s1: 92 * z, aim: 0, vr: 5, k: .05, es: E.io }, x, y, t.x + t.ox, t.y - t.h * .62, .34, -130 - 20 * i, 26); grace(t, { z }); steam(t.x, t.y - t.h * .6, 4); Snd.play('heal', { vol: .32, rate: 1 + i * .07 }); };
    return {
      a: (A, T, on) => near(A, T, on, { rush: { far: .06 }, fx: (c, s, n) => { bits(c.x, c.y, 5, 260, { c: '#ffffff' }); steam(c.x, c.y, 2); } }),
      async s1(A, T, on) { const m = A.play('s1', { mix: .1 }); ring(A); steam(...A.bone('handF', 60, 0), 3); await wait(m.hit); Snd.play('buff', { vol: .4 }); await each(T, on, .1, (t, i) => feed(A, t, i, 1.15)); await wait(.45); },
      async s2(A, T, on) { const m = A.play('s2', { mix: .1 }); ring(A); await wait(m.hit); Snd.play('buff', { vol: .45 }); await each(T, on, .08, (t, i) => feed(A, t, i, .95)); await wait(.45); },
      // 丰收宴：面包从天上落下来，人人有份
      async ult(A, T, on) { const m = A.play('u1', { mix: .1 }), q = cen(T); ring(A, 1.4); await wait(m.hit); Snd.play('ult_go', { vol: .3 }); Snd.play('heal', { vol: .5 }); const off = every(.06, () => add({ raw: 1, cell: Math.random() < .5 ? 'bk_bun' : 'bk_bread', x: q.x + R(-340, 340), y: q.g - R(520, 600), vy: 420, g: 500, l: .8, s0: 58, s1: 58, r: R(0, 6), vr: R(-4, 4), k: .05, a: 1, fin: .1, fout: .8 })); await wait(.2); await each(T, on, .09, async (t, i) => { await wait(.16); add({ cell: 'q_disc', x: t.x, y: t.y - t.h * .5, l: .7, s0: 60, s1: t.h * 1.4, c: C[1], k: .85 - .4 * floor(), a: .55, fout: .5 }); grace(t, { z: 1.3 }); steam(t.x, t.y - t.h * .4, 5); Snd.play('heal', { vol: .3, rate: 1 + i * .06 }); }); off(); await wait(.5); },
    };
  });

  /* ---------- 白芷：长着鹿角的药师 ---------- */
  Crimson.define('herb', { asp: .9, hat: 40, v1: 2500 }, api => {
    const { wait, mid, dir, cen, every, floor, S, E, R, add } = api, C = ['#fbfff0', '#c8f0a8', '#7fcf8a', '#4a9a74'], B = base(api, C), { bits, flat, hitf: H, each, ring, grace, shoot, pillar } = B, leaf = (x, y, n, v, o = {}) => bits(x, y, n, v, { cell: 'hb_leaf', s: 34, g: 60, dr: 1.3, l: 1.4, ...o });
    return {
      async a(A, T, on) { const t = T[0], c = mid(t), n = A.alt = !A.alt, m = A.play(n ? 'a1' : 'a2', { mix: .08 }); await wait(m.hit); const [x, y] = A.bone(n ? 'handN' : 'handF', 60, 0); S.burst(6, i => ({ raw: 1, cell: 'q_puff', x, y, vx: (c.x - x) * R(2.4, 3.2), vy: (c.y - y) * R(2.4, 3.2) + R(-50, 50), dr: 1.6, l: .5, s0: 40, s1: 170, r: i, c: C[1 + i % 2], k: .2, a: .5, dl: i * .015, fout: .4 })); await shoot({ cell: 'hb_leaf', s0: 60, s1: 66, aim: 0, vr: 10 }, x, y, c.x, c.y, .27, n ? -46 : 46, 34); Snd.play('hit', { vol: .65 }); S.stop(.03); S.shake(6); H(c.x, c.y, .55); leaf(c.x, c.y, 4, 230); on.forEach(f => f()); await wait(.28); },
      // 敷药：一片大叶子盖在伤口上
      async s1(A, T, on) { const m = A.play('s1', { mix: .1 }); ring(A); await wait(m.hit); await each(T, on, .1, async (t, i, c) => { const [x, y] = A.bone('handF', 60, 0); await shoot({ cell: 'hb_leaf', s0: 90, s1: 120, aim: 0, vr: 4, k: .1, es: E.io }, x, y, t.x + t.ox, c.y, .36, -120, 34); grace(t, { z: 1.1, cell: 'hb_leaf' }); Snd.play('heal', { vol: .42 }); }); await wait(.45); },
      // 草木清香：叶子绕着全队转一圈
      async s2(A, T, on) { const m = A.play('s2', { mix: .1 }), q = cen(T); ring(A); await wait(m.hit); Snd.play('buff', { vol: .4 }); flat('q_wind', q.x, q.g, 1.1, 180, 940, { c: C[1], vr: 3, k: .8 - .4 * floor(), a: .75 }); for (let i = 0; i < 14; i++) add({ cell: 'hb_leaf', x: q.x, y: q.g, l: 1.1, s0: 40, s1: 34, r: i, vr: 4, k: .1, a: 1, dl: i * .02, fin: .12, fout: .7, path(p, k) { const th = i / 14 * 6.28 + k * 4, r = 120 + 260 * k; p.x = q.x + Math.cos(th) * r; p.y = q.g - 60 + Math.sin(th) * r * .4 - 120 * k; } }); await wait(.16); await each(T, on, .07, async (t, i) => { grace(t, { cell: 'hb_leaf', n: 4 }); Snd.play('heal', { vol: .25, rate: 1 + i * .06 }); }); await wait(.5); },
      // 百草汤：每个人脚下长出一圈草药，绿光往上冒
      async ult(A, T, on) { const m = A.play('u1', { mix: .1 }), q = cen(T); ring(A, 1.4); await wait(m.hit); Snd.play('ult_go', { vol: .3 }); Snd.play('heal', { vol: .5, rate: .9 }); leaf(q.x, q.g - 100, 20, 480, { up: 200, w: 200 }); await each(T, on, .09, async (t, i) => { pillar(t.x, t.y, .75); for (let j = 0; j < 6; j++) { const th = j / 6 * 6.28; add({ cell: 'hb_leaf', x: t.x + Math.cos(th) * t.w * .5, y: t.y + Math.sin(th) * 26 - 16, l: .9, s0: 10, s1: 52, r: -Math.PI / 2 + Math.cos(th) * .7, k: .1, a: 1, ease: E.back, z: Math.sin(th) > 0 ? 1 : 0, fin: .05, fout: .6 }); } grace(t, { z: 1.25, cell: 'hb_leaf' }); Snd.play('heal', { vol: .3, rate: 1 + i * .06 }); }); await wait(.55); },
    };
  });

  /* ---------- 琥珀：元气满满的炼金术士 ---------- */
  Crimson.define('hupo', { asp: .86, hat: 8 }, api => {
    const { wait, mid, dir, snap, cen, floor, S, E, R, add } = api, C = ['#fff6da', '#ffcf5a', '#ff9430', '#e0542a'], B = base(api, C), { bits, flat, hitf: H, each, ring, grace, shoot } = B, drops = (x, y, n, v, o = {}) => bits(x, y, n, v, { cell: 'drop', c: C[2], s: 26, g: 640, dr: .6, l: .9, ...o }), glass = (x, y) => bits(x, y, 5, 330, { cell: 'ice', s: 20, g: 800, dr: .7, l: .7 }), toss = (A, X, Y, z = 1, t = .34) => { const [x, y] = A.bone('handF', 60, 0); Snd.play('swing', { vol: .4, rate: 1.3 }); return shoot({ cell: 'hp_flask', s0: 74 * z, s1: 84 * z, aim: 0, vr: 9, k: .1, es: E.lin }, x, y, X, Y, t, -140, 26); };
    // 红色的上升箭头，表示攻击变强
    const fire = (t, z = 1) => { grace(t, { z }); for (let j = 0; j < 4; j++) add({ cell: 'q_streak', x: t.x + R(-1, 1) * t.w * .35, y: t.y - t.h * .2, vy: -t.h * 1.6, l: .5, s0: 15, s1: 6, st: 7, r: Math.PI / 2, c: C[2], k: .9 - .4 * floor(), a: .9, dl: j * .05, fout: .5 }); };
    return {
      async a(A, T, on) { const t = T[0], c = mid(t), n = A.alt = !A.alt, m = A.play(n ? 'a1' : 'a2', { mix: .08 }); await wait(m.hit); await toss(A, c.x, c.y, .85, .28); Snd.play('hit', { vol: .7 }); Snd.play('ice', { vol: .25, rate: 1.5 }); S.stop(.035); S.shake(7); H(c.x, c.y, .58); glass(c.x, c.y); drops(c.x, c.y, 6, 280, { up: 100 }); on.forEach(f => f()); await wait(.28); },
      // 沸腾药剂：抛到半空炸开，橙色的雨淋在大家身上
      async s1(A, T, on) { const m = A.play('s1', { mix: .1 }), q = cen(T); ring(A); await wait(m.hit); await toss(A, q.x, q.y - 230, 1.1, .32); Snd.play('ice', { vol: .3, rate: 1.5 }); Snd.play('buff', { vol: .5 }); add({ cell: 'q_flare', x: q.x, y: q.y - 230, l: .3, s0: 100, s1: 620, c: C[1] }); glass(q.x, q.y - 230); drops(q.x, q.y - 230, 26, 420, { w: 60, g: 760, l: 1.1 }); await wait(.24); await each(T, on, .06, async (t, i) => fire(t)); await wait(.48); },
      // 爆燃瓶：砸在敌人身上炸成一团火
      async s2(A, T, on) { const t = T[0], c = mid(t), m = A.play('s2', { mix: .1 }); ring(A); await wait(m.hit); await toss(A, c.x, c.y, 1.15, .3); Snd.play('hit_big', { vol: .6 }); Snd.play('fire', { vol: .6 }); S.stop(.06); S.shake(12); H(c.x, c.y, .95, { gy: t.y }); glass(c.x, c.y); S.burst(12, i => ({ raw: 1, cell: 'flame', x: c.x + R(-60, 60), y: c.y + R(-20, 70), vy: -R(60, 200), l: R(.4, .7), s0: R(60, 110), s1: 20, r: R(-.3, .3), c: C[1 + i % 3], k: .9, a: .9, dl: R(0, .1), fout: .4 })); S.burst(4, i => ({ raw: 1, cell: 'q_puff', x: c.x + R(-40, 40), y: c.y - 30, vy: -R(40, 100), l: .9, s0: 90, s1: 240, r: i, c: '#5a3a2a', k: 0, a: .4, z: 0, dl: .1, fout: .3 })); on.forEach(f => f()); await wait(.42); },
      // 元气大爆发：连抛三瓶，三声闷响，全队金光一闪
      async ult(A, T, on) { const m = A.play('u1', { mix: .1 }), q = cen(T); ring(A, 1.4); await Promise.all([0, 1, 2].map(i => wait(m.hit[i]).then(async () => { const X = q.x + [-170, 170, 0][i], Y = q.y - [200, 220, 280][i]; await toss(A, X, Y, 1.2, .3); Snd.play('hit', { vol: .5, rate: 1.1 + i * .15 }); Snd.play('ice', { vol: .25, rate: 1.4 }); add({ cell: 'q_flare', x: X, y: Y, l: .3, s0: 120, s1: 700, c: C[1] }); add({ cell: 'q_shock', x: X, y: Y, l: .5, s0: 40, s1: 460, c: C[2], k: .8 - .4 * floor(), a: .9, ease: E.out, fout: .3 }); glass(X, Y); drops(X, Y, 16, 400, { g: 700, l: 1.1 }); S.shake(6 + i * 2); }))); Snd.play('buff', { vol: .55 }); await each(T, on, .07, async t => { add({ cell: 'q_disc', x: t.x, y: t.y - t.h * .5, l: .7, s0: 60, s1: t.h * 1.4, c: C[1], k: .85 - .4 * floor(), a: .6, fout: .5 }); fire(t, 1.3); }); await wait(.5); },
    };
  });

  /* ---------- 铃兰：面无表情的女仆，盾牌擦得锃亮 ---------- */
  Crimson.define('linglan', { asp: .94 }, api => {
    const { wait, mid, dir, snap, cen, floor, hold, stop, S, E, R, add } = api, C = ['#ffffff', '#dfe9ff', '#9fb8f0', '#5a74c0'], B = base(api, C), { bits, show, hitf: H, rush, each, ring, bubble } = B, near = hitf(B, api), glint = (x, y, z = 1) => { add({ cell: 'q_flare', x, y, l: .35, s0: 80 * z, s1: 560 * z, r: .3, c: C[0] }); bits(x, y, 5, 160); }, sh = A => A.bone('shield', 0, 0);
    return {
      a: (A, T, on) => near(A, T, on, { rush: { far: .04 }, fx: (c, s) => { add({ cell: 'q_shock', x: c.x - 40 * s, y: c.y, l: .3, s0: 90, s1: 300, st: .5, c: C[1], k: .85 - .4 * floor(), a: .9, ease: E.out, fout: .3 }); } }),
      // 女仆守则：行一个礼，盾立到身前，亮一下
      async s1(A, T, on) { const m = A.play('s1', { mix: .1 }); ring(A); await wait(m.hit); Snd.play('shield', { vol: .55 }); glint(...sh(A)); bubble(A, { z: 1.12 }); on.forEach(f => f()); await wait(.5); },
      // 盾面反光：把光对准敌人的眼睛
      async s2(A, T, on) { const t = T[0], c = mid(t), m = A.play('s2', { mix: .1 }), u = floor(); ring(A); await wait(m.hit); const [x, y] = sh(A); Snd.play('star', { vol: .5, rate: 1.4 }); glint(x, y, 1.2); add({ cell: 'q_streak', x: (x + c.x) / 2, y: (y + c.y) / 2, l: .4, s0: 90, s1: 20, st: Math.hypot(c.x - x, c.y - y) / 86, r: Math.atan2(c.y - y, c.x - x), c: C[1], k: 1 - .4 * u, a: 1, fin: .08, fout: .5 }); await wait(.08); Snd.play('hit_big', { vol: .5, rate: 1.2 }); S.stop(.055); S.shake(10); add({ x: c.x, y: c.y, l: .3, s0: 200, s1: 620, c: C[0], a: .8, fout: .2 }); H(c.x, c.y, .85, { gy: t.y, dx: 160 * dir(A) }); on.forEach(f => f()); await wait(.4); },
      // 请勿打扰：每个人面前立起一面盾
      async ult(A, T, on) { const m = A.play('u1', { mix: .1 }), s = dir(A); ring(A, 1.4); await wait(m.hit); Snd.play('ult_go', { vol: .3 }); S.shake(7); glint(...sh(A), 1.5); await each(T, on, .08, async (t, i, c) => { show('lg_shield', c.x + 46 * s, c.y + 14, 1, t.h * .2, t.h * .66, { ease: E.back, k: .1, a: .95, fout: .4 }); bubble(t); Snd.play('shield', { vol: .4, rate: .95 + i * .06 }); await wait(.12); glint(c.x + 30 * s, c.y - 20, .5); }); await wait(.55); },
    };
  });

  /* ---------- 鸦羽：独来独往的猎手，弩和黑羽 ---------- */
  Crimson.define('yayu', { asp: .86 }, api => {
    const { wait, mid, dir, snap, cen, fly, every, floor, hold, stop, S, E, R, TAU, add, til } = api, C = ['#f6ecff', '#b796f0', '#6a4ac0', '#3a2470'], B = base(api, C), { bits, hitf: H, each, ring, shoot } = B, fe = (x, y, n, v, o = {}) => bits(x, y, n, v, { cell: 'yy_feather', s: 40, g: 80, dr: 1.4, l: 1.4, ...o }), gun = A => A.bone('xbow', 90, 0);
    const bolt = async (A, c, z = 1) => { const [x, y] = gun(A); add({ cell: 'q_flare', x, y, l: .15, s0: 50, s1: 260 * z, c: C[1] }); Snd.play('click', { vol: .5, rate: .8 }); Snd.play('swing', { vol: .45, rate: 1.7 }); await shoot({ cell: 'q_streak', s0: 26 * z, s1: 26 * z, st: 4, c: C[0], k: 1 }, x, y, c.x, c.y, .13, 0, 34 * z); };
    return {
      async a(A, T, on) { const t = T[0], c = mid(t), n = A.alt = !A.alt, m = A.play(n ? 'a1' : 'a2', { mix: .08 }); await wait(m.hit); await bolt(A, c); Snd.play('hit', { vol: .75, rate: 1.1 }); S.stop(.04); S.shake(7); H(c.x, c.y, .56, { dx: 200 * dir(A) }); fe(c.x, c.y, 2, 200); on.forEach(f => f()); await wait(.28); },
      // 鸦羽标记：一根黑羽钉在敌人身上，弩箭跟着到
      async s1(A, T, on) { const t = T[0], c = mid(t), m = A.play('s1', { mix: .1 }), u = floor(); ring(A); const D = m.hit; fly({ cell: 'yy_feather', s0: 110, s1: 120, k: .1, es: E.in }, c.x + 60, c.y - 460, c.x, c.y, D * .7, 0).then(() => { add({ cell: 'q_shock', x: c.x, y: c.y, l: .6, s0: 300, s1: 150, c: C[1], k: .85 - .4 * u, a: 1, ease: E.out4, fout: .6 }); Snd.play('dark', { vol: .35, rate: 1.4 }); }); await wait(D); await bolt(A, c, 1.4); Snd.play('hit_big', { vol: .55, rate: 1.1 }); S.stop(.06); S.shake(11); H(c.x, c.y, .88, { dx: 220 * dir(A), gy: t.y }); fe(c.x, c.y, 7, 320); on.forEach(f => f()); await wait(.38); },
      // 黑羽束缚：羽毛围着敌人越转越紧
      async s2(A, T, on) { const t = T[0], c = mid(t), m = A.play('s2', { mix: .1 }); ring(A); Snd.play('dark', { vol: .4 }); await wait(m.hit); const D = .5; for (let i = 0; i < 12; i++) add({ cell: 'yy_feather', x: c.x, y: c.y, l: D + .1, s0: 62, s1: 50, k: .1, a: 1, fin: .1, fout: .9, path(p, k) { const th = i / 12 * TAU + p.t * 9, r = 210 - 130 * E.in(Math.min(1, p.t / D)); p.x = c.x + Math.cos(th) * r; p.y = c.y + Math.sin(th) * r * .5 + (i % 3 - 1) * 34; p.r = th + Math.PI / 2; p.z = Math.sin(th) > 0 ? 1 : 0; } }); await wait(D); Snd.play('hit_big', { vol: .5, rate: 1.1 }); S.stop(.055); S.shake(10); add({ cell: 'q_shock', x: c.x, y: c.y, l: .4, s0: 340, s1: 130, sy: .6, c: C[1], k: .9 - .4 * floor(), a: 1, fout: .6 }); H(c.x, c.y, .8, { gy: t.y }); fe(c.x, c.y, 6, 280); on.forEach(f => f()); await wait(.4); },
      // 万鸦噬影：一群黑鸦从她身后飞出来，掠过所有敌人
      async ult(A, T, on) { const m = A.play('u1', { mix: .1 }), q = cen(T), s = dir(A); ring(A, 1.4); Snd.play('dark', { vol: .5, rate: .9 }); await wait(m.hit); Snd.play('swing_big', { vol: .5, rate: .8 }); const x0 = A.x - 160 * s, X = q.x + 520 * s; for (let i = 0; i < 18; i++) { const y0 = A.y - A.h * R(.4, 1.5), y1 = q.y + R(-120, 120), z = R(80, 130); wait(i * .024).then(() => fly({ cell: 'yy_crow', s0: z, s1: z, k: 0, aim: 0, st: s, fin: .06, fout: .85 }, x0 + R(-80, 80), y0, X, y1 - 60, .62, R(-90, 90), p => { p.sy = .55 + .45 * Math.abs(Math.sin(p.t * 26 + i)); if (Math.random() < .12) fe(p.x, p.y, 1, 60); })); } await wait(.34); await each(T, on, .06, async (t, i, c) => { H(c.x, c.y, .9, { gy: t.y, dx: 200 * s }); fe(c.x, c.y, 6, 320); Snd.play('hit', { vol: .6, rate: .95 + i * .06 }); S.stop(.025); S.shake(12); }); await wait(.5); },
    };
  });
})();
