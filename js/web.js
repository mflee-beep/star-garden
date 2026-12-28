/* 独立网页版才有的东西：请浏览器长期保留存档；在 iPhone 上教玩家把游戏加到主屏幕（iPhone 只有这样才能全屏）。
   claude.ai 的链接里不放这个文件。样式在 css/web.css，类名都以 wb- 开头 */
const Web = (() => {
  'use strict';
  const app = navigator.standalone === true || matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches, KEY = 'sg-web-tip';   // app：从主屏幕图标打开的
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7.5 7.5L12 3l4.5 4.5M6 11H5v10h14V11h-1" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  // 说明卡。done 有值：第一次打开，看完才开始载入游戏。没有：玩到一半点了全屏按钮
  function tip(done) {
    if (document.querySelector('.wb')) return; const old = !done && typeof Save !== 'undefined' && Save.d, w = document.createElement('div'); w.className = 'wb';
    w.innerHTML = `<div class="wb-c" role="dialog" aria-label="加到主屏幕"><div class="wb-h"><img src="icon-180.png" alt="" width="64" height="64"><div><b>星庭誓约</b><p>加到主屏幕，就能全屏玩</p></div></div>
      <ol><li>点浏览器的分享按钮 ${SHARE}<small>没看到的话，先点「···」</small></li><li>往下找，选「添加到主屏幕」</li><li>以后从主屏幕的图标打开</li></ol>
      <p class="wb-n">${old ? '主屏幕图标和浏览器的存档是分开的。先到首页「存档」复制存档码，从图标打开后，在教程第一页点「我有存档」粘贴一次。' : '建议先加好再开始玩：主屏幕图标和浏览器的存档是分开的。'}</p>
      <button type="button">${done ? '先在浏览器里玩' : '知道了'}</button></div>`;
    w.querySelector('button').onclick = () => { w.remove(); if (done) { set(KEY, 1); done(); } }; document.body.appendChild(w);
  }
  function start(go) {
    document.documentElement.classList.toggle('wb-app', app); try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch (e) { }
    if (App.ios && !app && !document.documentElement.requestFullscreen && !get(KEY) && !get('star-garden-1')) tip(go); else go();
  }
  return { app, tip, start };
})();
window.Web = Web;
