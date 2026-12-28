/* 星图远征的规则和存档，不碰画面。画面在 js/tourui.js，战斗接在 js/fight.js、js/result.js。
   一趟连打 8 关，生命和大招能量带到下一关；输了从第 1 关重来，次数不限，奖励每周每档每关只领一次。
   路线由「第几周 + 哪一档」算出来，同一周固定，周一零点换。
   战斗中途退出或刷新：开打时记下队伍、等级、装备和随机种子，每一步再记一笔（localStorage 的 star-garden-tour-存档号），
   回来时把记下的步骤照原样重算一遍，从断掉的地方接着打。所以断线不会白输，刷新也不能重打输掉的一关。
   数值都在 G.TOUR，难度用 qa/toursim.py 核对过，改了要重跑 */
Object.assign(G, {
  TOUR: {
    // 每一列是什么：b 战斗，s 岔路口（休息点或宝箱）。八场战斗，最后一场是首领
    COL: ['b', 'b', 'b', 's', 'b', 'b', 'b', 's', 'b', 'b'], MEN: 10, UP: 5, BLESS: [2, 4, 6],   // BLESS：打赢第几关以后选祝福；精英战和宝箱另外各送一次
    REST: { hp: .4, en: 30 },
    TIER: [
      { n: '普通', gate: 0, base: 1, need: [16500, 18000, 20000, 21500, 23000, 25000, 26500, 28500], elite: 1.12, boss: 1, tire: 0, xp: [500, 550, 600, 650, 700, 800, 900, 1500],
        gift: [{ g: 20, c: 400 }, { g: 20, c: 450 }, { g: 20, c: 500 }, { g: 30, c: 600, s: 1 }, { g: 30, c: 700 }, { g: 30, c: 800 }, { g: 30, c: 900 }, { g: 60, c: 1050, s: 2 }], box: { c: 300 } },
      { n: '高难', gate: 1, base: 2, need: [45000, 50000, 55000, 60000, 66000, 72000, 77000, 96000], elite: 1.12, boss: 1, tire: .3, xp: [3000, 3300, 3600, 4000, 4400, 4800, 5400, 9000],
        gift: [{ g: 40, c: 800 }, { g: 40, c: 900 }, { g: 40, c: 1000 }, { g: 60, c: 1200, s: 1 }, { g: 60, c: 1400 }, { g: 60, c: 1600, s: 1 }, { g: 60, c: 1800 }, { g: 120, c: 2100, s: 3, e: 1 }], box: { c: 600 } },
    ],
    // 祝福：k 图标，d 说明，up 加在上场的人身上；m 是这一趟的情况。el- 开头的（某属性攻击提高）由 bless() 现做
    BL: {
      edge: { n: '锋芒之星', k: 'sword', d: '全队攻击 +12%', up: u => { u.atk = Math.round(u.atk * 1.12); } },
      wall: { n: '壁垒之星', k: 'def', d: '全队受到的伤害 -10%', up: u => { u.cut = 1 - (1 - u.cut) * .9; } },
      life: { n: '磐石之星', k: 'hp', d: '全队最大生命 +15%', up: u => { u.mhp = Math.round(u.mhp * 1.15); } },
      swift: { n: '疾行之星', k: 'spd', d: '全队速度 +12%', up: u => { u.spd = Math.round(u.spd * 1.12); } },
      claw: { n: '利爪之星', k: 'aim', d: '全队暴击率 +12%', up: u => { u.crit += .12; } },
      ray: { n: '裂光之星', k: 'star', d: '全队暴击伤害 +35%', up: u => { u.cx = (u.cx || 0) + .35; } },
      spring: { n: '甘泉之星', k: 'heal', d: '全队的治疗量 +20%', up: u => { u.hx = (u.hx || 1) * 1.2; } },
      ward: { n: '铸盾之星', k: 'def', d: '每关开场，全队得到最大生命 15% 的护盾', up: u => { u.sh += Math.round(u.mhp * .15); } },
      dawn: { n: '启明之星', k: 'star', d: '每关开场，全队大招能量 +30', up: u => { u.en = Math.min(G.EN, u.en + 30); } },
      hunt: { n: '猎首之星', k: 'aim', d: '对首领的伤害 +25%', up: u => { u.bx = (u.bx || 1) * 1.25; } },
      fresh: { n: '新芽之星', k: 'sup', d: '这一趟第一次上场的人，攻击 +30%', up: (u, m) => { if (m.first) u.atk = Math.round(u.atk * 1.3); } },
      dew: { n: '晨露之星', k: 'heal', d: '每打赢一关，没倒下的人恢复 15% 生命', win: .15 },
      front: { n: '先锋之星', k: 'def', d: '前排受到的伤害 -18%', up: u => { if (!u.row) u.cut = 1 - (1 - u.cut) * .82; } },
      rear: { n: '后援之星', k: 'sup', d: '后排攻击 +18%', up: u => { if (u.row) u.atk = Math.round(u.atk * 1.18); } },
      calm: { n: '安眠之星', k: 'hp', d: '疲劳的影响减半', calm: 1 },
    },
  },
});
const Tour = {
  /* ---------- 随机：同一个种子永远得到同一串数 ---------- */
  rng(a) { a >>>= 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; },
  mix(...L) { let h = 2166136261; for (const v of L) for (const c of String(v) + '|') { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; },
  /* ---------- 路线 ----------
     一列三个星点（最后一列只有首领），只能走到上下相差一格以内的点。n 是第几关（岔路口没有） */
  maps: {},
  map(w, t) {
    const key = w + '-' + t; if (this.maps[key]) return this.maps[key]; const R = this.rng(this.mix('tour', w, t)), pick = L => L[Math.floor(R() * L.length)], T = G.TOUR.TIER[t], C = G.TOUR.COL, used = new Set(); let n = 0;
    const S = G.STAGE.map((s, i) => i).filter(i => !G.STAGE[i].endless), of = k => S.filter(i => Loot.kind(G.STAGE[i]) === k), N = of('n').filter(i => G.STAGE[i].no > 3), E = of('e'), B = of('b'), M = C.map((c, x) => {
      if (c === 's') { const L = ['rest', 'box', pick(['rest', 'box'])]; for (let i = 2; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.map((k, l) => ({ x, l, k })); }
      n++; if (x === C.length - 1) return [this.foe(T, { x, l: 1, k: 'boss', n, i: pick(B) }, R)];
      const el = n > 1 ? Math.floor(R() * 3) : -1; return [0, 1, 2].map(l => { const P = (l === el ? E : N).filter(i => !used.has(i)), i = pick(P); used.add(i); return this.foe(T, { x, l, k: l === el ? 'elite' : 'fight', n, i }, R); });
    });
    const g = Object.keys(G.SET); M.gear = { s: pick(g), p: Math.floor(R() * 3), q: 3, l: 1 }; return this.maps[key] = M;
  },
  // 一关的敌人：借用一个关卡的后两波，再按这一关该有的推荐战力调强弱
  foe(T, o) {
    const s = G.STAGE[o.i], a = s.t[T.base], need = Math.round(T.need[o.n - 1] * (o.k === 'elite' ? T.elite : 1) / 50) * 50, f = T.need[o.n - 1] * (o.k === 'elite' ? T.elite : o.k === 'boss' ? T.boss : 1) / a[2]; o.w = s.w.slice(-2); o.bg = s.bg; o.th = s.th; o.name = s.n; o.need = need; o.t = [+(a[0] * f).toFixed(4), +(a[1] * f).toFixed(4), need, T.xp[o.n - 1]]; o.bk = s.bk ? s.bk[T.base] : 1; return o;
  },
  last(M) { return M.length - 1; },
  /* ---------- 开放、奖励 ---------- */
  open(d, t) { return Purse.won(d, G.TOUR.TIER[t].gate, G.GATE); },
  why(t) { return `打通${G.TIER[G.TOUR.TIER[t].gate].n} 5-1 后开放`; },
  // 第 n 关（1～8）的奖励；装备是这一周定好的那件
  gift(t, n, w = Purse.wid()) { const q = { ...G.TOUR.TIER[t].gift[n - 1] }; if (q.e) q.e = { ...this.map(w, t).gear }; return q; },
  // 这一周领过哪些：1～8 是关，s3、s7 是宝箱
  got(d, t, w = d.tour.w) { const k = w + '-' + t; return d.tour.got[k] || (d.tour.got[k] = {}); },
  // 换了一周：清掉旧记录，没打完的那一趟作废。返回真表示刚换过、而且丢掉了一趟
  sync(d) { const w = Purse.wid(), q = d.tour; if (q.w >= w) return false; q.w = w; for (const k in q.got) if (+k.split('-')[0] < w) delete q.got[k]; const had = q.run.some(Boolean); q.run = [null, null]; this.unlog(); return had; },
  left(d, t) { const g = this.got(d, t); return G.TOUR.TIER[t].gift.filter((_, i) => !g[i + 1]).length; },
  // 这周还有没领的，而且开放了
  dot(d) { const w = Purse.wid(); return G.TOUR.TIER.some((_, t) => { if (!this.open(d, t)) return false; const g = d.tour.got[w + '-' + t] || {}; return G.TOUR.TIER[t].gift.some((_, i) => !g[i + 1]); }); },
  /* ---------- 一趟 ----------
     run：id 编号，w 第几周，h 选的人，s 每人的 [生命千分比, 能量, 连打几场, 上过几场]，p 走过的每一列在第几条，bl 祝福，pk 等着选的祝福，f 打到一半的战斗 */
  run(d, t) { return d.tour.run[t]; },
  start(d, t, H) {
    this.sync(d); H = [...new Set(H)].filter(k => d.own[k]).slice(0, G.TOUR.MEN); if (!this.open(d, t) || !H.length || d.tour.run[t]) return null; d.tour.n++;
    const s = {}; for (const k of H) s[k] = [1000, 30, 0, 0]; d.tour.pre[t] = H.slice(); return d.tour.run[t] = { id: Date.now().toString(36) + '-' + d.tour.n, w: d.tour.w, h: H, s, p: [], bl: [], pk: [], bn: 0, f: null };
  },
  end(d, t) { const r = d.tour.run[t]; if (!r) return; d.tour.end = [...d.tour.end, r.id].slice(-12); d.tour.run[t] = null; this.unlog(t); },
  alive: r => r.h.filter(k => r.s[k][0] > 0),
  // 已经打赢几关
  wins(r) { return r.p.filter((_, x) => G.TOUR.COL[x] === 'b').length; },
  // 现在能走到的点
  next(r, t) { const M = this.map(r.w, t), x = r.p.length, C = M[x]; if (!C || r.pk.length || r.f) return []; return !x || C.length === 1 ? C.slice() : C.filter(o => Math.abs(o.l - r.p[x - 1]) <= 1); },
  can(r, t, o) { return !!o && this.next(r, t).some(q => q.x === o.x && q.l === o.l); },
  /* ---------- 休息点、宝箱、祝福 ---------- */
  rest(d, t, o) { const r = this.run(d, t); if (!r || o.k !== 'rest' || !this.can(r, t, o)) return false; const R = G.TOUR.REST; for (const k of this.alive(r)) { const s = r.s[k]; s[0] = Math.min(1000, s[0] + R.hp * 1000); s[1] = Math.min(G.EN, s[1] + R.en); s[2] = 0; } r.p.push(o.l); return true; },
  // 宝箱：多选一次祝福；金币每周只有第一次有
  box(d, t, o) { const r = this.run(d, t); if (!r || o.k !== 'box' || !this.can(r, t, o)) return null; r.p.push(o.l); const g = this.got(d, t, r.w); let got = {}; if (!g['s' + o.x]) { g['s' + o.x] = 1; got = Purse.give(d, G.TOUR.TIER[t].box); } this.offer(r, t); return got; },
  bless(id) { if (id.startsWith('el-')) { const e = id.slice(3), E = G.EL[e]; return E && { id, el: e, n: E.n + '之星', k: 'star', d: `${E.n}属性的人攻击 +25%`, up: u => { if (u.el === e) u.atk = Math.round(u.atk * 1.25); } }; } const b = Object.prototype.hasOwnProperty.call(G.TOUR.BL, id) && G.TOUR.BL[id]; return b ? { id, ...b } : null; },
  // 再给一次三选一。由这一趟的编号决定，刷新不会变；已经有的不再出现
  offer(r, t) {
    const R = this.rng(this.mix(r.id, 'bl', r.bn++)), have = new Set([...r.bl, ...r.pk.flat()]), c = {}; for (const k of r.h) c[G.HERO[k].el] = (c[G.HERO[k].el] || 0) + 1;
    const P = [...Object.keys(G.TOUR.BL).filter(k => k !== 'calm' || G.TOUR.TIER[t].tire), ...Object.keys(c).filter(e => c[e] > 1).map(e => 'el-' + e)].filter(k => !have.has(k)), L = []; while (L.length < 3 && P.length) L.push(P.splice(Math.floor(R() * P.length), 1)[0]); if (L.length) r.pk.push(L);
  },
  choose(d, t, id) { const r = this.run(d, t); if (!r || !r.pk.length || !r.pk[0].includes(id)) return false; r.pk.shift(); r.bl.push(id); return true; },
  /* ---------- 战斗 ---------- */
  tired(r, t, k) { const n = r.s[k][2]; return n * G.TOUR.TIER[t].tire * (r.bl.includes('calm') ? .5 : 1); },
  // 派人出战：先把这一场记进存档，再开打
  send(d, t, o, H) {
    const r = this.run(d, t); if (!r || !this.can(r, t, o) || !o.n) return false; H = [...new Set(H)].filter(k => r.s[k] && r.s[k][0] > 0 && d.own[k]).slice(0, G.TOUR.UP); if (!H.length) return false; const own = {}, lv = {}; for (const k of H) { own[k] = d.own[k]; lv[k] = [Grow.lv(d, k), 0]; }
    r.f = { x: o.x, l: o.l, h: H, own, lv, gear: JSON.parse(JSON.stringify(Gear.all(d, H))), sd: this.mix(r.id, o.x, o.l) }; this.unlog(t); return true;
  },
  node(r, t) { const f = r.f; return this.map(r.w, t)[f.x].find(q => q.l === f.l); },
  // 这一场的关卡资料，放在 G.STAGE.tour 上，战斗画面照平常的关卡用
  stage(r, t) { const o = this.node(r, t); return G.STAGE.tour = { n: `第 ${o.n} 关`, bg: o.bg, mu: o.k === 'boss' ? 'boss' : 'battle', th: o.th, no: 0, w: o.w, t: [o.t], bk: [o.bk], tour: { t, n: o.n, k: o.k } }; },
  // 建好这一场。replay 为真时把记下的步骤重算一遍
  fight(d, t, replay = 1) {
    const r = this.run(d, t), f = r && r.f; if (!f) return null; const S = this.stage(r, t), b = new Battle(f.h, f.own, 'tour', { lv: f.lv, gear: f.gear, bond: 1, rnd: this.rng(f.sd) }), BL = r.bl.map(k => this.bless(k)).filter(Boolean); b.tour = { t, r, n: S.tour.n, log: '' };
    for (const u of b.H) { const s = r.s[u.id], m = { first: !s[3] }; u.en = Math.min(G.EN, s[1] + (u.en - 30)); for (const q of BL) if (q.up) q.up(u, m); u.atk = Math.max(1, Math.round(u.atk * Math.max(.3, 1 - this.tired(r, t, u.id)))); u.hp = Math.max(1, Math.round(u.mhp * s[0] / 1000)); }
    if (replay) { const L = this.log(t, r); if (L) { this.redo(b, L); b.tour.log = L; b.ev = []; b.emit('wave', { n: b.wave }); } } return b;
  },
  // 记一步：n 下一个人行动，u 大招，b 合击，f 点名集火（没有点名是 f-）。接着打时照着重算
  note(b, s) { const q = b.tour; if (!q) return; q.log += s; try { localStorage.setItem(this.lk(q.t), q.r.id + '/' + q.r.f.x + '/' + q.log); } catch (e) { } },
  redo(b, L) { for (const s of L.match(/n|[ub]\d|f[-\d]/g) || []) { if (b.over) break; const i = +s[1]; if (s === 'n') b.next(); else if (s[0] === 'u') b.ultNow(i); else if (s[0] === 'b') b.bondNow(i); else b.focus = s[1] === '-' ? null : b.E[i] || null; b.ev.length = 0; } },
  lk: t => `star-garden-tour-${Save.slot}-${t}`,
  log(t, r) { try { const [id, x, L] = (localStorage.getItem(this.lk(t)) || '').split('/'); return id === r.id && +x === r.f.x ? L : ''; } catch (e) { return ''; } },
  unlog(t = -1) { for (const k of t < 0 ? [0, 1] : [t]) try { localStorage.removeItem(this.lk(k)); } catch (e) { } },
  /* 打完一场：记下每人的生命和能量，发奖励。返回 { win, n, got 这次拿到的, had 这周领过, end 这一趟结束了, all 八关全过 } */
  finish(d, b) {
    const { t, r, n } = b.tour, win = b.over === 'win', o = { win, n, t, got: null, had: false, end: !win, all: false }; if (d.tour.run[t] !== r || !r.f) return o; const f = r.f;
    for (const u of b.H) { const s = r.s[u.id]; s[0] = u.hp > 0 ? Math.max(1, Math.round(u.hp / u.mhp * 1000)) : 0; s[1] = u.hp > 0 ? Math.min(G.EN, Math.round(u.en)) : 0; s[3]++; } for (const k of r.h) r.s[k][2] = f.h.includes(k) ? r.s[k][2] + 1 : 0;
    if (!win) { this.end(d, t); return o; } const node = this.node(r, t); r.f = null; r.p.push(node.l); this.unlog(t); const g = this.got(d, t, r.w); if (g[n]) o.had = true; else { g[n] = 1; o.got = Purse.give(d, this.gift(t, n, r.w)); }
    if (n === 8) { o.end = o.all = true; this.end(d, t); return o; } const dew = r.bl.reduce((a, k) => a + ((this.bless(k) || {}).win || 0), 0); if (dew) for (const k of this.alive(r)) r.s[k][0] = Math.min(1000, r.s[k][0] + dew * 1000); if (node.k === 'elite') this.offer(r, t); if (G.TOUR.BLESS.includes(n)) this.offer(r, t);
    if (!this.alive(r).length) { this.end(d, t); o.end = true; } return o;
  },
  /* ---------- 挑人：最强的几个，保证有防御和恢复 ---------- */
  ten(d) { const L = Object.keys(d.own).filter(k => G.HERO[k]).sort((a, b) => Core.mine(d, b) - Core.mine(d, a)), T = L.slice(0, G.TOUR.MEN); for (const r of ['heal', 'def']) { let n = 2 - T.filter(k => G.HERO[k].role === r).length; for (const k of L) { if (n <= 0) break; if (T.includes(k) || G.HERO[k].role !== r) continue; const i = T.map((q, j) => j).reverse().find(j => ['atk', 'ctl', 'sup'].includes(G.HERO[T[j]].role)); if (i == null) break; T.splice(i, 1); T.push(k); n--; } } return T; },
  // 现在的战力：算上剩下的生命和疲劳
  mine(d, r, t, k) { return Math.round(Core.mine(d, k) * (1 - this.tired(r, t, k)) * Math.sqrt(Math.max(0, r.s[k][0]) / 1000)); },
  five(d, r, t) { const L = this.alive(r).sort((a, b) => this.mine(d, r, t, b) - this.mine(d, r, t, a)), T = []; for (const q of ['def', 'heal']) { const k = L.find(i => G.HERO[i].role === q); if (k) T.push(k); } for (const k of L) if (T.length < G.TOUR.UP && !T.includes(k)) T.push(k); return T; },
};
/* ---------- 存档 ---------- */
(() => {
  const int = (v, hi = 1e9) => { v = Math.floor(Number(v)); return v > 0 ? Math.min(hi, v) : 0; }, ids = (L, d, n) => Array.isArray(L) ? [...new Set(L)].filter(k => typeof k === 'string' && Object.prototype.hasOwnProperty.call(G.HERO, k) && d.own[k]).slice(0, n) : [], C = G.TOUR.COL;
  // 坏掉的一趟直接作废，不让它卡住整个存档
  const fix = (r, d, t, end) => {
    if (!r || typeof r !== 'object' || !r.s || !/^[\w-]{3,24}$/.test(r.id) || end.includes(r.id) || !Array.isArray(r.p) || r.p.length >= C.length || r.p.some(l => ![0, 1, 2].includes(l))) return null; const h = ids(r.h, d, G.TOUR.MEN), s = {}; if (!h.length) return null; for (const k of h) { const q = Array.isArray(r.s[k]) ? r.s[k] : [1000, 30, 0, 0]; s[k] = [int(q[0], 1000), int(q[1], G.EN), int(q[2], 9), int(q[3], 9)]; }
    if (!h.some(k => s[k][0] > 0)) return null; const ok = k => typeof k === 'string' && !!Tour.bless(k), o = { id: r.id, w: int(r.w), h, s, p: r.p.slice(), bl: [...new Set((r.bl || []).filter(ok))], pk: (r.pk || []).filter(L => Array.isArray(L) && L.length && L.every(ok)).slice(0, 3), bn: int(r.bn, 99), f: null }, f = r.f;
    if (f && f.x === r.p.length && C[f.x] === 'b' && [0, 1, 2].includes(f.l) && f.own && f.lv) { const H = ids(f.h, d, G.TOUR.UP).filter(k => s[k] && s[k][0] > 0); if (H.length) { const own = {}, lv = {}, gear = {}; for (const k of H) { own[k] = Math.max(1, int(f.own[k], G.MAXSTAR)); lv[k] = [Math.max(1, int((f.lv[k] || [1])[0], G.LV.max)), 0]; const g = (f.gear || {})[k]; if (g && g.atk >= 0 && g.atk < 9 && g.hp >= 0 && g.hp < 9) gear[k] = { atk: +g.atk, hp: +g.hp, ...(typeof g.set === 'string' && Object.prototype.hasOwnProperty.call(G.SET, g.set) ? { set: g.set, v: Math.max(0, Math.min(1, +g.v || 0)) } : {}) }; } o.f = { x: f.x, l: f.l, h: H, own, lv, gear, sd: int(f.sd, 4294967295) }; } } return o;
  };
  Save.mod('tour', {
    fresh: () => ({ w: 0, n: 0, got: {}, run: [null, null], end: [], pre: [null, null] }),
    fix(d) {
      const q = d.tour && typeof d.tour === 'object' ? d.tour : (d.tour = this.fresh()); q.w = int(q.w); q.n = int(q.n); q.end = Array.isArray(q.end) ? q.end.filter(k => typeof k === 'string').slice(-12) : []; const got = {}; for (const k in q.got || {}) if (/^\d{1,6}-[01]$/.test(k)) { got[k] = {}; for (const n in q.got[k]) if (/^([1-8]|s\d)$/.test(n)) got[k][n] = 1; } q.got = got;
      const R = Array.isArray(q.run) ? q.run : [], P = Array.isArray(q.pre) ? q.pre : []; q.run = [0, 1].map(t => fix(R[t], d, t, q.end)); q.pre = [0, 1].map(t => { const L = ids(P[t], d, G.TOUR.MEN); return L.length ? L : null; });
    },
    // 两份合并：领过的取并集，已经结束的那一趟不会再活过来
    join(r, a, b) { const A = a.tour || this.fresh(), B = b.tour || this.fresh(), o = JSON.parse(JSON.stringify(A)); o.w = Math.max(A.w || 0, B.w || 0); o.n = Math.max(A.n || 0, B.n || 0); o.got = {}; for (const g of [A.got || {}, B.got || {}]) for (const k in g) if (+k.split('-')[0] >= o.w) o.got[k] = { ...o.got[k], ...g[k] }; o.end = [...new Set([...(A.end || []), ...(B.end || [])])].slice(-12); o.run = [0, 1].map(t => { const x = (A.run || [])[t], y = (B.run || [])[t]; const on = q => q && !o.end.includes(q.id) && q.w >= o.w; if (on(x) && on(y) && x.id === y.id) return (y.p.length > x.p.length || y.p.length === x.p.length && y.f && !x.f) ? JSON.parse(JSON.stringify(y)) : x; return on(x) ? x : on(y) && !x ? JSON.parse(JSON.stringify(y)) : null; }); r.tour = o; },
    // 存档码要短：一趟写成 [编号, 第几周, 选的人, 四个数一组的状态, 走过的路, 祝福, 等着选的, 祝福次数, 打到一半的那场]；那场是 [第几条, 派的人在名单里的序号, 星级, 等级, 装备, 种子]
    pack(d) {
      const q = d.tour, run = r => r && [r.id, r.w, r.h.join('.'), r.h.map(k => r.s[k].join('.')).join('_'), r.p.join(''), r.bl.join('.'), r.pk, r.bn, r.f ? [r.f.l, r.f.h.map(k => r.h.indexOf(k)), r.f.h.map(k => r.f.own[k]), r.f.h.map(k => r.f.lv[k][0]), r.f.h.map(k => { const g = r.f.gear[k]; return g ? [g.atk, g.hp, ...(g.set ? [g.set, g.v] : [])] : 0; }), r.f.sd] : 0];
      return { w: q.w, n: q.n, g: Object.fromEntries(Object.keys(q.got).map(k => [k, Object.keys(q.got[k]).join('.')])), e: q.end.slice(-6), p: q.pre.map(L => L && L.join('.')), r: q.run.map(run) };
    },
    unpack(d, v) {
      const L = s => typeof s === 'string' && s ? s.split('.') : [], A = x => Array.isArray(x) ? x : [], run = r => {
        if (!Array.isArray(r)) return null; const h = L(r[2]), S = String(r[3] || '').split('_'), s = Object.fromEntries(h.map((k, i) => [k, (S[i] || '').split('.').map(Number)])), p = [...String(r[4] || '')].map(Number), o = { id: String(r[0]), w: r[1], h, s, p, bl: L(r[5]), pk: A(r[6]), bn: r[7], f: null }, f = r[8];
        if (Array.isArray(f)) { const H = A(f[1]).map(i => h[i]), at = (j, fn) => Object.fromEntries(H.map((k, i) => [k, fn(A(f[j])[i])])), gear = {}; H.forEach((k, i) => { const g = A(f[4])[i]; if (Array.isArray(g)) gear[k] = { atk: g[0], hp: g[1], ...(g[2] ? { set: g[2], v: g[3] } : {}) }; }); o.f = { x: p.length, l: f[0], h: H, own: at(2, x => x), lv: at(3, x => [x, 0]), gear, sd: f[5] }; } return o;
      };
      v = v && typeof v === 'object' ? v : {}; d.tour = { w: v.w, n: v.n, got: Object.fromEntries(Object.keys(v.g || {}).map(k => [k, Object.fromEntries(L(v.g[k]).map(n => [n, 1]))])), run: A(v.r).map(run), end: A(v.e), pre: A(v.p).map(L) };
    },
  });
})();
window.Tour = Tour;
