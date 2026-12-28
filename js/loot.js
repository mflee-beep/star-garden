/* 钻石、卷轴、每日任务、星星奖励、星尘兑换的界面。规则在 js/gear.js 的 Loot，样式在 css/eco.css，类名以 lt- 开头 */
Object.assign(ICON, {
  gem: '<path d="M6 3h12l5 7-11 12L1 10z" fill="#5ac8ff"/><path d="M6 3l3 7h6l3-7z" fill="#c9f1ff"/><path d="M1 10h8l3 12z" fill="#3a9df0"/><path d="M23 10h-8l-3 12z" fill="#2477d6"/><path d="M9 10h6l-3 12z" fill="#7fdcff"/><path d="M6 3h12l5 7-11 12L1 10zM1 10h22" fill="none" stroke="#eafaff" stroke-width="1" stroke-linejoin="round"/>',
  scroll: '<path d="M5 5h14v14H5z" fill="#ffe9b8"/><path d="M8 9h8M8 12h8M8 15h5" stroke="#b98a3f" stroke-width="1.6" stroke-linecap="round"/><rect x="2.500" y="2.500" width="19" height="4.500" rx="2.200" fill="#b05ae0" stroke="#ffe3a6" stroke-width="1"/><rect x="2.500" y="17" width="19" height="4.500" rx="2.200" fill="#8a3fc4" stroke="#ffe3a6" stroke-width="1"/><path d="M12 7.500l1.200 2.900 2.900 1.200-2.900 1.200L12 15.700l-1.200-2.900-2.900-1.200 2.900-1.200z" fill="#ff8ad0"/>',
  stone: '<path d="M8 2l8 1 6 8-4 10-11 1-5-9z" fill="#f0a04a"/><path d="M8 2l2 8-8 3z" fill="#ffd08a"/><path d="M16 3l-6 7 7 3 5-2z" fill="#ffbf6a"/><path d="M10 10l7 3-1 8-9 1z" fill="#d97a28"/><path d="M8 2l8 1 6 8-4 10-11 1-5-9z" fill="none" stroke="#fff0d0" stroke-width="1" stroke-linejoin="round"/>',
  dust: '<path d="M12 1l2.400 7.200L22 11l-7.600 2.800L12 21l-2.400-7.200L2 11l7.600-2.800z" fill="#ffd9ff" stroke="#c86bff" stroke-width="1.100"/><circle cx="19.500" cy="4.500" r="1.800" fill="#fff"/><circle cx="4.500" cy="18.500" r="1.500" fill="#fff"/>',
  task: '<path d="M6 3h12v18H6z" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linejoin="round"/><path d="M9 9l1.500 1.500L13 8M9 15l1.500 1.500L13 14M15 9.500h1M15 15.500h1" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  gift: '<path d="M3 9h18v4H3zM5 13h14v8H5z" fill="currentColor"/><path d="M12 9v12M12 9c-6 0-6-6-3-6 2 0 3 3 3 6zM12 9c6 0 6-6 3-6-2 0-3 3-3 6z" fill="none" stroke="#2a3064" stroke-width="1.800"/>',
  arm: '<path d="M14 3l7-1-1 7-9 9-4-4z"/><path d="M4 13l7 7-2 1-2-2-3 3-1-1 3-3-3-3z"/>', vest: '<path d="M8 2l4 3 4-3 5 4-2 6h-2v10H7V12H5L3 6z"/>', ring: '<path d="M12 7a7.500 7.500 0 100 15 7.500 7.500 0 000-15zm0 3a4.500 4.500 0 110 9 4.500 4.500 0 010-9z"/><path d="M8 2h8l2 3-6 4-6-4z"/>',
});
const PIC = ['arm', 'vest', 'ring'];
const Eco = {
  // 一种东西和数量：g 钻石 s 卷轴 t 强化石 u 星尘
  K: { g: ['gem', '钻石', 'gem'], s: ['scroll', '卷轴', 'sc'], t: ['stone', '强化石', 'st'], u: ['dust', '星尘', 'dust'] },
  one(k, n, c = '') { return `<span class="lt-n ${c}" title="${this.K[k][1]}">${ic(this.K[k][0], 'lt-i')}<b>${n}</b></span>`; },
  bar(L = 'gs') { return `<button class="lt-bar" data-lt="${L}" aria-label="我的钻石和卷轴">${[...L].map(k => this.one(k, `<i data-k="${k}">${fmt(Save.d[this.K[k][2]] || 0)}</i>`)).join('')}</button>`; },
  // 数字变了就地更新
  sync() { $$('.lt-bar [data-k]').forEach(x => { const v = fmt(Save.d[this.K[x.dataset.k][2]] || 0); if (x.textContent !== v) { x.textContent = v; const b = x.closest('.lt-n'); b.classList.remove('lt-up'); void b.offsetWidth; b.classList.add('lt-up'); } }); $$('.lt-task').forEach(b => b.classList.toggle('lt-dot', !!Loot.ready(Save.d))); },
  wire(r) { $$('.lt-bar', r).forEach(b => b.onclick = () => { Snd.play('click'); this.how(); }); },
  // 从哪里来；need 是还差多少钻石
  how(need = 0) {
    const m = App.modal(`<h3>${need ? '钻石不够了' : '钻石和卷轴'}</h3>${need ? `<p class="lt-need">还差 ${this.one('g', need)}</p>` : ''}<div class="lt-how"><div>${this.one('g', '首次通关')}<p>普通关 ${Loot.FIRST.n.g}，精英关 ${Loot.FIRST.e.g}，首领关 ${Loot.FIRST.b.g}</p></div><div>${this.one('s', '首次通关')}<p>精英关 ${Loot.FIRST.e.s} 张，首领关 ${Loot.FIRST.b.s} 张。一张抽一次</p></div><div>${this.one('g', '每日任务')}<p>四个全做完 500，每天零点刷新</p></div><div>${this.one('g', '重刷关卡')}<p>每关每天 ${Loot.TIMES} 次，一天最多 ${Loot.DAYG}</p></div><div>${this.one('s', '星星奖励')}<p>一张地图攒到 30、60、90 颗星，各领一次</p></div></div><div class="bt"><button class="btn w" data-t>每日任务</button><button class="btn" data-m>去打关卡</button></div>`, 'lt-md');
    $('[data-t]', m).onclick = () => { m.close(); this.tasks(); }; $('[data-m]', m).onclick = () => { Snd.play('click'); m.close(); if (App.cur !== 'map') App.go('map'); };
  },
  /* ---------- 每日任务 ---------- */
  tasks() {
    Snd.play('click'); const d = Save.d, m = App.modal(`<h3>每日任务</h3><div class="lt-tk"></div><p class="lt-tip">每天零点刷新。全部做完可得 500 钻石。</p><div class="bt"><button class="btn w" data-x>关闭</button><button class="btn" data-a>全部领取</button></div>`, 'lt-md');
    const draw = () => { const L = Loot.tasks(d), any = L.some(q => q.v >= q.m && !q.got); $('.lt-tk', m).innerHTML = L.map(q => `<div class="${q.got ? 'lt-got1' : q.v >= q.m ? 'lt-ok' : ''}"><b>${q.n}</b><span class="lt-pg"><s style="width:${q.v / q.m * 100}%"></s><em>${q.v}/${q.m}</em></span>${this.one('g', q.g)}<button data-c="${q.k}" ${q.got || q.v < q.m ? 'disabled' : ''}>${q.got ? '已领取' : q.v >= q.m ? '领取' : '未完成'}</button></div>`).join(''); $('[data-a]', m).disabled = !any; $$('[data-c]', m).forEach(b => b.onclick = () => take([b.dataset.c])); };
    const take = L => { let g = 0; for (const k of L) g += Loot.claim(d, k); if (!g) return; Save.put(); Snd.play('g_gold'); App.toast(`领到 ${g} 钻石`); draw(); this.sync(); }; $('[data-a]', m).onclick = () => take(Loot.tasks(d).map(q => q.k)); draw(); return m;
  },
  /* ---------- 星星奖励 ---------- */
  stars(t, th, done) {
    Snd.play('click'); const d = Save.d, bg = G.STAGE[G.AT(th, 1)].bg, S = G.SET[bg], m = App.modal(`<h3>${G.STAGE[G.AT(th, 1)].n}<small class="lt-ti t${t}">${G.TIER[t].n}</small></h3><p class="lt-has"><span class="stars"><b></b></span>${Road.sum(t, th)} / ${G.PER * 3}</p><div class="lt-st"></div><p class="lt-tip">自选装备至少是鎏金。每张地图、每档难度各领一次。</p><div class="bt"><button class="btn w" data-x>关闭</button></div>`, 'lt-md');
    const got = o => { Save.put(); Snd.play('g_gold'); this.sync(); draw(); if (done) done(); this.gain(o); };
    const draw = () => { $('.lt-st', m).innerHTML = Loot.star(d, t, th).map(q => `<div class="${q.got ? 'lt-got1' : q.ok ? 'lt-ok' : ''}"><em><span class="stars"><b></b></span>${q.n}</em><p>${this.one('s', '×' + q.s)}${q.t ? this.one('t', '×' + q.t) : ''}${q.e ? `<span class="lt-n">${ic('arm', 'lt-i')}<b>随机装备 ×1</b></span>` : ''}${q.pick ? `<span class="lt-n">${ic('arm', 'lt-i')}<b>自选装备 ×1</b></span>` : ''}</p><button data-j="${q.j}" ${q.got || !q.ok ? 'disabled' : ''}>${q.got ? '已领取' : q.ok ? '领取' : `还差 ${q.n - q.has}`}</button></div>`).join('');
      $$('[data-j]', m).forEach(b => b.onclick = () => { const j = +b.dataset.j; if (!Loot.STAR[j].pick) return got(Loot.starClaim(d, t, th, j)); Snd.play('click'); const c = App.modal(`<h3>选一件「${S.n}」</h3><div class="gr-pk3">${[0, 1, 2].map(p => `<button data-p="${p}">${Bag.icon({ s: bg, p, q: 2, l: 1 }, { nolv: 1 })}<b>${S.it[p][0]}</b><small>${G.PART[p]}</small></button>`).join('')}</div><div class="bt"><button class="btn w" data-x>再想想</button></div>`, 'lt-md small'); $$('[data-p]', c).forEach(x => x.onclick = () => { c.close(); got(Loot.starClaim(d, t, th, j, +x.dataset.p)); }); }); };
    Pack.load('gear').catch(() => { }).then(() => { if (m.isConnected) draw(); }); draw(); return m;
  },
  // 得到了什么：小窗列出来
  gain(o, t = '获得奖励') { Pack.load('gear').catch(() => { }).then(() => { const m = App.modal(`<h3>${t}</h3><div class="lt-gain">${this.list(o)}</div><div class="bt"><button class="btn" data-x>收下</button></div>`, 'lt-md small'); $$('[data-gr]', m).forEach(b => b.onclick = () => Bag.look(b.dataset.gr)); }); },
  list(o) { return [o.g ? this.one('g', '+' + o.g) : '', o.s ? this.one('s', '+' + o.s) : '', o.t ? this.one('t', '+' + o.t) : '', o.e ? `<button class="lt-eq" ${o.e.id ? `data-gr="${o.e.id}"` : 'disabled'}>${Bag.icon(o.e, { nolv: 1 })}<span><b class="gr-t${o.e.q}">${Gear.name(o.e)}</b><small>${o.e.id ? G.RAR[Gear.Q[o.e.q]].n + ' · ' + G.PART[o.e.p] : '背包满了，已换成强化石'}</small></span></button>` : ''].join(''); },
  /* ---------- 星尘兑换 ---------- */
  shop() {
    Snd.play('click'); const d = Save.d, m = App.modal(`<h3>星尘兑换${this.bar('u')}</h3><p class="lt-tip">满 5 星的角色再抽到，会变成星尘。用星尘换角色，每次升 1 星。</p><div class="lt-sh"></div><div class="bt"><button class="btn w" data-x>关闭</button></div>`, 'lt-md lt-wide');
    const L = Object.keys(G.HERO).filter(k => G.DUSTP[G.HERO[k].r]).sort((a, b) => G.RAR[G.HERO[b].r].lv - G.RAR[G.HERO[a].r].lv), draw = () => { const y = $('.lt-sh', m).scrollTop; $('.lt-sh', m).innerHTML = L.map(k => { const p = G.DUSTP[G.HERO[k].r], top = (d.own[k] || 0) >= G.MAXSTAR; return `<div>${card(k)}<button data-b="${k}" ${top || d.dust < p ? 'disabled' : ''}>${top ? '已满星' : this.one('u', p)}</button></div>`; }).join(''); $('.lt-sh', m).scrollTop = y;
      $$('[data-b]', m).forEach(b => b.onclick = () => { const k = b.dataset.b, h = G.HERO[k], c = App.modal(`<h3>换${h.n}？</h3><p class="lt-need">花 ${this.one('u', G.DUSTP[h.r])}，${d.own[k] ? `升到 ${d.own[k] + 1} 星` : '获得 1 星角色'}</p><div class="bt"><button class="btn w" data-x>取消</button><button class="btn" data-y>兑换</button></div>`, 'lt-md small'); Snd.play('click'); $('[data-y]', c).onclick = () => { c.close(); if (Gacha.buy(d, k)) { Save.put(); Snd.play('g_red'); App.toast(`${h.n}：现在 ${d.own[k]} 星`); draw(); this.sync(); } }; }); $$('.card', m).forEach(c => c.onclick = () => { Snd.play('click'); Detail(c.dataset.id); }); };
    Promise.all(['cast', 'cast2'].map(p => Pack.load(p).catch(() => { }))).then(() => { if (m.isConnected) draw(); }); draw(); return m;
  },
  /* ---------- 选关页：这一关给什么 ---------- */
  stage(t, i) {
    const d = Save.d, s = G.STAGE[i]; if (s.endless) return ''; const k = Loot.kind(s), done = !!d.best[G.KEY(t, i)], r = (done ? Loot.AGAIN : Loot.FIRST)[k], n = Loot.left(d, t, i), full = done && Loot.day(d).g >= Loot.DAYG, S = G.SET[s.bg];
    return `<div class="mi-r lt-rw"><span>${done ? '重刷' : '首通'}</span><div>${this.one('g', full ? '今天满了' : r.g, full ? 'lt-off' : '')}${r.s ? this.one('s', '×' + r.s) : ''}${this.one('t', '×' + r.t * Loot.STONE[t])}<button class="lt-dr" data-set="${s.bg}" aria-label="能掉的装备">${ic('arm', 'lt-i')}<b>${pc(Loot.rate(d, t, s, !done))}</b></button></div>${done ? `<em class="${n ? '' : 'lt-no'}">今天还能刷 ${n} 次</em>` : ''}</div>`;
  },
  // 取消无限抽之前就在玩的人：说明新规则，和补发了什么
  old(b) { const m = App.modal(`<h3>招募规则变了</h3><p class="lt-tip">以后招募要用卷轴或钻石：1 张卷轴抽 1 次，200 钻石抽 1 次。你的角色、等级和关卡都还在。</p><p class="lt-tip">以前打过的关，首次通关奖励补给你：</p><div class="lt-gain">${b[0] ? this.one('g', '+' + b[0]) : ''}${b[1] ? this.one('s', '+' + b[1]) : ''}</div><div class="bt"><button class="btn w" data-h>怎么得到更多</button><button class="btn" data-x>收下</button></div>`, 'lt-md small'); $('[data-h]', m).onclick = () => { m.close(); this.how(); }; },
  // 一套装备的介绍
  set(bg, t = 0) { Snd.play('click'); const S = G.SET[bg], show = () => App.modal(`<h3>${S.n}<small class="lt-ti">${G.STAGE.find(s => s.bg === bg).n}</small></h3><div class="gr-pk3 gr-inf">${[0, 1, 2].map(p => `<div>${Bag.icon({ s: bg, p, q: 4, l: 1 }, { nolv: 1 })}<b>${S.it[p][0]}</b><small>${G.PART[p]}</small><p>${S.it[p][1]}</p></div>`).join('')}</div><p class="gr-fx"><b>三件套装</b>${S.fx(1)}<small>三件都是幻彩时；按最低的一件算，星蓝是六成</small></p><p class="lt-tip">${G.TIER[t].n}难度掉落：${Loot.QUAL[t].map((v, q) => v ? `<i class="gr-t${q}">${G.RAR[Gear.Q[q]].n} ${v}%</i>` : '').join(' ')}</p><div class="bt"><button class="btn" data-x>知道了</button></div>`, 'lt-md'); Pack.load('gear').catch(() => { }).then(show); },
};
