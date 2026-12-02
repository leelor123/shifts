/* ============================================================
 * hol-tubishvat.js — Tu BiShvat (HOLIDAY-THEMES-PLAN.md §3). An almond tree in bloom beside the house, white and pink
 * blossoms, by day and at night (moonlit then). On open a few petals fall slowly from it; a tap drops a few more.
 * Sticker: an almond blossom. The coin: a wreath of almond blossoms on its head.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;

  const COL = { shade: '#eab0c4', base: '#f8d5e1', light: '#fff3f7', white: '#ffffff', eye: '#e2608a', petal: '#fbd6e2', trunk: '#6b4630', grass: '#8fca70' };

  // the tree around the foot of its trunk (x, ground), in units of a tree about 52 tall (up is negative): branches
  // spreading like a vase into a wide canopy of blossom puffs, each puff with its shade and its light, flowers dotted on
  // them. The branches: [x0, y0, cx, cy, x1, y1, width]
  const BRANCHES = [[-.5, -16, -7, -22, -16, -28, 1.8], [.5, -17, 6, -23, 14, -31, 1.8], [0, -17, -1, -28, 2, -38, 1.6], [-8, -22.5, -16, -23, -23, -24.5, 1.2],
    [8, -24.5, 14, -26, 20, -27, 1.2], [-1, -27, -5, -31, -8, -35, 1.1]];
  // the puffs, touching into one wide canopy: [dx, dy, rx, ry]
  const BLOBS = [[-17, -30, 7.5, 6], [-8, -36.5, 8, 6.5], [3, -40.5, 8.5, 7], [13.5, -35, 8, 6.5], [20.5, -28.5, 5.5, 4.5], [-23.5, -25.5, 4.8, 3.8],
    [-4, -29.5, 6.2, 4.6], [8, -28.5, 6, 4.4], [-13, -42, 5.2, 4], [10.5, -44.5, 5, 4], [-1.5, -47, 5.5, 4.2]];
  // the flowers on them: [dx, dy]
  const FLOWERS = [[-21, -31], [-16.5, -34.5], [-12, -29], [-25.5, -26.5], [-21.5, -23.5], [-9, -40.5], [-4.5, -36], [-14, -44.5], [-2, -50], [2.5, -45.5], [7, -40],
    [11.5, -47.5], [14, -39], [18.5, -34], [10, -32], [22.5, -30], [18.5, -26], [-6, -27], [1.5, -33.5], [6, -26.5], [-1, -41], [-17.5, -38]];
  // the petals that fall: where they leave the crown, how far they go, their sway and when they start (s); o: on open
  // (else only on a tap)
  const FALL = [
    { x: -16, y: -28.5, dx: -5, dy: 28, sw: 2.4, d: 0, o: 1 },
    { x: 12, y: -32, dx: -4, dy: 31.5, sw: -2.2, d: .05, o: 1 },
    { x: -4, y: -28, dx: -6, dy: 27.5, sw: 2.6, d: .1, o: 1 },
    { x: 20, y: -27, dx: -3, dy: 26.5, sw: -2, d: .15, o: 1 },
    { x: -23, y: -25, dx: -4, dy: 24.5, sw: 2, d: .2, o: 1 },
    // more on a tap
    { x: 8, y: -27.5, dx: -5, dy: 27, sw: -2.4, d: .03, o: 0 },
    { x: -9, y: -34, dx: -4, dy: 33.5, sw: 2.2, d: .1, o: 0 },
    { x: 4, y: -37, dx: -6, dy: 36.5, sw: -2.6, d: .17, o: 0 },
  ];
  const GROUND = [[-13, -.2], [-7.5, .7], [6, .3], [12.5, .8], [-18, .5]];

  const f1 = (v) => +v.toFixed(2);
  /** the tree as markup: foot at (x, g), s its scale, w how much wider the crown spreads, k a colour for each part */
  function tree(x, g, s, w, k) {
    const X = (dx) => f1(x + dx * s * w), Y = (dy) => f1(g + dy * s);
    let m = `<path d="M${X(-2.4)} ${g} C${X(-1.6)} ${Y(-6)} ${X(-2.4)} ${Y(-11)} ${X(-1.3)} ${Y(-17.5)} L${X(1.3)} ${Y(-17.5)} C${X(.6)} ${Y(-11)} ${X(1.8)} ${Y(-6)} ${X(2.4)} ${g} Z" fill="${k.trunk}"/>`;
    m += BRANCHES.map(([a, b, c, d, e, f, sw]) => `<path d="M${X(a)} ${Y(b)} Q${X(c)} ${Y(d)} ${X(e)} ${Y(f)}" fill="none" stroke="${k.trunk}" stroke-width="${f1(sw * s)}" stroke-linecap="round"/>`).join('');
    // each puff in three tones: its shade under it, its body, its light
    m += BLOBS.map(([a, b, rx, ry]) => `<ellipse cx="${X(a)}" cy="${Y(b + ry * .16)}" rx="${f1(rx * s * w)}" ry="${f1(ry * s)}" fill="${k.shade}"/>`).join('');
    m += BLOBS.map(([a, b, rx, ry]) => `<ellipse cx="${X(a - rx * .04)}" cy="${Y(b - ry * .1)}" rx="${f1(rx * .93 * s * w)}" ry="${f1(ry * .86 * s)}" fill="${k.base}"/>`).join('');
    m += BLOBS.map(([a, b, rx, ry]) => `<ellipse cx="${X(a - rx * .22)}" cy="${Y(b - ry * .3)}" rx="${f1(rx * .62 * s * w)}" ry="${f1(ry * .5 * s)}" fill="${k.light}"/>`).join('');
    m += FLOWERS.map(([a, b]) => `<circle cx="${X(a)}" cy="${Y(b)}" r="${f1(1.35 * s)}" fill="${k.white}"/><circle cx="${X(a)}" cy="${Y(b)}" r="${f1(.48 * s)}" fill="${k.eye}"/>`).join('');
    return m;
  }
  const petal = (x, y, s, fill) => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(1.25 * s)}" ry="${f1(.85 * s)}" fill="${fill}"/>`;
  /** a petal lying on the ground */
  const fallen = (x, g, s, w, fill) => GROUND.map(([a, b]) => `<ellipse cx="${f1(x + a * s * w)}" cy="${f1(g + b * s)}" rx="${f1(1.1 * s)}" ry="${f1(.5 * s)}" fill="${fill}"/>`).join('');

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

  // the motion: each falling petal is a div that falls (and fades in and out) around a div that sways; their units
  // are the drawing's own (the sky's --sku pixels in the scene, the picture's 80 x 60 on the home screen)
  const FALLING = 'animation:tb-fall 1.15s linear both;animation-delay:calc(var(--d,0s) + .15s - var(--hp,0s))';
  const SWAY = 'animation:tb-sway 1.15s ease-in-out both;animation-delay:calc(var(--d,0s) + .15s - var(--hp,0s))';
  const css = [
    '.tb-p{opacity:0}',
    '.sky .tb-p{--ux:calc(var(--sku,1) * 1px);--uy:calc(var(--sku,1) * 1px)}',
    '.hol-home .tb-p{--ux:1.25%;--uy:1.6667%}',
    `.hol-play .tb-o{${FALLING}}`, `.hol-play .tb-o .tb-s{${SWAY}}`,
    // a tap: the open's petals and a few more, from the tap's own moment
    '.hol-tap .tb-p{animation:tb-fall 1.15s linear both;animation-delay:var(--d,0s)}', '.hol-tap .tb-p .tb-s{animation:tb-sway 1.15s ease-in-out both;animation-delay:var(--d,0s)}',
    '@keyframes tb-fall{0%{opacity:0;transform:none}16%{opacity:1}78%{opacity:1}100%{opacity:0;transform:translate(calc(var(--dx) * var(--ux)),calc(var(--dy) * var(--uy)))}}',
    '@keyframes tb-sway{0%{transform:none}30%{transform:translateX(calc(var(--sw) * var(--ux))) rotate(50deg) scaleX(.55)}70%{transform:translateX(calc(var(--sw) * -.7 * var(--ux))) rotate(-30deg)}100%{transform:none}}',
  ].join('');
  const vars = (p, s, w) => `--d:${p.d}s;--dx:${f1(p.dx * s * w)};--dy:${f1(p.dy * s)};--sw:${f1(p.sw * s)}`;

  A.add('tubishvat', {
    css,
    scene(c) {
      const hs = c.house, g = hs.base, x = hs.x - hs.w / 2 - 34;
      // the blossoms stay clear (they are the point); moonlit at night, a little softer in the dark theme
      const tone = (v) => (c.night ? c.mix(v, c.sky[1], .22) : c.dark ? c.mix(v, c.sky[1], .14) : v);
      const k = { shade: tone(COL.shade), base: tone(COL.base), light: tone(COL.light), white: tone(COL.white), eye: tone(COL.eye), trunk: c.night ? c.mix(COL.trunk, c.sky[1], .35) : c.mix(COL.trunk, c.near, .25) };
      const s = c.still();
      s.innerHTML = `<ellipse cx="${x}" cy="${g + .6}" rx="15" ry="1.8" fill="#000" opacity=".18"/>` + tree(x, g, 1, 1, k) + fallen(x, g, 1, 1, tone(COL.shade));
      // the petals that fall: a div each (it falls), a div inside it (it sways), the petal drawn in the inner one
      const fill = tone(COL.petal);
      FALL.forEach((p) => {
        const px = x + p.x, py = g + p.y;
        const out = c.box('tb-p ' + (p.o ? 'tb-o' : 'tb-x'), px - 2, py - 2, 4, 4, vars(p, 1, 1));
        const inn = c.box('tb-s', px - 2, py - 2, 4, 4, '', out);
        inn.innerHTML = petal(px, py, 1.4, fill);
      });
    },
    home(look, h) {
      // the tree on a little green mound, petals lying under it
      const x = 40, g = 54.5, s = .88, w = 1.2;
      const k = { shade: COL.shade, base: COL.base, light: COL.light, white: COL.white, eye: COL.eye, trunk: COL.trunk };
      let m = h.svg(`<ellipse cx="${x}" cy="${g + 1}" rx="23" ry="4.6" fill="${COL.grass}"/><ellipse cx="${x - 3}" cy="${g - .2}" rx="15" ry="2.2" fill="#a9d98c"/>`
        + tree(x, g, s, w, k) + fallen(x, g, s, w, COL.shade));
      FALL.forEach((p) => {
        const px = x + p.x * s * w, py = g + p.y * s;
        m += `<span class="hl tb-p ${p.o ? 'tb-o' : 'tb-x'}" style="${vars(p, s, w)}"><span class="hl tb-s" style="${h.origin(px, py)}"><svg viewBox="0 0 80 60" aria-hidden="true">${petal(px, py, 1.3, COL.petal)}</svg></span></span>`;
      });
      return m;
    },
    homeZone: () => 'side',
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
