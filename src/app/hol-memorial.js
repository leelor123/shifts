/* ============================================================
 * hol-memorial.js — the memorial days (HOLIDAY-THEMES-PLAN.md §8 Yom HaShoah, §9 Yom HaZikaron, §18 7 October, §21 the
 * state memorial day for the fallen of the Swords of Iron war). One drawing for all four: a memorial candle in its
 * glass, as lit at home in Israel, standing alone in the middle of the edge (the pay card's top on home, the sheet's
 * on the first screens), burning day and night. The sky turns black and white by itself (hol-base: .hol-mono); the
 * candle is drawn in its own quiet colours, and only its flame and the light it gives are warm (.hol-keep). The flame
 * moves slowly all the time, and that is the only motion: nothing on open, nothing at a tap (the tap gives the phone's
 * buzz only), no sticker, no costume. Tisha B'Av (§15) is grey with no candle: it has no drawing here.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  // the candle stands at the middle of the edge, a little larger than drawn below (its own units: the foot at 0,0)
  const CX = 180, FOOT = 80, K = 1.1, FLAME = { y: -39.5, w: 14, h: 26 };
  const at = (y) => +(FOOT + y * K).toFixed(2);
  const g = (inner) => `<g transform="translate(${CX} ${FOOT}) scale(${K})">${inner}</g>`;

  // the glass (a little wider at its lip), the wax in it with its round side, the glass's thick foot, the lip seen from
  // the side, two highlights on the glass and the wick. Clear edges on any ground: a dark hairline round the glass, the
  // lip and the highlights in white. No ids (a gradient's id would make each drawing differ): flat shapes only.
  const GLASS = '<ellipse cx="0" cy="-.3" rx="20" ry="2.4" fill="#000000" opacity=".22"/>'
    + '<path d="M-18 -40 L-16 -3 Q-15.8 0 -13 0 L13 0 Q15.8 0 16 -3 L18 -40 Z" fill="#ffffff" fill-opacity=".16" stroke="#26272b" stroke-opacity=".45" stroke-width="1.3" stroke-linejoin="round"/>'
    + '<path d="M-14.8 -35 L-13.2 -4.5 Q-13 -3 -11.4 -3 L11.4 -3 Q13 -3 13.2 -4.5 L14.8 -35 Z" fill="#ece8e0"/>'
    + '<path d="M6 -35 L7.6 -3 L11.4 -3 Q13 -3 13.2 -4.5 L14.8 -35 Z" fill="#d6d0c4"/>'
    + '<path d="M-16 -3 Q-15.8 0 -13 0 L13 0 Q15.8 0 16 -3 Z" fill="#ffffff" opacity=".28"/>'
    + '<ellipse cx="0" cy="-35" rx="14.8" ry="2.6" fill="#ddd7ca"/><ellipse cx="0" cy="-34.7" rx="9.5" ry="1.6" fill="#d0c9bb"/>'
    + '<ellipse cx="0" cy="-40" rx="18" ry="2.4" fill="none" stroke="#ffffff" stroke-opacity=".8" stroke-width="1.3"/>'
    + '<path d="M-12.2 -32.5 L-10.9 -7" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity=".6"/><path d="M11.7 -31 L12.1 -22" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity=".38"/>'
    + '<path d="M0 -35 q.8 -3 -.3 -6.2" fill="none" stroke="#3a3530" stroke-width="1.9" stroke-linecap="round"/>';
  // the flame's light on the wax: its top glows warm (drawn), and the wax under it, fading down (a CSS gradient on a
  // box cut to the wax's shape, as % of the 360x80 drawing)
  const WARM = (night) => `<ellipse cx="0" cy="-35" rx="12" ry="2.2" fill="#ffe0a0" opacity="${night ? .7 : .55}"/>`;
  const pct = (lx, ly) => `${((CX + lx * K) / 360 * 100).toFixed(2)}% ${(at(ly) / 80 * 100).toFixed(2)}%`;
  const WAX = `polygon(${pct(-14.8, -35)},${pct(14.8, -35)},${pct(13.2, -4.5)},${pct(-13.2, -4.5)})`;
  const waxTop = at(-35) / 80 * 100;
  const waxLight = (a) => `linear-gradient(rgba(255,207,122,${a}) ${waxTop.toFixed(1)}%,rgba(255,207,122,${(a * .4).toFixed(2)}) ${(waxTop + 11).toFixed(1)}%,rgba(255,207,122,0) ${(waxTop + 27).toFixed(1)}%)`;
  // the flame: a drop with a light core, as the Hanukkah candles' and the siren screen's, with a deeper edge so it reads
  // on a pale sky too
  const drop = (x, y, w, h, fill) => `<path d="M${x} ${y - h} C${x + w * .62} ${y - h * .45} ${x + w * .5} ${y} ${x} ${y} C${x - w * .5} ${y} ${x - w * .62} ${y - h * .45} ${x} ${y - h} Z" fill="${fill}"/>`;
  const FIRE = drop(0, FLAME.y + .6, FLAME.w + 1.6, FLAME.h + 1.4, '#f59f2a') + drop(0, FLAME.y, FLAME.w, FLAME.h, '#ffc93d') + drop(0, FLAME.y - .3, FLAME.w * .42, FLAME.h * .52, '#fff4cf');

  // the light around the flame: a soft radial light, by night a little stronger (a CSS gradient: no id, no hard disc).
  // Its box reaches 40 units above the drawing so the light fades out before any edge
  const fy = (at(FLAME.y - FLAME.h * .45) + 40) / 120 * 100;
  const glow = (a) => `radial-gradient(14.5% 43% at 50% ${fy.toFixed(1)}%,rgba(255,226,160,${a}),rgba(255,210,120,${(a * .42).toFixed(2)}) 35%,rgba(255,200,110,${(a * .13).toFixed(2)}) 66%,rgba(255,200,110,0))`;
  // the flame's slow life, all the time: a sway (5.2 s) and a breath (3.6 s), each a smooth sine through its rest pose
  // (none), so the two never repeat together. Its clock is the page's (--ph, as App.phase): every drawing of it moves
  // in step (the opening's sheet and the welcome's under it), and the screen's redraw keeps the live one
  const loop = (name, a, b) => `@keyframes ${name}{0%{transform:none;animation-timing-function:cubic-bezier(.61,1,.88,1)}25%{transform:${a};animation-timing-function:cubic-bezier(.37,0,.63,1)}75%{transform:${b};animation-timing-function:cubic-bezier(.12,0,.39,0)}100%{transform:none}}`;
  const css = [
    `.hol-perch .mm-glow{inset:-50% 0 0;background:${glow(.42)}}`,
    `.hol-perch .mm-glow.mm-n{background:${glow(.56)}}`,
    `.hol-perch .mm-wax{clip-path:${WAX};background:${waxLight(.34)}}`,
    `.hol-perch .mm-wax.mm-n{background:${waxLight(.46)}}`,
    '.mm-fl{animation:mm-sway 5.2s linear infinite;animation-delay:var(--ph,0ms)}',
    '.mm-fl2{animation:mm-breathe 3.6s linear infinite;animation-delay:var(--ph,0ms)}',
    loop('mm-sway', 'rotate(-4deg)', 'rotate(4deg)'),
    loop('mm-breathe', 'scale(.93,1.08)', 'scale(1.05,.94)'),
  ].join('');

  const art = {
    css,
    perch(look, h, o) {
      const night = !!(o && o.night), base = h.origin(CX, at(FLAME.y));
      const ph = Math.round(typeof performance !== 'undefined' && performance.now ? performance.now() : 0);
      return `<span class="hl mm-glow hol-keep${night ? ' mm-n' : ''}"></span>`
        + h.svg(g(GLASS))
        + `<span class="hl mm-wax hol-keep${night ? ' mm-n' : ''}"></span>`
        + h.part('mm-warm hol-keep', g(WARM(night)))
        + `<span class="hl mm-fl hol-keep" style="${base};--ph:-${ph}ms">${h.part('mm-fl2', g(FIRE), base)}</span>`;
    },
  };
  // one candle for every memorial day (Tisha B'Av has none: no drawing, so nothing is drawn)
  ['shoah', 'zikaron', 'oct7', 'ironswords'].forEach((id) => A.add(id, art));
})(typeof window !== 'undefined' ? window : globalThis);
