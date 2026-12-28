/* 华丽卡框。框图在 pack/frames.js，用 CSS 变量递给样式；每档一张，浏览器只解码一次。样式在 css/cards.css */
const CardArt = {
  put() {
    const u = k => `url("${Pack.url(k)}")`, s = document.createElement('style'); s.textContent = ['prism', 'red', 'gold', 'purple', 'blue'].map(k => `.r-${k}{--cf:${u('cf_' + k)};--cp:${u('pl_' + k)}}`).join('') + `.r-prism{--ca:${u('cf_aura')}}.fl{--cb:${u('back')}}`; document.head.appendChild(s);
  },
  // 幻彩多四层：背后的光晕、边框里流动的虹彩、卡面的镭射箔光、周围的星芒
  html(r, cf = '<i class="cf"></i>') { return r === 'prism' ? `<i class="cf-au"></i><i class="cf-fo"></i><i class="pz"></i>${cf}<i class="cf-cs"><i></i><i></i><i></i><i></i><i></i><i></i></i>` : cf; },
  // 详情页的大立绘，同一档的框，放进页面后再调用 grow 接长
  big(r, src, n, cls) { return `<div class="card cf-big r-${r} ${cls}"><div class="cf-ph"><img src="${src}" alt="${n}" draggable="false"></div>${this.html(r, `<canvas class="cf" data-r="${r}"></canvas>`)}<i class="rr"><b>${G.RAR[r].n}</b></i></div>`; },
  // 大立绘比卡牌更瘦高：在两段素边处按花纹的整周期接长框图，四角、翼冠和宝石都不会被拉变形
  async grow(m) {
    const c = $('canvas.cf', m), r = c.dataset.r, im = new Image(); im.src = Pack.url('cf_' + r); await im.decode();
    const W = im.width, H = im.height, P = r === 'prism' ? 52 : 14, A = 388, B = r === 'prism' ? 700 : 668, k = Math.max(0, Math.round((W * c.offsetHeight / c.offsetWidth - H) / 2 / P)), X = k * P, g = (c.width = W, c.height = H + X * 2, c.getContext('2d')), d = (y, h, to) => g.drawImage(im, 0, y, W, h, 0, to, W, h);
    d(0, A, 0); for (let i = 0; i < k; i++) { d(A, P, A + i * P); d(B, P, B + X + i * P); } d(A, B - A, A + X); d(B, H - B, B + X * 2);
  },
};
