/* 新手教程：瑾虹带着新玩家走一遍——招募、队伍、出战、放大招、集火，打赢后说明奖励，打通 1-10 再来祝贺一次。
   做法：每一帧按「第几步 + 现在在哪一页」算出该显示什么（plan），不靠一条写死的流程。所以刷新、断线、走岔了都能从当前这步接着来。
   进度：Save.d.seen.gd 是步骤号，做完是 100；gds 送过卷轴；gdx 说过 1-10 的祝贺。只有 Save.d.gn === 1 的新存档才进。
   画面：样式在 css/guide.css，类名都以 gd- 开头。暗幕用 clip-path 挖洞，洞里点得到，别处点不到；所有真实的点击和按键还会先过一遍 onClick、onKey。
   用到的按钮都写在 AT 里，页面改了选择器，只改这里 */
const Guide = (() => {
  'use strict';
  const END = 100, NEW = 'xingmei', DUO = ['herb', 'linglan'];
  const SAY = {
    1: '你好，我是瑾虹。星庭最近缺人手，你能来正好，省得我继续兼职跑腿。',
    2: '队里已有两位伙伴：鹿角药师白芷负责治疗，面无表情的女仆铃兰会举盾挡伤。',
    3: '光靠治疗和举盾，大概只能和敌人耗到天黑。队里还缺能打的，去「招募」看看吧。',
    4: '这张招募卷轴送你，算是星庭的见面礼。点「抽 1 次」，看看谁会响应。',
    5: '来的是占星师星魅，正好负责进攻。你这运气不错，比我当年手气好多了。',
    6: '人招到了就别让她站着看戏，去「队伍」让星魅上场吧。', 6.1: '点星魅卡片角上的「＋」，她就上场了。', 6.2: '星魅已经站进队伍了。治疗、举盾、进攻，三个人正好各管一样。',
    7: '队伍齐了，去第一关试试手吧。', 7.1: '第一关已经选好了。点「出战」，我在旁边看着你打。',
    8: '看到黄条攒满发光了吗？点一下角色就能放大招，亮了就用，不必省着。', 8.1: '有件事刚才没来得及说：黄条攒满发光的时候，点一下角色，就能放大招。',
    9: '想先解决谁，直接点一下那个敌人，全队就会先打它。省时又省力。',
    9.1: '没关系，第一场就当热身。再打一次试试。',
    10: '打得利落。每关第一次通关都有奖励，打赢精英和首领还会给招募卷轴。',
    11: '先定个小目标，一路打到第 10 关。打赢那里的首领，星庭备了一份大礼。',
    12: '打赢 1-10 了，恭喜你。这 4000 钻石收好，够你抽两次十连。',
  };
  const AT = {
    gacha: '.s-home .m2', team: '.s-home .m4', map: '.s-home .m1', back: '#scr .top .back',            // 首页三块牌子、各页的返回键
    one: '.s-gacha .go .one', pull: '#over .pull:not(.bye)', ok: '#over .pull:not(.bye) [data-a=ok]',   // 招募页：抽 1 次、抽卡画面、确定
    bag: `.s-team .sq-bag .sq-ad[data-id=${NEW}]`, seat: `.s-team .sq-seats .card[data-id=${NEW}]`, fight: '.s-team .tl [data-g]',   // 队伍页：星魅卡片角上的「＋」、上场的星魅、出战
    go: '.s-map .mi-go .go', again: '#over .rs [data-b=again]', prize: '#over .rs .lt-win', spd: '.s-fight .spd',   // 选关页的出战；结算页的再打一次、奖励；战斗里的速度
  };
  const LOCK = { k: 'lock', m: 'lock' }, OFF = { k: 'off', m: 'off' };
  let raf = 0, set0 = 0, L = null, cur = LOCK, t0 = 0, shown = 0, page = '', tp = 0, still = 0, rc = null, sig = '', chk = 0;
  let away = 0, b0 = null, held = 0, fired = 0, u0 = null, ok8 = 0, ok9 = 0, tc = 0, tw = 0, tq = 0;
  const now = () => performance.now(), sn = () => Save.d.seen || (Save.d.seen = {}), step = () => sn().gd || 0, U = v => (v * App.z).toFixed(2) + 'px';
  const won = n => !!Road.star(0, G.AT(0, n)), put = n => { sn().gd = n; Save.put(); };
  const late = () => step() >= END && !sn().gdx && won(10), live = () => !!Save.d && Save.d.gn === 1 && (step() < END || late());
  const pic = () => Pack.url('c_knight') || Pack.url('p_knight');

  /* ---------- 第几步该做什么 ----------
     返回 null 表示步骤变了，重算一次。m：talk 说话，点哪里都继续；aim 只能点亮着的那个；lock 什么都点不了；free 只能点 pass；off 完全放开 */
  const talk = (k, t, next, o = {}) => ({ k, m: 'talk', t, next, ...o });
  const aim = (k, q, t, fix, o = {}) => ({ k, m: 'aim', el: typeof q === 'string' ? $(q) : q, t, fix, ...o });
  const home = k => aim(k + 'back', AT.back, 0, () => App.go('home'));
  const to = n => { put(n); return null; };
  function done() { delete sn().elem; if (won(10)) sn().gdx = 1; put(END); return null; }   // 教程里压着没弹的属性克制图，下次进队伍页再自动打开
  function plan() {
    if (App.moving || !App.cur) return LOCK; if (away) { if ($('#over .modal:not(.bye)')) return OFF; away = 0; } const c = App.cur, n = step(), d = Save.d;
    if (n >= END) return c === 'home' || c === 'map' ? $('#over .modal:not(.bye)') ? OFF : talk('12', SAY[12], () => { sn().gdx = 1; Save.put(); }, { gem: 4000, w: 1100 }) : OFF;
    if (!n) { sn().fight = 1; sn().elem = 1; return to(1); }                                          // 战斗说明、克制图的自动弹窗和教程重复，先压住
    if (n < 7 && won(1)) return done();                                                               // 别的设备上早就打过了（云存档合并进来的），不再从头教
    if (c === 'fight') return battle(n);
    if (n >= 7 && n < 10 && won(1)) return to(10); if (n > 7 && n < 12 && !won(1)) return to(7);      // 战斗中途离开或刷新
    switch (n) {
      case 1: return talk('1', SAY[1], 2, { w: 900, bak: c === 'home' });
      case 2: return talk('2', SAY[2], 3, { cards: DUO, bak: c === 'home' });
      case 3: return c === 'gacha' ? to(4) : c === 'home' ? aim('3', AT.gacha, SAY[3], () => App.go('gacha')) : home(3);
      case 4: {
        const p = $(AT.pull); if (p) return p.classList.contains('fin') ? aim('4ok', AT.ok, 0, () => $(AT.ok) && $(AT.ok).click(), { w: 500, lite: 1 }) : { k: '4p', m: 'free', pass: AT.pull };
        if (d.own[NEW]) return to(5); if (c !== 'gacha') return c === 'home' ? aim('3', AT.gacha, SAY[3], () => App.go('gacha')) : home(4);
        api.scroll(); return aim('4', AT.one, SAY[4], () => App.scr.gacha.pull(1));
      }
      case 5: return $(AT.pull) ? aim('4ok', AT.ok, 0, () => $(AT.ok) && $(AT.ok).click()) : talk('5', SAY[5], 6, { cards: [NEW] });
      case 6: {
        const i = d.team.includes(NEW); if (c !== 'team') return c === 'home' ? aim('6', AT.team, SAY[6], () => App.go('team')) : aim('6b', AT.back, SAY[6], () => App.go('home'));
        return i ? talk('6s', SAY[6.2], 7, { show: $(AT.seat) }) : aim('6t', AT.bag, SAY[6.1], () => { if (d.team.length < 5) d.team.push(NEW); else d.team[d.team.length - 1] = NEW; Save.put(); });
      }
      case 7: {
        if (c === 'home') return aim('7', AT.map, SAY[7], () => App.go('map')); if (c === 'team') return aim('7t', AT.fight, SAY[7], () => App.go('map')); if (c !== 'map') return home(7);
        const M = App.scr.map; if (M.at && M.pick && M.at() !== G.AT(0, 1)) M.pick(0, 1); return aim('7m', AT.go, SAY[7.1], () => App.go('fight', { stage: G.AT(0, 1), tier: 0 }), { w: 500 });
      }
      case 10: return talk('10', SAY[10], 11); case 11: return talk('11', SAY[11], done);
    }
    return OFF;
  }
  /* ---------- 战斗里 ---------- */
  const hold = v => { if (held === v) return; held = v; tc = tw = tq = 0; try { const F = App.scr.fight; if (F.hold) F.hold(v); } catch (e) { console.warn(e); } };
  const man = v => { const q = $('.s-fight .bars'); if (q) q.classList.toggle('ub-man', !!v || !Save.d.auto); };   // 教大招时亮出头顶的“大招”小牌
  const hb = u => { const A = App.scr.fight.actors; if (A && A.get) { const a = A.get(u); return a ? a.hb : null; } return $(`.s-fight .hb[aria-label="${u.n}"]`); };
  // 动作都演完、镜头回正、血条也走到位了没有（规则是先算好再演的，血条对上才说明这一招演完了）。最多等 9 秒，免得一直等下去。rest 是战斗自己报的：这一轮真的演完、停在暂停上了，换波的空档不算。等到一次就算数（tq），免得提示闪一下又收起来
  function calm() {
    if (tq) return true; const c = Stage.cam, A = App.scr.fight.actors, t = now(); let q = App.scr.fight.rest !== false && c.z === 1 && Math.abs(c.x) + Math.abs(c.y) < 1 && !$('.s-fight .cut, .s-fight .bcut, .s-fight .bs, .s-fight .ban, .s-fight .skn');
    if (q && A) for (const a of A.values()) if (!a.dying && (Math.abs(a.ox) > 8 || Math.abs(a.dy) > 8 || a.vis < .9)) q = false; if (q && A) for (const [u, a] of A) { const s = a.bar && $('.hp s', a.bar); if (u.hp <= 0 ? !a.dying : s && s.style.width && Math.abs(parseFloat(s.style.width) - Math.max(0, u.hp / u.mhp * 100)) > .6) q = false; } if (!tw) tw = t; if (!q) tc = 0; else if (!tc) tc = t; return tq = tc && t - tc > 420 && t - tw > 900 || t - tw > 9000;
  }
  function battle(n) {
    const F = App.scr.fight, b = F.b, rs = $('#over .modal:not(.bye) .rs'); if (!b) return LOCK;
    if (b !== b0) { b0 = b; held = fired = tc = tw = tq = 0; if (!rs) return to(ok8 ? ok9 ? 10 : 9 : 8); }
    if (rs) return over(rs, n); if (b.over) { hold(0); man(0); return n < 10 ? LOCK : OFF; }
    if (n === 8) {
      if (fired) { if (u0.en < G.EN || u0.hp <= 0 || now() - fired > 5000) { ok8 = 1; fired = tc = tw = tq = 0; man(0); return to(9); } return LOCK; }
      const u = b.H.find(q => q.en >= G.EN && q.hp > 0); if (!u) { hold(0); tw = 0; return { k: '8w', m: 'free', pass: AT.spd }; }
      hold(1); if (!calm()) return LOCK; man(1); return aim('8', hb(u), SAY[8], () => { ok8 = 1; man(0); put(9); }, { up: 46, hit() { fired = now(); u0 = u; hold(0); } });
    }
    if (n === 9) {
      const E = b.E.filter(u => u.hp > 0 && hb(u)); if (!E.length) { hold(0); tc = tw = tq = 0; return LOCK; }   // 这一波打完了，等下一波上来再教
      hold(1); if (!calm()) return LOCK; const u = E.find(q => q !== b.focus && open(hb(q))) || E.find(q => q !== b.focus) || E[0], k = u0 && E.includes(u0) ? u0 : u0 = u; if (b.focus === k && !shown) b.focus = null;
      return aim('9', hb(k), SAY[9], () => { ok9 = 1; put(10); hold(0); }, { hit() { ok9 = 1; put(10); hold(0); } });
    }
    hold(0); return OFF;
  }
  function over(rs, n) {
    hold(0); if (rs.classList.contains('lose')) return aim('9lose', AT.again, SAY[9.1], () => App.go('fight', { stage: G.AT(0, 1), tier: 0 }), { w: 1500 }); if (n < 10) return to(10); if (!rs.classList.contains('rz-go') && now() - t0 < 5000) return LOCK;
    if (!ok8) return talk('8n', SAY[8.1], () => { ok8 = 1; }, { w: 1500 }); if (!ok9) return talk('9n', SAY[9], () => { ok9 = 1; }); return n === 10 ? talk('10', SAY[10], 11, { show: $(AT.prize) || $('#over .rs .rz-chips'), w: 1500 }) : talk('11', SAY[11], done);
  }

  /* ---------- 画面 ---------- */
  function build() {
    L = el(`<div class="gd"><i class="gd-veil"></i><i class="gd-ring"><b></b><b></b></i><i class="gd-arw"><svg viewBox="0 0 60 84" aria-hidden="true"><path d="M30 80L6 44H20V24L30 12L40 24V44H54Z" fill="#ffe9b4" stroke="#6b4a18" stroke-width="3" stroke-linejoin="round"/><path d="M30 68L16 49H25V27L30 20Z" fill="#d79a3c"/><path d="M30 0L35 6L30 12L25 6Z" fill="#fff6da" stroke="#a98446" stroke-width="1.5"/></svg></i><div class="gd-cards"></div>
      <div class="gd-box" role="dialog" aria-live="polite" aria-label="瑾虹"><span class="gd-pic"><img alt="" draggable="false"></span><b class="gd-nm">瑾虹<small>王庭骑士</small></b><p></p><em class="gd-hint"></em></div><button class="btn w gd-bak">我有存档</button></div>`); $('#stage').appendChild(L); $('.gd-veil', L).onclick = () => { };   // iPhone 只给“能点的东西”发 click：自己有点击处理，或者鼠标样式是手。少了这个，点哪里都没反应
  }
  const visual = p => p.m === 'talk' || p.m === 'aim';
  function hide() { if (L) L.classList.remove('gd-on', 'gd-say', 'gd-hole'); shown = 0; sig = ''; }
  // 元素在画面坐标里的位置。画面转了 90 度也对
  function box(e) { if (!e || !e.isConnected) return null; const q = e.getBoundingClientRect(); if (q.width < 4 || q.height < 4) return null; const [a, b] = App.pt({ clientX: q.left, clientY: q.top }), [c, d] = App.pt({ clientX: q.right, clientY: q.bottom }); return { x: Math.min(a, c), y: Math.min(b, d), w: Math.abs(c - a), h: Math.abs(d - b) }; }
  // 元素正中间有没有被别的东西盖住
  function open(e) { const q = e.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!t && (e.contains(t) || L && L.contains(t)); }
  const area = () => { const ex = Math.max(0, (Stage.full[0] - App.W) / 2), ey = Math.max(0, (Stage.full[1] - 1080) / 2), s = getComputedStyle($('#stage')), v = k => parseFloat(s.getPropertyValue(k)) / App.z || 0; return { ex, ey, l: v('--sl') || -ex, r: App.W - (v('--sr') || -ex), t: v('--st') || -ey, b: 1080 - (v('--sb') || -ey) }; };
  function paint(p) {
    const s = $('p', L), i = $('.gd-pic img', L), u = pic(); L.classList.toggle('gd-say', !!p.t); L.classList.toggle('gd-tk', p.m === 'talk'); L.classList.toggle('gd-lt', !!p.lite); L.classList.toggle('gd-sv', !!p.bak); if (p.t) { s.innerHTML = p.t.replace(/「([^」]+)」/g, '<b>「$1」</b>').replace(/[^，。？：]+[，。？：]*/g, '<span>$&</span>'); s.classList.remove('gd-in'); void s.offsetWidth; s.classList.add('gd-in'); $('.gd-hint', L).textContent = p.m === 'talk' ? (App.real ? '点一下继续' : '点击任意处继续') : (App.real ? '点一下亮着的地方' : '点击亮着的地方'); }
    if (u && i.src !== u) { i.src = u; i.className = Pack.get('c_knight') ? 'gd-cut' : 'gd-sq'; }
    $('.gd-cards', L).innerHTML = p.gem ? `<div class="gd-gem"><svg viewBox="0 0 120 100" aria-hidden="true"><path d="M30 6H90L116 38L60 96L4 38Z" fill="#6fd0ff" stroke="#fff1c4" stroke-width="4" stroke-linejoin="round"/><path d="M30 6L42 38H4Z" fill="#a9e6ff"/><path d="M30 6H90L78 38H42Z" fill="#e6f9ff"/><path d="M90 6L116 38H78Z" fill="#8fdcff"/><path d="M42 38H78L60 96Z" fill="#46a9ee"/><path d="M4 38H42L60 96Z" fill="#7fd4ff"/></svg><b>${p.gem}</b><span>钻石</span></div>` : (p.cards || []).map(k => `<div class="gd-card">${card(k)}</div>`).join('');
    L.classList.add('gd-on'); sig = '';
  }
  const hit = (a, b, g = 0) => a.x < b.x + b.w + g && a.x + a.w > b.x - g && a.y < b.y + b.h + g && a.y + a.h > b.y - g;
  const cross = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  /* 摆位置：目标在哪、窗口多大，每次变了就重摆。对话框依次试左下、右下、左上、右上，宽的不行试窄的，挑第一个不挡目标的 */
  function lay(p, r) {
    const q = area(), S = App.S, fs = Math.min(48, Math.max(26, 14.6 / S)), pad = 12, W = App.W + q.ex * 2, H = 1080 + q.ey * 2, X = v => U(v + q.ex), Y = v => U(v + q.ey); $('.gd-bak', L).style.cssText = `top:${U(q.t + q.ey + 34)};right:${U(App.W + q.ex - q.r + 40)}`; L.style.cssText = `left:${U(-q.ex)};top:${U(-q.ey)};width:${U(W)};height:${U(H)};--gf:${U(fs)}`;
    let o = null; if (r) { const x = Math.max(-q.ex + 6, r.x - pad), y = Math.max(-q.ey + 6, r.y - pad - (p.up || 0) * (App.K * .4 + .6)); o = { x, y, w: Math.min(App.W + q.ex - 6, r.x + r.w + pad) - x, h: Math.min(1080 + q.ey - 6, r.y + r.h + pad) - y }; }
    const v = $('.gd-veil', L), g = $('.gd-ring', L), a = $('.gd-arw', L), bx = $('.gd-box', L), P = (x, y) => `${X(x)} ${Y(y)}`; L.classList.toggle('gd-hole', !!o);
    if (!o) v.style.clipPath = 'none'; else {
      const k = Math.min(o.w, o.h) / 2, rd = Math.abs(o.w - o.h) < 14 && o.w < 170 ? k : Math.min(k, 24), C = []; for (const [cx, cy, z] of [[o.x + o.w - rd, o.y + rd, -90], [o.x + o.w - rd, o.y + o.h - rd, 0], [o.x + rd, o.y + o.h - rd, 90], [o.x + rd, o.y + rd, 180]]) for (let i = 0; i <= 8; i++) { const t = (z + i * 11.25) * Math.PI / 180; C.push(P(cx + Math.cos(t) * rd, cy + Math.sin(t) * rd)); }
      v.style.clipPath = `polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,${C.join(',')},${C[0]},0 0)`; g.style.cssText = `left:${X(o.x)};top:${Y(o.y)};width:${U(o.w)};height:${U(o.h)};--gr:${U(rd)}`;
    }
    let B = null, I = null, right = 0; if (p.t) {
      const m = 40, z = App.z, L4 = [[0, 1], [1, 1], [0, 0], [1, 0]]; let best = 1e18, use = null;
      for (const [rt, bt] of L4) for (const w of [Math.min(44 * fs, App.W * .66), Math.min(33 * fs, App.W * .56)]) {
        if (best === 0) break; bx.style.width = U(w); bx.classList.toggle('gd-r', !!rt); const h = bx.offsetHeight / z, im = $('.gd-pic', bx), iw = im.offsetWidth / z, ih = im.offsetHeight / z, x = rt ? q.r - m - w : q.l + m, y = bt ? q.b - m * .8 - h : q.t + m * .5 + Math.max(0, ih - h), A = { x, y, w, h }, C = { x: rt ? x + w - iw : x, y: y + h - ih, w: iw, h: ih }, v = o ? cross(A, o) + cross(C, o) + (hit(A, o, 14) || hit(C, o, 14) ? 1 : 0) : 0; if (v < best) { best = v; use = [A, C, rt]; }
      }
      [B, I, right] = use; bx.style.width = U(B.w); bx.classList.toggle('gd-r', !!right); bx.style.left = X(B.x); bx.style.top = Y(B.y);
    }
    // 箭头：放在目标外侧有空、又不压对话框的一边
    a.style.display = o && p.m === 'aim' ? '' : 'none'; if (o && p.m === 'aim') {
      const w = fs * 2.1, h = fs * 2.9, cx = Math.max(q.l + w, Math.min(q.r - w, o.x + o.w / 2)), cy = Math.max(q.t + w, Math.min(q.b - w, o.y + o.h / 2)), T = [[cx, o.y - h * .62, 0], [o.x - h * .62, cy, -90], [o.x + o.w + h * .62, cy, 90], [cx, o.y + o.h + h * .62, 180], [cx, o.y + h * .7, 0]], fit = ([x, y]) => { const e = { x: x - h / 2, y: y - h / 2, w: h, h }; return e.x > q.l - 4 && e.x + h < q.r + 4 && e.y > q.t - 4 && e.y + h < q.b + 4 && !(B && (hit(e, B) || hit(e, I))); };
      const [x, y, t] = T.find(fit) || T[4]; a.style.cssText = `left:${X(x)};top:${Y(y)};width:${U(w)};height:${U(h)};--ga:${t}deg`;
    }
    const cs = $('.gd-cards', L); if (cs.firstChild) {
      const n = cs.children.length, gem = !!p.gem, x0 = B && !right ? I.x + I.w + 20 : q.l + 40, x1 = B && right ? I.x - 20 : q.r - 40, y1 = B ? B.y - fs * 1.6 : q.b, y0 = q.t + 40, h = Math.min(y1 - y0, gem ? 330 : 560, ((x1 - x0) - (n - 1) * 40) / n * 450 / 330), w = h * 330 / 450, tw = gem ? 0 : n * w + (n - 1) * 40;
      cs.style.cssText = `left:${X((x0 + x1) / 2 - tw / 2)};top:${Y((y0 + y1) / 2 - h / 2)};height:${U(h)};${gem ? '' : `width:${U(tw)};`}--gw:${U(w)};gap:${U(40)}`;
    }
  }
  // 首页看板娘也是瑾虹，教程里先把她和她的气泡收起来，免得同时出现两个
  function solo(v) { if (Mascot.on) Mascot.al = v ? 0 : 1; $('#stage').classList.toggle('gd-solo', !!v); }
  /* ---------- 每一帧 ---------- */
  function frame() {
    raf = 0; if (!live()) { hide(); cur = OFF; hold(0); solo(0); return; } raf = requestAnimationFrame(frame); if (!L) build();
    const t = now(); if (page !== App.cur || App.moving) { page = App.cur; tp = t; } let p = null; try { for (let i = 0; i < 6 && !p; i++) p = plan(); } catch (e) { if (set0++ < 3) console.warn('新手教程：', e); } p = p || LOCK;
    solo(p.m !== 'off');
    if (p.k !== cur.k) { cur = p; t0 = t; hide(); rc = null; still = 0; } else cur = { ...p, el: p.el || null }; if (!visual(p)) return;
    const e = p.el || p.show || null, r = box(e); if (p.m === 'aim' && !r) { if (shown) hide(); if (t - t0 > 6000) rescue(p); return; }
    if (r && rc && Math.abs(r.x - rc.x) + Math.abs(r.y - rc.y) + Math.abs(r.w - rc.w) + Math.abs(r.h - rc.h) < 2) still++; else still = 0; const mv = !rc || !r || Math.abs(r.x - rc.x) + Math.abs(r.y - rc.y) + Math.abs(r.w - rc.w) + Math.abs(r.h - rc.h) > .8; if (mv) rc = r;
    if (!shown) {
      const w = Math.max(p.w || 200, 420 - (t0 - tp)), pk = p.cards && !p.cards.every(k => Pack.url('f_' + k)); if (pk) ['cast', 'cast2'].forEach(k => Pack.load(k).catch(() => { }));
      if (t - t0 < w || r && still < 6 && t - t0 < 2200 || (pk || p.t && !pic()) && t - t0 < 4000) return; paint(p); shown = t; chk = t;
    }
    const s = [App.W, App.S, Stage.full, App.z, r && [r.x, r.y, r.w, r.h].map(v => v.toFixed(0)), !!pic()].join(); if (s !== sig) { if (pic() && !$('.gd-pic img', L).src) paint(p); lay(p, r); sig = s; }
    if (p.m === 'aim' && t - chk > 700) { chk = t; if (!open(e)) clear(); }
  }
  // 亮着的按钮被别的弹窗盖住：能关的就关掉
  function clear() { const m = $$('#over .modal:not(.bye)').pop(); if (m && !m.lock && m.close && !(cur.el && m.contains(cur.el))) m.close(); }
  // 要点的按钮一直没出现（页面改了、素材没到）：替玩家走这一步，不能卡死
  function rescue(p) { t0 = now(); console.warn('新手教程：找不到要点的按钮，直接走下一步', p.k); clear(); if (p.fix && !App.moving) p.fix(); }

  /* ---------- 点击和按键 ---------- */
  const stop = e => { e.stopPropagation(); if (e.cancelable && !/^touch|^pointer|^mouse|wheel|dblclick/.test(e.type)) e.preventDefault(); };
  const inside = e => { if (!rc) return false; const [x, y] = App.pt(e); return x > rc.x - 12 && x < rc.x + rc.w + 12 && y > rc.y - 12 && y < rc.y + rc.h + 12; };
  const pass = e => cur.m === 'off' || cur.m === 'free' && e.target.closest && !!e.target.closest(cur.pass) && !e.target.closest('[data-a=re]') || cur.m === 'aim' && shown && cur.el && cur.el.contains(e.target);
  function next() { const p = cur; Snd.play('click'); cur = LOCK; hide(); typeof p.next === 'function' ? p.next() : put(p.next); }
  function press() { const p = cur; cur = { k: 'did', m: 'lock' }; hide(); t0 = now(); if (p.hit) p.hit(); }
  function nudge() { if (!L) return; Snd.play('deny', { vol: .4 }); const g = $('.gd-ring', L); g.classList.remove('gd-nud'); void g.offsetWidth; g.classList.add('gd-nud'); }
  /* 保底：手指抬起后 0.3 秒还没等到 click（有的手机浏览器会吞掉），就当点了一下。真的 click 随后才到，就不再算第二次 */
  let clk = -1e9, fb = -1e9, ts = null;
  const out = e => !!e.target.closest && !!e.target.closest('.wb');   // 独立网页版的「加到主屏幕」说明卡盖在最上面，教程不拦它
  function onTouch(e) {
    if (!raf || !e.isTrusted || out(e)) return; const c = e.changedTouches && e.changedTouches[0]; if (!c) return;
    if (e.type === 'touchstart') { ts = e.touches.length === 1 ? { x: c.clientX, y: c.clientY, t: now() } : null; return; }
    if (e.type === 'touchmove') { if (ts && Math.hypot(c.clientX - ts.x, c.clientY - ts.y) > 14) ts = null; return; }
    if (!ts || now() - ts.t > 900 || cur.m !== 'talk' && cur.m !== 'aim' || !shown) { ts = null; return; }
    const k = cur.k, up = now(), q = { type: 'click', isTrusted: true, cancelable: false, target: e.target, clientX: c.clientX, clientY: c.clientY, stopPropagation() { } }; ts = null;
    setTimeout(() => { if (clk >= up || cur.k !== k || !raf) return; if (cur.m === 'aim' && pass(q)) { const b = cur.el; fb = now(); b.click(); press(); return; } onClick(q); fb = now(); }, 300);
  }
  // 开头的「我有存档」：先让开，打开存档窗口。恢复了就从那份进度接着走，关掉就回到教程
  const isBak = e => !!e.target.closest && !!e.target.closest('.gd-bak');
  function bak() { away = 1; cur = OFF; hide(); SaveCode.open(); }
  function onClick(e) {
    if (out(e)) return; if (e.isTrusted && e instanceof Event) { clk = now(); if (raf && now() - fb < 400) { stop(e); return; } }
    if (!raf || !e.isTrusted || cur.m === 'off') return; if (shown && cur.bak && isBak(e)) { stop(e); Snd.play('click'); bak(); return; } if (pass(e)) { if (cur.m === 'aim') setTimeout(press, 0); return; }
    stop(e); if (!shown || now() - shown < 260) return; if (cur.m === 'talk') next(); else if (cur.m === 'aim') { if (inside(e)) { const q = cur.el; q.click(); press(); } else nudge(); }
  }
  function onDown(e) { if (!raf || !e.isTrusted || out(e) || pass(e)) return; stop(e); }
  function onKey(e) {
    if (!raf || !e.isTrusted || cur.m === 'off' || e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return; stop(e); if (e.type !== 'keydown' || e.repeat || !shown || now() - shown < 260 || !/^(Enter| |Spacebar|ArrowRight)$/.test(e.key)) return;
    if (cur.m === 'talk') next(); else if (cur.m === 'aim' && e.key !== 'ArrowRight' && cur.el) { const q = cur.el; q.click(); press(); }
  }
  let wired = 0; function wire0() { if (wired) return; wired = 1; addEventListener('click', onClick, true); for (const k of ['pointerdown', 'mousedown', 'touchstart', 'touchmove', 'wheel', 'dblclick']) addEventListener(k, onDown, { capture: true, passive: true }); for (const k of ['touchstart', 'touchmove', 'touchend']) addEventListener(k, onTouch, { capture: true, passive: true }); addEventListener('keydown', onKey, true); addEventListener('keyup', onKey, true); }
  function wake() { if (raf || !live()) return; wire0(); cur = LOCK; page = ''; Pack.load('sc_knight').catch(() => Pack.load('p_knight')).catch(() => { }); raf = requestAnimationFrame(frame); }

  const api = {
    SAY, AT, plan,
    get on() { return live() && (step() < END || cur.k === '12'); },
    get step() { return !live() ? 0 : step() < END ? step() || 1 : 12; },
    get key() { return cur.k; }, get mode() { return cur.m; }, get shown() { return !!shown; },
    // 首页进来后调用一次。换存档位以后再调用一次也行，会从那份存档的步骤接着来
    boot() { cancelAnimationFrame(raf); raf = 0; hide(); away = 0; b0 = u0 = null; held = fired = ok8 = ok9 = tc = tw = tq = 0; wake(); },
    hook(k, v) { if (!Save.d || Save.d.gn !== 1) return; if (k === 'full' && raf && step() === 8 && App.cur === 'fight' && !fired) hold(1); if (k === 'win' && v && v.first && step() > 7 && step() < 10) put(10); wake(); },
    // 送一张卷轴，只送一次。卷轴没了、人也没抽到（存档合并出的怪事），再补一张，不能卡住
    scroll() { const d = Save.d, s = sn(); if (s.gds && (d.own[NEW] || (d.sc || 0) > 0)) return; d.sc = (d.sc || 0) + 1; s.gds = 1; Save.put(); try { App.scr.gacha.sync(); } catch (e) { } },
    // 返回键、Esc：true 就别处理。第一场战斗教完、等结果的那段是放开的，可以照常暂停
    block() { return !!raf && this.on && cur.m !== 'off'; },
  };
  return api;
})();
window.Guide = Guide;
