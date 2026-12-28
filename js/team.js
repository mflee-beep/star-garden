/* 角色图鉴、角色详情和升级、编队、关卡进度。选择关卡的页面在 map.js */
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
async function Detail(id, after) {
  const tok = ++DV._tok;
  await Promise.all([heroArt(id), ...['panels', 'names'].map(p => Pack.load(p).catch(() => { }))]);
  if (tok !== DV._tok) return;
  const h0 = G.HERO[id], d = Save.d, raw = App.cur === 'roster' && App.scr.roster.seq ? App.scr.roster.seq() : ORDER(), list = raw.includes(id) ? raw : ORDER();
  const m = await DV.open({ id, r: h0.r, el: h0.el, n: h0.n, src: Pack.url('p_' + id) || Pack.url('c_' + id), h: h0, next: 1, dim: !d.own[id] }, tok);
  if (!m) return;
  const root = $('.dt', m), inf = $('.inf', m), bgBox = $('.d-bg', root), picBox = $('.pic', root), nxt = $('.nx-next', root), prv = $('.nx-prev', root);
  let cur = id, step = 0, used = 0, closed = 0;
  Bag.need().then(() => { if (!closed && m.isConnected && inf.dataset.tab === 'gear') paint(cur); });
  const paint = hid => {
    const h = G.HERO[hid], o = G.ROLE[h.role], own = d.own[hid] || 0, star = own || 1, lv = own ? Grow.lv(d, hid) : 1, s0 = Core.stat(hid, star, lv), gr = Gear.of(d, hid), s = { atk: Math.round(s0.atk * (1 + gr.atk)), hp: Math.round(s0.hp * (1 + gr.hp)), spd: s0.spd }, g = Grow.mul(lv) * 1.15, mx = { atk: 270 * g, hp: 3000 * g, spd: 130 }, K = [h.a, ...h.sk], up = k => s[k] > s0[k] ? `<q class="gr-up">+${s[k] - s0[k]}</q>` : '', tab = own ? DV.tab : 'skill', dot = { gear: Gear.hint(d, hid), up: own && (Grow.can(d, hid) || Grow.most(d, hid) > 0) }; inf.dataset.tab = tab; const TB = [['gear', '装备'], ['up', '突破'], ['skill', '技能']];
    inf.innerHTML = DV.head({ id: hid, el: h.el, n: h.n, tt: h.tt, tag: h.tag }, `<span class="rl">${ic(h.role)}${o.n}型</span>${own ? stars(own) : '<em class="no">未获得</em>'}`) +
      `<div class="bars">${DV.stat('atk', 'atk', '攻击' + up('atk'), s.atk, s.atk / mx.atk * 100)}${DV.stat('hp', 'hp', '生命' + up('hp'), s.hp, s.hp / mx.hp * 100)}${DV.stat('spd', 'spd', '速度', s.spd, s.spd / mx.spd * 100)}</div>${window.BondUI ? BondUI.row(hid) : ''}
      <nav class="gr-tb">${TB.map(([k, n]) => `<button data-tab="${k}" class="${tab === k ? 'gr-sel' : ''}" ${own || k === 'skill' ? '' : 'disabled'}>${n}${dot[k] ? '<u class="gr-dot"></u>' : ''}${own || k === 'skill' ? '' : '<small>获得后开放</small>'}</button>`).join('')}</nav>` + (tab === 'gear' ? Bag.tabGear(hid) : tab === 'up' ? Bag.tabBreak(hid) : `<p class="ro">${h.ro || o.d}。</p>
      <ul class="n${K.length + (h.pas ? 2 : 1)}">${DV.skill(h.a, h.a.heal ? '普通治疗' : h.a.t === 'ace' ? '普通辅助' : '普通攻击', s.atk, 'nor')}${h.sk.map(x => DV.skill(x, `冷却 ${x.cd} 回合`, s.atk, 'act')).join('')}${h.pas ? DV.skill(h.pas, '被动', s.atk, 'pas', pasDesc(h.pas, s.atk)) : ''}${DV.skill(h.ult, '大招 · 能量满时可放', s.atk, 'ult')}</ul>`);
    if (window.BondUI) BondUI.wire(inf); const again = () => { const y = inf.scrollTop; paint(hid); inf.scrollTop = y; inf.classList.add('still'); }; $$('[data-tab]', inf).forEach(b => b.onclick = () => { if (DV.tab === b.dataset.tab && tab === DV.tab) return; Snd.play('click'); DV.tab = b.dataset.tab; again(); inf.scrollTop = 0; DV.fit(inf); });
    $$('.gr-sl [data-p]', inf).forEach(b => b.onclick = () => Bag.pick(hid, +b.dataset.p, () => { used = 1; again(); }));
    const au = $('[data-auto]', inf), bg = $('[data-bag]', inf), bk = $('[data-brk]', inf); if (au) au.onclick = () => { if (Gear.auto(d, hid)) { used = 1; Save.put(); Snd.play('buff', { vol: .8 }); again(); } }; if (bg) bg.onclick = () => { Snd.play('click'); m.close(); App.scr.roster.start = 'bag'; App.go('roster'); };
    if (bk) bk.onclick = () => { if (!Grow.through(d, hid)) return; used = 1; Save.put(); Snd.play('g_gold'); App.toast(`${h.n}突破成功，等级上限 ${Grow.cap(d, hid)}`); again(); const b = $('.gr-br', inf); if (b) b.classList.add('gr-pop'); };
    $$('[data-u]', inf).forEach(b => b.onclick = () => { const r = Grow.raise(d, hid, +b.dataset.u); if (!r) { Snd.play('deny'); return; } used = 1; Save.put(); Snd.play('buff', { vol: .8 }); const y = inf.scrollTop; paint(hid); inf.scrollTop = y; inf.classList.add('still'); $('.lvb', inf).classList.add('pop'); });
  };
  // 立绘下方的一句话：满级的说满级或日常，其他的说初见或日常
  const voice = hid => { const L = G.SAY[hid]; if (!L) return; const q = el('<q class="vb-dt"></q>'); q.textContent = L[Math.random() < .5 ? 7 : d.own[hid] && Grow.lv(d, hid) >= G.LV.max ? 6 : 0]; picBox.appendChild(q); };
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
  paint(id); DV.fit(inf); m.onclose = () => { if (closed) return; closed = 1; removeEventListener('keydown', onKey); if (used && after) after(); }; return m;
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
App.scr.roster = {
  need: ['cast', 'cast2'],
  enter(r) {
    const EN = { red: 0, gold: 1, purple: 2, blue: 3 };
    r.innerHTML = topbar('角色') + `<div class="seg"><button class="on">角色</button><button>装备</button><button>怪物</button></div><div class="tabs fl-bar">
      <button class="fl-b on" data-m="own">拥有</button>
      <button class="fl-b" data-m="all">全部</button>
      ${Sift.html()}
    </div><div class="grid"></div><div class="gr-pg" hidden></div>`;
    wire(r); Stage.clear(); Clock_reset(); Stage.setBg('bg_home', .4); Fx.ambient('petals');
    let foe = 0, mode = 'own'; const q = Sift.none(), sift = Sift.bind($('.fl-bar', r), q, () => { mode = 'all'; draw(); }); this._off = sift.off;
    const g = $('.grid', r), bOwn = $('[data-m=own]', r), bAll = $('[data-m=all]', r);
    const hc = i => { const h = G.HERO[i], n = Save.d.own[i] || 0; return bigcard({ id: i, r: h.r, img: Pack.url('f_' + i), pic: 1, n: h.n, el: G.EL[h.el].n, role: G.ROLE[h.role].n, tt: h.tt || '', mini: Pack.url('u_' + (h.un || i)), cls: n ? '' : 'lock', x: n ? `<u>Lv ${Grow.lv(Save.d, i)}</u>${stars(n)}` : '<u>未获得</u>' }); }, fc = i => { const f = G.FOE[i]; return bigcard({ id: i, r: f.r, img: foePic(i), pic: f.pic && Pack.get('m_' + i), n: f.n, el: G.EL[f.el].n, role: f.cls, tt: f.tt, mini: f.pic && Pack.get('m_' + i) ? Pack.url('e_' + f.img) : '' }); };
    // 供角色详情的「下一个角色」使用：选了星阶、定位或属性就只在筛选结果里换；选「拥有」则先看拥有再看未拥有
    this.seq = () => {
      const all = ORDER();
      if (Sift.any(q)) return all.filter(i => Sift.ok(q, G.HERO[i]));
      if (mode === 'own') { const d = Save.d; return [...all.filter(i => d.own[i]), ...all.filter(i => !d.own[i])]; }
      return all;
    };
    const syncBar = () => {
      bOwn.hidden = !!foe; bOwn.classList.toggle('on', !foe && mode === 'own' && !Sift.any(q)); bAll.classList.toggle('on', !Sift.any(q) && (!!foe || mode === 'all'));
      sift.sync(Object.values(foe ? G.FOE : G.HERO), foe ? ['role'] : []);
    };
    const draw = keep => {
      const y = g.scrollTop; syncBar();
      const L = foe
        ? Object.keys(G.FOE).sort((a, b) => EN[G.FOE[a].r] - EN[G.FOE[b].r]).filter(i => Sift.ok(q, G.FOE[i]))
        : (Sift.any(q) ? ORDER().filter(i => Sift.ok(q, G.HERO[i])) : mode === 'own' ? ORDER().filter(i => Save.d.own[i]) : ORDER());
      g.innerHTML = L.length ? L.map(foe ? fc : hc).join('') : `<p class="fl-nil">${foe ? '没有符合的怪物' : '没有符合的角色'}</p>`;
      $$('.card', g).forEach(c => c.onclick = () => { Snd.play('click'); foe ? FoeDetail(c.dataset.id) : Detail(c.dataset.id, () => draw(1)); });
      g.scrollTop = keep ? y : 0;
    };
    bOwn.onclick = () => { Snd.play('click'); mode = 'own'; sift.clear(); draw(); };
    bAll.onclick = () => { Snd.play('click'); mode = 'all'; sift.clear(); draw(); };
    draw();
    let at = 0; const seg = $$('.seg button', r); seg.forEach((b, i) => b.onclick = async () => { if (at === i) return; Snd.play('click'); const pg = $('.gr-pg', r); at = i; if (i === 1) { seg.forEach((x, j) => x.classList.toggle('on', j === 1)); g.hidden = $('.fl-bar', r).hidden = true; pg.hidden = false; $('.top h2', r).textContent = '装备'; r.classList.remove('foes'); Bag.page(pg); return; } pg.hidden = true; pg.innerHTML = ''; g.hidden = $('.fl-bar', r).hidden = false; i = i ? 1 : 0; if (i) await Promise.all(['battle', 'foes2', ...Object.keys(G.FOE).map(k => 'm_' + k)].map(p => Pack.load(p).catch(() => { }))); foe = i; sift.clear(); mode = i ? 'all' : 'own'; if (at !== (i ? 2 : 0)) return; seg.forEach((x, j) => x.classList.toggle('on', j === at)); r.classList.toggle('foes', !!i); $('.top h2', r).textContent = i ? '怪物图鉴' : '角色'; draw(); }); if (this.start === 'bag') { this.start = ''; seg[1].click(); }
  }, leave() { if (this._off) this._off(); this._off = this.seq = null; },
};
/* 编队：上面是上场的五人，下面是全部已有角色，可以按星阶、定位、属性筛选，和角色页用同一套下拉（js/filter.js），上下滚动 */
App.scr.team = {
  need: ['cast', 'cast2'],
  enter(r, o) {
    this.back = o.back || 'home'; this.pick = null;
    r.innerHTML = topbar('编队', this.back) + `<div class="seats"></div><div class="hint"></div><div class="tl"><button class="btn w" data-a>一键最强</button><button class="btn w" data-e>一键穿戴</button><button class="btn" data-g>去出战</button></div>
      <section class="lib"><header><b>全部角色</b><small></small><nav class="fl-bar"><button class="fl-b on" data-m="all">全部</button>${Sift.html()}</nav></header><div class="bag"></div></section>`;
    wire(r); this.r = r; Stage.clear(); Clock_reset(); Stage.setBg('bg_home', .4); Fx.ambient('petals');
    $('[data-a]', r).onclick = () => { Snd.play('buff', { vol: .6 }); this.pick = null; Save.d.team = Core.best(Save.d); Save.put(); this.draw(); }; $('[data-g]', r).onclick = () => App.go('map'); $('[data-e]', r).onclick = () => { const n = Gear.team(Save.d); if (n) { Save.put(); Snd.play('buff', { vol: .8 }); App.toast(`给 ${n} 名队员换上了更好的装备`); this.draw(); } else { Snd.play('click'); App.toast(Gear.list(Save.d).length ? '全队已经穿着最合适的装备' : '还没有装备，打关卡有几率掉落'); } };
    const sift = Sift.bind($('.fl-bar', r), this.q = Sift.none(), () => this.list(1)); this._off = sift.off; sift.sync(Object.values(G.HERO)); $('[data-m=all]', r).onclick = () => { Snd.play('click'); sift.clear(); this.list(1); }; this.grab($('.bag', r)); this.draw();
  },
  // 电脑上按住鼠标也能拖着列表走；滚轮、滚动条、手指滑动都可以用
  grab(g) {
    let y0 = null, s0 = 0; g.onpointerdown = e => { if (e.pointerType !== 'mouse' || e.button || e.offsetX > g.clientWidth) return; y0 = App.pt(e)[1]; s0 = g.scrollTop; };
    g.onpointermove = e => { if (y0 == null || !(e.buttons & 1)) { y0 = null; return; } const d = App.pt(e)[1] - y0; if (Math.abs(d) > 8 && !g.hasPointerCapture(e.pointerId)) { g.setPointerCapture(e.pointerId); g.classList.add('drag'); } if (g.classList.contains('drag')) g.scrollTop = s0 - d * App.z; };
    g.onpointerup = g.onpointercancel = () => { y0 = null; g.classList.remove('drag'); };
  },
  tap(k) {
    const T = Save.d.team, i = T.indexOf(k);
    if (this.pick && i >= 0 && this.pick !== k) { T[i] = this.pick; this.pick = null; Snd.play('pop'); }          // 队伍满时：先点要上场的，再点要换下的
    else if (i >= 0) { if (T.length === 1) { App.toast('至少留一名角色'); return; } T.splice(i, 1); this.pick = null; Snd.play('draw'); }
    else if (T.length >= 5) { this.pick = this.pick === k ? null : k; Snd.play('click'); this.draw(); return; }
    else { T.push(k); Snd.play('pop'); }
    Save.put(); this.draw();
  },
  draw() {
    const d = Save.d, T = d.team, r = this.r, P = this.pick, F = T.filter(k => G.HERO[k].row === 0), B = T.filter(k => G.HERO[k].row === 1), c = k => T.filter(i => G.HERO[i].role === k).length, more = Object.keys(d.own).length > T.length;
    $('.seats', r).innerHTML = `<div class="ps"><small>队伍战力</small><b>${Core.team(d)}</b></div>` + [...B, ...F].map(k => `<div class="seat ${G.HERO[k].row ? 'sb' : 'sf'}">${card(k, { x: P ? '<q class="sw">换下</q>' : '' })}<small>${G.HERO[k].row ? '后排' : '前排'}</small></div>`).join('') + Array.from({ length: 5 - T.length }, () => '<button class="seat no"><span><b>＋</b>空位</span></button>').join(''); $('.seats', r).classList.toggle('swp', !!P);
    $$('.seat.no', r).forEach(x => x.onclick = () => { if (more) { Snd.play('click'); App.toast('点下面的角色，就能上场'); } else App.go('gacha'); }); $('.hint', r).innerHTML = P ? `队伍满了。点上面一名队员，换成<b>${G.HERO[P].n}</b>；再点一次${G.HERO[P].n}取消` : !T.some(k => { const h = G.HERO[k]; return h.pas || [h.a, ...h.sk, h.ult].some(s => s.m); }) ? '队里没有能攻击敌人的角色，再选一名攻击型吧' : T.length < 5 ? (more ? `还能再选 ${5 - T.length} 人` : `还空着 ${5 - T.length} 个位置，去招募新伙伴吧`) : !c('heal') ? '队里没有恢复型角色，长时间的战斗会很吃力' : !c('def') ? '队里没有防御型角色，后排容易被打到' : Object.keys(G.ROLE).filter(c).map(k => `${G.ROLE[k].n} ${c(k)}`).join(' · ') + '，阵容均衡';
    $$('.seat .card', r).forEach(x => x.onclick = () => this.tap(x.dataset.id)); this.list(); if (window.BondUI) BondUI.bar(r);
  },
  list(top) {
    const d = Save.d, T = d.team, q = this.q, on = Sift.any(q), g = $('.bag', this.r), y = g.scrollTop, all = ORDER().filter(k => d.own[k]), L = all.filter(k => Sift.ok(q, G.HERO[k])); $('[data-m=all]', this.r).classList.toggle('on', !on);
    $('.lib small', this.r).textContent = !on ? `已有 ${all.length} 名` : `${L.length} / ${all.length} 名`; g.innerHTML = L.map(k => card(k, { cls: (T.includes(k) ? 'in' : '') + (this.pick === k ? ' pk' : '') })).join('') || `<p class="nil">${Object.values(G.HERO).some(h => Sift.ok(q, h)) ? '还没有这一类角色，去招募看看吧' : '没有符合的角色，换个条件试试'}</p>`; g.scrollTop = top ? 0 : y; $$('.card', g).forEach(x => x.onclick = () => this.tap(x.dataset.id));
  }, leave() { this.pick = null; if (this._off) this._off(); this._off = null; },
};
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
