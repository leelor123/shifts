/* ============================================================
 * hol-ramadan.js — Ramadan, in Arabic (HOLIDAY-THEMES-PLAN.md §4). Five Ramadan lanterns (fanous) stand on the edge,
 * the big one in the middle crowned with a small crescent; by day their coloured glass is unlit, from sunset (the iftar
 * in the user's city) they are lit and glow. In the sky a golden crescent with its star hangs on a thread. On open the
 * lanterns rock gently on their feet; a tap rocks them again. Sticker: a lantern. The coin: holds a small lantern (lit
 * at night).
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const mix = A.mix, f = (v) => +v.toFixed(2);

  const BRASS = '#ddae42', DEEP = '#9a7020', OUT = '#5c3e0e', SHINE = '#f8dc86';
  // the glass: the middle pane and the side panes, unlit (ruby and teal) and lit (the candle's warm light)
  const DAY = ['#c63c55', '#2b8a82'], LIT = ['#ffd769', '#ff9d42'];

  /** the small lantern hanging from (x, y) (the sticker's, the coin's): a chain, the ring, a domed cap, a tapering body
   *  of glass panes, a pointed foot. o: { s (size: 1 is 10.6 wide and 21 tall under its chain), chain, lit } */
  function lantern(x, y, o) {
    const s = o.s, k = (v) => f(v * s), X = (v) => f(x + v * s), t = y + (o.chain || 0), Y = (v) => f(t + v * s);
    const [mid, side] = o.lit ? LIT : DAY, m = BRASS, d = DEEP;
    let g = '';
    if (o.chain) g += `<path d="M${x} ${y} V${Y(.5)}" stroke="${d}" stroke-width="${k(.7)}" stroke-linecap="round"/>`;
    g += `<circle cx="${x}" cy="${Y(1.4)}" r="${k(1.05)}" fill="none" stroke="${m}" stroke-width="${k(.8)}"/>`;
    g += `<path d="M${X(-4.3)} ${Y(6.6)} Q${X(-4.3)} ${Y(3.3)} ${x} ${Y(2.5)} Q${X(4.3)} ${Y(3.3)} ${X(4.3)} ${Y(6.6)} Z" fill="${m}"/>`;
    g += `<rect x="${X(-5.3)}" y="${Y(6.2)}" width="${k(10.6)}" height="${k(1.7)}" rx="${k(.75)}" fill="${d}"/>`;
    g += `<path d="M${X(-4.8)} ${Y(7.8)} H${X(4.8)} L${X(3.2)} ${Y(15.8)} H${X(-3.2)} Z" fill="${side}"/>`;
    g += `<path d="M${X(-1.9)} ${Y(7.8)} H${X(1.9)} L${X(1.25)} ${Y(15.8)} H${X(-1.25)} Z" fill="${mid}"/>`;
    g += `<path d="M${X(-1.9)} ${Y(7.8)} L${X(-1.25)} ${Y(15.8)} M${X(1.9)} ${Y(7.8)} L${X(1.25)} ${Y(15.8)}" stroke="${m}" stroke-width="${k(.6)}"/>`;
    g += `<path d="M${X(-4.8)} ${Y(7.8)} L${X(-3.2)} ${Y(15.8)} M${X(4.8)} ${Y(7.8)} L${X(3.2)} ${Y(15.8)}" stroke="${m}" stroke-width="${k(.85)}" stroke-linecap="round"/>`;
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
  /** the crescent's shape around (0, 0), radius r */
  const moonPath = (r) => `M0 ${f(-r)} A${f(r)} ${f(r)} 0 0 0 0 ${f(r)} A${f(r * .5)} ${f(r)} 0 0 1 0 ${f(-r)} Z`;
  /** the golden crescent and its star, around (x, y), radius r */
  const crescent = (x, y, r) => `<g transform="translate(${f(x)} ${f(y)}) rotate(${TURN})"><path d="${moonPath(r)}" fill="#f4c13f"/>`
    + `<path d="${star(r * .14, -r * .04, r * .36)}" fill="#ffe08a"/></g>`;
  /** where its upper tip is (the thread holds it there) */
  const tip = (x, y, r) => { const a = (TURN * Math.PI) / 180; return [f(x + r * Math.sin(a)), f(y - r * Math.cos(a))]; };

  /* ---------------- the lanterns standing on the edge ---------------- */
  // each one's glass by day: the middle pane and the side panes
  const GLASS = [['#45c4a2', '#1f7f6c'], ['#e65b74', '#a92f4b'], ['#f3b63f', '#2c8a83'], ['#7c88f3', '#3f4dc2'], ['#cf78e0', '#8a3ba5']];
  // the row: x, size, glass; the big one in the middle
  const ROW = [[64, .72, 0], [120, .9, 1], [180, 1.12, 2], [240, .9, 3], [296, .72, 4]];

  /** a big lantern standing on its foot at (x, y): a plate and a pedestal, a body of glass panes widening upwards,
   *  a band, an onion dome, a finial with a ring (or, crown: a small crescent). s: size (1 is 64 tall, 28 wide) */
  function standing(x, y, s, glass, lit, crown) {
    const X = (v) => f(x + v * s), Y = (v) => f(y - v * s), k = (v) => f(v * s);
    const mid = lit ? '#ffe28a' : glass[0], side = lit ? mix(glass[1], '#ffa94a', .62) : glass[1];
    const body = `M${X(-8.5)} ${Y(9.5)} L${X(-12.5)} ${Y(35)} H${X(12.5)} L${X(8.5)} ${Y(9.5)} Z`;
    const pane = `M${X(-3.2)} ${Y(9.5)} L${X(-4.8)} ${Y(35)} H${X(4.8)} L${X(3.2)} ${Y(9.5)} Z`;
    const dome = `M${X(-11)} ${Y(38.5)} C${X(-11)} ${Y(47.5)} ${X(-4.5)} ${Y(51.5)} ${x} ${Y(54)} C${X(4.5)} ${Y(51.5)} ${X(11)} ${Y(47.5)} ${X(11)} ${Y(38.5)} Z`;
    const plate = `<rect x="${X(-12)}" y="${Y(2.6)}" width="${k(24)}" height="${k(2.6)}" rx="${k(1.2)}"/>`, foot = `<path d="M${X(-9)} ${Y(2.5)} L${X(-6)} ${Y(7.2)} H${X(6)} L${X(9)} ${Y(2.5)} Z"/>`;
    const low = `<rect x="${X(-9.8)}" y="${Y(10)}" width="${k(19.6)}" height="${k(3)}" rx="${k(1.2)}"/>`, high = `<rect x="${X(-14)}" y="${Y(38.6)}" width="${k(28)}" height="${k(3.8)}" rx="${k(1.6)}"/>`;
    const stem = `<rect x="${X(-1.1)}" y="${Y(58.5)}" width="${k(2.2)}" height="${k(5.5)}"/><circle cx="${x}" cy="${Y(58.5)}" r="${k(2.1)}"/>`;
    const moon = `<g transform="translate(${x} ${Y(64)}) rotate(${TURN})"><path d="${moonPath(k(5.2))}"/></g>`;
    const ring = (c, w) => `<circle cx="${x}" cy="${Y(62.4)}" r="${k(2.4)}" fill="none" stroke="${c}" stroke-width="${f(w)}"/>`;
    // its outline first (so it reads on the sky, the navy card and the white sheet), then the lantern
    let g = `<g fill="${OUT}" stroke="${OUT}" stroke-width="2.6" stroke-linejoin="round">${plate}${foot}${low}<path d="${body}"/>${high}<path d="${dome}"/>${stem}${crown ? moon : ''}</g>${crown ? '' : ring(OUT, k(1.2) + 2.6)}`;
    g += `<g fill="${DEEP}">${plate}</g><g fill="${BRASS}">${foot}</g>`;
    g += `<path d="${body}" fill="${side}"/><path d="${pane}" fill="${mid}"/>`;
    // the bars between the panes, and a ring of light (lit) or a glint (unlit)
    g += `<path d="M${X(-3.2)} ${Y(9.5)} L${X(-4.8)} ${Y(35)} M${X(3.2)} ${Y(9.5)} L${X(4.8)} ${Y(35)} M${X(-8.5)} ${Y(9.5)} L${X(-12.5)} ${Y(35)} M${X(8.5)} ${Y(9.5)} L${X(12.5)} ${Y(35)}" stroke="${BRASS}" stroke-width="${k(1.3)}" stroke-linecap="round"/>`;
    g += lit ? `<ellipse cx="${x}" cy="${Y(21)}" rx="${k(2.3)}" ry="${k(5.6)}" fill="#fffbe6"/>`
      : `<path d="M${X(-1.3)} ${Y(14)} L${X(-1.9)} ${Y(29)}" stroke="#ffffff" stroke-width="${k(1.2)}" stroke-linecap="round" opacity=".5"/>`;
    g += `<g fill="${DEEP}">${low}${high}</g>`;
    g += `<path d="${dome}" fill="${BRASS}"/><ellipse cx="${X(-4)}" cy="${Y(45)}" rx="${k(2.6)}" ry="${k(4.2)}" fill="${SHINE}" opacity=".85"/>`;
    g += `<g fill="${BRASS}">${stem}</g>`;
    g += crown ? `<g fill="#f4c13f">${moon}</g>` : ring(BRASS, k(1.2));
    return g;
  }

  const ROCK = 'animation:rm-rock 1.2s ease-in-out both';
  const css = [
    // on open (from the moment it began, --hp), and once more on a tap: from the middle outwards, every other one the
    // other way
    `.hol-play .rm-st{${ROCK};animation-delay:calc(.15s + var(--rd,0s) - var(--hp,0s))}`,
    `.hol-tap .rm-st{${ROCK};animation-delay:var(--rd,0s)}`,
    '.hol-play .rm-st.rm-rev,.hol-tap .rm-st.rm-rev{animation-direction:reverse}',
    // a gentle rock on its foot, smaller each way, at rest at both ends
    '@keyframes rm-rock{0%{transform:none}18%{transform:rotate(4deg)}40%{transform:rotate(-3deg)}62%{transform:rotate(1.6deg)}82%{transform:rotate(-.6deg)}100%{transform:none}}',
  ].join('');

  A.add('ramadan', {
    css,
    sky(c) {
      // the crescent hangs on the side of the sky the sun or the moon leaves free (the left, unless it is up there)
      const b = c.sun || c.moon, right = !!(b && b[0] < c.W / 2 && b[1] < 140);
      const R = 14, cx = right ? c.W - 58 : 58, cy = 56, [tx, ty] = tip(cx, cy, R);
      const s = c.still();
      s.innerHTML = `<path d="M${tx} -6 V${ty}" stroke="${c.night ? '#c9d6f2' : '#ffffff'}" stroke-width=".7" opacity="${c.night ? .4 : .6}"/>` + crescent(cx, cy, R);
    },
    perch(look, h) {
      // the row of lanterns on the edge, the big one in the middle; lit from the iftar, each in its own soft light
      const lit = look.lit, foot = 80;
      let s = '';
      if (lit) {
        s += '<defs><radialGradient id="rm-pg"><stop offset="0" stop-color="#ffd98a" stop-opacity=".6"/><stop offset=".5" stop-color="#ffc463" stop-opacity=".2"/><stop offset="1" stop-color="#ffc463" stop-opacity="0"/></radialGradient></defs>';
        ROW.forEach(([x, sz]) => { s += `<ellipse cx="${x}" cy="${f(foot - 22 * sz)}" rx="${f(34 * sz)}" ry="${f(36 * sz)}" fill="url(#rm-pg)"/>`; });
      }
      let out = s ? h.svg(s) : '';
      ROW.forEach(([x, sz, gl], i) => {
        const d = Math.abs(i - 2);
        out += h.part('rm-st' + (i % 2 ? ' rm-rev' : ''), standing(x, foot, sz, GLASS[gl], lit, i === 2), `${h.origin(x, foot)};--rd:${(d * .07).toFixed(2)}s`);
      });
      return out;
    },
    perchZone: () => 'house',
    sticker(look, h) {
      // a lantern, its glass alight
      const l = lantern(20, .6, { s: 1.82, lit: true });
      return h.die(l) + l;
    },
    costume(look) {
      // a small lantern in its hand (lit at night, with its glow)
      const lit = look.lit;
      return { held: (lit ? '<defs><radialGradient id="rm-cg"><stop offset="0" stop-color="#ffcf6e" stop-opacity=".8"/><stop offset=".45" stop-color="#ffcf6e" stop-opacity=".32"/><stop offset="1" stop-color="#ffcf6e" stop-opacity="0"/></radialGradient></defs><circle cx="110" cy="76" r="19" fill="url(#rm-cg)"/>' : '') + lantern(110, 56, { s: 1.45, chain: 2.4, lit }) };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
