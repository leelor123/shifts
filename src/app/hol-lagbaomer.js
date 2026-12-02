/* ============================================================
 * hol-lagbaomer.js — Lag BaOmer (HOLIDAY-THEMES-PLAN.md §12). On the edge (the pay card's, the sheet's): a big bonfire
 * in the middle, a stack of spare logs at its left, potatoes in foil and a marshmallow on a planted stick at its right.
 * On the eve, by day, the bonfire is a pile of wood (part 'wood'); from sunset it burns and sparks rise slowly all night
 * ('fire', the one motion that goes on); the next day glowing embers with a thin smoke ('embers'), the marshmallow
 * toasting as the days go. On open and on a tap a puff of sparks rises from the fire or the embers; by the pile of
 * wood, its top plank is set in place. Sticker: a marshmallow on a stick. The coin: holds one.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const n2 = (v) => +(+v).toFixed(2);

  /* ---------------- the pile ---------------- */
  // the planks leaning together like a tent, around its foot (0, 0): [foot x, top x, top y, at the back]; the last is
  // the one set in place by day
  const PLANKS = [[-12, 3.5, -29, 1], [12, -3.5, -29, 1], [-3, 2, -31, 1], [4.5, -2, -31, 1], [-17, 2.5, -25.5], [-8, 1.5, -30], [-.5, .5, -31], [8, -1.5, -30], [17.5, -2.5, -25.5]];
  const TOP = PLANKS.length - 1;
  // the cut ends of the logs stacked in front
  const ENDS = [[-11.4, -3], [-5.4, -3], [-8.4, -8.2], [5.4, -3], [11.2, -3], [8.3, -8.2]];
  const WOOD = { back: '#76461f', front: ['#a86b34', '#925829'], hi: '#c98d52', end: '#e6b77f', ring: '#b47a42', bark: '#6f4320' };
  const BURNT = { back: '#2c1b10', front: ['#4b2e1a', '#3f2515'], hi: '#ff9a45', end: '#7a3a1c', ring: '#ffa548', bark: '#2c1b10' };

  /** one plank: a thick round-ended stroke, a light edge along the front ones */
  function plank(x, g, s, i, pal) {
    const [fx, tx, ty, back] = PLANKS[i], x1 = x + fx * s, x2 = x + tx * s, y2 = g + ty * s;
    let m = `<path d="M${n2(x1)} ${n2(g)}L${n2(x2)} ${n2(y2)}" stroke="${back ? pal.back : pal.front[i % 2]}" stroke-width="${n2((back ? 3.4 : 3.8) * s)}" stroke-linecap="round"/>`;
    if (!back) m += `<path d="M${n2(x1 - .7 * s)} ${n2(g - 1.4 * s)}L${n2(x2 - .7 * s + (x1 - x2) * .3)} ${n2(y2 + (g - y2) * .3)}" stroke="${pal.hi}" stroke-width="${n2(.8 * s)}" stroke-linecap="round" opacity=".7"/>`;
    return m;
  }
  /** the pile of wood around its foot (x, g), at scale s; `skip`: a plank drawn apart */
  function pile(x, g, s, pal, skip) {
    let m = '';
    PLANKS.forEach((p, i) => { if (p[3] && i !== skip) m += plank(x, g, s, i, pal); });
    PLANKS.forEach((p, i) => { if (!p[3] && i !== skip) m += plank(x, g, s, i, pal); });
    return m + ends(x, g, s, pal);
  }
  const ends = (x, g, s, pal) => ENDS.map(([dx, dy]) => `<circle cx="${n2(x + dx * s)}" cy="${n2(g + dy * s)}" r="${n2(3 * s)}" fill="${pal.end}" stroke="${pal.bark}" stroke-width="${n2(.9 * s)}"/>`
    + `<circle cx="${n2(x + dx * s)}" cy="${n2(g + dy * s)}" r="${n2(1.35 * s)}" fill="none" stroke="${pal.ring}" stroke-width="${n2(.55 * s)}"/>`).join('');

  // a flame with three tongues, its foot's middle at (0, 0), 1 high
  const FLAME = 'M-.38 0C-.5-.22-.42-.46-.27-.66C-.24-.52-.16-.46-.1-.44C-.12-.66-.04-.84.04-1C.12-.82.2-.66.18-.5C.24-.56.28-.62.32-.72C.46-.48.5-.2.38 0Q0 .1-.38 0Z';
  const flame = (x, y, h, w, fill) => `<path d="${FLAME}" transform="translate(${n2(x)} ${n2(y)}) scale(${n2(w)} ${n2(h)})" fill="${fill}"/>`;
  /** the fire over the pile: orange, amber, a pale yellow heart */
  const flames = (x, g, s) => flame(x, g - 4 * s, 34 * s, 34 * s, '#ff7a2c') + flame(x + .3 * s, g - 4 * s, 25 * s, 25 * s, '#ffa63e') + flame(x + .6 * s, g - 4.5 * s, 15 * s, 15 * s, '#ffe07e');
  /** the warm light around the fire, `r` across (a gradient `id` of its own) */
  const glow = (x, g, s, id, op, r) => `<defs><radialGradient id="${id}"><stop offset="0" stop-color="#ffb547" stop-opacity="${op}"/><stop offset="1" stop-color="#ffb547" stop-opacity="0"/></radialGradient></defs>`
    + `<circle cx="${n2(x)}" cy="${n2(g - 16 * s)}" r="${n2(r)}" fill="url(#${id})"/><ellipse cx="${n2(x)}" cy="${n2(g + .5 * s)}" rx="${n2(26 * s)}" ry="${n2(3.4 * s)}" fill="#ffb547" opacity=".42"/>`;

  /** the next day: charred logs low on a mound of ash, glowing in their cracks, and a thin smoke rising `k` high (two
   *  gradient ids of its own: id + 's', id + 'g') */
  function embers(x, g, s, id, k) {
    const P = (dx, dy) => `${n2(x + dx * s)} ${n2(g + dy * s)}`, Q = (dx, dy) => P(dx, -11 + (dy + 11) * k);
    const logs = [[-15, -2.6, 8, -6.6], [14, -2.6, -6, -7.6], [-10, -2, 11, -2.4], [-3, -6, 6, -9.6]];
    const cracks = [[-11.5, -3.6, -6, -4.9], [3, -6.4, 7.5, -4.8], [-1.5, -2.2, 4.5, -2.3], [0, -8.4, 3.8, -9.2]];
    const dots = [[-8.5, -4.6], [5.5, -6.6], [1.5, -3.2], [9.5, -3.4], [-4, -7.2]];
    return `<defs><linearGradient id="${id}s" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#dfe2e8" stop-opacity=".8"/><stop offset="1" stop-color="#dfe2e8" stop-opacity="0"/></linearGradient>`
      + `<radialGradient id="${id}g"><stop offset="0" stop-color="#ff8a3d" stop-opacity=".55"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></radialGradient></defs>`
      + `<circle cx="${n2(x)}" cy="${n2(g - 6 * s)}" r="${n2(12 * s)}" fill="url(#${id}g)"/>`
      + `<path d="M${P(-18, .6)}Q${P(0, -7)} ${P(18, .6)}Z" fill="#9e9891"/><path d="M${P(-18, .6)}Q${P(0, -2)} ${P(18, .6)}Z" fill="#857f78"/>`
      + logs.map(([a, b, c, d]) => `<path d="M${P(a, b)}L${P(c, d)}" stroke="#3a2a22" stroke-width="${n2(3.8 * s)}" stroke-linecap="round"/>`).join('')
      + `<path d="${cracks.map(([a, b, c, d]) => `M${P(a, b)}L${P(c, d)}`).join('')}" stroke="#ff7a2a" stroke-width="${n2(1.2 * s)}" stroke-linecap="round"/>`
      + `<g fill="#ffc15e">${dots.map(([a, b]) => `<circle cx="${n2(x + a * s)}" cy="${n2(g + b * s)}" r="${n2(.85 * s)}"/>`).join('')}</g>`
      + `<path d="M${Q(-2, -11)}C${Q(-8, -19)} ${Q(4, -25)} ${Q(-1, -34)}S${Q(5, -45)} ${Q(2, -53)}" stroke="url(#${id}s)" stroke-width="${n2(1.8 * s)}" stroke-linecap="round" fill="none"/>`
      + `<path d="M${Q(5, -10)}C${Q(9, -17)} ${Q(1, -22)} ${Q(6, -30)}S${Q(3, -38)} ${Q(7, -43)}" stroke="url(#${id}s)" stroke-width="${n2(1.3 * s)}" stroke-linecap="round" fill="none"/>`;
  }

  /* ---------------- the sparks ---------------- */
  // all night, slowly, from the flames: [x from the middle, where it starts, how high it goes, seconds, delay, which
  // drift, where it rests when nothing moves (0..1 of the way)]
  const NIGHT = [[-14, 30, 30, 4.6, 0, 1, .2], [10, 24, 30, 5.2, -1.3, 2, .5], [-3, 20, 26, 4.2, -2.6, 1, .74], [17, 34, 30, 5.6, -3.4, 2, .34],
    [-20, 38, 30, 4.9, -.7, 2, .6], [4, 14, 22, 5.8, -4.4, 1, .86], [-8, 26, 28, 4.4, -2, 2, .42]];
  // a puff on open and on a tap: [x from the middle, where it starts, how high, delay, which way]
  const PUFF = [[-10, 26, 34, 0, 1], [6, 20, 38, .08, 2], [0, 30, 34, .16, 3], [-18, 34, 32, .22, 1], [15, 32, 34, .3, 3], [-4, 16, 30, .36, 2]];
  const spark = (x, y) => `<circle cx="${n2(x)}" cy="${n2(y)}" r="2.7" fill="#ffb547" opacity=".3"/><circle cx="${n2(x)}" cy="${n2(y)}" r="1.35" fill="#ffe9a6"/>`;

  const css = [
    // all night: each spark rises and fades on its own beat (counted from the clock: two drawings move as one)
    '.lb-up1{animation:lb-up1 var(--t,5s) ease-out infinite;animation-delay:calc(var(--sk0,0s) + var(--d,0s))}',
    '.lb-up2{animation:lb-up2 var(--t,5s) ease-out infinite;animation-delay:calc(var(--sk0,0s) + var(--d,0s))}',
    '@keyframes lb-up1{0%{opacity:0;transform:none}15%{opacity:1}50%{transform:translate(28%,-48%)}75%{opacity:.8}100%{opacity:0;transform:translate(-12%,-96%)}}',
    '@keyframes lb-up2{0%{opacity:0;transform:none}15%{opacity:1}50%{transform:translate(-28%,-48%)}75%{opacity:.8}100%{opacity:0;transform:translate(12%,-96%)}}',
    // on open and on a tap: a puff of sparks (none at rest)
    '.lb-pp{opacity:0}',
    ...[1, 2, 3].map((v) => `.hol-play .lb-p${v}{animation:lb-p${v} 1.1s ease-out both;animation-delay:calc(var(--pd,0s) - var(--hp,0s))}.hol-tap .lb-p${v}{animation:lb-p${v} 1.1s ease-out both;animation-delay:var(--pd,0s)}`),
    '@keyframes lb-p1{0%{opacity:0;transform:none}8%{opacity:1}70%{opacity:.9}100%{opacity:0;transform:translate(-70%,-96%)}}',
    '@keyframes lb-p2{0%{opacity:0;transform:none}8%{opacity:1}70%{opacity:.9}100%{opacity:0;transform:translate(10%,-96%)}}',
    '@keyframes lb-p3{0%{opacity:0;transform:none}8%{opacity:1}70%{opacity:.9}100%{opacity:0;transform:translate(70%,-96%)}}',
    // the pile of wood: its top plank set in place, rocking on its foot
    '.hol-play .lb-pk{animation:lb-set 1s ease-in-out both;animation-delay:calc(.15s - var(--hp,0s))}',
    '.hol-tap .lb-pk{animation:lb-set 1s ease-in-out both}',
    '@keyframes lb-set{0%,100%{transform:none}22%{transform:rotate(-9deg)}48%{transform:rotate(5deg)}70%{transform:rotate(-2.5deg)}86%{transform:rotate(1deg)}}',
  ].join('');

  /* ---------------- the edge ---------------- */
  const X = 180, G = 80, S = 2.2; // the bonfire's middle, the edge, its size
  // a part of the edge over a rect of it (its own drawing of that rect), so its motion is counted in its own box
  const span = (cls, [bx, by, bw, bh], inner, style) => `<span class="hl ${cls}" style="inset:auto;left:${n2((bx / 360) * 100)}%;top:${n2((by / 80) * 100)}%;width:${n2((bw / 360) * 100)}%;height:${n2((bh / 80) * 100)}%${style ? ';' + style : ''}"><svg viewBox="${n2(bx)} ${n2(by)} ${n2(bw)} ${n2(bh)}" preserveAspectRatio="none" aria-hidden="true">${inner}</svg></span>`;
  /** a spark as a part: a box 16 wide from where it starts up to how high it goes, the spark at its foot */
  const sparkPart = (cls, x, y, rise, style) => span(cls, [x - 8, y - rise, 16, rise + 4], spark(x, y), style);

  /** the spare logs stacked by the fire, seen end on: three, two, one (r: a log's radius) */
  function stack(x, g, r) {
    let m = `<ellipse cx="${x}" cy="${g - .5}" rx="${n2(r * 3.4)}" ry="2.2" fill="#000" opacity=".18"/>`;
    [[-2, 0, 2], [-1, 1], [0]].forEach((row, j) => row.forEach((k) => {
      const cx = n2(x + k * r), cy = n2(g - r - j * r * 1.74);
      m += `<circle cx="${cx}" cy="${cy}" r="${n2(r - .5)}" fill="${WOOD.end}" stroke="${WOOD.bark}" stroke-width="${n2(r * .24)}"/>`
        + `<circle cx="${cx}" cy="${cy}" r="${n2(r * .5)}" fill="none" stroke="${WOOD.ring}" stroke-width="${n2(r * .12)}"/><circle cx="${cx}" cy="${cy}" r="${n2(r * .14)}" fill="${WOOD.ring}"/>`;
    }));
    return m;
  }
  /** a potato wrapped in foil, waiting for the fire: a crinkled silver lump gathered at the top, its facets catching
   *  the light, a bright streak or two */
  function potato(x, g, w, h) {
    const P = (u, v) => `${n2(x + u * w)} ${n2(g - v * h)}`;
    const out = `M${P(-.5, 0)}L${P(-.53, .3)}L${P(-.45, .56)}L${P(-.3, .8)}L${P(-.14, .9)}L${P(-.06, 1.1)}L${P(.07, .96)}L${P(.21, .93)}L${P(.37, .74)}L${P(.49, .48)}L${P(.53, .2)}L${P(.5, 0)}Z`;
    return `<path d="${out}" fill="#cdd4de"/>`
      + `<path d="M${P(-.5, 0)}L${P(-.53, .3)}L${P(-.45, .56)}L${P(-.3, .8)}L${P(-.14, .9)}L${P(-.08, .5)}L${P(-.18, 0)}Z" fill="#eef1f5"/>`
      + `<path d="M${P(.5, 0)}L${P(.53, .2)}L${P(.49, .48)}L${P(.37, .74)}L${P(.21, .93)}L${P(.15, .45)}L${P(.22, 0)}Z" fill="#a7b0bd"/>`
      + `<path d="M${P(-.08, .5)}L${P(.15, .45)}M${P(-.14, .9)}L${P(-.08, .5)}M${P(.21, .93)}L${P(.15, .45)}" stroke="#949eae" stroke-width=".8" stroke-linecap="round" fill="none"/>`
      + `<path d="M${P(-.36, .42)}L${P(-.24, .7)}M${P(.02, .66)}L${P(.08, .8)}" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`
      + `<path d="${out}" fill="none" stroke="#6f7888" stroke-width="1" stroke-linejoin="round"/>`;
  }
  /** a marshmallow on a stick planted by the fire, leaning over towards it: white on the eve, golden at night, well
   *  toasted the next day */
  function roast(part) {
    const T = [255, 16], C = [264.9, 24.4], w = 19, hh = 15, r = 5.6, L = C[0] - w / 2, Y = C[1] - hh / 2;
    const toast = part === 'fire' ? ['#eeb56a', '#d0893f'] : part === 'embers' ? ['#d4914a', '#a8662c'] : null;
    return `<path d="M330 79L${T[0]} ${T[1]}" stroke="#5e3d1f" stroke-width="4.4" stroke-linecap="round"/><path d="M330 79L${T[0]} ${T[1]}" stroke="#a7713e" stroke-width="2.6" stroke-linecap="round"/>`
      + `<g transform="rotate(40.5 ${C[0]} ${C[1]})"><rect x="${n2(L)}" y="${n2(Y)}" width="${w}" height="${hh}" rx="${r}" fill="#fff6ea"/>`
      + (toast ? `<path d="M${n2(L)} ${n2(C[1] + .6)}h${w}v${n2(hh / 2 - .6 - r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n2(-(w - 2 * r))}a${r} ${r} 0 0 1 ${-r} ${-r}z" fill="${toast[0]}"/>`
        + `<path d="M${n2(L + 2)} ${n2(Y + hh - 2.8)}q${n2(w / 2 - 2)} 3 ${n2(w - 4)} 0" stroke="${toast[1]}" stroke-width="1.6" stroke-linecap="round" fill="none"/>` : '')
      + `<ellipse cx="${n2(C[0] - w * .18)}" cy="${n2(C[1] - hh * .22)}" rx="4" ry="1.5" fill="#ffffff"/>`
      + `<rect x="${n2(L)}" y="${n2(Y)}" width="${w}" height="${hh}" rx="${r}" fill="none" stroke="#b9a07e" stroke-width=".9"/></g>`;
  }

  A.add('lagbaomer', {
    css,
    perch(look, h) {
      const part = look.part || 'wood';
      const sides = stack(64, G, 8.5) + potato(284, G, 24, 16) + potato(308, G, 19, 13) + roast(part);
      let m;
      if (part === 'fire') m = h.svg(glow(X, G, 2, 'lb-pg', .5, 60) + sides + pile(X, G, S, BURNT) + flames(X, G, 2));
      else if (part === 'embers') m = h.svg(sides + embers(X, G, 2.5, 'lb-pe', .5));
      else {
        // the pile of wood, its shadow, and its top plank apart (it is set in place on open)
        m = h.svg(sides + `<ellipse cx="${X}" cy="${G - .5}" rx="${n2(21 * S)}" ry="2.6" fill="#000" opacity=".2"/>` + pile(X, G, S, WOOD, TOP))
          + h.part('lb-pk', plank(X, G, S, TOP, WOOD), h.origin(X + PLANKS[TOP][0] * S, G));
      }
      // all night the sparks rise from the flames; on open and on a tap a puff of them (from the embers: lower, fewer)
      if (part === 'fire') NIGHT.forEach(([dx, y, up, t, d, v, rest]) => { m += sparkPart('lb-up' + v, X + dx, y, up, `--t:${t}s;--d:${d}s;opacity:${n2(1 - rest * .75)};transform:translate(${v === 1 ? 20 : -20}%,${n2(-rest * 96)}%)`); });
      if (part !== 'wood') PUFF.forEach(([dx, y, up, d, v], i) => { if (part === 'embers' && i > 3) return; m += sparkPart('lb-pp lb-p' + v, X + dx * (part === 'embers' ? 1.3 : 1), part === 'embers' ? 56 - i * 2 : y, part === 'embers' ? up * .8 : up, `--pd:${d}s`); });
      return m;
    },
    perchZone: () => 'house',
    sticker(look, h) {
      // a toasted marshmallow on a stick: the stick, the marshmallow along it, the stick's tip through it
      const stick = '<path d="M6.5 35L31.5 8" stroke="#a0662f" stroke-width="2.6" stroke-linecap="round"/>';
      const shape = '<rect x="14.5" y="10.25" width="17" height="13.5" rx="5" transform="rotate(-46.6 23 17)"/>';
      return h.die(stick + shape.replace('<rect', '<rect fill="#ffffff"'))
        + stick
        + '<g transform="rotate(-46.6 23 17)"><rect x="14.5" y="10.25" width="17" height="13.5" rx="5" fill="#fff6ea"/>'
        + '<path d="M14.5 17.6h17v1.15a5 5 0 0 1 -5 5h-7a5 5 0 0 1 -5 -5z" fill="#e8ad63"/>'
        + '<path d="M15.8 21.3q7.2 3 14.4 0" stroke="#c07a39" stroke-width="1.5" stroke-linecap="round" fill="none"/>'
        + '<ellipse cx="19.4" cy="13.2" rx="3.6" ry="1.3" fill="#ffffff"/>'
        + '<rect x="14.5" y="10.25" width="17" height="13.5" rx="5" fill="none" stroke="#d8c2a3" stroke-width=".7"/></g>'
        + '<path d="M29.4 10.3L31.5 8" stroke="#a0662f" stroke-width="2.2" stroke-linecap="round"/>';
    },
    costume() {
      // a stick in its right hand with a toasted marshmallow on its end; the fist closes over the stick
      return {
        held: '<path d="M109 62L112.7 12.5" stroke="#9c6a3a" stroke-width="2.4" stroke-linecap="round"/>'
          + '<g transform="rotate(4.3 112 22.5)"><rect x="106" y="15.5" width="12" height="14" rx="4.2" fill="#fff6ea"/>'
          + '<path d="M112 15.5h1.8a4.2 4.2 0 0 1 4.2 4.2v5.6a4.2 4.2 0 0 1 -4.2 4.2h-1.8z" fill="#e8ad63"/><path d="M115.6 17.6v9.8" stroke="#c07a39" stroke-width="1.3" stroke-linecap="round"/><ellipse cx="108.8" cy="19.6" rx="1.1" ry="2.6" fill="#ffffff"/>'
          + '<rect x="106" y="15.5" width="12" height="14" rx="4.2" fill="none" stroke="#d8c2a3" stroke-width=".6"/></g>'
          + '<circle cx="110" cy="56" r="3.6" fill="#e8990c"/>',
      };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
