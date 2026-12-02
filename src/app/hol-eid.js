/* ============================================================
 * hol-eid.js — the two Eids, in Arabic: Eid al-Fitr and Eid al-Adha (HOLIDAY-THEMES-PLAN.md §5, §11; one drawing).
 * Three colourful lanterns hang from the house's roof (its two eaves and its peak); at night they are lit and a small
 * firework blooms in the sky. On open: by day the lanterns sway, at night one firework goes up; a tap: by day the
 * lanterns sway again, at night another firework. Sticker: a maamoul cookie. The coin: holds a maamoul.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const mix = A.mix, f = (v) => +v.toFixed(2);

  const BRASS = '#d9aa3f', DEEP = '#9a7020';
  const HUES = ['#e0435a', '#25a866', '#5468e8']; // red, green, blue glass
  /** the glass of a lantern in a hue: [middle pane, side panes], unlit or lit; and the colour of its glow */
  const glass = (hue, lit) => (lit ? [mix(hue, '#fff3c8', .52), mix(hue, '#ffc35c', .12)] : [mix(hue, '#ffffff', .24), hue]);
  const warm = (hue) => mix(hue, '#ffd27a', .6);

  /** a lantern hanging from (x, y): a chain, the ring, a domed cap, a tapering body of glass panes, a pointed foot.
   *  o: { s (size: 1 is 10.6 wide and 21 tall under its chain), chain, lit, hue } */
  function lantern(x, y, o) {
    const s = o.s, k = (v) => f(v * s), X = (v) => f(x + v * s), t = y + (o.chain || 0), Y = (v) => f(t + v * s);
    const [mid, side] = glass(o.hue, o.lit), m = BRASS, d = DEEP;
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

  const SWAY = 'animation:ed-sway 1.2s ease-in-out both', FW = '1.35s linear both';
  const css = [
    '.ed-rk,.ed-rkh{opacity:0}',
    // by day: the lanterns sway, one after another (the middle one the other way); on open and on a tap
    `.hol-play .ed-sw{${SWAY};animation-delay:calc(.15s + var(--ed,0s) - var(--hp,0s))}`,
    `.hol-tap .ed-sw{${SWAY};animation-delay:var(--ed,0s)}`,
    '.hol-play .ed-sw.ed-rev,.hol-tap .ed-sw.ed-rev{animation-direction:reverse}',
    // at night: a rocket goes up and the firework blooms again (the one in the sky fades as it goes)
    `.hol-play .ed-fw{animation:ed-fw ${FW};animation-delay:calc(.15s - var(--hp,0s))}`,
    `.hol-play .ed-rk{animation:ed-rk ${FW};animation-delay:calc(.15s - var(--hp,0s))}`,
    `.hol-play .ed-rkh{animation:ed-rkh ${FW};animation-delay:calc(.15s - var(--hp,0s))}`,
    `.hol-tap .ed-fw{animation:ed-fw ${FW}}`,
    `.hol-tap .ed-rk{animation:ed-rk ${FW}}`,
    `.hol-tap .ed-rkh{animation:ed-rkh ${FW}}`,
    '@keyframes ed-sway{0%{transform:none}22%{transform:rotate(10deg)}46%{transform:rotate(-6deg)}68%{transform:rotate(3deg)}86%{transform:rotate(-1.1deg)}100%{transform:none}}',
    '@keyframes ed-fw{0%{transform:none;opacity:1;animation-timing-function:ease-out}20%{transform:scale(1.25);opacity:0}46%{transform:scale(.25);opacity:0}48%{transform:scale(.3);opacity:1;animation-timing-function:cubic-bezier(.23,1,.32,1)}100%{transform:none;opacity:1}}',
    '@keyframes ed-rk{0%,18%{opacity:0;transform:none}19%{opacity:0;transform:translateY(260%);animation-timing-function:cubic-bezier(.3,.6,.5,1)}23%{opacity:1}46%{opacity:1;transform:none}49%,100%{opacity:0;transform:none}}',
    '@keyframes ed-rkh{0%,18%{opacity:0;transform:none}19%{opacity:0;transform:translateY(34%);animation-timing-function:cubic-bezier(.3,.6,.5,1)}23%{opacity:1}46%{opacity:1;transform:none}49%,100%{opacity:0;transform:none}}',
  ].join('');

  const art = {
    css,
    scene(c) {
      const { look, house: hs } = c, lit = look.lit;
      // the three lanterns: under the left eave, from the peak, under the right eave
      const ey = hs.base - hs.wall + 1;
      const L = [
        { x: f(hs.x - hs.w / 2 - 2.2), y: ey, chain: 2, s: .95 },
        { x: hs.x, y: hs.base - hs.h + .8, chain: .5, s: .74 },
        { x: f(hs.x + hs.w / 2 + 2.2), y: ey, chain: 2, s: .95 },
      ];
      if (lit) {
        const g = c.still();
        g.innerHTML = '<defs>' + HUES.map((h, i) => halo(c.id + 'edg' + i, warm(h))).join('') + '</defs>'
          + L.map((l, i) => `<circle cx="${l.x}" cy="${f(l.y + l.chain + 12 * l.s)}" r="${f(18 * l.s)}" fill="url(#${c.id}edg${i})"/>`).join('');
      }
      L.forEach((l, i) => {
        const b = c.box('ed-lan' + (lit ? '' : ' ed-sw') + (i === 1 ? ' ed-rev' : ''), l.x - 6, l.y, 12, l.chain + 21 * l.s, `transform-origin:50% 0;--ed:${(i * .06).toFixed(2)}s`);
        b.innerHTML = lantern(l.x, l.y, { s: l.s, chain: l.chain, lit, hue: HUES[i] });
      });
      if (!lit) return;
      // the firework, on the side of the sky the moon leaves free (the left, unless it is up there)
      const m = c.moon, fx = m && m[0] < c.W / 2 && m[1] < 140 ? c.W - 66 : 66, fy = 70, r = 18;
      const fw = c.box('ed-fw', fx - 26, fy - 26, 52, 52, 'transform-origin:50% 50%');
      fw.innerHTML = `<defs>${halo(c.id + 'edf', '#ffb8d2')}</defs>` + bloom(fx, fy, r, c.id + 'edf');
      const rk = c.box('ed-rk', fx - 2, fy - 1, 4, 24);
      rk.innerHTML = trail(fx, fy - 1, 20, 1.6);
    },
    home(look, h) {
      const lit = look.lit;
      // a string of three lanterns; at night they glow and a firework blooms beside them (they make room for it)
      const xs = lit ? [12, 30, 48] : [18, 40, 62], s = lit ? 1.28 : 1.38, x0 = lit ? 2 : 4, x1 = lit ? 58 : 76;
      const sag = 11, yAt = (x) => { const t = (x - x0) / (x1 - x0); return 5 + 4 * sag * t * (1 - t) * .5; };
      const chains = [2.5, 5.5, 2.5];
      let still = `<path d="M${x0} 5 Q${(x0 + x1) / 2} ${5 + sag} ${x1} 5" fill="none" stroke="#ffffff" stroke-width="1" stroke-linecap="round" opacity=".85"/>`;
      if (lit) still = '<defs>' + HUES.map((c, i) => halo('ed-hg' + i, warm(c))).join('') + '</defs>' + xs.map((x, i) => `<circle cx="${x}" cy="${f(yAt(x) + chains[i] + 12 * s)}" r="15" fill="url(#ed-hg${i})"/>`).join('') + still;
      let out = h.svg(still);
      xs.forEach((x, i) => {
        const y = f(yAt(x));
        out += h.part('ed-lan' + (lit ? '' : ' ed-sw') + (i === 1 ? ' ed-rev' : ''), lantern(x, y, { s, chain: chains[i], lit, hue: HUES[i] }), `${h.origin(x, y)};--ed:${(i * .06).toFixed(2)}s`);
      });
      if (lit) {
        const fx = 67, fy = 18;
        out += h.part('ed-fw', `<defs>${halo('ed-hf', '#ffb8d2')}</defs>` + bloom(fx, fy, 11, 'ed-hf'), h.origin(fx, fy));
        out += h.part('ed-rkh', trail(fx, fy - 1, 14, 1.3));
      }
      return out;
    },
    homeZone: () => 'house',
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
