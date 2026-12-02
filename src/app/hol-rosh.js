/* ============================================================
 * hol-rosh.js — Rosh Hashana (HOLIDAY-THEMES-PLAN.md §17). Day and night alike: a pomegranate tree beside the house,
 * and in the window an apple and a jar of honey, its dipper held over the apple. On open a drop of honey gathers on
 * the dipper and drips slowly onto the apple (a tap on the window drips one again). A tap on the tree: a pomegranate
 * falls and rolls on the ground (three can fall; then the tree only rustles). Sticker: an apple dipped in honey. The
 * coin: dips an apple into a jar of honey.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const mix = A.mix;
  const K = 3;
  let fallen = 0; // pomegranates fallen so far, kept for the next drawing (they stay where they rolled)

  const HONEY = { body: '#f2a81d', light: '#ffd66b', dark: '#c27a0e' };
  const POM = { fruit: '#d92b40', dark: '#a51c31', crown: '#8c1629', hi: '#ff929a' };

  /** a pomegranate: round, its little crown on top, a light on its shoulder */
  const pom = (x, y, r, k) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k.dark}"/>`
    + `<circle cx="${x - r * .12}" cy="${y - r * .12}" r="${r * .86}" fill="${k.fruit}"/>`
    + `<path d="M${x - r * .5} ${y - r * .78} L${x - r * .62} ${y - r * 1.32} L${x - r * .22} ${y - r * 1.05} L${x} ${y - r * 1.42} L${x + r * .22} ${y - r * 1.05} L${x + r * .62} ${y - r * 1.32} L${x + r * .5} ${y - r * .78} Z" fill="${k.crown}" stroke="${k.crown}" stroke-width="${r * .14}" stroke-linejoin="round"/>`
    + `<ellipse cx="${x - r * .4}" cy="${y - r * .3}" rx="${r * .26}" ry="${r * .17}" transform="rotate(-38 ${x - r * .4} ${y - r * .3})" fill="${k.hi}" opacity=".85"/>`;

  // the tree around its foot (tx, g), in units of the sky's drawing (scale s): the crown's round clumps, the fruits
  // that stay, and the three low ones that fall (each to its own place on the ground)
  const CROWN = [[-6.5, -21, 7.5], [6.5, -21.5, 7.5], [0, -27.5, 8], [0, -18.5, 7]];
  const STAY = [[-6.5, -24.5], [4.5, -29], [8.5, -20]];
  const ROLL = [[-8, -14.6], [5.5, -14.2], [-1.4, -12.2]];
  const PR = 2.6; // a pomegranate's radius
  const SHORE = { sea: 140, eilat: 220, lake: 236 }; // where the land begins in sky.js (left of it: water)
  function tree(tx, g, s, k) {
    const T = (dx, dy) => [tx + dx * s, g + dy * s];
    let m = `<ellipse cx="${tx - 2 * s}" cy="${g + .5 * s}" rx="${11 * s}" ry="${1.6 * s}" fill="#000" opacity=".16"/>`;
    m += `<path d="M${tx} ${g} C${tx - .5 * s} ${g - 6 * s} ${tx + .9 * s} ${g - 9 * s} ${tx} ${g - 15 * s} M${tx + .1 * s} ${g - 10.5 * s} q${-2.6 * s} ${-1.6 * s} ${-4.6 * s} ${-5.6 * s} M${tx + .2 * s} ${g - 11.5 * s} q${2.6 * s} ${-1.6 * s} ${4.2 * s} ${-5.8 * s}" stroke="${k.trunk}" stroke-width="${2.3 * s}" stroke-linecap="round" fill="none"/>`;
    CROWN.forEach(([dx, dy, r]) => { const [x, y] = T(dx, dy); m += `<circle cx="${x}" cy="${y}" r="${r * s}" fill="${k.leaf}"/>`; });
    CROWN.forEach(([dx, dy, r]) => { const [x, y] = T(dx - 1.5, dy - 1.7); m += `<circle cx="${x}" cy="${y}" r="${r * .62 * s}" fill="${k.leaf2}"/>`; });
    STAY.forEach(([dx, dy]) => { const [x, y] = T(dx, dy); m += pom(x, y, PR * s, k.pom); });
    return m;
  }

  /** a roll: it wobbles on its stalk, falls with a little bounce and rolls to (ex, ey); its moves are % of its box */
  function rollAt(sx, sy, ex, ey, r, bw, bh) {
    const P = (dx, dy, deg) => `translate(${(dx / bw * 100).toFixed(2)}%,${(dy / bh * 100).toFixed(2)}%) rotate(${deg.toFixed(1)}deg)`;
    const dir = ex < sx ? -1 : 1, land = ey - sy, turn = (d) => dir * d / r * 57.3; // rolling d units turns it d / r
    return {
      end: P(ex - sx, land, turn(Math.abs(ex - sx))),
      kf: `0%{transform:${P(0, 0, 0)};animation-timing-function:ease-in-out}`
        + `9%{transform:${P(0, 0, -dir * 14)};animation-timing-function:ease-in-out}`
        + `17%{transform:${P(0, 0, dir * 5)};animation-timing-function:cubic-bezier(.55,0,1,.45)}`
        + `42%{transform:${P(dir * 1.2, land, turn(1.2))};animation-timing-function:cubic-bezier(0,.55,.45,1)}`
        + `51%{transform:${P(dir * 2.8, land - 2.2 * r / PR, turn(2.8))};animation-timing-function:cubic-bezier(.55,0,1,.45)}`
        + `60%{transform:${P(dir * 4.2, land, turn(4.2))};animation-timing-function:cubic-bezier(.23,1,.32,1)}`
        + `100%{transform:${P(ex - sx, land, turn(Math.abs(ex - sx)))}}`,
    };
  }

  /** an apple (two round shoulders, a dip on top), its stem and leaf */
  function apple(x, y, rx, ry) {
    const d = `M${x} ${y - ry * .78} C${x + rx * .35} ${y - ry * 1.06} ${x + rx * 1.02} ${y - ry * .96} ${x + rx} ${y - ry * .08} C${x + rx * .98} ${y + ry * .7} ${x + rx * .42} ${y + ry * 1.02} ${x + rx * .12} ${y + ry * .93} Q${x} ${y + ry * .86} ${x - rx * .12} ${y + ry * .93} C${x - rx * .42} ${y + ry * 1.02} ${x - rx * .98} ${y + ry * .7} ${x - rx} ${y - ry * .08} C${x - rx * 1.02} ${y - ry * .96} ${x - rx * .35} ${y - ry * 1.06} ${x} ${y - ry * .78} Z`;
    return `<path d="M${x} ${y - ry * .74} q${rx * .04} ${-ry * .34} ${rx * .16} ${-ry * .52}" stroke="#7a4a22" stroke-width="${rx * .12}" stroke-linecap="round" fill="none"/>`
      + `<path d="M${x + rx * .14} ${y - ry * 1.18} q${rx * .34} ${-ry * .3} ${rx * .66} ${-ry * .04} q${-rx * .3} ${ry * .3} ${-rx * .66} ${ry * .04} z" fill="#4fae4c"/>`
      + `<path d="${d}" fill="#d8303b"/>`
      + `<path d="M${x + rx * .5} ${y - ry * .7} C${x + rx * 1.02} ${y - ry * .4} ${x + rx * .96} ${y + ry * .6} ${x + rx * .16} ${y + ry * .9} C${x + rx * .62} ${y + ry * .4} ${x + rx * .72} ${y - ry * .2} ${x + rx * .5} ${y - ry * .7} Z" fill="#ad1f2c" opacity=".55"/>`
      + `<ellipse cx="${x - rx * .5}" cy="${y - ry * .32}" rx="${rx * .17}" ry="${ry * .26}" transform="rotate(28 ${x - rx * .5} ${y - ry * .32})" fill="#ff9a9a" opacity=".8"/>`;
  }
  /** honey on the apple's top, where the drops land, one drip running down its side */
  const glaze = (x, y, rx, ry) => `<path d="M${x - rx * .5} ${y - ry * .86} C${x - rx * .2} ${y - ry * .74} ${x + rx * .2} ${y - ry * .74} ${x + rx * .5} ${y - ry * .86} C${x + rx * .5} ${y - ry * .62} ${x + rx * .3} ${y - ry * .5} ${x + rx * .24} ${y - ry * .52} C${x + rx * .2} ${y - ry * .3} ${x + rx * .04} ${y - ry * .3} ${x + rx * .06} ${y - ry * .5} C${x - rx * .2} ${y - ry * .5} ${x - rx * .5} ${y - ry * .6} ${x - rx * .5} ${y - ry * .86} Z" fill="${HONEY.body}"/>`
    + `<ellipse cx="${x - rx * .12}" cy="${y - ry * .72}" rx="${rx * .16}" ry="${ry * .06}" fill="${HONEY.light}"/>`;

  /** a jar of honey on (x0..x0+w, its foot at y): glass full of honey, a light down its side, an open rim */
  function jar(x0, y, w, h) {
    const n = w * .14, r = w * .2, top = y - h, sh = top + h * .2;
    return `<path d="M${x0 + n} ${top + h * .06} V${sh - r * .3} Q${x0} ${sh} ${x0} ${sh + r} V${y - r} Q${x0} ${y} ${x0 + r} ${y} H${x0 + w - r} Q${x0 + w} ${y} ${x0 + w} ${y - r} V${sh + r} Q${x0 + w} ${sh} ${x0 + w - n} ${sh - r * .3} V${top + h * .06} Z" fill="${HONEY.body}" stroke="${HONEY.dark}" stroke-width="${w * .07}" stroke-linejoin="round"/>`
      + `<rect x="${x0 + w * .16}" y="${sh + r * .6}" width="${w * .13}" height="${(y - r) - (sh + r * .6)}" rx="${w * .06}" fill="${HONEY.light}" opacity=".9"/>`
      + `<rect x="${x0 + n - w * .06}" y="${top}" width="${w - 2 * n + w * .12}" height="${h * .1}" rx="${h * .04}" fill="#fbe7b0" stroke="${HONEY.dark}" stroke-width="${w * .05}"/>`;
  }
  /** the dipper: from inside the jar (x1, y1) to its ridged head at (x, y), coated in honey */
  const dipper = (x1, y1, x, y, rx, ry) => `<path d="M${x1} ${y1} L${x + rx * .6} ${y + ry * .3}" stroke="#94602e" stroke-width="${ry * .62}" stroke-linecap="round"/>`
    + `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(-26 ${x} ${y})" fill="#e89c18"/>`
    + `<path d="M${x - rx * .45} ${y - ry * .7} v${ry * 1.4} M${x} ${y - ry * .95} v${ry * 1.85} M${x + rx * .45} ${y - ry * .8} v${ry * 1.5}" transform="rotate(-26 ${x} ${y})" stroke="#b0700e" stroke-width="${ry * .26}" stroke-linecap="round"/>`;
  /** the drop hanging from (x, y), dh tall */
  const drop = (x, y, w, dh) => `<path d="M${x} ${y} C${x + w * .18} ${y + dh * .32} ${x + w * .5} ${y + dh * .42} ${x + w * .5} ${y + dh * .7} A${w * .5} ${dh * .3} 0 0 1 ${x - w * .5} ${y + dh * .7} C${x - w * .5} ${y + dh * .42} ${x - w * .18} ${y + dh * .32} ${x} ${y} Z" fill="${HONEY.body}"/>`
    + `<ellipse cx="${x - w * .16}" cy="${y + dh * .66}" rx="${w * .12}" ry="${dh * .1}" fill="${HONEY.light}"/>`;
  /** the drip: it gathers slowly, lets go, meets the apple gap below and spreads into its honey; a new drop gathers */
  function drip(gap, dh, bh) {
    const T = (y, sx, sy) => `translateY(${(y / bh * 100).toFixed(2)}%) scale(${sx},${sy})`;
    return `0%{transform:${T(0, 1, 1)};opacity:1;animation-timing-function:ease-in-out}`
      + `42%{transform:${T(0, 1.15, 1.45)};opacity:1;animation-timing-function:cubic-bezier(.55,0,1,.45)}`
      + `64%{transform:${T(gap - 1.25 * dh, 1, 1.25)};opacity:1;animation-timing-function:ease-out}`
      + `73%{transform:${T(gap - .4 * dh, 1.8, .4)};opacity:0}`
      + `74%{transform:${T(0, .15, .15)};opacity:0;animation-timing-function:cubic-bezier(.23,1,.32,1)}`
      + `100%{transform:${T(0, 1, 1)};opacity:1}`;
  }

  // the window's things in the sky (units of the window: its left x, its glass's foot F) and in the home picture
  // (the drop falls on the apple's left shoulder, clear of its stem and leaf)
  const S = { ax: 9.5, arx: 4.5, ary: 4, jx: 17, jw: 8, jh: 10, hx: 8.4, hy: -13.5, hrx: 2, hry: 1.25, dx: 7.4, dy: -12.5, dw: 2, dh: 2.5, gap: 4.6 };
  const H = { ax: 14, arx: 7.2, ary: 6.5, jx: 25, jw: 12, jh: 15, hx: 11.6, hy: -21.8, hrx: 3, hry: 1.9, dx: 10.6, dy: -20.2, dw: 2.6, dh: 3.4, gap: 7.2 };
  function sill(x, F, o) {
    return jar(x + o.jx, F, o.jw, o.jh) + apple(x + o.ax, F - o.ary, o.arx, o.ary) + glaze(x + o.ax, F - o.ary, o.arx, o.ary)
      + dipper(x + o.jx + o.jw * .32, F - o.jh * .72, x + o.hx, F + o.hy, o.hrx, o.hry);
  }

  // the home picture: a window on the left (inner 5..41 x 19..47), the tree at 62 on the ground 53.5
  const HT = { x: 62, g: 53.5, s: 1.15, ends: [49.5, 76, 69.5] };
  const rollS = ROLL.map(([dx, dy], i) => rollAt(0, 0, [-22, -15.5, -9][i] - dx, -PR - dy, PR, 8, 8));
  const rollH = ROLL.map(([dx, dy], i) => { const x = HT.x + dx * HT.s, y = HT.g + dy * HT.s, r = PR * HT.s; return rollAt(x, y, HT.ends[i], HT.g - r - .4, r, 80, 60); });
  const css = [
    // the drop: on open, and again on a tap on the window
    `.hol-play .hol-b.rh-drop{animation:rh-drip 1.4s linear both;animation-delay:calc(.1s - var(--hp,0s))}`,
    `.hol-play .hl.rh-drop{animation:rh-hdrip 1.4s linear both;animation-delay:calc(.1s - var(--hp,0s))}`,
    '.hol-tap[data-tap=house] .hol-b.rh-drop{animation:rh-drip 1.4s linear both}',
    '.hol-tap[data-tap=house] .hl.rh-drop{animation:rh-hdrip 1.4s linear both}',
    `@keyframes rh-drip{${drip(S.gap, S.dh, S.dh)}}`,
    `@keyframes rh-hdrip{${drip(H.gap, H.dh, 60)}}`,
    // the pomegranates: the one a tap let go (the drawing's data-rf) rolls; those already down lie where they rolled.
    // Only the drawing's own attributes change at the tap (a class added to the moving part itself in the same
    // moment left its old picture on the screen in Chrome: the roll ran but never showed)
    ...rollS.map((o, i) => `.hol-b.rh-fell.rh-r${i}{transform:${o.end}}.hol-tap[data-tap=side][data-rf="${i}"] .hol-b.rh-r${i}{animation:rh-s${i} 1.4s both}@keyframes rh-s${i}{${o.kf}}`),
    ...rollH.map((o, i) => `.hl.rh-fell.rh-r${i}{transform:${o.end}}.hol-tap[data-tap=side][data-rf="${i}"] .hl.rh-r${i}{animation:rh-h${i} 1.4s both}@keyframes rh-h${i}{${o.kf}}`),
    // the tree with none left low: it rustles
    '.hol-tap[data-tap=side][data-rf=sway] .rh-tree{animation:rh-sway 1.1s ease-in-out both}',
    '@keyframes rh-sway{0%{transform:rotate(0deg)}20%{transform:rotate(-3deg)}45%{transform:rotate(2.2deg)}70%{transform:rotate(-1.2deg)}88%{transform:rotate(.5deg)}100%{transform:rotate(0deg)}}',
  ].join('');

  A.add('rosh', {
    css,
    scene(c) {
      const hs = c.house, w = hs.win, F = w.y + w.h;
      // the apple, the jar and the dipper in the window; the drop on the dipper is its own small part
      const s = c.still();
      s.innerHTML = sill(w.x, F, S);
      const ax = w.x + S.dx, ay = F + S.dy;
      c.box('rh-drop', ax - 1.4, ay, 2.8, S.dh, 'transform-origin:50% 0%').innerHTML = drop(ax, ay, S.dw, S.dh);
      // the pomegranate tree beside the house, in the landscape's light (darker at night), its fruits clear
      // (where the land begins: by the sea, Eilat's gulf and the lake, the tree moves up to the house so the fruits
      // it drops land on the ground, not in the water)
      const shore = SHORE[c.kind] != null ? c.X(SHORE[c.kind]) : -1e9;
      const tx = Math.min(hs.x - hs.w / 2 - 18, Math.max(hs.x - hs.w / 2 - 30, shore + 24.6)), g = hs.base, sh = c.night ? .42 : c.dark ? .14 : 0;
      const k = { leaf: mix('#3c9a4f', c.ink, sh), leaf2: mix('#5cb65c', c.ink, sh), trunk: mix('#8a5a33', c.ink, sh), pom: c.night ? { fruit: mix(POM.fruit, c.ink, .18), dark: mix(POM.dark, c.ink, .25), crown: mix(POM.crown, c.ink, .25), hi: mix(POM.hi, c.ink, .3) } : POM };
      c.box('rh-tree', tx - 17, g - 37, 34, 38, 'transform-origin:50% 97%').innerHTML = tree(tx, g, 1, k);
      ROLL.forEach(([dx, dy], i) => {
        const x = tx + dx, y = g + dy;
        c.box(`rh-r rh-r${i}${i < fallen ? ' rh-fell' : ''}`, x - 4, y - 4, 8, 8, 'transform-origin:50% 50%').innerHTML = pom(x, y, PR, k.pom);
      });
    },
    home(look, h) {
      const F = 47;
      let s = h.svg('<rect x="2" y="16" width="42" height="34" rx="6" fill="#ffffff" opacity=".92"/><rect x="5" y="19" width="36" height="28" rx="4" fill="#e8eef7"/>'
        + sill(0, F, H) + '<rect x="0" y="48" width="46" height="4" rx="2" fill="#ffffff" opacity=".92"/>');
      s += h.part('rh-drop', drop(H.dx, F + H.dy, H.dw, H.dh), h.origin(H.dx, F + H.dy));
      s += h.part('rh-tree', tree(HT.x, HT.g, HT.s, { leaf: '#3c9a4f', leaf2: '#5cb65c', trunk: '#8a5a33', pom: POM }), h.origin(HT.x, HT.g));
      ROLL.forEach(([dx, dy], i) => {
        const x = HT.x + dx * HT.s, y = HT.g + dy * HT.s;
        s += `<span class="hl rh-r rh-r${i}${i < fallen ? ' rh-fell' : ''}" style="${h.origin(x, y)}"><svg viewBox="0 0 80 60" aria-hidden="true">${pom(x, y, PR * HT.s, POM)}</svg></span>`;
      });
      return s;
    },
    homeZone: (fx) => (fx < .56 ? 'house' : 'side'),
    tap(host, look, zone) {
      if (zone !== 'side') return;
      // the one that rolled before lies where it stopped (its own rest pose), then the next one lets go
      const prev = host.dataset.rf;
      if (prev && prev !== 'sway') host.querySelectorAll('.rh-r' + prev).forEach((n) => n.classList.add('rh-fell'));
      host.dataset.rf = fallen < K ? String(fallen++) : 'sway';
    },
    sticker(look, h) {
      // an apple dipped in honey: the honey over its top, running down its sides
      const body = 'M20 11.5 C24 7.5 33.5 7.8 33.5 19.5 C33.5 29 27.5 34.5 22 33.6 Q20 33.2 18 33.6 C12.5 34.5 6.5 29 6.5 19.5 C6.5 7.8 16 7.5 20 11.5 Z';
      const leaf = 'M21.2 8.4 q4 -4.6 9 -3.4 q-3.4 4.4 -9 3.4 z';
      return h.die(`<path d="${body}"/><path d="${leaf}"/>`)
        + '<path d="M20 11.6 q.3 -4 2 -6.4" stroke="#7a4a22" stroke-width="1.8" stroke-linecap="round" fill="none"/>'
        + `<path d="${leaf}" fill="#4fae4c"/><path d="M22.2 8 q3.4 -2.4 6.6 -2.4" stroke="#3a8f3a" stroke-width=".6" fill="none"/>`
        + `<path d="${body}" fill="#d8303b"/>`
        + '<path d="M27 11 C33.6 13 34.5 26 25 33 C29.5 27 30.4 18 27 11 Z" fill="#ad1f2c" opacity=".5"/>'
        + `<path d="M8.4 13.6 C11 9 16.5 9 20 12.2 C23.5 9 29 9 31.6 13.6 C32.6 16.6 31.8 18.4 30.6 18.2 C29.6 18 29.6 20 29.4 22.6 C29.2 25.2 26.8 25.2 26.8 22.4 C26.8 20 26 18.8 24 19.6 C22 20.4 21 21.4 20.4 24.6 C20 27.4 17.4 27.2 17.6 24 C17.8 20.6 16 19.2 13.6 19.4 C11.6 19.6 11.6 21.4 10.8 21.6 C9.6 21.9 7.6 17.6 8.4 13.6 Z" fill="${HONEY.body}"/>`
        + `<path d="M11.4 13.4 C13.6 11.4 16.6 11.4 18.6 13.2" stroke="${HONEY.light}" stroke-width="1.4" stroke-linecap="round" fill="none"/>`
        + `<ellipse cx="28" cy="22.6" rx=".7" ry="1.3" fill="${HONEY.light}"/><ellipse cx="18.8" cy="24.4" rx=".6" ry="1.2" fill="${HONEY.light}"/>`
        + '<ellipse cx="11" cy="25.4" rx="1.4" ry="2.6" transform="rotate(20 11 25.4)" fill="#ff9a9a" opacity=".75"/>';
    },
    costume() {
      // in its hand an apple, dipped into a jar of honey (the jar's front over the apple's foot)
      const x = 110.6, y = 66.4, j = 74;
      return {
        held: `<path d="M${x - 7.6} ${j} h15.2 l-1 1.6 h-13.2 z" fill="#fbe7b0" stroke="${HONEY.dark}" stroke-width="1"/>`
          + apple(x, y, 9, 8.2)
          + `<path d="M${x - 7.2} ${j - 3.6} C${x - 3} ${j - .6} ${x + 3} ${j - .6} ${x + 7.2} ${j - 3.6} L${x + 6} ${j + 1} H${x - 6} Z" fill="${HONEY.body}"/>`
          + `<path d="M${x + 3.4} ${j - 1.8} q.6 2.6 -.2 3.6 q-1 -.8 -.4 -3.4 z" fill="${HONEY.body}"/>`
          + `<path d="M${x - 6.8} ${j + .4} H${x + 6.8} V${j + 13} Q${x + 6.8} ${j + 16.4} ${x + 3.4} ${j + 16.4} H${x - 3.4} Q${x - 6.8} ${j + 16.4} ${x - 6.8} ${j + 13} Z" fill="${HONEY.body}" stroke="${HONEY.dark}" stroke-width="1.3" stroke-linejoin="round"/>`
          + `<rect x="${x - 5}" y="${j + 3}" width="2" height="10" rx="1" fill="${HONEY.light}" opacity=".9"/>`
          + `<rect x="${x - 7.8}" y="${j - .8}" width="15.6" height="2.8" rx="1.2" fill="#fbe7b0" stroke="${HONEY.dark}" stroke-width="1"/>`,
      };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
