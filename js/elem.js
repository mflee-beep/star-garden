/* 队伍页的属性克制图：右边一个徽章环，点开看整张教学图；第一次进队伍页自动打开一次，存档里用 seen.elem 记着。
   图在 pack/elem.js，由 elem/make.py 按 G.BEAT 画出来，改了克制关系要重跑一遍。样式在 css/elem.css */
(() => {
  'use strict';
  const T = App.scr.team, enter0 = T.enter;
  const open = () => {
    if ($('#over .modal')) return null;
    const say = Object.keys(G.BEAT).filter(k => k !== 'dark').map(k => k === 'light' ? '光和暗互相克制' : `${G.EL[k].n}克${G.BEAT[k].map(e => G.EL[e].n).join('、')}`).join('；');
    const m = App.modal(`<img class="te-m" src="${Pack.url('el_map')}" alt="属性克制。${say}。打自己克制的，伤害乘 ${G.ADV}；打克制自己的，伤害乘 ${G.DIS}" draggable="false"><button class="cl te-x" data-x aria-label="关闭">${ic('x')}</button>`, 'te');
    $('.te-m', m).onclick = () => { Snd.play('click'); m.close(); }; return m;
  };
  T.enter = function (r, o) {
    enter0.call(this, r, o);
    const b = el(`<button class="te-b te-off ${App.W < 1560 ? 'te-nar' : ''}" aria-label="看属性克制图"><i></i><b>属性克制</b></button>`); $('.sq-top', r).appendChild(b); b.onclick = () => { Snd.play('click'); open(); };
    // 图载入好才露出来；没有网络、载入不了就不放这个按钮
    Pack.load('elem').then(() => warm([Pack.url('el_ring'), Pack.url('el_map')], 1.5)).then(() => {
      if (!b.isConnected) return; $('i', b).style.backgroundImage = `url("${Pack.url('el_ring')}")`; b.classList.remove('te-off');
      const first = () => { if (!b.isConnected || Save.d.seen.elem) return; if (App.moving) { setTimeout(first, 80); return; } if (open()) { Save.d.seen.elem = 1; Save.put(); } }; first();
    }).catch(() => b.remove());
  };
})();
