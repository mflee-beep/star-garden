/* 第三批新声效（用户 2026-12-31 逐个听过选定）：招募开始、奖励、新一波、战败、倒下、怪物和首领、艾莲娜和缇娅专用。
   接在 js/sfx.js 后面，播放规则（间隔、轮流、让路）都用它的 Sfx.sound。声音在 pack/sfx2.js，没载好时照旧放老声音。
   用户选了用旧的，不要换：招募翻出的五档（g_blue、g_purple、g_gold、g_red）、胜利、怪物施法、首领倒下 */
{
  Object.assign(Sfx.SFX, {
    g_start: { n: 1, g: .78 }, coin: { n: 4, g: 1.65, gap: .08 }, claim: { n: 2, g: .74, gap: .2 }, chest: { n: 1, g: .8, gap: .5 }, fuse: { n: 1, g: .75, gap: .3 }, break: { n: 1, g: .8, gap: .5 },
    turn: { n: 1, g: .69, gap: 1 }, defeat: { n: 1, g: .76, gap: 1 }, foe_die: { n: 3, g: .67, gap: .3 }, hero_die: { n: 1, g: 1.02, gap: .3 }, foe_swing: { n: 3, g: .76, gap: .14, small: 1, ref: .5 }, growl: { n: 2, g: .7, gap: 1.2, ref: .8 },
    roar_golem: { n: 1, g: 1.19, gap: 1.5, ref: 1 }, roar_rose: { n: 1, g: .91, gap: 1.5, ref: 1 }, roar_kraken: { n: 1, g: 1.02, gap: 1.5, ref: 1 }, roar_lich: { n: 1, g: .9, gap: 1.5, ref: 1 }, roar_demon: { n: 1, g: .94, gap: 1.5, ref: 1 },
    card_get: { n: 1, g: .66, gap: .5 }, flip: { n: 3, g: .72 }, seal: { n: 1, g: 1.2, gap: .5 },
  });
  // 老名字直接换成新的：交给 sfx.js 照它的规则放（例如龙幽大招里低吼静音），没载好时它会放老的
  for (const k of ['g_start', 'turn', 'defeat', 'foe_die', 'foe_swing', 'growl', 'card_get', 'flip']) Sfx.MAP[k] = k; Sfx.MAP.seal3 = 'seal';
  // 新起的名字 → 没载好时放哪个老的。roar_boss 是首领的吼，按场上是哪只首领选；龙王用第一批选定的龙吼；没有首领时放老的
  const OLD3 = { claim: 'g_gold', coin: 'g_gold', chest: 'g_gold', fuse: 'g_gold', break: 'g_gold', hero_die: 'foe_die', roar_boss: 'roar' }, play1 = Snd.play;
  const boss = () => { const b = App.cur === 'fight' && App.scr.fight.b, q = b && b.E.find(u => u.boss); return q ? q.id === 'dragon' ? 'roar' : 'roar_' + q.id : ''; };
  Snd.play = function (n, o) {
    const old = OLD3[n]; if (!old) return play1.call(this, n, o); if (!this.ctx || Save.d.sfx <= 0) return; const k = n === 'roar_boss' ? boss() : n;
    if (Sfx.SFX[k] && Pack.get('s2_' + k + '1')) Sfx.sound(k, o); else if (Pack.get('s_' + old)) this.raw3(old, o);
  };
  // 放老声音：只认老素材包，不会被上面再换成新的
  Snd.raw3 = function (n, o) { const m = Sfx.MAP[n]; delete Sfx.MAP[n]; try { play1.call(this, n, o); } finally { if (m) Sfx.MAP[n] = m; } };
}
