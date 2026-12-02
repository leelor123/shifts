/* ============================================================
 * hol-eid.js — the two Eids, in Arabic: Eid al-Fitr and Eid al-Adha (HOLIDAY-THEMES-PLAN.md §5, §11; one drawing).
 * On the edge, two brass posts hold a festive string with little pennants, and three colourful lanterns hang from it;
 * at night they are lit and a small firework blooms over the string. On open: by day the lanterns sway, at night one
 * firework goes up; a tap: by day the lanterns sway again, at night another firework. Sticker: a maamoul cookie. The
 * coin: holds a maamoul.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const mix = A.mix, f = (v) => +v.toFixed(2);

  const BRASS = '#ddae42', DEEP = '#9a7020', OUT = '#5c3e0e';
  const HUES = ['#e0435a', '#25a866', '#5468e8']; // red, green, blue glass
  /** the glass of a lantern in a hue: [middle pane, side panes], unlit or lit; and the colour of its glow */
  const glass = (hue, lit) => (lit ? [mix(hue, '#fff3c8', .52), mix(hue, '#ffc35c', .12)] : [mix(hue, '#ffffff', .24), hue]);
  const warm = (hue) => mix(hue, '#ffd27a', .6);

  /** a lantern hanging from (x, y): a chain, the ring, a domed cap, a tapering body of glass panes, a pointed foot.
   *  o: { s (size: 1 is 10.6 wide and 21 tall under its chain), chain, lit, hue, out (an outline this wide, or none) } */
  function lantern(x, y, o) {
    const s = o.s, k = (v) => f(v * s), X = (v) => f(x + v * s), t = y + (o.chain || 0), Y = (v) => f(t + v * s);
    const [mid, side] = glass(o.hue, o.lit), m = BRASS, d = DEEP;
    let g = '';
    // its outline first (so it reads on the sky, the navy card and the white sheet)
    if (o.out) {
      const w = o.out;
      g += `<g fill="none" stroke="${OUT}" stroke-linecap="round">${o.chain ? `<path d="M${x} ${y} V${Y(.5)}" stroke-width="${f(k(.7) + w)}"/>` : ''}<circle cx="${x}" cy="${Y(1.4)}" r="${k(1.05)}" stroke-width="${f(k(.8) + w)}"/></g>`
        + `<g fill="${OUT}" stroke="${OUT}" stroke-width="${w}" stroke-linejoin="round"><path d="M${X(-4.3)} ${Y(6.6)} Q${X(-4.3)} ${Y(3.3)} ${x} ${Y(2.5)} Q${X(4.3)} ${Y(3.3)} ${X(4.3)} ${Y(6.6)} Z"/>`
        + `<rect x="${X(-5.3)}" y="${Y(6.2)}" width="${k(10.6)}" height="${k(1.7)}" rx="${k(.75)}"/><path d="M${X(-4.8)} ${Y(7.8)} H${X(4.8)} L${X(3.2)} ${Y(15.8)} H${X(-3.2)} Z"/>`
        + `<rect x="${X(-3.9)}" y="${Y(15.4)}" width="${k(7.8)}" height="${k(1.6)}" rx="${k(.7)}"/><path d="M${X(-2.9)} ${Y(16.9)} H${X(2.9)} L${x} ${Y(20)} Z"/><circle cx="${x}" cy="${Y(20.2)}" r="${k(.8)}"/></g>`;
    }
    if (o.chain) g += `<path d="M${x} ${y} V${Y(.5)}" stroke="${d}" stroke-width="${k(.7)}" stroke-linecap="round"/>`;
    g += `<circle cx="${x}" cy="${Y(1.4)}" r="${k(1.05)}" fill="none" stroke="${m}" stroke-width="${k(.8)}"/>`;
    g += `<path d="M${X(-4.3)} ${Y(6.6)} Q${X(-4.3)} ${Y(3.3)} ${x} ${Y(2.5)} Q${X(4.3)} ${Y(3.3)} ${X(4.3)} ${Y(6.6)} Z" fill="${m}"/>`;
    g += `<rect x="${X(-5.3)}" y="${Y(6.2)}" width="${k(10.6)}" height="${k(1.7)}" rx="${k(.75)}" fill="${d}"/>`;
    g += `<path d="M${X(-4.8)} ${Y(7.8)} H${X(4.8)} L${X(3.2)} ${Y(15.8)} H${X(-3.2)} Z" fill="${side}"/>`;
    g += `<path d="M${X(-1.9)} ${Y(7.8)} H${X(1.9)} L${X(1.25)} ${Y(15.8)} H${X(-1.25)} Z" fill="${mid}"/>`;
    g += `<path d="M${X(-1.9)} ${Y(7.8)} L${X(-1.25)} ${Y(15.8)} M${X(1.9)} ${Y(7.8)} L${X(1.25)} ${Y(15.8)}" stroke="${m}" stroke-width="${k(.6)}"/>`;
    g += `<path d="M${X(-4.8)} ${Y(7.8)} L${X(-3.2)} ${Y(15.8)} M${X(4.8)} ${Y(7.8)} L${X(3.2)} ${Y(15.8)}" stroke="${m}" stroke-width="${k(.85)}" stroke-linecap="round"/>`;
    g += o.lit ? `<ellipse cx="${x}" cy="${Y(11.9)}" rx="${k(1)}" ry="${k(2.3)}" fill="#fffbe8"/>`
      : `<path d="M${X(-.6)} ${Y(9.2)} L${X(-.35)} ${Y(13)}" stroke="#ffffff" stroke-width="${k(.6)}" stroke-linecap="round" opacity=".55"/>`;
    g += `<rect x="${X(-3.9)}" y="${Y(15.4)}" width="${k(7.8)}" height="${k(1.6)}" rx="${k(.7)}" fill="${d}"/>`;
    g += `<path d="M${X(-2.9)} ${Y(16.9)} H${X(2.9)} L${x} ${Y(20)} Z" fill="${m}"/>`;
    g += `<circle cx="${x}" cy="${Y(20.2)}" r="${k(.8)}" fill="${m}"/>`;
    return g;
  }
  const halo = (id, c0) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c0}" stop-opacity=".75"/><stop offset=".45" stop-color="${c0}" stop-opacity=".3"/><stop offset="1" stop-color="${c0}" stop-opacity="0"/></radialGradient>`;

  const GOLD = '#ffd45c', PINK = '#ff86b4';
  /** the firework's bloom around (x, y), radius r: rays and sparks in gold and pink, a soft light behind (gid) */
  function bloom(x, y, r, gid) {
    let g = gid ? `<circle cx="${x}" cy="${y}" r="${f(r * 1.4)}" fill="url(#${gid})"/>` : '';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6 + .2, ca = Math.cos(a), sa = Math.sin(a), c = i % 2 ? PINK : GOLD;
      g += `<path d="M${f(x + ca * r * .32)} ${f(y + sa * r * .32)} L${f(x + ca * r * .76)} ${f(y + sa * r * .76)}" stroke="${c}" stroke-width="${f(r * .09)}" stroke-linecap="round"/>`;
      g += `<circle cx="${f(x + ca * r)}" cy="${f(y + sa * r)}" r="${f(r * (i % 2 ? .065 : .08))}" fill="${i % 2 ? GOLD : PINK}"/>`;
    }
    return g + `<circle cx="${x}" cy="${y}" r="${f(r * .1)}" fill="#fff4cf"/>`;
  }
  /** the rocket's trail, its head at (x, y), fading down over len */
  const trail = (x, y, len, w) => `<circle cx="${x}" cy="${f(y + w * .6)}" r="${f(w * .75)}" fill="#fff4cf"/>`
    + [[.9, 0, .34], [.5, .34, .67], [.22, .67, 1]].map(([o, a, b]) => `<path d="M${x} ${f(y + w * 1.4 + len * a)} V${f(y + w * 1.4 + len * b)}" stroke="${GOLD}" stroke-width="${f(w * .7)}" stroke-linecap="round" opacity="${o}"/>`).join('');

  /** the maamoul: a domed cookie, its pinched ridges running down from the top, dusted with sugar; its foot's middle
   *  at (x, y), s its size (1: 32 wide). { shape (its outline, for the sticker's edge), top (the rest) } */
  function maamoul(x, y, s) {
    const a = 16 * s, b = 5.6 * s, c = 14 * s, P = (th, ph) => [f(x + a * Math.sin(ph) * Math.cos(th)), f(y + b * Math.sin(ph) * Math.sin(th) - c * Math.cos(ph))];
    const shape = `<path d="M${f(x - a)} ${y} A${f(a)} ${f(c)} 0 0 1 ${f(x + a)} ${y} A${f(a)} ${f(b)} 0 0 1 ${f(x - a)} ${y} Z" fill="#dca35c"/>`;
    // the light on the dome, the ridges (meridians on the side we see), the darker foot
    let g = `<ellipse cx="${f(x - a * .18)}" cy="${f(y - c * .55)}" rx="${f(a * .62)}" ry="${f(c * .42)}" fill="#efc68a"/>`;
    for (let i = 0; i < 7; i++) {
      const th = (Math.PI * (i + .5)) / 7;
      g += '<path d="M' + [.22, .5, .78, 1].map((ph) => P(th, ph * Math.PI / 2).join(' ')).join(' L') + `" fill="none" stroke="#c08236" stroke-width="${f(1.1 * s)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    g += `<path d="M${f(x - a)} ${y} A${f(a)} ${f(b)} 0 0 0 ${f(x + a)} ${y}" fill="none" stroke="#b9792f" stroke-width="${f(1.1 * s)}" opacity=".7"/>`;
    // the sugar on its top
    g += `<ellipse cx="${x}" cy="${f(y - c * .9)}" rx="${f(a * .34)}" ry="${f(c * .16)}" fill="#ffffff" opacity=".9"/><g fill="#ffffff">`
      + [[-.5, -.62, .7], [.42, -.7, .8], [-.22, -.36, .6], [.66, -.34, .6], [-.74, -.22, .55], [.12, -.5, .55]].map(([u, v, r]) => `<circle cx="${f(x + u * a)}" cy="${f(y + v * c)}" r="${f(r * s)}"/>`).join('') + '</g>';
    return { shape, top: g };
  }

  // the string between the posts: its ends, how low it hangs; the lanterns on it (x, size); the pennants' places and
  // colours; the firework over it at night (x, y, radius)
  const P0 = 36, P1 = 324, TOP = 18, SAG = 15;
  const yAt = (x) => { const t = (x - P0) / (P1 - P0); return TOP + 4 * SAG * t * (1 - t); };
  const LAMPS = [[106, 1.8], [180, 2.02], [254, 1.8]];
  const FLAGS = [60, 80, 132, 152, 208, 228, 280, 300], FLAG = ['#f5c443', '#2fb6a3', '#f06a9a', '#8f7cf2'];
  const FW = [140, 10, 12.5];

  const SWAY = 'animation:ed-sway 1.2s ease-in-out both', BURST = '1.35s linear both';
  const css = [
    '.ed-rk{opacity:0}',
    // by day: the lanterns sway, one after another (the middle one the other way); on open and on a tap
    `.hol-play .ed-sw{${SWAY};animation-delay:calc(.15s + var(--ed,0s) - var(--hp,0s))}`,
    `.hol-tap .ed-sw{${SWAY};animation-delay:var(--ed,0s)}`,
    '.hol-play .ed-sw.ed-rev,.hol-tap .ed-sw.ed-rev{animation-direction:reverse}',
    // at night: a rocket goes up and the firework blooms again (the one in the sky fades as it goes)
    `.hol-play .ed-fw{animation:ed-fw ${BURST};animation-delay:calc(.15s - var(--hp,0s))}`,
    `.hol-play .ed-rk{animation:ed-rk ${BURST};animation-delay:calc(.15s - var(--hp,0s))}`,
    `.hol-tap .ed-fw{animation:ed-fw ${BURST}}`,
    `.hol-tap .ed-rk{animation:ed-rk ${BURST}}`,
    '@keyframes ed-sway{0%{transform:none}22%{transform:rotate(7deg)}46%{transform:rotate(-4.5deg)}68%{transform:rotate(2.2deg)}86%{transform:rotate(-.8deg)}100%{transform:none}}',
    '@keyframes ed-fw{0%{transform:none;opacity:1;animation-timing-function:ease-out}20%{transform:scale(1.25);opacity:0}46%{transform:scale(.25);opacity:0}48%{transform:scale(.3);opacity:1;animation-timing-function:cubic-bezier(.23,1,.32,1)}100%{transform:none;opacity:1}}',
    // (the rocket's part is the whole perch: 45% of its height is 36 units below the bloom)
    '@keyframes ed-rk{0%,18%{opacity:0;transform:none}19%{opacity:0;transform:translateY(45%);animation-timing-function:cubic-bezier(.3,.6,.5,1)}23%{opacity:1}46%{opacity:1;transform:none}49%,100%{opacity:0;transform:none}}',
  ].join('');

  const art = {
    css,
    perch(look, h) {
      const lit = look.lit;
      let s = '';
      if (lit) s += '<defs>' + HUES.map((c, i) => halo('ed-pg' + i, warm(c))).join('') + '</defs>'
        + LAMPS.map(([x, sz], i) => `<ellipse cx="${x}" cy="${f(yAt(x) + 2.5 + 12 * sz)}" rx="${f(17 * sz)}" ry="${f(19 * sz)}" fill="url(#ed-pg${i})"/>`).join('');
      // the posts: a brass rod on a plate, a knob on top
      [P0, P1].forEach((x) => {
        s += `<g fill="${OUT}" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"><rect x="${x - 1.7}" y="${TOP}" width="3.4" height="${80 - TOP}"/><rect x="${x - 7}" y="76.6" width="14" height="3.4" rx="1.6"/><circle cx="${x}" cy="${TOP - 2}" r="3.8"/></g>`
          + `<rect x="${x - 1.7}" y="${TOP}" width="3.4" height="${80 - TOP}" fill="${BRASS}"/><rect x="${x - 7}" y="76.6" width="14" height="3.4" rx="1.6" fill="${DEEP}"/><circle cx="${x}" cy="${TOP - 2}" r="3.8" fill="${BRASS}"/><circle cx="${x - 1.2}" cy="${TOP - 3.2}" r="1.2" fill="#fff3c4"/>`;
      });
      // the string, and the pennants hanging on it
      const str = `M${P0} ${TOP} Q180 ${TOP + 2 * SAG} ${P1} ${TOP}`;
      s += `<path d="${str}" fill="none" stroke="${OUT}" stroke-width="3.4" stroke-linecap="round"/><path d="${str}" fill="none" stroke="#f2c94c" stroke-width="1.5" stroke-linecap="round"/>`;
      FLAGS.forEach((x, i) => {
        const y1 = f(yAt(x - 5.5)), y2 = f(yAt(x + 5.5));
        s += `<path d="M${x - 5.5} ${y1} L${x + 5.5} ${y2} L${x} ${f((y1 + y2) / 2 + 12)} Z" fill="${FLAG[i % FLAG.length]}" stroke="${OUT}" stroke-width="1.1" stroke-linejoin="round"/>`;
      });
      let out = h.svg(s);
      // the lanterns, each its own part (they sway by day)
      LAMPS.forEach(([x, sz], i) => {
        const y = f(yAt(x));
        out += h.part('ed-lan' + (lit ? '' : ' ed-sw') + (i === 1 ? ' ed-rev' : ''), lantern(x, y, { s: sz, chain: 2.5, lit, hue: HUES[i], out: 2.4 }), `${h.origin(x, y)};--ed:${(i * .06).toFixed(2)}s`);
      });
      // at night, the firework over the string, and its rocket
      if (lit) {
        const [fx, fy, r] = FW;
        out += h.part('ed-fw', `<defs>${halo('ed-pf', '#ffb8d2')}</defs>` + bloom(fx, fy, r, 'ed-pf'), h.origin(fx, fy));
        out += h.part('ed-rk', trail(fx, fy - 1, 16, 1.5));
      }
      return out;
    },
    perchZone: () => 'house',
    sticker(look, h) {
      const m = maamoul(20, 28.5, 1);
      return h.die(m.shape) + m.shape + m.top;
    },
    costume() {
      // a maamoul held up in its hand
      const m = maamoul(110, 54, .6);
      return { held: m.shape + m.top };
    },
  };
  A.add('eidfitr', art);
  A.add('eidadha', art);
})(typeof window !== 'undefined' ? window : globalThis);
