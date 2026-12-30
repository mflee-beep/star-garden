/* 角色详情和升级、怪物详情、队伍页、关卡进度。图鉴在 codex.js，选择关卡的页面在 map.js */
const ORDER = () => { const d = Save.d; return Object.keys(G.HERO).sort((a, b) => G.RAR[G.HERO[b].r].lv - G.RAR[G.HERO[a].r].lv || (d.own[b] ? 1 : 0) - (d.own[a] ? 1 : 0) || Grow.lv(d, b) - Grow.lv(d, a)); };
const fmt = n => n >= 1e5 ? (n / 1e4).toFixed(1).replace(/\.0$/, '') + ' 万' : String(n);
/* ---------- 详情页：整屏铺开角色的专属场景，立绘从卡框里探出来，右边是按卡色变化的信息面板 ---------- */
const DV = {
  tab: 'gear',   // 右边面板开着哪一页：gear 装备、up 突破、skill 技能。换角色时停在同一页
  // 每名角色的专属场景在 pack/sc_编号.js，打开谁的详情才载入谁的。这里是各自飘落的东西，冒号后面是颜色
  AIR: { knight: 'plume:#ffffff spark', lingyu: 'petal:#d8ffd0 spark', longyou: 'ember petal:#ff5a4a', tiya: 'feather shard feather', witch: 'petal:#b68bff petal:#7f4fd6', feiying: 'petal:#ff9cc0 fire:#8fd0ff', chilian: 'ember petal:#ff6a3c', elena: 'spark petal:#ff6a78', red: 'ember', mage: 'star spark', heal: 'petal:#ffffff petal:#ffc3dd', candle: 'spark', xiyao: 'bubble', linlang: 'note:#ffe39a spark', ziyuan: 'petal:#c08bff spark', guard: 'bubble', bard: 'note:#f3c8ff paper', frost: 'snow', mitao: 'petal:#ffabc9', xingmei: 'star', qingli: 'leaf:#8fd96a', xuezhi: 'snow', hunter: 'leaf:#b9c95a leaf:#e0a044', scholar: 'page', fisher: 'bubble', courier: 'page', smith: 'ember', baker: 'spark', herb: 'leaf:#a6dd7a', hupo: 'bubble spark', linglan: 'petal:#ffffff', yayu: 'plume:#2a2140' },
  // 立绘在卡框里的位置：图宽、左边、上边，都是卡宽的百分比。由 tools/pose.py 按脸和头顶的高度算出来，换立绘后要重跑
  POS: { tiya: [150, -32.5, -25.4], witch: [150, -26.5, -25.3], knight: [166.9, -30.3, 2.8], longyou: [162, -43.5, -31], lingyu: [172, -37.4, -10.5], red: [128.9, -12.4, -31.6], mage: [124.2, -10.1, -32.8], guard: [154.2, -25.9, -35.6], heal: [134.4, -30, -26], bard: [128.9, -17.5, -24.1], frost: [141.1, -23.9, -41.2], hunter: [124.2, -21, -30.2], scholar: [150, -25.8, -19.2], fisher: [128.9, -5.2, -27.1], courier: [154.2, -28.9, -35.9], smith: [162.8, -11.4, -34.6], candle: [161.1, -26.7, -27.2], baker: [119.2, -16.2, -16], herb: [125.7, -13.5, -21.7], feiying: [172.7, -36.4, -40.1], chilian: [166.3, -33.2, -37.3], elena: [150, -31.8, -16], xiyao: [150, -25, -22], linlang: [146.5, -23.2, -16.5], ziyuan: [150, -25, -21.3], mitao: [150, -25, -22], xingmei: [166.3, -33.2, -44], qingli: [149.3, -18.7, -18.6], hupo: [150, -25, -23.4], xuezhi: [150, -25, -25.3], linglan: [150, -25, -25.3], yayu: [150, -25, -25.5] },
  icon: x => x.heal || x.revive ? 'heal' : x.shield && !x.m ? 'def' : !x.m ? 'sup' : x.t === 'all' || x.t === 'rand' ? 'star' : 'sword',
  // 没有专属场景的，用立绘缩得很小再放大当柔焦背景
  async blur(src) { try { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = 40; c.height = 24; const g = c.getContext('2d'); g.filter = 'saturate(1.25)'; const h = i.height * 40 / i.width; g.drawImage(i, 0, -h * .12, 40, h); return `url("${c.toDataURL()}")`; } catch (e) { return ''; } },
  drift(id) { const L = (this.AIR[id] || '').split(' ').filter(Boolean); if (!L.length) return ''; let s = ''; for (let i = 0; i < 16; i++) { const [k, c] = L[i % L.length].split(':'), r = n => (Math.sin(i * 12.9898 + n * 78.233) * 43758.5453 % 1 + 1) % 1, im = { feather: 'fx_feather', plume: 'fx_feather', shard: 'fx_shard' }[k]; s += `<i class="f-${k}" style="--x:${(r(1) * 100).toFixed(1)}%;--y:${(r(7) * 100).toFixed(1)}%;--s:calc(${(k === 'feather' || k === 'plume' ? 26 + r(2) * 34 : 18 + r(2) * 26).toFixed(0)}*var(--u));--d:${(11 + r(3) * 10).toFixed(1)}s;--w:-${(r(4) * 20).toFixed(1)}s;--r:${(r(5) * 360).toFixed(0)}deg;--o:${(.45 + r(6) * .5).toFixed(2)}${c ? `;--c:${c}` : ''}">${im ? `<img src="${Pack.url(im)}" alt="">` : k === 'note' ? '<b>♪</b>' : '<b></b>'}</i>`; } return `<span class="d-fx">${s}</span>`; },
  // 大卡：有场景的把人物分成两层，一层在框里，一层探到框外
  card(r, id, n, src, h) { const f = `<canvas class="cf" data-r="${r}"></canvas>`, cut = Pack.url('c_' + id) || (h && !h.bg ? src : ''); if (!cut) return CardArt.big(r, src, n, h && h.bg || !h ? 'bgd' : ''); const [c, x, y] = DV.POS[id] || [130, -15, -4], im = `<img src="${cut}" alt="" draggable="false">`; return `<div class="card cf-big has r-${r}" style="--cw:${c}cqw;--cx:${x}cqw;--cy:${y}cqw"><div class="cf-ph"><i class="d-in"></i></div><div class="d-ch a">${im}</div>${CardArt.html(r, f)}<div class="d-ch b">${im}</div><i class="rr"><b>${G.RAR[r].n}</b></i></div>`; },
  // 字号自动撑满面板：内容少就放大，最多放大四成；放不下就略微缩小（最低不低于 0.8 倍），手机上不缩小，改成上下滚动。量的时候先停掉进场动画
  fit(inf) { const ok = f => { inf.style.setProperty('--fz', f.toFixed(2)); return inf.scrollHeight <= inf.clientHeight + 1; }, still = inf.classList.contains('still'); inf.classList.add('still'); let f = 1; if (ok(1)) while (f < 1.4 && ok(f + .03)) f += .03; else if (App.K <= 1.15) while (f > .805 && !ok(f)) f -= .02; ok(f); if (!still) inf.classList.remove('still'); },
  stat: (k, ico, t, v, w) => `<div><i>${ic(ico)}</i><span>${t}</span><em>${v}</em><b style="--w:${Math.min(100, w).toFixed(0)}%"></b></div>`,
  skill: (x, t, atk, c, d) => `<li class="${c}"><i class="md">${ic(c === 'pas' ? x.leaf ? 'heal' : x.up ? 'sup' : 'def' : DV.icon(x))}</i><h5>${x.n}<small>${t}</small></h5><p>${d || desc(x, atk)}</p></li>`,
  _tok: 0,
  async open(o, tok) {
    const el = G.EL[o.el], bg = Pack.url('b_' + o.id), pl = bg ? `url("${bg}")` : await DV.blur(o.src); await warm([bg, Pack.url('c_' + o.id) || o.src, Pack.url('dp_' + o.r), Pack.url('cf_' + o.r), Pack.url('n_' + o.id)]);
    if (tok != null && tok !== DV._tok) return null;
    $$('#over .modal.dtm').forEach(x => x.remove());
    const m = App.modal(`<div class="dt r-${o.r} ${bg ? 'sc' : 'nosc'} ${App.W < 1560 ? 'nar' : ''} ${o.dim ? 'nx-dim' : ''} ${o.next ? 'nx-has' : ''}" style="--a:${el.c};--b:${el.d};--pl:${pl.replace(/"/g, "'")};--dp:url('${Pack.url('dp_' + o.r)}')"><div class="d-bg" aria-hidden="true"><i class="d-pl"></i><i class="d-ray"></i><i class="d-sh"></i>${DV.drift(o.id)}</div><div class="pic">${DV.card(o.r, o.id, o.n, o.src, o.h)}</div><section class="d-pn"><i class="d-fr"></i><div class="inf"></div><button class="cl" data-x aria-label="关闭">${ic('x')}</button>${o.next ? `<button class="nx-next h-rd" aria-label="下一个角色">${ic('back')}</button>` : ''}</section>${o.next ? `<button class="nx-prev h-rd" aria-label="上一个角色">${ic('back')}</button>` : ''}</div>`, 'wide dtm');
    const root = $('.dt', m); root.onpointermove = e => { if (e.pointerType !== 'mouse') return; const [x, y] = App.pt(e); root.style.setProperty('--px', (x / App.W * 2 - 1).toFixed(3)); root.style.setProperty('--py', (y / 540 - 1).toFixed(3)); }; root.onclick = e => { if (e.target === root || e.target.matches('.d-sh,.pic') || e.target.closest('.d-bg')) { Snd.play('click'); m.close(); } }; CardArt.grow(m); return m;
  },
  head: (o, right) => `<header><i class="d-el">${G.EL[o.el].n}</i><div class="d-nm"><small>${o.tt || ''}</small><h3 ${Pack.url('n_' + o.id) ? `class="im" style="--n:url('${Pack.url('n_' + o.id)}')"` : ''}><span>${o.n}</span></h3></div><div class="d-rt">${right}</div></header><p class="tg">${o.tag || ''}</p>`,
};
/* 角色详情。after 是改过东西以后关掉时要做的事；o.codex 是从图鉴里打开的：只看立绘、数值和技能，不能养成 */
async function Detail(id, after, o = {}) {
  const tok = ++DV._tok, cx = !!o.codex;
  await Promise.all([heroArt(id), ...['panels', 'names'].map(p => Pack.load(p).catch(() => { }))]);
  if (tok !== DV._tok) return;
  const h0 = G.HERO[id], d = Save.d, pg = App.scr[App.cur], raw = pg && pg.seq ? pg.seq() : [], list = raw.includes(id) ? raw : cx || !d.own[id] ? ORDER() : ORDER().filter(k => d.own[k]);   // 上一个、下一个：队伍页只在已拥有的里面换，图鉴里换全部
  const m = await DV.open({ id, r: h0.r, el: h0.el, n: h0.n, src: Pack.url('p_' + id) || Pack.url('c_' + id), h: h0, next: 1, dim: !d.own[id] }, tok);
  if (!m) return;
  const root = $('.dt', m), inf = $('.inf', m), bgBox = $('.d-bg', root), picBox = $('.pic', root), nxt = $('.nx-next', root), prv = $('.nx-prev', root);
  let cur = id, step = 0, used = 0, closed = 0;
  Bag.need().then(() => { if (!closed && m.isConnected && inf.dataset.tab === 'gear') paint(cur); });
  const paint = hid => {
    const h = G.HERO[hid], o = G.ROLE[h.role], own = d.own[hid] || 0, star = own || 1, lv = own ? Grow.lv(d, hid) : 1, s0 = Core.stat(hid, star, lv), gr = Gear.of(d, hid), s = { atk: Math.round(s0.atk * (1 + gr.atk)), hp: Math.round(s0.hp * (1 + gr.hp)), spd: s0.spd }, g = Grow.mul(lv) * 1.15, mx = { atk: 270 * g, hp: 3000 * g, spd: 130 }, K = [h.a, ...h.sk], up = k => s[k] > s0[k] ? `<q class="gr-up">+${s[k] - s0[k]}</q>` : '', tab = own && !cx ? DV.tab : 'skill', on = d.team.includes(hid), dot = { gear: Gear.hint(d, hid), up: own && (Grow.can(d, hid) || Grow.most(d, hid) > 0) }; inf.dataset.tab = tab; const TB = [['gear', '装备'], ['up', '突破'], ['skill', '技能']];
    inf.innerHTML = DV.head({ id: hid, el: h.el, n: h.n, tt: h.tt, tag: h.tag }, `<span class="rl">${ic(h.role)}${o.n}型</span>${own ? stars(own) : '<em class="no">未获得</em>'}`) +
      `<div class="bars">${DV.stat('atk', 'atk', '攻击' + up('atk'), s.atk, s.atk / mx.atk * 100)}${DV.stat('hp', 'hp', '生命' + up('hp'), s.hp, s.hp / mx.hp * 100)}${DV.stat('spd', 'spd', '速度', s.spd, s.spd / mx.spd * 100)}</div>${BondUI.row(hid, own && !cx ? `<button class="btn ${on ? 'w' : ''} sq-go" data-sq>${on ? '下场' : '上场'}</button>` : '')}
      ${cx ? '' : `<nav class="gr-tb">${TB.map(([k, n]) => `<button data-tab="${k}" class="${tab === k ? 'gr-sel' : ''}" ${own || k === 'skill' ? '' : 'disabled'}>${n}${dot[k] ? '<u class="gr-dot"></u>' : ''}${own || k === 'skill' ? '' : '<small>获得后开放</small>'}</button>`).join('')}</nav>`}` + (tab === 'gear' ? Bag.tabGear(hid) : tab === 'up' ? Bag.tabBreak(hid) : `<p class="ro">${h.ro || o.d}。</p>
      <ul class="n${K.length + (h.pas ? 2 : 1)}">${DV.skill(h.a, h.a.heal ? '普通治疗' : h.a.t === 'ace' ? '普通辅助' : '普通攻击', s.atk, 'nor')}${h.sk.map(x => DV.skill(x, `冷却 ${x.cd} 回合`, s.atk, 'act')).join('')}${h.pas ? DV.skill(h.pas, '被动', s.atk, 'pas', pasDesc(h.pas, s.atk)) : ''}${DV.skill(h.ult, '大招 · 能量满时可放', s.atk, 'ult')}</ul>`);
    BondUI.wire(inf); const again = () => { const y = inf.scrollTop; paint(hid); inf.scrollTop = y; inf.classList.add('still'); }; const sq = $('[data-sq]', inf); if (sq) sq.onclick = () => App.scr.team.go(hid, () => { used = 1; App.toast(d.team.includes(hid) ? `${h.n}上场了` : `${h.n}下场了`); again(); }); $$('[data-tab]', inf).forEach(b => b.onclick = () => { if (DV.tab === b.dataset.tab && tab === DV.tab) return; Snd.play('click'); DV.tab = b.dataset.tab; again(); inf.scrollTop = 0; DV.fit(inf); });
    $$('.gr-sl [data-p]', inf).forEach(b => b.onclick = () => Bag.pick(hid, +b.dataset.p, () => { used = 1; again(); }));
    const au = $('[data-auto]', inf), bg = $('[data-bag]', inf), bk = $('[data-brk]', inf); if (au) au.onclick = () => { if (Gear.auto(d, hid)) { used = 1; Save.put(); Snd.play('buff', { vol: .8 }); again(); } }; if (bg) bg.onclick = () => { Snd.play('click'); m.close(); if (App.cur === 'team') App.scr.team.show('bag'); else App.go('team', { tab: 'bag' }); };
    if (bk) bk.onclick = () => { if (!Grow.through(d, hid)) return; used = 1; Save.put(); Snd.play('g_gold'); App.toast(`${h.n}突破成功，等级上限 ${Grow.cap(d, hid)}`); again(); const b = $('.gr-br', inf); if (b) b.classList.add('gr-pop'); };
    $$('[data-u]', inf).forEach(b => b.onclick = () => { const r = Grow.raise(d, hid, +b.dataset.u); if (!r) { Snd.play('deny'); return; } used = 1; Save.put(); Snd.play('buff', { vol: .8 }); const y = inf.scrollTop; paint(hid); inf.scrollTop = y; inf.classList.add('still'); $('.lvb', inf).classList.add('pop'); });
  };
  // 立绘下方的一句话：满级的说满级或日常，其他的说初见或日常
  const voice = hid => { const L = G.SAY[hid]; Voice.stop(); if (!L) return; const q = el('<q class="vb-dt"></q>'), k = Math.random() < .5 ? 7 : d.own[hid] && Grow.lv(d, hid) >= G.LV.max ? 6 : 0; q.textContent = L[k]; picBox.appendChild(q); Voice.say(hid, Voice.AT[k]); };
  // 原地切换到上一个（-1）或下一个（1）角色：等新素材解码完再替换内容，不关弹窗、不闪黑，连点时只落最后一次
  const go = async dir => {
    if (closed || !m.isConnected || list.length <= 1) return;
    const hid = list[(list.indexOf(cur) + dir + list.length) % list.length];
    cur = hid;
    const my = ++step;
    Snd.play('click');
    await Promise.all([heroArt(hid), ...['panels', 'names'].map(p => Pack.load(p).catch(() => { }))]);
    if (my !== step || closed || !m.isConnected) return;
    const h = G.HERO[hid], el = G.EL[h.el], bg = Pack.url('b_' + hid), src = Pack.url('p_' + hid) || Pack.url('c_' + hid), pl = bg ? `url("${bg}")` : await DV.blur(src);
    await warm([bg, Pack.url('c_' + hid) || src, Pack.url('dp_' + h.r), Pack.url('cf_' + h.r), Pack.url('n_' + hid)]);
    if (my !== step || closed || !m.isConnected) return;
    root.className = `dt r-${h.r} ${bg ? 'sc' : 'nosc'} ${App.W < 1560 ? 'nar' : ''} ${d.own[hid] ? '' : 'nx-dim'} nx-has nx-sw`;
    root.style.setProperty('--a', el.c);
    root.style.setProperty('--b', el.d);
    root.style.setProperty('--pl', pl.replace(/"/g, "'"));
    root.style.setProperty('--dp', `url('${Pack.url('dp_' + h.r)}')`);
    const oldFx = $('.d-fx', bgBox); if (oldFx) oldFx.remove();
    const fx = DV.drift(hid); if (fx) bgBox.insertAdjacentHTML('beforeend', fx);
    picBox.innerHTML = DV.card(h.r, hid, h.n, src, h);
    CardArt.grow(m); voice(hid);
    inf.classList.add('still');
    paint(hid);
    inf.scrollTop = 0;
    DV.fit(inf);
  };
  voice(id); [[prv, -1], [nxt, 1]].forEach(([b, dir]) => { if (b) { b.disabled = list.length <= 1; b.onclick = () => go(dir); } });
  const onKey = e => {
    if (!m.isConnected) { removeEventListener('keydown', onKey); return; }
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!dir || closed) return;
    const ms = $$('#over .modal:not(.bye)');
    if (ms[ms.length - 1] !== m) return;
    e.preventDefault();
    go(dir);
  };
  addEventListener('keydown', onKey);
  paint(id); DV.fit(inf); m.onclose = () => { if (closed) return; closed = 1; Voice.stop(); removeEventListener('keydown', onKey); if (used && after) after(); }; return m;
}
/* 怪物详情：数值按图鉴原始值显示，写明被哪些属性克制、在哪些关卡出现 */
async function FoeDetail(id) {
  const tok = ++DV._tok;
  await Promise.all(['foes2', 'm_' + id, 'battle', 'panels', 'names'].map(p => Pack.load(p).catch(() => { })));
  if (tok !== DV._tok) return;
  const f = G.FOE[id], weak = Object.keys(G.EL).filter(e => (G.BEAT[e] || '').includes(f.el)), at = [...new Set(G.STAGE.filter(s => s.w.flat().includes(id)).map(s => s.th))].sort((a, b) => a - b).map(h => G.STAGE[h].n), mx = { hp: 11000, atk: 140, spd: 130 }, m = await DV.open({ id, r: f.r, el: f.el, n: f.n, src: foePic(id) }, tok);
  if (!m) return;
  $('.inf', m).innerHTML = DV.head({ id, el: f.el, n: f.n, tt: f.cls, tag: f.tt }, `<span class="rl">${G.RAR[f.r].n}</span>`) + `<div class="bars">${DV.stat('hp', 'hp', '生命', f.hp, f.hp / mx.hp * 100)}${DV.stat('atk', 'atk', '攻击', f.atk, f.atk / mx.atk * 100)}${DV.stat('spd', 'spd', '速度', f.spd, f.spd / mx.spd * 100)}</div><p class="ro">${weak.length ? '怕 ' + weak.map(e => elm(e)).join('') : '没有克制它的属性'}${at.length ? '　出没：' + at.join('、') : ''}</p>${f.boss ? `<div class="d-bos">${bossDesc(f).map(([n, d]) => `<p><b>${n}</b>${d}</p>`).join('')}</div>` : ''}<ul class="n${f.sk.length + 1}">${DV.skill(f.a, '普通攻击', f.atk, 'nor')}${f.sk.map(x => DV.skill(x, x.x2 ? '每回合第二次行动' : `冷却 ${x.cd} 回合${x.ult ? ' · 大招' : ''}`, f.atk, 'act')).join('')}</ul>`; DV.fit($('.inf', m));
}
/* 队伍页：上面是上场的五个位置，下面是全部已有角色，标签换到「装备背包」看装备。样式在 css/squad.css，类名以 sq- 开头。
   整页是一个上下滑的盒子 .sq-pg：五个位置跟着内容滑走，滑过去以后顶上换成一排小头像 .sq-mini，羁绊和筛选那一行一直贴在它下面。
   上场有三种办法：点卡片角上的「＋」、按住卡片拖到上面、在详情里点「上场」。手指要先按住不动一会儿才算拖，直接划就是上下滑，两样不会混 */
App.scr.team = {
  need: ['cast', 'cast2'],
  enter(r, o) {
    Snd.music('home');
    this.r = r; this.pick = null; this.min = 0; this.bk = this.home(o); const tab = o.tab === 'bag' || this.start === 'bag' ? 'bag' : 'hero'; this.start = '';
    r.innerHTML = topbar('队伍') + `<div class="seg sq-tab"><button data-tab="hero">角色</button><button data-tab="bag">装备背包</button></div><div class="tl"><button class="btn w" data-a>一键最强</button><button class="btn w" data-e>一键穿戴</button><button class="btn" data-g>出战</button></div>
      <div class="sq-pg"><section class="sq-top"><div class="sq-ps"><small>队伍战力</small><b></b></div><div class="sq-seats"></div><div class="sq-hint"></div></section>
      <section class="sq-lib"><header class="sq-hd fl-row"><b>我的角色</b><small></small><nav class="fl-bar"><button class="fl-b on" data-m="all">全部</button>${Sift.html()}</nav></header><div class="sq-bag"></div></section></div><div class="sq-mini" aria-hidden="true"></div><div class="gr-pg" hidden></div>`;
    wire(r); Stage.clear(); Clock_reset(); Stage.setBg('bg_home', .4); Fx.ambient('petals'); $('.top .back', r).onclick = () => App.go(this.bk.p, this.bk.o);
    $('[data-a]', r).onclick = () => { Snd.play('buff', { vol: .6 }); this.pick = null; Save.d.team = Core.best(Save.d); Save.put(); this.draw(); };
    $('[data-g]', r).onclick = () => this.bk.p === 'map' ? App.go('map', this.bk.o) : App.go('map');
    $('[data-e]', r).onclick = () => { const n = Gear.team(Save.d); if (n) { Save.put(); Snd.play('buff', { vol: .8 }); App.toast(`给 ${n} 名队员换上了更好的装备`); this.draw(); if (this.tab === 'bag') Bag.page($('.gr-pg', r)); } else { Snd.play('click'); App.toast(Gear.list(Save.d).length ? '全队已经穿着最合适的装备' : '还没有装备，打关卡有几率掉落'); } };
    const sift = Sift.bind($('.fl-bar', r), this.q = Sift.none(), () => this.list(1)), pg = $('.sq-pg', r); sift.sync(Object.values(G.HERO)); $('[data-m=all]', r).onclick = () => { Snd.play('click'); sift.clear(); this.list(1); };
    pg.addEventListener('scroll', () => this.roll(), { passive: true }); const off = this.grab(pg); this._off = () => { sift.off(); off(); }; $$('.sq-tab button', r).forEach(b => b.onclick = () => { if (b.dataset.tab === this.tab) return; Snd.play('click'); this.show(b.dataset.tab); }); this.draw(); this.show(tab); this.fit();
  },
  /* 返回去哪：从哪一页来就回哪一页。选关页要回到原来那张地图、那一关；刚打完一场过来换阵容，也回到那一关 */
  home(o) {
    const f = App.from, M = App.scr.map; if (o.back) return { p: o.back, o: {} }; if (f === 'team' && this.bk) return this.bk; if (f === 'map') return { p: 'map', o: { at: M.mem } };
    if (f === 'fight') { const b = App.scr.fight.b, i = b ? G.STAGE.indexOf(b.S) : -1, s = G.STAGE[i]; return i < 0 ? { p: 'home', o: {} } : { p: 'map', o: { at: { tier: s.endless ? Save.d.tier : b.tier, sel: M.isle(i), no: s.no || 1, trail: !s.endless } } }; }
    return { p: f && f !== 'gacha' && App.scr[f] ? f : 'home', o: {} };
  },
  // 换标签：角色、装备背包
  show(t) { const r = this.r, g = $('.gr-pg', r), bag = t === 'bag'; this.tab = t; $$('.sq-tab button', r).forEach(b => b.classList.toggle('on', b.dataset.tab === t)); r.classList.toggle('sq-bagon', bag); $('.sq-pg', r).hidden = bag; g.hidden = !bag; if (bag) Bag.page(g); else { g.innerHTML = ''; this.draw(); } this.roll(); },
  // 滑过五个位置以后，换成一排小头像
  roll() { const r = this.r; if (!r) return; const p = $('.sq-pg', r), m = $('.sq-mini', r), v = this.tab !== 'bag' && p.scrollTop >= $('.sq-top', r).offsetHeight - m.offsetHeight - 24 * App.z ? 1 : 0; if (v === this.min) return; this.min = v; r.classList.toggle('sq-min', !!v); m.setAttribute('aria-hidden', String(!v)); },
  // 角色详情里的上一个、下一个：只在已拥有的里面换；选了筛选条件就只在结果里换
  seq() { return ORDER().filter(k => Save.d.own[k] && Sift.ok(this.q, G.HERO[k])); },
  /* ---------- 上场、下场、换人 ---------- */
  full: () => Save.d.team.length >= 5,
  save(s) { this.pick = null; Save.put(); Snd.play(s || 'pop'); if (App.cur === 'team' && this.r) this.draw(); else if (App.cur === 'map' && App.scr.map.info) App.scr.map.info(); },
  add(k) { const T = Save.d.team; if (T.includes(k) || this.full()) return false; T.push(k); this.save(); return true; },
  drop(k) { const T = Save.d.team, i = T.indexOf(k); if (i < 0) return false; if (T.length === 1) { Snd.play('deny'); App.toast('至少留一名角色'); return false; } T.splice(i, 1); this.save('draw'); return true; },
  swap(k, x) { const T = Save.d.team, i = T.indexOf(x); if (i < 0 || T.includes(k)) return false; T[i] = k; this.save(); return true; },
  // 点「＋」：有空位就上场；队伍满了先记下来，再点上面一名队员换下
  plus(k) { const T = Save.d.team; if (T.includes(k)) this.drop(k); else if (!this.add(k)) { this.pick = this.pick === k ? null : k; Snd.play('click'); this.draw(); } },
  // 队伍满了，选换下谁。角色详情里用
  who(k, done) {
    const h = G.HERO[k], m = App.modal(`<h3>队伍满了，换下谁？</h3><div class="sq-who">${Save.d.team.map(i => `<div data-x0="${i}">${card(i)}</div>`).join('')}</div><p class="lt-tip">点一名队员，换成${h.n}</p><div class="bt"><button class="btn w" data-x>不换了</button></div>`, 'sq-wm'); $$('[data-x0]', m).forEach(b => b.onclick = () => { m.close(); if (this.swap(k, b.dataset.x0)) done(); }); return m;
  },
  go(k, done) { if (Save.d.team.includes(k)) { if (this.drop(k)) done(); } else if (this.add(k)) done(); else { Snd.play('click'); this.who(k, done); } },
  /* ---------- 画面 ---------- */
  hint() {
    const d = Save.d, T = d.team, P = this.pick, c = k => T.filter(i => G.HERO[i].role === k).length, more = Object.keys(d.own).length > T.length, n = 5 - T.length;
    if (P) return `队伍满了。点上面一名队员，换成<b>${G.HERO[P].n}</b>`; if (!T.some(k => { const h = G.HERO[k]; return h.pas || [h.a, ...h.sk, h.ult].some(s => s.m); })) return '队里没有能攻击敌人的角色，再选一名攻击型吧';
    return n ? more ? `还能上 ${n} 人：点「＋」，或按住角色拖上来` : `还空着 ${n} 个位置，去招募新伙伴吧` : !c('heal') ? '队里没有恢复型角色，长时间的战斗会很吃力' : !c('def') ? '队里没有防御型角色，后排容易被打到' : Object.keys(G.ROLE).filter(c).map(k => `${G.ROLE[k].n} ${c(k)}`).join(' · ') + '，阵容均衡';
  },
  draw() {
    const d = Save.d, T = d.team, r = this.r, P = this.pick; if (!r || !$('.sq-seats', r)) return; const L = [...T.filter(k => G.HERO[k].row === 1), ...T.filter(k => G.HERO[k].row === 0)], more = Object.keys(d.own).length > T.length, pw = Core.team(d), h = this.hint();
    $('.sq-ps b', r).textContent = pw; $('.sq-hint', r).innerHTML = h; $('.sq-seats', r).innerHTML = L.map(k => `<div class="sq-seat ${G.HERO[k].row ? '' : 'sq-f'}" data-s="${k}">${card(k, { x: P ? '<q class="sw">换下</q>' : `<button class="sq-ad sq-rm" data-id="${k}" aria-label="${G.HERO[k].n}下场"></button>` })}<small>${G.HERO[k].row ? '后排' : '前排'}</small></div>`).join('') + '<button class="sq-seat sq-no" data-s="" aria-label="空位"><span><b>＋</b>空位</span></button>'.repeat(5 - T.length);
    $('.sq-mini', r).innerHTML = `<span class="sq-mp"><small>战力</small><b>${pw}</b></span><div>${L.map(k => `<button class="sq-av r-${G.HERO[k].r}" data-s="${k}" aria-label="${G.HERO[k].n}"><img src="${Pack.url('f_' + k)}" alt="" draggable="false"><i>${Grow.lv(d, k)}</i></button>`).join('')}${'<button class="sq-av sq-no" data-s="" aria-label="空位">＋</button>'.repeat(5 - T.length)}</div><p>${P ? `点一名队员，换成<b>${G.HERO[P].n}</b>` : T.length < 5 ? `上场 ${T.length} / 5` : '按住角色，拖到头像上换人'}</p>`; r.classList.toggle('sq-pk', !!P);
    const tap = k => { if (this.held()) return; if (P) { this.swap(P, k); return; } Snd.play('click'); this.open(k); }, no = () => { if (more) { Snd.play('click'); App.toast('点下面角色的「＋」，或按住拖上来'); } else App.go('gacha'); };
    $$('.sq-seat .card', r).forEach(x => x.onclick = () => tap(x.dataset.id)); $$('.sq-av:not(.sq-no)', r).forEach(x => x.onclick = () => tap(x.dataset.s)); $$('.sq-no', r).forEach(x => x.onclick = no); $$('.sq-rm', r).forEach(x => x.onclick = e => { e.stopPropagation(); if (!this.held()) this.drop(x.dataset.id); }); this.list(); if (window.BondUI) BondUI.bar(r);
  },
  open(k) { Detail(k, () => { if (App.cur === 'team') this.draw(); }); },
  list(top) {
    const d = Save.d, T = d.team, r = this.r, q = this.q, on = Sift.any(q), g = $('.sq-bag', r), all = ORDER().filter(k => d.own[k]), L = all.filter(k => Sift.ok(q, G.HERO[k])); $('[data-m=all]', r).classList.toggle('on', !on); $('.sq-hd>small', r).textContent = !on ? `${all.length} 名` : `${L.length} / ${all.length} 名`;
    g.innerHTML = L.map(k => { const i = T.includes(k); return card(k, { cls: (i ? 'in' : '') + (this.pick === k ? ' sq-sel' : ''), x: `${Grow.can(d, k) ? '<u class="gr-dot"></u>' : ''}<button class="sq-ad ${i ? 'sq-rm' : ''}" data-id="${k}" aria-label="${G.HERO[k].n}${i ? '下场' : '上场'}"></button>` }); }).join('') || `<p class="fl-nil">${Object.values(G.HERO).some(h => Sift.ok(q, h)) ? '还没有这一类角色，去招募看看吧' : '没有符合的角色，换个条件试试'}</p>`;
    $$('.card', g).forEach(x => x.onclick = () => { if (this.held()) return; Snd.play('click'); this.open(x.dataset.id); }); $$('.sq-ad', g).forEach(x => x.onclick = e => { e.stopPropagation(); if (!this.held()) this.plus(x.dataset.id); }); if (top) { const p = $('.sq-pg', r), y = $('.sq-top', r).offsetHeight - $('.sq-mini', r).offsetHeight; if (p.scrollTop > y) p.scrollTop = y; }
  },
  /* ---------- 按住拖动 ----------
     手指：按住 0.26 秒不动，卡片浮起来，这时才能拖；没浮起来之前移动就是上下滑。鼠标：按住卡片一拖就起来；按住空白处拖是上下滑 */
  held() { return performance.now() - (this.nc || -1e9) < 350; },
  grab(pg) {
    let g = null; const r = this.r, spots = () => $$(this.min ? '.sq-mini .sq-av' : '.sq-seat', r), hot = e => $$('.sq-hot', r).forEach(x => x !== e && x.classList.remove('sq-hot')) || e && e.classList.add('sq-hot');
    const end = () => { if (!g) return; clearTimeout(g.t); if (g.gh) g.gh.remove(); if (g.c) g.c.classList.remove('sq-up'); pg.classList.remove('sq-pull'); r.classList.remove('sq-dg'); hot(null); g = null; };
    const put = e => { const [x, y] = App.pt(e); g.gh.style.transform = `translate(${(x * App.z).toFixed(1)}px,${(y * App.z).toFixed(1)}px) translate(-50%,-62%) rotate(-3deg)`; let b = null, m = 1e9; for (const s of spots()) { const q = s.getBoundingClientRect(), [a, c] = App.pt({ clientX: q.left + q.width / 2, clientY: q.top + q.height / 2 }), w = (App.rot ? q.height : q.width) / App.S, h = (App.rot ? q.width : q.height) / App.S, dx = Math.abs(x - a), dy = Math.abs(y - c); if (dx < w / 2 + 34 && dy < h / 2 + 40 && dx < m) { m = dx; b = s; } } g.to = b; hot(b && !(g.seat && b.dataset.s) && !Save.d.team.includes(g.k) ? b : null); };
    const lift = e => { if (!g || g.on) return; g.on = 1; this.pick = null; Snd.play('draw', { vol: .7 }); try { if (!g.m && navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(12); } catch (x) { } if (!this.min && pg.scrollTop > 2) pg.scrollTop = 0; g.gh = el(`<div class="sq-gh">${card(g.k)}</div>`); r.appendChild(g.gh); g.c.classList.add('sq-up'); r.classList.add('sq-dg'); put(e || g.e); };
    const down = e => { if (e.button || g || this.tab === 'bag' || e.target.closest('.sq-ad,.fl-bar,.bd-bar,.te-b')) return; const c = e.target.closest('.card[data-id]'), [x, y] = App.pt(e), m = e.pointerType === 'mouse'; if (!c) { if (m && e.offsetX < pg.clientWidth) g = { id: e.pointerId, m, y, s: pg.scrollTop }; return; } g = { id: e.pointerId, k: c.dataset.id, c, x, y, m, e: { clientX: e.clientX, clientY: e.clientY }, seat: !!c.closest('.sq-seats') }; if (!m) g.t = setTimeout(() => lift(), 260); };
    const move = e => { if (!g || e.pointerId !== g.id) return; if (g.m && !(e.buttons & 1)) { end(); return; } const [x, y] = App.pt(e); if (!g.c) { if (Math.abs(y - g.y) > 6) pg.classList.add('sq-pull'); pg.scrollTop = g.s - (y - g.y) * App.z; return; } if (!g.on) { if (Math.hypot(x - g.x, y - g.y) > (g.m ? 9 : 12)) g.m ? lift(e) : end(); else g.e = { clientX: e.clientX, clientY: e.clientY }; return; } put(e); };
    const up = e => { if (!g || e.pointerId !== g.id) return; const q = g; if (q.on) { this.nc = performance.now(); const s = q.to, T = Save.d.team; end(); if (T.includes(q.k)) { if (q.seat && !s) this.drop(q.k); else if (!q.seat && s) App.toast(`${G.HERO[q.k].n}已经在队里了`); } else if (s) { if (s.dataset.s) this.swap(q.k, s.dataset.s); else this.add(q.k); } else Snd.play('deny', { vol: .4 }); return; } end(); };
    const hold = e => { if (g && g.on) { if (e.cancelable) e.preventDefault(); e.stopPropagation(); } }, stop = e => { if (g && e.pointerId === g.id) end(); };
    pg.addEventListener('pointerdown', down); pg.addEventListener('touchmove', hold, { passive: false }); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', stop); return () => { end(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', stop); };
  },
  fit() { if (!this.r) return; this.r.classList.toggle('sq-nar', App.W < 1560); this.roll(); }, leave() { this.pick = null; if (this._off) this._off(); this._off = null; this.r = null; },
};
// 旧的「角色」页并进来了：App.go('roster') 直接去队伍页
App.scr.roster = App.scr.team; { const go = App.go; App.go = function (n, o) { return go.call(this, n === 'roster' ? 'team' : n, o); }; }
/* 关卡：十个主题，每个主题三十关，普通、困难、噩梦三档。成绩的键见 stages.js 的 G.KEY。
   打通一个主题的第一关就能去下一个主题，后面的关按顺序解锁；老存档打过更远的关，中间新填进来的关也都开着；每档打通 5-1 后开放下一档。老存档已经打开的主题和难度都还开着 */
const Road = {
  last: G.STAGE.findIndex(s => s.endless) - 1,
  star(t, i) { return Save.d.best[G.KEY(t, i)] || 0; },
  open(t) { return !t || !!this.star(t - 1, G.GATE); },
  // 打这一关之前要先打通哪一关；第一关没有
  pre(i) { const s = G.STAGE[i]; return s.endless ? 1 : s.no > 1 ? G.AT(s.th, s.no - 1) : i ? i - 1 : null; },
  ok(t, i) { const s = G.STAGE[i], p = this.pre(i); if (s.endless) return !!this.star(0, 1); if (!this.open(t)) return false; if (p === null || this.star(t, p)) return true; if (s.no > 1) for (let k = s.no; k <= G.PER; k++) if (this.star(t, G.AT(s.th, k))) return true; return false; },
  get seq() { return this.sq || (this.sq = Array.from({ length: (this.last + 1) * G.PER }, (_, n) => G.AT(Math.floor(n / G.PER), n % G.PER + 1))); },
  // 接着打哪一关：从打到最远的那一关往后找；后面都打完了，再回头补漏掉的
  next() { const S = this.seq, L = []; for (let t = 0; t < G.TIER.length; t++) for (const i of S) L.push([t, i]); let far = -1; L.forEach(([t, i], n) => { if (this.star(t, i)) far = n; }); const no = ([t, i]) => !this.star(t, i) && this.ok(t, i); return L.slice(far + 1).find(no) || L.find(no) || [0, this.last + 1]; },
  after(t, i) { const n = this.seq.indexOf(i) + 1; return n < this.seq.length ? [t, this.seq[n]] : t + 1 < G.TIER.length ? [t + 1, 0] : null; },
  /* 走进一个主题时该打第几关：首页写的那一关在这个主题里，就和首页一样；不在的话，从打到最远的那一关往后找，后面都打完了再回头补漏掉的。全打过了是 0。
     老存档中间有新填进来的关没打，所以不能只找第一关没打过的 */
  at(t, th) { const [nt, nx] = this.next(), s = G.STAGE[nx]; if (nt === t && !s.endless && s.th === th) return s.no; let far = 0, gap = 0; for (let k = 1; k <= G.PER; k++) if (this.star(t, G.AT(th, k))) far = k; else gap = gap || k; return far < G.PER ? far + 1 : gap; },
  // 一个主题里打通了几关
  won(t, th) { let n = 0; for (let k = 1; k <= G.PER; k++) if (this.star(t, G.AT(th, k))) n++; return n; },
  // 一个主题里拿了多少颗星
  sum(t, th) { let n = 0; for (let k = 1; k <= G.PER; k++) n += this.star(t, G.AT(th, k)); return n; },
};
