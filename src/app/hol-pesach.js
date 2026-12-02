/* ============================================================
 * hol-pesach.js — Pesach (HOLIDAY-THEMES-PLAN.md §7), standing on the pay card's edge (and the first screens' sheet):
 * big red anemones and yellow chrysanthemums growing along it in every part of the holiday; on the seder night
 * Elijah's cup full of wine and the matzot standing in the middle; the Mimouna: a tall stack of mufletot with honey
 * running down and a honey jar. On the seventh day, in a town by the sea (sea, carmel, eilat), the sea in the sky
 * parts to both sides for a moment on open (the flowers leave it room). On open the flowers open; a tap opens one
 * more flower (when all the places are full, they all open again). Sticker: a matzah (the Mimouna: mufletot). The
 * coin holds a matzah (also on the Mimouna).
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const n = (v) => +v.toFixed(2);
  let more = 0; // flowers a tap has opened this session, kept for the next drawing

  /* ---------------- the flowers ---------------- */
  const RED = { pet: '#e3263c', edge: '#a5122a', hi: '#ff6a78', mid: '#2a1630' };
  const YEL = { pet: '#f7c51e', edge: '#c98a06', hi: '#ffe27a', mid: '#e07a12' };
  const STEM = '#43a047', LEAF = '#55b85a', LEAF_D = '#2f7f37', GRASS = '#5cbf5a';
  /** each flower's turn in the opening, by where it stands: from the left, the last 0.3 s after the first */
  const ripple = (x) => (.3 * Math.max(0, Math.min(1, (x - 26) / 308))).toFixed(2) + 's';
  /** a flower seen from the front at x, y: a red anemone (six round petals, a white ring, a dark heart with its
   *  stamens) or a yellow chrysanthemum (a ring of thin petals around an orange heart) */
  function head(kind, x, y, r) {
    let s = '';
    if (kind === 'r') {
      const k = RED;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 360 - 90, t = (a * Math.PI) / 180, px = n(x + Math.cos(t) * r * .5), py = n(y + Math.sin(t) * r * .5);
        s += `<ellipse cx="${px}" cy="${py}" rx="${n(r * .44)}" ry="${n(r * .56)}" transform="rotate(${a + 90} ${px} ${py})" fill="${k.pet}" stroke="${k.edge}" stroke-width="${n(r * .07)}"/>`;
      }
      s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * .5)}" fill="${k.pet}"/>`;
      s += `<path d="M${n(x - r * .62)} ${n(y - r * .5)} q${n(r * .4)} ${n(-r * .42)} ${n(r * .9)} ${n(-r * .3)}" fill="none" stroke="${k.hi}" stroke-width="${n(r * .14)}" stroke-linecap="round" opacity=".75"/>`;
      s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * .42)}" fill="#f6eef2"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(r * .27)}" fill="${k.mid}"/>`;
      for (let i = 0; i < 10; i++) { const t = (i / 10) * Math.PI * 2; s += `<circle cx="${n(x + Math.cos(t) * r * .34)}" cy="${n(y + Math.sin(t) * r * .34)}" r="${n(r * .05)}" fill="${k.mid}"/>`; }
    } else {
      const k = YEL;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 360, t = (a * Math.PI) / 180, px = n(x + Math.cos(t) * r * .56), py = n(y + Math.sin(t) * r * .56);
        s += `<ellipse cx="${px}" cy="${py}" rx="${n(r * .19)}" ry="${n(r * .46)}" transform="rotate(${a + 90} ${px} ${py})" fill="${i % 2 ? k.pet : k.hi}" stroke="${k.edge}" stroke-width="${n(r * .04)}"/>`;
      }
      s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * .36)}" fill="${k.mid}" stroke="#b85c08" stroke-width="${n(r * .04)}"/><circle cx="${n(x - r * .1)}" cy="${n(y - r * .12)}" r="${n(r * .14)}" fill="#ffb347"/>`;
    }
    return s;
  }
  /** the stem from the foot (x, g) up to the head, a leaf on a tall one */
  function stem(x, g, hx, hy, r, side) {
    const leaf = (f, sd) => {
      const lx = n(x + (hx - x) * f), ly = n(g - (g - hy) * f);
      return `<path d="M${lx} ${ly} q${sd * 7} -10 ${sd * 17} -8 q${-sd * 4} 9.5 ${-sd * 17} 8 z" fill="${LEAF}" stroke="${LEAF_D}" stroke-width=".7" stroke-linejoin="round"/><path d="M${lx} ${ly} q${sd * 7} -4.6 ${sd * 13} -6" fill="none" stroke="${LEAF_D}" stroke-width=".7" stroke-linecap="round"/>`;
    };
    return `<path d="M${n(x)} ${n(g)} Q${n(x)} ${n((g + hy) / 2)} ${n(hx)} ${n(hy + r * .6)}" fill="none" stroke="${LEAF_D}" stroke-width="4.2" stroke-linecap="round"/>`
      + `<path d="M${n(x)} ${n(g)} Q${n(x)} ${n((g + hy) / 2)} ${n(hx)} ${n(hy + r * .6)}" fill="none" stroke="${STEM}" stroke-width="2.6" stroke-linecap="round"/>`
      + (g - hy > 38 ? leaf(.5, side) : '');
  }
  /** a tuft of grass at the foot of a flower */
  const tuft = (x, g) => `<path d="M${n(x - 4)} ${g} q-1 -5 -5 -8 M${n(x - 1)} ${g} q-.6 -7 .6 -11 M${n(x + 2)} ${g} q.8 -6 4.6 -8.6 M${n(x + 5)} ${g} q1 -3.6 4 -5" fill="none" stroke="${GRASS}" stroke-width="1.8" stroke-linecap="round"/>`;

  /** the leaves at the foot of a clump of flowers, fanned out on the edge */
  const rosette = (x, g) => [[-66, 19, LEAF], [66, 18, LEAF], [-36, 17, '#48a84e'], [38, 16, '#48a84e'], [-10, 13, LEAF], [14, 12, LEAF]].map(([a, l, f]) => `<g transform="translate(${x} ${g}) rotate(${a})"><path d="M0 0 C-5.6 ${n(-l * .35)} -3.4 ${n(-l * .8)} 0 ${-l} C3.4 ${n(-l * .8)} 5.6 ${n(-l * .35)} 0 0 Z" fill="${f}" stroke="${LEAF_D}" stroke-width=".7" stroke-linejoin="round"/><path d="M0 -1 V${n(-l * .78)}" stroke="${LEAF_D}" stroke-width=".6" stroke-linecap="round"/></g>`).join('');

  /* ---------------- the seder: Elijah's cup, the matzot ---------------- */
  /** Elijah's cup: a tall silver goblet standing on y, filled with red wine to the brim */
  function cup(cx, y) {
    const S = '#d3dae4', SD = '#a3adbc', SH = '#f7f9fc', OL = '#667183', top = y - 62;
    let s = `<path d="M${cx - 18} ${y} Q${cx - 17} ${y - 7} ${cx - 8} ${y - 9} L${cx - 4} ${y - 12} H${cx + 4} L${cx + 8} ${y - 9} Q${cx + 17} ${y - 7} ${cx + 18} ${y} Z" fill="${S}" stroke="${OL}" stroke-width="1" stroke-linejoin="round"/>`;
    s += `<path d="M${cx + 4} ${y - 12} L${cx + 8} ${y - 9} Q${cx + 17} ${y - 7} ${cx + 18} ${y} H${cx + 6} Q${cx + 6} ${y - 6} ${cx + 3} ${y - 11} Z" fill="${SD}" opacity=".6"/>`;
    s += `<rect x="${cx - 2.8}" y="${y - 32}" width="5.6" height="21" fill="${S}" stroke="${OL}" stroke-width="1"/><ellipse cx="${cx}" cy="${y - 22}" rx="6" ry="3.2" fill="${S}" stroke="${OL}" stroke-width="1"/>`;
    // the bowl, its shade, its light, a row of engraved dots
    s += `<path d="M${cx - 17} ${top} C${cx - 17} ${top + 16} ${cx - 10} ${top + 28} ${cx} ${top + 29} C${cx + 10} ${top + 28} ${cx + 17} ${top + 16} ${cx + 17} ${top} Z" fill="${S}" stroke="${OL}" stroke-width="1" stroke-linejoin="round"/>`;
    s += `<path d="M${cx + 6} ${top} H${cx + 17} C${cx + 17} ${top + 16} ${cx + 10} ${top + 28} ${cx} ${top + 29} C${cx + 8} ${top + 25} ${cx + 10} ${top + 14} ${cx + 6} ${top} Z" fill="${SD}" opacity=".55"/>`;
    s += `<path d="M${cx - 12} ${top + 5} C${cx - 12} ${top + 14} ${cx - 8} ${top + 21} ${cx - 4} ${top + 24}" fill="none" stroke="${SH}" stroke-width="2.6" stroke-linecap="round"/>`;
    for (let i = -3; i <= 3; i++) s += `<circle cx="${cx + i * 4.2}" cy="${n(top + 9 + Math.abs(i) * .5)}" r="1" fill="${SD}"/>`;
    // the wine at the brim
    s += `<ellipse cx="${cx}" cy="${top}" rx="17" ry="4" fill="#7d0f2a" stroke="${OL}" stroke-width="1"/><ellipse cx="${cx}" cy="${top + .5}" rx="14.4" ry="2.8" fill="#a8173b"/><ellipse cx="${cx - 5}" cy="${top - .4}" rx="4.4" ry=".9" fill="#e5607c" opacity=".85"/>`;
    return s;
  }
  /** a matzah in a 40 x 40 box: a slightly uneven square, browned ridges, rows of holes, a few toasted spots */
  const MATZAH_EDGE = 'M7.4 8.6 Q13.5 6.9 20 7.7 T32.7 7.3 Q33.7 13.8 32.9 20 T33.3 32.5 Q26.2 33.7 20 32.7 T7.5 33.1 Q6.5 26.2 7.3 20 T7.4 8.6 Z';
  function matzah() {
    let s = `<path d="${MATZAH_EDGE}" fill="#e9c27f" stroke="#b98444" stroke-width=".9" stroke-linejoin="round"/>`;
    s += '<path d="M10 11 Q20 9.6 30.4 10.4 Q31.2 20 30.6 30.2 Q20 31.2 10.2 30.4 Q9.2 20 10 11 Z" fill="#f4d8a2"/>';
    [12.6, 18.2, 23.8, 29.2].forEach((y, i) => { s += `<path d="M8.6 ${y} q5.6 ${i % 2 ? .9 : -.9} 11.4 0 t11.6 0" fill="none" stroke="#c4863f" stroke-width="1.5" stroke-linecap="round" opacity=".62"/>`; });
    [15.4, 21, 26.5].forEach((y) => { for (let x = 11; x <= 30; x += 2.7) s += `<circle cx="${n(x)}" cy="${y}" r=".62" fill="#9c6128"/>`; });
    s += '<g fill="#b8732f" opacity=".55"><ellipse cx="14" cy="14.6" rx="1.6" ry=".9"/><ellipse cx="26.5" cy="20.6" rx="1.9" ry="1"/><ellipse cx="17.5" cy="27.8" rx="1.4" ry=".8"/><ellipse cx="29" cy="11.8" rx="1.1" ry=".7"/></g>';
    return s;
  }
  /** three matzot standing on y, fanned out behind one another */
  const matzot = (cx, y) => [[-15, -11], [15, 9], [0, -1]].map(([dx, a]) => `<g transform="translate(${cx + dx} ${y}) rotate(${a}) scale(1.62) translate(-20 -33)">${matzah()}</g>`).join('');

  /* ---------------- the Mimouna: the mufletot, the honey ---------------- */
  /** a tall stack of mufletot on a plate standing on y, honey pooled on top and running down */
  function mufletot(cx, y) {
    let s = `<ellipse cx="${cx}" cy="${y - 3.4}" rx="37" ry="4.8" fill="#f7f4ee" stroke="#8f9aac" stroke-width="1"/><ellipse cx="${cx}" cy="${y - 3.6}" rx="33" ry="3.6" fill="none" stroke="#3d6fb6" stroke-width="1.1"/>`;
    const J = [0, 1.2, -1, .8, -1.4, 1, -.6, 1.2, -.4, .6];
    let top = 0;
    J.forEach((j, i) => {
      const yb = y - 5 - i * 4.4;
      s += `<ellipse cx="${n(cx + j)}" cy="${n(yb - 1.7)}" rx="27" ry="5.2" fill="#d89a48" stroke="#a8692a" stroke-width=".8"/><ellipse cx="${n(cx + j)}" cy="${n(yb - 3.4)}" rx="26.4" ry="4.8" fill="#f3cf86"/>`;
      top = yb - 3.4;
    });
    const tx = cx + J[J.length - 1];
    s += `<g fill="#c98a3c" opacity=".7"><ellipse cx="${n(tx - 15)}" cy="${n(top + 1)}" rx="2.4" ry=".9"/><ellipse cx="${n(tx + 17)}" cy="${n(top - .6)}" rx="1.8" ry=".7"/></g>`;
    // the honey: a pool on top and three runs down the front, each with its drop
    const runs = [[-11, 14], [2, 24], [13, 9]];
    let d = `M${n(tx - 16)} ${n(top + .4)} Q${n(tx - 14)} ${n(top - 4.4)} ${n(tx)} ${n(top - 4.2)} Q${n(tx + 15)} ${n(top - 4)} ${n(tx + 17)} ${n(top + .6)} Q${n(tx + 17)} ${n(top + 3)} ${n(tx + 15)} ${n(top + 3.6)}`;
    runs.slice().reverse().forEach(([dx, len]) => { const x = tx + dx; d += ` L${n(x + 2)} ${n(top + 4.4)} V${n(top + 4.4 + len)} a2 2 0 0 1 -4 0 V${n(top + 4.6)}`; });
    d += ` Q${n(tx - 16)} ${n(top + 3.4)} ${n(tx - 16)} ${n(top + .4)} Z`;
    s += `<path d="${d}" fill="#f29c12" stroke="#c46f00" stroke-width=".8" stroke-linejoin="round"/>`;
    s += `<path d="M${n(tx - 9)} ${n(top - 1.6)} Q${n(tx - 3)} ${n(top - 3.4)} ${n(tx + 5)} ${n(top - 3)}" fill="none" stroke="#ffe08a" stroke-width="1.6" stroke-linecap="round"/>`;
    runs.forEach(([dx, len]) => { s += `<circle cx="${n(tx + dx - .7)}" cy="${n(top + 4.4 + len - .4)}" r=".8" fill="#ffd36b"/>`; });
    return s;
  }
  /** a honey jar standing on y, a wooden dipper in it */
  function jar(cx, y) {
    return `<path d="M${cx + 3} ${y - 40} L${cx + 13} ${y - 58}" stroke="#7a4f24" stroke-width="3.6" stroke-linecap="round"/><path d="M${cx + 3} ${y - 40} L${cx + 13} ${y - 58}" stroke="#b07c45" stroke-width="2" stroke-linecap="round"/>`
      + `<g transform="rotate(30 ${cx + 15} ${y - 62})"><rect x="${cx + 10.5}" y="${y - 69}" width="9" height="13" rx="4.5" fill="#c99152" stroke="#7a4f24" stroke-width=".9"/><path d="M${cx + 10.5} ${y - 65} h9 M${cx + 10.5} ${y - 61.6} h9" stroke="#8a5a2b" stroke-width="1"/></g>`
      + `<path d="M${cx + 16.5} ${y - 57} q.6 4 -.4 6.6 a1.4 1.4 0 0 0 2.2 .4 q.6 -3.2 .2 -6.8 z" fill="#f29c12"/>`
      + `<path d="M${cx - 11} ${y} Q${cx - 15} ${y} ${cx - 15} ${y - 4} V${y - 26} Q${cx - 15} ${y - 32} ${cx - 10} ${y - 33} H${cx + 10} Q${cx + 15} ${y - 32} ${cx + 15} ${y - 26} V${y - 4} Q${cx + 15} ${y} ${cx + 11} ${y} Z" fill="#f2a01c" stroke="#b86a00" stroke-width="1"/>`
      + `<rect x="${cx - 11.5}" y="${y - 27}" width="3.4" height="20" rx="1.7" fill="#ffffff" opacity=".5"/><path d="M${cx - 15} ${y - 20} H${cx + 15}" stroke="#d9860c" stroke-width="1.2"/>`
      + `<rect x="${cx - 12}" y="${y - 39}" width="24" height="7" rx="2.6" fill="#d8432f" stroke="#9e2a1c" stroke-width="1"/><g fill="#ffffff" opacity=".85"><circle cx="${cx - 7}" cy="${y - 35.5}" r="1.1"/><circle cx="${cx}" cy="${y - 35.5}" r="1.1"/><circle cx="${cx + 7}" cy="${y - 35.5}" r="1.1"/></g>`;
  }
  // the Mimouna's sticker: three mufletot stacked, honey on top running over the edge
  // (h.die draws the edge once more under the sticker: the same shapes as the stack, in its own colours)
  const STACK_EDGE = '<path d="M5 19.8 a15 5.2 0 0 1 30 0 V28.5 a15 5.4 0 0 1 -30 0 Z" fill="#cf8d3a"/><path d="M24.2 23 V31.6 a1.8 1.8 0 0 0 3.6 0 V23 Z" fill="#f29c12"/>';
  function stack() {
    let s = '';
    for (let i = 0; i < 3; i++) {
      const y = 27 - i * 3.6;
      s += `<ellipse cx="20" cy="${n(y + 1.5)}" rx="15" ry="5.4" fill="#cf8d3a"/><ellipse cx="20" cy="${n(y)}" rx="15" ry="5.2" fill="#f2cc80"/><path d="M6 ${n(y + .6)} a14 4.6 0 0 0 28 0" fill="none" stroke="#e2ad5c" stroke-width=".8"/>`;
    }
    s += '<g fill="#c9883a" opacity=".6"><ellipse cx="11" cy="19" rx="1.5" ry=".6"/><ellipse cx="29.5" cy="18" rx="1.2" ry=".5"/><ellipse cx="15" cy="22.4" rx="1" ry=".4"/></g>';
    s += '<path d="M12.5 18.6 Q14 14.8 20.5 14.9 Q27.6 15.1 28.4 18.4 Q28.8 21 27.8 22 V31.6 a1.8 1.8 0 0 1 -3.6 0 V23.2 Q17 23.6 13.6 21.4 Q12.2 20.2 12.5 18.6 Z" fill="#f29c12"/>';
    s += '<path d="M15.4 17.8 Q17.6 16.3 21.4 16.5" fill="none" stroke="#ffe08a" stroke-width="1.3" stroke-linecap="round"/><circle cx="26.9" cy="29.6" r=".7" fill="#ffd36b"/>';
    return s;
  }

  /* ---------------- the motion ---------------- */
  const OUT = 'cubic-bezier(.23,1,.32,1)';
  const css = [
    // on open each flower closes a breath and opens wide, one after another (--pd), then rests open
    '.hol-play .pe-h,.hol-play .pe-in .pe-xh{animation:pe-bloom 1s both;animation-delay:calc(var(--pd,0s) + .15s - var(--hp,0s))}',
    '.hol-tap.pe-all .pe-h,.hol-tap.pe-all .pe-in .pe-xh{animation:pe-bloom 1s both;animation-delay:var(--pd,0s)}',
    `@keyframes pe-bloom{0%{transform:none;animation-timing-function:cubic-bezier(.45,0,.55,1)}20%{transform:scale(.46,.62) rotate(-16deg);animation-timing-function:${OUT}}64%{transform:scale(1.1) rotate(4deg);animation-timing-function:ease-in-out}100%{transform:none}}`,
    // a tap: the next place grows a stem and its flower opens on top (none there before: the rest pose)
    '.pe-x .pe-xs{transform:scaleY(0)}.pe-x .pe-xh{transform:scale(0)}.pe-x.pe-in .pe-xs,.pe-x.pe-in .pe-xh{transform:none}',
    '.hol-tap .pe-go .pe-xs{animation:pe-grow 1.1s both}.hol-tap .pe-go .pe-xh{animation:pe-pop 1.1s both}',
    `@keyframes pe-grow{0%{transform:scaleY(0);animation-timing-function:${OUT}}40%,100%{transform:none}}`,
    `@keyframes pe-pop{0%,28%{transform:scale(0);animation-timing-function:${OUT}}46%{transform:scale(.46,.62) rotate(-16deg);animation-timing-function:${OUT}}78%{transform:scale(1.1) rotate(4deg);animation-timing-function:ease-in-out}100%{transform:none}}`,
    // the seventh day by the sea: the sea opens from its middle line to both sides, a dry path between, and closes
    '.pe-path{opacity:0;transform:scaleX(0)}.pe-wl{transform-origin:100% 50%;transform:scaleX(0)}.pe-wr{transform-origin:0 50%;transform:scaleX(0)}',
    '.hol-play .pe-path{animation:pe-path 1.3s both;animation-delay:calc(.15s - var(--hp,0s))}',
    '.hol-play .pe-wl,.hol-play .pe-wr{animation:pe-wall 1.3s both;animation-delay:calc(.15s - var(--hp,0s))}',
    `@keyframes pe-path{0%{opacity:0;transform:scaleX(0);animation-timing-function:${OUT}}12%{opacity:1}34%,62%{opacity:1;transform:none;animation-timing-function:cubic-bezier(.55,0,.45,1)}100%{opacity:0;transform:scaleX(0)}}`,
    `@keyframes pe-wall{0%{transform:scaleX(0);animation-timing-function:${OUT}}34%,62%{transform:none;animation-timing-function:cubic-bezier(.55,0,.45,1)}100%{transform:scaleX(0)}}`,
  ].join('');

  /* ---------------- the sea parting (the seventh day, in the sky) ---------------- */
  // where the sea is open to see in each landscape by the sea (the middle of the parting, in the sky's units)
  const SEA = { sea: 70, carmel: 50, eilat: 86 };
  function parting(c) {
    const cx = c.X(SEA[c.kind]), y0 = c.HZ + 6, y1 = c.HZ + 50, top = 1.2, bw = 13, rise = 15, out = 13;
    const day = !c.night, sand = c.dark || !day ? A.mix('#d8b678', c.ink, day ? .35 : .6) : '#dcbc80';
    // the water heaped up: lighter than the sea where it stands up, its far side a little darker, white foam on top
    const face = A.mix(c.sky[2], '#ffffff', day ? (c.dark ? .1 : .3) : .08), back = A.mix(c.sky[2], c.ink, day ? .12 : .3);
    const foot = A.mix(c.sky[1], c.ink, day ? .3 : .5), foam = day ? '#ffffff' : '#cfe0ff';
    // the path: narrow at the horizon, wide at the shore
    const p = c.box('pe-path', cx - bw - 1, y0, 2 * bw + 2, y1 - y0);
    p.innerHTML = `<path d="M${n(cx - top)} ${y0 + .6} L${n(cx + top)} ${y0 + .6} L${n(cx + bw)} ${y1} L${n(cx - bw)} ${y1} Z" fill="${sand}"/>`
      + `<path d="M${n(cx - top * .4)} ${y0 + 3} L${n(cx + top * .4)} ${y0 + 3} L${n(cx + bw * .3)} ${y1} L${n(cx - bw * .3)} ${y1} Z" fill="#ffffff" opacity="${day ? .2 : .08}"/>`;
    // each wall of water, from the path's edge up to its crest and down again to the sea outside
    [-1, 1].forEach((sd) => {
      const X = (d) => n(cx + sd * d), w = bw + out + 2;
      const b = c.box(sd < 0 ? 'pe-wl' : 'pe-wr', sd < 0 ? cx - w : cx, y0 - 4, w, y1 - y0 + 4);
      b.innerHTML = `<path d="M${X(top + 1.4)} ${y0 - 2.2} L${X(bw + 4)} ${y1 - rise} L${X(bw + out)} ${y1} L${X(top + 3.4)} ${y0 + .6} Z" fill="${back}"/>`
        + `<path d="M${X(top)} ${y0 + .6} L${X(bw)} ${y1} L${X(bw + 4)} ${y1 - rise} L${X(top + 1.4)} ${y0 - 2.2} Z" fill="${face}"/>`
        + `<path d="M${X(top)} ${y0 + .6} L${X(bw)} ${y1} L${X(bw + 1.6)} ${y1} L${X(top + .5)} ${y0 + .6} Z" fill="${foot}" opacity=".6"/>`
        + `<path d="M${X(top + 1.4)} ${y0 - 2.2} L${X(bw + 4)} ${y1 - rise}" stroke="${foam}" stroke-width="2" stroke-linecap="round"/>`
        // the crest's lip curling over the path
        + `<path d="M${X(top + 3.2)} ${y0 + 3} q${n(-sd * 1.8)} .4 ${n(-sd * 1.4)} 2.6 M${X(bw * .5 + 4.4)} ${n(y0 + (y1 - rise - y0) * .5 + 1.2)} q${n(-sd * 2.4)} .6 ${n(-sd * 1.8)} 3.6 M${X(bw + 3.6)} ${y1 - rise + 1.2} q${n(-sd * 2.8)} .8 ${n(-sd * 2.1)} 4.2" fill="none" stroke="${foam}" stroke-width="1.2" stroke-linecap="round" opacity=".85"/>`;
    });
  }
  /** the user's place is by the sea (the seventh day's flowers leave the sea's corner free there) */
  function bySea() {
    try { const S = root.Sky, p = (S.prefs() || {}).place || S.TLV; return !!SEA[S.placeKind(p.name, p.lon)]; } catch (e) { return false; }
  }

  /* ---------------- on the edge ---------------- */
  // the flowers along the edge: [x, height of the head over the edge, radius, kind, lean]; then the places a tap fills,
  // one by one. The seder and the Mimouna keep the middle for the cup and the matzot, the mufletot and the honey.
  const LAY = {
    days: {
      bed: [[52, 46, 11, 'y', -14], [62, 62, 12.5, 'r', 0], [72, 40, 10.5, 'y', 14], [172, 50, 11.5, 'r', -14], [182, 66, 12.5, 'y', 0], [192, 44, 11, 'r', 14], [282, 42, 10.5, 'y', -16], [292, 60, 12.5, 'r', -2], [302, 46, 11, 'y', 14]],
      clumps: [62, 182, 292],
      add: [[237, 28, 9.5, 'y', 2], [121, 30, 9.5, 'r', -2], [78, 20, 8.5, 'r', 6], [324, 24, 8.5, 'r', 0]],
    },
    seder: {
      bed: [[52, 46, 11, 'y', -14], [62, 62, 12.5, 'r', 0], [72, 42, 10.5, 'y', 14], [304, 56, 12, 'r', -10], [314, 40, 10.5, 'y', 8]],
      clumps: [62, 309],
      add: [[120, 30, 9.5, 'r', 0], [78, 20, 8.5, 'r', 6], [140, 22, 8.5, 'y', 0]],
    },
    mimouna: {
      bed: [[52, 46, 11, 'y', -14], [62, 62, 12.5, 'r', 0], [72, 42, 10.5, 'y', 14], [286, 50, 11, 'r', -12], [296, 62, 12.5, 'y', 0], [306, 42, 10.5, 'r', 14]],
      clumps: [62, 296],
      add: [[116, 28, 9.5, 'r', 0], [78, 20, 8.5, 'y', 6], [326, 22, 8, 'y', 0]],
    },
  };

  A.add('pesach', {
    css,
    sky(c) {
      // the seventh day by the sea: the sea parts on open
      if (c.look.part === 'seventh' && SEA[c.kind]) parting(c);
    },
    perch(look, h) {
      const F = 80, part = look.part, L = part === 'seder' ? LAY.seder : part === 'mimouna' ? LAY.mimouna : LAY.days;
      const keep = part === 'seventh' && bySea() ? (f) => f[0] > 104 : () => true;
      const bed = L.bed.filter(keep);
      let s = '';
      // the middle: the seder's matzot and Elijah's cup; the Mimouna's mufletot and the honey jar
      if (part === 'seder') s += matzot(240, F) + cup(184, F);
      if (part === 'mimouna') s += mufletot(176, F) + jar(234, F);
      bed.forEach(([x, hh, r, , lean]) => { s += stem(x, F, x + lean, F - hh, r, lean < 0 ? -1 : 1); });
      L.clumps.filter((x) => keep([x])).forEach((x) => { s += rosette(x, F) + tuft(x - 16, F) + tuft(x + 17, F); });
      let out = h.svg(s);
      // each head its own part (they open on open)
      bed.forEach(([x, hh, r, kind, lean]) => { out += h.part('pe-h', head(kind, x + lean, F - hh, r), `${h.origin(x + lean, F - hh)};--pd:${ripple(x + lean)}`); });
      // the places a tap fills: stem and head, each its own part, none there before
      L.add.forEach((f, i) => {
        if (!keep(f)) return;
        const [x, hh, r, kind, lean] = f, hx = x + lean, hy = F - hh;
        out += `<span class="hl pe-x${i < more ? ' pe-in' : ''}" data-i="${i}">`
          + `<span class="hl pe-xs" style="${h.origin(x, F)}"><svg viewBox="0 0 360 80" aria-hidden="true">${stem(x, F, hx, hy, r, i % 2 ? -1 : 1) + tuft(x, F)}</svg></span>`
          + `<span class="hl pe-xh" style="${h.origin(hx, hy)};--pd:${ripple(x)}"><svg viewBox="0 0 360 80" aria-hidden="true">${head(kind, hx, hy, r)}</svg></span></span>`;
      });
      return out;
    },
    tap(host) {
      // the flower that opened on the last tap stays open; the next place opens now (all open: they all open again)
      const xs = [...host.querySelectorAll('.pe-x')];
      xs.forEach((x) => { if (x.classList.contains('pe-go')) { x.classList.remove('pe-go'); x.classList.add('pe-in'); } });
      const nx = xs.find((x) => !x.classList.contains('pe-in'));
      host.classList.toggle('pe-all', !nx);
      if (nx) { nx.classList.add('pe-go'); more = Math.max(more, +nx.dataset.i + 1); }
    },
    sticker(look, h) {
      if (look.id === 'mimouna') return h.die(STACK_EDGE) + stack();
      return h.die(`<path d="${MATZAH_EDGE}" fill="#e9c27f"/>`) + matzah();
    },
    costume() {
      // a matzah in the right hand (it moves with the arm), the hand's thumb over its lower edge
      return { held: `<g transform="translate(115 39) rotate(-10) scale(.95) translate(-20 -20)">${matzah()}</g><circle cx="109.6" cy="53.4" r="3.8" fill="#e8990c"/>` };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
