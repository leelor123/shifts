/* ============================================================
 * hol-summer.js — the summer holiday (HOLIDAY-THEMES-PLAN.md §14), the first week of July, in every language. On the
 * edge (the pay card's top, the sheet's top on the first screens), on a strip of sand: by day a big colourful beach
 * umbrella, a beach ball and a sand bucket with its spade; at night the umbrella folded. The sky stays a plain summer
 * sky. On open the ball bounces, and again at a tap. Sticker: an ice lolly. The coin: sunglasses.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const f = (v) => +v.toFixed(2);
  const PANELS = ['#ff5a5f', '#ffd23f', '#22b5c9', '#ff5a5f', '#ffd23f', '#22b5c9'];
  // a fine dark edge on every shape: it reads on the white sheet, the near-black one and the navy card alike
  const INK = '#1b2a4a';

  /** the open umbrella's canopy, its top at (0, 0) and its scalloped edge 8 below, w its half width (drawn scaled) */
  function canopy(w, t) {
    let s = '';
    for (let i = 0; i < 6; i++) {
      const a = -w + (i * w) / 3, b = a + w / 3;
      s += `<path d="M0 0 Q${f(a * .92)} .6 ${f(a)} 8 Q${f((a + b) / 2)} 9.9 ${f(b)} 8 Q${f(b * .92)} .6 0 0 Z" fill="${t(PANELS[i])}" stroke="${INK}" stroke-opacity=".4" stroke-width=".32" stroke-linejoin="round"/>`;
    }
    // the shade under the edge, the knob on the top
    s += `<path d="M${f(-w)} 8 Q${f(-w * .83)} 9.9 ${f(-w * 2 / 3)} 8 Q${f(-w / 2)} 9.9 ${f(-w / 3)} 8 Q${f(-w / 6)} 9.9 0 8 Q${f(w / 6)} 9.9 ${f(w / 3)} 8 Q${f(w / 2)} 9.9 ${f(w * 2 / 3)} 8 Q${f(w * .83)} 9.9 ${f(w)} 8" fill="none" stroke="#000" stroke-opacity=".16" stroke-width=".7"/>`;
    return s + `<circle cx="0" cy="-.4" r="1.3" fill="${t('#ffffff')}" stroke="${INK}" stroke-opacity=".45" stroke-width=".32"/>`;
  }
  /** a pole from (x0, y0) to (x1, y1), w wide: white, with a dark edge */
  const pole = (x0, y0, x1, y1, w, t) => `<path d="M${f(x0)} ${f(y0)} L${f(x1)} ${f(y1)}" stroke="${t('#5b6478')}" stroke-width="${f(w + 1.6)}" stroke-linecap="round"/><path d="M${f(x0)} ${f(y0)} L${f(x1)} ${f(y1)}" stroke="${t('#f6f3ec')}" stroke-width="${f(w)}" stroke-linecap="round"/>`;
  /** the umbrella: its pole's foot at (x, g), L long, tilted `tilt` degrees, s its size */
  function umbrella(x, g, L, tilt, s, t) {
    const a = (tilt * Math.PI) / 180, tx = x + Math.sin(a) * L, ty = g - Math.cos(a) * L;
    return pole(x, g, tx, ty, 1.3 * s, t) + `<g transform="translate(${f(tx)} ${f(ty)}) rotate(${tilt}) scale(${s})">${canopy(17, t)}</g>`;
  }
  /** the umbrella closed for the night: the pole and the folded cloth around its top, its strap */
  function folded(x, g, L, s, t) {
    const top = g - L, E = `stroke="${INK}" stroke-opacity=".45" stroke-width="${f(.32 * s)}"`;
    return pole(x, g, x, top - 1.6 * s, 1.3 * s, t)
      + `<path d="M${f(x)} ${f(top)} C${f(x + 3.6 * s)} ${f(top + 6 * s)} ${f(x + 3.4 * s)} ${f(top + 13 * s)} ${f(x)} ${f(top + 19 * s)} C${f(x - 3.4 * s)} ${f(top + 13 * s)} ${f(x - 3.6 * s)} ${f(top + 6 * s)} ${f(x)} ${f(top)} Z" fill="${t(PANELS[0])}" ${E}/>`
      + `<path d="M${f(x + 1.2 * s)} ${f(top + 2 * s)} C${f(x + 2.4 * s)} ${f(top + 7 * s)} ${f(x + 2 * s)} ${f(top + 12 * s)} ${f(x + .4 * s)} ${f(top + 17 * s)}" stroke="${t(PANELS[1])}" stroke-width="${f(1.3 * s)}" fill="none" stroke-linecap="round"/>`
      + `<path d="M${f(x - 1.2 * s)} ${f(top + 2 * s)} C${f(x - 2.4 * s)} ${f(top + 7 * s)} ${f(x - 2 * s)} ${f(top + 12 * s)} ${f(x - .4 * s)} ${f(top + 17 * s)}" stroke="${t(PANELS[2])}" stroke-width="${f(1.3 * s)}" fill="none" stroke-linecap="round"/>`
      + `<rect x="${f(x - 2.8 * s)}" y="${f(top + 9 * s)}" width="${f(5.6 * s)}" height="${f(1.5 * s)}" rx="${f(.75 * s)}" fill="${t('#f6f3ec')}" ${E}/>`;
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
    s += `<circle cx="${f(cx + P[0])}" cy="${f(cy + P[1])}" r="${f(R * .16)}" fill="${t('#ffffff')}" stroke="${INK}" stroke-opacity=".3" stroke-width="${f(R * .03)}"/>`;
    // the round shade on its far side, the outline, the shine
    s += `<path d="M${f(cx + R * .94)} ${f(cy - R * .34)} A${f(R)} ${f(R)} 0 0 1 ${f(cx - R * .5)} ${f(cy + R * .87)} A${f(R * 1.05)} ${f(R * 1.05)} 0 0 0 ${f(cx + R * .94)} ${f(cy - R * .34)} Z" fill="${INK}" opacity=".14"/>`;
    s += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(R - R * .03)}" fill="none" stroke="${INK}" stroke-opacity=".5" stroke-width="${f(R * .06)}"/>`;
    return s + `<ellipse cx="${f(cx - R * .46)}" cy="${f(cy - R * .12)}" rx="${f(R * .16)}" ry="${f(R * .3)}" transform="rotate(20 ${f(cx - R * .46)} ${f(cy - R * .12)})" fill="#ffffff" opacity=".7"/>`;
  }
  /** the sand bucket standing on (x, g), full of sand, its handle up; the spade leaning on it */
  function bucket(x, g, t) {
    const E = `stroke="${INK}" stroke-opacity=".45" stroke-width="1.1" stroke-linejoin="round"`, top = g - 28;
    let s = `<path d="M${x - 16} ${top + 5} C${x - 16} ${top - 20} ${x + 16} ${top - 20} ${x + 16} ${top + 5}" fill="none" stroke="${t('#4d5566')}" stroke-width="2.2" stroke-linecap="round"/>`;
    // the sand heaped over its brim, the body, the rim band, a shine
    s += `<path d="M${x - 17} ${top + 1} Q${x - 9} ${top - 9} ${x + 1} ${top - 8} Q${x + 12} ${top - 7} ${x + 17} ${top + 1} Z" fill="${t('#f2d49b')}" ${E}/>`;
    s += `<path d="M${x - 18} ${top} H${x + 18} L${x + 14} ${g} H${x - 14} Z" fill="${t('#22b5c9')}" ${E}/>`;
    s += `<path d="M${x - 18} ${top} H${x + 18} L${x + 17.3} ${top + 5.4} H${x - 17.3} Z" fill="${t('#1690a4')}" ${E}/>`;
    s += `<path d="M${x - 11} ${top + 9} L${x - 9.4} ${g - 4}" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity=".45"/>`;
    // the spade, its blade in the sand, its handle against the bucket's side
    s += `<g transform="translate(${x + 22} ${g - 1}) rotate(22)"><path d="M0 -2 V-44" stroke="${t('#9c2a33')}" stroke-width="5" stroke-linecap="round"/><path d="M0 -2 V-44" stroke="${t('#ff5a5f')}" stroke-width="3" stroke-linecap="round"/>`
      + `<path d="M-5.4 -44 H5.4" stroke="${t('#9c2a33')}" stroke-width="5" stroke-linecap="round"/><path d="M-5.4 -44 H5.4" stroke="${t('#ff5a5f')}" stroke-width="3" stroke-linecap="round"/>`
      + `<path d="M-5.6 -15 Q0 -18 5.6 -15 L4.8 -1.6 Q0 2.4 -4.8 -1.6 Z" fill="${t('#ff5a5f')}" ${E}/></g>`;
    return s;
  }

  // the bounce: three hops, each lower (up under gravity: fast then slow; down: slow then fast), a squash at each
  // landing; it turns once in the air; its shadow shrinks while it is up. --bh: the unit of the hops' height.
  const OUT = 'animation-timing-function:cubic-bezier(.25,.46,.45,.94)', IN = 'animation-timing-function:cubic-bezier(.55,.085,.68,.53)';
  const Y = (k) => `translateY(calc(var(--bh,100%) * ${k}))`;
  const BOUNCE = '1.3s both';
  const css = [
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

  A.add('summer', {
    css,
    perch(look, h, o) {
      // the night (the holiday's own, from sunset): the umbrella folded, the colours a little deeper
      const n = !!look.lit, t = n || (o && o.night) ? (c) => A.mix(c, '#13224a', .12) : (c) => c;
      const bx = 214, R = 15.5, by = 78 - R;
      // a strip of sand along the edge, a few ripples in it
      let s = `<path d="M24 81 Q25 74.4 33 74 C90 72.4 140 75 196 73.6 S290 72.6 327 74 Q335 74.4 336 81 Z" fill="${t('#f2d49b')}" stroke="${t('#b98a45')}" stroke-width="1.1" stroke-linejoin="round"/>`
        + `<path d="M48 77.4 h9 M150 77.8 h7 M248 77.2 h8 M312 77.8 h6" stroke="${t('#d4ac68')}" stroke-width="1.4" stroke-linecap="round"/>`;
      // the umbrella: open by day with its shade on the sand, folded at night
      s += n ? folded(98, 77, 70, 3, t) : `<ellipse cx="114" cy="77.6" rx="40" ry="3" fill="#000" opacity=".16"/>` + umbrella(98, 77, 70, 9, 3, t);
      s += bucket(284, 78, t);
      let out = h.svg(s);
      // the ball: its shadow (a part: it shrinks while the ball is up), its hop, its turn inside it
      out += h.part('su-sh', `<ellipse cx="${bx}" cy="78" rx="13" ry="2.6" fill="#000" opacity=".22"/>`, h.origin(bx, 78));
      out += `<span class="hl su-bo" style="${h.origin(bx, 78)};--bh:21.5%"><span class="hl su-sp" style="${h.origin(bx, by)}"><svg viewBox="0 0 360 80" aria-hidden="true">${ball(bx, by, R, t)}</svg></span></span>`;
      return out;
    },
    // a tap anywhere on it: the ball bounces again
    perchZone: () => 'side',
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
