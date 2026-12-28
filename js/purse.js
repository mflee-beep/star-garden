/* 金币、商店、派遣的数据和计算，不碰画面。画面在 js/shopui.js，图标和「获得」小窗在 js/loot.js。
   数值都在这个文件开头，改数字就能调；产量和价格用 qa/coinsim.py 核对过，改完要重跑。
   存档：金币在 Save.d.coin；这一周的记录、派出去的队伍、领过的派遣在 Save.d.pu；今天买过几次在 Save.d.day.s；得到过哪些装备在 Save.d.gx */
Object.assign(G, {
  COIN: {
    first: { n: 200, e: 500, b: 1200 }, again: { n: 100, e: 250, b: 500 }, tier: [1, 1.3, 1.6, 1.9],   // 首通、重刷给多少；难度倍数
    task: 200, wave: 60, waveTop: 10000,                                                                // 每个每日任务；无尽试炼每一波，每周最多
  },
  SHOP: {
    day: [
      { id: 'free', kind: 'free', n: '每日小礼', max: 1 },
      { id: 'stone', kind: 'stone', n: '强化石', give: { t: 20 }, cost: { c: 2000 }, max: 5 },
      { id: 'exp', kind: 'exp', n: '备用经验', cost: { c: 1000 }, max: 5 },
      { id: 'g0', kind: 'gear', q: 0, cost: { c: 1000 }, max: 1 }, { id: 'g1', kind: 'gear', q: 1, cost: { c: 3000 }, max: 1 }, { id: 'g2', kind: 'gear', q: 2, cost: { c: 10000 }, max: 1, need: 0 },
    ],
    week: [
      { id: 'box', kind: 'box', n: '鎏金自选箱', q: 2, cost: { c: 30000 }, max: 1, need: 0, pick: 1 },
      { id: 'red', kind: 'red', n: '绯红装备自选', q: 3, cost: { g: 1500 }, max: 1, need: 1, pick: 1 },
      { id: 'scroll', kind: 'scroll', n: '卷轴 5 张', give: { s: 5 }, cost: { g: 800 }, was: 1000, max: 1 },
    ],
    FREE: [{ c: 500 }, { t: 5 }], EXP: 4,   // 免费一格两样轮着来；备用经验一份等于打过的最远一关经验的几倍
  },
  // 派遣：每小时的基本奖励，越往后的地点越多（far）；exp 是那个地点打过的最远一关经验的几成
  TRIP: { c: 36, t: .6, exp: .2, far: .05, ep: { 2: .015, 4: .035, 8: .08 }, fit: .1, top: .6, bond: .2, no: 10,   // fit：每符合一项加多少，最多 top；bond：凑成羁绊再加多少；no：打通第几关开放
    WANT: [['light', 'heal'], ['wind', 'ctl'], ['wood', 'heal'], ['earth', 'def'], ['dark', 'atk'], ['fire', 'def'], ['thunder', 'ctl'], ['ice', 'sup'], ['water', 'sup'], ['blade', 'atk']] },
});
const Purse = {
  // 第几周：周一零点换。把时间往回调不会多给
  wid() { const t = new Date(); return Math.floor((Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5 + 3) / 7); },
  // 这一周的记录：s 每周柜台买过几次，e 无尽试炼拿了多少金币
  week(d) { const w = this.wid(); if (!d.pu.w || !(d.pu.w.w >= w)) d.pu.w = { w, s: {}, e: 0 }; return d.pu.w; },
  give(d, o) {
    const r = {}; for (const [k, f] of [['g', 'gem'], ['s', 'sc'], ['t', 'st'], ['c', 'coin'], ['x', 'pool'], ['u', 'dust']]) if (o[k] > 0) { r[k] = Math.round(o[k]); d[f] = (d[f] || 0) + r[k]; }
    if (o.e) { const { s, p, q } = o.e; r.e = { s, p, q, l: 1, id: Gear.put(d, s, p, q) }; } return r;
  },
  // 打赢一关给多少
  stage: (k, t, first) => Math.round(G.COIN[first ? 'first' : 'again'][k] * G.COIN.tier[t]),
  // 无尽试炼打完：far 是撑到第几波
  endless(d, far) { const w = this.week(d), c = Math.max(0, Math.min(Math.round(far * G.COIN.wave), G.COIN.waveTop - w.e)); w.e += c; d.coin += c; return { c, full: w.e >= G.COIN.waveTop }; },
  // 加金币之前就打通过的关，补发首通的金币
  back(d, keys) { const K = Loot.keys(); let c = 0; for (const k of keys) { const x = K[k]; if (x) c += this.stage(Loot.kind(G.STAGE[x[1]]), x[0], 1); } d.coin += c; return c; },
  // 打过的最远一关给多少经验；写了 th 就只看那个地点
  exp(d, th = -1) { const K = Loot.keys(); let v = 0; for (const k in d.best) { const x = K[k]; if (!x) continue; const s = G.STAGE[x[1]]; if (th < 0 || s.th === th) v = Math.max(v, s.t[x[0]][3]); } return v || G.STAGE[0].t[0][3]; },
  won: (d, t, i) => !!d.best[G.KEY(t, i)],
};
const Shop = {
  // 今天的装备由日期决定，刷新页面不会变
  seed(n) { let h = 2166136261; for (let i = 0; i < 4; i++) { h = Math.imul(h ^ (n >>> i * 8 & 255), 16777619); h ^= h >>> 13; } return h >>> 0; },
  bag(d, tab) { if (tab === 'week') return Purse.week(d).s; const D = Loot.day(d); return D.s || (D.s = {}); },
  item(d, tab, x) {
    const day = Loot.day(d).d, n = Math.floor(Date.UTC(Math.floor(day / 1e4), Math.floor(day / 100) % 100 - 1, day % 100) / 864e5), o = { id: x.id, tab, kind: x.kind, n: x.n, give: x.give, cost: x.cost || null, was: x.was || 0, max: x.max, left: Math.max(0, x.max - (this.bag(d, tab)[x.id] || 0)), lock: '', pick: x.pick || 0, q: x.q };
    if (x.kind === 'free') o.give = G.SHOP.FREE[n % G.SHOP.FREE.length]; if (x.kind === 'exp') o.give = { x: Purse.exp(d) * G.SHOP.EXP };
    if (x.kind === 'gear') { const h = this.seed(n * 8 + x.q), S = Object.keys(G.SET), e = { s: S[h % S.length], p: (h >>> 8) % 3, q: x.q, l: 1 }; o.give = { e }; o.n = Gear.name(e); }
    if (x.need != null && !Purse.won(d, x.need, G.GATE)) o.lock = `打通${G.TIER[x.need].n} 5-1 后开放`; return o;
  },
  items(d) { return ['day', 'week'].flatMap(t => G.SHOP[t].map(x => this.item(d, t, x))); },
  free(d) { return this.items(d).some(x => x.kind === 'free' && x.left > 0); },
  buy(d, id, want) {
    const o = this.items(d).find(x => x.id === id), no = why => ({ ok: false, why }); if (!o) return no('没有这件商品'); if (o.lock) return no(o.lock); if (!o.left) return no(o.tab === 'day' ? '今天已经买完了' : '这周已经买完了');
    let give = o.give; if (o.pick) { if (!want || !G.SET[want.s] || !(want.p >= 0 && want.p < 3)) return no('先选一件装备'); give = { e: { s: want.s, p: want.p | 0, q: o.q } }; }
    if (give.e && Gear.list(d).length >= Gear.FULL) return no('装备背包满了，先分解几件'); const c = o.cost || {}; if ((c.c || 0) > d.coin) return no('金币不够'); if ((c.g || 0) > d.gem) return no('钻石不够');
    d.coin -= c.c || 0; d.gem -= c.g || 0; const B = this.bag(d, o.tab); B[id] = (B[id] || 0) + 1; return { ok: true, got: Purse.give(d, give) };
  },
  // 还有几秒刷新
  next(tab) { const t = new Date(), e = new Date(t.getFullYear(), t.getMonth(), t.getDate() + (tab === 'week' ? 7 - (t.getDay() + 6) % 7 : 1)); return Math.max(0, Math.ceil((e - t) / 1000)); },
};
const Trip = {
  HRS: [2, 4, 8], MAX: 3, MEN: 3,
  want: th => ({ el: [G.TRIP.WANT[th][0]], role: [G.TRIP.WANT[th][1]] }),
  open: (d, th) => G.TIER.some((_, t) => Purse.won(d, t, G.AT(th, G.TRIP.no))),
  places(d) { return G.TRIP.WANT.map((_, th) => { const s = G.STAGE[G.AT(th, 1)], open = this.open(d, th); return { th, n: s.n, bg: s.bg, open, why: open ? '' : `打通 ${th + 1}-${G.TRIP.no} 后开放`, want: this.want(th) }; }); },
  busy(d) { return new Set(d.pu.t.flatMap(q => q.h)); },
  quote(d, th, hrs, H) {
    const T = G.TRIP, w = this.want(th), fit = H.map(k => [k, (w.el.includes(G.HERO[k].el) ? 1 : 0) + (w.role.includes(G.HERO[k].role) ? 1 : 0)]), b = Bond.of(H)[0], up = Math.min(T.top, fit.reduce((a, q) => a + q[1], 0) * T.fit) + (b ? T.bond : 0), k = hrs * (1 + T.far * th) * (1 + up);
    return { c: Math.round(T.c * k), x: Math.round(Purse.exp(d, th) * T.exp * k), t: Math.max(1, Math.round(T.t * k)), ep: Math.min(1, T.ep[hrs] * (1 + up)), up, fit, bond: b ? b.n : '' };
  },
  send(d, th, hrs, H) {
    const no = why => ({ ok: false, why }), on = this.busy(d); H = [...new Set(H)].filter(k => d.own[k] && G.HERO[k]); if (!G.TRIP.WANT[th] || !this.open(d, th)) return no('这个地点还没开放'); if (!this.HRS.includes(hrs)) return no('先选时间'); if (!H.length) return no('先选 1 名角色'); if (H.length > this.MEN) return no('一队最多 3 人');
    if (d.pu.t.length >= this.MAX) return no('最多同时派 3 队'); const x = H.find(k => on.has(k)); if (x) return no(`${G.HERO[x].n}已经在外面了`); if (d.pu.t.some(q => q.th === th)) return no('这个地点已经有一队了');
    const q = this.quote(d, th, hrs, H), now = Date.now(); d.pu.n = (d.pu.n || 0) + 1; d.pu.t.push({ id: now.toString(36) + '-' + d.pu.n, th, h: H, hrs, t0: now, r: [q.c, q.x, q.t, +q.ep.toFixed(4)] }); return { ok: true, why: '' };
  },
  // 还差几秒。手机时间往回调过的话，最多从头等起，不会一直等下去
  left(q) { const L = q.hrs * 3600, p = (Date.now() - q.t0) / 1000; if (p < -60) { q.t0 = Date.now(); return L; } return Math.max(0, Math.ceil(L - Math.max(0, p))); },
  list(d) { return Array.from({ length: this.MAX }, (_, i) => { const q = d.pu.t[i]; if (!q) return null; const left = this.left(q); return { id: q.id, th: q.th, h: q.h, hrs: q.hrs, t0: q.t0, left, done: !left, got: { c: q.r[0], x: q.r[1], t: q.r[2], ep: q.r[3] } }; }); },
  ready(d) { return d.pu.t.filter(q => !this.left(q)).length; },
  claim(d, id, rnd = Math.random) {
    const i = d.pu.t.findIndex(q => q.id === id), q = d.pu.t[i]; if (!q || this.left(q)) return null; d.pu.t.splice(i, 1); d.pu.l = [...d.pu.l, id].slice(-60); const o = { c: q.r[0], x: q.r[1], t: q.r[2] };
    // 装备最高到鎏金：绯红以上只能靠关卡、商店和合成
    if (rnd() < q.r[3]) { let t = 0; G.TIER.forEach((_, k) => { if (Purse.won(d, k, G.AT(q.th, G.TRIP.no))) t = k; }); o.e = { s: G.STAGE[G.AT(q.th, 1)].bg, p: Loot.pick([1, 1, 1], rnd), q: Loot.pick(Loot.QUAL[t].slice(0, 3), rnd) }; }
    return Purse.give(d, o);
  },
  back(d, id) { const i = d.pu.t.findIndex(q => q.id === id); if (i < 0) return false; d.pu.t.splice(i, 1); return true; },
};
/* ---------- 存档 ---------- */
(() => {
  const int = (v, hi = 1e9) => { v = Math.floor(Number(v)); return v > 0 ? Math.min(hi, v) : 0; }, cnt = o => { const r = {}; for (const k in o || {}) if (/^[a-z]\w{0,9}$/.test(k) && int(o[k], 99)) r[k] = int(o[k], 99); return r; }, max = (a, b) => { const r = { ...a }; for (const k in b) r[k] = Math.max(r[k] || 0, b[k]); return r; };
  const trip = q => { const H = Array.isArray(q && q.h) ? [...new Set(q.h)].filter(k => Object.prototype.hasOwnProperty.call(G.HERO, k)).slice(0, Trip.MEN) : []; return H.length && Number.isInteger(q.th) && G.TRIP.WANT[q.th] && Trip.HRS.includes(q.hrs) && q.t0 > 0 && Array.isArray(q.r) ? { id: String(q.id || q.t0).replace(/[^\w-]/g, '').slice(0, 24), th: q.th, h: H, hrs: q.hrs, t0: int(q.t0, 9e12), r: [int(q.r[0], 1e5), int(q.r[1], 1e8), int(q.r[2], 1e3), Math.max(0, Math.min(1, +q.r[3] || 0))] } : null; };
  Save.mod('pu', {
    fresh: () => ({ w: null, t: [], l: [], n: 0 }),
    fix(d) {
      const p = d.pu && typeof d.pu === 'object' ? d.pu : (d.pu = {}); d.coin = int(d.coin); p.n = int(p.n); p.l = Array.isArray(p.l) ? p.l.filter(k => typeof k === 'string').slice(-60) : []; const on = new Set(), at = new Set(), id = new Set(p.l);
      p.t = (Array.isArray(p.t) ? p.t : []).map(trip).filter(q => { if (!q || id.has(q.id) || at.has(q.th) || q.h.some(k => on.has(k) || !d.own[k])) return false; id.add(q.id); at.add(q.th); q.h.forEach(k => on.add(k)); return true; }).slice(0, Trip.MAX);
      p.w = p.w && p.w.w > 0 ? { w: int(p.w.w), s: cnt(p.w.s), e: int(p.w.e, G.COIN.waveTop) } : null; if (d.day) d.day.s = cnt(d.day.s);
    },
    // 两份合并：同一周、同一天买过的次数取多的那份，领过的派遣都记着，不会重复买、重复领
    join(r, a, b) {
      const A = a.pu || this.fresh(), B = b.pu || this.fresh(), P = r.pu = JSON.parse(JSON.stringify(A)), w = Math.max(A.w ? A.w.w : 0, B.w ? B.w.w : 0), L = [A.w, B.w].filter(q => q && q.w === w); if (w) P.w = L.reduce((x, q) => ({ w, s: max(x.s, q.s), e: Math.max(x.e, q.e || 0) }), { w, s: {}, e: 0 });
      P.l = [...new Set([...(A.l || []), ...(B.l || [])])].slice(-60); P.t = (A.t || []).filter(q => !P.l.includes(q.id)); P.n = Math.max(A.n || 0, B.n || 0); 
      // 今天的次数：日期新的那份说了算；同一天就取多的，今天领过、买过、刷过的不会因为恢复旧存档又能来一次
      const x = r.day, y = b.day; if (y && (!x || y.d > x.d)) r.day = JSON.parse(JSON.stringify(y)); else if (y && y.d === x.d) { for (const k of ['s', 'r', 'c']) x[k] = max(x[k] || {}, y[k] || {}); for (const k of ['g', 'w', 'b', 'u']) x[k] = Math.max(x[k] || 0, y[k] || 0); }
    },
    pack: d => ({ c: d.coin, w: d.pu.w, t: d.pu.t, l: d.pu.l, n: d.pu.n }), unpack(d, v) { if (!v || typeof v !== 'object') v = {}; d.coin = int(v.c); d.pu = { w: v.w || null, t: v.t || [], l: v.l || [], n: v.n || 0 }; },
  });
  // 得到过的装备：钥匙是 套装序号*15 + 部位*5 + 级别
  const S = Object.keys(G.SET); Gear.key = (s, p, q) => S.indexOf(s) * 15 + p * 5 + q; Gear.seen = (d, s, p, q) => !!d.gx[Gear.key(s, p, q)]; Gear.seenN = d => Object.keys(d.gx).length;
  Save.mod('gx', {
    fresh: () => ({}), fix(d) { const o = {}; for (const k in d.gx || {}) if (/^\d{1,3}$/.test(k) && +k < S.length * 15) o[+k] = 1; for (const i in d.bag) { const x = d.bag[i]; o[Gear.key(x.s, x.p, x.q)] = 1; } d.gx = o; }, join(r, a, b) { r.gx = { ...(b.gx || {}), ...(a.gx || {}) }; },
    pack(d) { let s = ''; for (let i = 0; i < S.length * 15; i += 5) { let v = 0; for (let k = 0; k < 5; k++) if (d.gx[i + k]) v |= 1 << k; s += v.toString(32); } return s; }, unpack(d, v) { d.gx = {}; if (typeof v === 'string') [...v].forEach((c, i) => { const n = parseInt(c, 32) || 0; for (let k = 0; k < 5; k++) if (n >> k & 1) d.gx[i * 5 + k] = 1; }); },
  });
})();
