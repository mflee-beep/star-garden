/* 角色、技能、敌人、关卡、抽卡概率都在这个文件里，改数字就能调平衡。
   技能字段：n 名字  cd 冷却回合  m 伤害倍率(×攻击力)  hits 段数  heal/shield 治疗/护盾倍率(×攻击力)
   t 目标：front 最前排 / back 最后排 / any 任选 / rand 每段随机 / all 敌方全体 / ally 血最少的队友(含自己) / party 我方全体 / self 自己
   st 附加状态 [种类, 强度, 回合, 几率]   fx 演出方式   角色的 k 是攻击微调，hk 是生命微调
   t: 'mate' 随机 n1 名队友，先挑受伤的，伤得越重越容易被选中；只回血，不攻击
   revive 救起一名倒下的队友(生命比例)；同时写 or:1 时，有人倒下只救人，没人倒下才回血
   pas 被动「护卫」：队友挨打时闪到他身前替他挡，自己挨打时也触发；shield/heal 是挨打之前给自己加的护盾和回血，m 是打完必定反击的伤害，都是 ×攻击力 */
const G = {
  // 卡色决定强弱：atk 是攻击力基数，hp 是生命基数，p 是抽中概率(%)
  RAR: {
    blue: { n: '星蓝', lv: 0, p: 75, atk: 100, hp: 1000, c: '#4aa3ff', d: '#1d4fa8' },
    purple: { n: '幽紫', lv: 1, p: 19.5, atk: 125, hp: 1180, c: '#b56bff', d: '#5a22a8' },
    gold: { n: '鎏金', lv: 2, p: 4, atk: 158, hp: 1400, c: '#ffc43d', d: '#a86a08' },
    red: { n: '绯红', lv: 3, p: 1, atk: 200, hp: 1660, c: '#ff4257', d: '#9c0f2c' },
    prism: { n: '幻彩', lv: 4, p: .5, atk: 238, hp: 1960, c: '#d9bcff', d: '#4a4fa0' },
  },
  PITY: { gold: 50, red: 100, prism: 300, first: 100 }, MAXSTAR: 5, STARUP: .05,
  // 保底：first 是新手福利，第一次幻彩保底只要这么多抽，用掉以后按 prism 算
  // 等级：每升一级攻击和生命 +3%，过了 bend 级后每级 +1.5%（up2）；到 G.CAP 写的等级要先突破（js/gear.js）；need(等级) 是升下一级要的经验；keep 是每场战斗额外存下的备用经验比例
  LV: { max: 100, up: .03, bend: 60, up2: .015, need: l => Math.round(40 + 26 * l + 2.4 * l * l), keep: .4 },
  TIER: [{ n: '普通' }, { n: '困难' }, { n: '噩梦' }],
  ROLE: {
    atk: { n: '攻击', d: '暴击率更高。优先用伤害技能，先打自己克制的敌人', hp: 1, k: 1.03, crit: .20, cut: 0 },
    def: { n: '防御', d: '受到的伤害减少 20%。优先开盾和嘲讽，替队友挡伤害', hp: 1.5, k: .92, crit: .08, cut: .2 },
    heal: { n: '恢复', d: '优先给血少的队友和自己回血，没人受伤时才攻击', hp: 1.05, k: .92, crit: .08, cut: 0 },
  },
  EL: { fire: { n: '火', c: '#ff5a48', d: '#a3152c' }, wind: { n: '风', c: '#19c7b4', d: '#0b6f7d' }, water: { n: '水', c: '#3f9dff', d: '#1c4bb0' }, light: { n: '光', c: '#ffc53a', d: '#a8690c' }, dark: { n: '暗', c: '#8f55e8', d: '#2b1259' }, blade: { n: '刃', c: '#7a9dff', d: '#1b2f78' } },
  BEAT: { fire: 'wind', wind: 'water', water: 'fire', light: 'dark', dark: 'light' }, ADV: 1.4, DIS: .8,
  ST: { burn: ['灼烧', '灼', '每次行动前受到伤害', 1], vuln: ['破防', '破', '受到的伤害提高', 1], weak: ['虚弱', '弱', '造成的伤害降低', 1], stun: ['冻结', '冻', '跳过下一次行动', 1], atk: ['增伤', '增', '造成的伤害提高', 0], guard: ['减伤', '减', '受到的伤害降低', 0], taunt: ['嘲讽', '嘲', '敌人的单体攻击都会打向自己', 0], counter: ['反击', '反', '受到攻击时还手', 0], regen: ['回复', '回', '每次行动前恢复生命', 0] },
  // rig: 身体中线、脖子高度(0~1)、头发裙摆摆动幅度   fc: 立绘里脸的位置和取景宽度   bg: 立绘自带背景   sz: 帽子、鹿角很高的角色要放大一点
  HERO: {
    tiya: { fc: [0.56, 0.3, 0.8], n: '缇娅', r: 'red', el: 'ice', role: 'atk', row: 1, spd: 118, k: 1, rig: [0.56, 0.58, 1.15], tag: '冷艳的银发魔女，专挑残血的敌人下手', a: { n: '羽刃', t: 'any', m: 1, fx: 'shoot' }, sk: [{ n: '寒羽追猎', cd: 3, t: 'any', m: 2.4, low: 1, st: [['vuln', .25, 2]], fx: 'shoot3' }, { n: '霜痕乱舞', cd: 4, t: 'rand', hits: 5, m: .72, fx: 'shoot' }], ult: { n: '千羽归寂', t: 'rand', hits: 10, m: .92, fx: 'feathers' } },
    witch: { fc: [0.55, 0.2, 0.78], sz: 1.08, n: '夜璃', r: 'red', el: 'thunder', role: 'atk', row: 1, spd: 104, k: 1, rig: [0.64, 0.44, 1.0], tag: '慵懒的蔷薇女巫，敌人身上的负面状态越多打得越疼', a: { n: '幽光', t: 'any', m: 1, fx: 'shoot' }, sk: [{ n: '蔷薇诅咒', cd: 3, t: 'any', m: 2.1, st: [['weak', .25, 2]], fx: 'shoot3' }, { n: '永夜花海', cd: 4, t: 'all', m: 1.25, st: [['vuln', .2, 2]], fx: 'field' }], ult: { n: '蔷薇葬礼', t: 'all', m: 2.5, per: .4, fx: 'rose' } },
    knight: { fc: [0.503, 0.13, 0.5], bg: 1, n: '瑾虹', r: 'prism', el: 'blade', role: 'def', row: 0, spd: 105, k: .73, hk: 1.32, rig: [.64, .56, 1.1], tag: '王庭第一骑士，能扛、能还手，也能一剑定胜负', a: { n: '斩击', t: 'front', m: 1, fx: 'slash' }, sk: [{ n: '守护誓约', cd: 4, t: 'self', shield: 4.9, st: [['taunt', 1, 1]], party: { st: [['guard', .2, 2]] }, fx: 'guard' }, { n: '誓约斩', cd: 3, t: 'front', m: 2.5, drain: .4, st: [['weak', .25, 2]], fx: 'slash2' }], pas: { n: '虹盾护卫', shield: .8, heal: .42, m: .7, last: .3 }, ult: { n: '王庭一剑', t: 'any', m: 6.4, pierce: 1, drain: .3, party: { shield: 2, st: [['atk', .2, 2], ['guard', .25, 2]] }, fx: 'greatslash' } },
    red: { fc: [0.48, 0.32, 0.8], sz: 1.02, n: '绯月', r: 'gold', el: 'fire', role: 'atk', row: 0, spd: 110, k: 1, rig: [0.6, 0.49, 1.0], tag: '笑起来露虎牙的火焰拳师，点燃敌人后一次引爆', a: { n: '炎拳', t: 'front', m: 1, fx: 'punch' }, sk: [{ n: '赤焰掌', cd: 3, t: 'front', m: 2.6, st: [['burn', .35, 2]], fx: 'punch2' }, { n: '燎原', cd: 4, t: 'all', m: 1.3, st: [['burn', .25, 2], ['weak', .15, 2]], fx: 'field' }], ult: { n: '绯焰升月', t: 'all', m: 2.5, det: 1.3, fx: 'firemoon' } },
    mage: { fc: [0.48, 0.35, 0.86], sz: 1.1, n: '星罗', r: 'gold', el: 'dark', role: 'atk', row: 1, spd: 98, k: 1, rig: [0.6, 0.42, 0.95], tag: '总像没睡醒的观星法师，用星星连续轰炸', a: { n: '星弹', t: 'any', m: 1, fx: 'shoot' }, sk: [{ n: '流星坠', cd: 3, t: 'rand', hits: 4, m: .68, fx: 'fall' }, { n: '月环封印', cd: 4, t: 'any', m: 1.7, st: [['stun', 1, 1]], fx: 'seal' }], ult: { n: '星海倾落', t: 'all', m: 2.5, st: [['vuln', .2, 2]], fx: 'meteor' } },
    guard: { fc: [0.49, 0.24, 0.76], sz: 1.04, n: '岚汐', r: 'purple', el: 'water', role: 'def', row: 0, spd: 92, k: 1, rig: [0.5, 0.56, 0.9], tag: '雷厉风行的海军长官，给全队套护盾', a: { n: '盾击', t: 'front', m: 1, fx: 'punch' }, sk: [{ n: '潮汐护盾', cd: 4, t: 'party', shield: 1.35, fx: 'bless' }, { n: '破浪', cd: 3, t: 'front', m: 1.6, self: [['taunt', 1, 1]], fx: 'punch2' }], ult: { n: '苍海壁垒', t: 'party', shield: 2.6, st: [['guard', .3, 2]], fx: 'bless' } },
    heal: { fc: [0.62, 0.265, 0.8], n: '洛芙', r: 'gold', el: 'light', role: 'heal', row: 1, spd: 108, k: 1, rig: [0.63, 0.61, 1.0], tag: '闭着眼也能听见花开的精灵祭司，治疗很强，还能救起倒下的队友', a: { n: '晨光', t: 'any', m: .9, fx: 'shoot' }, sk: [{ n: '晨露治愈', cd: 2, t: 'ally', heal: 3, fx: 'bless' }, { n: '花之祝福', cd: 4, t: 'party', heal: 1.5, st: [['regen', .3, 2]], fx: 'bless' }], ult: { n: '繁花复苏', t: 'party', heal: 3, revive: .4, fx: 'bless' } },
    bard: { fc: [0.53, 0.27, 0.8], sz: 1.08, n: '琉音', r: 'purple', el: 'wind', role: 'heal', row: 1, spd: 102, k: 1, rig: [0.56, 0.48, 1.1], tag: '走到哪唱到哪的歌者，回血的同时给全队增伤', a: { n: '拨弦', t: 'any', m: .9, fx: 'shoot' }, sk: [{ n: '安魂曲', cd: 3, t: 'party', heal: 1.15, fx: 'bless' }, { n: '战歌', cd: 4, t: 'party', st: [['atk', .2, 2]], fx: 'bless' }], ult: { n: '终幕安可', t: 'party', heal: 1.9, st: [['atk', .35, 2]], en: 20, fx: 'bless' } },
    frost: { fc: [0.53, 0.325, 0.84], n: '霜华', r: 'purple', el: 'ice', role: 'atk', row: 0, spd: 112, k: 1, rig: [0.32, 0.57, 0.7], tag: '话很少的冰剑士，有机会把敌人冻住', a: { n: '刺击', t: 'front', m: 1, fx: 'thrust' }, sk: [{ n: '霜刺', cd: 3, t: 'front', m: 2.1, st: [['stun', 1, 1, .5]], fx: 'thrust2' }, { n: '寒息', cd: 4, t: 'all', m: 1.05, st: [['weak', .15, 2]], fx: 'field' }], ult: { n: '冰棱舞步', t: 'any', m: 5, st: [['stun', 1, 1]], fx: 'greatslash' } },
    hunter: { fc: [0.59, 0.335, 0.9], sz: 1.06, n: '青禾', r: 'blue', el: 'wind', role: 'atk', row: 1, spd: 106, k: 1.02, rig: [0.43, 0.47, 0.7], tag: '狼耳猎人，箭能越过前排', a: { n: '平射', t: 'any', m: 1, fx: 'shoot' }, sk: [{ n: '穿叶箭', cd: 3, t: 'back', m: 2, fx: 'shoot3' }, { n: '散射', cd: 4, t: 'rand', hits: 4, m: .6, fx: 'shoot' }], ult: { n: '鹰眼', t: 'any', m: 4.8, fx: 'greatshot' } },
    scholar: { fc: [0.505, 0.22, 0.56], n: '书遥', r: 'blue', el: 'light', role: 'atk', row: 1, spd: 96, k: 1, rig: [0.5, 0.565, 0.7], tag: '害羞的学者，总能一眼找出敌人的弱点', a: { n: '引文', t: 'any', m: 1, fx: 'shoot' }, sk: [{ n: '弱点笔记', cd: 3, t: 'any', m: 1.6, st: [['vuln', .25, 2]], fx: 'seal' }, { n: '书页风暴', cd: 4, t: 'all', m: 1, fx: 'field' }], ult: { n: '禁书残页', t: 'all', m: 2, fx: 'meteor' } },
    fisher: { fc: [0.41, 0.29, 0.8], sz: 1.08, n: '浣溪', r: 'blue', el: 'water', role: 'atk', row: 0, spd: 100, k: 1, rig: [0.43, 0.49, 0.7], tag: '海边长大的渔女，三叉戟又快又准', a: { n: '叉击', t: 'front', m: 1, fx: 'thrust' }, sk: [{ n: '突刺', cd: 3, t: 'front', m: 2.05, fx: 'thrust2' }, { n: '撒网', cd: 4, t: 'all', m: .9, st: [['weak', .15, 2]], fx: 'field' }], ult: { n: '大潮', t: 'all', m: 1.95, fx: 'wave' } },
    courier: { fc: [0.515, 0.255, 0.76], n: '雀儿', r: 'blue', el: 'thunder', role: 'atk', row: 0, spd: 120, k: .98, rig: [0.6, 0.54, 0.7], tag: '满脸雀斑的机灵信使，全队跑得最快', a: { n: '短刃', t: 'front', m: 1, fx: 'slash' }, sk: [{ n: '快递', cd: 3, t: 'back', m: 1.95, fx: 'slash2' }, { n: '连刺', cd: 4, t: 'front', hits: 3, m: .8, fx: 'slash' }], ult: { n: '加急件', t: 'rand', hits: 6, m: .9, fx: 'feathers' } },
    smith: { fc: [0.345, 0.195, 0.72], n: '铁心', r: 'blue', el: 'earth', role: 'def', row: 0, spd: 84, k: 1, rig: [0.53, 0.48, 0.8], tag: '鼻梁带疤的铁匠大姐，又硬又能扛', a: { n: '锤击', t: 'front', m: 1, fx: 'smash' }, sk: [{ n: '淬甲', cd: 4, t: 'self', shield: 3.2, st: [['taunt', 1, 1]], party: { shield: 1.5 }, fx: 'guard' }, { n: '重锤', cd: 3, t: 'front', m: 1.9, st: [['vuln', .25, 2]], fx: 'smash2' }], ult: { n: '千锤', t: 'any', m: 4.8, st: [['vuln', .35, 2]], party: { shield: 2.2 }, fx: 'greatsmash' } },
    candle: { fc: [0.47, 0.195, 0.64], n: '墨夕', r: 'gold', el: 'earth', role: 'def', row: 0, spd: 90, k: 1, rig: [0.57, 0.52, 0.9], tag: '沉默的守烛人，用烛影保护队友', a: { n: '烛火', t: 'front', m: 1, fx: 'shoot' }, sk: [{ n: '烛影护壁', cd: 4, t: 'party', shield: 1.9, fx: 'bless' }, { n: '蜡泪', cd: 3, t: 'front', m: 1.9, st: [['burn', .35, 2], ['weak', .15, 2]], fx: 'shoot3' }], ult: { n: '长明', t: 'party', shield: 3.2, st: [['guard', .25, 2]], fx: 'bless' } },
    baker: { fc: [0.555, 0.27, 0.78], n: '阿棠', r: 'blue', el: 'fire', role: 'heal', row: 0, spd: 94, k: 1, rig: [0.57, 0.55, 0.7], tag: '圆脸爱笑的面包师，热面包能补血', a: { n: '擀面杖', t: 'front', m: 1, fx: 'smash' }, sk: [{ n: '热面包', cd: 2, t: 'ally', heal: 2.5, fx: 'bless' }, { n: '刚出炉', cd: 4, t: 'party', heal: 1.05, fx: 'bless' }], ult: { n: '丰收宴', t: 'party', heal: 2.3, st: [['atk', .15, 2]], fx: 'bless' } },
    herb: { fc: [0.505, 0.285, 0.74], sz: 1.17, n: '白芷', r: 'blue', el: 'earth', role: 'heal', row: 1, spd: 100, k: 1, rig: [0.54, 0.44, 0.8], tag: '长着鹿角的药师，采的草药总能派上用场', a: { n: '药粉', t: 'any', m: .9, fx: 'shoot' }, sk: [{ n: '敷药', cd: 2, t: 'ally', heal: 2.7, fx: 'bless' }, { n: '草木清香', cd: 4, t: 'party', heal: 1.2, fx: 'bless' }], ult: { n: '百草汤', t: 'party', heal: 2.5, st: [['regen', .35, 2]], fx: 'bless' } },
  },
  STARTER: ['herb', 'linglan'],   // 开局只有这两名星蓝角色：恢复、防御。攻击型的星魅由新手教程带着抽出来
  FOE: {
    golem: { pic: 1, n: '符文石像', img: 'golem', el: 'blade', role: 'def', boss: 1, hp: 8200, atk: 132, spd: 60, h: 385, kind: 3, rig: [.4, .6, .4], a: { n: '重拳', t: 'front', m: 1.25, fx: 'bump' }, sk: [{ n: '震地', cd: 3, t: 'all', m: .85, fx: 'quake' }, { n: '符文护甲', cd: 5, t: 'self', shp: .15, fx: 'bless' }], pas: { n: '符文重甲', ward: .15, shell: .25 } },
    rose: { pic: 1, n: '荆棘女王', img: 'rose', el: 'fire', role: 'atk', boss: 1, hp: 8600, atk: 134, spd: 90, h: 440, kind: 3, rig: [.45, .55, 1.6], a: { n: '藤鞭', t: 'front', m: 1.15, fx: 'spit' }, sk: [{ n: '荆棘丛生', cd: 3, t: 'all', m: .8, st: [['burn', .2, 2]], fx: 'quake' }, { n: '汲取', cd: 4, t: 'any', m: 1.7, drain: 1.2, fx: 'spit' }, { n: '迷醉花粉', cd: 5, t: 'all', m: .35, st: [['weak', .25, 2]], fx: 'breath' }], pas: { n: '血色花园', garden: .012 } },
  },
  // 敌人站位 [x, y]，按前后排自动入座
  SEAT: { front: [[1285, 800], [1420, 652], [1500, 890], [1180, 690]], back: [[1705, 806], [1625, 600], [1830, 700], [1500, 560]], boss: [1590, 830], guard: [[1215, 872], [1290, 640], [1800, 640], [1140, 740]] },   // guard 是首领在场时其他敌人的位置
  // t: 普通、困难、噩梦三档的 [敌人生命倍率, 敌人攻击倍率, 推荐战力, 通关经验]
  STAGE: [
    { n: '星庭草地', bg: 'garden', mu: 'battle', t: [[0.24, 4, 4200, 90], [1.14, 11.1, 13500, 850], [2.9, 18.2, 22500, 4200]], w: [['iceslime', 'lizard'], ['toxshroom', 'lizard'], ['mimic', 'iceslime', 'toxshroom']] },
    { n: '紫藤小径', bg: 'wisteria', mu: 'battle', t: [[0.5, 3.8, 7000, 150], [1.33, 10.7, 15500, 1150], [3.32, 16, 25000, 5200]], w: [['toxshroom', 'nightbat'], ['lizard', 'moth'], ['mimic', 'moth', 'toxshroom']] },
    { n: '静谧林地', bg: 'forest', mu: 'battle', t: [[0.44, 5.5, 8800, 250], [1.57, 10.3, 17500, 1800], [2.68, 16.4, 28000, 7000]], w: [['lizard', 'toxshroom', 'nightbat'], ['rhino', 'moth'], ['golem']] },
    { n: '黄昏遗迹', bg: 'dusk', mu: 'boss', t: [[0.74, 5.9, 11000, 400], [1.98, 11.4, 19800, 2400], [3.74, 17.2, 31000, 10000]], w: [['hellhound', 'clockwork'], ['hellhound', 'sphinx', 'nightbat'], ['golem']] },
    { n: '月之门', bg: 'moon', mu: 'boss', t: [[0.7, 6, 12500, 600], [1.88, 10.1, 21800, 3000], [2.77, 14.4, 34000, 12000]], w: [['nightbat', 'lizard', 'nightbat'], ['turtle', 'nightbat', 'moth'], ['rose']] },
    { n: '无尽试炼', bg: 'gacha', mu: 'boss', endless: 1, t: [[.6, 2]], w: [] },
  ],
  POOL: [['lizard', 'iceslime'], ['toxshroom', 'scorpion', 'nightbat'], ['hellhound', 'lizard', 'nightbat'], ['mimic', 'hellhound', 'iceslime'], ['golem'], ['rhino', 'hellhound', 'nightbat', 'iceslime'], ['angler', 'lizard', 'nightbat'], ['golem'], ['clockwork', 'hellhound', 'treant'], ['rose']],
  MAXROUND: 30, HEAT: { from: 15, up: .25 }, EN: 100,   // HEAT：无尽试炼里同一波打过 from 回合后，每回合双方伤害再加 up
   GAIN: { a: 30, sk: 25, hit: 8, kill: 10 },
};
if (typeof module !== 'undefined') module.exports = G;
