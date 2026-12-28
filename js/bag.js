/* 装备的界面：背包、选装备、强化合成分解，和角色详情里的「装备」「突破」两页。规则在 js/gear.js，样式在 css/eco.css，类名以 gr- 开头，图在 pack/gear.js */
const Bag = {
  // 一件装备的图标：边框颜色是级别，左上是部位，右下是等级
  icon(it, o = {}) { const u = Pack.url(Gear.pic(it)); return `<span class="gr-ic gr-q${it.q} ${o.c || ''}" style="--gc:${G.SET[it.s].c}">${u ? `<img src="${u}" alt="" draggable="false">` : ic(PIC[it.p], 'gr-ph')}<i class="gr-pt">${ic(PIC[it.p])}</i>${o.nolv ? '' : `<b class="gr-lv">${it.l}</b>`}${o.who ? `<img class="gr-wh" src="${Pack.url('f_' + o.who)}" alt="" draggable="false">` : ''}</span>`; },
  need: () => Promise.all(['gear', 'cast', 'cast2'].map(p => Pack.load(p).catch(() => { }))),
  // 排序：级别高的在前，再看等级、套装
  sort: (d, L) => { const K = Object.keys(G.SET); return L.sort((a, b) => { const x = d.bag[a], y = d.bag[b]; return y.q - x.q || y.l - x.l || K.indexOf(x.s) - K.indexOf(y.s) || x.p - y.p; }); },
  /* ---------- 一件装备的详情：强化、合成、分解 ---------- */
  look(id, done, h) {
    const d = Save.d; if (!d.bag[id]) return; Snd.play('click'); const m = App.modal('<div class="gr-lk"></div>', 'lt-md');
    const draw = pop => {
      const it = d.bag[id]; if (!it) { m.close(); return; } const w = Gear.who(d, id), top = it.l >= Gear.TOP, n = Gear.most(d, id), c1 = top ? 0 : Gear.cost(it), same = Gear.same(d, it).length, S = G.SET[it.s], x = c1 * Gear.XP;
      $('.gr-lk', m).innerHTML = `<div class="gr-hd">${this.icon(it, { c: pop ? 'gr-pop' : '' })}<div><h3 class="gr-t${it.q}">${Gear.name(it)}</h3><p>${G.RAR[Gear.Q[it.q]].n} · ${G.PART[it.p]} · ${S.n}</p><small>${Gear.tale(it)}</small></div></div>
        <div class="gr-nu"><div><span>等级</span><b>${it.l}<small> / ${Gear.TOP}</small></b></div><div><span>加成</span><b>${Gear.say(it)}</b>${top ? '' : `<em>下一级 ${pc(Gear.val(it, it.l + 1))}　满级 ${pc(Gear.val(it, Gear.TOP))}</em>`}</div></div>
        <p class="gr-fx"><b>三件套装</b>${S.fx(1)}</p><p class="gr-ow">${w ? `<img src="${Pack.url('f_' + w)}" alt="">${G.HERO[w].n}正穿着` : '没有人穿着'}<span>${Eco.one('t', fmt(d.st))}<i>备用经验 ${fmt(d.pool)}</i></span></p>
        <div class="gr-ac"><button class="btn" data-u="1" ${n ? '' : 'disabled'}>${top ? '已满级' : '强化 1 级'}${top ? '' : `<small>${ic('stone', 'lt-i')}${c1}　经验 ${fmt(x)}</small>`}</button><button class="btn" data-u="${n}" ${n > 1 ? '' : 'disabled'}>${n > 1 ? `强化到 ${it.l + n} 级` : '一键强化'}<small>${n > 1 ? `${ic('stone', 'lt-i')}${Gear.cost(it, n)}` : top ? '不用再升了' : d.st < c1 ? '强化石不够' : d.pool < x ? '备用经验不够' : '只够升 1 级'}</small></button>
        <button class="btn w" data-f ${same > 2 && it.q < 4 && !w ? '' : 'disabled'}>合成<small>${it.q > 3 ? '已是最高级别' : w ? '先卸下来' : `同款 ${Math.min(same, 99)}/3`}</small></button><button class="btn w" data-s ${w ? 'disabled' : ''}>分解<small>${w ? '先卸下来' : `得 ${Gear.worth(it)} 强化石`}</small></button></div>
        <div class="bt">${h && d.own[h] ? (w === h ? '<button class="btn w" data-off>卸下</button>' : `<button class="btn" data-on>给${G.HERO[h].n}穿上</button>`) : w ? '<button class="btn w" data-off>卸下</button>' : ''}<button class="btn w" data-x>关闭</button></div>`;
      const save = s => { Save.put(); Snd.play(s || 'buff', { vol: .8 }); if (done) done(); }; $('[data-x]', m).onclick = () => { Snd.play('click'); m.close(); };
      $$('[data-u]', m).forEach(b => b.onclick = () => { if (Gear.raise(d, id, +b.dataset.u)) { save(); draw(1); Eco.sync(); } else Snd.play('deny'); }); const off = $('[data-off]', m), on = $('[data-on]', m); if (off) off.onclick = () => { Gear.bare(d, w, it.p); save('draw'); h ? m.close() : draw(); }; if (on) on.onclick = () => { Gear.wear(d, h, id); save(); m.close(); };
      $('[data-f]', m).onclick = () => { const o = { s: it.s, p: it.p, q: it.q + 1, l: 1 }, nid = Gear.fuse(d, it); if (!nid) return; save('g_gold'); m.close(); Eco.sync(); Eco.gain({ e: { ...o, id: nid } }, '合成成功'); };
      $('[data-s]', m).onclick = () => { const c = App.modal(`<h3>分解这件装备？</h3><p class="lt-need"><b class="gr-t${it.q}">${Gear.name(it)}</b>会消失，换成 ${Eco.one('t', Gear.worth(it))}</p><div class="bt"><button class="btn w" data-x>不分解</button><button class="btn" data-y>分解</button></div>`, 'lt-md small'); Snd.play('click'); $('[data-y]', c).onclick = () => { c.close(); const n = Gear.scrap(d, [id]); save('pop'); m.close(); Eco.sync(); App.toast(`得到 ${n} 强化石`); }; };
    }; this.need().then(() => { if (m.isConnected) draw(); }); draw(); return m;
  },
  /* ---------- 给一名角色的一个部位挑装备 ---------- */
  pick(h, p, done) {
    const d = Save.d, H = G.HERO[h]; Snd.play('click'); const m = App.modal(`<h3>${H.n}的${G.PART[p]}</h3><div class="gr-ls"></div><div class="bt"><button class="btn w" data-x>关闭</button></div>`, 'lt-md lt-wide');
    const draw = () => {
      const cur = Gear.slots(d, h)[p], L = Gear.list(d).filter(i => d.bag[i].p === p), now = Gear.slots(d, h), s0 = Core.stat(h, d.own[h], Grow.lv(d, h)), g0 = Gear.of(d, h), sc = i => { const T = now.slice(); T[p] = i; return Gear.score(h, T.filter(Boolean).map(k => d.bag[k])); }; L.sort((a, b) => (b === cur) - (a === cur) || sc(b) - sc(a)); const y = $('.gr-ls', m).scrollTop;
      $('.gr-ls', m).innerHTML = L.length ? L.map(i => {
        const it = d.bag[i], w = Gear.who(d, i), T = now.slice(); T[p] = i; const g = Gear.sum(T.filter(Boolean).map(k => d.bag[k])), dt = (k, n) => { const v = Math.round(s0[k] * (1 + g[k])) - Math.round(s0[k] * (1 + g0[k])); return v ? `<i class="${v > 0 ? 'gr-hi' : 'gr-lo'}">${n} ${v > 0 ? '+' : ''}${v}</i>` : ''; }, on = i === cur, eff = dt('atk', '攻击') + dt('hp', '生命'), set = g.set && g.set !== g0.set ? `<i class="gr-hi">凑齐「${G.SET[g.set].n}」</i>` : '';
        return `<div class="${on ? 'gr-on' : ''}"><button class="gr-ib" data-l="${i}" aria-label="${Gear.name(it)}的详情">${this.icon(it, { who: w && w !== h ? w : '' })}</button><div><b class="gr-t${it.q}">${Gear.name(it)}</b><small>${G.SET[it.s].n}${w && w !== h ? ` · ${G.HERO[w].n}正穿着` : ''}</small><em>${Gear.say(it)}</em></div><p>${on ? '<i>穿着中</i>' : eff + set || '<i>没有变化</i>'}</p><button class="btn ${on ? 'w' : ''}" data-w="${i}">${on ? '卸下' : '穿上'}</button></div>`;
      }).join('') : `<p class="fl-nil">还没有${G.PART[p]}。打关卡有几率掉落，首领关最容易出</p>`; $('.gr-ls', m).scrollTop = y;
      $$('[data-l]', m).forEach(b => b.onclick = () => this.look(b.dataset.l, () => { draw(); if (done) done(); }, h)); $$('[data-w]', m).forEach(b => b.onclick = () => { const i = b.dataset.w; i === cur ? Gear.bare(d, h, p) : Gear.wear(d, h, i); Save.put(); Snd.play(i === cur ? 'draw' : 'buff', { vol: .8 }); if (done) done(); i === cur ? draw() : m.close(); });
    }; this.need().then(() => { if (m.isConnected) draw(); }); return m;
  },
  /* ---------- 角色详情：装备页 ---------- */
  tabGear(h) {
    const d = Save.d, S = Gear.slots(d, h), g = Gear.of(d, h), c = {}; for (const i of S) if (i) { const s = d.bag[i].s; c[s] = (c[s] || 0) + 1; } const L = Object.keys(c).sort((a, b) => c[b] - c[a]), any = Gear.hint(d, h);
    return `<div class="gr-sl">${S.map((i, p) => { const it = i && d.bag[i], new1 = !it && Gear.list(d).some(k => d.bag[k].p === p && !Gear.who(d, k)); return `<button data-p="${p}" class="${it ? 'gr-b' + it.q : 'gr-no'}" aria-label="${G.PART[p]}">${it ? this.icon(it) : `<span class="gr-ic gr-em">${ic(PIC[p], 'gr-ph')}<u>＋</u></span>`}<span><small>${G.PART[p]}</small><b class="${it ? 'gr-t' + it.q : ''}">${it ? Gear.name(it) : new1 ? '点一下穿上' : '还没有装备'}</b><em>${it ? Gear.say(it) : ''}</em></span>${new1 ? '<u class="gr-dot"></u>' : ''}</button>`; }).join('')}</div>
      <div class="gr-st">${L.length ? L.map(s => `<div class="${c[s] === 3 ? 'gr-ok' : ''}" style="--gc:${G.SET[s].c}"><b>${G.SET[s].n}<small>${c[s]}/3</small></b><p>${G.SET[s].fx(c[s] === 3 ? g.v : 1)}</p></div>`).join('') : '<div><b>套装</b><p>三件同一套凑齐，会有额外效果。每个主题的关卡掉一套</p></div>'}</div>
      <div class="gr-bt"><button class="btn w" data-bag>去背包</button><button class="btn" data-auto ${any ? '' : 'disabled'}>${any ? '一键穿戴' : '已是最好的'}</button></div>`;
  },
  // 突破页：等级、经验、升级和突破条件
  tabBreak(h) {
    const d = Save.d, lv = Grow.lv(d, h), cap = Grow.cap(d, h), max = lv >= G.LV.max, stuck = Grow.stuck(d, h), xp = Grow.of(d, h)[1], need = G.LV.need(lv), n = max || stuck ? 0 : Grow.most(d, h), price = Grow.price(d, h), next = G.CAP[(d.brk[h] || 0) + 1], step = d.brk[h] || 0, a = Core.stat(h, d.own[h], cap), b = next ? Core.stat(h, d.own[h], next) : a;
    const need1 = (ok, t, v) => `<li class="${ok ? 'gr-ok' : ''}"><i>${ok ? '✓' : '·'}</i><span>${t}</span><b>${v}</b></li>`;
    return `<div class="lvb"><b><small>Lv</small>${lv}<small class="gr-cap"> / ${cap}</small></b><div class="xb"><s style="width:${max || stuck ? 100 : xp / need * 100}%"></s><em>${max ? '已满级' : stuck ? '要先突破' : `${xp} / ${need}`}</em></div>${max ? '' : `<button class="btn w" data-u="1" ${n ? '' : 'disabled'}>升 1 级</button><button class="btn" data-u="${n}" ${n > 1 ? '' : 'disabled'}>${n > 1 ? `升到 Lv ${lv + n}` : '一键升级'}</button>`}<small>备用经验 ${fmt(d.pool)}${max ? '' : stuck ? '，突破后就能继续用' : !n ? `，升下一级还差 ${fmt(Grow.cost(d, h, 1) - d.pool)}` : ''}</small></div>
      <div class="gr-br"><ol>${G.CAP.map((c, i) => `<li class="${i < step ? 'gr-ok' : i === step ? 'gr-now' : ''}"><b>${c}</b></li>`).join('')}</ol>${next ? `<div class="gr-br2"><ul>${need1(lv >= cap, '等级到上限', `${lv} / ${cap}`)}${need1(d.st >= price, '强化石', `${fmt(d.st)} / ${price}`)}</ul><p><span>突破后上限</span><b>${cap} → ${next} 级</b><span>满级攻击</span><b>${a.atk} → ${b.atk}</b><span>满级生命</span><b>${a.hp} → ${b.hp}</b></p></div><button class="btn gr-go" data-brk ${Grow.can(d, h) ? '' : 'disabled'}>${Grow.can(d, h) ? '突破' : lv < cap ? `升到 ${cap} 级后可以突破` : `强化石还差 ${price - d.st}`}</button>` : '<p class="gr-full">已经突破到最高，等级上限 100</p>'}</div>`;
  },
  /* ---------- 背包页：放在队伍页的「装备背包」标签里 ---------- */
  q: { p: '', q: '', s: '' },
  page(box) {
    const d = Save.d, q = this.q, chip = (k, v, t, c = '') => `<button class="gr-ch ${c}" data-k="${k}" data-v="${v}">${t}</button>`;
    box.innerHTML = `<header><div class="gr-fl">${chip('p', '', '全部')}${G.PART.map((n, i) => chip('p', i, ic(PIC[i]) + n)).join('')}<i></i>${Gear.Q.map((k, i) => chip('q', i, G.RAR[k].n, 'gr-c' + i)).reverse().join('')}</div><div class="gr-fl gr-sets">${Object.keys(G.SET).map(s => chip('s', s, G.SET[s].n)).join('')}</div></header><div class="gr-gd"></div><footer><span class="gr-cn"></span>${Eco.bar('t')}<button class="btn w" data-sc>批量分解</button><button class="btn" data-fa>一键合成</button></footer>`;
    const list = () => this.sort(d, Gear.list(d).filter(i => { const x = d.bag[i]; return (q.p === '' || x.p === +q.p) && (q.q === '' || x.q === +q.q) && (q.s === '' || x.s === q.s); })), g = $('.gr-gd', box);
    const draw = () => {
      const L = list(), y = g.scrollTop, F = Gear.groups(d).length; $$('.gr-ch', box).forEach(b => b.classList.toggle('gr-sel', String(q[b.dataset.k]) === b.dataset.v)); g.innerHTML = L.length ? L.map(i => `<button data-i="${i}" aria-label="${Gear.name(d.bag[i])}">${this.icon(d.bag[i], { who: Gear.who(d, i) })}<small class="gr-t${d.bag[i].q}">${Gear.name(d.bag[i])}</small></button>`).join('') : `<p class="fl-nil">${Gear.list(d).length ? '没有符合的装备，换个条件试试' : '背包还是空的。打关卡有几率掉装备，首领关最容易出'}</p>`; g.scrollTop = y;
      $('.gr-cn', box).textContent = `装备 ${Gear.list(d).length} / ${Gear.FULL}`; const fa = $('[data-fa]', box); fa.disabled = !F; $$('[data-i]', g).forEach(b => b.onclick = () => this.look(b.dataset.i, draw)); Eco.sync();
    };
    $$('.gr-ch', box).forEach(b => b.onclick = () => { const k = b.dataset.k, v = b.dataset.v; q[k] = String(q[k]) === v ? '' : v; Snd.play('click'); g.scrollTop = 0; draw(); }); Eco.wire(box);
    $('[data-fa]', box).onclick = () => { const n = Gear.fuseAll(d); if (!n) return; Save.put(); Snd.play('g_gold'); App.toast(`合成了 ${n} 次，用掉的强化石已退还`); draw(); };
    $('[data-sc]', box).onclick = () => { Snd.play('click'); const m = App.modal('<h3>批量分解</h3><p class="lt-tip">选要分解的级别。穿着的、强化过的不会动。</p><div class="gr-fl gr-sc"></div><p class="lt-need"></p><div class="bt"><button class="btn w" data-x>取消</button><button class="btn" data-y>分解</button></div>', 'lt-md small'), on = new Set([0]); const pick = () => Gear.list(d).filter(i => on.has(d.bag[i].q) && d.bag[i].l === 1 && !Gear.who(d, i)), dr = () => { $('.gr-sc', m).innerHTML = [0, 1, 2, 3].map(i => `<button class="gr-ch gr-c${i} ${on.has(i) ? 'gr-sel' : ''}" data-q="${i}">${G.RAR[Gear.Q[i]].n}</button>`).join(''); const L = pick(); $('.lt-need', m).innerHTML = L.length ? `${L.length} 件，换成 ${Eco.one('t', L.reduce((a, i) => a + Gear.worth(d.bag[i]), 0))}` : '没有可以分解的'; $('[data-y]', m).disabled = !L.length; $$('[data-q]', m).forEach(b => b.onclick = () => { const k = +b.dataset.q; Snd.play('click'); on.has(k) ? on.delete(k) : on.add(k); dr(); }); }; dr(); $('[data-y]', m).onclick = () => { const n = Gear.scrap(d, pick()); Save.put(); Snd.play('pop'); m.close(); App.toast(`得到 ${n} 强化石`); draw(); }; };
    this.need().then(() => { if (box.isConnected) draw(); }); draw();
  },
};
