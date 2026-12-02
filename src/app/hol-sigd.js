/* ============================================================
 * hol-sigd.js — Sigd, in Amharic (HOLIDAY-THEMES-PLAN.md §22). A small mountain beside the house with three colourful
 * umbrellas on it, the kessim's umbrellas of the day: domes in bright bands, a gold rim with tassels, a gold knob on
 * top. The whole day looks the same. On open the umbrellas open (each folds in a moment and springs open, one after
 * another); a tap spins one of them (its bands go round), the next one at the next tap. Sticker: a colourful umbrella.
 * The coin: holds a colourful umbrella.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const f = (v) => +v.toFixed(2);
  const GOLD = '#f2c14e', GOLD2 = '#d9a233', POLE = '#6b4423';
  // each umbrella's bands (a band is B wide; a spin moves them SPIN, a whole number of rounds of two or of three)
  const SETS = [['#2f6fd6', '#f6c445'], ['#2f9e5a', '#f6c445', '#e0413a'], ['#d6336c', '#ff9f2e']];
  const B = 4, SPIN = 24;
  // which one spins: the middle first, then the right, then the left (kept for the next drawing, like the dreidel's letter)
  const ORDER = [1, 2, 0];
  let turn = -1;
  const spinning = () => ORDER[Math.max(0, turn)];

  /** the bands of a dome (x its middle, yb its rim, w its half width, hd its height), wider than it on both sides: the
   *  dome's clip shows them, and they slide SPIN to the right in a spin */
  function bands(x, yb, w, hd, cols) {
    let o = '';
    const x0 = x - w - SPIN - B * 2;
    for (let k = 0; x0 + k * B < x + w + B; k++) o += `<rect x="${f(x0 + k * B)}" y="${f(yb - hd - 1)}" width="${B + .05}" height="${f(hd + 1.6)}" fill="${cols[k % cols.length]}"/>`;
    return o;
  }
  /** its roundness, over the bands (inside the dome's clip): light on the upper left, shade on the right */
  const shade = (x, yb, w, hd) => `<ellipse cx="${f(x - w * .4)}" cy="${f(yb - hd * .62)}" rx="${f(w * .32)}" ry="${f(hd * .26)}" transform="rotate(-24 ${f(x - w * .4)} ${f(yb - hd * .62)})" fill="#ffffff" opacity=".3"/>`
    + `<ellipse cx="${f(x + w * 1.02)}" cy="${f(yb)}" rx="${f(w * .5)}" ry="${f(hd * 1.25)}" fill="#000000" opacity=".16"/>`;
  /** the gold rim, its tassels and the knob on top */
  function trim(x, yb, w, hd) {
    const n = Math.max(4, Math.round(w / 1.7)), t = w * .2;
    let o = `<rect x="${f(x - w - .4)}" y="${f(yb - t * .45)}" width="${f(2 * w + .8)}" height="${f(t * .95)}" rx="${f(t * .48)}" fill="${GOLD}"/>`;
    o += `<g stroke="${GOLD}" stroke-width="${f(t * .5)}" stroke-linecap="round">`;
    for (let i = 0; i <= n; i++) { const tx = x - w + .6 + (i * (2 * w - 1.2)) / n; o += `<path d="M${f(tx)} ${f(yb + t * .5)} v${f(t * .75)}"/>`; }
    o += '</g>';
    return o + `<path d="M${f(x)} ${f(yb - hd + .2)} v${f(-t * .5)}" stroke="${GOLD2}" stroke-width="${f(t * .45)}"/><circle cx="${f(x)}" cy="${f(yb - hd - t * .85)}" r="${f(t * .62)}" fill="${GOLD}"/>`;
  }
  /** the pole from the rim down to the ground */
  const pole = (x, yb, foot, w) => `<path d="M${f(x)} ${f(yb)} V${f(foot)}" stroke="${POLE}" stroke-width="${f(w * .14)}" stroke-linecap="round"/>`;

  /** a soft small mountain: its foot at g, its top at g - ht; and the height of its slope at any x on it */
  function mountain(cx, g, hw, ht) {
    const L = [[cx - hw, g + 2.5], [cx - hw * .58, g + 2], [cx - hw * .42, g - ht], [cx, g - ht]];
    const P = (p) => f(p[0]) + ' ' + f(p[1]);
    const R = L.map(([x, y]) => [2 * cx - x, y]).reverse();
    const d = `M${P(L[0])} C${P(L[1])} ${P(L[2])} ${P(L[3])} C${P(R[1])} ${P(R[2])} ${P(R[3])} Z`;
    // its side in the light (the left, the sun's side in the drawings)
    const lit = `M${P(L[0])} C${P(L[1])} ${P(L[2])} ${P(L[3])} Q${f(cx - hw * .1)} ${f(g - ht * .25)} ${f(cx - hw * .3)} ${f(g + 2.5)} Z`;
    // the top of its ridge, catching the light: the left curve from t .55 to the top, the right one down to t .3
    const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const [a01, a12, a23] = [lerp(L[0], L[1], .55), lerp(L[1], L[2], .55), lerp(L[2], L[3], .55)], a123 = lerp(a12, a23, .55), a0123 = lerp(lerp(a01, a12, .55), a123, .55);
    const [b01, b12] = [lerp(R[0], R[1], .3), lerp(R[1], R[2], .3)], b012 = lerp(b01, b12, .3), b0123 = lerp(b012, lerp(b12, lerp(R[2], R[3], .3), .3), .3);
    const rim = `M${P(a0123)} C${P(a123)} ${P(a23)} ${P(L[3])} C${P(b01)} ${P(b012)} ${P(b0123)}`;
    const bz = (t, i) => { const u = 1 - t; return u * u * u * L[0][i] + 3 * u * u * t * L[1][i] + 3 * u * t * t * L[2][i] + t * t * t * L[3][i]; };
    const at = (x) => { const lx = x > cx ? 2 * cx - x : x; let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (bz(m, 0) < lx) a = m; else b = m; } return bz((a + b) / 2, 1); };
    return { d, lit, rim, at };
  }
  /** the three umbrellas on a mountain: [x, the rim's y, the foot of the pole, half width, height] */
  function umbrellas(m, cx, s) {
    return [-1, 0, 1].map((i) => {
      const x = cx + i * 19.5 * s, w = (i ? 7 : 8) * s, hd = (i ? 5.8 : 6.6) * s, foot = m.at(x) + .4 * s;
      return [x, foot - (i ? 11 : 12.5) * s, foot, w, hd];
    });
  }

  /** the clip of a dome (half an ellipse over its rim), as a polygon in a box's percents: bx, by, bw, bh the box */
  function dome(x, yb, w, hd, bx, by, bw, bh) {
    const pts = [];
    for (let i = 0; i <= 24; i++) { const a = (Math.PI * i) / 24; pts.push(`${f(((x - w * Math.cos(a) - bx) / bw) * 100)}% ${f(((yb - hd * Math.sin(a) - by) / bh) * 100)}%`); }
    return `clip-path:polygon(${pts.join(',')})`;
  }
  const css = [
    // on open: each folds shut in a moment and springs open (the first frame is the rest pose), one after another
    '@keyframes sg-open{0%{transform:none;animation-timing-function:cubic-bezier(.45,0,.7,.3)}26%{transform:scale(.2,1.28);animation-timing-function:cubic-bezier(.23,1,.32,1)}62%{transform:scale(1.09,.94);animation-timing-function:ease-in-out}80%{transform:scale(.98,1.01);animation-timing-function:ease-in-out}100%{transform:none}}',
    ...[.24, .1, .36].map((d, i) => `.hol-play .sg-u${i}{animation:sg-open 1.1s linear both;animation-delay:calc(${d}s - var(--hp,0s))}`),
    // a tap: the bands of one of them go round, slowing to a stop
    '.hol-tap .sg-go .sg-str{animation:sg-spin 1.3s cubic-bezier(.2,.65,.35,1) both}',
    `@keyframes sg-spin{to{transform:translateX(calc(${SPIN}px * var(--sku,1)))}}`,
    '.hol-home.hol-tap .sg-go .sg-str{animation-name:sg-spinh}',
    `@keyframes sg-spinh{to{transform:translateX(${f((SPIN / 80) * 100)}%)}}`,
  ].join('');

  A.add('sigd', {
    css,
    scene(c) {
      const { house: hs } = c;
      // the mountain beside the house, in the land's own colours, lighter than the ground behind it
      const cx = hs.x - hs.w / 2 - 38, g = hs.base;
      const m = mountain(cx, g, 35, 19);
      const hill = c.night ? c.mix(c.near, c.sky[2], .42) : c.mix(c.near, c.far, .45), lit = c.night ? c.mix(hill, c.sky[2], .3) : c.mix(hill, '#ffffff', .12);
      const s = c.still();
      let o = `<path d="${m.d}" fill="${hill}"/><path d="${m.lit}" fill="${lit}"/><path d="${m.rim}" fill="none" stroke="${c.mix(lit, '#ffffff', c.night ? .22 : .3)}" stroke-width=".9" stroke-linecap="round"/>`;
      const us = umbrellas(m, cx, 1);
      us.forEach(([x, yb, foot, w]) => { o += pole(x, yb, foot, w) + `<ellipse cx="${f(x)}" cy="${f(foot)}" rx="${f(w * .45)}" ry=".8" fill="#000000" opacity=".16"/>`; });
      s.innerHTML = o;
      // each dome is its own part (it opens), with its bands inside a clip (they spin) and its gold trim over them
      us.forEach(([x, yb, , w, hd], i) => {
        const can = c.box(`sg-can sg-u${i}${i === spinning() ? ' sg-go' : ''}`, x - w, yb - hd, 2 * w, hd, 'transform-origin:50% 0');
        const clip = c.box('sg-clip', x - w, yb - hd, 2 * w, hd, dome(x, yb, w, hd, x - w, yb - hd, 2 * w, hd), can);
        c.box('sg-str', x - w, yb - hd, 2 * w, hd, '', clip).innerHTML = bands(x, yb, w, hd, SETS[i]);
        c.box('', x - w, yb - hd, 2 * w, hd, '', clip).innerHTML = shade(x, yb, w, hd);
        c.box('', x - w, yb - hd, 2 * w, hd, '', can).innerHTML = trim(x, yb, w, hd);
      });
    },
    home(look, h) {
      // the mountain alone, soft green, with its three umbrellas
      const cx = 40, g = 56, m = mountain(cx, g, 37, 22);
      let s = h.svg(`<path d="${m.d}" fill="#7fa86c"/><path d="${m.lit}" fill="#9cc287"/><path d="${m.rim}" fill="none" stroke="#c4dfb2" stroke-width="1.3" stroke-linecap="round"/>`
        + umbrellas(m, cx, 1.22).map(([x, yb, foot, w]) => pole(x, yb, foot, w) + `<ellipse cx="${f(x)}" cy="${f(foot)}" rx="${f(w * .45)}" ry="1" fill="#000000" opacity=".14"/>`).join(''));
      umbrellas(m, cx, 1.22).forEach(([x, yb, , w, hd], i) => {
        s += `<span class="hl sg-can sg-u${i}${i === spinning() ? ' sg-go' : ''}" style="${h.origin(x, yb - hd)}">`
          + `<span class="hl" style="${dome(x, yb, w, hd, 0, 0, 80, 60)}">`
          + h.part('sg-str', bands(x, yb, w, hd, SETS[i])) + h.part('', shade(x, yb, w, hd)) + '</span>'
          + h.part('', trim(x, yb, w, hd)) + '</span>';
      });
      return s;
    },
    homeZone: () => 'side',
    tap(host) {
      // the next umbrella in turn is the one that spins
      turn = (turn + 1) % ORDER.length;
      host.querySelectorAll('.sg-can').forEach((n) => n.classList.toggle('sg-go', n.classList.contains('sg-u' + spinning())));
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
