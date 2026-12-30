/* 存档码：把进度变成一串文字，存到聊天收藏或备忘录里；换手机、换浏览器或进度丢了，粘贴回来就能恢复。不需要账号，也不联网。
   格式：XT1-内容-校验。内容是 base64，只用字母、数字、加号和斜杠，聊天软件不会把它变成别的格式。样式在 css/savecode.css */
const SaveCode = (() => {
  'use strict';
  const int = (v, lo, hi) => { v = Math.floor(Number(v)); return v >= lo ? Math.min(hi, v) : lo; }, BIG = 1e9, CN = ['blue', 'purple', 'gold', 'red', 'prism'];
  const sum = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36).padStart(7, '0'); };
  /* 关卡成绩：每档难度一串数字，按主题和关卡顺序排，一位是一关的星数，末尾的 0 省掉。前面写明每个主题几关，以后加主题、加关卡也能读。顺序按 kn（先有的关在前），不按路上的第几关，所以 11 关时期的旧码照样能读 */
  const pack = best => G.PER + ':' + G.TIER.map((_, t) => { let s = ''; for (let h = 0; h < G.STAGE.filter(q => !q.endless).length / G.PER; h++) for (let n = 1; n <= G.PER; n++) s += best[G.KEY(t, G.BYK(h, n))] || 0; return s.replace(/0+$/, ''); }).join(';');
  const unpack = (s, best) => {
    const m = /^(\d{1,2}):([\d;]*)$/.exec(s); if (!m) { for (const q of s.split(',')) { const [k, v] = q.split('.'); if (/^\d{1,3}$/.test(k)) best[k] = int(v, 1, 3); } return; }   // 早先的存档码：难度*10+关卡.星数
    const per = +m[1]; m[2].split(';').slice(0, G.TIER.length).forEach((q, t) => [...q].forEach((v, i) => { const h = Math.floor(i / per), n = i % per + 1; if (!+v || n > G.PER) return; const x = G.BYK(h, n), st = G.STAGE[x]; if (st && !st.endless) best[G.KEY(t, x)] = int(v, 1, 3); }));
  };
  /* 第七段：钻石、卷轴、强化石、星尘、装备、突破、今天的次数、星星奖励。装备写成 [套装, 部位, 级别, 等级]，穿着的写第几件 */
  const mods = d => { const o = {}; Save.each((m, k) => { o[k] = m.pack(d); }); return o; }, SK = Object.keys(G.SET), more = d => { const I = Object.keys(d.bag); return JSON.stringify({ g: d.gem, s: d.sc, t: d.st, u: d.dust, b: I.map(i => { const x = d.bag[i]; return [SK.indexOf(x.s), x.p, x.q, x.l]; }), e: Object.fromEntries(Object.keys(d.eq).map(h => [h, d.eq[h].map(i => I.indexOf(i) + 1)])), k: d.brk, r: Object.keys(d.sr), f: d.fp, y: d.dry, i: d.gift, d: d.day, n: d.gn, m: mods(d) }).replace(/[^\x20-\x7e]|\|/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')); };
  const unmore = (s, d) => {
    let x; try { x = JSON.parse(s); } catch (e) { throw new Error('存档码有缺漏或改动，请重新复制一次'); } for (const [k, q] of [['gem', 'g'], ['sc', 's'], ['st', 't'], ['dust', 'u'], ['dry', 'y']]) d[k] = int(x[q], 0, BIG); d.fp = x.f ? 1 : 0; d.gift = x.i ? 1 : 0; d.gn = x.n ? 1 : 0; const I = [];
    for (const q of Array.isArray(x.b) ? x.b.slice(0, Gear.FULL) : []) { const s = SK[q[0]]; I.push(s ? Gear.put(d, s, int(q[1], 0, 2), int(q[2], 0, 4)) : 0); if (s) d.bag[I[I.length - 1]].l = int(q[3], 1, Gear.TOP); }
    for (const h in x.e || {}) if (Object.prototype.hasOwnProperty.call(G.HERO, h) && Array.isArray(x.e[h])) d.eq[h] = x.e[h].slice(0, 3).map(n => I[n - 1] || 0); for (const h in x.k || {}) if (Object.prototype.hasOwnProperty.call(G.HERO, h)) d.brk[h] = int(x.k[h], 0, G.BRK.length); for (const k of Array.isArray(x.r) ? x.r : []) if (/^\d-\d{1,2}-\d$/.test(k)) d.sr[k] = 1;
    if (x.d && x.d.d > 2e7 && x.d.r) d.day = { d: +x.d.d, r: x.d.r, g: +x.d.g || 0, w: +x.d.w || 0, b: +x.d.b || 0, u: +x.d.u || 0, c: x.d.c || {}, s: x.d.s || {} };
    // 新玩法的存档段。加金币之前的存档码没有这一段：当作老存档，补发首通的金币
    if (x.m && typeof x.m === 'object') Save.each((m, k) => { if (x.m[k] != null) m.unpack(d, x.m[k]); }); else d.cc = 0;
  };
  const make = d => {
    const own = Object.keys(d.own).map(k => [k, d.own[k], ...(d.lv[k] || [1, 0])].join('.')).join(','), best = pack(d.best);
    const s = btoa([Date.now().toString(36), own, d.team.join(','), best, [d.pool, d.tier, d.endless || 0, d.pulls, d.pg, d.pr, d.pp, d.seen.fight ? 1 : 0, Object.keys(d.seen.box || {}).join('.')].join(','), CN.map(k => d.cnt[k]).join(','), more(d)].join('|')).replace(/=+$/, ''); return `XT1-${s}-${sum(s)}`;
  };
  /* 读存档码。前后夹着别的字、中间被聊天软件换了行都没关系。读不出来就抛出能直接给玩家看的话 */
  const read = text => {
    const t = String(text).replace(/[\s\u200b-\u200f\u2060\ufeff]+/g, ''); if (!t) throw new Error('先把存档码粘贴到框里'); const m = /XT(\d+)-([A-Za-z0-9+/]+)-([0-9a-z]{7})/.exec(t);
    if (!m) throw new Error(/XT\d+-/.test(t) ? '存档码不完整，请从头到尾重新复制一次' : '这不是存档码。存档码以 XT1- 开头'); if (m[1] !== '1') throw new Error('这个存档码来自更新的版本，刷新游戏后再试'); if (sum(m[2]) !== m[3]) throw new Error('存档码有缺漏或改动，请重新复制一次');
    let P; try { P = atob(m[2]).split('|'); } catch (e) { P = []; } if (P.length !== 6 && P.length !== 7) throw new Error('存档码有缺漏或改动，请重新复制一次');
    const d = Save.fresh(), N = P[4].split(','), C = P[5].split(','); d.t = int(parseInt(P[0], 36), 0, 9e12); d.own = {}; d.lv = {};
    for (const q of P[1].split(',')) { const [k, s, l, x] = q.split('.'); if (!Object.prototype.hasOwnProperty.call(G.HERO, k)) continue; d.own[k] = int(s, 1, G.MAXSTAR); const L = int(l, 1, G.LV.max); d.lv[k] = [L, L >= G.LV.max ? 0 : int(x, 0, G.LV.need(L))]; }
    if (!Object.keys(d.own).length) throw new Error('存档码里没有角色，请重新复制一次');
    d.team = [...new Set(P[2].split(','))].filter(k => Object.prototype.hasOwnProperty.call(d.own, k)).slice(0, 5); unpack(P[3], d.best);
    d.pool = int(N[0], 0, BIG); d.tier = int(N[1], 0, G.TIER.length - 1); d.endless = int(N[2], 0, BIG); ['pulls', 'pg', 'pr', 'pp'].forEach((k, i) => d[k] = int(N[3 + i], 0, BIG)); if (N[7] === '1') d.seen.fight = 1; const bx = (N[8] || '').split('.').filter(k => /^\d-\d{1,2}$/.test(k)); if (bx.length) d.seen.box = Object.fromEntries(bx.map(k => [k, 1])); CN.forEach((k, i) => d.cnt[k] = int(C[i], 0, BIG)); if (P[6]) unmore(P[6], d); else d.ec = d.cc = 0;   // 老的存档码没有第七段：按取消无限抽之前的存档处理，补发首通奖励
    return Save.fix(d);
  };
  const info = d => ({ n: Object.keys(d.own).length, lv: Math.max(...Object.keys(d.own).map(k => (d.lv[k] || [1])[0])), st: Object.keys(d.best).length, pulls: d.pulls });
  const far = d => Object.keys(d.own).reduce((s, k) => s + (d.lv[k] || [1])[0] + d.own[k], 0) + Object.keys(d.best).length * 20 + d.pulls / 10;
  /* 合并：以走得更远的那份为主（队伍、难度跟它），角色、星级、等级、关卡两边取更好的，所以贴旧码也不会倒退。声音、速度和小提示保留这台设备的 */
  const join = (me, c) => {
    const a = far(c) >= far(me) ? c : me, b = a === c ? me : c, r = JSON.parse(JSON.stringify(a)); for (const k in b.own) r.own[k] = Math.max(r.own[k] || 0, b.own[k]); for (const k in b.lv) { const p = r.lv[k], q = b.lv[k]; if (!p || q[0] > p[0] || q[0] === p[0] && q[1] > p[1]) r.lv[k] = q.slice(); }
    for (const k in b.best) r.best[k] = Math.max(r.best[k] || 0, b.best[k]); r.pool = Math.max(a.pool, b.pool); for (const k in b.brk) r.brk[k] = Math.max(r.brk[k] || 0, b.brk[k]); r.sr = { ...b.sr, ...a.sr }; if (b.fp) r.fp = 1; if (b.gift) r.gift = 1; r.endless = Math.max(a.endless || 0, b.endless || 0); if (b.pulls > a.pulls) for (const k of ['pulls', 'pg', 'pr', 'pp', 'cnt']) r[k] = JSON.parse(JSON.stringify(b[k]));
    if (me.rz) r.rz = me.rz; r.hist = me.hist; for (const k of ['mus', 'sfx', 'vo', 'spd', 'auto']) r[k] = me[k]; r.seen = { ...c.seen, ...me.seen }; if (c.seen.box || me.seen.box) r.seen.box = { ...c.seen.box, ...me.seen.box }; Save.each(m => m.join(r, a, b)); delete r.bc; return Save.fix(r);
  };
  const day = t => { const d = new Date(t), z = n => String(n).padStart(2, '0'); return t ? `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${z(d.getHours())}:${z(d.getMinutes())}` : ''; };
  const line = q => `角色 ${q.n} 名 · 最高 ${q.lv} 级 · 通关 ${q.st} 关 · 招募 ${q.pulls} 次`;
  const touch = () => matchMedia('(pointer:coarse)').matches;
  // 复制：先用新接口，网页外框不允许时退回老办法；两种都不行就选中文字，让玩家自己复制
  const copy = async (box, s) => { try { await navigator.clipboard.writeText(s); return true; } catch (e) { } try { box.focus({ preventScroll: true }); box.select(); box.setSelectionRange(0, s.length); const ok = document.execCommand('copy'); if (ok) box.blur(); return ok; } catch (e) { return false; } };
  // 两个存档位。没在用的那份从本机读一眼，只看不改
  const slot = n => {
    const me = n === Save.slot, d = me ? Save.d : Save.local('star-garden-' + n), ok = d && (d.rz || 0) >= Save.EPOCH && Object.keys(d.own).length;
    return `<div class="${me ? 'svc-on' : ''}"><b>存档 ${n}${me ? '<i>正在玩</i>' : ''}</b><small>${ok ? `角色 ${Object.keys(d.own).length} 名 · 最高 ${Math.max(1, ...Object.keys(d.own).map(k => (d.lv[k] || [1])[0]))} 级 · 通关 ${Object.keys(d.best).length} 关${d.t > 1e12 ? `<br>${me ? '上次保存' : '保存于'} ${day(d.t)}` : ''}` : '这台设备上还没有进度'}</small>${me ? n === 2 ? '<button class="btn w" data-z>重新开始</button>' : '' : `<button class="btn" data-n="${n}">${ok ? '换到这份' : '从头开始'}</button>`}</div>`;
  };
  const ask = (t, p, y, f) => { Snd.play('click'); const c = App.modal(`<h3>${t}</h3><p class="lt-need">${p}</p><div class="bt"><button class="btn w" data-x>取消</button><button class="btn" data-y>${y}</button></div>`, 'lt-md small'); $('[data-y]', c).onclick = () => { Snd.play('click'); c.close(); f(); }; };
  function open() {
    const s = make(Save.d), m = App.modal(`<h3>存档</h3><div class="svc-s">${[1, 2].map(slot).join('')}</div><div class="svc-w"><section><h4>备份</h4><p>${Save.cloud ? '进度已跟着你的账号保存。也可以再留一份存档码。' : Save.lost ? '在这个链接里玩，浏览器一关进度就会清掉。离开前先复制存档码。' : '进度会自动保存在这台设备的这个浏览器里，下次打开接着玩。换手机时才用得到存档码。'}</p><textarea class="svc-t" readonly spellcheck="false" aria-label="我的存档码">${s}</textarea><small>${line(info(Save.d))}</small><button class="btn" data-c>复制存档码</button></section>
      <section class="svc-r"><h4>恢复</h4><p>把以前复制的存档码粘贴到这里。会和现在的进度合并，两边取更好的，不会倒退。</p><textarea class="svc-t" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" placeholder="XT1-…" aria-label="粘贴存档码"></textarea><small class="svc-e" role="status"></small><div class="svc-b"><button class="btn w" data-p>粘贴</button><button class="btn" data-r>恢复进度</button></div></section></div><div class="bt"><button class="btn w" data-x>关闭</button><button class="btn" data-k>立即保存</button></div>`, 'svc');
    $('[data-k]', m).onclick = () => { Snd.play('click'); const ok = Save.keep(), q = $('.svc-on', m); if (ok && q) { q.outerHTML = slot(Save.slot); wire(); } App.toast(!ok ? '没有存进去：这个浏览器不让保存，请先复制存档码' : Save.lost ? '已保存。关掉浏览器前，记得复制存档码' : '已保存'); };
    const go = $('[data-n]', m); let used = 0;
    if (go) go.onclick = () => { const n = +go.dataset.n; ask(`换到存档 ${n}？`, `存档 ${Save.slot} 会原样保留，随时能换回来。`, '换过去', () => { if (used++) return; $('#busy').classList.add('on'); Save.swap(n); }); };
    function wire() { const rz = $('[data-z]', m); if (rz) rz.onclick = () => ask('存档 2 重新开始？', '存档 2 的角色、等级、装备和关卡都会清空。存档 1 不受影响。', '清空', () => ask('真的要清空吗？', '清空以后找不回来。', '确定清空', () => { if (used++) return; $('#busy').classList.add('on'); Save.wipe(); })); } wire();
    const [mine, inp] = $$('textarea', m), err = $('.svc-e', m), say = (t, ok) => { err.textContent = t; err.classList.toggle('ok', !!ok); }; let got = null;
    for (const b of [mine, inp]) b.addEventListener('contextmenu', e => e.stopPropagation());   // 游戏里关掉了长按菜单，这两个框要留着，才能长按复制和粘贴
    mine.onclick = () => { mine.focus({ preventScroll: true }); mine.select(); };
    $('[data-c]', m).onclick = async () => { Snd.play('click'); if (await copy(mine, s)) App.toast('存档码已复制，粘贴到聊天或备忘录里存好'); else { mine.focus({ preventScroll: true }); mine.select(); App.toast(touch() ? '这里不能自动复制，请长按选中的文字，点“拷贝”' : '这里不能自动复制，文字已选中，请按 Ctrl+C'); } };
    const check = () => { try { got = read(inp.value); say(`${day(got.t)} 的备份：${line(info(got))}`, 1); return true; } catch (e) { got = null; say(inp.value.trim() ? e.message : ''); return false; } };
    inp.oninput = check;
    $('[data-p]', m).onclick = async () => { Snd.play('click'); try { const t = await navigator.clipboard.readText(); if (!t) throw 0; inp.value = t; check(); } catch (e) { inp.focus({ preventScroll: true }); App.toast(touch() ? '请长按输入框，点“粘贴”' : '请在输入框里按 Ctrl+V 粘贴'); } };
    $('[data-r]', m).onclick = () => { Snd.play('click'); if (!check()) { if (!inp.value.trim()) say('先把存档码粘贴到框里'); return; } inp.blur(); Save.d = join(Save.d, got); Save.put(); m.close(); App.toast('进度已恢复'); if (App.cur === 'home') App.go('home', { quiet: 1 }); };
  }
  // 手机弹出键盘时窗口会变矮，画面不要跟着缩小或转向；收起键盘后再重新排
  const typing = () => { const e = document.activeElement; return !!e && e.tagName === 'TEXTAREA' && !e.readOnly; }, fit = App.fit; App.fit = function () { if (typing() && touch()) return; return fit.apply(this, arguments); };
  addEventListener('focusout', e => { if (e.target.tagName === 'TEXTAREA') setTimeout(() => { if (!typing()) { scrollTo(0, 0); App.fit(); } }, 350); });
  return { make, read, join, open };
})();
