/* ============================================================
 * hol-rosh.js — Rosh Hashana (HOLIDAY-THEMES-PLAN.md §17). On the pay card's edge (and the first screens' sheet), day
 * and night alike: a jar of honey with its dipper held out over a big red apple, and pomegranates, one of them cut open.
 * On open a drop of honey gathers on the dipper and drips slowly onto the apple (a tap on the jar or the apple drips one
 * again); a tap on the pomegranates: one rolls along the edge and back. Sticker: an apple dipped in honey. The coin:
 * dips an apple into a jar of honey.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;

  const HONEY = { body: '#f2a81d', light: '#ffd66b', dark: '#c27a0e' };
  const POM = { fruit: '#d92b40', dark: '#a51c31', crown: '#8c1629', hi: '#ff929a' };

  /** a pomegranate: round, its little crown on top, a light on its shoulder */
  const pom = (x, y, r, k) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${k.dark}"/>`
    + `<circle cx="${x - r * .12}" cy="${y - r * .12}" r="${r * .86}" fill="${k.fruit}"/>`
    + `<path d="M${x - r * .5} ${y - r * .78} L${x - r * .62} ${y - r * 1.32} L${x - r * .22} ${y - r * 1.05} L${x} ${y - r * 1.42} L${x + r * .22} ${y - r * 1.05} L${x + r * .62} ${y - r * 1.32} L${x + r * .5} ${y - r * .78} Z" fill="${k.crown}" stroke="${k.crown}" stroke-width="${r * .14}" stroke-linejoin="round"/>`
    + `<ellipse cx="${x - r * .4}" cy="${y - r * .3}" rx="${r * .26}" ry="${r * .17}" transform="rotate(-38 ${x - r * .4} ${y - r * .3})" fill="${k.hi}" opacity=".85"/>`;
  /** a pomegranate cut open, its face to us: the red skin, the pale pith, the seeds in their lobes */
  function half(x, y, r) {
    let m = `<path d="M${x - r * .42} ${y - r * .86} L${x - r * .5} ${y - r * 1.28} L${x - r * .16} ${y - r * 1.04} L${x} ${y - r * 1.36} L${x + r * .16} ${y - r * 1.04} L${x + r * .5} ${y - r * 1.28} L${x + r * .42} ${y - r * .86} Z" fill="${POM.crown}"/>`
      + `<circle cx="${x}" cy="${y}" r="${r}" fill="${POM.dark}"/><circle cx="${x}" cy="${y}" r="${r * .84}" fill="#ffe1d6"/>`;
    const seeds = [[0, 0]];
    for (let i = 0; i < 6; i++) seeds.push([Math.cos(i * 1.047 + .3) * .3, Math.sin(i * 1.047 + .3) * .3]);
    for (let i = 0; i < 11; i++) seeds.push([Math.cos(i * .571) * .6, Math.sin(i * .571) * .6]);
    seeds.forEach(([dx, dy], i) => {
      const sx = x + dx * r, sy = y + dy * r;
      m += `<ellipse cx="${sx.toFixed(2)}" cy="${sy.toFixed(2)}" rx="${(r * .13).toFixed(2)}" ry="${(r * .15).toFixed(2)}" fill="${i % 3 ? '#c8102e' : '#e2384c'}"/><circle cx="${(sx - r * .04).toFixed(2)}" cy="${(sy - r * .05).toFixed(2)}" r="${(r * .035).toFixed(2)}" fill="#ffd0d6"/>`;
    });
    return m;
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
    return `<path d="M${x0 + n} ${top + h * .06} V${sh - r * .3} Q${x0} ${sh} ${x0} ${sh + r} V${y - r} Q${x0} ${y} ${x0 + r} ${y} H${x0 + w - r} Q${x0 + w} ${y} ${x0 + w} ${y - r} V${sh + r} Q${x0 + w} ${sh} ${x0 + w - n} ${sh - r * .3} V${top + h * .06} Z" fill="${HONEY.body}" stroke="${HONEY.dark}" stroke-width="${w * .06}" stroke-linejoin="round"/>`
      + `<rect x="${x0 + w * .16}" y="${sh + r * .6}" width="${w * .13}" height="${(y - r) - (sh + r * .6)}" rx="${w * .06}" fill="${HONEY.light}" opacity=".9"/>`
      + `<rect x="${x0 + n - w * .06}" y="${top}" width="${w - 2 * n + w * .12}" height="${h * .1}" rx="${h * .04}" fill="#fbe7b0" stroke="${HONEY.dark}" stroke-width="${w * .045}"/>`;
  }
  /** the dipper: its handle from inside the jar (x1, y1) to its ridged head at (x, y), coated in honey, tilted a deg */
  const dipper = (x1, y1, x, y, rx, ry, a) => `<path d="M${x1} ${y1} L${x} ${y}" stroke="#94602e" stroke-width="${ry * .62}" stroke-linecap="round"/>`
    + `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="#e89c18" stroke="#b0700e" stroke-width="${ry * .16}"/>`
    + `<path d="M${x - rx * .45} ${y - ry * .7} v${ry * 1.4} M${x} ${y - ry * .95} v${ry * 1.85} M${x + rx * .45} ${y - ry * .8} v${ry * 1.5}" transform="rotate(${a} ${x} ${y})" stroke="#b0700e" stroke-width="${ry * .26}" stroke-linecap="round"/>`;
  /** the drop hanging from (x, y), dh tall */
  const drop = (x, y, w, dh) => `<path d="M${x} ${y} C${x + w * .18} ${y + dh * .32} ${x + w * .5} ${y + dh * .42} ${x + w * .5} ${y + dh * .7} A${w * .5} ${dh * .3} 0 0 1 ${x - w * .5} ${y + dh * .7} C${x - w * .5} ${y + dh * .42} ${x - w * .18} ${y + dh * .32} ${x} ${y} Z" fill="${HONEY.body}" stroke="${HONEY.dark}" stroke-width="${w * .08}"/>`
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

  // the perch (360 x 80, the edge at 80): the jar at 40..86, the apple at 145, the pomegranates at 238 (it rolls),
  // 279 and 318 (cut open). The drop hangs under the dipper's head and lands on the apple's left shoulder.
  const F = 79.5, AP = { x: 145, rx: 30, ry: 27 }, AY = F - AP.ry * .95;
  const HD = { x: 132, y: 9, rx: 8, ry: 5 }, DR = { x: 131, y: 13.4, w: 4.8, dh: 6.2 }, GAP = (AY - AP.ry * .98) - DR.y;
  const RL = { x: 238, r: 16, by: 44 }; // the one that rolls, and how far it rolls (by: units to the left)
  const css = [
    // the drop: on open, and again on a tap on the jar or the apple
    '.hol-play .rh-drop{animation:rh-drip 1.4s linear both;animation-delay:calc(.1s - var(--hp,0s))}',
    '.hol-tap[data-tap=house] .rh-drop{animation:rh-drip 1.4s linear both}',
    `@keyframes rh-drip{${drip(GAP, DR.dh, 80)}}`,
    // a tap on the pomegranates: one rolls along the edge to the apple and back to its place
    '.hol-tap[data-tap=side] .rh-roll{animation:rh-roll 1.5s both}',
    `@keyframes rh-roll{0%{transform:translateX(0%) rotate(0deg);animation-timing-function:cubic-bezier(.45,0,.55,1)}`
      + `46%{transform:translateX(${(-RL.by / 360 * 100).toFixed(2)}%) rotate(${(-RL.by / RL.r * 57.3).toFixed(1)}deg);animation-timing-function:ease-in-out}`
      + `55%{transform:translateX(${(-(RL.by - 2.5) / 360 * 100).toFixed(2)}%) rotate(${(-(RL.by - 2.5) / RL.r * 57.3).toFixed(1)}deg);animation-timing-function:cubic-bezier(.45,0,.55,1)}`
      + '100%{transform:translateX(0%) rotate(0deg)}}',
  ].join('');

  A.add('rosh', {
    css,
    perch(look, h) {
      let s = jar(40, F, 46, 54)
        + dipper(68, 27, HD.x, HD.y, HD.rx, HD.ry, 24)
        + apple(AP.x, AY, AP.rx, AP.ry) + glaze(AP.x, AY, AP.rx, AP.ry)
        + pom(279, F - 21, 21, POM) + half(318, F - 15, 15);
      let out = h.svg(s);
      out += h.part('rh-drop', drop(DR.x, DR.y, DR.w, DR.dh), h.origin(DR.x, DR.y));
      out += h.part('rh-roll', pom(RL.x, F - RL.r, RL.r, POM), h.origin(RL.x, F - RL.r));
      return out;
    },
    perchZone: (fx) => (fx < .56 ? 'house' : 'side'),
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
