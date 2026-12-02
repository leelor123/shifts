/* ============================================================
 * hol-purim.js — Purim (HOLIDAY-THEMES-PLAN.md §6). By day and by night: colourful serpentines across the top of the
 * sky (a scalloped garland with curls hanging from it, two more curls on the house's eaves), and the sun (or the moon)
 * wearing an eye mask; no mask when the weather hides them. On open confetti falls; a tap brings more. Sticker: a
 * hamantash. The coin: a different costume every year (a clown, a pirate, an astronaut, a wizard).
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  // the serpentines' colours: [the face, the back of the twist]
  const RIB = [['#ff6fae', '#d8458b'], ['#ffd04d', '#dba21d'], ['#3fcfd9', '#1d9cae'], ['#9b76ff', '#6b47d6'], ['#ff9a4d', '#dd6b22'], ['#6cd47c', '#38a452']];
  const CONF = ['#ff5c9a', '#ffc93d', '#33c3d6', '#8a5cf6', '#ff8a3d', '#5fd068', '#4f8dff'];
  const MASK = '#7d4fe0', TRIM = '#ffd25e';

  /** a paper ribbon along a line of points, twisting as it goes: the back of each twist darker, its face lighter.
   *  pts: [x, y] every unit or so; amp(s): how far it swings at length s; lam: the length of one twist */
  function ribbon(pts, amp, lam, col, sw) {
    let s = 0, back = '', face = '', on = false;
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i], [nx, ny] = pts[Math.min(i + 1, pts.length - 1)], [px, py] = pts[Math.max(i - 1, 0)];
      if (i) s += Math.hypot(x - px, y - py);
      const dx = nx - px, dy = ny - py, d = Math.hypot(dx, dy) || 1, th = (2 * Math.PI * s) / lam, a = amp(s);
      const X = x - (dy / d) * a * Math.sin(th), Y = y + (dx / d) * a * Math.sin(th), p = f1(X) + ' ' + f1(Y);
      back += (i ? ' L' : 'M') + p;
      const front = Math.cos(th) > 0;
      if (front) face += (on ? ' L' : ' M') + p;
      on = front;
    }
    const st = `fill="none" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"`;
    return `<path d="${back}" stroke="${col[1]}" ${st}/>` + (face ? `<path d="${face.trim()}" stroke="${col[0]}" ${st}/>` : '');
  }
  /** a curl hanging from (x, y), len long */
  const curl = (x, y, len, col, k) => {
    const pts = [];
    for (let i = 0; i <= len; i++) pts.push([x, y + i]);
    return ribbon(pts, (s) => 3.1 * k * (1 - (.3 * s) / len), 8.4 * k, col, 2.2 * k);
  };
  /** a swag between two pins: a quadratic dipping `dip` below them */
  const swag = (x1, x2, y, dip, col, k) => {
    const pts = [], n = Math.max(8, Math.round(Math.abs(x2 - x1)));
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x1 + (x2 - x1) * t, y + 4 * dip * t * (1 - t)]); }
    return ribbon(pts, () => 1.3 * k, 7 * k, col, 2 * k);
  };

  /** the eye mask, its middle at (cx, cy), u units to its own unit (it is 33 u wide), turned by rot degrees */
  function mask(cx, cy, u, o) {
    o = o || {};
    const P = (x, y) => f1(x * u) + ' ' + f1(y * u);
    const d = `M${P(0, -2.4)} C${P(3, -5)} ${P(8, -6)} ${P(12, -5.2)} C${P(14, -4.8)} ${P(15.4, -6)} ${P(16.2, -7.4)} C${P(17.2, -3.6)} ${P(16.2, 1.4)} ${P(13, 3.8)} C${P(10.2, 5.8)} ${P(6, 5.6)} ${P(3.6, 3.6)} C${P(2.4, 2.6)} ${P(1.2, 1.4)} ${P(0, 1.4)}`
      + ` C${P(-1.2, 1.4)} ${P(-2.4, 2.6)} ${P(-3.6, 3.6)} C${P(-6, 5.6)} ${P(-10.2, 5.8)} ${P(-13, 3.8)} C${P(-16.2, 1.4)} ${P(-17.2, -3.6)} ${P(-16.2, -7.4)} C${P(-15.4, -6)} ${P(-14, -4.8)} ${P(-12, -5.2)} C${P(-8, -6)} ${P(-3, -5)} ${P(0, -2.4)} Z`
      // the eye holes
      + ` M${P(3.2, -.4)} Q${P(6.8, -4.6)} ${P(10.6, -1)} Q${P(7.2, 2.8)} ${P(3.2, -.4)} Z M${P(-3.2, -.4)} Q${P(-6.8, -4.6)} ${P(-10.6, -1)} Q${P(-7.2, 2.8)} ${P(-3.2, -.4)} Z`;
    let s = `<path d="${d}" fill-rule="evenodd" fill="${o.fill || MASK}" stroke="${TRIM}" stroke-width="${f1(.8 * u)}" stroke-linejoin="round"/>`;
    // a light sheen on its brow, a jewel on the bridge
    s += `<path d="M${P(-12.6, -3.6)} C${P(-8, -4.6)} ${P(-4, -3.8)} ${P(-1.6, -1.6)} M${P(12.6, -3.6)} C${P(8, -4.6)} ${P(4, -3.8)} ${P(1.6, -1.6)}" fill="none" stroke="#ffffff" stroke-opacity=".35" stroke-width="${f1(.9 * u)}" stroke-linecap="round"/>`;
    s += `<circle cx="0" cy="${f1(-.6 * u)}" r="${f1(1.1 * u)}" fill="${o.gem || '#ff6fae'}" stroke="${TRIM}" stroke-width="${f1(.5 * u)}"/>`;
    // a face behind it (the sun's, the moon's): eyes looking through, a small smile
    if (o.eyes) s += `<circle cx="${f1(6.9 * u)}" cy="${f1(-.8 * u)}" r="${f1(1.35 * u)}" fill="${o.eyes}"/><circle cx="${f1(-6.9 * u)}" cy="${f1(-.8 * u)}" r="${f1(1.35 * u)}" fill="${o.eyes}"/>`
      + `<path d="M${P(-3.6, 6.4)} Q${P(0, 9.6)} ${P(3.6, 6.4)}" fill="none" stroke="${o.eyes}" stroke-width="${f1(1.1 * u)}" stroke-linecap="round"/>`;
    return `<g transform="translate(${f1(cx)} ${f1(cy)})${o.rot ? ` rotate(${o.rot})` : ''}">${s}</g>`;
  }

  /** a five-pointed star */
  const star = (x, y, r, fill) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + f1(x + q * Math.cos(a)) + ' ' + f1(y + q * Math.sin(a)); } return `<path d="${d}Z" fill="${fill}" stroke-linejoin="round"/>`; };

  /** a confetti piece at (x, y): a strip or a dot */
  const bit = (x, y, k, i, rot) => (i % 4 === 3
    ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(2.2 * k)}" fill="${CONF[i % CONF.length]}"/>`
    : `<rect x="${f1(x - 3.4 * k)}" y="${f1(y - 1.7 * k)}" width="${f1(6.8 * k)}" height="${f1(3.4 * k)}" rx="${f1(.7 * k)}" fill="${CONF[i % CONF.length]}" transform="rotate(${rot} ${f1(x)} ${f1(y)})"/>`);

  // the same confetti every time it is drawn (a seeded chance)
  const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;

  // the fall: steady (linear), swaying side to side and tumbling (scaleX), in from nothing and out to nothing, so the
  // first and the last frame are the rest pose (no confetti); K is the unit: the sky's drawing unit, the picture's %
  const fall = (name, K) => {
    const f = (p, sx, sc) => `transform:translate(calc((var(--x) * ${p} + var(--s) * ${sx}) * ${K}),calc(var(--y) * ${p} * ${K})) rotate(calc(var(--r) * ${p})) scaleX(${sc})`;
    return `@keyframes ${name}{0%{opacity:0;${f(0, 0, 1)}}12%{opacity:1}30%{${f(.3, 1, .3)}}55%{${f(.55, -1, 1)}}80%{opacity:1;${f(.8, 1, .3)}}100%{opacity:0;${f(1, 0, 1)}}}`;
  };
  const css = [
    '.pu-cf,.pu-hc{opacity:0}',
    '.hol-play .pu-cf{animation:pu-cf var(--t,1.1s) linear both;animation-delay:calc(var(--d,0s) - var(--hp,0s))}',
    '.hol-tap .pu-cf{animation:pu-cf var(--t,1.1s) linear both;animation-delay:var(--d,0s)}',
    '.hol-play .pu-hc{animation:pu-hcf var(--t,1.1s) linear both;animation-delay:calc(var(--d,0s) - var(--hp,0s))}',
    '.hol-tap .pu-hc{animation:pu-hcf var(--t,1.1s) linear both;animation-delay:var(--d,0s)}',
    fall('pu-cf', 'var(--sku, 1) * 1px'),
    fall('pu-hcf', '1%'),
  ].join('');

  A.add('purim', {
    css,
    scene(c) {
      const { X, house: hs } = c, k = Math.min(1.25, Math.max(1, c.W / 390 * .8));
      const tone = (col) => (c.dark ? [c.mix(col[0], c.sky[1], .14), c.mix(col[1], c.sky[1], .14)] : col);
      const s = c.still();
      let m = '';
      // the garland across the top: a swag of each colour between pins, shallow over the logo
      const pins = [-6, 52, 112, 166, 224, 278, 338, 396].map(X), dips = [20, 17, 9, 8, 9, 17, 20];
      for (let i = 0; i < pins.length - 1; i++) m += swag(pins[i], pins[i + 1], -1, dips[i], tone(RIB[i % RIB.length]), k);
      // the curls hanging from the pins (and two more near the edges), kept clear of the sun and the moon and short
      // over the logo
      const bodies = [c.sun, c.moon && c.moon[3] > .5 ? c.moon : null].filter(Boolean);
      const swagY = (x) => { for (let i = 0; i < pins.length - 1; i++) if (x >= pins[i] && x <= pins[i + 1]) { const t = (x - pins[i]) / (pins[i + 1] - pins[i]); return -1 + 4 * dips[i] * t * (1 - t); } return -1; };
      [[18, 62, 3], [52, 46, 4], [112, 30, 1], [166, 15, 5], [224, 15, 2], [278, 30, 0], [338, 46, 3], [372, 62, 1]].forEach(([x0, len, ci]) => {
        const x = X(x0), y = swagY(x);
        bodies.forEach(([bx, by, br]) => { if (Math.abs(x - bx) < br + 9) len = Math.min(len, by - br - 8 - y); });
        if (len >= 10) m += curl(x, y, len, tone(RIB[ci]), k);
      });
      // a short serpentine under the house's eaves, a curl at each corner
      if (hs) {
        const ey = hs.base - hs.wall + 1.2, l = hs.x - hs.w / 2 - 1, r = hs.x + hs.w / 2 + 1;
        m += swag(l, hs.x, ey, 2.2, tone(RIB[0]), .8) + swag(hs.x, r, ey, 2.2, tone(RIB[2]), .8);
        m += curl(l, ey, 11, tone(RIB[1]), .75) + curl(r, ey, 11, tone(RIB[3]), .75);
      }
      // the sun (or the moon) in an eye mask, looking through it
      if (c.sun) { const [x, y, r] = c.sun; m += mask(x, y - r * .12, r / 12, { eyes: '#6b3d12' }); }
      else if (bodies[0]) { const [x, y, r] = bodies[0]; m += mask(x, y - r * .12, r / 12, { eyes: '#3b3f5c' }); }
      s.innerHTML = m;
      // the confetti: each piece its own small part, falling on open and on a tap. Down the two sides to the land;
      // beside the logo only a little way, gone before the greeting
      const rnd = seeded(20270323), N = 33;
      for (let i = 0; i < N; i++) {
        const g = i % 3, j = Math.floor(i / 3), side = g < 2;
        const x = side ? X(g === 0 ? 6 + (j + rnd() * .8) * 8.6 : 290 + (j + rnd() * .8) * 8.6) : X(j % 2 ? 116 + rnd() * 44 : 230 + rnd() * 44);
        const y = side ? 4 + rnd() * 30 : 4 + rnd() * 12;
        const fy = side ? 110 + rnd() * 60 : 48 + rnd() * 20, fx = (rnd() - .5) * 26, sw = (rnd() < .5 ? -1 : 1) * (4 + rnd() * 5);
        const rot = (rnd() < .5 ? -1 : 1) * (200 + rnd() * 280), d = rnd() * .22, t = side ? 1.12 + rnd() * .14 : .9 + rnd() * .15;
        const b = c.box('pu-cf', x - 5 * k, y - 5 * k, 10 * k, 10 * k, `--x:${f1(fx)};--y:${f1(fy)};--s:${f1(sw)};--r:${rot.toFixed(0)}deg;--d:${d.toFixed(2)}s;--t:${t.toFixed(2)}s`);
        b.innerHTML = bit(x, y, k, i, Math.round(rnd() * 180));
      }
    },
    home(look, h) {
      // the eye mask with two feathers, its tie a curly serpentine, confetti around it
      let s = h.svg(ribbon(Array.from({ length: 27 }, (_, i) => [9.5 - i * .1, 31 + i]), (q) => 2.6 * (1 - q / 40), 7.4, RIB[2], 2.4)
        + '<ellipse cx="67" cy="12.5" rx="3.4" ry="10.5" transform="rotate(24 67 12.5)" fill="#ff6fae"/><path d="M71 3.4 Q68 12 63.4 21" stroke="#d8458b" stroke-width="1" fill="none" stroke-linecap="round"/>'
        + '<ellipse cx="59.5" cy="11.5" rx="3" ry="9.5" transform="rotate(-6 59.5 11.5)" fill="#3fcfd9"/><path d="M58.6 3 Q59.6 11 60.4 20.5" stroke="#1d9cae" stroke-width="1" fill="none" stroke-linecap="round"/>'
        + mask(39, 31, 1.95, { rot: -7 })
        + bit(17, 9, .8, 1, 30) + bit(31, 5, .8, 3, 0) + bit(46, 10, .8, 2, -25) + bit(26, 53, .8, 4, 15) + bit(52, 52, .8, 0, -35) + bit(70, 47, .8, 7, 0) + bit(6, 14, .8, 5, 60));
      // the confetti that falls on open and on a tap
      const rnd = seeded(5787);
      for (let i = 0; i < 9; i++) {
        const x = 5 + (i + rnd() * .8) * 7.8, y = 1 + rnd() * 9, fy = (34 + rnd() * 12) / .6, fx = (rnd() - .5) * 14, sw = (rnd() < .5 ? -1 : 1) * (3 + rnd() * 3);
        const rot = (rnd() < .5 ? -1 : 1) * (200 + rnd() * 300), d = rnd() * .3, t = 1 + rnd() * .12;
        s += h.part('pu-hc', bit(x, y, .85, i, Math.round(rnd() * 180)), `${h.origin(x, y)};--x:${f1(fx)};--y:${f1(fy)};--s:${f1(sw)};--r:${rot.toFixed(0)}deg;--d:${d.toFixed(2)}s;--t:${t.toFixed(2)}s`);
      }
      return s;
    },
    homeZone: () => 'house',
    sticker(look, h) {
      // a hamantash: a rounded triangle of golden dough, its three sides folded up over the dark poppy filling
      const tri = (pts, r) => { let d = ''; for (let i = 0; i < 3; i++) { const p = pts[i], a = pts[(i + 2) % 3], b = pts[(i + 1) % 3]; const t1 = [p[0] + (a[0] - p[0]) * r, p[1] + (a[1] - p[1]) * r], t2 = [p[0] + (b[0] - p[0]) * r, p[1] + (b[1] - p[1]) * r]; d += (i ? 'L' : 'M') + f1(t1[0]) + ' ' + f1(t1[1]) + ` Q${f1(p[0])} ${f1(p[1])} ${f1(t2[0])} ${f1(t2[1])}`; } return d + 'Z'; };
      const out = [[20, 4.5], [36.5, 33], [3.5, 33]], mid = [20, 23.5];
      const at = (q) => out.map(([x, y]) => [mid[0] + (x - mid[0]) * q, mid[1] + (y - mid[1]) * q]);
      const dough = `<path d="${tri(out, .2)}" fill="#cf8a3c"/>`;
      const inn = at(.44);
      return h.die(dough) + dough
        + `<path d="${tri(at(.9), .2)}" fill="#eaa955"/>`
        // the folds: a seam from each corner of the filling out to the dough's corner, a light edge on each flap
        + `<path d="M${inn.map((p, i) => f1(p[0]) + ' ' + f1(p[1]) + ' L' + f1(at(.86)[i][0]) + ' ' + f1(at(.86)[i][1])).join(' M')}" stroke="#b9742c" stroke-width="1.3" stroke-linecap="round" fill="none"/>`
        + `<path d="M${f1(at(.74)[2][0] + 2)} ${f1(at(.74)[2][1] - 3.2)} L${f1(at(.74)[0][0] - 1.6)} ${f1(at(.74)[0][1] + 2.2)} M${f1(at(.74)[0][0] + 1.6)} ${f1(at(.74)[0][1] + 2.2)} L${f1(at(.74)[1][0] - 2)} ${f1(at(.74)[1][1] - 3.2)}" stroke="#f8cf8a" stroke-width="1.4" stroke-linecap="round" fill="none"/>`
        + `<path d="${tri(inn, .22)}" fill="#3e2436"/>`
        + `<g fill="#7a5468"><circle cx="18.4" cy="21.6" r=".7"/><circle cx="21.6" cy="23.8" r=".6"/><circle cx="19" cy="25.4" r=".6"/><circle cx="22.4" cy="20.6" r=".5"/></g>`
        + `<ellipse cx="19" cy="20.4" rx="1.4" ry=".7" fill="#ffffff" opacity=".35"/>`;
    },
    costume(look) {
      const kind = String(look.costume || '').replace('purim-', '');
      if (kind === 'pirate') {
        // a red bandana with white dots, knotted at the side; a patch over one eye
        const dots = [[44, 33], [60, 29], [76, 33], [35, 41], [52, 40], [69, 39.5], [85, 41]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7"/>`).join('');
        return {
          hat: '<path d="M22.1 47 A41.5 41.5 0 0 1 97.9 47 Q60 41.5 22.1 47 Z" fill="#d8343c"/><path d="M22.1 47 Q60 41.5 97.9 47" fill="none" stroke="#a8242c" stroke-width="2.4" stroke-linecap="round"/>'
            + `<g fill="#ffffff" opacity=".92">${dots}</g>`
            + '<path d="M22 44.5 L9 39 Q7.4 42.4 10 44.6 Z M22 46.5 L11.5 51.5 Q13.6 54.4 16 52.4 Z" fill="#c42d35"/><circle cx="21.6" cy="45.6" r="3.3" fill="#d8343c" stroke="#a8242c" stroke-width="1.2"/>',
          face: '<path d="M68 52.6 L54 45.8 M82.8 56.6 L98.2 51.6" stroke="#1d1d2b" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="75" cy="59.6" rx="8.8" ry="8.2" fill="#1d1d2b"/><ellipse cx="72.4" cy="56.6" rx="2.6" ry="1.5" fill="#ffffff" opacity=".22"/>',
          sprout: false,
        };
      }
      if (kind === 'astronaut') {
        // a clear helmet bubble over the whole coin (the sprout inside it), a ring at its foot; no party hat inside it
        return {
          hat: '<g></g>',
          face: '<circle cx="60" cy="61" r="53" fill="#bfe1ff" fill-opacity=".07" stroke="#8fbde3" stroke-width="2.6"/><circle cx="60" cy="61" r="50.6" fill="none" stroke="#ffffff" stroke-opacity=".5" stroke-width="1"/>'
            + '<path d="M19 40 A46 46 0 0 1 44 15" fill="none" stroke="#ffffff" stroke-width="4.4" stroke-linecap="round" opacity=".8"/><circle cx="16.4" cy="49" r="2.2" fill="#ffffff" opacity=".8"/>'
            + '<path d="M27 105 Q60 119 93 105 L93 110.5 Q60 124.5 27 110.5 Z" fill="#e3e9f1" stroke="#9aa7b8" stroke-width="1.6" stroke-linejoin="round"/>',
        };
      }
      if (kind === 'wizard') {
        // a tall indigo hat with gold stars, its tip bending over
        return {
          hat: '<ellipse cx="60" cy="27.5" rx="31" ry="6.5" fill="#33287f"/><path d="M40 27 C44 16 52 7 68 1 C65 10 70 18 80 27 Z" fill="#4535a8"/>'
            + '<path d="M41.2 23.6 Q60 28.6 78.8 23.6 L80 27 Q60 32 40 27 Z" fill="#ffd23f"/>'
            + star(53, 17, 3.4, '#ffd23f') + star(64.5, 10.5, 2.4, '#ffd23f') + star(68, 20, 2.2, '#fff1a8') + '<circle cx="47.5" cy="23.4" r="1" fill="#fff1a8"/><circle cx="59.5" cy="15" r=".9" fill="#fff1a8"/>',
          sprout: false,
        };
      }
      // the clown: a red nose, a little dotted hat tipped to one side
      return {
        hat: '<g transform="translate(41.4 30.4) rotate(-28) scale(1.18)"><path d="M-9 0 L0 -21 L9 0 Z" fill="#3fb6e8" stroke-linejoin="round"/><g fill="#ffffff"><circle cx="-2.4" cy="-6" r="1.5"/><circle cx="3" cy="-3" r="1.4"/><circle cx="0.6" cy="-12" r="1.2"/></g>'
          + '<g fill="#ffffff"><circle cx="-7" cy="0.4" r="2.6"/><circle cx="-2.4" cy="1" r="2.6"/><circle cx="2.4" cy="1" r="2.6"/><circle cx="7" cy="0.4" r="2.6"/></g><circle cx="0" cy="-21.5" r="3.4" fill="#ffd23f"/></g>',
        face: '<circle cx="60" cy="65.4" r="5.4" fill="#e8343f"/><circle cx="58.2" cy="63.6" r="1.6" fill="#ffffff" opacity=".85"/>',
      };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
