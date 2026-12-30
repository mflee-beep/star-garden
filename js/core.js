/* 战斗规则和抽卡规则，不碰画面。
   每回合所有人按速度依次行动，出招由定位决定；每一步返回一串事件，画面照着演。 */
const Core = {
  rar(id) { return G.RAR[G.HERO[id].r]; },
  // 角色面板数值：卡色 × 定位 × 星级 × 等级
  stat(id, star = 1, lv = 1) { const h = G.HERO[id], r = G.RAR[h.r], o = G.ROLE[h.role], s = (1 + G.STARUP * (star - 1)) * Grow.mul(lv); return { atk: Math.round(r.atk * o.k * h.k * s), hp: Math.round(r.hp * o.hp * (h.hk || 1) * (h.row === 0 && h.role !== 'def' ? 1.15 : 1) * s), spd: h.spd }; },
  // g 是身上装备的加成（Gear.of 的结果），套装效果按 4% 算
  power(id, star = 1, lv = 1, g = null) { const s = this.stat(id, star, lv), a = g || { atk: 0, hp: 0 }; return Math.round((s.atk * (1 + a.atk) * 6 + s.hp * (1 + a.hp) * .55 + s.spd * 2) * (G.KIT[id] || 1) * (a.set ? 1 + .04 * a.v : 1)); },
  // 按定位自动选出最强的五人：防御、恢复各一名，辅助和控制最多各一名，其余给攻击
  mine(d, id) { return this.power(id, d.own[id] || 1, Grow.lv(d, id), Gear.of(d, id)); }, team(d) { return d.team.reduce((a, k) => a + this.mine(d, k), 0); },
  best(d) { const own = d.own, L = Object.keys(own).sort((a, b) => this.mine(d, b) - this.mine(d, a)), T = []; for (const r of ['def', 'heal']) { const x = L.find(i => G.HERO[i].role === r); if (x) T.push(x); } const has = r => T.some(i => G.HERO[i].role === r); for (const i of L) { const r = G.HERO[i].role; if (T.length < 5 && !T.includes(i) && (r === 'atk' || (r === 'sup' || r === 'ctl') && !has(r))) T.push(i); } for (const i of L) if (T.length < 5 && !T.includes(i)) T.push(i); return T; },
};
/* 等级：出战的角色打完就得经验；另外存一份备用经验，可以给任何角色升级 */
const Grow = {
  of(d, id) { return d.lv[id] || (d.lv[id] = [1, 0]); }, lv(d, id) { return (d.lv && d.lv[id] || [1])[0]; },
  // 攻击和生命随等级的倍数
  mul(lv) { const L = G.LV, b = Math.min(lv, L.bend); return 1 + L.up * (b - 1) + L.up2 * (lv - b); },
  // 现在能升到几级；要突破了没有；突破
  cap(d, id) { return G.CAP[(d.brk || {})[id] || 0]; }, stuck(d, id) { return this.lv(d, id) >= this.cap(d, id) && this.cap(d, id) < G.LV.max; }, price(d, id) { return G.BRK[(d.brk || {})[id] || 0] || 0; }, can(d, id) { return !!d.own[id] && this.stuck(d, id) && d.st >= this.price(d, id); },
  through(d, id) { if (!this.can(d, id)) return false; d.st -= this.price(d, id); d.brk[id] = (d.brk[id] || 0) + 1; Loot.day(d).u++; return true; },
  // 到了上限，多出来的经验（over）转进备用经验
  add(d, id, v) { const s = this.of(d, id), from = s.slice(), top = this.cap(d, id); v = Math.round(v); s[1] += v; while (s[0] < top && s[1] >= G.LV.need(s[0])) { s[1] -= G.LV.need(s[0]); s[0]++; } let over = 0; if (s[0] >= top) { over = s[1]; s[1] = 0; } return { id, v, from, to: s.slice(), up: s[0] - from[0], over }; },
  // 用备用经验升 n 级还差多少
  cost(d, id, n = 1) { const s = this.of(d, id); let c = -s[1]; for (let i = 0; i < n && s[0] + i < this.cap(d, id); i++) c += G.LV.need(s[0] + i); return Math.max(0, c); },
  most(d, id) { let n = 0; const s = this.of(d, id); while (s[0] + n < this.cap(d, id) && this.cost(d, id, n + 1) <= d.pool) n++; return n; },
  raise(d, id, n = 1) { const c = this.cost(d, id, n); if (c > d.pool || !d.own[id] || this.of(d, id)[0] >= this.cap(d, id)) return null; d.pool -= c; Loot.day(d).u++; return this.add(d, id, c); },
  // 一场战斗的经验：赢了拿满；输了按打到第几波给一部分；无尽按波数累加
  xp(b) { if (b.S.endless) { let x = 25; for (let i = 0; i < b.wave; i++) x += 60 * 1.13 ** i; return Math.round(x); } const f = b.P[3]; return Math.round(b.over === 'win' ? f : f * (.1 + .3 * b.wave / b.waves)); },
};
// 每人的战斗数据：dmg 输出、heal 有效治疗、tank 承受（含护盾挡掉的）；by、hb 按招式分（a 普攻，s1 s2 技能，ult 大招，rip 虹盾护卫的反击，ct 反击状态，dot 灼烧中毒，regen 持续回复，pas 虹盾护卫的回血），rd 每回合输出
const blankStat = () => ({ dmg: 0, heal: 0, tank: 0, sh: 0, ab: 0, hits: 0, crit: 0, max: 0, kill: 0, act: 0, ult: 0, cover: 0, rev: 0, down: 0, boil: 0, leaf: 0, use: {}, by: {}, hb: {}, rd: [] });
class Battle {
  constructor(team, stars, stage = 0, o_ = {}) {
    this.rnd = o_.rnd || Math.random; this.tier = o_.tier || 0; const GR = o_.gear || {}; this.S = G.STAGE[stage]; this.P = this.S.t[this.S.endless ? 0 : this.tier]; const LV = o_.lv || {}; this.round = 0; this.wave = -1; this.over = null; this.ev = []; this.q = []; this.focus = null; this.stats = {}; const BD = o_.bond === 0 || typeof Bond === 'undefined' ? [] : Bond.of(team), bu = id => 1 + G.BONDUP * BD.filter(q => q.m.includes(id)).length;   // 羁绊：成员的攻击、生命提高
    const front = [[800, 812], [618, 662], [650, 885]], back = [[352, 640], [470, 838], [178, 742], [262, 905]], F = [], B = [];
    for (const id of team) (G.HERO[id].row === 0 ? F : B).push(id); if (!F.length && B.length) F.push(B.shift());
    const put = (id, seat, row) => { const h = G.HERO[id], lv = (LV[id] || [1])[0], s = Core.stat(id, stars[id] || 1, lv), o = G.ROLE[h.role], g = GR[id]; if (g) { s.atk = Math.round(s.atk * (1 + (g.atk || 0))); s.hp = Math.round(s.hp * (1 + (g.hp || 0))); } if (BD.length) { s.atk = Math.round(s.atk * bu(id)); s.hp = Math.round(s.hp * bu(id)); } return { id, lv, side: 0, n: h.n, el: h.el, role: h.role, row, x: seat[0], y: seat[1], h: 245 * (h.sz || 1), mhp: s.hp, hp: s.hp, atk: s.atk, spd: s.spd, crit: o.crit, cut: o.cut, sh: 0, st: {}, en: 30, cd: [0, 1], a: h.a, sk: h.sk, ult: h.ult, pas: h.pas }; };
    const extra = [[420, 770], [230, 730]]; this.H = [...F.map((id, i) => put(id, front[i] || extra[i - 3], 0)), ...B.map((id, i) => put(id, back[i], 1))]; this.H.forEach((u, i) => { u.i = i; this.stats[u.id] = blankStat(); }); this.bonds = BD.map(d => ({ d, M: d.m.map(k => this.H.find(u => u.id === k)), got: new Set(), done: 0 }));
    // 套装：gs 是凑齐三件的主题，gv 是强度。开场就生效的两套在这里算
    for (const u of this.H) { const g = GR[u.id]; if (!g || !g.set || !G.SETFX[g.set]) continue; u.gs = g.set; u.gv = g.v == null ? 1 : g.v; if (u.gs === 'peak') u.sh = Math.round(u.mhp * G.SETFX.peak * u.gv); if (u.gs === 'abyss') u.en = Math.min(G.EN, u.en + Math.round(G.SETFX.abyss * u.gv)); }
    this.nextWave();
  }
  emit(t, o = {}) { this.ev.push({ ...o, t }); }
  take() { const e = this.ev; this.ev = []; return e; }
  live(a) { return a.filter(u => u.hp > 0); }
  get foes() { return this.live(this.E); }
  get waves() { return this.S.endless ? Infinity : this.S.w.length; }
  mine(u) { return u.side ? this.E : this.H; }
  rivals(u) { return this.live(u.side ? this.H : this.E); }
  nextWave() {
    this.wave++; const S = this.S, w = this.wave, L = S.endless ? G.POOL[w % G.POOL.length] : S.w[w], k = S.endless ? 1.16 ** w : 1 + w * .06; let f = 0, b = 0;
    this.E = L.map((id, i) => { const e = G.FOE[id], o = G.ROLE[e.role], row = e.row || 0, seat = e.boss ? G.SEAT.boss : row ? G.SEAT.back[b++] : G.SEAT.front[f++], bk = e.boss && S.bk ? S.bk[S.endless ? 0 : this.tier] || 1 : 1, dp = e.boss && this.tier === 3 && !S.endless ? G.DEEP[id] : null, hp = Math.round(e.hp * this.P[0] * k * bk), at = e.atk * this.P[1] * (S.endless ? 1.1 ** w : 1 + w * .04) * bk ** 1.25; return { id, i, side: 1, n: e.n, el: e.el, role: e.role, row, fly: e.fly, boss: e.boss, img: e.img, x: seat[0], y: seat[1], h: e.h, mhp: hp, hp, atk: at, spd: e.spd, crit: .05, cut: e.boss ? .1 : 0, sh: 0, st: dp ? { deep: { v: 1, n: '', keep: 1 } } : {}, en: 0, cd: e.sk.map((_, j) => 1 + j), a: e.a, sk: e.sk, pas: e.pas, dp }; });
    for (const u of this.E) if (u.pas && u.pas.ward) u.sh = Math.round(u.mhp * u.pas.ward);   // 符文石像一上场就披着护甲
    // 有首领时把其他敌人错开，别挡在一起
    if (this.E.some(e => e.boss)) { let j = 0; for (const e of this.E) if (!e.boss) { const p = G.SEAT.guard[j++]; [e.x, e.y] = p; } }
    this.focus = null; this.q = []; this.wr = this.round; if (this.bondBack) this.bondBack(); this.emit('wave', { n: w });   // bondBack：无尽试炼每过五波恢复合击
  }
  // 深渊难度的首领多一条机制（G.DEEP）。它还站着、机制里有 k 这一项时返回它
  deep(k) { return this.tier === 3 && this.E ? this.E.find(e => e.dp && e.hp > 0 && e.dp[k]) : null; }
  /* 数值 */
  adv(a, b) { return (G.BEAT[a] || '').includes(b) ? G.ADV : (G.BEAT[b] || '').includes(a) && !(a === 'light' || a === 'dark') ? G.DIS : 1; }
  // 无尽试炼里同一波打得太久，双方造成的伤害一回合比一回合高，直到分出胜负。普通关卡没有这条
  get heat() { return this.S.endless ? 1 + G.HEAT.up * Math.max(0, this.round - this.wr - G.HEAT.from) : 1; }
  // 这一场有没有人倒下过；倒下后被救起来也算
  get fell() { return this.H.some(u => this.stats[u.id].down > 0); }
  // 套装：打带负面状态的（紫藤小径）、打生命低于一半的（月之门），伤害更高
  edge(u, t) { return u.gs === 'wisteria' ? Object.keys(t.st).some(k => G.ST[k][3]) ? G.SETFX.wisteria * u.gv : 0 : u.gs === 'moon' && t.hp < t.mhp / 2 ? G.SETFX.moon * u.gv : 0; }
  // 套装：受到的伤害变成几成（黄昏遗迹）。灼烧、中毒、引爆也算
  soak(t) { return t.gs === 'dusk' ? 1 - G.SETFX.dusk * t.gv : 1; }
  est(u, t, m) { let d = u.atk * m * this.adv(u.el, t.el) * (1 - t.cut) * this.heat; if (u.st.atk) d *= 1 + u.st.atk.v; if (u.st.weak) d *= 1 - u.st.weak.v; if (t.st.vuln) d *= 1 + t.st.vuln.v; if (t.st.guard) d *= 1 - t.st.guard.v; if (t.st.open) d *= 1 + t.st.open.v; if (t.sh > 0 && t.pas && t.pas.shell) d *= 1 - t.pas.shell; if (u.gs) d *= 1 + this.edge(u, t); if (t.gs) d *= this.soak(t); if (u.bx && t.boss) d *= u.bx; return d; }   // bx、cx、hx：星图远征的祝福（打首领、暴击伤害、治疗量），平时没有
  hit(u, t, m, o = {}) {
    if (t.hp <= 0 || u.hp <= 0 && !o.dot) return 0; const cr = this.rnd() < u.crit + (o.crit || 0) + (u.st.crit ? u.st.crit.v : 0); let d = this.est(u, t, m) * (.94 + this.rnd() * .12); if (cr) d *= 1.6 + (u.cx || 0) + (u.st.cdmg ? u.st.cdmg.v : 0) + (u.gs === 'desert' ? G.SETFX.desert * u.gv : 0); d = Math.max(1, Math.round(d)); if (u.dp && !t.side) o = this.dread(u, t, o);
    const real = this.lose(t, d, { by: u, cr, el: u.el, adv: this.adv(u.el, t.el), ...o }); if (t.hp > 0) this.gain(t, G.GAIN.hit); else this.gain(u, G.GAIN.kill); if (t.pas && t.pas.scorch && t.hp > 0 && !o.aoe && !o.dot && !o.counter) this.add(t, u, ['burn', t.pas.scorch, 2, t.pas.sp]);   // 熔火之躯：单体打他的人会被烫到
    if (!o.counter && t.hp > 0 && u.hp > 0 && t.st.counter && !o.aoe) { this.emit('counter', { u: t, T: [u] }); this.hit(t, u, t.st.counter.v, { counter: 1 }); } return real;
  }
  // 深渊首领打中人时的机制。返回这一下伤害要带的参数
  dread(u, t, o) {
    const p = u.dp; if (p.rob && t.sh > 0) { const v = Math.round(t.sh * p.rob), g = Math.max(0, Math.min(v, Math.round(u.mhp * p.cap) - u.sh)); t.sh -= v; u.sh += g; this.emit('deep', { u: t, by: u, k: 'rob', d: v, hp: t.hp, sh: t.sh, bh: u.hp, bs: u.sh }); }
    if (p.sap && t.en > 0) { const v = Math.min(t.en, p.sap); t.en -= v; this.emit('deep', { u: t, by: u, k: 'sap', d: v, en: t.en }); }
    return p.pierce && t.sh > 0 ? { ...o, pierce: 1, dg: 1 } : o;
  }
  lose(t, d, o = {}) {
    let ab = 0; if (t.sh > 0 && !o.pierce) { ab = Math.min(t.sh, d); t.sh -= ab; } const rise = d - ab >= t.hp && t.pas && t.pas.rise && !t.risen, save = d - ab >= t.hp && t.pas && t.pas.last && !t.last, real = save ? t.hp - 1 : Math.min(t.hp, d - ab); t.hp -= real; const w = o.by || o.own, s = w && !w.side && this.stats[w.id], v = real + ab, q = !t.side && this.stats[t.id];
    if (s) { const k = o.dot || o.boom ? 'dot' : o.rip ? 'rip' : o.counter ? 'ct' : this.src || 'a'; s.dmg += v; s.by[k] = (s.by[k] || 0) + v; s.rd[this.round] = (s.rd[this.round] || 0) + v; if (!o.dot) { s.hits++; if (o.cr) s.crit++; if (v > s.max) { s.max = v; s.mk = k; } } if (t.hp <= 0 && !rise) s.kill++; }
    if (q) { q.tank += v; q.ab += ab; if (t.hp <= 0) q.down++; }
    if (ab > 0 && t.sh <= 0 && t.hp > 0 && t.pas && t.pas.shell) t.broke = 1; this.emit('hit', { u: t, d, ab, hp: t.hp, sh: t.sh, ...o }); if (save) this.stand(t);
    if (rise) { t.risen = 1; t.hp = Math.round(t.mhp * t.pas.rise); const { deep, rage } = t.st; t.st = {}; if (deep) t.st.deep = deep; if (rage) t.st.rage = rage; this.emit('undead', { u: t, hp: t.hp, sh: 0 }); return real; }   // 不死命匣：第一次倒下会带着一部分生命爬起来
    if (t.hp <= 0) { if (t.atk0) t.atk = t.atk0; t.st = {}; t.sh = 0; t.en = 0; if (this.focus === t) this.focus = null; this.emit('die', { u: t });
      if (t.side && w && w.gs === 'throne') this.gain(w, Math.round(G.SETFX.throne * w.gv));
      const g = !t.side && this.deep('grave'); if (g) { g.souls = (g.souls || 0) + 1; const r = Math.min(g.mhp - g.hp, Math.round(g.mhp * g.dp.sip)); g.hp += r; g.atk0 = (g.atk0 || g.atk) * (1 + g.dp.grave); g.atk *= 1 + g.dp.grave; this.emit('deep', { u: t, by: g, k: 'grave', d: r, bh: g.hp, bs: g.sh, n: g.souls }); } } return real;
  }
  // 不屈：每场战斗一次，致命伤只打到剩 1 点生命，并得到护盾。被冻结、灼烧中毒掉血时也算；被救起来以后不会再有第二次
  stand(t) { const s = this.src, w = this.who; t.last = 1; this.src = 'pas'; this.who = t; this.shield(t, t.mhp * t.pas.last, { q: 1 }); this.src = s; this.who = w; this.emit('st', { u: t, k: 'last' }); }   // q：护盾数字让到旁边，不盖住「不屈」
  mend(u, t, v) { if (t.hp <= 0) return; if (u && u.hx) v *= u.hx; const wl = !t.side && t.st.burn ? this.deep('wilt') : null; if (wl) v *= 1 - wl.dp.wilt; v = Math.round(v); const r = Math.min(t.mhp - t.hp, v); t.hp += r; const s = u && !u.side && this.stats[u.id]; if (s) { const k = this.src || 'a'; s.heal += r; s.hb[k] = (s.hb[k] || 0) + r; } this.emit('heal', { u: t, d: v, hp: t.hp, sh: t.sh, wl: wl ? 1 : 0 }); if (u && v > r && u.pas && u.pas.over) this.spill(u, t, v - r); }
  // 生生不息：治疗超出满血的部分，一半变成护盾；身上的护盾已经到上限就不再加
  spill(u, t, x) { const v = Math.min(Math.round(x * u.pas.over), Math.round(t.mhp * u.pas.cap) - t.sh); if (v <= 0) return; const w = this.who; this.who = u; this.shield(t, v, { q: 1 }); this.who = w; }
  // 生生不息：敌人这次出手后，有队友低于三成半，就飞一片光羽给血最少的那个；每回合最多一次，她被冻结或倒下时不行
  leaf() { const w = this.live(this.H).find(x => x.pas && x.pas.leaf && !x.st.stun && x.lf !== this.round); if (!w) return; const t = this.live(this.H).filter(x => x !== w && x.hp / x.mhp < w.pas.low).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (!t) return; w.lf = this.round; w.lt = t; const s = this.src, o = this.who; this.src = 'pas'; this.who = w; this.stats[w.id].leaf++; this.stats[w.id].use.pas = (this.stats[w.id].use.pas || 0) + 1; this.emit('st', { u: t, k: 'leaf', by: w }); this.mend(w, t, w.atk * w.pas.leaf); this.src = s; this.who = o; }
  shield(t, v, o) { if (t.hp <= 0) return; const h0 = t.sh, s = this.who && !this.who.side && this.stats[this.who.id]; t.sh = Math.min(Math.round(t.mhp * .8), t.sh + Math.round(v)); if (s) s.sh += Math.max(0, t.sh - h0); this.emit('shield', { u: t, d: Math.round(v), hp: t.hp, sh: t.sh, ...o }); }
  gain(u, v) { if (u.side || u.hp <= 0 || u.en >= G.EN) return; u.en = Math.min(G.EN, u.en + v); this.emit('en', { u, en: u.en }); }
  add(u, t, [k, v, n, p = 1]) {
    if (t.hp <= 0 || this.rnd() > p) return; if (k === 'stun') { if (t.boss && t.iced >= this.round - 1 && t.iced) { this.emit('note', { u: t, s: '免疫' }); return; } t.iced = this.round; }
    if (k === 'burn' || k === 'regen' || k === 'poison') v *= u.atk; if (u.gs === 'swamp' && (k === 'burn' || k === 'poison')) v *= 1 + G.SETFX.swamp * u.gv; const c = t.st[k]; t.st[k] = { v: Math.max(v, c ? c.v : 0), n: Math.max(n, c ? c.n : 0), fresh: this.acting === t, by: c && c.v > v ? c.by : u }; this.emit('st', { u: t, k });
  }
  // 龙血沸腾：每次出手打完人，攻击力涨一截，最多叠 max 层，一直留到战斗结束；倒下就清空，救起来以后重新叠
  boil(u) { const p = u.pas, c = u.st.boil, n = Math.min(p.max, (c ? c.n : 0) + 1); if (c && n <= c.n) return; u.atk0 = u.atk0 || u.atk; u.atk = Math.round(u.atk0 * (1 + p.up * n)); u.st.boil = { v: p.up * n, n, keep: 1, by: u }; if (!u.side) this.stats[u.id].boil = Math.max(this.stats[u.id].boil, n); this.emit('st', { u, k: 'boil' }); }
  // 首领的脾气：护甲被打碎就露出破绽，下一次行动作废；生命第一次掉到一半以下就狂暴，挣脱负面状态、攻击提高，接着马上放大招
  temper() {
    for (const u of this.foes) if (u.boss) {
      if (u.broke) { u.broke = 0; if (u.sh <= 0) { u.skip = 1; u.st.open = { v: G.RAGE.open, n: 2, by: u }; this.emit('broke', { u, hp: u.hp, sh: 0 }); } }
      if (!u.rage && u.hp <= u.mhp * G.RAGE.at) { u.rage = 1; u.skip = 0; for (const k of Object.keys(u.st)) if (G.ST[k][3]) delete u.st[k]; u.atk0 = (u.atk0 || u.atk) * (1 + G.RAGE.atk); u.atk = u.atk0 * (1 + (u.st.boil ? u.st.boil.v : 0)); u.st.rage = { v: G.RAGE.atk, n: '', keep: 1, by: u }; if (u.pas && u.pas.ward) u.sh = Math.min(Math.round(u.mhp * .8), u.sh + Math.round(u.mhp * u.pas.ward)); u.cue = u.sk.find(s => s.ult) || null; this.emit('rage', { u, hp: u.hp, sh: u.sh }); }
    }
  }
  // 净化：去除身上所有负面状态；身上没有就什么都不发生
  clean(t) { const L = Object.keys(t.st).filter(k => G.ST[k][3]); if (t.hp <= 0 || !L.length) return; for (const k of L) delete t.st[k]; this.emit('st', { u: t, k: 'clean' }); }
  /* 选目标 */
  row(L, back) { const r = (back ? Math.max : Math.min)(...L.map(u => u.row)); return L.filter(u => u.row === r); }
  pool(u, sk) { const L = this.rivals(u); if (!L.length) return []; if (u.side && !(u.dp && u.dp.raze)) { const t = L.filter(x => x.st.taunt); if (t.length) return t; } return sk.t === 'front' ? this.row(L) : sk.t === 'back' ? this.row(L, 1) : L; }
  // 攻击目标：玩家点名的 > 能打死的 > 自己克制的 > 血少的
  aim(u, sk) {
    const P = this.pool(u, sk); if (!P.length) return null; if (!u.side && this.focus && P.includes(this.focus)) return this.focus; if (u.side) return P[Math.floor(this.rnd() * P.length)];
    const s = t => { const d = this.est(u, t, sk.m * (sk.hits || 1)), h = t.hp + t.sh; return (d >= h ? 3 : 0) + this.adv(u.el, t.el) * 1.6 + (1 - t.hp / t.mhp) * (sk.low ? 2.5 : 1) + (t.role === 'heal' ? .35 : 0); }; return P.slice().sort((a, b) => s(b) - s(a))[0];
  }
  /* 出招逻辑：技能好了就按定位用，冷却中就平A */
  think(u) {
    const A = this.live(this.mine(u)), F = this.rivals(u), ok = u.sk.filter((s, i) => u.cd[i] <= 0 && !s.x2), low = A.slice().sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0], hurt = A.filter(x => x.hp / x.mhp < .82).length;
    const res = ok.find(s => s.or && this.mine(u).some(x => x.hp <= 0) && (u.side || !this.deep('grave'))); if (res) return res;   // 有人倒下，先救人
    const heals = ok.filter(s => s.heal), buffs = ok.filter(s => !s.heal && !s.m), hits = ok.filter(s => s.m);
    if (heals.length) { const all = heals.find(s => s.t === 'party'), one = heals.find(s => s.t === 'ally'); if (all && (hurt >= 2 || !one && low.hp / low.mhp < .7)) return all; if (one && low.hp / low.mhp < .78) return one; }
    if (buffs.length) for (const s of buffs) { if (s.shield || s.shp) { const T = s.t === 'party' ? A : [u], have = T.reduce((a, x) => a + x.sh / x.mhp, 0) / T.length; if (have < .12) return s; } else if (s.st && A.some(x => !x.st[s.st[0][0]])) return s; }
    if (hits.length) { let b = null, v = 0; for (const s of hits) { const x = s.t === 'all' ? F.reduce((a, t) => a + Math.min(t.hp + t.sh, this.est(u, t, s.m)), 0) : s.t === 'rand' ? u.atk * s.m * s.hits * .95 : (() => { const t = this.pool(u, s).slice().sort((a, b) => this.est(u, b, s.m) - this.est(u, a, s.m))[0]; return t ? Math.min(t.hp + t.sh, this.est(u, t, s.m * (s.hits || 1))) * 1.08 : 0; })() * (u.role === 'ctl' ? 1 + .6 * (s.st || []).filter(q => G.ST[q[0]][3] && F.some(t => !t.st[q[0]])).length : 1); if (x > v) { v = x; b = s; } } if (b) return b; }
    return u.a;   // 普攻的 t 是 'mate'（给队友回血）或 'ace'（帮攻击最高的几名队友）的角色，从不攻击敌人
  }
  // 随机挑 n 名队友来治：先从受伤的里抽，缺的血越多越容易抽中；不够数时轮到受伤的自己，再不够才挑满血的队友
  wounded(u, L, n = 1) {
    const O = [], w = x => 1.0001 - x.hp / x.mhp, draw = P => { while (P.length && O.length < n) { let r = this.rnd() * P.reduce((a, x) => a + w(x), 0), i = P.findIndex(x => (r -= w(x)) <= 0); O.push(P.splice(i < 0 ? P.length - 1 : i, 1)[0]); } };
    draw(L.filter(x => x !== u && x.hp < x.mhp)); if (u.hp < u.mhp) draw([u]); draw(L.filter(x => x !== u && x.hp >= x.mhp)); if (!O.includes(u)) draw([u]); return O;
  }
  cast(u, sk, kind) {
    this.src = kind; this.who = u; if (!u.side) { const s = this.stats[u.id]; s.use[kind] = (s.use[kind] || 0) + 1; }
    const foe = !['ally', 'party', 'self', 'mate', 'ace'].includes(sk.t), L = this.live(this.mine(u)); let T;
    if (sk.t === 'all') T = this.rivals(u); else if (sk.t === 'party') T = L; else if (sk.t === 'self') T = [u]; else if (sk.t === 'mate') T = this.wounded(u, L, sk.n1 || 1); else if (sk.t === 'ace') { T = L.filter(x => x !== u).sort((a, b) => b.atk - a.atk).slice(0, sk.n1 || 1); if (!T.length) T = [u]; } else if (sk.t === 'ally') T = [L.slice().sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]]; else if (sk.t === 'rand') T = []; else { const t = this.aim(u, sk); T = t ? [t] : []; }
    let dead = null; if (sk.revive && !(!u.side && this.deep('grave'))) dead = this.mine(u).filter(x => x.hp <= 0).sort((a, b) => b.atk - a.atk)[0]; if (dead && sk.or) T = []; const more = dead && sk.rall ? this.mine(u).filter(x => x.hp <= 0 && x !== dead) : [];
    // 护卫：敌人打队友时，有护卫被动的角色抢先挡到他身前。随机多段时替大家全部接下，打全体时护住生命最少的那个；被冻结时护不了
    // 没有队友要护、挨打的就是她自己时（me），加护盾、回血、反击照样触发。每次敌人出手只触发一次；灼烧、中毒这类掉血不算被攻击
    const w = foe && u.side ? this.live(this.H).find(x => x.pas && x.pas.m && !x.st.stun) : null; let c = null, me = 0;
    const rz = foe && u.dp && u.dp.raze;   // 炎烬魔皇在深渊里：替别人挡不了，打的是她自己时照样举盾还手
    if (w) { const Q = sk.t === 'rand' ? this.pool(u, sk) : T, P = rz ? [] : Q.filter(x => x !== w && x.hp > 0); c = sk.t === 'all' ? P.sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0] : P[Math.floor(this.rnd() * P.length)]; me = !c && Q.includes(w) && !(rz && sk.t === 'rand'); }
    if (rz && u.rz !== this.round && this.live(this.H).some(x => !T.includes(x) && (x.st.taunt || x === w))) { u.rz = this.round; this.emit('deep', { u, by: u, k: 'raze' }); }
    if (c || me) { if (c) { this.emit('cover', { u: w, T: [c], by: u }); this.stats[w.id].cover++; } else this.emit('brace', { u: w, by: u }); const U = this.stats[w.id].use; U.pas = (U.pas || 0) + 1; this.src = 'pas'; this.who = w; this.shield(w, w.atk * w.pas.shield); this.mend(w, w, w.atk * w.pas.heal); this.src = kind; this.who = u; if (c && sk.t !== 'all' && sk.t !== 'rand') T = [w]; }
    const to = t => c && w.hp > 0 && (t === c || sk.t === 'rand') ? w : t;
    this.emit('cast', { u, sk, kind, T: dead && sk.or ? [dead] : T.slice(), foe });
    for (const x of dead ? [dead, ...more] : []) { x.hp = Math.round(x.mhp * sk.revive); x.st = {}; x.cd = [1, 2]; x.en = 0; if (!u.side) this.stats[u.id].rev++; this.emit('revive', { u: x, hp: x.hp, sh: 0 }); if (!sk.or) T = [...T, x]; }
    if (sk.t === 'rand' || foe && sk.hits) for (let i = 0; i < sk.hits; i++) { let t = sk.t === 'rand' ? (F => F.length ? (this.focus && !u.side && F.includes(this.focus) && this.rnd() < .5 ? this.focus : F[Math.floor(this.rnd() * F.length)]) : null)(u.side ? this.pool(u, sk) : this.rivals(u)) : T[0]; if (!t || t.hp <= 0) { if (sk.t !== 'rand' && t) { t = this.aim(u, sk); if (!t) break; T = [t]; } else break; } t = to(t); this.emit('shot', { u, sk, T: [t], i, n: sk.hits }); this.hit(u, t, sk.m, { crit: sk.crit }); for (const s of sk.st || []) this.add(u, t, s); }
    else for (const t0 of T) {
      const t = to(t0);
      if (sk.m) { let m = sk.m; if (sk.per) m += sk.per * Object.keys(t.st).filter(k => G.ST[k][3]).length; const r = this.hit(u, t, m, { pierce: sk.pierce, aoe: sk.t === 'all', cov: t !== t0 }); if (sk.drain && r) this.mend(u, u, r * sk.drain); if (sk.det && t.hp > 0 && t.st.burn) { const b = t.st.burn; delete t.st.burn; this.lose(t, Math.round((b.v * b.n + u.atk * .5) * sk.det * this.heat * this.soak(t)), { by: u, el: 'fire', adv: 1, boom: 1 }); } }
      if (sk.heal) this.mend(u, t, u.atk * sk.heal); if (sk.shield) this.shield(t, u.atk * sk.shield); if (sk.shp) this.shield(t, t.mhp * sk.shp); for (const s of sk.st || []) this.add(u, t, s); if (sk.cl) this.clean(t); if (sk.en && t !== u) this.gain(t, sk.en);
    }
    for (const s of sk.self || []) this.add(u, u, s); if (sk.party) for (const t of this.live(this.mine(u))) { if (sk.party.shield) this.shield(t, u.atk * sk.party.shield); for (const s of sk.party.st || []) this.add(u, t, s); }
    // 静谧林地：治疗时有几率多治一名受伤的队友，量减半；全队都治到了就再补一口给血最少的
    if (u.gs === 'forest' && (sk.heal || sk.aid) && u.hp > 0 && this.rnd() < G.SETFX.forest * u.gv) { const A = this.live(this.mine(u)).filter(x => x.hp < x.mhp), t = (A.some(x => !T.includes(x)) ? A.filter(x => !T.includes(x)) : A).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; if (t) this.mend(u, t, u.atk * (sk.heal || sk.aid) * .5); }
    if (u.pas && u.pas.up && sk.m && u.hp > 0) this.boil(u);
    if (sk.aid && u.hp > 0) { const t = this.live(this.mine(u)).sort((a, b) => a.hp / a.mhp - b.hp / b.mhp)[0]; this.mend(u, t, u.atk * sk.aid); }
    // 挡完或挨完必定反击
    if ((c || me) && w.hp > 0) { if (u.hp > 0) { const U = this.stats[w.id].use; U.rip = (U.rip || 0) + 1; this.emit('riposte', { u: w, T: [u] }); this.hit(w, u, w.pas.m, { counter: 1, rip: 1 }); } else if (c) this.emit('uncover', { u: w }); }
    if (foe && u.side) this.leaf();
  }
  // 收尾：判断一波或整场是否结束
  settle() {
    if (this.over) return; if (!this.live(this.H).length) { this.over = 'lose'; this.emit('over', { win: 0 }); return; }
    if (!this.foes.length) { if (this.wave < this.waves - 1) { for (const h of this.live(this.H)) this.mend(null, h, h.mhp * .12); this.emit('clear'); this.nextWave(); } else { this.over = 'win'; this.emit('over', { win: 1 }); } }
  }
  newRound() { this.round++; if (this.S.endless ? this.round - this.wr > G.MAXROUND * 5 : this.round > G.MAXROUND) {   // 无尽试炼里同一波打太久也算结束。有了伤害升高，正常打不到这里
      this.over = 'lose'; this.emit('over', { win: 0, late: 1 }); return; } this.q = [...this.live(this.H), ...this.foes].sort((a, b) => b.spd - a.spd || a.side - b.side);
    for (const u of this.foes) if (u.boss) { const n = this.q.length; this.q.splice((this.q.indexOf(u) + Math.ceil(n / 2)) % (n + 1), 0, u); }   // 首领每回合行动两次，两次隔开半圈
    this.emit('round', { n: this.round, heat: this.heat }); }
  // 走一步：下一个人行动
  next() {
    if (this.over) return this.take(); if (!this.q.length) { this.newRound(); if (this.over) return this.take(); } const u = this.q.shift(); if (!u || u.hp <= 0) return this.take();
    const more = u.boss && u.rd === this.round; u.rd = this.round;   // more：首领这一回合的第二次行动，灼烧、状态回合数、技能冷却都不再结算一遍
    this.acting = u; if (!more) for (const k in u.st) u.st[k].fresh = false; this.emit('act', { u });
    if (!more) { if (u.st.burn) this.lose(u, Math.round(u.st.burn.v * this.heat * this.soak(u)), { el: 'fire', dot: 1, adv: 1, own: u.st.burn.by }); if (u.hp > 0 && u.st.poison) this.lose(u, Math.round(u.st.poison.v * this.heat * this.soak(u)), { el: 'wood', dot: 1, adv: 1, own: u.st.poison.by }); if (u.hp > 0 && u.st.regen) { this.src = 'regen'; this.mend(u.st.regen.by || null, u, u.st.regen.v); }
      if (u.hp > 0 && u.pas && u.pas.garden) { const T = this.rivals(u).filter(x => x.st.burn); if (T.length && u.hp < u.mhp) { this.emit('garden', { u, T }); this.mend(null, u, u.mhp * u.pas.garden * T.length); } } }   // 血色花园：对手里每有一人在灼烧，就回一截血
    if (u.hp > 0) {
      if (!more) for (let i = 0; i < u.cd.length; i++) if (u.cd[i] > 0) u.cd[i]--;
      if (u.st.stun) { delete u.st.stun; this.emit('note', { u, s: '冻结' }); } else if (u.skip) { u.skip = 0; this.emit('note', { u, s: '破绽' }); }
      else { const s = u.cue || more && u.sk.find(x => x.x2) || this.think(u), i = u.sk.indexOf(s); u.cue = null; if (!u.side) this.stats[u.id].act++; if (i >= 0) u.cd[i] = s.cd; this.cast(u, s, i < 0 ? 'a' : 's' + (i + 1)); this.gain(u, i < 0 ? G.GAIN.a : G.GAIN.sk); }
      if (!more) for (const k in u.st) { const s = u.st[k]; if (!s.keep && !s.fresh && --s.n <= 0) delete u.st[k]; }
    }
    this.acting = null; this.temper(); this.emit('sync', { u }); this.settle(); return this.take();
  }
  canUlt(i) { const u = this.H[i]; return !this.over && u && u.hp > 0 && u.en >= G.EN; }
  ultNow(i) { if (!this.canUlt(i)) return null; const u = this.H[i]; this.stats[u.id].ult++; u.en = 0; for (const q of this.bonds) if (q.M.includes(u)) q.got.add(u); this.emit('en', { u, en: 0 }); this.cast(u, u.ult, 'ult'); this.temper(); this.emit('sync', { u }); this.settle(); return this.take(); }
  // 自动大招：输出型好了就放；恢复型等有人受伤（大招写了 now 的除外，灵羽满了就放）；防御型等下一轮挨打前
  wantUlt() { for (const u of this.live(this.H)) if (u.en >= G.EN) { const s = u.ult, L = this.live(this.H), avg = L.reduce((a, x) => a + x.hp / x.mhp, 0) / L.length; if (s.heal && !s.now) { if (avg < .72 || this.live(this.H).length < this.H.length && s.revive && !this.deep('grave') || L.some(x => x.hp / x.mhp < .35)) return u.i; } else return u.i; } return -1; }
  // 不看画面，直接算出结果（跳过战斗和平衡测试用）
  run() { let n = 0; while (!this.over && n++ < 4000) { const c = this.wantBond ? this.wantBond() : -1; if (c >= 0) { this.bondNow(c); this.ev.length = 0; continue; } const i = this.wantUlt(); if (i >= 0) this.ultNow(i); else this.next(); this.ev.length = 0; if (this.S.endless && this.wave > 200) break; } return this.over || 'late'; }
}
/* 抽卡：一张卷轴一抽，或 200 钻石一抽。幻彩保底 300 抽、绯红 100 抽、鎏金 50 抽，各自计数，抽到对应颜色才清零。
   新手福利：第一次幻彩保底只要 100 抽；靠保底拿到才算用掉（fp 记 1），按概率抽中不算。
   几个保底撞在同一抽时先给最高的，其余顺延到下一抽。重复角色升一星，满星后换成星尘。fix 是教程用的：这一抽固定出谁。 */
const Gacha = {
  cap: sv => sv.fp ? G.PITY.prism : G.PITY.first,
  // n 抽要付的：先用卷轴，不够的用钻石补
  cost(sv, n) { const s = Math.min(sv.sc || 0, n); return { s, g: (n - s) * G.PRICE }; }, can(sv, n) { return this.cost(sv, n).g <= sv.gem; }, pay(sv, n) { const c = this.cost(sv, n); if (c.g > sv.gem) return false; sv.sc -= c.s; sv.gem -= c.g; return true; },
  // 星尘换角色
  buy(sv, id) { const p = G.DUSTP[G.HERO[id].r]; if (!p || sv.dust < p || (sv.own[id] || 0) >= G.MAXSTAR) return false; sv.dust -= p; sv.own[id] = (sv.own[id] || 0) + 1; if (!sv.lv[id]) sv.lv[id] = [1, 0]; return true; },
  roll(sv, rnd = Math.random, fix = '') {
    sv.pulls++; sv.pg++; sv.pr++; sv.pp = (sv.pp || 0) + 1; const P = G.RAR; let r = rnd() * 100, q = 'blue', base = 0; for (const k of ['prism', 'red', 'gold', 'purple']) { if (r < P[k].p) { q = k; break; } r -= P[k].p; }
    for (const [k, n, m] of [['prism', sv.pp, this.cap(sv)], ['red', sv.pr, G.PITY.red], ['gold', sv.pg, G.PITY.gold]]) if (n >= m) { if (P[q].lv < P[k].lv) { q = k; base = 1; if (k === 'prism') sv.fp = 1; } break; } if (fix) q = G.HERO[fix].r;
    if (q === 'prism') sv.pp = 0; if (q === 'red') sv.pr = 0; if (q === 'gold') sv.pg = 0; const L = Object.keys(G.HERO).filter(k => G.HERO[k].r === q); if (G.UP && G.HERO[G.UP.id].r === q) for (let i = 1; i < G.UP.x; i++) L.push(G.UP.id); const id = fix || L[Math.floor(rnd() * L.length)], was = sv.own[id] || 0; sv.own[id] = Math.min(G.MAXSTAR, was + 1); if (sv.lv && !sv.lv[id]) sv.lv[id] = [1, 0]; sv.cnt[q] = (sv.cnt[q] || 0) + 1; const dust = was >= G.MAXSTAR ? G.DUST[q] : 0; if (dust) sv.dust = (sv.dust || 0) + dust; return { id, r: q, isNew: !was, star: sv.own[id], max: was >= G.MAXSTAR, base, dust };
  },
  left(sv) { return { gold: Math.max(1, G.PITY.gold - sv.pg), red: Math.max(1, G.PITY.red - sv.pr), prism: Math.max(1, this.cap(sv) - (sv.pp || 0)) }; },
};
