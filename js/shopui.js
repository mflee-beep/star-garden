/* 商店页 App.scr.shop 和派遣页 App.scr.trip 的界面。规则和数值在 js/purse.js，图标和「获得」小窗在 js/loot.js，样式在 css/shop.css：商店 sh- 开头，派遣 tp- 开头。
   背景和商品小图在 pack/shop.js；店主的话、地点介绍、回来时的小故事是 Gemini 写的，任务和原稿在 gemini/商店派遣/ */
// 几份奖励加在一起。装备收在 E 里，因为「获得」小窗一次只画一件
const Haul = {
  sum(L) { const r = {}, E = []; for (const o of L) { for (const k of 'gstcxu') if (o[k]) r[k] = (r[k] || 0) + o[k]; if (o.e) E.push(o.e); } return { r, E }; },
  // 弹「获得」小窗；x 是接在奖励下面的内容
  async show(L, t, x = '') {
    const { r, E } = this.sum(L); Eco.gain({ ...r, e: E[0] }, t); if (E.length < 2 && !x) return; let m; for (let i = 0; i < 40 && !m; i++) { await sleep(.02); m = $$('#over .modal:not(.bye) .lt-gain').pop(); } if (!m) return;
    if (E.length > 1) { m.insertAdjacentHTML('beforeend', E.slice(1).map(e => Eco.list({ e })).join('')); $$('[data-gr]', m).forEach(b => b.onclick = () => Bag.look(b.dataset.gr)); } if (x) { m.insertAdjacentHTML('afterend', x); if (L.length > 1) m.closest('.modal').classList.add('tp-back'); }
  },
};
// 秒数写成 05:12:33；超过一天写 3 天 05:12:33
const hms = s => { const d = Math.floor(s / 86400), q = [s / 3600 % 24, s / 60 % 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); return d ? `${d} 天 ${q}` : q; };
const gearSet = it => G.SET[it.s], gearRar = it => G.RAR[Gear.Q[it.q]].n;

App.scr.shop = {
  need: ['gear', 'sc_knight', 'shop'],
  SAY: {
    hi: ['来了？别被这身铠甲吓着，今天真是我看店。', '进门先喘口气，货都在架上，想清楚再掏金币。', '是你啊，正好，我刚把柜台擦得能照出人影。', '欢迎光临……咳，这话我练了三遍，还顺耳吗？', '守防线我最拿手，让我站柜台吆喝真不习惯。', '穿铠甲看店其实不错，至少没人敢在我面前插队。', '原来理货比列阵还累，摆歪半寸我心里就不踏实。', '本以为来帮忙看店能歇歇，结果比巡逻还操心。'],
    day: ['装备和强化石每天零点换，用不上别硬花金币。', '每天有份免费的小东西，不花金币，这件我推荐。'], week: ['套装自选箱每周一零点换，配好队伍再挑不迟。'], dust: ['用星尘换伙伴，跟选剑一样，图个稳妥。'],
    done: ['拿稳了，我帮你包得很严实，跑起来不会掉。', '收好吧，带去前线用得上，才算没白来这一趟。', '好了，没想到亲手交个货，比我出剑还紧张。', '你拿回去该用就用，攒着不动，可帮不上战场的忙。'],
  },
  TAB: [['day', '每日'], ['week', '每周'], ['dust', '星尘']],
  NOTE: { stone: '强化装备、突破等级上限', exp: '给任意角色升级', scroll: '一张招募一次', box: '十套里任选一件鎏金', red: '十套里任选一件绯红' },
  async enter(r, o = {}) {
    this.r = r; this.day = 0; this.tab = this.TAB.some(q => q[0] === o.tab) ? o.tab : 'day'; this.pk = { s: 'garden', p: 0 };
    r.innerHTML = `${topbar('商店')}<div class="sh-bar"></div><div class="sh-k" aria-hidden="true"><img src="${Pack.url('c_knight')}" alt="" draggable="false"></div><div class="sh-ct"><b>${star4()}瑾虹</b><p></p></div>
      <section class="sh-m"><nav class="sh-tb">${this.TAB.map(([k, n]) => `<button data-k="${k}">${n}</button>`).join('')}<span class="sh-nx"></span></nav><div class="sh-g"></div></section>`;
    wire(r); Stage.clear(); Clock_reset(); $$('.sh-tb button', r).forEach(b => b.onclick = () => { if (b.dataset.k === this.tab) return; Snd.play('click'); this.go(b.dataset.k); }); this.go(this.tab, 1);
    this.tm = setInterval(() => this.tick(), 1000); await Pack.tex('bg_shop').catch(() => { }); if (App.cur !== 'shop') return; Stage.setBg(Stage.tex.bg_shop ? 'bg_shop' : 'bg_gacha', .5); Fx.ambient('motes'); Snd.music('home');
  },
  leave() { clearInterval(this.tm); this.r = null; Fx.ambient(null); },
  // 店主说一句。同一类里不连着说同一句
  say(k) { const L = this.SAY[k].filter(s => s !== this.last), s = this.last = L[Math.floor(Math.random() * L.length)] || this.SAY[k][0], p = $('.sh-ct p', this.r); p.textContent = s; p.classList.remove('sh-in'); void p.offsetWidth; p.classList.add('sh-in'); },
  go(k, first) { this.tab = k; const r = this.r; $$('.sh-tb button', r).forEach(b => b.classList.toggle('on', b.dataset.k === k)); $('.sh-bar', r).innerHTML = Eco.bar(k === 'dust' ? 'u' : 'cgs'); Eco.wire(r); this.say(first ? 'hi' : k); const g = $('.sh-g', r); g.scrollTop = 0; g.className = 'sh-g sh-' + k; g.innerHTML = ''; this.draw(); this.tick(); },
  tick() {
    if (!this.r) return; const n = $('.sh-nx', this.r), a = Shop.next('day'), b = Shop.next('week'); n.innerHTML = this.tab === 'dust' ? '满 5 星的角色再抽到，会变成星尘' : this.tab === 'day' ? `每天零点刷新<b>${hms(a)}</b>` : `周一零点刷新<b>${hms(b)}</b>`;
    // 过了零点：重新上货。比日期，不比倒计时：手机休眠一整天再打开，倒计时可能反而更小
    const t = Loot.today(); if (this.day && t !== this.day) { this.draw(); App.toast('过了零点，商店上新货了'); } this.day = t;
  },
  /* ---------- 商品卡 ---------- */
  art(x) {
    const g = x.give || {}, im = (k, c = '') => Pack.url('sh_' + k) ? `<img class="sh-im ${c}" src="${Pack.url('sh_' + k)}" alt="" draggable="false">` : ic({ stone: 'stone', exp: 'exp', scroll: 'scroll', free: 'gift', box: 'gift', red: 'arm' }[k] || 'gift', 'sh-im');
    if (x.kind === 'gear') return Bag.icon(g.e, { nolv: 1 }); if (x.kind === 'red') return `<span class="sh-fan">${[1, 0, 2].map((p, i) => Bag.icon({ s: ['peak', 'throne', 'moon'][i], p, q: 3, l: 1 }, { nolv: 1 })).join('')}</span>`;
    const n = x.kind === 'free' ? '' : g.t ? '×' + g.t : g.x ? '+' + fmt(g.x) : g.s ? '×' + g.s : ''; return `<span class="sh-w">${im(x.kind)}${n ? `<b class="sh-x">${n}</b>` : ''}</span>`;
  },
  sub(x) { const g = x.give || {}; return x.kind === 'gear' ? `<i class="gr-t${g.e.q}">${gearRar(g.e)}</i> · ${G.PART[g.e.p]} · ${gearSet(g.e).n}` : x.kind === 'free' ? `今天是${Eco.one(g.c ? 'c' : 't', g.c || g.t)}` : this.NOTE[x.kind]; },
  card(x) {
    const out = !x.left && !x.lock, d = Save.d, c = x.cost || {}, k = c.g ? 'g' : 'c', poor = !out && !x.lock && x.cost && c[k] > d[Eco.K[k][2]], w = x.tab === 'day' ? '今天' : '这周', q = x.q == null ? { stone: 'st', exp: 'xp', scroll: 's', free: 'f' }[x.kind] : x.q;
    return `<button class="sh-c sh-q${q} ${x.lock ? 'sh-lock' : ''} ${out ? 'sh-out' : ''} ${x.kind === 'free' && !out ? 'sh-fr' : ''}" data-id="${x.id}"><span class="sh-p">${this.art(x)}${x.lock ? `<u>${ic('lock1')}</u>` : ''}${out ? `<u><s>${x.kind === 'free' ? '已领取' : '已买完'}</s></u>` : ''}</span><b class="sh-n ${x.kind === 'gear' ? 'gr-t' + x.q : ''}">${x.n}</b><small>${this.sub(x)}</small><em>${x.lock ? x.lock : out ? `${x.tab === 'day' ? '明天零点' : '下周一零点'}再来` : x.kind === 'free' ? '每天可以领一次' : x.max > 1 ? `${w}还能买 ${x.left} 次` : `${w}限买 1 次`}</em>
      <span class="sh-b ${poor ? 'sh-poor' : ''}">${x.lock ? '未开放' : out ? x.kind === 'free' ? '已领取' : '已买完' : x.cost ? `${x.was ? `<del>${x.was}</del>` : ''}${Eco.one(k, c[k])}` : '免费领取'}</span></button>`;
  },
  draw() {
    const r = this.r, g = $('.sh-g', r), d = Save.d; $('[data-k=day]', r).classList.toggle('sh-dot', Shop.free(d)); if (this.tab === 'dust') return this.dust(); const y = g.scrollTop, L = Shop.items(d).filter(x => x.tab === this.tab); g.innerHTML = L.map(x => this.card(x)).join(''); g.scrollTop = y;
    $$('.sh-c', g).forEach(b => b.onclick = () => { const x = Shop.items(d).find(q => q.id === b.dataset.id); if (x.lock) { Snd.play('deny'); App.toast(x.lock); } else if (!x.left) { Snd.play('deny'); App.toast(x.tab === 'day' ? '今天已经买完了，零点上新' : '这周已经买完了，周一零点上新'); } else if (x.kind === 'free') this.buy(x); else x.pick ? this.pick(x) : this.ask(x); });
  },
  /* ---------- 付钱 ---------- */
  // 钱够不够：不够就说差多少、去哪里赚
  poor(k, need) {
    Snd.play('deny'); if (k === 'g') { Eco.how(need); return; } const C = G.COIN, m = App.modal(`<h3>金币不够了</h3><p class="lt-need sh-va">还差 ${Eco.one('c', need)}</p><div class="lt-how"><div>${Eco.one('c', '打赢关卡')}<p>重刷：普通关 ${C.again.n}，精英关 ${C.again.e}，首领关 ${C.again.b}。首通更多，难度越高越多</p></div><div>${Eco.one('c', '每日任务')}<p>每做完一个给 ${C.task}</p></div><div>${Eco.one('c', '派遣')}<p>派角色出门几小时，回来就有</p></div><div>${Eco.one('c', '无尽试炼')}<p>撑得越久越多，每周最多 ${C.waveTop}</p></div></div><div class="bt"><button class="btn w" data-t>去派遣</button><button class="btn" data-m>去打关卡</button></div>`, 'lt-md');
    $('[data-t]', m).onclick = () => { m.close(); App.go('trip'); }; $('[data-m]', m).onclick = () => { m.close(); App.go('map'); };
  },
  // 买 n 份。成功返回 true
  buy(x, n = 1, want) {
    const d = Save.d, L = []; let why = ''; for (let i = 0; i < n; i++) { const o = Shop.buy(d, x.id, want); if (!o.ok) { why = o.why; break; } L.push(o.got); }
    if (!L.length) { if (/背包满/.test(why)) { Snd.play('deny'); const m = App.modal(`<h3>装备背包满了</h3><p class="lt-tip">最多放 ${Gear.FULL} 件。先去分解几件用不上的，再回来买。</p><div class="bt"><button class="btn w" data-x>知道了</button><button class="btn" data-g>去背包</button></div>`, 'lt-md small'); $('[data-g]', m).onclick = () => { m.close(); App.go('team', { tab: 'bag' }); }; } else { Snd.play('deny'); App.toast(why); this.draw(); } return false; }
    Save.put(); Snd.play(x.kind === 'free' ? 'claim' : 'coin'); Eco.sync(); this.draw(); this.say('done'); Haul.show(L, x.kind === 'free' ? '领到了' : '买到了'); return true;
  },
  // 确认窗里的付款说明：花多少、付完剩多少
  bill(x, n) { const c = x.cost, k = c.g ? 'g' : 'c', p = c[k] * n, h = Save.d[Eco.K[k][2]]; return `花 ${Eco.one(k, p)}${h >= p ? `<span>买完还剩 ${Eco.one(k, h - p)}</span>` : `<span class="sh-no">还差 ${Eco.one(k, p - h)}</span>`}`; },
  pay(x, n, m, want) { const c = x.cost, k = c.g ? 'g' : 'c', p = c[k] * n, h = Save.d[Eco.K[k][2]]; if (h < p) { this.poor(k, p - h); return; } m.close(); this.buy(x, n, want); },
  info(e, own = 1) { const S = gearSet(e), n = Gear.list(Save.d).filter(i => { const b = Save.d.bag[i]; return b.s === e.s && b.p === e.p && b.q === e.q; }).length; return `<p class="sh-st"><span>1 级</span><b>${Gear.say(e, 1)}</b><span>满级</span><b>${Gear.say(e, Gear.TOP)}</b>${own ? `<span>同款同级</span><b>${n ? `已有 ${n} 件` : '还没有'}</b>` : ''}</p><p class="gr-fx"><b>三件套装</b>${S.fx(Gear.V[e.q])}</p>`; },
  ask(x) {
    Snd.play('click'); const e = x.give.e, m = App.modal(`<h3>${e ? '买这件装备？' : `买${x.n}？`}</h3><div class="sh-as sh-q${x.q == null ? { stone: 'st', exp: 'xp', scroll: 's' }[x.kind] : x.q}"><span class="sh-p">${this.art(x)}</span><div><h4 class="${e ? 'gr-t' + e.q : ''}">${x.n}</h4><small>${this.sub(x)}</small>${e ? this.info(e) : ''}${x.left > 1 ? `<div class="sh-nu"><button data-d="-1" aria-label="少买一份">−</button><b></b><button data-d="1" aria-label="多买一份">＋</button><small>今天还能买 ${x.left} 份</small></div>` : ''}</div></div><p class="lt-need sh-bl"></p><div class="bt"><button class="btn w" data-x>不买</button><button class="btn" data-y>${x.cost.g ? '花钻石买' : '买下'}</button></div>`, 'lt-md'); let n = 1;
    const dr = () => { $('.sh-bl', m).innerHTML = this.bill(x, n); const b = $('.sh-nu>b', m); if (b) { b.textContent = n + ' 份'; $('[data-d="-1"]', m).disabled = n < 2; $('[data-d="1"]', m).disabled = n >= x.left; } }; $$('[data-d]', m).forEach(b => b.onclick = () => { Snd.play('click'); n += +b.dataset.d; dr(); }); $('[data-y]', m).onclick = () => this.pay(x, n, m); dr();
  },
  /* ---------- 自选箱：先选十套里的一套，再选部位 ---------- */
  pick(x) {
    Snd.play('click'); const P = this.pk, m = App.modal(`<h3>${x.n}<small class="sh-qn sh-q${x.q}">${G.RAR[Gear.Q[x.q]].n}</small></h3><div class="sh-se">${Object.keys(G.SET).map(s => `<button data-s="${s}" style="--gc:${G.SET[s].c}">${Bag.icon({ s, p: 0, q: x.q, l: 1 }, { nolv: 1 })}<b>${G.SET[s].n}</b></button>`).join('')}</div><p class="gr-fx sh-fx"></p><div class="sh-pt"></div><p class="lt-need sh-bl">${this.bill(x, 1)}</p><div class="bt"><button class="btn w" data-x>不买</button><button class="btn" data-y></button></div>`, 'lt-md lt-wide sh-pk');
    const dr = () => {
      const S = G.SET[P.s], d = Save.d; $$('[data-s]', m).forEach(b => b.classList.toggle('on', b.dataset.s === P.s)); $('.sh-fx', m).innerHTML = `<b>${S.n} 三件套装</b>${S.fx(Gear.V[x.q])}`;
      $('.sh-pt', m).innerHTML = [0, 1, 2].map(p => { const e = { s: P.s, p, q: x.q, l: 1 }, n = Gear.list(d).filter(i => d.bag[i].s === P.s && d.bag[i].p === p && d.bag[i].q === x.q).length; return `<button data-p="${p}" class="${p === P.p ? 'on' : ''}">${Bag.icon(e, { nolv: 1 })}<span><small>${G.PART[p]}${n ? ` · 已有 ${n} 件` : ''}</small><b>${Gear.name(e)}</b><em>${Gear.say(e, 1)}</em><em>满级 ${pc(Gear.val(e, Gear.TOP))}</em></span></button>`; }).join('');
      $('[data-y]', m).textContent = `买「${S.it[P.p][0]}」`; $$('[data-p]', m).forEach(b => b.onclick = () => { Snd.play('click'); P.p = +b.dataset.p; dr(); });
    }; $$('[data-s]', m).forEach(b => b.onclick = () => { Snd.play('click'); P.s = b.dataset.s; dr(); }); $('[data-y]', m).onclick = () => { if (x.cost.g) this.sure(x, m); else this.pay(x, 1, m, { ...P }); }; dr();
  },
  // 花钻石的自选：选好以后再确认一次，写清是哪一件
  sure(x, m) { const e = { ...this.pk, q: x.q, l: 1 }, h = Save.d.gem; if (h < x.cost.g) { this.poor('g', x.cost.g - h); return; } Snd.play('click'); const c = App.modal(`<h3>花钻石买这件？</h3><div class="sh-as sh-q${x.q}"><span class="sh-p">${Bag.icon(e, { nolv: 1 })}</span><div><h4 class="gr-t${e.q}">${Gear.name(e)}</h4><small>${gearRar(e)} · ${G.PART[e.p]} · ${gearSet(e).n}</small>${this.info(e)}</div></div><p class="lt-need sh-bl">${this.bill(x, 1)}</p><div class="bt"><button class="btn w" data-x>再想想</button><button class="btn" data-y>花钻石买</button></div>`, 'lt-md'); $('[data-y]', c).onclick = () => { m.close(); this.pay(x, 1, c, { s: e.s, p: e.p }); }; },
  /* ---------- 星尘柜台：和招募页的「星尘兑换」同一套规则 ---------- */
  dust() {
    const d = Save.d, g = $('.sh-g', this.r), L = Object.keys(G.HERO).filter(k => G.DUSTP[G.HERO[k].r]).sort((a, b) => G.RAR[G.HERO[b].r].lv - G.RAR[G.HERO[a].r].lv), run = () => {
      if (!this.r || this.tab !== 'dust') return; const y = g.scrollTop; g.innerHTML = L.map(k => { const p = G.DUSTP[G.HERO[k].r], top = (d.own[k] || 0) >= G.MAXSTAR; return `<div>${card(k).replace(/<img src/g, '<img loading="lazy" decoding="async" src')}<button class="sh-b ${top ? 'sh-top' : d.dust < p ? 'sh-poor' : ''}" data-b="${k}">${top ? '已满星' : Eco.one('u', p)}</button></div>`; }).join(''); g.scrollTop = y;
      $$('.card', g).forEach(c => c.onclick = () => { Snd.play('click'); Detail(c.dataset.id); }); $$('[data-b]', g).forEach(b => b.onclick = () => this.swap(b.dataset.b));
    }; if (Pack.get('f_witch') && Pack.get('f_feiying')) run(); else { g.innerHTML = '<p class="fl-nil">角色卡载入中…</p>'; Promise.all(['cast', 'cast2'].map(p => Pack.load(p).catch(() => { }))).then(run); }
  },
  swap(k) {
    const d = Save.d, h = G.HERO[k], p = G.DUSTP[h.r]; if ((d.own[k] || 0) >= G.MAXSTAR) { Snd.play('deny'); App.toast(`${h.n}已经 5 星了`); return; }
    if (d.dust < p) { Snd.play('deny'); App.modal(`<h3>星尘不够</h3><p class="lt-need sh-va">还差 ${Eco.one('u', p - d.dust)}</p><p class="lt-tip">已经满 5 星的角色再抽到，会变成星尘。卡色越高给得越多：${['prism', 'red', 'gold', 'purple', 'blue'].map(q => `<i>${G.RAR[q].n} ${G.DUST[q]}</i>`).join('')}</p><div class="bt"><button class="btn" data-x>知道了</button></div>`, 'lt-md small'); return; }
    Snd.play('click'); const c = App.modal(`<h3>换${h.n}？</h3><p class="lt-need sh-va">花 ${Eco.one('u', p)}，${d.own[k] ? `升到 ${d.own[k] + 1} 星` : '获得 1 星角色'}<br>换完还剩 ${Eco.one('u', d.dust - p)}</p><div class="bt"><button class="btn w" data-x>取消</button><button class="btn" data-y>兑换</button></div>`, 'lt-md small'); $('[data-y]', c).onclick = () => { c.close(); if (Gacha.buy(d, k)) { Save.put(); Snd.play('g_red'); App.toast(`${h.n}：现在 ${d.own[k]} 星`); Eco.sync(); this.draw(); this.say('done'); } };
  },
};
Object.assign(ICON, {
  lock1: '<path d="M7 10V7a5 5 0 0110 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="4.500" y="10" width="15" height="11" rx="2.200"/>',
});

/* ================= 派遣 ================= */
App.scr.trip = {
  need: ['isles', 'cast', 'cast2', 'gear', 'shop'],
  // 地点介绍，和回来时的小故事（{甲} 换成带头那个人的名字）。故事里只提到金币和石头，因为装备不一定有
  TALE: [
    ['巡查晨露打湿的玫瑰前庭，驱赶闯进草地的小麻烦。', '路过石像花园时，偷懒的蜥兵正对着镜面水池整理鳞片。{甲}轻摇玫瑰枝引开视线，顺手从池边捞起一把许愿的旧币。', '树篱旁的古井总学人咳嗽，惊得彩蝶绕着晨露花径乱飞。{甲}干脆朝井口哼起小调，伴着柔和回声轻松走出迷宫。'],
    ['花瓣落满垂花长廊，去紫雾渡口驱散鳞粉、查探动静。', '雨后回廊飘起淡紫鳞粉，栖枝的夜蝠被呛得接连打喷嚏。{甲}折了片大叶子轻轻扇风，雾散后才看见满地亮晶晶的碎石。', '花嫁石桥垂满紫藤，微风卷起花帘，勾住了{甲}的袖口。耐心解开缠绕的藤结，花瓣间簌簌滚落出闪亮的旧币。'],
    ['趁林间薄雾还未变浓，探查静默圣坛反常的寂静。', '林间薄雾里飘来甜香，{甲}循着味道找到了蜜蜡树洞。怕惊扰酣睡的蜂群，踮脚离开时，只从树根旁拾走几颗小晶石。', '路过孢子温床时，圆滚滚的菌伞忽然朝{甲}噗地喷出白雾。急忙摘来宽树叶扇开孢粉，反倒在树根下发现了温润的晶石。'],
    ['在余晖笼罩的藏书残阁与断柱间，搜寻旧日遗物。', '走过断柱余晖时，炭火战壕边的火犬正烤着爪子打哈欠。{甲}扔出石子引火犬追着玩，借着炭火余温把干粮烤得焦香。', '藏书残阁里浮满尘光，守墓巫妖竟正忙着擦拭旧书架。{甲}上前帮忙码齐散落的典籍，临走时得了一小袋旧币当谢礼。'],
    ['为星庭照看星门前哨，踏着月影石阶巡夜。', '霜月池畔的鳞妖踩滑青苔，扑通一声跌进水里，溅碎了月影。{甲}递树枝拉鳞妖上岸，回头发现石阶上放着几枚旧币。', '巡到沉睡钟楼时，高台吹来的夜风让钟摆吱呀作响。{甲}垫上木楔稳住钟摆，安静下来后，在墙角找到了银亮的碎石。'],
    ['趁沙海风停，循着蜥兵商道去金顶外廊搜罗旧宝。', '在日月双狮旁歇脚时，沙底钻出一只沙鼠，冲着{甲}直打喷嚏。{甲}递上干粮，它刨开沙窝，推出几枚金灿灿的旧币。', '在流沙驿站歇凉时，{甲}坐着的沙堆忽然塌陷，露出了埋沙宝箱。收好旧钱和细矿，临走还把空箱垫稳，给路人当凳子。'],
    ['去古树坟场采料寻宝，别被浅沼毒雾和笑蘑菇绊住。', '腐木暗影里的蘑菇冲{甲}咯咯直笑，歪着伞盖乱指路。{甲}偏不信邪反着走，竟在树根旁捡到一袋没人要的旧币。', '路过垂藤树牢，藤梢悄悄勾住了{甲}的行囊带子。{甲}掏出薄荷叶，熏得藤蔓卷着松了手，还抖落几块发亮的碎石。'],
    ['冰晶洞窟藏着雷淬矿石，翻过风雪山道去采些回来。', '落雷击中冰瀑悬阶，整座雪山瞬间透亮，余电弄得{甲}头发直竖。趁亮摸清近道，顺手从冰晶洞窟敲回几块矿石。', '风穴冰道滑如镜面，山风推得{甲}原地直打转。{甲}干脆垫着厚毡溜下坡，正好停在万年冰窟口的一堆晶石旁。'],
    ['深海钟声回荡处，提灯潜进鳞王旧殿打捞沉宝。', '海沟里提灯越照越暗，发光的鱼群围着灯罩直吐泡。{甲}撒下虾干招待，鱼群摇着尾巴领路，找到了一箱沉船旧币。', '龟甲重门传出钟声似的闷响，{甲}走近才发现，是螃蟹的钳子卡在门环上。帮它撬松脱困，门后正好堆着打磨用的碎石。'],
    ['把烈焰前庭和烛火礼堂细细巡遍，收回王城旧藏。', '烛火礼堂的穿堂风爱捣乱，{甲}刚点亮前排烛台，后排又灭了。掩紧侧门挡住风，借着满堂暖光，在台角找回一袋旧币。', '暗影长廊黑得难辨轮廓，{甲}差点对着王城石像礼貌让路。去烈焰前庭借来火把一照，石台后面还藏着几块好矿石。'],
  ],
  hrs: 4,
  async enter(r) {
    this.r = r; r.innerHTML = `${topbar('派遣')}<div class="sh-bar">${Eco.bar('ct')}</div><div class="tp-s"></div><p class="tp-t"><span>派出去的人照样能上场战斗。同时最多派 ${Trip.MAX} 队，一个地点一队，同一个人只能在一队里。</span><button class="btn" data-all hidden>全部领取</button></p><div class="tp-g"></div>`;
    wire(r); Eco.wire(r); Stage.clear(); Clock_reset(); $('[data-all]', r).onclick = () => this.claim(Trip.list(Save.d).filter(q => q && q.done).map(q => q.id)); this.draw(); this.tm = setInterval(() => this.tick(), 1000);
    await Pack.tex('bg_trip').catch(() => { }); if (App.cur !== 'trip') return; if (Stage.tex.bg_trip) Stage.setBg('bg_trip', .5); else { await Pack.tex('sky2').catch(() => { }); Stage.setBg('sky2', .5); } Fx.ambient('stars'); Snd.music('home');
  },
  leave() { clearInterval(this.tm); this.r = null; Fx.ambient(null); },
  face: (k, c = '') => `<span class="tp-f r-${G.HERO[k].r} ${c}"><img src="${Pack.url('f_' + k)}" alt="${G.HERO[k].n}" loading="lazy" decoding="async" draggable="false"></span>`,
  wants: w => w.el.map(e => elm(e)).join('') + w.role.map(k => `<span class="tp-ro">${ic(k)}${G.ROLE[k].n}</span>`).join(''),
  // 几点回来
  when(q) { const t = new Date(q.t0 + q.hrs * 36e5), n = new Date(), day = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5); return `${day ? '明天' : '今天'} ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')} 回来`; },
  /* ---------- 三个格子和十个地点 ---------- */
  draw() {
    const d = Save.d, r = this.r, L = Trip.list(d), P = Trip.places(d), any = P.some(p => p.open), ok = L.filter(q => q && q.done).length; this.ok = ok; $('[data-all]', r).hidden = ok < 2;
    $('.tp-s', r).innerHTML = L.map((q, i) => q ? `<div class="tp-o ${q.done ? 'tp-ok' : ''}" data-i="${i}"><img class="tp-is" src="${Pack.url('is_' + P[q.th].bg)}" alt="" draggable="false"><div class="tp-x"><b>${P[q.th].n}<small>${q.hrs} 小时</small></b><span class="tp-fs">${q.h.map(k => this.face(k)).join('')}<i>${q.done ? '满载而归' : this.when(q)}</i></span>${q.done ? '<em>已经回来了，快看看带了什么</em>' : `<span class="tp-pg"><s></s><em></em></span>`}</div>${q.done ? `<button class="btn" data-c="${q.id}">领取</button>` : `<button class="btn w" data-b="${q.id}">叫回</button>`}</div>` : `<button class="tp-o tp-no" data-i="${i}"><i>＋</i><span><b>空位</b><small>${any ? '选下面的地点，派人出发' : P[0].why.replace('开放', '就能派人')}</small></span></button>`).join('');
    $('.tp-g', r).innerHTML = P.map(p => { const on = L.some(q => q && q.th === p.th); return `<button class="tp-p ${p.open ? '' : 'tp-lock'} ${on ? 'tp-on' : ''}" data-th="${p.th}"><img src="${Pack.url('is_' + p.bg)}" alt="" loading="lazy" decoding="async" draggable="false">${p.open ? '' : `<u>${ic('lock1')}</u>`}${on ? '<q>有一队在这里</q>' : ''}<b>${p.n}</b>${p.open ? `<span>想要${this.wants(p.want)}</span>` : `<small>${p.why}</small>`}</button>`; }).join('');
    $$('[data-c]', r).forEach(b => b.onclick = () => this.claim([b.dataset.c])); $$('[data-b]', r).forEach(b => b.onclick = () => this.back(b.dataset.b)); $$('.tp-no', r).forEach(b => b.onclick = () => { const p = Trip.places(d).filter(p => p.open && !Trip.list(d).some(q => q && q.th === p.th)).pop(); if (p) this.set(p.th); else { Snd.play('deny'); App.toast(any ? '开放的地点都有人了' : P[0].why); } }); $$('.tp-p', r).forEach(b => b.onclick = () => this.set(+b.dataset.th)); this.time(L);
  },
  time(L) { L.forEach((q, i) => { if (!q || q.done) return; const o = $(`.tp-o[data-i="${i}"]`, this.r), s = o && $('.tp-pg s', o); if (!s) return; s.style.width = (1 - q.left / q.hrs / 3600) * 100 + '%'; $('.tp-pg em', o).textContent = '还有 ' + hms(q.left); }); },
  tick() { if (!this.r) return; const L = Trip.list(Save.d), n = L.filter(q => q && q.done).length; if (n !== this.ok) { if (n > this.ok) { Snd.play('buff', { vol: .7 }); App.toast('有一队回来了'); } this.draw(); } else this.time(L); },
  /* ---------- 领取、叫回 ---------- */
  claim(ids) {
    const d = Save.d, L = Trip.list(d), P = Trip.places(d), G1 = [], T = []; for (const id of ids) { const q = L.find(q => q && q.id === id), o = q && Trip.claim(d, id); if (!o) continue; G1.push(o); T.push(`<div>${q.h.map(k => this.face(k)).join('')}<p><b>${P[q.th].n}</b>${this.TALE[q.th][1 + Math.floor(Math.random() * 2)].replace(/\{甲\}/g, G.HERO[q.h[0]].n)}</p></div>`); }
    if (!G1.length) { Snd.play('deny'); this.draw(); return; } Save.put(); Snd.play('claim'); Eco.sync(); this.draw(); Haul.show(G1, G1.length > 1 ? `${G1.length} 队都回来了` : '派遣归来', `<div class="tp-ta">${T.join('')}</div>`);
  },
  back(id) {
    const q = Trip.list(Save.d).find(q => q && q.id === id); if (!q) return this.draw(); Snd.play('click'); const m = App.modal(`<h3>现在叫他们回来？</h3><p class="lt-need">提前叫回没有任何奖励。</p><p class="lt-tip">再等 <b class="tp-lf">${hms(q.left)}</b> 就能带着奖励回来。</p><div class="bt"><button class="btn w" data-y>叫回，不要奖励</button><button class="btn" data-x>继续等</button></div>`, 'lt-md small');
    $('[data-y]', m).onclick = () => { m.close(); const n = Trip.list(Save.d).find(x => x && x.id === id); if (!n) return; if (n.done) { this.draw(); App.toast('他们刚好回来了，可以领取'); return; } Trip.back(Save.d, id); Save.put(); Snd.play('draw'); App.toast('叫回来了，没有奖励'); this.draw(); };
  },
  /* ---------- 派人：时间、人选、预计奖励 ---------- */
  // 自动挑人：加成最高的一组；加成一样就少派人，把人留给别的队
  best(d, th, hrs) {
    const on = Trip.busy(d), F = Object.keys(d.own).filter(k => G.HERO[k] && !on.has(k)), fit = new Map(Trip.quote(d, th, hrs, F).fit), lv = k => G.RAR[G.HERO[k].r].lv, S = F.slice().sort((a, b) => fit.get(b) - fit.get(a) || lv(a) - lv(b)), C = new Set(S.slice(0, 7)); for (const q of G.BOND) if (q.m.length <= Trip.MEN && q.m.every(k => F.includes(k))) q.m.forEach(k => C.add(k));
    const A = [...C]; let top = null, v = -1; const see = H => { const u = Trip.quote(d, th, hrs, H).up; if (u > v + 1e-9 || Math.abs(u - v) < 1e-9 && H.length < top.length) { v = u; top = H; } }; for (let i = 0; i < A.length; i++) { see([A[i]]); for (let j = i + 1; j < A.length; j++) { see([A[i], A[j]]); for (let k = j + 1; k < A.length; k++) see([A[i], A[j], A[k]]); } } return top || [];
  },
  set(th) {
    const d = Save.d, p = Trip.places(d)[th], L = Trip.list(d); if (!p.open) { Snd.play('deny'); App.toast(p.why); return; } if (L.some(q => q && q.th === th)) { Snd.play('deny'); App.toast('这个地点已经有一队了，换一个地点'); return; } if (L.every(Boolean)) { Snd.play('deny'); App.toast('队伍都派出去了，等一队回来再派'); return; }
    Snd.play('click'); const on = Trip.busy(d), T = G.TRIP; let H = [], hrs = this.hrs; const all = Object.keys(d.own).filter(k => G.HERO[k]), fit = new Map(Trip.quote(d, th, hrs, all).fit), O = all.sort((a, b) => on.has(a) - on.has(b) || fit.get(b) - fit.get(a) || G.RAR[G.HERO[b].r].lv - G.RAR[G.HERO[a].r].lv || Grow.lv(d, b) - Grow.lv(d, a));
    const m = App.modal(`<div class="tp-l"><div class="tp-hd"><img src="${Pack.url('is_' + p.bg)}" alt="" draggable="false"><div><h3>${p.n}</h3><p>${this.TALE[th][0]}</p></div></div><div class="tp-w"><span>想要</span>${this.wants(p.want)}<small>每符合一项 +${pc(T.fit)}，凑成羁绊 +${pc(T.bond)}</small></div><div class="tp-hr">${Trip.HRS.map(h => `<button data-h="${h}">${h} 小时</button>`).join('')}</div><div class="tp-tm"></div><div class="tp-q"></div></div><div class="tp-r"><header><b></b><small>派出去照样能上场战斗</small><button class="btn w" data-r>推荐</button></header><div class="tp-hs">${O.map(k => `<button class="tp-h r-${G.HERO[k].r}" data-k="${k}" ${on.has(k) ? 'disabled' : ''}><img src="${Pack.url('f_' + k)}" alt="" loading="lazy" decoding="async" draggable="false">${elm(G.HERO[k].el, p.want.el.includes(G.HERO[k].el) ? 'tp-hit' : '')}<i class="tp-rl ${p.want.role.includes(G.HERO[k].role) ? 'tp-hit' : ''}">${ic(G.HERO[k].role)}</i><b>${G.HERO[k].n}</b>${on.has(k) ? '<u>在外面</u>' : fit.get(k) ? `<em>符合 ${fit.get(k)} 项</em>` : ''}<s></s></button>`).join('')}</div><div class="bt"><button class="btn w" data-x>不派了</button><button class="btn" data-y>出发</button></div></div>`, 'lt-md lt-wide tp-m');
    const draw = () => {
      const q = Trip.quote(d, th, hrs, H), n = H.length, f = q.fit.reduce((a, x) => a + x[1], 0), near = new Set(n && n < Trip.MEN ? Bond.near(H, d.own).filter(x => !on.has(x.miss[0]) && x.q.m.some(k => H.includes(k))).map(x => x.miss[0]) : []); $$('[data-h]', m).forEach(b => b.classList.toggle('on', +b.dataset.h === hrs)); $('.tp-r header b', m).innerHTML = `选 1～${Trip.MEN} 人<i>${n}/${Trip.MEN}</i>`;
      $$('.tp-h', m).forEach(b => { const i = H.indexOf(b.dataset.k); b.classList.toggle('on', i >= 0); b.classList.toggle('tp-nr', near.has(b.dataset.k)); $('s', b).textContent = i >= 0 ? '✓' : near.has(b.dataset.k) ? '羁绊' : ''; });
      $('.tp-tm', m).innerHTML = Array.from({ length: Trip.MEN }, (_, i) => H[i] ? `<button class="r-${G.HERO[H[i]].r}" data-o="${H[i]}" aria-label="不派${G.HERO[H[i]].n}"><img src="${Pack.url('f_' + H[i])}" alt="" draggable="false"><b>${G.HERO[H[i]].n}</b></button>` : '<i>＋</i>').join(''); $$('[data-o]', m).forEach(b => b.onclick = () => { Snd.play('click'); H = H.filter(k => k !== b.dataset.o); draw(); });
      $('.tp-q', m).innerHTML = `<h4>预计带回${q.up ? `<i>奖励 +${pc(q.up)}</i>` : ''}</h4><p class="tp-rw">${Eco.one('c', q.c)}${Eco.one('x', fmt(q.x))}${Eco.one('t', q.t)}<span class="lt-n">${ic('arm', 'lt-i')}<b>装备 ${pc(q.ep)}</b></span></p><ul><li class="${f ? 'ok' : ''}">${n ? f ? `符合 ${f} 项，+${pc(Math.min(T.top, f * T.fit))}` : '没有人符合想要的' : '还没有选人'}</li><li class="${q.bond ? 'ok' : ''}">${q.bond ? `凑成羁绊「${q.bond}」，+${pc(T.bond)}` : near.size ? `再加上${[...near].map(k => G.HERO[k].n).slice(0, 2).join('或')}就凑成羁绊` : '没有凑成羁绊'}</li></ul>`; $('[data-y]', m).disabled = !n;
    };
    $$('[data-h]', m).forEach(b => b.onclick = () => { Snd.play('click'); hrs = this.hrs = +b.dataset.h; draw(); }); $$('.tp-h', m).forEach(b => b.onclick = () => { const k = b.dataset.k, i = H.indexOf(k); if (i >= 0) H.splice(i, 1); else if (H.length >= Trip.MEN) { Snd.play('deny'); App.toast('一队最多 ' + Trip.MEN + ' 人，先点掉一个'); return; } else H.push(k); Snd.play('click'); draw(); });
    $('[data-r]', m).onclick = () => { H = this.best(d, th, hrs); if (!H.length) { Snd.play('deny'); App.toast('没有空闲的角色了'); return; } Snd.play('buff', { vol: .7 }); draw(); const b = $(`[data-k="${H[0]}"]`, m); if (b) b.parentNode.scrollTop = 0; };
    $('[data-y]', m).onclick = () => { const o = Trip.send(d, th, hrs, H); if (!o.ok) { Snd.play('deny'); App.toast(o.why); return; } Save.put(); Snd.play('g_start'); m.close(); App.toast(`出发去${p.n}，${hrs} 小时后回来`); this.draw(); }; draw();
  },
};
