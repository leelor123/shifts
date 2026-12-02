/* ============================================================
 * hol-novygod.js — Novy God, in Russian (HOLIDAY-THEMES-PLAN.md §2). It stands on the pay card's top edge (and on the
 * first screens' sheet): snow heaped along the edge, a big fir tree at its end with coloured balls and a star, and a
 * string of coloured lights lying in the snow from the far end to the tree. In the sky a light snow falls, all the time,
 * counted from the clock like the weather's snow (the spec's one motion that goes on: the opening and the screen under
 * it fall as one, and a redraw goes on where it was; reduced motion: the flakes stand still). At night the lights are
 * on. A tap: they come on one after another, along the string, up the tree, to the star (by day they go out again after
 * it; at night each flares in its turn). Sticker: a ball for the tree. The coin: a red knitted winter hat.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const f = (v) => +v.toFixed(2);

  /* ---------------- the tree ---------------- */
  // its three tiers (in units of its size: the foot at 0,0, up is minus): the base's y, the half width, the tip's y
  const TIERS = [[-5.5, 13.5, -20], [-12.5, 10.5, -26], [-19.5, 7.5, -31.5]];
  const STAR = -32.4;
  // the balls: where, and their colours
  const BALLS = [[-6.2, -7.6, '#e5383b'], [6, -8.4, '#f6c445'], [-1.4, -12.6, '#3d8bfd'], [-3.4, -17.4, '#f6c445'], [3.6, -15.6, '#e5383b'], [1.4, -23, '#ff7eb6']];
  // its lights, in the order they come on: along the bottom from the string's side, back across the middle, up to the top
  const TREE_LIGHTS = [[-10.4, -6.1], [-2.6, -4.9], [4.4, -5.2], [10.4, -6.3], [6.4, -12.6], [-6.8, -11.6], [3.6, -19.4], [-3.4, -21.6], [-.6, -27.2]];
  const GREEN = { light: '#3aa86a', dark: '#2a8753', edge: '#1d6b40', trunk: '#7a4a2b' };

  /** a five-pointed star around x, y */
  function star(x, y, r, fill, edge) {
    let d = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + f(x + q * Math.cos(a)) + ' ' + f(y + q * Math.sin(a)); }
    return `<path d="${d}Z" fill="${fill}" stroke="${edge || fill}" stroke-width="${f(r * .2)}" stroke-linejoin="round"/>`;
  }

  /** the tree standing at (x, g), s times its size: the trunk, the tiers (their right side in shade, a darker edge),
   *  snow on the branches, the balls, its lights unlit, the star */
  function tree(x, g, s) {
    const k = GREEN, P = (u, v) => f(x + u * s) + ' ' + f(g + v * s);
    let o = `<rect x="${f(x - 2.2 * s)}" y="${f(g - 6.5 * s)}" width="${f(4.4 * s)}" height="${f(6.6 * s)}" rx="${f(.8 * s)}" fill="${k.trunk}"/>`;
    TIERS.forEach(([b, w, t]) => {
      // the skirt bows down a little in the middle; the corners are soft
      o += `<path d="M${P(-w + .8, b - .6)} Q${P(-w - .3, b + .2)} ${P(-w + 1.2, b + .7)} Q${P(0, b + 3.2)} ${P(w - 1.2, b + .7)} Q${P(w + .3, b + .2)} ${P(w - .8, b - .6)} L${P(.9, t + 1.1)} Q${P(0, t - .4)} ${P(-.9, t + 1.1)} Z" fill="${k.light}" stroke="${k.edge}" stroke-width="${f(.45 * s)}" stroke-linejoin="round"/>`;
      o += `<path d="M${P(.9, t + 1.1)} L${P(w - .8, b - .6)} Q${P(w + .3, b + .2)} ${P(w - 1.2, b + .7)} Q${P(w * .5, b + 2.4)} ${P(0, b + 2.1)} L${P(0, t)} Z" fill="${k.dark}"/>`;
      // snow lying on the branches, near the skirt
      o += `<g fill="#ffffff">${[-.62, -.16, .34, .72].map((q) => `<ellipse cx="${f(x + q * w * s)}" cy="${f(g + (b + 1.9 * (1 - q * q) - .9) * s)}" rx="${f(1.9 * s)}" ry="${f(.75 * s)}"/>`).join('')}</g>`;
    });
    BALLS.forEach(([u, v, col]) => {
      o += `<circle cx="${f(x + u * s)}" cy="${f(g + v * s)}" r="${f(1.65 * s)}" fill="${col}" stroke="rgba(0,0,0,.18)" stroke-width="${f(.2 * s)}"/><circle cx="${f(x + (u - .55) * s)}" cy="${f(g + (v - .55) * s)}" r="${f(.5 * s)}" fill="#ffffff" opacity=".75"/>`;
    });
    TREE_LIGHTS.forEach(([u, v]) => { o += `<circle cx="${f(x + u * s)}" cy="${f(g + v * s)}" r="${f(.62 * s)}" fill="#fff4cf" opacity=".85"/>`; });
    return o + star(x, g + STAR * s, 3.3 * s, '#f6c445', '#d99a1e');
  }

  /* ---------------- the snow on the edge, and the string of lights in it ---------------- */
  // the top of the heap: x, height above the edge (a mound under the tree)
  const BANK = [[26, 0], [33, 6], [46, 9.5], [60, 7.5], [78, 10], [98, 8], [118, 10.5], [140, 8], [160, 10], [182, 8.5], [204, 10.5], [224, 9], [244, 11], [262, 13], [284, 14], [306, 13], [322, 9], [329, 5], [334, 0]];
  const bankY = (x) => { for (let i = 1; i < BANK.length; i++) { const [x0, h0] = BANK[i - 1], [x1, h1] = BANK[i]; if (x <= x1) { const t = (x - x0) / (x1 - x0); return 80 - (h0 + (h1 - h0) * (1 - Math.cos(Math.PI * t)) / 2); } } return 80; };
  // its outline through the points, smooth (each point a soft top or dip)
  function bankPath() {
    const p = BANK.map(([x, h]) => [x, 80 - h]);
    let top = `M${p[0][0]} ${p[0][1]}`;
    for (let i = 1; i < p.length; i++) { const [x0, y0] = p[i - 1], [x1, y1] = p[i], m = (x0 + x1) / 2; top += ` C${f(m)} ${f(y0)} ${f(m)} ${f(y1)} ${x1} ${y1}`; }
    return { body: `M${p[0][0]} 82 L` + top.slice(1) + ` L${p[p.length - 1][0]} 82 Z`, top };
  }
  // the bulbs of the string: where (on the snow), their colours in turn, and which way each leans
  const BULB_COLS = ['#ff4d4d', '#ffc83d', '#3ccf6e', '#4da3ff', '#ff6fb5'];
  const BULBS = [];
  for (let i = 0; i < 11; i++) { const x = 38 + i * 20.5; BULBS.push([x, bankY(x) + 2, BULB_COLS[i % BULB_COLS.length], i % 2 ? 15 : -15]); }
  const Z = 1.3; // the bulbs' size
  const bulb = (x, y, col, tilt, fill, glint) => { const P = (u, v) => f(x + u * Z) + ' ' + f(y + v * Z);
    return `<g transform="rotate(${tilt} ${f(x)} ${f(y + 1.5 * Z)})"><path d="M${P(-3.1, -1)} C${P(-3.8, -5.4)} ${P(-1.6, -10)} ${P(0, -10.4)} C${P(1.6, -10)} ${P(3.8, -5.4)} ${P(3.1, -1)} Z" fill="${fill || col}" stroke="rgba(0,0,0,.22)" stroke-width=".8"/>`
      + (glint ? `<path d="M${P(-1.4, -3)} C${P(-1.9, -5.6)} ${P(-1, -7.8)} ${P(0, -8.6)}" stroke="#ffffff" stroke-width="1.3" stroke-linecap="round" fill="none" opacity=".6"/>` : '')
      + `<rect x="${f(x - 2.2 * Z)}" y="${f(y - 1.6 * Z)}" width="${f(4.4 * Z)}" height="${f(3.4 * Z)}" rx="1.1" fill="#3b4a40"/></g>`; };
  // a colour towards white (a bulb lit)
  const lighter = (c, t) => '#' + [1, 3, 5].map((i) => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(v + (255 - v) * t).toString(16).padStart(2, '0'); }).join('');

  /** the glows' gradients: one for each bulb colour, the tree's warm one, the star's */
  const glows = () => '<defs>' + BULB_COLS.map((c, i) => `<radialGradient id="ng-b${i}"><stop offset="0" stop-color="${lighter(c, .5)}" stop-opacity=".85"/><stop offset=".4" stop-color="${c}" stop-opacity=".35"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('')
    + '<radialGradient id="ng-w"><stop offset="0" stop-color="#fff0b8" stop-opacity=".95"/><stop offset=".42" stop-color="#ffd45c" stop-opacity=".5"/><stop offset="1" stop-color="#ffd45c" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="ng-s"><stop offset="0" stop-color="#fff3b8" stop-opacity=".8"/><stop offset=".5" stop-color="#ffe08a" stop-opacity=".32"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient></defs>';

  /* ---------------- the snow in the sky ---------------- */
  // the flakes' places are their own (the same every time it is drawn): a small seeded random
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // two layers: near flakes (a few of them little crystals) and far, smaller and slower ones. Each layer falls one
  // drawing's height and drifts dx to the left in its time, and holds each flake twice (one fall apart), so it loops
  // without a seam
  const SNOW = [{ cls: 'ng-sn', n: 18, r: [1, 1.9], op: [.7, 1], dx: -16, seed: 31, star: 4 }, { cls: 'ng-sn2', n: 16, r: [.5, 1], op: [.45, .75], dx: -9, seed: 57, star: 0 }];
  function snow(c) {
    const col = c.night ? '#e8efff' : '#ffffff';
    SNOW.forEach((L) => {
      const r = rng(L.seed), span = c.W + 2 * Math.abs(L.dx), n = Math.round((L.n * span) / 420);
      let dots = '', stars = '';
      for (let i = 0; i < n; i++) {
        const x = -Math.abs(L.dx) + r() * span, y = r() * c.H, op = f(L.op[0] + r() * (L.op[1] - L.op[0]));
        // the crystals keep to the sides (the logo and the words are in the middle); the dots there are small
        const mid = Math.abs(x - c.W / 2) < 90, crystal = i < L.star * 3 && !mid && i % 3 === 0;
        const rad = mid ? L.r[0] + r() * .4 : L.r[0] + r() * (L.r[1] - L.r[0]);
        for (let k = 0; k < 2; k++) {
          const X = x - k * L.dx, Y = y - k * c.H;
          if (crystal) {
            const R = 2.6 + rad * .4;
            stars += `<g transform="translate(${f(X)} ${f(Y)})" opacity="${op}">` + [0, 60, 120].map((a) => `<path d="M0 ${f(-R)} V${f(R)}" transform="rotate(${a})"/>`).join('') + '</g>';
          } else dots += `<circle cx="${f(X)}" cy="${f(Y)}" r="${f(rad)}" opacity="${op}"/>`;
        }
      }
      const s = c.layer(L.cls, `--ngx:${L.dx}`);
      s.innerHTML = `<g fill="${col}">${dots}</g>` + (stars ? `<g stroke="${col}" stroke-width=".75" stroke-linecap="round" fill="none">${stars}</g>` : '');
    });
  }

  const css = [
    '.ng-off{opacity:0}',
    // the snow: always falling, from the clock (sky.js --sk0), like the weather's
    '.sky .ng-sn,.sky .ng-sn2{animation:ng-fall 24s linear infinite;animation-delay:var(--sk0,0s)}',
    '.sky .ng-sn2{animation-duration:36s}',
    '@keyframes ng-fall{to{transform:translate(calc(var(--ngx,0) * var(--sku,1) * 1px),calc(var(--skh,330) * var(--sku,1) * 1px))}}',
    // a tap, each light in its turn (--nd): by day it comes on, stays a moment and goes out; at night it flares
    '.hol-tap .ng-off{animation:ng-up .85s linear both;animation-delay:var(--nd,0s)}',
    '.hol-tap .ng-on{animation:ng-fl .45s cubic-bezier(.3,.7,.4,1) both;animation-delay:var(--nd,0s)}',
    '@keyframes ng-up{0%{opacity:0}2%{opacity:0;transform:scale(.6)}18%{opacity:1;transform:none}62%{opacity:1;transform:none}100%{opacity:0;transform:none}}',
    '@keyframes ng-fl{0%{transform:none}35%{transform:scale(1.6)}100%{transform:none}}',
  ].join('');

  A.add('novygod', {
    css,
    sky: snow,
    perch(look, h, o) {
      // the snow heaped on the edge, the string of lights lying in it, the tree in its mound at the end
      const lit = !!(look.lit || (o && o.night)), tx = 290, tg = 76, ts = 1.98;
      const bank = bankPath();
      let s = glows();
      s += `<path d="${bank.body}" fill="#ffffff"/><path d="M27 82 V78.6 H333 V82 Z" fill="#d9e5f2"/><path d="${bank.top}" fill="none" stroke="#b9cbe0" stroke-width="1.1" stroke-linecap="round"/>`;
      s += tree(tx, tg, ts);
      // the snow round the tree's foot, over the trunk
      const mound = `M${tx - 22} 80 Q${tx - 14} ${tg - 4} ${tx} ${tg - 3} Q${tx + 14} ${tg - 4} ${tx + 22} 80`;
      s += `<path d="${mound} Z" fill="#ffffff"/><path d="${mound}" fill="none" stroke="#b9cbe0" stroke-width="1"/>`;
      // the wire, in swags from bulb to bulb, into the tree's mound
      let wire = `M${BULBS[0][0] - 12} ${f(bankY(BULBS[0][0] - 12) + 1)}`;
      BULBS.forEach(([x, y]) => { wire += ` Q${f(x - 10)} ${f(y + 3.4)} ${f(x)} ${f(y + 1.4)}`; });
      wire += ` Q${tx - 30} ${tg + 3} ${tx - 21} ${tg}`;
      s += `<path d="${wire}" fill="none" stroke="#24563a" stroke-width="1.4" stroke-linecap="round"/>`;
      BULBS.forEach(([x, y, col, tilt]) => { s += bulb(x, y, col, tilt, null, true); });
      let out = h.svg(s);
      // each light its own part, in the order they come on: the string from the far end, the tree, the star
      const state = lit ? 'ng-on' : 'ng-off';
      let i = 0;
      const d = () => `--nd:${(i++ * .03).toFixed(2)}s`;
      BULBS.forEach(([x, y, col, tilt], b) => {
        const cy = y - 6.8;
        out += h.part(`ng-lt ${state}`, `<circle cx="${f(x)}" cy="${f(cy)}" r="13" fill="url(#ng-b${b % BULB_COLS.length})"/>` + bulb(x, y, col, tilt, lighter(col, .45)), `${h.origin(x, cy)};${d()}`);
      });
      TREE_LIGHTS.forEach(([u, v]) => {
        const x = tx + u * ts, y = tg + v * ts;
        out += h.part(`ng-lt ${state}`, `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.6 * ts)}" fill="url(#ng-w)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(.75 * ts)}" fill="#fffbe8"/>`, `${h.origin(x, y)};${d()}`);
      });
      const sy = tg + STAR * ts;
      out += h.part(`ng-lt ${state}`, `<circle cx="${tx}" cy="${f(sy)}" r="${f(7.5 * ts)}" fill="url(#ng-s)"/>` + star(tx, sy, 3.3 * ts, '#ffe36e', '#e0a92a'), `${h.origin(tx, sy)};${d()}`);
      return out;
    },
    sticker(look, h) {
      // a ball for the tree: red glass with a gold band, its cap and its loop
      const shape = '<circle cx="20" cy="23.5" r="12.6"/><rect x="16" y="8.6" width="8" height="5.6" rx="1.2"/><circle cx="20" cy="7" r="2.5" fill="none" stroke="#000" stroke-width="1.4"/>';
      return h.die(shape)
        + '<defs><radialGradient id="ng-glass" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="#ff8a80"/><stop offset=".5" stop-color="#e5383b"/><stop offset="1" stop-color="#a81c2b"/></radialGradient></defs>'
        + '<circle cx="20" cy="7" r="2.5" fill="none" stroke="#d6a33a" stroke-width="1.4"/>'
        + '<circle cx="20" cy="23.5" r="12.6" fill="url(#ng-glass)"/>'
        + '<path d="M8.2 20.4 Q20 23.6 31.8 20.4 M8.2 27.6 Q20 30.8 31.8 27.6" fill="none" stroke="#ffd56b" stroke-width="1.1" stroke-linecap="round"/>'
        + '<path d="M8.6 24.4 l2.8 -2.4 l2.8 2.6 l2.9 -2.6 l2.9 2.6 l2.9 -2.6 l2.9 2.6 l2.8 -2.4" fill="none" stroke="#ffd56b" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"/>'
        + '<g fill="#ffffff" opacity=".85"><circle cx="14" cy="31" r=".8"/><circle cx="20" cy="32.6" r=".8"/><circle cx="26" cy="31" r=".8"/><circle cx="24.6" cy="15.6" r=".7"/></g>'
        + '<ellipse cx="14.4" cy="16.4" rx="3.6" ry="2" transform="rotate(-36 14.4 16.4)" fill="#ffffff" opacity=".55"/>'
        + '<rect x="16" y="8.6" width="8" height="5.6" rx="1.2" fill="#f2c14e"/><path d="M18 9.2 v4.4 M20 9.2 v4.4 M22 9.2 v4.4" stroke="#c9952e" stroke-width=".8"/>';
    },
    costume() {
      // a red knitted winter hat, a little askew: its ribs, a white turned-up cuff, a white pompom
      let knit = '';
      for (let x = 28; x <= 92; x += 5.4) { const t = (x - 23) / 74, top = 29 + 8 * 4 * t * (1 - t) * .5 + 1.6, bot = 39 + 9 * 4 * t * (1 - t) * .5 - 1.6; knit += `M${f(x)} ${f(top)} V${f(bot)}`; }
      return {
        hat: '<g transform="rotate(-6 60 36)">'
          + '<path d="M25 33 C24 0 96 0 95 33 Q60 40 25 33 Z" fill="#e0403a"/>'
          + '<path d="M82 11 C91 16 96 24 95 33 Q88 35.4 80.5 36.4 C84 28 85 19 82 11 Z" fill="#b8292a" opacity=".55"/>'
          + '<path d="M35 22 C38.5 14 45.5 10 53 8.8" stroke="#ff8f86" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".75"/>'
          + '<path d="M44 11 Q39 21 39 35 M60 8.6 V37 M76 11 Q81 21 81 35" stroke="#c4302c" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".75"/>'
          + '<path d="M23 29 Q60 37 97 29 L97 39 Q60 48 23 39 Z" fill="#f7f3ea" stroke="#f7f3ea" stroke-width="2.4" stroke-linejoin="round"/>'
          + `<path d="${knit}" stroke="#e3dccd" stroke-width="1.7" stroke-linecap="round"/>`
          + '<circle cx="60" cy="5.8" r="7.4" fill="#ffffff"/><circle cx="62.4" cy="8" r="4.9" fill="#ebe5da" opacity=".85"/><circle cx="57.4" cy="3.2" r="2.4" fill="#ffffff"/>'
          + '</g>',
        sprout: false,
      };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
