/* 独立网页版才有的东西：请浏览器长期保留存档；首页的「加到主屏幕」按钮。样式在 css/web.css，类名都以 wb- 开头。
   安卓、电脑：浏览器给了安装机会（beforeinstallprompt），点一下按钮再确认一次就装好。
   iPhone：苹果不给网页这种接口，只能出步骤。它的图标记住的是当时的网址，所以说明卡开着的时候把存档码放在网址的 # 后面，
   从图标第一次打开就能把进度接过去。iPhone 上不放 manifest，不然图标会改记 manifest 里的网址，进度就带不过去 */
const Web = (() => {
  'use strict';
  const app = navigator.standalone === true || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches, KEY = 'sg-web-tip', touch = matchMedia('(pointer:coarse)').matches, ios = App.ios;   // app：从主屏幕图标打开的
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const ADD = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 12.5V20a1.8 1.8 0 0 1-1.8 1.8H7.8A1.8 1.8 0 0 1 6 20V4a1.8 1.8 0 0 1 1.8-1.8H12M10.300 18.600h2.400M18 2.500v7M14.500 6h7"/></svg>';
  let ask = null, asked = null, added = 0;
  if (!ios) { const l = document.createElement('link'); l.rel = 'manifest'; l.href = 'manifest.webmanifest'; document.head.appendChild(l); }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (asked) asked(); mark(); });
  addEventListener('appinstalled', () => { added = 1; ask = null; mark(); const w = document.querySelector('.wb'); if (w) w.bye(); if (App.cur) App.toast('已加到主屏幕，从图标打开就是全屏', 5000); });
  // 等浏览器给安装机会，最多等 s 秒（刚打开网页时会晚一点才给）
  const wait = s => ask ? Promise.resolve(1) : new Promise(ok => { const t = setTimeout(() => { asked = null; ok(0); }, s * 1000); asked = () => { clearTimeout(t); asked = null; ok(1); }; });
  const bare = () => location.pathname + location.search;
  /* 说明卡。done 有值：第一次打开，看完才开始载入游戏。没有：玩到一半点了按钮 */
  function tip(done) {
    if (document.querySelector('.wb')) return; const old = !done && typeof Save !== 'undefined' && Save.d, w = document.createElement('div'), safari = /Safari\//.test(navigator.userAgent); w.className = 'wb';
    const how = ios ? `<li>点浏览器的分享按钮 ${SHARE}<small>${safari ? '没看到的话，先点「···」' : '先选「在 Safari 中打开」，再点分享'}</small></li><li>选「添加到主屏幕」<small>没看到的话，往下找，或点「更多」</small></li><li>以后从主屏幕的图标打开</li>` : `<li>点浏览器右上角的「⋮」</li><li>选「添加到主屏幕」或「安装应用」</li><li>以后从图标打开</li>`;
    w.innerHTML = `<div class="wb-c" role="dialog" aria-label="加到主屏幕"><div class="wb-h"><img src="icon-180.png" alt="" width="64" height="64"><div><b>星庭誓约</b><p>加到主屏幕，就能全屏玩</p></div></div>
      <ol ${ios ? '' : 'hidden'}>${how}</ol><div class="wb-b"><p class="wb-n">${!ios ? '点一下，再点「安装」就好。进度不用搬，直接接着玩。' : old ? '现在的进度会一起带过去。万一没带到，浏览器里的还在，用存档码搬一次就好。' : '建议先加好再开始玩，进度就都存在图标里。'}</p>
      ${ios ? '' : '<button type="button" class="wb-go">一键加到主屏幕</button>'}<button type="button" class="wb-x">${done ? '先在浏览器里玩' : ios ? '知道了' : '以后再说'}</button></div></div>`;
    if (ios && old) try { history.replaceState(history.state, '', bare() + '#save=' + encodeURIComponent(SaveCode.make(Save.d))); } catch (e) { }
    w.bye = () => { w.remove(); if (ios && old) try { history.replaceState(history.state, '', bare()); } catch (e) { } if (done) { set(KEY, 1); done(); done = null; } }; w.querySelector('.wb-x').onclick = w.bye;
    const go = w.querySelector('.wb-go'); if (go) go.onclick = async () => {
      const steps = () => { go.hidden = true; w.querySelector('ol').hidden = false; w.querySelector('.wb-n').textContent = '这个浏览器不能一键添加，照上面三步做就好。已经加过的，直接从图标打开；图标点了没反应，就把它卸载，再加一次。'; };
      go.disabled = true; go.textContent = '正在打开安装窗口…'; if (!await wait(3)) return steps();
      const e = ask; ask = null; const slow = setTimeout(steps, 5000);   // 点了一直没动静：改出步骤，不能让人干等
      try { await e.prompt(); const r = await e.userChoice; clearTimeout(slow); if (r && r.outcome === 'accepted') { added = 1; mark(); w.bye(); App.cur && App.toast('正在添加，稍等一会儿再到桌面找图标', 5000); return; } } catch (x) { clearTimeout(slow); return steps(); } go.disabled = false; go.textContent = '一键加到主屏幕';
    };
    document.body.appendChild(w);
  }
  // 首页右上角的按钮。电脑上要浏览器给了安装机会才出现
  function mark() {
    const n = document.querySelector('.s-home .tools'), b = document.querySelector('.wb-add'), on = !app && !added && (touch || ios || !!ask); document.documentElement.classList.toggle('wb-six', on && !ios);   // iPhone 上顶替全屏按钮；别的多出一个，左边的钻石栏要让一格
    if (!on || !n) { if (b) b.remove(); return; } if (b) return; const q = document.createElement('button'); q.className = 'h-rd wb-add'; q.setAttribute('aria-label', '加到主屏幕'); q.innerHTML = ADD; q.onclick = () => { Snd.play('click'); tip(); }; n.appendChild(q);
  }
  { const H = App.scr.home, f = H.enter; H.enter = function () { const r = f.apply(this, arguments); mark(); return r; }; }
  // 教程的暗幕盖住了首页的按钮。点在按钮的位置上，照样打开说明卡（「我有存档」压在上面时让给它）
  addEventListener('click', e => {
    if (!e.isTrusted || !window.Guide || !Guide.block() || document.querySelector('.wb') || e.target.closest && e.target.closest('.gd-bak,.gd-box')) return; const b = document.querySelector('.wb-add'), r = b && b.getBoundingClientRect();
    if (r && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { e.stopImmediatePropagation(); e.preventDefault(); tip(); }
  }, true);
  // 从 iPhone 图标第一次打开：网址里带着进度，这里还没有存档，就接过来。已经有存档就不动
  function carry() {
    const m = /^#save=(.+)$/.exec(location.hash); if (!m) return; if (app && !Save.local('star-garden-1')) try { const d = SaveCode.join(Save.fresh(), SaveCode.read(decodeURIComponent(m[1]))); d.t = Date.now(); const s = JSON.stringify(d); set('star-garden-1', s); set('star-garden-1b', s); } catch (e) { console.warn('进度没有带过来：', e); }
    try { history.replaceState(history.state, '', bare()); } catch (e) { }
  }
  // 安卓从图标打开：第一次点屏幕时进全屏、转横屏。这两样浏览器只准在玩家点的时候要，写进清单又会让小米打不开
  function first(e) {
    if (!e.isTrusted) return; removeEventListener('click', first, true); const d = document, x = d.documentElement; if (d.fullscreenElement || !x.requestFullscreen) return;
    try { const p = x.requestFullscreen({ navigationUI: 'hide' }); if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (q) { } }).catch(() => { }); } catch (q) { }
  }
  function start(go) {
    document.documentElement.classList.toggle('wb-ios', ios); if (app && touch && !ios) addEventListener('click', first, true); try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { }
    carry(); if ((ios || touch) && !app && !get(KEY) && !get('star-garden-1')) tip(go); else go();
  }
  return { app, tip, start };
})();
window.Web = Web;
