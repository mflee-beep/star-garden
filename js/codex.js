/* 图鉴：角色、装备、怪物、羁绊四个标签，只用来看，不能养成。样式在 css/codex.css，类名以 cx- 开头。
   App.go('codex', { tab: 'hero' | 'gear' | 'foe' | 'bond' })。没得到过的角色和装备是灰色；怪物一直都看得到，方便查弱点。
   图看到哪里载入哪里：怪物的大图一只一个包，滑到了才下载 */
App.scr.codex = {
  need: ['cast', 'cast2'], tab: 'hero', q: -1, y: {},
  TABS: [['hero', '角色'], ['gear', '装备'], ['foe', '怪物'], ['bond', '羁绊']],
  RAR: { prism: 0, red: 1, gold: 2, purple: 3, blue: 4 },
  // 每个标签的进度：[得到的, 一共]；怪物不用收集，只写有几种
  count(t) { const d = Save.d; return t === 'hero' ? [Object.keys(d.own).length, Object.keys(G.HERO).length] : t === 'gear' ? [Gear.seenN(d), Object.keys(G.SET).length * 15] : t === 'foe' ? [0, Object.keys(G.FOE).length] : [G.BOND.filter(q => q.m.every(k => d.own[k])).length, G.BOND.length]; },
  enter(r, o) {
    Snd.music('home');
    this.r = r; if (o.tab) this.tab = o.tab; r.innerHTML = topbar('图鉴') + `<nav class="cx-tb">${this.TABS.map(([k, n]) => { const [a, b] = this.count(k); return `<button data-t="${k}"><b>${n}</b><small>${k === 'foe' ? `${b} 种` : `${a} / ${b}`}</small></button>`; }).join('')}</nav><section class="cx-pg"></section>`;
    wire(r); Stage.clear(); Clock_reset(); Stage.setBg('bg_home', .4); Fx.ambient('petals'); const f = App.from, bk = f && !['codex', 'fight', 'gacha', 'home'].includes(f) && App.scr[f] ? f : 'home'; if (f !== 'codex') this.bk = bk; $('.top .back', r).onclick = () => App.go(this.bk || 'home', this.bk === 'map' ? { at: App.scr.map.mem } : {});
    $$('.cx-tb button', r).forEach(b => b.onclick = () => { if (b.dataset.t === this.tab) return; Snd.play('click'); this.show(b.dataset.t); }); this.y = {}; this.show(this.tab);
  },
  show(t) {
    const r = this.r, p = $('.cx-pg', r), old = $('.cx-gd', p); if (old) this.y[this.tab] = old.scrollTop; this.off(); this.tab = t; $$('.cx-tb button', r).forEach(b => b.classList.toggle('cx-on', b.dataset.t === t)); p.className = 'cx-pg cx-' + t; this[t](p); const g = $('.cx-gd', p); if (g && this.y[t]) g.scrollTop = this.y[t];
  },
  // 角色和怪物共用的一行筛选
  sift(p, L, hide, draw) { const q = Sift.none(), s = Sift.bind($('.fl-bar', p), q, () => draw(1)); s.sync(L, hide); $('[data-m=all]', p).onclick = () => { Snd.play('click'); s.clear(); draw(1); }; this._off = s.off; return q; },
  head: t => `<header class="cx-hd fl-row"><b>${t}</b><small></small><nav class="fl-bar"><button class="fl-b on" data-m="all">全部</button>${Sift.html()}</nav></header><div class="cx-gd"></div>`,
  /* ---------- 角色：32 名全列，没得到的是灰色 ---------- */
  hero(p) {
    const d = Save.d, all = Object.keys(G.HERO).sort((a, b) => this.RAR[G.HERO[a].r] - this.RAR[G.HERO[b].r]); p.innerHTML = this.head('全部角色'); const g = $('.cx-gd', p); let q; this.seq = () => all.filter(k => Sift.ok(q, G.HERO[k]));
    const draw = top => { const L = this.seq(), y = g.scrollTop; $('[data-m=all]', p).classList.toggle('on', !Sift.any(q)); $('.cx-hd small', p).textContent = `已获得 ${L.filter(k => d.own[k]).length} / ${L.length}`; g.innerHTML = L.map(k => { const h = G.HERO[k], n = d.own[k] || 0; return bigcard({ id: k, r: h.r, img: Pack.url('f_' + k), pic: 1, n: h.n, el: G.EL[h.el].n, role: G.ROLE[h.role].n, tt: h.tt || '', mini: Pack.url('u_' + (h.un || k)), cls: n ? '' : 'lock', x: n ? stars(n) : '<u>未获得</u>' }); }).join('') || '<p class="fl-nil">没有符合的角色，换个条件试试</p>'; g.scrollTop = top ? 0 : y; $$('.card', g).forEach(c => c.onclick = () => { Snd.play('click'); Detail(c.dataset.id, null, { codex: 1 }); }); };
    q = this.sift(p, Object.values(G.HERO), [], draw); draw();
  },
  /* ---------- 装备：一套一行，上面切换级别 ---------- */
  gear(p) {
    const d = Save.d, S = Object.keys(G.SET); if (this.q < 0) { const n = [0, 0, 0, 0, 0]; for (const s of S) for (const x of [0, 1, 2]) n.forEach((_, i) => { if (Gear.seen(d, s, x, i)) n[i]++; }); this.q = n.lastIndexOf(Math.max(...n)) % 5; if (!n[this.q]) this.q = 0; }   // 第一次打开，先看得到最多的那个级别
    p.innerHTML = `<header class="cx-hd"><b>全部装备</b><small></small><nav class="cx-ql">${Gear.Q.map((k, i) => `<button class="gr-ch gr-c${i}" data-q="${i}">${G.RAR[k].n}<small>${S.reduce((n, s) => n + [0, 1, 2].filter(x => Gear.seen(d, s, x, i)).length, 0)}/30</small></button>`).reverse().join('')}</nav></header><div class="cx-gd"></div>`; const g = $('.cx-gd', p);
    const draw = () => {
      const q = this.q, y = g.scrollTop; $$('[data-q]', p).forEach(b => b.classList.toggle('gr-sel', +b.dataset.q === q)); $('.cx-hd>small', p).textContent = '得到过一次就一直点亮';
      g.innerHTML = S.map(s => { const z = G.SET[s], n = [0, 1, 2].filter(x => Gear.seen(d, s, x, q)).length; return `<section class="cx-st ${n === 3 ? 'cx-ok' : ''}" style="--gc:${z.c}"><button class="cx-nm" data-set="${s}" aria-label="${z.n}的套装介绍"><b>${z.n}</b><small>${this.where(s).n}</small><em>${n} / 3</em></button><div>${[0, 1, 2].map(x => { const it = { s, p: x, q, l: 1 }, ok = Gear.seen(d, s, x, q); return `<button class="cx-it ${ok ? '' : 'cx-no'}" data-s="${s}" data-p="${x}" aria-label="${Gear.name(it)}${ok ? '' : '，还没得到过'}">${Bag.icon(it, { nolv: 1 })}<b class="${ok ? 'gr-t' + q : ''}">${Gear.name(it)}</b></button>`; }).join('')}</div><p>${z.fx(Gear.V[q])}</p></section>`; }).join(''); g.scrollTop = y;
      $$('.gr-ic img', g).forEach(m => { m.loading = 'lazy'; m.decoding = 'async'; }); $$('[data-set]', g).forEach(b => b.onclick = () => Eco.set(b.dataset.set)); $$('.cx-it', g).forEach(b => b.onclick = () => this.look(b.dataset.s, +b.dataset.p, this.q));
    };
    $$('[data-q]', p).forEach(b => b.onclick = () => { if (+b.dataset.q === this.q) return; Snd.play('click'); this.q = +b.dataset.q; draw(); }); draw(); Pack.load('gear').catch(() => { }).then(() => { if (g.isConnected) draw(); });
  },
  where: s => G.STAGE.find(x => x.bg === s && !x.endless),
  /* 一件装备：属性、套装效果、在哪掉、怎么合成。上面的小圆点换级别 */
  look(s, x, q0) {
    Snd.play('click'); const d = Save.d, z = G.SET[s], st = this.where(s), m = App.modal('<div class="cx-lk"></div><div class="bt"><button class="btn w" data-x>关闭</button><button class="btn" data-m>去这张地图</button></div>', 'lt-md cx-lm'); let q = q0;
    const draw = () => {
      const it = { s, p: x, q, l: 1 }, ok = Gear.seen(d, s, x, q), D = G.TIER.map((t, i) => [t.n, Loot.QUAL[i][q], i]).filter(v => v[1]);
      $('.cx-lk', m).innerHTML = `<div class="gr-hd ${ok ? '' : 'cx-no'}">${Bag.icon(it, { nolv: 1 })}<div><h3 class="gr-t${q}">${Gear.name(it)}</h3><p>${G.RAR[Gear.Q[q]].n} · ${G.PART[x]} · ${z.n}${ok ? '' : '<i class="cx-un">还没得到过</i>'}</p><small>${Gear.tale(it)}</small></div></div>
        <nav class="cx-ql">${Gear.Q.map((k, i) => `<button class="gr-ch gr-c${i} ${i === q ? 'gr-sel' : ''} ${Gear.seen(d, s, x, i) ? '' : 'cx-dm'}" data-q="${i}">${G.RAR[k].n}</button>`).join('')}</nav>
        <dl class="cx-dl"><dt>属性</dt><dd>1 级 <b>${Gear.say(it)}</b>，满级 <b>${Gear.say(it, Gear.TOP)}</b></dd><dt>三件套装</dt><dd>${z.fx(Gear.V[q])}<small>按三件里级别最低的那件算</small></dd><dt>掉落</dt><dd>「${st.n}」的关卡：${D.length ? D.map(([n, v, i]) => `<span class="lt-ti t${i}">${n} ${v}%</span>`).join('') : '不会掉'}<small>百分比是掉出装备时，正好是这个级别的机会。首领关最容易掉装备</small></dd>${q ? `<dt>合成</dt><dd>3 件同款的${G.RAR[Gear.Q[q - 1]].n}「${Gear.name(it)}」</dd>` : ''}</dl>`;
      $$('[data-q]', m).forEach(b => b.onclick = () => { Snd.play('click'); q = +b.dataset.q; draw(); });
    };
    const th = st.th, t = Road.open(d.tier) ? d.tier : 0, open = Road.ok(t, G.AT(th, 1)); $('[data-m]', m).disabled = !open; if (!open) $('[data-m]', m).textContent = '地图还没开放'; $('[data-m]', m).onclick = () => App.go('map', { at: { tier: t, sel: th, no: Road.at(t, th) || 1, trail: 1 } }); draw(); Pack.load('gear').catch(() => { }).then(() => { if (m.isConnected) draw(); }); return m;
  },
  /* ---------- 怪物：全部看得到 ---------- */
  foe(p) {
    const all = Object.keys(G.FOE).sort((a, b) => this.RAR[G.FOE[a].r] - this.RAR[G.FOE[b].r]); p.innerHTML = this.head('全部怪物'); const g = $('.cx-gd', p); let q;
    const fc = k => { const f = G.FOE[k], big = f.pic && Pack.get('m_' + k); return bigcard({ id: k, r: f.r, img: foePic(k), pic: big, n: f.n, el: G.EL[f.el].n, role: f.cls, tt: f.tt, mini: big ? Pack.url('e_' + f.img) : '' }); };
    const io = window.IntersectionObserver ? new IntersectionObserver(E => E.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const c = e.target, k = c.dataset.id; if (G.FOE[k].pic && !Pack.get('m_' + k)) Pack.load('m_' + k).then(() => { if (!c.isConnected) return; const n = el(fc(k)); n.onclick = c.onclick; c.replaceWith(n); }).catch(() => { }); }), { root: g, rootMargin: '120px' }) : null;
    const draw = top => { const L = all.filter(k => Sift.ok(q, G.FOE[k])), y = g.scrollTop; $('[data-m=all]', p).classList.toggle('on', !Sift.any(q)); $('.cx-hd small', p).textContent = Sift.any(q) ? `${L.length} / ${all.length} 种` : `${all.length} 种，点开看弱点和出没的地方`; if (io) io.disconnect(); g.innerHTML = L.map(fc).join('') || '<p class="fl-nil">没有符合的怪物，换个条件试试</p>'; g.scrollTop = top ? 0 : y; $$('.card', g).forEach(c => { c.onclick = () => { Snd.play('click'); FoeDetail(c.dataset.id); }; if (io) io.observe(c); }); };
    q = this.sift(p, Object.values(G.FOE), ['role'], draw); const off = this._off; this._off = () => { off(); if (io) io.disconnect(); }; draw(); Promise.all(['battle', 'foes2'].map(k => Pack.load(k).catch(() => { }))).then(() => { if (g.isConnected) draw(); });
  },
  /* ---------- 羁绊 ---------- */
  bond(p) { p.innerHTML = '<div class="cx-gd"></div>'; BondUI.page($('.cx-gd', p)); },
  off() { if (this._off) this._off(); this._off = this.seq = null; },
  leave() { this.off(); this.r = null; },
};
