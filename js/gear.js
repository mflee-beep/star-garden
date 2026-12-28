/* 装备、关卡奖励、每日任务的数据和计算，不碰画面。画面在 js/bag.js（装备）和 js/loot.js（奖励）。
   数值都在这个文件开头，改数字就能调。设计说明在工作文件夹的 装备设计.md */
Object.assign(G, {
  PART: ['武器', '护甲', '饰品'],
  // 十套装备，一个主题一套。n 套装名，fx 三件凑齐的效果（v 是强度，按最低那件的级别 0.6～1），it 是武器、护甲、饰品的名字和介绍
  SET: {
    garden: { n: '白石青庭', c: '#8fd08a', fx: v => `生命再 +${pc(.08 * v)}`, it: [['白石短剑', '剑身雕有白石花纹，挥动轻快很顺手。'], ['韧藤胸甲', '柔韧青藤编成的胸甲，轻便又耐劈砍。'], ['白瓣花胸针', '别在衣领的白花饰品，散发淡淡草香。']] },
    wisteria: { n: '紫藤垂风', c: '#c79bff', fx: v => `打带负面状态的敌人，伤害 +${pc(.15 * v)}`, it: [['缠藤紫折扇', '扇骨缠满紫藤花枝，一挥便带起香风。'], ['藤雾紫披肩', '多层紫纱织成，能缓冲袭来的锋芒。'], ['垂藤花耳坠', '缀着紫藤花串，走路时轻轻摇晃。']] },
    forest: { n: '青林木语', c: '#6fc07a', fx: v => `治疗时有 ${pc(.25 * v)} 几率多治一名受伤的队友，回复量减半`, it: [['古枝法杖', '天然树枝制成的法杖，聚气施法很稳。'], ['叠叶斗篷', '厚实树叶叠缝而成，披上可遮风避雨。'], ['棕橡果项链', '圆润橡果串成的项链，满是林间木香。']] },
    dusk: { n: '残阳遗石', c: '#f0a05a', fx: v => `受到的伤害 -${pc(.1 * v)}`, it: [['残柱石锤', '以遗迹断柱造的石锤，挥砸力道极沉。'], ['岩纹重甲', '甲面布满古旧石纹，厚重扎实很耐打。'], ['斜阳徽章', '印有落日图样的徽章，曾属遗迹守卫。']] },
    moon: { n: '银月清辉', c: '#8fb4ff', fx: v => `打生命低于一半的敌人，伤害 +${pc(.2 * v)}`, it: [['弦月双刃', '弧如弯月的成对短刃，连斩迅捷灵巧。'], ['月银轻甲', '泛着银白的轻甲，奔跑闪避都很利落。'], ['弯月吊坠', '小巧月牙形的吊坠，夜里会泛出微光。']] },
    desert: { n: '金沙圣印', c: '#ffd05a', fx: v => `暴击伤害 +${pc(.3 * v)}`, it: [['流金弯刀', '金光闪亮的弧形弯刀，劈砍流畅锋利。'], ['沙金鳞战衣', '缝满细密金鳞的战衣，耐晒又挡风沙。'], ['圣甲虫金饰', '雕成圣甲虫的金饰，被视作旅途护符。']] },
    swamp: { n: '暗沼毒影', c: '#9fd44a', fx: v => `自己造成的灼烧、中毒伤害 +${pc(.4 * v)}`, it: [['毒藤短匕', '缠着毒藤的锋利匕首，刃上泛着绿光。'], ['沼菇皮甲', '用坚韧菌盖缝制的皮甲，能隔绝沼气。'], ['幽光毒瓶', '装有荧光毒液的小瓶，暗处分外醒目。']] },
    peak: { n: '凛霜鸣雷', c: '#8fe4ff', fx: v => `开场得到最大生命 ${pc(.2 * v)} 的护盾`, it: [['雷霜长枪', '枪尖裹着寒冰与电弧，突刺威力惊人。'], ['凝霜战铠', '甲面覆着白霜，风雪严寒中依然坚固。'], ['雷光冰晶', '晶体内藏着细密雷纹，冰凉且带静电。']] },
    abyss: { n: '沧海潮歌', c: '#4fc3e8', fx: v => `开场大招能量 +${Math.round(30 * v)}`, it: [['赤珊三叉戟', '硬珊瑚磨成的三叉戟，挥扫劲道十足。'], ['海鳞长袍', '缀满细密海鳞的长袍，遇水也不沉重。'], ['渊海珍珠', '采自海沟的大珍珠，圆润光滑泛蓝光。']] },
    throne: { n: '长夜终冕', c: '#ff6f7f', fx: v => `击倒敌人后，大招能量 +${Math.round(20 * v)}`, it: [['黑焰重剑', '剑身燃着漆黑火焰，劈砍带起热浪。'], ['墨钢王座甲', '守卫王座的漆黑重甲，威严厚重难撼。'], ['暗赤王冠', '嵌着暗红宝石的王冠，象征长夜威权。']] },
  },
  // 等级上限和突破：BRK[n] 是第 n 次突破要的强化石，CAP[n] 是突破 n 次后的等级上限
  CAP: [20, 40, 60, 70, 80, 90, 100], BRK: [10, 25, 50, 100, 200, 300],
  DUST: { blue: 1, purple: 3, gold: 15, red: 60, prism: 120 }, DUSTP: { gold: 150, red: 500, prism: 1000 },   // 满星后再抽到换多少星尘；换一名角色要多少
  PRICE: 200,   // 一抽多少钻石；一张卷轴抵一抽
});
function pc(v) { return +(v * 100).toFixed(1) + '%'; }
const Gear = {
  Q: ['blue', 'purple', 'gold', 'red', 'prism'], V: [.6, .7, .8, .9, 1], TOP: 20, FULL: 600,   // 背包最多放多少件，满了新掉的自动分解
  MX: [[.08, .11, .15, .19, .24], [.08, .11, .15, .19, .24], [.02, .03, .04, .05, .06]],       // 满级时的加成：武器加攻击，护甲加生命，饰品两样都加；1 级是一半
  CO: [1, 1.5, 2, 3, 4], SCRAP: [5, 15, 45, 135, 400], XP: 100,                                 // 强化石系数、分解得多少、每颗强化石另花多少备用经验
  name: it => G.SET[it.s].it[it.p][0], tale: it => G.SET[it.s].it[it.p][1], pic: it => 'gr_' + it.s + '_' + it.p,
  val(it, l = it.l) { return this.MX[it.p][it.q] * (.5 + .5 * (l - 1) / (this.TOP - 1)); },
  // 一件给多少：[攻击, 生命]
  add(it, l) { const v = this.val(it, l); return [it.p === 1 ? 0 : v, it.p === 0 ? 0 : v]; },
  say(it, l) { const v = pc(this.val(it, l)); return it.p === 0 ? '攻击 +' + v : it.p === 1 ? '生命 +' + v : `攻击、生命 +${v}`; },
  used(it, l = it.l) { return Math.floor(this.CO[it.q] * l * (l - 1) / 2); }, cost(it, n = 1) { return this.used(it, Math.min(this.TOP, it.l + n)) - this.used(it); },
  most(d, id) { const it = d.bag[id]; let n = 0; while (it.l + n < this.TOP && this.cost(it, n + 1) <= d.st && this.cost(it, n + 1) * this.XP <= d.pool) n++; return n; },
  raise(d, id, n = 1) { const it = d.bag[id]; n = Math.min(n, this.TOP - it.l); if (n < 1 || n > this.most(d, id)) return false; const c = this.cost(it, n); d.st -= c; d.pool -= c * this.XP; it.l += n; Loot.day(d).u++; return true; },
  list: d => Object.keys(d.bag), who(d, id) { for (const h in d.eq) if (d.eq[h].includes(id)) return h; return ''; }, slots(d, h) { return d.eq[h] || [0, 0, 0]; },
  wear(d, h, id) { const it = d.bag[id]; if (!it || !d.own[h]) return; const w = this.who(d, id); if (w) this.bare(d, w, it.p); (d.eq[h] = this.slots(d, h).slice())[it.p] = id; },
  bare(d, h, p) { const e = this.slots(d, h).slice(); e[p] = 0; if (e.some(Boolean)) d.eq[h] = e; else delete d.eq[h]; },
  // 一名角色身上的装备合起来：atk、hp 是加成比例，set 是三件凑齐的那一套，v 是强度，n 是同一套里最多的件数
  sum(L) { const r = { atk: 0, hp: 0 }, c = {}; for (const it of L) { const [a, b] = this.add(it); r.atk += a; r.hp += b; (c[it.s] = c[it.s] || []).push(it.q); } for (const s in c) if (c[s].length === 3) { r.set = s; r.v = this.V[Math.min(...c[s])]; if (s === 'garden') r.hp += .08 * r.v; } return r; },
  of(d, h) { return this.sum(this.slots(d, h).map(i => d.bag[i]).filter(Boolean)); }, all(d, T = d.team) { const o = {}; for (const h of T) { const g = this.of(d, h); if (g.atk || g.hp) o[h] = g; } return o; },
  // 放进背包。满了就直接换成强化石，返回 null
  put(d, s, p, q) { if (d.gx) d.gx[this.key(s, p, q)] = 1; if (this.list(d).length >= this.FULL) { d.st += this.SCRAP[q]; return null; } const id = 'g' + (++d.bn).toString(36); d.bag[id] = { s, p, q, l: 1 }; return id; },
  worth(it) { return this.SCRAP[it.q] + this.used(it); },
  scrap(d, L) { let n = 0; for (const id of L) { const it = d.bag[id]; if (!it || this.who(d, id)) continue; n += this.worth(it); d.pool += this.used(it) * this.XP; delete d.bag[id]; } d.st += n; return n; },
  // 能合成的：同款同级别、没人穿着的凑够三件。用掉的强化石和经验全部退还
  same(d, it) { return this.list(d).filter(i => { const x = d.bag[i]; return x.s === it.s && x.p === it.p && x.q === it.q && !this.who(d, i); }).sort((a, b) => d.bag[a].l - d.bag[b].l); },
  groups(d) { const c = {}; for (const i of this.list(d)) { const x = d.bag[i]; if (x.q < 4 && !this.who(d, i)) { const k = x.s + x.p + x.q; (c[k] = c[k] || []).push(i); } } return Object.values(c).filter(L => L.length > 2); },
  fuse(d, it) { const L = this.same(d, it).slice(0, 3); if (L.length < 3 || it.q > 3) return null; const { s, p, q } = it; let u = 0; for (const i of L) { u += this.used(d.bag[i]); delete d.bag[i]; } d.st += u; d.pool += u * this.XP; return this.put(d, s, p, q + 1); },
  fuseAll(d) { let n = 0, g; while ((g = this.groups(d)).length) for (const L of g) for (let k = 0; k + 2 < L.length; k += 3) if (this.fuse(d, d.bag[L[k]])) n++; return n; },
  // 这名角色更看重攻击还是生命
  like(h) { return { atk: [1, .45], ctl: [.9, .55], sup: [.7, .7], heal: [.9, .5], def: [.4, 1] }[G.HERO[h].role]; },
  fit: { garden: 'def heal sup', wisteria: 'ctl atk', forest: 'heal', dusk: 'def', moon: 'atk ctl', desert: 'atk', swamp: 'atk ctl', peak: 'def heal', abyss: 'sup heal atk ctl def', throne: 'atk' },
  score(h, L) { const g = this.sum(L), [a, b] = this.like(h); return g.atk * a + g.hp * b + (g.set ? (this.fit[g.set].includes(G.HERO[h].role) ? .1 : .03) * g.v : 0); },
  // 挑出最合适的三件：没人穿的、自己穿着的，再加上 from 里那些人身上的
  best(d, h, from = []) {
    const P = [[], [], []]; for (const i of this.list(d)) { const w = this.who(d, i); if (!w || w === h || from.includes(w)) P[d.bag[i].p].push(i); } const val = i => this.score(h, [d.bag[i]]); P.forEach(L => L.sort((a, b) => val(b) - val(a)));
    const C = [P.map(L => L[0] || 0)]; for (const s in G.SET) { const t = P.map(L => L.find(i => d.bag[i].s === s)); if (t.every(Boolean)) C.push(t); } const sc = T => this.score(h, T.filter(Boolean).map(i => d.bag[i])); return C.sort((a, b) => sc(b) - sc(a))[0];
  },
  auto(d, h, from) { const now = this.slots(d, h).join(), T = this.best(d, h, from); T.forEach(i => { if (i) this.wear(d, h, i); }); return this.slots(d, h).join() !== now; },
  // 全队：从最强的人开始挑，可以拿走没上场的人身上的
  team(d) { const T = d.team, rest = Object.keys(d.eq).filter(h => !T.includes(h)); let n = 0; for (const h of T.slice().sort((a, b) => Core.mine(d, b) - Core.mine(d, a))) if (this.auto(d, h, rest)) n++; return n; },
  // 有没有更好的能换（没人穿的里面挑）
  hint(d, h) { if (!d.own[h] || !this.list(d).length) return false; const T = this.best(d, h), sc = L => this.score(h, L.filter(Boolean).map(i => d.bag[i])); return sc(T) > sc(this.slots(d, h)) + 1e-6; },
};
const Loot = {
  // 首通和重刷：g 钻石，s 卷轴，t 强化石，e 装备几率。卷轴只有首通才有
  FIRST: { n: { g: 50, s: 0, t: 3, e: .05 }, e: { g: 100, s: 2, t: 10, e: .3 }, b: { g: 200, s: 5, t: 20, e: .6 } }, AGAIN: { n: { g: 5, s: 0, t: 1, e: .02 }, e: { g: 10, s: 0, t: 3, e: .1 }, b: { g: 20, s: 0, t: 6, e: .2 } },
  STONE: [1, 2, 3, 4], RATE: [1, 1.25, 1.5, 1.75], QUAL: [[70, 25, 5, 0, 0], [30, 45, 20, 5, 0], [0, 40, 38, 18, 4], [0, 15, 45, 30, 10]],   // 普通、困难、噩梦、深渊
  TIMES: 5, DAYG: 500, DRY: 10, GIFT: 4000,   // 每关每天能重刷几次、重刷每天最多给多少钻石、首领连续几场没掉装备就必掉、首通 1-10 送多少钻石
  KIND: { n: '普通关', e: '精英关', b: '首领关' },
  kind(s) { return s.w.flat().some(k => G.FOE[k].boss) ? 'b' : s.no % 10 === 5 ? 'e' : 'n'; },
  today() { const t = new Date(); return t.getFullYear() * 1e4 + (t.getMonth() + 1) * 100 + t.getDate(); },
  // 今天的记录：r 每关重刷了几次，g 重刷拿了多少钻石，w 赢几场，b 赢几次首领，u 升级强化几次，c 领过哪些任务。日期变了就重新算；把时间往回调不会多给
  day(d) { const n = this.today(); if (!d.day || !(d.day.d >= n)) d.day = { d: n, r: {}, g: 0, w: 0, b: 0, u: 0, c: {} }; return d.day; },
  left(d, t, i) { const s = G.STAGE[i]; return s.endless || !d.best[G.KEY(t, i)] ? Infinity : Math.max(0, this.TIMES - (this.day(d).r[G.KEY(t, i)] || 0)); },
  rate(d, t, s, first) { const r = (first ? this.FIRST : this.AGAIN)[this.kind(s)]; return Math.min(1, r.e * this.RATE[t]); },
  pick(L, rnd = Math.random) { let r = rnd() * L.reduce((a, b) => a + b, 0); for (let i = 0; i < L.length; i++) if ((r -= L[i]) < 0) return i; return L.length - 1; },
  /* 打赢一关：直接加进存档，返回拿到了什么。first 是不是首通；要在写入星数之前判断好 */
  win(d, t, i, first, rnd = Math.random) {
    const s = G.STAGE[i], k = this.kind(s), r = (first ? this.FIRST : this.AGAIN)[k], D = this.day(d), o = { first, g: r.g, s: r.s, t: r.t * this.STONE[t], c: Purse.stage(k, t, first), e: null, gift: 0 }; if (!first) { D.r[G.KEY(t, i)] = (D.r[G.KEY(t, i)] || 0) + 1; o.g = Math.min(o.g, this.DAYG - D.g); D.g += o.g; }
    D.w++; if (k === 'b') D.b++; let hit = rnd() < this.rate(d, t, s, first); if (k === 'b') { if (!hit && d.dry >= this.DRY) hit = true; d.dry = hit ? 0 : (d.dry || 0) + 1; }
    if (hit) { const p = this.pick([1, 1, 1], rnd), q = this.pick(this.QUAL[t], rnd), id = Gear.put(d, s.bg, p, q); o.e = { s: s.bg, p, q, l: 1, id }; } if (first && t === 0 && s.th === 0 && s.no === 10 && !d.gift) { d.gift = 1; o.gift = this.GIFT; }
    d.gem += o.g + o.gift; d.sc += o.s; d.st += o.t; d.coin += o.c; return o;
  },
  // 只补首通的钻石和卷轴：给取消无限抽之前就打过的关，和两台设备合并进来的关
  back(d, keys) { const K = this.keys(); let g = 0, s = 0; for (const k of keys) { const x = K[k]; if (!x) continue; const r = this.FIRST[this.kind(G.STAGE[x[1]])]; g += r.g; s += r.s; if (x[0] === 0 && x[1] === G.AT(0, 10) && !d.gift) { d.gift = 1; g += this.GIFT; } } d.gem += g; d.sc += s; return [g, s]; },
  keys() { if (this.kk) return this.kk; const o = this.kk = {}; G.STAGE.forEach((s, i) => { if (!s.endless) G.TIER.forEach((_, t) => { o[G.KEY(t, i)] = [t, i]; }); }); return o; },
  /* 每日任务 */
  TASK: [['in', '登录游戏', 1, 100, () => 1], ['w', '打赢 5 场战斗', 5, 150, D => D.w], ['b', '打赢 1 次首领关', 1, 150, D => D.b], ['u', '升级或强化 1 次', 1, 100, D => D.u]],
  tasks(d) { const D = this.day(d); return this.TASK.map(([k, n, m, g, f]) => ({ k, n, m, g, v: Math.min(m, f(D)), got: !!D.c[k] })); }, ready(d) { return this.tasks(d).filter(q => q.v >= q.m && !q.got).length; },
  claim(d, k) { const q = this.tasks(d).find(q => q.k === k); if (!q || q.got || q.v < q.m) return 0; this.day(d).c[k] = 1; d.gem += q.g; d.coin += G.COIN.task; return q.g; },
  /* 星星奖励：每张地图每档难度三份。钥匙是 档-主题-第几份 */
  STAR: [{ n: 30, s: 1, t: 20 }, { n: 60, s: 2, e: 1 }, { n: 90, s: 3, pick: 1 }],
  star(d, t, th) { const n = Road.sum(t, th); return this.STAR.map((q, j) => ({ ...q, j, has: n, got: !!d.sr[`${t}-${th}-${j}`], ok: n >= q.n })); }, starReady(d, t, th) { return this.star(d, t, th).filter(q => q.ok && !q.got).length; },
  starClaim(d, t, th, j, p = 0) { const q = this.star(d, t, th)[j]; if (!q || q.got || !q.ok) return null; d.sr[`${t}-${th}-${j}`] = 1; const o = { s: q.s, t: q.t || 0, g: 0, e: null }; d.sc += q.s; d.st += o.t; if (q.e || q.pick) { const s = G.STAGE[G.AT(th, 1)].bg, x = q.pick ? p : this.pick([1, 1, 1]), k = q.pick ? Math.max(2, this.pick(this.QUAL[t])) : this.pick(this.QUAL[t]), id = Gear.put(d, s, x, k); o.e = { s, p: x, q: k, l: 1, id }; } return o; },
};
