/* ============================================================
 * hol-summer.js — the summer holiday (HOLIDAY-THEMES-PLAN.md §14), the first week of July, in every language. By day a
 * colourful beach umbrella and a beach ball beside the house; at night a plain summer sky (no house, nothing added).
 * On open the ball bounces, and again at a tap. Sticker: an ice lolly. The coin: sunglasses.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const f = (v) => +v.toFixed(2);
  // the landscapes whose water reaches past the house's left (sky.js: Eilat's bay, the lake): the umbrella gets a strip
  // of the near shore to stand on
  const SHORE = { eilat: 1, lake: 1 };
  const shore = (x0, x1, g, col) => `<path d="M${f(x0)} ${f(g + 16)} Q${f(x0 + 3)} ${f(g - 3.4)} ${f(x0 + 14)} ${f(g - 3.6)} H${f(x1)} V${f(g + 16)} Z" fill="${col}"/>`;
  const PANELS = ['#ff5a5f', '#ffd23f', '#22b5c9', '#ff5a5f', '#ffd23f', '#22b5c9'];

  /** the open umbrella's canopy, its top at (0, 0) and its scalloped edge 8 below, w its half width */
  function canopy(w, t) {
    let s = '';
    for (let i = 0; i < 6; i++) {
      const a = -w + (i * w) / 3, b = a + w / 3;
      s += `<path d="M0 0 Q${f(a * .92)} .6 ${f(a)} 8 Q${f((a + b) / 2)} 9.9 ${f(b)} 8 Q${f(b * .92)} .6 0 0 Z" fill="${t(PANELS[i])}"/>`;
    }
    // the shade under the edge, the knob on the top
    s += `<path d="M${f(-w)} 8 Q${f(-w * .83)} 9.9 ${f(-w * 2 / 3)} 8 Q${f(-w / 2)} 9.9 ${f(-w / 3)} 8 Q${f(-w / 6)} 9.9 0 8 Q${f(w / 6)} 9.9 ${f(w / 3)} 8 Q${f(w / 2)} 9.9 ${f(w * 2 / 3)} 8 Q${f(w * .83)} 9.9 ${f(w)} 8" fill="none" stroke="#000" stroke-opacity=".14" stroke-width=".8"/>`;
    return s + `<circle cx="0" cy="-.4" r="1.3" fill="${t('#ffffff')}"/>`;
  }
  /** the umbrella: its pole's foot at (x, g), L long, tilted `tilt` degrees, s its size */
  function umbrella(x, g, L, tilt, s, t) {
    const a = (tilt * Math.PI) / 180, tx = x + Math.sin(a) * L, ty = g - Math.cos(a) * L;
    return `<path d="M${f(x)} ${f(g)} L${f(tx)} ${f(ty)}" stroke="${t('#f4f1ea')}" stroke-width="${f(1.3 * s)}" stroke-linecap="round"/>`
      + `<path d="M${f(x)} ${f(g)} L${f(x + Math.sin(a) * L * .35)} ${f(g - Math.cos(a) * L * .35)}" stroke="#000" stroke-opacity=".12" stroke-width="${f(1.3 * s)}" stroke-linecap="round"/>`
      + `<g transform="translate(${f(tx)} ${f(ty)}) rotate(${tilt}) scale(${s})">${canopy(17, t)}</g>`;
  }
  /** the umbrella closed for the night: the pole and the folded cloth around its top */
  function folded(x, g, L, s, t) {
    const top = g - L;
    return `<path d="M${f(x)} ${f(g)} V${f(top - 1.6 * s)}" stroke="${t('#f4f1ea')}" stroke-width="${f(1.3 * s)}" stroke-linecap="round"/>`
      + `<path d="M${f(x)} ${f(top)} C${f(x + 3.6 * s)} ${f(top + 6 * s)} ${f(x + 3.4 * s)} ${f(top + 13 * s)} ${f(x)} ${f(top + 19 * s)} C${f(x - 3.4 * s)} ${f(top + 13 * s)} ${f(x - 3.6 * s)} ${f(top + 6 * s)} ${f(x)} ${f(top)} Z" fill="${t(PANELS[0])}"/>`
      + `<path d="M${f(x + 1.2 * s)} ${f(top + 2 * s)} C${f(x + 2.4 * s)} ${f(top + 7 * s)} ${f(x + 2 * s)} ${f(top + 12 * s)} ${f(x + .4 * s)} ${f(top + 17 * s)}" stroke="${t(PANELS[1])}" stroke-width="${f(1.3 * s)}" fill="none" stroke-linecap="round"/>`
      + `<path d="M${f(x - 1.2 * s)} ${f(top + 2 * s)} C${f(x - 2.4 * s)} ${f(top + 7 * s)} ${f(x - 2 * s)} ${f(top + 12 * s)} ${f(x - .4 * s)} ${f(top + 17 * s)}" stroke="${t(PANELS[2])}" stroke-width="${f(1.3 * s)}" fill="none" stroke-linecap="round"/>`
      + `<rect x="${f(x - 2.6 * s)}" y="${f(top + 9 * s)}" width="${f(5.2 * s)}" height="${f(1.4 * s)}" rx="${f(.7 * s)}" fill="${t('#f4f1ea')}"/>`;
  }
  /** a beach ball at (cx, cy), radius R: six panels meeting at its pole (up and to the left), a cap and a shine */
  function ball(cx, cy, R, t) {
    const C = ['#ff4d4d', '#ffffff', '#ffc93c', '#ffffff', '#2d8cf0', '#ffffff'];
    const P = [-.3 * R, -.4 * R], pl = Math.hypot(P[0], P[1]);
    const rim = (k) => { const a = ((k * 60 - 100) * Math.PI) / 180; return [R * Math.cos(a), R * Math.sin(a)]; };
    // a seam from the pole to the rim bows away from the middle (a circle on a sphere, seen from the side)
    const ctrl = (E) => { const m = [(P[0] + E[0]) / 2, (P[1] + E[1]) / 2], l = Math.hypot(m[0], m[1]) || 1, want = (pl + R) / 2 * 1.08; return [2 * (m[0] / l) * want - (P[0] + E[0]) / 2, 2 * (m[1] / l) * want - (P[1] + E[1]) / 2]; };
    const pt = (p) => `${f(cx + p[0])} ${f(cy + p[1])}`;
    let s = `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R)}" fill="${t('#ffffff')}"/>`;
    for (let k = 0; k < 6; k++) {
      if (C[k] === '#ffffff') continue;
      const E1 = rim(k), E2 = rim(k + 1);
      s += `<path d="M${pt(P)} Q${pt(ctrl(E1))} ${pt(E1)} A${f(R)} ${f(R)} 0 0 1 ${pt(E2)} Q${pt(ctrl(E2))} ${pt(P)} Z" fill="${t(C[k])}"/>`;
    }
    s += `<circle cx="${f(cx + P[0])}" cy="${f(cy + P[1])}" r="${f(R * .16)}" fill="${t('#ffffff')}"/>`;
    // the round shade on its far side, the outline, the shine
    s += `<path d="M${f(cx + R * .94)} ${f(cy - R * .34)} A${f(R)} ${f(R)} 0 0 1 ${f(cx - R * .5)} ${f(cy + R * .87)} A${f(R * 1.05)} ${f(R * 1.05)} 0 0 0 ${f(cx + R * .94)} ${f(cy - R * .34)} Z" fill="#1b2a4a" opacity=".14"/>`;
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R - .25)}" fill="none" stroke="#1b2a4a" stroke-opacity=".22" stroke-width=".5"/>`;
    return s + `<ellipse cx="${f(cx - R * .46)}" cy="${f(cy - R * .12)}" rx="${f(R * .16)}" ry="${f(R * .3)}" transform="rotate(20 ${f(cx - R * .46)} ${f(cy - R * .12)})" fill="#ffffff" opacity=".7"/>`;
  }

  // the bounce: three hops, each lower (up under gravity: fast then slow; down: slow then fast), a squash at each
  // landing; it turns once in the air; its shadow shrinks while it is up. --bh: the height of one ball in its box.
  const OUT = 'animation-timing-function:cubic-bezier(.25,.46,.45,.94)', IN = 'animation-timing-function:cubic-bezier(.55,.085,.68,.53)';
  const Y = (k) => `translateY(calc(var(--bh,100%) * ${k}))`;
  const BOUNCE = '1.3s both';
  const css = [
    '.su-bo{transform-origin:50% 100%}.su-sp{transform-origin:50% 50%}.su-sh{transform-origin:50% 50%}',
    `.hol-play .su-bo{animation:su-bo ${BOUNCE};animation-delay:calc(.15s - var(--hp,0s))}`,
    `.hol-play .su-sp{animation:su-sp ${BOUNCE};animation-delay:calc(.15s - var(--hp,0s))}`,
    `.hol-play .su-sh{animation:su-sh ${BOUNCE};animation-delay:calc(.15s - var(--hp,0s))}`,
    `.hol-tap .su-bo{animation:su-bo ${BOUNCE}}.hol-tap .su-sp{animation:su-sp ${BOUNCE}}.hol-tap .su-sh{animation:su-sh ${BOUNCE}}`,
    `@keyframes su-bo{0%{transform:none;animation-timing-function:ease-out}6%{transform:${Y(0)} scale(1.14,.84);${OUT}}27.5%{transform:${Y(-2.4)} scale(.95,1.05);${IN}}`
      + `49%{transform:${Y(0)} scale(1.16,.84);${OUT}}62%{transform:${Y(-.9)} scale(1,1);${IN}}75%{transform:${Y(0)} scale(1.08,.92);${OUT}}`
      + `82%{transform:${Y(-.28)} scale(1,1);${IN}}89%{transform:${Y(0)} scale(1.03,.97);animation-timing-function:ease-out}100%{transform:none}}`,
    '@keyframes su-sp{0%,6%{transform:none;animation-timing-function:cubic-bezier(.45,0,.3,1)}75%,100%{transform:rotate(-360deg)}}',
    `@keyframes su-sh{0%{transform:none;opacity:1;animation-timing-function:ease-out}6%{transform:scale(1.1);opacity:1;${OUT}}27.5%{transform:scale(.48);opacity:.4;${IN}}`
      + `49%{transform:scale(1.12);opacity:1;${OUT}}62%{transform:scale(.76);opacity:.75;${IN}}75%{transform:scale(1.05);opacity:1;${OUT}}82%{transform:scale(.92);opacity:.92;${IN}}89%{transform:none;opacity:1}100%{transform:none;opacity:1}}`,
  ].join('');

  // the look of the moment is the night's: the shared layer asks lit() just before it draws the house, and the house
  // getter below answers from it (at night the sky is a plain summer sky: no house, nothing added)
  let night = false;
  const keep = (c) => c;

  A.add('summer', {
    css,
    lit(look) { night = !!look.lit; return false; },
    get house() { return !night; },
    scene(c) {
      const hs = c.house;
      if (!hs || c.look.lit) return;
      const g = hs.base, ux = hs.x - 78, bx = hs.x - 42, R = 5.8;
      // the umbrella's shadow and the ball's (the ball's own part: it shrinks while the ball is up)
      const s = c.still();
      s.innerHTML = (SHORE[c.kind] ? shore(ux - 22, hs.x, g, c.near) : '') + `<ellipse cx="${f(ux + 4)}" cy="${f(g + 1.6)}" rx="15" ry="2" fill="#000" opacity=".16"/>` + umbrella(ux, g + 1.2, 30, 10, 1, keep);
      const sh = c.box('su-sh', bx - 5.5, g - 1.4, 11, 3);
      sh.innerHTML = `<ellipse cx="${f(bx)}" cy="${f(g + .1)}" rx="4.8" ry="1.15" fill="#000" opacity=".22"/>`;
      // the ball: its hop (a part), its turn inside it
      const hop = c.box('su-bo', bx - 6, g - 12, 12, 12);
      const spin = c.box('su-sp', bx - 6, g - 12, 12, 12, '', hop);
      spin.innerHTML = ball(bx, g - 6, R, keep);
    },
    home(look, h) {
      const n = !!look.lit, t = n ? (c) => A.mix(c, '#13224a', .14) : keep;
      const R = 8.2, by = 52.6 - R, bx = n ? 54 : 63;
      // a little dune of sand; by day the umbrella open over it, at night folded
      let s = h.svg(`<path d="M2 58 Q5 51.4 16 51.2 H64 Q75 51.4 78 58 Z" fill="${t('#f2d49b')}"/><path d="M8 54.6 h6 M30 55.6 h4 M58 55 h5" stroke="${t('#dcb877')}" stroke-width="1" stroke-linecap="round"/>`
        + (n ? folded(30, 55, 41, 1.25, t) : `<ellipse cx="30" cy="55.6" rx="18" ry="2" fill="#000" opacity=".14"/>` + umbrella(26, 55.5, 39, 10, 1.6, t)));
      s += h.part('su-sh', `<ellipse cx="${bx}" cy="53" rx="6.4" ry="1.5" fill="#000" opacity=".22"/>`, h.origin(bx, 53));
      s += `<span class="hl su-bo" style="${h.origin(bx, by + R)};--bh:${f((R * 2 / 60) * 100 * .7)}%"><span class="hl su-sp" style="${h.origin(bx, by)}"><svg viewBox="0 0 80 60" aria-hidden="true">${ball(bx, by, R, t)}</svg></span></span>`;
      return s;
    },
    homeZone: () => 'side',
    sticker(look, h) {
      // an ice lolly: three flavours in waves, a shine, the wooden stick
      const body = '<path d="M11.5 13.5 a8.5 8.5 0 0 1 17 0 V29 a2.4 2.4 0 0 1 -2.4 2.4 H13.9 a2.4 2.4 0 0 1 -2.4 -2.4 Z" fill="none"/>';
      const stick = '<rect x="17.5" y="28" width="5" height="10" rx="2.5" fill="none"/>';
      return h.die(body + stick)
        + '<rect x="17.5" y="28" width="5" height="10" rx="2.5" fill="#e3b77a"/><path d="M20 31 V36" stroke="#c99752" stroke-width=".9" stroke-linecap="round"/>'
        + '<path d="M11.5 13.5 a8.5 8.5 0 0 1 17 0 V29 a2.4 2.4 0 0 1 -2.4 2.4 H13.9 a2.4 2.4 0 0 1 -2.4 -2.4 Z" fill="#ffd23f"/>'
        + '<path d="M11.5 21.6 q2.1 1.8 4.25 0 t4.25 0 t4.25 0 t4.25 0 V13.5 a8.5 8.5 0 0 0 -17 0 Z" fill="#ff9a3c"/>'
        + '<path d="M11.5 14 q2.1 1.8 4.25 0 t4.25 0 t4.25 0 t4.25 0 V13.5 a8.5 8.5 0 0 0 -17 0 Z" fill="#ff4f6d"/>'
        + '<path d="M15 10 V27" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity=".5"/>'
        + '<path d="M25.6 26.4 V28.6" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity=".45"/>';
    },
    costume() {
      // sunglasses: dark lenses in a coral frame, the arms to the sides of the head, a glint on each lens
      const L = 'M33 53 Q45 50.6 57 53 Q58 67 45.5 68.6 Q32.6 67 33 53 Z', Rl = 'M87 53 Q75 50.6 63 53 Q62 67 74.5 68.6 Q87.4 67 87 53 Z';
      return {
        eyes: 'happy',
        face: '<defs><linearGradient id="su-lens" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4766"/><stop offset="1" stop-color="#121a2e"/></linearGradient></defs>'
          + '<path d="M33.4 56 L21.5 53.4 M86.6 56 L98.5 53.4" stroke="#ff4b5c" stroke-width="2.6" stroke-linecap="round"/>'
          + `<path d="${L}" fill="url(#su-lens)" stroke="#ff4b5c" stroke-width="2.6" stroke-linejoin="round"/><path d="${Rl}" fill="url(#su-lens)" stroke="#ff4b5c" stroke-width="2.6" stroke-linejoin="round"/>`
          + '<path d="M56.6 55.4 Q60 52.6 63.4 55.4" fill="none" stroke="#ff4b5c" stroke-width="2.6" stroke-linecap="round"/>'
          + '<path d="M38 57.6 L43.4 54.6 M38.6 62 L47.6 56.6 M68 57.6 L73.4 54.6 M68.6 62 L77.6 56.6" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" opacity=".55"/>',
      };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
