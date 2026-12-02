/* ============================================================
 * hol-tubishvat.js — Tu BiShvat (HOLIDAY-THEMES-PLAN.md §3). Two almond trees in bloom grow from the pay card's top
 * edge (or the sheet's), their canopies of white and pink blossom spread over the width; by day and at night (moonlit
 * then). On open a few petals fall slowly from them; a tap on a tree drops more of its petals. Sticker: an almond
 * blossom. The coin: a wreath of almond blossoms on its head.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;

  const COL = { edge: '#d98aa6', shade: '#eab0c4', base: '#f8d5e1', light: '#fff3f7', white: '#ffffff', eye: '#e2608a', petal: '#fbd6e2', trunk: '#6b4630', grass: '#6fbf62' };
  const NIGHT = '#0b1f4d'; // the night sky's middle: the blossoms are moonlit towards it
  const FOOT = 80; // the edge the trees stand on

  // one almond tree around the foot of its trunk (up is negative), about 85 tall at scale 1: a short trunk, branches
  // spreading like a vase into a wide canopy of puffs. The branches: [x0, y0, cx, cy, x1, y1, width]
  const BRANCHES = [[-1, -28, -16, -36, -40, -44, 3], [1, -29, 14, -38, 38, -48, 3], [0, -30, -3, -46, -10, -60, 2.6], [0, -30, 5, -48, 14, -62, 2.6],
    [-22, -38, -40, -38, -56, -36, 2], [22, -40, 42, -40, 58, -38, 2]];
  // the puffs: [dx, dy, rx, ry]
  const PUFFS = [[-56, -38, 11, 8.5], [-40, -48, 15, 11.5], [-18, -58, 17, 13], [6, -62, 18, 13.5], [28, -56, 16, 12], [48, -46, 14, 11], [62, -37, 9.5, 7.5],
    [-26, -42, 13, 9], [0, -46, 15, 10], [24, -43, 13, 9], [-6, -72, 11, 8], [16, -72, 9, 7], [-30, -62, 9, 7.5]];
  // the flowers on them, the same on every drawing: [dx, dy, big] (big: a five-petal blossom, else a dot of a flower)
  const FLOWERS = (() => {
    let seed = 7;
    const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const out = [];
    PUFFS.forEach(([x, y, rx, ry]) => {
      const n = Math.max(1, Math.round((rx * ry) / 34));
      for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, d = Math.sqrt(r()) * .78; out.push([x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d - ry * .12, r() < .32]); }
    });
    return out;
  })();
  // the two trees: the foot's x, the scale, mirrored or not, and the zone a tap on it gives
  const TREES = [{ x: 98, s: .92, m: 1, z: 'side' }, { x: 262, s: .76, m: -1, z: 'house' }];
  // the petals that fall: from which tree, where they leave its canopy, how far they go, their sway, when they start
  // (s); o: on open too (all of a tree's fall on a tap on it)
  const FALL = [
    { t: 0, x: -40, y: -36, dx: -6, sw: 2.6, d: 0, o: 1 }, { t: 0, x: 22, y: -34, dx: -5, sw: -2.4, d: .1, o: 1 }, { t: 0, x: -8, y: -38, dx: -7, sw: 2.2, d: .2, o: 1 },
    { t: 0, x: 50, y: -38, dx: -4, sw: -2.2, d: .06, o: 0 }, { t: 0, x: -58, y: -33, dx: -5, sw: 2.4, d: .14, o: 0 }, { t: 0, x: 8, y: -40, dx: -6, sw: -2.6, d: .22, o: 0 },
    { t: 1, x: -30, y: -36, dx: -6, sw: 2.4, d: .05, o: 1 }, { t: 1, x: 36, y: -38, dx: -5, sw: -2.2, d: .15, o: 1 }, { t: 1, x: 4, y: -40, dx: -7, sw: 2.6, d: .2, o: 1 },
    { t: 1, x: -52, y: -34, dx: -4, sw: -2.4, d: .04, o: 0 }, { t: 1, x: 54, y: -36, dx: -6, sw: 2.2, d: .12, o: 0 }, { t: 1, x: -10, y: -42, dx: -5, sw: -2, d: .2, o: 0 },
  ];

  const f1 = (v) => +v.toFixed(2);
  /** an almond blossom: five notched petals around (x, y), r its size, k its colours (blush and dots optional), turn its angle */
  function blossom(x, y, r, k, turn) {
    const p = `M${x} ${y} C${f1(x - .46 * r)} ${f1(y - .22 * r)} ${f1(x - .6 * r)} ${f1(y - .82 * r)} ${f1(x - .34 * r)} ${f1(y - r)} Q${f1(x - .14 * r)} ${f1(y - 1.12 * r)} ${x} ${f1(y - .92 * r)} Q${f1(x + .14 * r)} ${f1(y - 1.12 * r)} ${f1(x + .34 * r)} ${f1(y - r)} C${f1(x + .6 * r)} ${f1(y - .82 * r)} ${f1(x + .46 * r)} ${f1(y - .22 * r)} ${x} ${y} Z`;
    let m = '';
    for (let i = 0; i < 5; i++) m += `<path d="${p}" transform="rotate(${(turn || 0) + i * 72} ${x} ${y})" fill="${k.petal}" stroke="${k.edge}" stroke-width="${f1(r * .06)}" stroke-linejoin="round"/>`;
    if (k.blush) m += `<circle cx="${x}" cy="${y}" r="${f1(r * .42)}" fill="${k.blush}"/>`;
    m += `<circle cx="${x}" cy="${y}" r="${f1(r * .22)}" fill="${k.eye}"/>`;
    if (k.dots) for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2 + .3; m += `<circle cx="${f1(x + Math.cos(a) * r * .36)}" cy="${f1(y + Math.sin(a) * r * .36)}" r="${f1(r * .07)}" fill="${k.dots}"/>`; }
    return m;
  }

  /** a tree as markup, standing on the edge: t its place and size, k its colours */
  function tree(t, k) {
    const X = (dx) => f1(t.x + dx * t.s * t.m), Y = (dy) => f1(FOOT + dy * t.s), S = (v) => f1(v * t.s);
    let m = `<path d="M${X(-4.4)} ${FOOT + 1} C${X(-3.2)} ${Y(-10)} ${X(-4.6)} ${Y(-20)} ${X(-2.4)} ${Y(-31)} L${X(2.4)} ${Y(-31)} C${X(1.4)} ${Y(-20)} ${X(3.6)} ${Y(-10)} ${X(4.4)} ${FOOT + 1} Z" fill="${k.trunk}"/>`;
    m += BRANCHES.map(([a, b, c, d, e, f, w]) => `<path d="M${X(a)} ${Y(b)} Q${X(c)} ${Y(d)} ${X(e)} ${Y(f)}" fill="none" stroke="${k.trunk}" stroke-width="${S(w)}" stroke-linecap="round"/>`).join('');
    // the canopy: one outline round all its puffs (it reads on any sky), then each puff's shade, body and light
    m += PUFFS.map(([a, b, rx, ry]) => `<ellipse cx="${X(a)}" cy="${Y(b + ry * .1)}" rx="${S(rx + 1.6)}" ry="${S(ry + 1.6)}" fill="${k.edge}"/>`).join('');
    m += PUFFS.map(([a, b, rx, ry]) => `<ellipse cx="${X(a)}" cy="${Y(b + ry * .14)}" rx="${S(rx)}" ry="${S(ry)}" fill="${k.shade}"/>`).join('');
    m += PUFFS.map(([a, b, rx, ry]) => `<ellipse cx="${X(a - rx * .04)}" cy="${Y(b - ry * .1)}" rx="${S(rx * .93)}" ry="${S(ry * .86)}" fill="${k.base}"/>`).join('');
    m += PUFFS.map(([a, b, rx, ry]) => `<ellipse cx="${X(a - rx * .24)}" cy="${Y(b - ry * .32)}" rx="${S(rx * .58)}" ry="${S(ry * .46)}" fill="${k.light}"/>`).join('');
    const bk = { petal: k.white, edge: k.edge, eye: k.eye };
    m += FLOWERS.map(([a, b, big], i) => (big ? blossom(X(a), Y(b), S(4.4), bk, i * 29)
      : `<circle cx="${X(a)}" cy="${Y(b)}" r="${S(2.1)}" fill="${k.white}"/><circle cx="${X(a)}" cy="${Y(b)}" r="${S(.8)}" fill="${k.eye}"/>`)).join('');
    // a tuft of grass at its foot, and petals that have fallen on the edge
    m += `<path d="M${X(-9)} ${FOOT} q1 -5 3.4 -7 q-.4 4 .6 7 q1 -6 4 -8 q-1 5 0 8 z M${X(4)} ${FOOT} q1 -4 3.6 -6.4 q-.6 4 .4 6.4 q1.4 -4 4 -5 q-1.6 3 -1 5 z" fill="${k.grass}"/>`;
    [[-24, -.6], [-15, .2], [17, -.4], [27, .3], [40, -.5]].forEach(([a, b]) => { m += `<ellipse cx="${X(a)}" cy="${FOOT - 1.2 + b}" rx="${S(2.4)}" ry="${S(1.1)}" fill="${k.shade}"/>`; });
    return m;
  }
  const petal = (x, y, fill, edge) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="2.6" ry="1.75" fill="${fill}" stroke="${edge}" stroke-width=".5"/>`;

  // the motion: each falling petal is a span that falls (fading in and out) around a span that sways; both fill the
  // perch, so a unit of the drawing is 1/360 of its width and 1/80 of its height
  const FALLING = 'animation:tb-fall 1.15s linear both;animation-delay:calc(var(--d,0s) + .15s - var(--hp,0s))';
  const SWAY = 'animation:tb-sway 1.15s ease-in-out both;animation-delay:calc(var(--d,0s) + .15s - var(--hp,0s))';
  const TAP = (cls) => [`.hol-tap[data-tap=${cls[0]}] .${cls[1]}{animation:tb-fall 1.15s linear both;animation-delay:var(--d,0s)}`, `.hol-tap[data-tap=${cls[0]}] .${cls[1]} .tb-s{animation:tb-sway 1.15s ease-in-out both;animation-delay:var(--d,0s)}`];
  const css = [
    '.tb-p{opacity:0;--ux:.27778%;--uy:1.25%}',
    `.hol-play .tb-o{${FALLING}}`, `.hol-play .tb-o .tb-s{${SWAY}}`,
    // a tap on a tree: all of its petals, from the tap's own moment
    ...TAP(['side', 'tb-t0']), ...TAP(['house', 'tb-t1']),
    '@keyframes tb-fall{0%{opacity:0;transform:none}16%{opacity:1}80%{opacity:1}100%{opacity:0;transform:translate(calc(var(--dx) * var(--ux)),calc(var(--dy) * var(--uy)))}}',
    '@keyframes tb-sway{0%{transform:none}30%{transform:translateX(calc(var(--sw) * var(--ux))) rotate(50deg) scaleX(.55)}70%{transform:translateX(calc(var(--sw) * -.7 * var(--ux))) rotate(-30deg)}100%{transform:none}}',
  ].join('');

  A.add('tubishvat', {
    css,
    perch(look, h, o) {
      // moonlit at night: the blossoms a little towards the night sky, still the clearest thing on it
      const tone = (v, t) => (o && o.night ? A.mix(v, NIGHT, t) : v);
      const k = { edge: tone(COL.edge, .25), shade: tone(COL.shade, .2), base: tone(COL.base, .2), light: tone(COL.light, .16), white: tone(COL.white, .14), eye: tone(COL.eye, .2), trunk: tone(COL.trunk, .25), grass: tone(COL.grass, .3) };
      let m = h.svg(TREES.map((t) => tree(t, k)).join(''));
      FALL.forEach((p) => {
        const t = TREES[p.t], x = t.x + p.x * t.s * t.m, y = FOOT + p.y * t.s;
        m += `<span class="hl tb-p tb-t${p.t}${p.o ? ' tb-o' : ''}" style="--d:${p.d}s;--dx:${p.dx};--dy:${f1(FOOT - 2 - y)};--sw:${p.sw}"><span class="hl tb-s" style="${h.origin(x, y)}"><svg viewBox="0 0 360 80" aria-hidden="true">${petal(x, y, tone(COL.petal, .15), k.edge)}</svg></span></span>`;
      });
      return m;
    },
    // a tap on a tree drops its petals: the left one is 'side', the right one 'house'
    perchZone: (fx) => (fx < .5 ? 'side' : 'house'),
    sticker(look, h) {
      // an almond blossom on its twig, with a bud
      const twig = '<path d="M4 37 Q11 31 17 24" fill="none" stroke="#7a5236" stroke-width="3.2" stroke-linecap="round"/><path d="M9.6 31.6 Q7.4 28 7.6 24.6" fill="none" stroke="#7a5236" stroke-width="2" stroke-linecap="round"/>';
      const bud = '<ellipse cx="7.4" cy="21.6" rx="2.5" ry="3.3" fill="#f29ab7" transform="rotate(-10 7.4 21.6)"/><ellipse cx="6.8" cy="20.6" rx=".9" ry="1.3" fill="#ffd0de" transform="rotate(-10 6.8 20.6)"/>';
      const shape = blossom(23.5, 16.5, 13.4, { petal: '#000', edge: '#000', eye: '#000' }, 8) + twig + bud;
      return h.die(shape) + twig + '<path d="M7.6 25 q-2.6 .2 -3.4 2.4 q2.4 .6 3.4 -2.4" fill="#7cb55e"/>' + bud
        + blossom(23.5, 16.5, 13.4, { petal: '#fde8ef', edge: '#eda3bb', blush: '#f7b3c8', eye: '#d94a78', dots: '#f4c542' }, 8);
    },
    costume() {
      // a wreath of almond blossoms on the head, a little aslant; the sprout grows up through it
      const k = { petal: '#fff3f6', edge: '#f0a9bf', eye: '#dc5583' };
      const at = (deg, r) => { const a = (deg * Math.PI) / 180; return [f1(60 + 38.5 * Math.cos(a)), f1(64 + 38.5 * Math.sin(a)), r]; };
      const spots = [at(-158, 5.4), at(-136, 6.4), at(-113, 5.6), at(-90, 6.6), at(-67, 5.6), at(-44, 6.4), at(-22, 5.4)];
      const leaves = [-147, -124, -101, -79, -56, -33].map((d) => { const [x, y] = at(d, 0), a = d + 90; return `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="1.6" fill="#6fbf62" transform="rotate(${a} ${x} ${y})"/>`; }).join('');
      const band = `<path d="M${at(-164, 0).slice(0, 2).join(' ')} A38.5 38.5 0 0 1 ${at(-16, 0).slice(0, 2).join(' ')}" fill="none" stroke="#8a5a3a" stroke-width="2" stroke-linecap="round"/>`;
      return {
        hat: `<g transform="rotate(-7 60 64)">${band}${leaves}${spots.map(([x, y, r], i) => blossom(x, y, r, k, i * 23)).join('')}</g>`,
      };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
