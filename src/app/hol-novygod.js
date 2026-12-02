/* ============================================================
 * hol-novygod.js — Novy God, in Russian (HOLIDAY-THEMES-PLAN.md §2). A small fir tree beside the house with coloured
 * balls and a star, and a light snow falling over the whole sky. The snow is the one motion that goes on: it falls all
 * the time, counted from the clock like the weather's snow, so the opening and the screen under it fall as one and a
 * redraw goes on where it was (its rest pose, for reduced motion, is the same flakes standing still). At night the
 * tree's lights are on. A tap: the lights come on one after another, up to the star (by day they go out together after
 * it; at night they dim together first). Sticker: a ball for the tree. The coin: a red knitted winter hat.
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
  // the lights, in the order they come on: the bottom row, the middle, the top, and the star last (its own glow)
  const LIGHTS = [[-10.4, -6.1], [-2.6, -4.9], [4.4, -5.2], [10.4, -6.3], [-6.8, -11.6], [6.4, -12.6], [-3.4, -21.6], [3.6, -19.4], [-.6, -27.2]];
  const N = LIGHTS.length + 1; // and the star

  const DAY = { light: '#3aa86a', dark: '#2a8753', trunk: '#7a4a2b', snow: '#f4f7fb', bulb: '#fff4cf' };
  const NIGHT = { light: '#2c7f55', dark: '#1f6342', trunk: '#5e3a22', snow: '#cdd8ec', bulb: '#ffe9b0' };

  /** a five-pointed star around x, y */
  function star(x, y, r, fill) {
    let d = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + f(x + q * Math.cos(a)) + ' ' + f(y + q * Math.sin(a)); }
    return `<path d="${d}Z" fill="${fill}" stroke="${fill}" stroke-width="${f(r * .22)}" stroke-linejoin="round"/>`;
  }

  /** the tree standing at (x, g), s times its size, in the colours k: a bit of snow at its foot, the trunk, the tiers
   *  (their right side in shade), the balls, the lights unlit, the star */
  function tree(x, g, s, k) {
    const P = (u, v) => f(x + u * s) + ' ' + f(g + v * s);
    let o = `<ellipse cx="${f(x)}" cy="${f(g + .4 * s)}" rx="${f(12.5 * s)}" ry="${f(2.4 * s)}" fill="${k.snow}"/>`;
    o += `<rect x="${f(x - 2.2 * s)}" y="${f(g - 6.5 * s)}" width="${f(4.4 * s)}" height="${f(6.6 * s)}" rx="${f(.8 * s)}" fill="${k.trunk}"/>`;
    TIERS.forEach(([b, w, t]) => {
      // the skirt bows down a little in the middle; the corners are soft
      o += `<path d="M${P(-w + .8, b - .6)} Q${P(-w - .3, b + .2)} ${P(-w + 1.2, b + .7)} Q${P(0, b + 3.2)} ${P(w - 1.2, b + .7)} Q${P(w + .3, b + .2)} ${P(w - .8, b - .6)} L${P(.9, t + 1.1)} Q${P(0, t - .4)} ${P(-.9, t + 1.1)} Z" fill="${k.light}"/>`;
      o += `<path d="M${P(.9, t + 1.1)} L${P(w - .8, b - .6)} Q${P(w + .3, b + .2)} ${P(w - 1.2, b + .7)} Q${P(w * .5, b + 2.4)} ${P(0, b + 2.1)} L${P(0, t)} Z" fill="${k.dark}"/>`;
    });
    BALLS.forEach(([u, v, col]) => {
      o += `<circle cx="${f(x + u * s)}" cy="${f(g + v * s)}" r="${f(1.65 * s)}" fill="${col}"/><circle cx="${f(x + (u - .55) * s)}" cy="${f(g + (v - .55) * s)}" r="${f(.5 * s)}" fill="#ffffff" opacity=".75"/>`;
    });
    LIGHTS.forEach(([u, v]) => { o += `<circle cx="${f(x + u * s)}" cy="${f(g + v * s)}" r="${f(.62 * s)}" fill="${k.bulb}" opacity=".8"/>`; });
    return o + star(x, g + STAR * s, 3.3 * s, '#f6c445');
  }
  /** the glows' gradients (id: the scene's prefix, or the home picture's own) */
  const glows = (id) => `<defs><radialGradient id="${id}b"><stop offset="0" stop-color="#fff0b8" stop-opacity=".95"/><stop offset=".42" stop-color="#ffd45c" stop-opacity=".5"/><stop offset="1" stop-color="#ffd45c" stop-opacity="0"/></radialGradient>`
    + `<radialGradient id="${id}s"><stop offset="0" stop-color="#fff3b8" stop-opacity=".75"/><stop offset=".5" stop-color="#ffe08a" stop-opacity=".3"/><stop offset="1" stop-color="#ffe08a" stop-opacity="0"/></radialGradient></defs>`;
  /** a light on: a soft glow around a bright bulb */
  const glow = (x, y, s, id) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(2.5 * s)}" fill="url(#${id}b)"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(.72 * s)}" fill="#fffbe8"/>`;
  /** the star shining: a halo, and the star brighter */
  const shine = (x, y, s, id) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(7 * s)}" fill="url(#${id}s)"/>` + star(x, y, 3.3 * s, '#ffe36e');

  /* ---------------- the lights' motion ---------------- */
  // by day (off at rest): each comes on in its turn, all stay a moment, then they go out together
  // at night (on at rest): they dim together, then come back on one after another
  const pc = (t, T) => f((t / T) * 100) + '%';
  const TD = 1.5, TN = 1.5;
  const keys = [];
  for (let i = 0; i < N; i++) {
    const a = .06 + i * .075, b = a + .1;
    keys.push(`@keyframes ng-d${i}{0%{opacity:0}${pc(a, TD)}{opacity:0;transform:scale(.5)}${pc(b, TD)},76%{opacity:1;transform:none}100%{opacity:0;transform:none}}`);
    const c = .3 + i * .075, d = c + .13;
    keys.push(`@keyframes ng-n${i}{0%{opacity:1}12%,${pc(c, TN)}{opacity:.1;transform:scale(.6)}${pc(d, TN)},100%{opacity:1;transform:none}}`);
    keys.push(`.hol-tap .ng-off.ng-k${i}{animation:ng-d${i} ${TD}s linear both}.hol-tap .ng-on.ng-k${i}{animation:ng-n${i} ${TN}s linear both}`);
  }

  /* ---------------- the snow ---------------- */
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
    ...keys,
  ].join('');

  A.add('novygod', {
    css,
    scene(c) {
      const { look, house: hs } = c, k = c.night ? NIGHT : DAY;
      // the tree beside the house
      const x = hs.x - hs.w / 2 - 21, g = hs.base;
      const s = c.still();
      const id = c.id + 'ng';
      s.innerHTML = glows(id) + tree(x, g, 1, k);
      // its lights, each its own small part (they come on one after another at a tap), the star's shine last
      const on = look.lit ? 'ng-on' : 'ng-off';
      LIGHTS.forEach(([u, v], i) => { const b = c.box(`ng-lt ng-k${i} ${on}`, x + u - 3, g + v - 3, 6, 6); b.innerHTML = glow(x + u, g + v, 1, id); });
      const st = c.box(`ng-lt ng-k${N - 1} ${on}`, x - 7, g + STAR - 7, 14, 14);
      st.innerHTML = shine(x, g + STAR, 1, id);
      snow(c);
    },
    home(look, h) {
      // the tree alone, bold; its lights on at night
      const x = 40, g = 55.5, sc = 1.52, on = look.lit ? 'ng-on' : 'ng-off';
      let s = h.svg(glows('ng-g') + tree(x, g, sc, DAY));
      LIGHTS.forEach(([u, v], i) => { const lx = x + u * sc, ly = g + v * sc; s += h.part(`ng-lt ng-k${i} ${on}`, glow(lx, ly, sc, 'ng-g'), h.origin(lx, ly)); });
      s += h.part(`ng-lt ng-k${N - 1} ${on}`, shine(x, g + STAR * sc, sc, 'ng-g'), h.origin(x, g + STAR * sc));
      return s;
    },
    homeZone: () => 'side',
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
