/* 羁绊：指定的两三名角色同队就生效，成员攻击、生命提高；每人都放过一次大招后，自动放一次合击。普通关卡一场最多两次，第二次要成员再各放一次大招；
   无尽试炼开场有一次，每打完五波恢复一次，不累积；星图远征一场一次。只有资料和规则，不碰画面。
   画面在 fight.js、bondfx.js，队伍页和图鉴在 bondui.js。放在 core.js 后面载入，core.js 里只留了几个小接口（找 Bond）。
   G.BOND 每组：id 编号（不改名，只往后加）、n 名字、m 成员、s 效果说明、open 开战对白、cry 合击时各人喊的话、sk 合击效果。
   sk 的倍数都乘「成员攻击力的平均」。打人：t 是 all 全体、rand 随机连打 hits 下、weak 血量比例最低的一个、rear 后排全部、prey 最耐打的一个（玩家点名的优先）；m 倍数、pierce 无视护盾、per 每个负面状态多几倍、det 点燃后引爆；st 加给挨打的人，foe 是不打人只加状态。
   队友：heal 回血、shield 护盾、full 回满、cl 净化、en 能量、ps 状态、revive 救起全部倒下的人 */
G.BONDUP = .05; G.BONDN = 2; G.BONDWAVE = 5;   // 成员加成；普通关卡一场几次；无尽试炼打完几波恢复一次
G.BOND = [
  { id: 'dawn', n: '晨间值日', m: ['herb', 'linglan'], s: '全队获得护盾，并恢复生命', open: [['herb', '铃兰，草药晾温了，先喝完再举盾吧。'], ['linglan', '喝完了，杯子也洗好了。前面交给我。']], cry: ['药草到了，别怕！', '盾也到了，放心。'], sk: { shield: 2, heal: 1.6 } },
  { id: 'wing', n: '盾与羽', m: ['knight', 'lingyu'], s: '全队获得厚护盾，清除所有负面状态', open: [['lingyu', '风说前面来势不小，瑾虹，你别硬撑。'], ['knight', '有你在身后，再重的攻势我也接得住。']], cry: ['盾在，人就在！', '风过，阴霾散！'], sk: { shield: 3, cl: 1 } },
  { id: 'castle', n: '古堡夜宴', m: ['longyou', 'witch'], s: '伤害全体敌人，对方身上的负面状态越多越痛', open: [['witch', '龙幽，古堡这帮客人太吵，害我没法午睡。'], ['longyou', '那就早点送客！你缠住他们，剩下的归我。']], cry: ['龙焰烧穿他们！', '刺越多，烧得越疼。'], sk: { t: 'all', m: 2.6, per: .4 } },
  { id: 'twin', n: '双生火', m: ['red', 'chilian'], s: '点燃全体敌人，再一次引爆', open: [['red', '炽莲，比比谁先把他们全点着，敢不敢？'], ['chilian', '当然敢，输的人今晚请吃烤肉！']], cry: ['火拳点着，接好！', '红莲绽放，炸开！'], sk: { t: 'all', m: 1.9, st: [['burn', .35, 2]], det: 1.3 } },
  { id: 'stars', n: '观星夜话', m: ['mage', 'xingmei'], s: '流星连续砸向随机敌人，被砸中的受到伤害提高', open: [['xingmei', '星罗，牌面说这场赢定了，快醒醒。'], ['mage', '哈啊……既然稳赢，让我再睡会儿吧。']], cry: ['星星，掉下来吧。', '落点，我已经算好了。'], sk: { t: 'rand', hits: 8, m: .75, st: [['vuln', .25, 2]] } },
  { id: 'shade', n: '花影夜行', m: ['feiying', 'ziyuan'], s: '重击血量最少的敌人，无视护盾', open: [['feiying', '紫鸢，我拿幻影引开他，你从后面动手？'], ['ziyuan', '不用引。他本来就看不见我。']], cry: ['看这边，别眨眼。', '晚了，收刀。'], sk: { t: 'weak', m: 7.5, pierce: 1 } },
  { id: 'bell', n: '晨钟圣咏', m: ['heal', 'elena'], s: '全队恢复生命，暴击率提高', open: [['heal', '你听，花在晨钟里开了。'], ['elena', '那就让他们也听见。']], cry: ['晨露落，伤痛散！', '白烟起，恩典降！'], sk: { heal: 2.4, ps: [['crit', .25, 2]] } },
  { id: 'duet', n: '二重唱', m: ['bard', 'linlang'], s: '全队攻击提高，补充大招能量', open: [['bard', '琳琅，琴弦调好了，这回你定调我来和？'], ['linlang', '好呀，不过你可别唱着唱着又跑拍了。']], cry: ['听我拨弦，提气！', '跟着节拍，放声唱！'], sk: { ps: [['atk', .3, 2]], en: 25 } },
  { id: 'forge', n: '炉火与烛光', m: ['smith', 'candle'], s: '全队获得护盾，敌人全体灼烧', open: [['smith', '墨夕，我这炉火正旺，要不要借些去？'], ['candle', '……不用，这点烛光够守住前面了。']], cry: ['烈火正旺，全烧光！', '灯影长明，交给我。'], sk: { shield: 2.4, foe: [['burn', .35, 2]] } },
  { id: 'gale', n: '林间追风', m: ['hunter', 'qingli'], s: '越过前排，攻击所有后排敌人', open: [['hunter', '后面那些家伙归我，你别抢。'], ['qingli', '那要看你的箭，快不快得过我。']], cry: ['风起了，放箭！', '剑比箭先到！'], sk: { t: 'rear', m: 3.4 } },
  { id: 'prey', n: '弱点猎杀', m: ['scholar', 'yayu'], s: '重创一个敌人，并让目标受到的伤害大幅提高', open: [['scholar', '那、那个，左肩护甲的缝隙就是破绽……'], ['yayu', '看清了。别挡视线，这猎物跑不掉。']], cry: ['找到了，就是那里！', '别动，逃不掉了。'], sk: { t: 'prey', m: 2, st: [['vuln', .5, 3]] } },
  { id: 'rush', n: '加急爆单', m: ['courier', 'hupo'], s: '连续攻击随机敌人，补充大招能量', open: [['courier', '琥珀，今天给对面送什么见面礼呀？'], ['hupo', '刚摇匀的新药剂，趁热乎全送过去！']], cry: ['急件到了，快签收！', '小心烫手，要炸咯！'], sk: { t: 'rand', hits: 7, m: .8, en: 20 } },
  { id: 'tea', n: '下午茶', m: ['baker', 'mitao'], s: '全队恢复生命，之后几回合持续恢复', open: [['baker', '核桃包刚出炉，蜜桃，花茶泡好了吗？'], ['mitao', '早泡好啦，打完这场咱们就坐下慢慢尝！']], cry: ['热面包，趁热吃！', '甜花茶，慢慢暖！'], sk: { heal: 1.8, ps: [['regen', .4, 3]] } },
  { id: 'snow', n: '雪国来信', m: ['tiya', 'frost', 'xuezhi'], s: '冰雪伤害全体敌人，有机会冻住目标', open: [['xuezhi', '家乡来信了，说今年雪很大。'], ['frost', '……嗯，等星庭安稳了，回去看看。'], ['tiya', '既然都想回，那就快些清场，别磨蹭。']], cry: ['寒霜，漫天。', '剑起凝冰！', '尽数冻住吧！'], sk: { t: 'all', m: 3, st: [['stun', 1, 1, .5]] } },
  { id: 'tide', n: '听潮', m: ['guard', 'fisher', 'xiyao'], s: '大浪冲击全体敌人并降低攻击，全队获得护盾', open: [['guard', '起浪了，全员跟紧，别走散！'], ['fisher', '这浪头正顺手，岚汐姐只管发令！'], ['xiyao', '嘘，潮声已经合上拍子，该开唱了。']], cry: ['起锚护航！', '踏浪冲阵！', '浪起，归海吧。'], sk: { t: 'all', m: 2.8, st: [['weak', .3, 2]], shield: 1.6 } },
  { id: 'market', n: '星庭早市', m: ['baker', 'smith', 'courier'], s: '全队恢复生命、获得护盾，攻击提高', open: [['courier', '街角早市开张啦，今天谁请烤饼呀？'], ['smith', '净想着吃，先干完正事再回去喝茶！'], ['baker', '别急嘛铁心，热核桃包给你们留着呢。']], cry: ['吃饱了，放手打！', '铁甲牢，尽管冲！', '抄近道，送上门！'], sk: { heal: 1.8, shield: 1.6, ps: [['atk', .2, 2]] } },
  { id: 'night', n: '夜行三影', m: ['witch', 'yayu', 'ziyuan'], s: '连续突袭随机敌人，被打中的受到伤害提高', open: [['witch', '夜深了，正是散步的好时候。'], ['yayu', '我不散步，黑鸦已经盯上猎物了。'], ['ziyuan', '闲话免了，看好退路就动手。']], cry: ['夜色归我。', '猎物归我。', '命，归我。'], sk: { t: 'rand', hits: 12, m: .75, st: [['vuln', .3, 2]] } },
  { id: 'vow', n: '天穹三誓', m: ['knight', 'longyou', 'lingyu'], big: 1, over: ['wing'], s: '一剑劈开天穹，重创全体敌人并无视护盾；全队生命回满，获得厚护盾，救起倒下的队友', open: [['lingyu', '圣树说，今天谁都不会倒下。'], ['longyou', '那就让倒下的，全是对面的。'], ['knight', '誓约既成，前路我来劈开，跟我来。']], cry: ['以王庭为誓，此剑裂空，为星庭而落！', '以龙血为誓，古火长燃，挡路者成灰！', '以圣树为誓，花开不谢，生者不倒。'], sk: { t: 'all', m: 6, pierce: 1, full: 1, shield: 4, revive: .6 } },
];
const Bond = {
  get: id => G.BOND.find(q => q.id === id),
  has: id => G.BOND.filter(q => q.m.includes(id)),   // 这名角色有哪几组
  // 这支队伍凑齐了哪几组。over：大的一组凑齐时，把里面包着的小组收起来，不重复算（天穹三誓盖过盾与羽）
  of(team) { const L = G.BOND.filter(q => q.m.every(k => team.includes(k))), X = new Set(L.flatMap(q => q.over || [])); return L.filter(q => !X.has(q.id)); },
  up(team, id) { return G.BONDUP * this.of(team).filter(q => q.m.includes(id)).length; },   // 他的攻击、生命提高多少
  // 差一个人就凑齐的组：队伍页用来提示。own 给了就只算已经拥有的角色
  near(team, own) { const on = new Set(this.of(team).flatMap(q => [q.id, ...(q.over || [])])); return G.BOND.filter(q => !on.has(q.id)).map(q => ({ q, miss: q.m.filter(k => !team.includes(k)) })).filter(x => x.miss.length === 1 && (!own || own[x.miss[0]])); },
};
/* 战斗里的规则。b.bonds：这一场生效的组，每项 { d 资料, M 成员, got 放过大招的人（放完一次合击就重新算）, done 用掉几次 } */
Object.assign(Battle.prototype, {
  // 每组最多用几次。S.tour 是星图远征，和无尽试炼一样手上只有一次，但不会恢复
  bondMax() { return this.S.endless || this.S.tour ? 1 : G.BONDN; },
  // 换波时叫一次：无尽试炼每打完五波，把用掉的还回来，成员要重新各放一次大招。没用掉的照旧，不累积
  bondBack() { if (this.S.endless && this.wave && this.wave % G.BONDWAVE === 0) for (const q of this.bonds) if (q.done) { q.done = 0; q.got.clear(); } },
  // 能放的合击是第几组，没有就是 -1。成员要全部站着
  wantBond() { return this.over || !this.foes.length ? -1 : this.bonds.findIndex(q => q.done < this.bondMax() && q.M.every(u => u.hp > 0 && q.got.has(u)) && !(q.d.big && this.save())); },
  // 天穹三誓留给首领：后面还有首领没出场就先不放。有人倒下，或全队生命平均不到一半时，不再等
  save() { return !this.S.endless && this.S.w.slice(this.wave + 1).some(w => w.some(k => G.FOE[k].boss)) && this.H.every(u => u.hp > 0) && this.H.reduce((s, u) => s + u.hp / u.mhp, 0) / this.H.length >= .5; },
  /* 放合击。先报 { t: 'bond', d, M, u, T }，后面跟着 shot、hit、heal 这些，和普通出招一样；最后是 sync。
     u 是攻击最高的成员，伤害和治疗记在他名下 */
  bondNow(i) {
    const q = this.bonds[i]; if (!q || q.done >= this.bondMax() || this.over) return null; q.done++; q.got.clear(); const { d, M } = q, k = d.sk, u = M.slice().sort((a, b) => b.atk - a.atk)[0], at = u.atk, A = M.reduce((s, x) => s + x.atk, 0) / M.length, F = this.foes, L = () => this.live(this.H); u.atk = A; this.src = 'bond'; this.who = u; for (const x of M) { const s = this.stats[x.id]; s.bond = (s.bond || 0) + 1; }
    const hp = x => x.hp / x.mhp, T = !k.t ? [] : k.t === 'all' ? F : k.t === 'rear' ? this.row(F, 1) : k.t === 'weak' ? [F.slice().sort((a, b) => hp(a) - hp(b))[0]] : k.t === 'prey' ? [this.focus && this.focus.hp > 0 ? this.focus : F.slice().sort((a, b) => b.hp + b.sh - a.hp - a.sh)[0]] : [];
    this.emit('bond', { d, M, u, T: T.length ? T : k.foe ? F : k.t === 'rand' ? F : L(), foe: !!(k.t || k.foe) });
    if (k.revive && !this.deep('grave')) for (const x of this.H.filter(x => x.hp <= 0)) { x.hp = Math.round(x.mhp * k.revive); x.st = {}; x.cd = [1, 2]; x.en = 0; this.stats[u.id].rev++; this.emit('revive', { u: x, hp: x.hp, sh: 0 }); }
    if (k.t === 'rand') for (let n = 0; n < k.hits; n++) { const P = this.foes; if (!P.length) break; const t = this.focus && P.includes(this.focus) && this.rnd() < .4 ? this.focus : P[Math.floor(this.rnd() * P.length)]; this.emit('shot', { u, by: M[n % M.length], T: [t], i: n, n: k.hits }); this.hit(u, t, k.m, { aoe: 1 }); for (const s of k.st || []) this.add(u, t, s); }
    else for (const t of T) {
      const m = k.m + (k.per || 0) * Object.keys(t.st).filter(z => G.ST[z][3]).length; this.hit(u, t, m, { pierce: k.pierce, aoe: 1 }); for (const s of k.st || []) this.add(u, t, s);
      if (k.det && t.hp > 0 && t.st.burn) { const c = t.st.burn; delete t.st.burn; this.lose(t, Math.round((c.v * c.n + u.atk * .5) * k.det * this.heat * this.soak(t)), { by: u, el: 'fire', adv: 1, boom: 1 }); }
    }
    if (k.foe) for (const t of this.foes) for (const s of k.foe) this.add(u, t, s);
    for (const t of L()) { if (k.cl) this.clean(t); if (k.full) this.mend(u, t, t.mhp - t.hp); else if (k.heal) this.mend(u, t, A * k.heal); if (k.shield) this.shield(t, A * k.shield); for (const s of k.ps || []) this.add(u, t, s); if (k.en) this.gain(t, k.en); }
    u.atk = at; this.temper(); this.emit('sync', { u }); this.settle(); return this.take();
  },
});
