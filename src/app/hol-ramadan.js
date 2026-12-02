/* ============================================================
 * hol-ramadan.js — Ramadan, in Arabic (HOLIDAY-THEMES-PLAN.md §4). By day a golden crescent with its star hangs in the
 * sky on a thread, and a Ramadan lantern (fanous) hangs unlit under the house's eave; from sunset (the iftar in the
 * user's city) the lantern is lit and glows. On open the lantern sways gently; a tap sways it again. Sticker: a
 * lantern. The coin: holds a small lantern (lit at night).
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;

  const BRASS = '#d9aa3f', DEEP = '#9a7020';
  // the glass: the middle pane and the side panes, unlit (ruby and teal) and lit (the candle's warm light)
  const DAY = ['#c63c55', '#2b8a82'], LIT = ['#ffd769', '#ff9d42'];
  const f = (v) => +v.toFixed(2);

  /** the lantern hanging from (x, y): a chain, the ring, a domed cap, a tapering body of glass panes, a pointed foot.
   *  o: { s (size: 1 is 10.6 wide and 21 tall under its chain), chain, lit, glass: [middle, sides] } */
  function lantern(x, y, o) {
    const s = o.s, k = (v) => f(v * s), X = (v) => f(x + v * s), t = y + (o.chain || 0), Y = (v) => f(t + v * s);
    const [mid, side] = o.glass || (o.lit ? LIT : DAY), m = o.metal || BRASS, d = o.deep || DEEP;
    let g = '';
    if (o.chain) g += `<path d="M${x} ${y} V${Y(.5)}" stroke="${d}" stroke-width="${k(.7)}" stroke-linecap="round"/>`;
    g += `<circle cx="${x}" cy="${Y(1.4)}" r="${k(1.05)}" fill="none" stroke="${m}" stroke-width="${k(.8)}"/>`;
    g += `<path d="M${X(-4.3)} ${Y(6.6)} Q${X(-4.3)} ${Y(3.3)} ${x} ${Y(2.5)} Q${X(4.3)} ${Y(3.3)} ${X(4.3)} ${Y(6.6)} Z" fill="${m}"/>`;
    g += `<rect x="${X(-5.3)}" y="${Y(6.2)}" width="${k(10.6)}" height="${k(1.7)}" rx="${k(.75)}" fill="${d}"/>`;
    // the glass: the side panes, the middle pane, the bars between them and the body's edges
    g += `<path d="M${X(-4.8)} ${Y(7.8)} H${X(4.8)} L${X(3.2)} ${Y(15.8)} H${X(-3.2)} Z" fill="${side}"/>`;
    g += `<path d="M${X(-1.9)} ${Y(7.8)} H${X(1.9)} L${X(1.25)} ${Y(15.8)} H${X(-1.25)} Z" fill="${mid}"/>`;
    g += `<path d="M${X(-1.9)} ${Y(7.8)} L${X(-1.25)} ${Y(15.8)} M${X(1.9)} ${Y(7.8)} L${X(1.25)} ${Y(15.8)}" stroke="${m}" stroke-width="${k(.6)}"/>`;
    g += `<path d="M${X(-4.8)} ${Y(7.8)} L${X(-3.2)} ${Y(15.8)} M${X(4.8)} ${Y(7.8)} L${X(3.2)} ${Y(15.8)}" stroke="${m}" stroke-width="${k(.85)}" stroke-linecap="round"/>`;
    // lit: the flame's bright core; unlit: a glint on the glass
    g += o.lit ? `<ellipse cx="${x}" cy="${Y(11.9)}" rx="${k(1)}" ry="${k(2.3)}" fill="#fffbe8"/>`
      : `<path d="M${X(-.6)} ${Y(9.2)} L${X(-.35)} ${Y(13)}" stroke="#ffffff" stroke-width="${k(.6)}" stroke-linecap="round" opacity=".5"/>`;
    g += `<rect x="${X(-3.9)}" y="${Y(15.4)}" width="${k(7.8)}" height="${k(1.6)}" rx="${k(.7)}" fill="${d}"/>`;
    g += `<path d="M${X(-2.9)} ${Y(16.9)} H${X(2.9)} L${x} ${Y(20)} Z" fill="${m}"/>`;
    g += `<circle cx="${x}" cy="${Y(20.2)}" r="${k(.8)}" fill="${m}"/>`;
    return g;
  }
  /** a five-pointed star */
  function star(x, y, R) {
    let d = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? R * .44 : R; d += (i ? 'L' : 'M') + f(x + q * Math.cos(a)) + ' ' + f(y + q * Math.sin(a)); }
    return d + 'Z';
  }
  const TURN = -24; // the crescent's turn: its opening looks up and to the right
  /** the golden crescent and its star, around (x, y), radius r */
  const crescent = (x, y, r) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${TURN})">`
    + `<path d="M0 ${-r} A${r} ${r} 0 0 0 0 ${r} A${f(r * .5)} ${r} 0 0 1 0 ${-r} Z" fill="#f4c13f"/>`
    + `<path d="${star(r * .14, -r * .04, r * .36)}" fill="#ffe08a"/></g>`;
  /** where its upper tip is (the thread holds it there) */
  const tip = (x, y, r) => { const a = (TURN * Math.PI) / 180; return [f(x + r * Math.sin(a)), f(y - r * Math.cos(a))]; };
  const glow = (id, c0) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c0}" stop-opacity=".8"/><stop offset=".45" stop-color="${c0}" stop-opacity=".32"/><stop offset="1" stop-color="${c0}" stop-opacity="0"/></radialGradient>`;

  const SWAY = 'animation:rm-sway 1.3s ease-in-out both';
  const css = [
    // on open (from the moment it began, --hp), and once more on a tap anywhere on the drawing
    `.hol-play .rm-lan{${SWAY};animation-delay:calc(.2s - var(--hp,0s))}`,
    `.hol-tap .rm-lan{${SWAY}}`,
    // a gentle swing from its hook, smaller each way, at rest at both ends
    '@keyframes rm-sway{0%{transform:none}20%{transform:rotate(10deg)}42%{transform:rotate(-6.5deg)}62%{transform:rotate(3.5deg)}82%{transform:rotate(-1.4deg)}100%{transform:none}}',
  ].join('');

  A.add('ramadan', {
    css,
    scene(c) {
      const { look, house: hs } = c, lit = look.lit;
      // the crescent hangs on the side of the sky the sun or the moon leaves free (the left, unless it is up there)
      const b = c.sun || c.moon, right = !!(b && b[0] < c.W / 2 && b[1] < 140);
      const R = 14, cx = right ? c.W - 58 : 58, cy = 56, [tx, ty] = tip(cx, cy, R);
      const s = c.still();
      s.innerHTML = `<path d="M${tx} -6 V${ty}" stroke="${c.night ? '#c9d6f2' : '#ffffff'}" stroke-width=".7" opacity="${c.night ? .4 : .6}"/>` + crescent(cx, cy, R);
      // the lantern under the house's left eave, on a short chain; its glow on the wall when lit
      const ex = f(hs.x - hs.w / 2 - 2.2), ey = hs.base - hs.wall + 1, o = { s: .95, chain: 2, lit };
      const h = o.chain + 21 * o.s;
      if (lit) {
        const g = c.still();
        g.innerHTML = `<defs>${glow(c.id + 'rmg', '#ffcf6e')}</defs><circle cx="${ex}" cy="${f(ey + o.chain + 12 * o.s)}" r="17" fill="url(#${c.id}rmg)"/>`;
      }
      const lb = c.box('rm-lan', ex - 6, ey, 12, h, 'transform-origin:50% 0');
      lb.innerHTML = lantern(ex, ey, o);
    },
    home(look, h) {
      // the lantern hanging on its thread, the crescent and its star beside it
      const lit = look.lit;
      const s = h.svg((lit ? `<defs>${glow('rm-hg', '#ffcf6e')}</defs><circle cx="28" cy="28" r="27" fill="url(#rm-hg)"/>` : '') + crescent(62, 20, 11.5));
      return s + h.part('rm-lan', `<path d="M28 -2 V5" stroke="${lit ? '#f3e2b8' : '#ffffff'}" stroke-width="1.1" stroke-linecap="round" opacity=".85"/>` + lantern(28, 5, { s: 1.95, lit }), h.origin(28, 0));
    },
    homeZone: () => 'house',
    sticker(look, h) {
      // a lantern, its glass alight
      const l = lantern(20, .6, { s: 1.82, lit: true });
      return h.die(l) + l;
    },
    costume(look) {
      // a small lantern in its hand (lit at night, with its glow)
      const lit = look.lit;
      return { held: (lit ? `<defs>${glow('rm-cg', '#ffcf6e')}</defs><circle cx="110" cy="76" r="19" fill="url(#rm-cg)"/>` : '') + lantern(110, 56, { s: 1.45, chain: 2.4, lit }) };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
