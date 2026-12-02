/* ============================================================
 * hol-shavuot.js — Shavuot (HOLIDAY-THEMES-PLAN.md §13). By day and by night a golden wheat field beside the house and,
 * in front of it, a basket of first fruits: grapes, a pomegranate and figs. On open a gust passes over the field and
 * the ears sway; a tap splashes water drops over it. Sticker: a slice of cheesecake. The coin: a wreath of white
 * flowers on its head.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const f = (v) => +v.toFixed(2);
  // the same "random" numbers every time (a drawing redrawn later looks as it was)
  const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  /** an ear of wheat on the top of its stem at (x, y), turned rot degrees, s its size: the awns, two rows of grains */
  function ear(x, y, s, rot, col, hi) {
    let g = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${s})">`
      + `<path d="M-.9 -6.4 L-2.1 -11.4 M0 -8.8 V-13 M.9 -6.4 L2.1 -11.4 M-1.3 -3.4 L-3 -8 M1.3 -4 L3 -8.6" stroke="${hi}" stroke-width=".34" stroke-linecap="round" fill="none"/>`;
    for (let i = 0; i < 4; i++) {
      const y0 = f(-1.5 - i * 1.6), y1 = f(-2.1 - i * 1.6);
      g += `<ellipse cx="-.84" cy="${y0}" rx=".9" ry="1.45" transform="rotate(-22 -.84 ${y0})" fill="${col}"/><ellipse cx=".84" cy="${y1}" rx=".9" ry="1.45" transform="rotate(22 .84 ${y1})" fill="${hi}"/>`;
    }
    return g + `<ellipse cx="0" cy="-8.3" rx=".8" ry="1.35" fill="${hi}"/></g>`;
  }
  /** a stalk from its foot (x, g), h tall, its top leaning `lean` to the side; a leaf on some */
  function stalk(x, g, h, lean, s, c, leaf) {
    const tx = x + lean, ty = g - h, rot = (Math.atan2(lean, h) * 180) / Math.PI * 1.5;
    let m = `<path d="M${f(x)} ${f(g)} Q${f(x)} ${f(g - h * .55)} ${f(tx)} ${f(ty)}" stroke="${c.stem}" stroke-width="${f(.72 * s)}" fill="none" stroke-linecap="round"/>`;
    if (leaf) { const y = f(g - h * .32), d = leaf * s; m += `<path d="M${f(x)} ${y} q${f(d * 2.2)} ${f(-.6 * s)} ${f(d * 4.4)} ${f(-4 * s)} q${f(-d * 2.8)} ${f(.6 * s)} ${f(-d * 4.4)} ${f(4.6 * s)} z" fill="${c.stem}"/>`; }
    return m + ear(tx, ty, s, rot, c.ear, c.hi);
  }
  /** the field's stalks from x0 to x1 on the ground g: a taller row behind, a shorter one in front, as [x, markup] */
  function stalks(x0, x1, g, o) {
    const out = [], nb = Math.max(4, Math.round((x1 - x0) / o.gap)), nf = Math.max(3, Math.round(nb * .66));
    for (let i = 0; i < nb; i++) {
      const x = x0 + (i + .5) * ((x1 - x0) / nb) + (rnd(i) - .5) * o.gap * .35;
      out.push([x, stalk(x, g, o.h + rnd(i + 40) * o.h * .26, o.lean * (.4 + rnd(i + 80)), o.s, o.back, i % 3 === 1 ? (i % 2 ? 1 : -1) : 0)]);
    }
    for (let i = 0; i < nf; i++) {
      const x = x0 + (i + .5) * ((x1 - x0) / nf) + (rnd(i + 120) - .5) * o.gap * .5;
      out.push([x, stalk(x, g + o.front, o.h * .7 + rnd(i + 160) * o.h * .2, o.lean * (.2 + rnd(i + 200) * .8), o.s * 1.06, o.fore, 0)]);
    }
    return out;
  }
  // the wheat's colours: the back row a little deeper, the front row sunlit
  const WHEAT = { back: { stem: '#c4912f', ear: '#d6a23a', hi: '#ecc15b' }, fore: { stem: '#dcaa3f', ear: '#f0c350', hi: '#ffe08c' }, ground: '#b98a2e' };
  const tint = (o, t) => { const r = {}; for (const k in o) r[k] = typeof o[k] === 'string' ? t(o[k]) : tint(o[k], t); return r; };

  /** the basket of first fruits standing on (x, y), s its size, t a colour's tone (night) */
  function basket(x, y, s, t) {
    const P = (dx, dy) => `${f(x + dx * s)} ${f(y + dy * s)}`, r = (v) => f(v * s);
    // the handle and two vine leaves behind the fruit
    let m = `<path d="M${P(-7.4, -7.6)} C${P(-7.2, -19.5)} ${P(7.2, -19.5)} ${P(7.4, -7.6)}" fill="none" stroke="${t('#9c5f2c')}" stroke-width="${r(1.5)}" stroke-linecap="round"/>`;
    m += `<path d="M${P(-4, -10.5)} q${r(-4.8)} ${r(-1.1)} ${r(-6.4)} ${r(-4.9)} q${r(4.6)} ${r(-.3)} ${r(6.4)} ${r(4.9)} z" fill="${t('#3f9a4e')}"/>`;
    m += `<path d="M${P(4.5, -11)} q${r(4.2)} ${r(-1.9)} ${r(5.2)} ${r(-5.5)} q${r(-4.5)} ${r(.7)} ${r(-5.2)} ${r(5.5)} z" fill="${t('#4fb05c')}"/>`;
    // a fig behind on the right (green), the pomegranate in the middle with its crown, a purple fig before it
    m += `<path d="M${P(6, -15)} C${P(8.4, -12.6)} ${P(9.2, -10)} ${P(6.2, -7.8)} C${P(3.2, -10)} ${P(3.8, -12.6)} ${P(6, -15)} Z" fill="${t('#97b83f')}"/><path d="M${P(6, -15)} l${r(.3)} ${r(-1.4)}" stroke="${t('#5d7a22')}" stroke-width="${r(.7)}" stroke-linecap="round"/>`;
    m += `<path d="M${P(-1.3, -14)} l${r(.3)} ${r(-2.4)} l${r(1)} ${r(1.2)} l${r(.8)} ${r(-1.5)} l${r(.8)} ${r(1.5)} l${r(1)} ${r(-1.2)} l${r(.3)} ${r(2.4)} z" fill="${t('#b0242b')}"/>`;
    m += `<circle cx="${f(x + .5 * s)}" cy="${f(y - 10.6 * s)}" r="${r(3.9)}" fill="${t('#e0383e')}"/><ellipse cx="${f(x - .9 * s)}" cy="${f(y - 12 * s)}" rx="${r(1.1)}" ry="${r(.65)}" fill="${t('#ff8f86')}"/>`;
    m += `<path d="M${P(3.6, -12.6)} C${P(5.8, -10.6)} ${P(6.2, -8.4)} ${P(3.4, -6.6)} C${P(.8, -8.6)} ${P(1.4, -10.6)} ${P(3.6, -12.6)} Z" fill="${t('#7d3c62')}"/><path d="M${P(3.6, -12.6)} l${r(-.2)} ${r(-1.3)}" stroke="${t('#4d2238')}" stroke-width="${r(.7)}" stroke-linecap="round"/>`;
    // the bunch of grapes on the left
    [[-4.6, -13.4], [-6.6, -12], [-4.2, -11.2], [-2.4, -12.4], [-6, -9.8], [-3.6, -9.2], [-5, -7.6]].forEach(([dx, dy], i) => {
      m += `<circle cx="${f(x + dx * s)}" cy="${f(y + dy * s)}" r="${r(1.35)}" fill="${t(i % 3 === 1 ? '#7f4fb8' : '#6a3fa0')}"/><circle cx="${f(x + (dx - .45) * s)}" cy="${f(y + (dy - .45) * s)}" r="${r(.38)}" fill="${t('#c2a6ee')}"/>`;
    });
    m += `<circle cx="${f(x - 5 * s)}" cy="${f(y - 13.8 * s)}" r="${r(.45)}" fill="${t('#b392e0')}"/><path d="M${P(-4.4, -14.6)} l${r(.8)} ${r(-1.6)}" stroke="${t('#5d7a22')}" stroke-width="${r(.6)}" stroke-linecap="round"/>`;
    // the basket: its body, the weave, the rim
    m += `<path d="M${P(-8.6, -7.2)} H${f(x + 8.6 * s)} L${P(6.4, 0)} Q${P(0, 1.2)} ${P(-6.4, 0)} Z" fill="${t('#b5733a')}"/>`;
    m += `<path d="M${P(-7.6, -4.6)} H${f(x + 7.6 * s)} M${P(-6.9, -2.2)} H${f(x + 6.9 * s)} M${P(-4, -7)} L${P(-3.4, .4)} M${P(0, -7)} V${f(y + .6 * s)} M${P(4, -7)} L${P(3.4, .4)}" stroke="${t('#8a5226')}" stroke-width="${r(.6)}" fill="none"/>`;
    m += `<rect x="${f(x - 9.4 * s)}" y="${f(y - 8.8 * s)}" width="${r(18.8)}" height="${r(2.6)}" rx="${r(1.3)}" fill="${t('#d39250')}"/>`;
    return m;
  }

  /** a water drop (falling down, round at its foot) at (x, y), s its size */
  const drop = (x, y, s) => `<path d="M${f(x)} ${f(y - 2.3 * s)} C${f(x + 1.1 * s)} ${f(y - .9 * s)} ${f(x + 1.35 * s)} ${f(y - .2 * s)} ${f(x + 1.35 * s)} ${f(y + .3 * s)} A${f(1.35 * s)} ${f(1.35 * s)} 0 0 1 ${f(x - 1.35 * s)} ${f(y + .3 * s)} C${f(x - 1.35 * s)} ${f(y - .2 * s)} ${f(x - 1.1 * s)} ${f(y - .9 * s)} ${f(x)} ${f(y - 2.3 * s)} Z" fill="#45aef0" stroke="#ffffff" stroke-width="${f(.35 * s)}" stroke-opacity=".85"/><circle cx="${f(x - .45 * s)}" cy="${f(y + .1 * s)}" r="${f(.4 * s)}" fill="#e9f7ff"/>`;
  // the splash: each drop's way (sideways, how high, how far below where it began) and its small delay
  const SPLASH = [[-30, -24, 6, .05], [-20, -36, 5, 0], [-9, -44, 4, .06], [3, -42, 4, .02], [14, -35, 5, .07], [24, -25, 6, .03], [-37, -13, 7, .1], [32, -12, 7, .11], [-3, -29, 5, .14]];
  const pc = (v) => f(v) + '%';
  // the landscapes whose water reaches past the house's left (sky.js: Eilat's bay, the lake): the field gets a strip
  // of the near shore to stand on
  const SHORE = { eilat: 1, lake: 1 };
  const shore = (x0, x1, g, col) => `<path d="M${f(x0)} ${f(g + 16)} Q${f(x0 + 3)} ${f(g - 3.4)} ${f(x0 + 14)} ${f(g - 3.6)} H${f(x1)} V${f(g + 16)} Z" fill="${col}"/>`;

  const SWAY = 'animation:sv-sway 1.05s both;animation-timing-function:cubic-bezier(.37,0,.63,1)';
  const FLY = '1s both';
  const css = [
    '.sv-wh{transform-origin:50% 100%}',
    '.sv-dy{opacity:0}',
    // on open: a gust passes over the field from the left, each strip a moment after the one before it
    `.hol-play .sv-wh{${SWAY};animation-delay:calc(.15s + var(--wd,0s) - var(--hp,0s))}`,
    // a tap: water drops splash up and fall back (a drop's sideways way at a steady pace, its height under gravity)
    `.hol-tap .sv-dx{animation:sv-dx ${FLY} linear;animation-delay:var(--dd,0s)}`,
    `.hol-tap .sv-dy{animation:sv-dy ${FLY};animation-delay:var(--dd,0s)}`,
    '@keyframes sv-sway{0%{transform:none}22%{transform:skewX(-13deg)}48%{transform:skewX(6deg)}74%{transform:skewX(-2.4deg)}100%{transform:none}}',
    '@keyframes sv-dx{0%{transform:none}100%{transform:translateX(var(--dx))}}',
    '@keyframes sv-dy{0%{opacity:0;transform:none;animation-timing-function:cubic-bezier(.25,.46,.45,.94)}7%{opacity:1}42%{transform:translateY(var(--up));animation-timing-function:cubic-bezier(.55,.085,.68,.53)}78%{opacity:1}100%{opacity:0;transform:translateY(var(--dn))}}',
  ].join('');

  /** the drops as parts: each one a part moving sideways around a part moving up and down, `box` its own rect */
  function sceneDrops(c, ox, oy) {
    SPLASH.forEach(([dx, up, dn, d]) => {
      const o = c.box('sv-dx', ox - 5, oy - 5, 10, 10, `--dx:${pc(dx * 10)};--dd:${d}s`);
      const y = c.box('sv-dy', ox - 5, oy - 5, 10, 10, `--up:${pc(up * 10)};--dn:${pc(dn * 10)};--dd:${d}s`, o);
      y.innerHTML = drop(ox, oy, 1.6);
    });
  }

  A.add('shavuot', {
    css,
    scene(c) {
      const hs = c.house, g = hs.base;
      // the land's own light: deeper at night, a little in the dark theme's dimmed sky
      const k = c.night ? .22 : c.dark ? .1 : 0, t = (col) => (k ? A.mix(col, c.sky[1], k) : col), tf = (col) => (k ? A.mix(col, c.sky[1], k * .6) : col);
      const w = tint(WHEAT, t);
      const fx0 = hs.x - 102, fx1 = hs.x - 46, bx = hs.x - 44;
      // the field's ground (on a strip of the near shore where the water reaches this far: Eilat, the lake), the
      // basket's shadow
      const s = c.still();
      s.innerHTML = (SHORE[c.kind] ? shore(fx0 - 16, hs.x, g, c.near) : '') + `<path d="M${f(fx0 - 4)} ${f(g + 2.6)} Q${f(fx0 - 2.6)} ${f(g - 1.6)} ${f(fx0 + 3)} ${f(g - 1.8)} H${f(fx1 - 2)} Q${f(fx1 + 3)} ${f(g - 1.6)} ${f(fx1 + 4)} ${f(g + 2.6)} Z" fill="${w.ground}"/>`
        + `<ellipse cx="${f(bx)}" cy="${f(g + 3)}" rx="12" ry="1.6" fill="#000" opacity=".2"/>`;
      // the wheat in four strips, each its own part (the gust reaches them one after another)
      const all = stalks(fx0, fx1, g, { gap: 3.5, h: 21, lean: 1.6, s: 1, front: 1.8, back: w.back, fore: w.fore });
      const q = (fx1 - fx0) / 4;
      for (let i = 0; i < 4; i++) {
        const a = fx0 + i * q, part = all.filter(([x]) => x >= a - (i ? 0 : 9) && (i === 3 || x < a + q));
        const b = c.box('sv-wh', a - 7, g - 38, q + 14, 41, `--wd:${(i * .08).toFixed(2)}s`);
        b.innerHTML = part.map(([, m]) => m).join('');
      }
      // the basket of first fruits in front of the field, by the house
      const bk = c.still();
      bk.innerHTML = basket(bx, g + 2.2, 1.2, tf);
      // a tap: water splashes over the field
      sceneDrops(c, hs.x - 68, g + 1);
    },
    home(look, h) {
      // the field behind, the basket in front of it on the right
      const w = WHEAT;
      let s = h.svg(`<path d="M2 57 Q3.4 50.6 10 50.4 H44 Q51 50.6 52 57 Z" fill="${w.ground}"/><ellipse cx="58.5" cy="56.6" rx="19" ry="2.3" fill="#000" opacity=".18"/>`);
      const all = stalks(5, 44, 53, { gap: 5, h: 17, lean: 2.2, s: 1.5, front: 1.6, back: w.back, fore: w.fore });
      [[0, 17], [17, 30], [30, 99]].forEach(([a, z], i) => {
        const part = all.filter(([x]) => x >= a && x < z);
        s += h.part('sv-wh', part.map(([, m]) => m).join(''), `${h.origin((a + Math.min(z, 44)) / 2, 54)};--wd:${(i * .1).toFixed(2)}s`);
      });
      s += h.svg(basket(58.5, 56, 2.05, (c) => c));
      // the splash (a tap on the picture): sideways and up as parts of the picture's own box (80 x 60)
      SPLASH.forEach(([dx, up, dn, d]) => {
        s += `<span class="hl sv-dx" style="--dx:${pc(dx / .8)};--dd:${d}s"><span class="hl sv-dy" style="--up:${pc(up * .8 / .6)};--dn:${pc(dn / .6)};--dd:${d}s"><svg viewBox="0 0 80 60" aria-hidden="true">${drop(34, 52, 2)}</svg></span></span>`;
      });
      return s;
    },
    homeZone: (fx) => (fx < .55 ? 'side' : 'house'),
    sticker(look, h) {
      // a slice of cheesecake: the baked top, the pale cut side, the biscuit base; berry sauce running over its edge, a
      // strawberry on a dab of cream
      const E = (x) => 21 - (x - 3.5) * (7.5 / 33); // the edge between the top and the cut side
      const shape = '<path d="M3.5 21 L26 8.5 L36.5 13.5 V27.5 L3.5 35 Z" fill="none"/><circle cx="25" cy="10.4" r="5.2" fill="none"/>';
      const drip = (x, l) => `L${f(x + 1.2)} ${f(E(x + 1.2) + 1.2)} V${f(E(x) + l)} A1.2 1.2 0 0 1 ${f(x - 1.2)} ${f(E(x) + l)} V${f(E(x - 1.2) + 1.2)}`;
      const sauce = `M8 ${f(E(8) - 1)} L34.5 ${f(E(34.5) - 1)} V${f(E(34.5) + 1.2)} ${drip(28, 3.4)} ${drip(19.5, 5.2)} ${drip(11.5, 2.8)} L8 ${f(E(8) + 1.2)} Z`;
      return h.die(shape)
        + '<path d="M3.5 21 L36.5 13.5 V27.5 L3.5 35 Z" fill="#fff1cf"/>'
        + '<path d="M3.5 31.4 L36.5 23.9 V27.5 L3.5 35 Z" fill="#c47f3c"/><path d="M3.5 31.4 L36.5 23.9" stroke="#a3652c" stroke-width=".7"/>'
        + '<path d="M3.5 21 L26 8.5 L36.5 13.5 Z" fill="#f6cd74"/><path d="M26.4 8.8 L36.2 13.4" stroke="#e0a64e" stroke-width="1.4" stroke-linecap="round"/>'
        + `<path d="${sauce}" fill="#d7263d"/><path d="M10 ${f(E(10) - .5)} L18 ${f(E(18) - .5)}" stroke="#ff8796" stroke-width=".7" stroke-linecap="round"/>`
        + '<ellipse cx="25" cy="13.4" rx="4.4" ry="1.9" fill="#fffaf0"/>'
        + '<path d="M25 14.6 C20.9 12.2 21.1 8 25 8 C28.9 8 29.1 12.2 25 14.6 Z" fill="#e8343f"/>'
        + '<g fill="#ffe37a"><circle cx="23.5" cy="10" r=".42"/><circle cx="26.4" cy="9.9" r=".42"/><circle cx="25" cy="11.8" r=".42"/><circle cx="23.8" cy="12.3" r=".38"/><circle cx="26.3" cy="12.2" r=".38"/></g>'
        + '<path d="M25 8.6 l-2.9 -1.3 l2.3 -.5 l.6 -1.9 l.7 1.9 l2.3 .4 z" fill="#3f9a4e"/>';
    },
    costume() {
      // a wreath of white flowers along the top of the head, the sprout coming up between them
      const R = 39, at = (deg, r) => { const a = (deg * Math.PI) / 180; return [f(60 + (r || R) * Math.cos(a)), f(64 + (r || R) * Math.sin(a))]; };
      const [ax, ay] = at(-162), [bx, by] = at(-18);
      let s = `<path d="M${ax} ${ay} A${R} ${R} 0 0 1 ${bx} ${by}" fill="none" stroke="#3a8f48" stroke-width="2.4" stroke-linecap="round"/>`;
      // leaves along the vine, lying with it
      [-165, -140, -118, -97, -83, -62, -40, -15].forEach((a, i) => {
        const [x, y] = at(a), rot = a + 90 + (i % 2 ? 28 : -28);
        s += `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="1.6" transform="rotate(${f(rot)} ${x} ${y})" fill="${i % 2 ? '#4fb05c' : '#3f9a4e'}"/>`;
      });
      // the flowers: five white petals and a yellow middle
      [-151, -129, -107, -73, -51, -29].forEach((a) => {
        const [x, y] = at(a);
        for (let p = 0; p < 5; p++) {
          const q = ((p * 72 + a) * Math.PI) / 180;
          s += `<circle cx="${f(x + 2.5 * Math.cos(q))}" cy="${f(y + 2.5 * Math.sin(q))}" r="2.3" fill="#ffffff" stroke="#d9d3c4" stroke-width=".5"/>`;
        }
        s += `<circle cx="${x}" cy="${y}" r="1.7" fill="#ffcf3f"/>`;
      });
      return { hat: s };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
