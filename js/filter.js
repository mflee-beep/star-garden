/* 角色页和编队页共用的筛选：星阶、定位、属性各一个下拉，可以同时选，几个条件一起算。
   用法：Sift.html() 放进带 fl-bar 的盒子里，再 Sift.bind(盒子, q, 选择变了以后调用的函数)。q 是 { rar, role, ele }，空字符串表示不限。
   属性前面的小徽章在 pack/elico.js（elem/make.py 顺便做的），没载入好时先用颜色圆标。样式在 css/filter.css，下拉的底子在 css/theme.css */
const Sift = (() => {
  'use strict';
  // 属性的顺序和编队页的克制图一样；以后加了新属性会自动接在后面
  const ORD = ['fire', 'water', 'wind', 'wood', 'ice', 'earth', 'thunder', 'light', 'dark', 'blade'], els = () => [...ORD.filter(k => G.EL[k]), ...Object.keys(G.EL).filter(k => !ORD.includes(k))];
  const badge = k => { const u = Pack.url('ei_' + k), e = G.EL[k]; return `<i class="fl-em${u ? ' im' : ''}" data-em="${k}" style="--a:${e.c};--b:${e.d}${u ? `;background-image:url('${u}')` : ''}">${u ? '' : e.n}</i>`; };
  // n 按钮上的字，a 选项上的标记，of 角色或怪物身上对应的字段
  const D = {
    rar: { n: '星阶', a: 'r', of: 'r', L: () => ['prism', 'red', 'gold', 'purple', 'blue'], t: k => G.RAR[k].n, i: () => '<i class="fl-dot"></i>', on: k => G.RAR[k].n, c: k => ' r-' + k },
    role: { n: '定位', a: 'o', of: 'role', L: () => ['atk', 'def', 'heal', 'sup', 'ctl'], t: k => G.ROLE[k].n, i: k => ic(k), on: k => ic(k) + G.ROLE[k].n, c: () => '' },
    ele: { n: '属性', a: 'e', of: 'el', L: els, t: k => G.EL[k].n, i: badge, on: k => badge(k) + G.EL[k].n, c: () => '' },
  }, K = Object.keys(D);
  return {
    none: () => ({ rar: '', role: '', ele: '' }),
    any: q => K.some(d => q[d]),
    ok: (q, x) => K.every(d => !q[d] || x[D[d].of] === q[d]),
    html: () => K.map(d => `<div class="fl-w" data-w="${d}"><button class="fl-b fl-dd" data-d="${d}" aria-expanded="false"><span>${D[d].n}</span><i class="fl-ar" aria-hidden="true"></i></button><div class="fl-pop" hidden>${D[d].L().map(k => `<button class="fl-opt" data-${D[d].a}="${k}"${d === 'rar' ? ` style="--c:${G.RAR[k].c}"` : ''}>${D[d].i(k)}<span>${D[d].t(k)}</span></button>`).join('')}</div></div>`).join(''),
    bind(bar, q, cb) {
      let open = '', src = null, no = [];
      const W = d => $(`[data-w=${d}]`, bar), sync = (L, hide) => {
        if (L) { src = L; no = hide || []; }
        for (const d of K) {
          const w = W(d), b = $('.fl-dd', w), p = $('.fl-pop', w), v = q[d], O = $$('.fl-opt', p);
          // 名单里没有的选项不显示，比如怪物没有幻彩；hide 里写的整个下拉不要，怪物不分定位
          if (src) { O.forEach(o => { o.hidden = !src.some(x => x[D[d].of] === o.dataset[D[d].a]); }); w.hidden = no.includes(d) || O.every(o => o.hidden); }
          $('span', b).innerHTML = v ? D[d].on(v) : D[d].n; b.className = `fl-b fl-dd${v ? ' on' + D[d].c(v) : ''}${open === d ? ' fl-open' : ''}`; b.setAttribute('aria-expanded', String(open === d)); p.hidden = open !== d; O.forEach(o => o.classList.toggle('fl-sel', o.dataset[D[d].a] === v));
        }
      };
      for (const d of K) {
        $('.fl-dd', W(d)).onclick = () => { Snd.play('click'); open = open === d ? '' : d; sync(); };
        $$('.fl-opt', W(d)).forEach(o => o.onclick = () => { const k = o.dataset[D[d].a]; Snd.play('click'); q[d] = q[d] === k ? '' : k; open = ''; sync(); cb(); });
      }
      const out = e => { if (open && !e.target.closest('.fl-w')) { open = ''; sync(); } }; addEventListener('pointerdown', out);   // 点别处就收起
      Pack.load('elico').then(() => { if (!bar.isConnected) return; $$('.fl-em', bar).forEach(i => { i.outerHTML = badge(i.dataset.em); }); }).catch(() => { });
      sync(); return { sync, clear() { K.forEach(d => { q[d] = ''; }); open = ''; sync(); }, off() { removeEventListener('pointerdown', out); } };
    },
  };
})();
