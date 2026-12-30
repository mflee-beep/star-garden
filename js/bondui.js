/* 羁绊的界面：队伍页筛选那一行里的羁绊条、羁绊图鉴（图鉴页的一个标签，队伍页也能直接弹出来看）、一组羁绊的详情（能一键换上）、角色详情里的一行、「怎么玩」里的一段。
   规则和文字都在 bond.js，这里只读 n 名字、m 成员、s 效果、big、over。样式在 css/bond.css，类名都以 bd- 开头。
   别的页面用到的入口：BondUI.bar(队伍页)、BondUI.page(图鉴里的盒子)、BondUI.row(角色)、BondUI.wire(面板)、BondUI.help()、BondUI.dex()、BondUI.one(编号) */
const BondUI = (() => {
  'use strict';
  ICON.bond = '<g fill="none" stroke="currentColor" stroke-width="2.6"><circle cx="8.6" cy="12" r="5.8"/><path d="M13.400 8.100A5.800 5.800 0 1 1 13.400 15.900" stroke-linecap="round"/></g>';
  const PCT = () => `+${Math.round(G.BONDUP * 100)}%`, team = () => Save.d.team, own = k => !!Save.d.own[k], rank = q => (q.big ? 100 : 0) + q.m.length;
  const LIST = () => G.BOND.slice().sort((a, b) => rank(b) - rank(a));                                   // 天穹三誓最前，三人组其次，双人组在后；同类按资料里的先后
  const tint = q => { const e = q.m.map(k => G.EL[G.HERO[k].el]); return `--a:${e[0].c};--b:${e[e.length - 1].c};--d:${e[0].d}`; };
  const pic = (k, c = '') => `<i class="bd-av r-${G.HERO[k].r} ${c}">${face(k)}</i>`, face = k => { const u = Pack.url('f_' + k); return `<img ${u ? `src="${u}"` : `data-bf="${k}"`} alt="${G.HERO[k].n}" draggable="false">`; };
  // 有的页面还没载入全部角色的小图，载好了再补上
  const fill = r => { if (!$('[data-bf]', r)) return; Promise.all(['cast', 'cast2'].map(p => Pack.load(p).catch(() => { }))).then(() => $$('[data-bf]', r).forEach(m => { const u = Pack.url('f_' + m.dataset.bf); if (u) { m.src = u; m.removeAttribute('data-bf'); } })); };
  /* 这一组现在怎么样。on 生效中；in 被更大的一组包着（盾与羽、天穹三誓同时凑齐时）；can 人都有，能上场；no 还没拥有的人 */
  function state(q) { const T = team(), L = Bond.of(T), no = q.m.filter(k => !own(k)); return L.includes(q) ? { k: 'on', t: '生效中', no } : q.m.every(k => T.includes(k)) ? { k: 'in', t: `已并入${L.find(x => (x.over || []).includes(q.id)).n}`, no } : no.length ? { k: 'no', t: `未拥有 ${no.length} 人`, no } : { k: 'can', t: '可以上场', no }; }
  /* 把一组人换上场：有空位就补上，没有就换下最合适的一个。尽量不拆掉别的羁绊，不换掉唯一的恢复、防御，再挑战力最低的 */
  function plan(q) {
    const d = Save.d, T = d.team.slice(), add = q.m.filter(k => !T.includes(k)), out = []; if (add.some(k => !own(k))) return null;
    for (const k of add) {
      if (T.length < 5) { T.push(k); continue; } const L = Bond.of(T).filter(x => !(q.over || []).includes(x.id)), R = [...new Set([...T, ...q.m])], bad = x => (L.some(z => z.m.includes(x)) ? 1e9 : 0) + (['heal', 'def'].includes(G.HERO[x].role) && R.filter(i => G.HERO[i].role === G.HERO[x].role).length === 1 ? 1e8 : 0) + Core.mine(d, x);
      const x = T.filter(i => !q.m.includes(i)).sort((a, b) => bad(a) - bad(b))[0]; T[T.indexOf(x)] = k; out.push(x);
    } return { T, add, out };
  }
  const names = L => L.map(k => G.HERO[k].n).join('、');
  // 队伍或拥有的角色变了：把还开着的地方都换成新的
  function fresh() { if (App.cur === 'team') App.scr.team.draw(); else if (App.cur === 'map' && App.scr.map.info) App.scr.map.info(); $$('.bd-dex:not(.bye) .bd-list,.cx-bond .bd-list').forEach(x => { const y = x.scrollTop; list(x); x.scrollTop = y; }); $$('.modal:not(.bye) .bd-row').forEach(r => { const n = el(row(r.dataset.id)), b = $('.sq-go', r), on = team().includes(r.dataset.id); if (b) { b.textContent = on ? '下场' : '上场'; b.classList.toggle('w', on); n.appendChild(b); } r.replaceWith(n); wire(n.parentElement); }); }

  /* ---------- 队伍页 ---------- */
  let ro = null;
  function bar(r) {
    const nav = $('.sq-hd .fl-bar', r); if (!nav) return; let b = $('.bd-bar', r);
    if (!b) { b = el(`<div class="bd-bar"><button class="bd-go" aria-label="羁绊图鉴">${ic('bond')}<b>羁绊</b></button><div class="bd-cs"></div></div>`); nav.before(b); $('.bd-go', b).onclick = () => { Snd.play('click'); dex(); }; if (ro) ro.disconnect(); if (window.ResizeObserver) { ro = new ResizeObserver(() => { if (b.isConnected) fit(b); else ro.disconnect(); }); ro.observe(b); } }
    const T = team(), on = Bond.of(T).sort((x, y) => rank(y) - rank(x)), near = Bond.near(T, Save.d.own).sort((x, y) => rank(y.q) - rank(x.q));
    $('.bd-cs', b).innerHTML = on.map(q => `<button class="bd-c bd-on ${q.big ? 'bd-vow' : ''}" data-b="${q.id}" style="${tint(q)}" aria-label="羁绊${q.n}，生效中"><span class="bd-as">${q.m.map(k => pic(k)).join('')}</span><span class="bd-t"><b>${q.n}</b><small>${PCT()}</small></span></button>`).join('') + near.map(({ q, miss }) => `<button class="bd-c ${q.big ? 'bd-vow' : ''}" data-b="${q.id}" style="${tint(q)}" aria-label="羁绊${q.n}，还差${G.HERO[miss[0]].n}"><span class="bd-as">${q.m.map(k => pic(k, k === miss[0] ? 'bd-miss' : '')).join('')}</span><span class="bd-t"><b>${q.n}</b><small>差${G.HERO[miss[0]].n}</small></span></button>`).join('') || `<p class="bd-nil">指定的角色同队，有加成和合击</p>`;
    $$('.bd-c', b).forEach(x => x.onclick = () => { Snd.play('click'); one(x.dataset.b); }); fill(b); fit(b);
  }
  // 放不下：先挤一挤（bd-tight：头像叠紧、生效的不写加成），再收起来几组，后面写还有几组，点了去图鉴
  function fit(b) {
    const c = $('.bd-cs', b), L = $$('.bd-c', c), o = $('.bd-more', c), w = () => c.scrollWidth > c.clientWidth + 1; if (o) o.remove(); b.classList.remove('bd-tight'); L.forEach(x => { x.hidden = false; }); const p = $('.bd-nil', c); if (p) { p.hidden = false; p.hidden = w(); return; } if (!w()) return; b.classList.add('bd-tight'); if (!w()) return;
    const m = el('<button class="bd-more" aria-label="更多羁绊"></button>'); c.appendChild(m); m.onclick = () => { Snd.play('click'); dex(); }; let n = 0; for (let i = L.length - 1; i >= 0; i--) { m.textContent = '+' + (n || 1); if (n && !w()) break; L[i].hidden = true; m.textContent = '+' + ++n; }
  }

  /* ---------- 图鉴 ---------- */
  const tile = q => { const s = state(q), T = team(); return `<button class="bd-k bd-n${q.m.length} ${q.big ? 'bd-big' : ''} bd-${s.k}" data-b="${q.id}" style="${tint(q)}"><span class="bd-ps">${q.m.map(k => `<i class="bd-p r-${G.HERO[k].r} ${own(k) ? '' : 'bd-dark'} ${T.includes(k) ? 'bd-up' : ''}">${face(k)}<b>${G.HERO[k].n}</b></i>`).join('')}</span><span class="bd-x"><strong>${q.n}</strong><em>${s.t}</em><span>${q.s}</span></span></button>`; };
  function list(x) { const L = LIST(), have = L.filter(q => q.m.every(own)).length, m = x.parentElement; x.innerHTML = L.map(tile).join(''); $('.bd-sum', m).innerHTML = `人已到齐 <b>${have}</b>/${L.length} 组　上场生效 <b>${Bond.of(team()).length}</b> 组`; $$('.bd-k', x).forEach(b => b.onclick = () => { Snd.play('click'); one(b.dataset.b); }); fill(x); }
  const body = () => `<p class="bd-lead"><span>同组的人都上场就生效，成员攻击、生命 ${PCT()}，可以叠加；每人都放过一次大招，就会自动放一次合击。</span><span class="bd-sum"></span></p><div class="bd-list"></div>`;
  function page(b) { b.innerHTML = body(); list($('.bd-list', b)); }
  function dex() { const m = App.modal(`<h3>羁绊图鉴</h3>${body()}<button class="cl" data-x aria-label="关闭">${ic('x')}</button>`, 'bd-m bd-dex'); list($('.bd-list', m)); return m; }

  /* ---------- 一组羁绊 ---------- */
  function one(id) {
    const q = Bond.get(id); if (!q) return null; const s = state(q), T = team(), p = s.k === 'can' ? plan(q) : null, small = (q.over || []).map(i => Bond.get(i)).filter(Boolean), big = G.BOND.find(x => (x.over || []).includes(id));
    const m = App.modal(`<h3>${q.n}<em class="bd-tag bd-${s.k}">${s.t}</em></h3><div class="bd-mem bd-n${q.m.length}">${q.m.map(k => `<div class="${own(k) ? '' : 'bd-dark'}" data-h="${k}" role="button" aria-label="${G.HERO[k].n}的详情">${Pack.url('f_' + k) ? card(k) : ''}<small class="${T.includes(k) ? 'bd-in' : ''}">${T.includes(k) ? '上场中' : own(k) ? '未上场' : '未拥有'}</small></div>`).join('')}</div>
      <dl class="bd-info"><dt>合击</dt><dd>${q.s}</dd><dt>加成</dt><dd>${names(q.m)}攻击、生命 ${PCT()}</dd>${small.length ? `<dt>说明</dt><dd>凑齐后，${small.map(x => `「${x.n}」`).join('')}不再另外计算</dd>` : big ? `<dt>说明</dt><dd>和「${big.n}」同时凑齐时，只算${big.n}</dd>` : ''}</dl>
      ${p ? `<p class="bd-sw">${names(p.add)}上场${p.out.length ? `，换下<b>${names(p.out)}</b>` : ''}</p>` : s.k === 'no' ? `<p class="bd-sw">还没有${names(s.no)}</p>` : ''}
      <div class="bt"><button class="btn w" data-x>关闭</button>${p ? '<button class="btn" data-sw>一键换上</button>' : s.k === 'no' ? '<button class="btn" data-gc>去招募</button>' : ''}</div>`, 'bd-m bd-one' + (q.big ? ' bd-vow' : '')); $('.box', m).style.cssText = tint(q);
    const sw = $('[data-sw]', m), gc = $('[data-gc]', m); if (sw) sw.onclick = () => { const z = plan(q); if (!z) return; Save.d.team = z.T; if (App.scr.team.pick) App.scr.team.pick = null; Save.put(); Snd.play('buff', { vol: .8 }); m.close(); fresh(); App.toast(`羁绊「${q.n}」生效`); }; if (gc) gc.onclick = () => App.go('gacha');
    if (!q.m.every(k => Pack.url('f_' + k))) Promise.all(['cast', 'cast2'].map(x => Pack.load(x).catch(() => { }))).then(() => $$('.bd-mem>div', m).forEach(x => { if (!$('.card', x)) x.insertAdjacentHTML('afterbegin', card(x.dataset.h)); }));
    if (!$('.modal.dtm:not(.bye)')) $$('.bd-mem>div', m).forEach(x => x.onclick = () => { Snd.play('click'); m.close(); Detail(x.dataset.h, fresh, { codex: App.cur === 'codex' }); }); return m;   // 从角色详情点进来的，就不再套一层详情
  }

  /* ---------- 角色详情、怎么玩 ---------- */
  const row = (id, x = '') => { const L = Bond.has(id).sort((a, b) => rank(b) - rank(a)); return `<div class="bd-row" data-id="${id}"><span>${ic('bond')}羁绊</span>${L.map(q => { const s = state(q); return `<button class="bd-c bd-r ${s.k === 'on' ? 'bd-on' : ''} ${q.big ? 'bd-vow' : ''}" data-b="${q.id}" style="${tint(q)}" aria-label="羁绊${q.n}，${s.t}"><span class="bd-as">${q.m.filter(k => k !== id).map(k => pic(k, own(k) ? '' : 'bd-dark')).join('')}</span><b>${q.n}</b></button>`; }).join('')}${x}</div>`; };
  const wire = r => { $$('.bd-row .bd-c', r).forEach(b => b.onclick = () => { Snd.play('click'); one(b.dataset.b); }); fill(r); };
  const help = () => `<section class="w"><h4>羁绊</h4><p>共 ${G.BOND.length} 组。同一组的两三名角色都上场就生效：成员攻击、生命 ${PCT()}，凑齐两组就叠加。组里每人都放过一次大招，就会自动放一次合击；有人倒下就放不出来。普通关卡每组一场最多放两次，第二次要成员再各放一次大招。无尽试炼开场有一次，每打完五波恢复一次，不累积，恢复后成员要再各放一次大招。星图远征每组一场一次。在图鉴里能看全部组合，在队伍页能一键换上。</p></section>`;
  return { bar, page, row, wire, help, dex, one, plan, state, fit };
})();
window.BondUI = BondUI;
