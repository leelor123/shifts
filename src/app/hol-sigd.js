/* ============================================================
 * hol-sigd.js — Sigd, in Amharic (HOLIDAY-THEMES-PLAN.md §22). It stands on the pay card's top edge (and on the first
 * screens' sheet): a low green rise along the edge, and on it three big colourful umbrellas standing open, the kessim's
 * umbrellas of the day (bright panels meeting at a gold knob, a scalloped rim with gold tassels); the middle one is the
 * tallest. The whole day looks the same. On open the umbrellas open (each folds shut in a moment and springs open, one
 * after another); a tap spins the middle one (its panels go round and slow to a stop). Sticker: a colourful umbrella.
 * The coin: holds a colourful umbrella.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const f = (v) => +v.toFixed(2);
  const GOLD = '#f2c14e', GOLD2 = '#d9a233', POLE = '#5b3a1e';

  /** a canopy seen from the side, turned by th degrees: M panels round it, coloured in turn (cols), the ones in front
   *  drawn; their seams meet at the top, each panel's rim bows down in a scallop, gold tassels hang at the seams */
  function turned(cx, yb, w, hd, cols, M, th) {
    const top = yb - hd, step = 360 / M, P = cols.length, X = (a) => cx + w * Math.sin((a * Math.PI) / 180);
    // a seam, a quarter of an ellipse from the top to the rim at x (straight in the middle), down or back up
    const seam = (x, down) => { const dx = x - cx; if (Math.abs(dx) < .05) return down ? `L${f(x)} ${f(yb)}` : `L${f(cx)} ${f(top)}`; return `A${f(Math.abs(dx))} ${f(hd)} 0 0 ${(dx > 0) === down ? 1 : 0} ${down ? f(x) + ' ' + f(yb) : f(cx) + ' ' + f(top)}`; };
    let o = '', fringe = '';
    for (let k = -1; k <= M / 2 + 1; k++) {
      const a = Math.max(th + k * step - 90, -90), b = Math.min(th + (k + 1) * step - 90, 90);
      if (b - a < .01) continue;
      const xa = X(a), xb = X(b), dip = (xb - xa) * .22;
      o += `<path d="M${f(cx)} ${f(top)} ${seam(xa, true)} Q${f((xa + xb) / 2)} ${f(yb + dip * 2)} ${f(xb)} ${f(yb)} ${seam(xb, false)} Z" fill="${cols[((k % P) + P) % P]}" stroke="rgba(0,0,0,.16)" stroke-width=".8" stroke-linejoin="round"/>`;
      if (xb - xa > w * .15) fringe += `<circle cx="${f((xa + xb) / 2)}" cy="${f(yb + dip + w * .07)}" r="${f(w * .045)}"/>`;
      if (a > -90 + .01) fringe += `<circle cx="${f(xa)}" cy="${f(yb + w * .02)}" r="${f(w * .055)}"/>`;
    }
    return o + `<g fill="${GOLD}" stroke="${GOLD2}" stroke-width=".5">${fringe}</g>`;
  }
  /** its roundness and its knob, over the turning panels: shade on the right, a gleam on the left, the gold knob */
  const finish = (cx, yb, w, hd) => {
    const top = yb - hd;
    return `<path d="M${f(cx)} ${f(top)} A${f(w)} ${f(hd)} 0 0 1 ${f(cx + w)} ${f(yb)} L${f(cx + w * .62)} ${f(yb)} A${f(w * .62)} ${f(hd)} 0 0 0 ${f(cx)} ${f(top)} Z" fill="#000000" opacity=".13"/>`
      + `<path d="M${f(cx - w * .62)} ${f(yb - hd * .38)} Q${f(cx - w * .5)} ${f(top + hd * .12)} ${f(cx - w * .12)} ${f(top + hd * .06)}" fill="none" stroke="#ffffff" stroke-width="${f(w * .07)}" stroke-linecap="round" opacity=".45"/>`
      + `<path d="M${f(cx)} ${f(top + .5)} v${f(-w * .1)}" stroke="${GOLD2}" stroke-width="${f(w * .08)}"/><circle cx="${f(cx)}" cy="${f(top - w * .13)}" r="${f(w * .085)}" fill="${GOLD}" stroke="${GOLD2}" stroke-width=".6"/>`;
  };

  /** the low rise along the edge: its outline, its side in the light, the top of its ridge; and its height at any x */
  function rise(cx, g, hw, ht) {
    const L = [[cx - hw, g + 2.5], [cx - hw * .55, g + 2.5], [cx - hw * .4, g - ht], [cx, g - ht]];
    const R = L.map(([x, y]) => [2 * cx - x, y]).reverse();
    const P = (p) => f(p[0]) + ' ' + f(p[1]);
    const ridge = `M${P(L[0])} C${P(L[1])} ${P(L[2])} ${P(L[3])} C${P(R[1])} ${P(R[2])} ${P(R[3])}`;
    const lit = `M${P(L[0])} C${P(L[1])} ${P(L[2])} ${P(L[3])} Q${f(cx - hw * .1)} ${f(g - ht * .3)} ${f(cx - hw * .3)} ${f(g + 2.5)} Z`;
    const bz = (t, i) => { const u = 1 - t; return u * u * u * L[0][i] + 3 * u * u * t * L[1][i] + 3 * u * t * t * L[2][i] + t * t * t * L[3][i]; };
    const at = (x) => { const lx = x > cx ? 2 * cx - x : x; let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (bz(m, 0) < lx) a = m; else b = m; } return bz((a + b) / 2, 1); };
    return { d: ridge + ' Z', ridge, lit, at };
  }

  // the three umbrellas: where, half width, height, the panels' colours and how many go round; the middle one spins
  const UMB = [
    { x: 92, w: 28, hd: 18, cols: ['#2f6fd6', '#f6c445'], M: 10 },
    { x: 180, w: 36, hd: 23, cols: ['#2f9e5a', '#f6c445', '#e0413a'], M: 12 },
    { x: 268, w: 28, hd: 18, cols: ['#d6336c', '#ff9f2e'], M: 10 },
  ];
  // the spin: the middle one's panels, drawn in PH turns of a quarter panel each (a whole round of its three colours),
  // shown in turn K times, quick at first and slowing to a stop on the first again
  const MID = UMB[1], PH = 4 * MID.cols.length, K = 2 * PH, T = 1.3;
  const at = (k) => T * (1 - Math.sqrt(1 - k / K));
  const pc = (t) => f((t / T) * 100) + '%';
  const spinKeys = [];
  for (let j = 0; j < PH; j++) {
    let s = `0%{opacity:${j ? 0 : 1}}`, v = j ? 0 : 1;
    for (let k = 1; k <= K; k++) { const n = k % PH === j ? 1 : 0; if (n !== v) { s += `${pc(at(k))}{opacity:${n}}`; v = n; } }
    spinKeys.push(`@keyframes sg-p${j}{${s}100%{opacity:${v}}}.hol-tap .sg-ph${j}{animation-name:sg-p${j}}`);
  }

  const css = [
    // on open: each folds shut in a moment and springs open (the first frame is the rest pose), one after another
    '@keyframes sg-open{0%{transform:none;animation-timing-function:cubic-bezier(.45,0,.7,.3)}26%{transform:scale(.2,1.22);animation-timing-function:cubic-bezier(.23,1,.32,1)}62%{transform:scale(1.07,.95);animation-timing-function:ease-in-out}80%{transform:scale(.98,1.01);animation-timing-function:ease-in-out}100%{transform:none}}',
    ...[.24, .1, .36].map((d, i) => `.hol-play .sg-u${i}{animation:sg-open 1.1s linear both;animation-delay:calc(${d}s - var(--hp,0s))}`),
    // a tap: the middle one's panels go round (its turns shown one at a time)
    '.sg-ph{opacity:0}.sg-ph0{opacity:1}',
    `.hol-tap .sg-ph{animation:sg-p0 ${T}s step-end both}`,
    ...spinKeys,
  ].join('');

  A.add('sigd', {
    css,
    perch(look, h) {
      // the rise along the edge, the poles standing on it, then each canopy its own part (it opens)
      const r = rise(180, 80, 150, 14);
      let s = `<path d="${r.d}" fill="#7fa86c"/><path d="${r.lit}" fill="#96bf82"/><path d="${r.ridge}" fill="none" stroke="#5c8a4b" stroke-width="1.2"/>`;
      const us = UMB.map((u, i) => { const foot = r.at(u.x) + 1; return Object.assign({ foot, yb: i === 1 ? 32 : foot - 30 }, u); });
      us.forEach((u, i) => { s += `<ellipse cx="${u.x}" cy="${f(u.foot)}" rx="${f(u.w * .3)}" ry="1.6" fill="#000000" opacity=".18"/><path d="M${u.x} ${f(u.yb)} V${f(u.foot)}" stroke="${POLE}" stroke-width="${i === 1 ? 3.2 : 2.6}" stroke-linecap="round"/>`; });
      let out = h.svg(s);
      us.forEach((u, i) => {
        const inner = i === 1
          ? Array.from({ length: PH }, (_, j) => h.part(`sg-ph sg-ph${j}`, turned(u.x, u.yb, u.w, u.hd, u.cols, u.M, (j * 360) / u.M / 4))).join('')
          : h.svg(turned(u.x, u.yb, u.w, u.hd, u.cols, u.M, 0));
        out += `<span class="hl sg-u${i}" style="${h.origin(u.x, u.yb - u.hd)}">${inner}${h.svg(finish(u.x, u.yb, u.w, u.hd))}</span>`;
      });
      return out;
    },
    sticker(look, h) {
      // a colourful umbrella: five bright panels meeting at the top, a scalloped gold rim, the pole and its hook
      return h.die(canopy(20, 20, 15.5, 12) + '<path d="M20 20 V33 q0 3.4 -3.2 3.4 q-2.6 0 -2.6 -2.6" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round"/>')
        + '<path d="M20 20 V33 q0 3.4 -3.2 3.4 q-2.6 0 -2.6 -2.6" fill="none" stroke="#6b4423" stroke-width="2.2" stroke-linecap="round"/>'
        + canopy(20, 20, 15.5, 12);
    },
    costume() {
      // a colourful umbrella in its right hand (the hand at 110, 56), leaning in over its head
      return {
        held: '<g transform="rotate(-15 110 56)">'
          + '<path d="M110 22 V62 q0 5 -4.5 5 q-3.6 0 -3.6 -3.4" fill="none" stroke="#6b4423" stroke-width="2.6" stroke-linecap="round"/>'
          + canopy(110, 24, 19, 15) + '</g>',
      };
    },
  });

  /** a still umbrella's canopy (the sticker, the coin's): five panels whose seams meet at the top, a scalloped rim with
   *  gold tassels under it, a gold knob */
  function canopy(x, yb, w, hd) {
    const COLS = ['#e0413a', '#f6c445', '#2f9e5a', '#2f6fd6', '#9b4fd0'], n = COLS.length, top = yb - hd;
    const rim = (i) => x - w + (i * 2 * w) / n;
    // a seam from the top to the rim at rx: a quarter of an ellipse (straight when it is the middle)
    const down = (rx) => { const dx = rx - x; return Math.abs(dx) < .01 ? `L${f(rx)} ${f(yb)}` : `A${f(Math.abs(dx))} ${f(hd)} 0 0 ${dx > 0 ? 1 : 0} ${f(rx)} ${f(yb)}`; };
    const up = (rx) => { const dx = rx - x; return Math.abs(dx) < .01 ? `L${f(x)} ${f(top)}` : `A${f(Math.abs(dx))} ${f(hd)} 0 0 ${dx > 0 ? 0 : 1} ${f(x)} ${f(top)}`; };
    const sc = (w / n) * .55; // how far each scallop bows down
    let o = '';
    for (let i = 0; i < n; i++) {
      const a = rim(i), b = rim(i + 1);
      o += `<path d="M${f(x)} ${f(top)} ${down(a)} Q${f((a + b) / 2)} ${f(yb + sc * 2)} ${f(b)} ${f(yb)} ${up(b)} Z" fill="${COLS[i]}" stroke="${COLS[i]}" stroke-width=".3" stroke-linejoin="round"/>`;
    }
    // light on the upper left
    o += `<path d="M${f(x - w * .62)} ${f(yb - hd * .38)} Q${f(x - w * .5)} ${f(top + hd * .12)} ${f(x - w * .12)} ${f(top + hd * .06)}" fill="none" stroke="#ffffff" stroke-width="${f(w * .09)}" stroke-linecap="round" opacity=".5"/>`;
    // the tassels at the scallops' meeting points and the knob on top
    o += `<g fill="${GOLD}">`;
    for (let i = 0; i <= n; i++) o += `<circle cx="${f(rim(i))}" cy="${f(yb + w * .07)}" r="${f(w * .085)}"/>`;
    for (let i = 0; i < n; i++) o += `<circle cx="${f((rim(i) + rim(i + 1)) / 2)}" cy="${f(yb + sc + w * .1)}" r="${f(w * .065)}"/>`;
    o += `</g><path d="M${f(x)} ${f(top + .4)} v${f(-w * .1)}" stroke="${GOLD2}" stroke-width="${f(w * .09)}"/><circle cx="${f(x)}" cy="${f(top - w * .15)}" r="${f(w * .1)}" fill="${GOLD}"/>`;
    return o;
  }
})(typeof window !== 'undefined' ? window : globalThis);
