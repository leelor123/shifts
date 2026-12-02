/* ============================================================
 * hol-pesach.js — Pesach (HOLIDAY-THEMES-PLAN.md §7). Red and yellow spring flowers beside the house, in every part
 * of the holiday; on the seder night a cup of wine in the lit window (the moon is full by itself); on the seventh day,
 * in a town by the sea (sea, carmel, eilat), the sea parts to both sides for a moment on open; the Mimouna: a stack of
 * mufletot with honey in the window, and the sticker becomes one. On open the flowers open; a tap opens one more
 * flower (when the bed is full, they all open again). Sticker: a matzah. The coin holds a matzah (also on the Mimouna).
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const n = (v) => +v.toFixed(2);
  let more = 0; // flowers a tap has opened this session, kept for the next drawing

  /* ---------------- the flowers ---------------- */
  const RED = { pet: '#e3263c', edge: '#b5172c', hi: '#ff6a78', mid: '#2a1630' };
  const YEL = { pet: '#f7c51e', edge: '#dc9d0c', hi: '#ffe27a', mid: '#e07a12' };
  const LEAF = '#4aa152', STEM = '#3b8a43';
  /** each flower's turn in the opening, by where it stands: from the left, the last 0.3 s after the first */
  const ripple = (x, x0, x1) => (.3 * Math.max(0, Math.min(1, (x - x0) / (x1 - x0)))).toFixed(2) + 's';
  /** a flower seen from the front at x, y: a red anemone (six round petals, a dark heart) or a yellow chrysanthemum
   *  (a ring of thin petals around an orange heart) */
  function head(kind, x, y, r, k) {
    let s = '';
    if (kind === 'r') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * 360 - 90, t = (a * Math.PI) / 180;
        s += `<ellipse cx="${n(x + Math.cos(t) * r * .5)}" cy="${n(y + Math.sin(t) * r * .5)}" rx="${n(r * .44)}" ry="${n(r * .56)}" transform="rotate(${a + 90} ${n(x + Math.cos(t) * r * .5)} ${n(y + Math.sin(t) * r * .5)})" fill="${k.pet}" stroke="${k.edge}" stroke-width="${n(r * .07)}"/>`;
      }
      s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * .5)}" fill="${k.pet}"/>`;
      s += `<path d="M${n(x - r * .62)} ${n(y - r * .5)} q${n(r * .4)} ${n(-r * .42)} ${n(r * .9)} ${n(-r * .3)}" fill="none" stroke="${k.hi}" stroke-width="${n(r * .16)}" stroke-linecap="round" opacity=".75"/>`;
      if (r > 5) s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * .4)}" fill="#f6eef2"/>`;
      s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * .3)}" fill="${k.mid}"/>`;
    } else {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * 360, t = (a * Math.PI) / 180, px = x + Math.cos(t) * r * .56, py = y + Math.sin(t) * r * .56;
        s += `<ellipse cx="${n(px)}" cy="${n(py)}" rx="${n(r * .2)}" ry="${n(r * .46)}" transform="rotate(${a + 90} ${n(px)} ${n(py)})" fill="${i % 2 ? k.pet : k.hi}"/>`;
      }
      s += `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r * .38)}" fill="${k.mid}"/><circle cx="${n(x - r * .1)}" cy="${n(y - r * .12)}" r="${n(r * .14)}" fill="#ffb347" opacity=".8"/>`;
    }
    return s;
  }
  /** the stem from the ground (x, g) to the head, with a leaf */
  function stem(x, g, hx, hy, r, side, w, k) {
    const ly = g - (g - hy) * .42, lx = x + (hx - x) * .42;
    return `<path d="M${n(x)} ${n(g)} Q${n(x)} ${n((g + hy) / 2)} ${n(hx)} ${n(hy + r * .6)}" fill="none" stroke="${k.stem}" stroke-width="${n(w)}" stroke-linecap="round"/>`
      + `<path d="M${n(lx)} ${n(ly)} q${n(side * r * .7)} ${n(-r * .9)} ${n(side * r * 1.5)} ${n(-r * .7)} q${n(-side * r * .4)} ${n(r * .9)} ${n(-side * r * 1.5)} ${n(r * .7)} z" fill="${k.leaf}"/>`;
  }
  const tint = (k, to, t) => (t ? { pet: A.mix(k.pet, to, t), edge: A.mix(k.edge, to, t), hi: A.mix(k.hi, to, t), mid: A.mix(k.mid, to, t) } : k);

  // the bed beside the house: [x from the house's left wall, stem height, head radius, kind, lean]; then the places a
  // tap fills, one by one
  const BED = [[-15, 19, 5.4, 'r', 1.6], [-27, 13, 4.6, 'y', -1], [-39, 22, 5.3, 'r', -1.6], [-51, 15, 4.7, 'y', 1.2]];
  const ADD = [[-6, 11, 4.2, 'y', .6], [-33, 7.5, 4, 'r', 0], [-62, 17, 4.9, 'r', -1.4]];

  /* ---------------- what is in the window ---------------- */
  /** a glass of red wine standing on y (its foot), cx its middle, s its size (1: 12 units high) */
  function wine(cx, y, s) {
    const rim = y - 11 * s, bot = y - 3.6 * s, hw = 3.6 * s, wy = rim + 2.4 * s;
    return `<ellipse cx="${n(cx)}" cy="${n(y - .5 * s)}" rx="${n(3 * s)}" ry="${n(.8 * s)}" fill="#f4f6fa"/>`
      + `<rect x="${n(cx - .45 * s)}" y="${n(bot)}" width="${n(.9 * s)}" height="${n(3.4 * s)}" fill="#f4f6fa"/>`
      + `<path d="M${n(cx - hw)} ${n(rim)} C${n(cx - hw)} ${n(rim + 5 * s)} ${n(cx - 1.8 * s)} ${n(bot)} ${n(cx)} ${n(bot)} C${n(cx + 1.8 * s)} ${n(bot)} ${n(cx + hw)} ${n(rim + 5 * s)} ${n(cx + hw)} ${n(rim)} Z" fill="#ffffff" fill-opacity=".45" stroke="#ffffff" stroke-width="${n(.55 * s)}" stroke-linejoin="round"/>`
      + `<path d="M${n(cx - hw + .25 * s)} ${n(wy)} C${n(cx - hw + .4 * s)} ${n(rim + 5.4 * s)} ${n(cx - 1.6 * s)} ${n(bot - .3 * s)} ${n(cx)} ${n(bot - .3 * s)} C${n(cx + 1.6 * s)} ${n(bot - .3 * s)} ${n(cx + hw - .4 * s)} ${n(rim + 5.4 * s)} ${n(cx + hw - .25 * s)} ${n(wy)} Z" fill="#9b1236"/>`
      + `<ellipse cx="${n(cx)}" cy="${n(wy)}" rx="${n(hw - .25 * s)}" ry="${n(.75 * s)}" fill="#c8294c"/>`
      + `<path d="M${n(cx - hw + 1.1 * s)} ${n(rim + 1.2 * s)} q${n(-.2 * s)} ${n(2.4 * s)} ${n(.9 * s)} ${n(4 * s)}" fill="none" stroke="#ffffff" stroke-width="${n(.6 * s)}" stroke-linecap="round" opacity=".9"/>`;
  }
  /** a stack of mufletot on a plate with honey running down, standing on y, cx its middle, s its size (1: 14 wide) */
  function mufleta(cx, y, s) {
    let m = `<ellipse cx="${n(cx)}" cy="${n(y - .9 * s)}" rx="${n(7.6 * s)}" ry="${n(1.5 * s)}" fill="#f7f4ee"/><ellipse cx="${n(cx)}" cy="${n(y - 1.2 * s)}" rx="${n(5.6 * s)}" ry="${n(.9 * s)}" fill="#e4ddd2"/>`;
    for (let i = 0; i < 3; i++) {
      const yy = y - (2.4 + i * 1.5) * s;
      m += `<ellipse cx="${n(cx)}" cy="${n(yy + .55 * s)}" rx="${n(6 * s)}" ry="${n(1.55 * s)}" fill="#d4943f"/><ellipse cx="${n(cx)}" cy="${n(yy)}" rx="${n(6 * s)}" ry="${n(1.5 * s)}" fill="#f3cf86"/>`;
    }
    const top = y - 5.4 * s;
    m += `<ellipse cx="${n(cx - 2.6 * s)}" cy="${n(top - .2 * s)}" rx="${n(.9 * s)}" ry="${n(.35 * s)}" fill="#c98a3c" opacity=".7"/>`;
    // the honey: a pool on top, a run over the front edge with a drop
    m += `<path d="M${n(cx - 2.4 * s)} ${n(top)} q${n(2.4 * s)} ${n(-1.5 * s)} ${n(4.8 * s)} ${n(-.2 * s)} q${n(.2 * s)} ${n(.9 * s)} ${n(-.9 * s)} ${n(1.3 * s)} v${n(2.6 * s)} a${n(.75 * s)} ${n(.75 * s)} 0 0 1 ${n(-1.5 * s)} 0 v${n(-2.3 * s)} q${n(-1.8 * s)} ${n(.1 * s)} ${n(-2.4 * s)} ${n(-.8 * s)} z" fill="#f2a01c"/>`;
    m += `<ellipse cx="${n(cx + .3 * s)}" cy="${n(top - .45 * s)}" rx="${n(1.2 * s)}" ry="${n(.3 * s)}" fill="#ffd978"/>`;
    return m;
  }

  /* ---------------- the matzah (the sticker and the coin's) ---------------- */
  // in a 40 x 40 box: a slightly uneven square, browned ridges, rows of holes, a few toasted spots
  const MATZAH_EDGE = 'M7.4 8.6 Q13.5 6.9 20 7.7 T32.7 7.3 Q33.7 13.8 32.9 20 T33.3 32.5 Q26.2 33.7 20 32.7 T7.5 33.1 Q6.5 26.2 7.3 20 T7.4 8.6 Z';
  function matzah() {
    let s = `<path d="${MATZAH_EDGE}" fill="#e9c27f" stroke="#c99550" stroke-width=".9" stroke-linejoin="round"/>`;
    s += '<path d="M10 11 Q20 9.6 30.4 10.4 Q31.2 20 30.6 30.2 Q20 31.2 10.2 30.4 Q9.2 20 10 11 Z" fill="#f4d8a2"/>';
    [12.6, 18.2, 23.8, 29.2].forEach((y, i) => { s += `<path d="M8.6 ${y} q5.6 ${i % 2 ? .9 : -.9} 11.4 0 t11.6 0" fill="none" stroke="#c4863f" stroke-width="1.5" stroke-linecap="round" opacity=".62"/>`; });
    [15.4, 21, 26.5].forEach((y) => { for (let x = 11; x <= 30; x += 2.7) s += `<circle cx="${n(x)}" cy="${y}" r=".62" fill="#9c6128"/>`; });
    s += '<g fill="#b8732f" opacity=".55"><ellipse cx="14" cy="14.6" rx="1.6" ry=".9"/><ellipse cx="26.5" cy="20.6" rx="1.9" ry="1"/><ellipse cx="17.5" cy="27.8" rx="1.4" ry=".8"/><ellipse cx="29" cy="11.8" rx="1.1" ry=".7"/></g>';
    return s;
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
    // the honey
    s += '<path d="M12.5 18.6 Q14 14.8 20.5 14.9 Q27.6 15.1 28.4 18.4 Q28.8 21 27.8 22 V31.6 a1.8 1.8 0 0 1 -3.6 0 V23.2 Q17 23.6 13.6 21.4 Q12.2 20.2 12.5 18.6 Z" fill="#f29c12"/>';
    s += '<path d="M15.4 17.8 Q17.6 16.3 21.4 16.5" fill="none" stroke="#ffe08a" stroke-width="1.3" stroke-linecap="round"/><circle cx="26.9" cy="29.6" r=".7" fill="#ffd36b"/>';
    return s;
  }

  /* ---------------- the motion ---------------- */
  const OUT = 'cubic-bezier(.23,1,.32,1)';
  const css = [
    // on open each flower closes a breath and opens wide, one after another (--pd), then rests open
    `.hol-play .pe-h,.hol-play .pe-in .pe-xh{animation:pe-bloom 1s both;animation-delay:calc(var(--pd,0s) + .15s - var(--hp,0s))}`,
    '.hol-tap.pe-all .pe-h,.hol-tap.pe-all .pe-in .pe-xh{animation:pe-bloom 1s both;animation-delay:var(--pd,0s)}',
    `@keyframes pe-bloom{0%{transform:none;animation-timing-function:cubic-bezier(.45,0,.55,1)}20%{transform:scale(.46,.62) rotate(-16deg);animation-timing-function:${OUT}}64%{transform:scale(1.1) rotate(4deg);animation-timing-function:ease-in-out}100%{transform:none}}`,
    // a tap: the next place in the bed grows a stem and its flower opens on top (none there before: the rest pose)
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

  // where the sea is open to see in each landscape by the sea (the middle of the parting, in the drawing's units)
  const SEA = { sea: 70, carmel: 50, eilat: 86 };

  /** the sea parting: a dry path from the horizon to the shore, the water heaped on both sides (still until open) */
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

  /** a flower of the bed that a tap opens: a part with its stem and its head, each its own moving part */
  function addScene(c, i, f, ground, k) {
    const [dx, h, r, kind, lean] = f, x = c.house.x - c.house.w / 2 + dx, hx = x + lean, hy = ground - h;
    const L = Math.min(x, hx) - r - 3, T = hy - r - 1, W = Math.max(x, hx) + r + 3 - L, H = ground + 1 - T;
    const wrap = c.box('pe-x' + (i < more ? ' pe-in' : ''), L, T, W, H);
    wrap.parentNode.dataset.i = i;
    const s = c.box('pe-xs', L, T, W, H, `transform-origin:${n(((x - L) / W) * 100)}% ${n(((ground - T) / H) * 100)}%`, wrap);
    s.innerHTML = stem(x, ground, hx, hy, r, i % 2 ? 1 : -1, 1.3, k);
    const hd = c.box('pe-xh', L, T, W, H, `transform-origin:${n(((hx - L) / W) * 100)}% ${n(((hy - T) / H) * 100)}%;--pd:${ripple(dx, -62, -6)}`, wrap);
    hd.innerHTML = head(kind, hx, hy, r, kind === 'r' ? k.red : k.yel);
  }

  /* ---------------- the home screen's picture ---------------- */
  // [x, ground, stem height, radius, kind, lean] for each layout: the flowers alone; beside a window
  const HOME = {
    bed: { box: true, x0: 14, x1: 66, bed: [[25, 51, 21, 7.4, 'r', -2], [40, 51, 30, 7, 'y', 1], [55, 51, 23, 7.6, 'r', 2], [66, 51, 13, 5.8, 'y', 1.5]], add: [[14, 50.4, 11.4, 5.6, 'y', -1.5], [47, 50.4, 8.4, 5.2, 'r', 0], [33, 50.4, 7.4, 4.8, 'r', 0]] },
    win: { x0: 52, x1: 77, bed: [[59, 48.5, 20, 6.6, 'r', -1.5], [71, 48.5, 11, 6, 'y', 1.5]], add: [[52.5, 48.5, 7, 4.8, 'y', -.5], [77, 48.5, 24, 5.2, 'r', .5]] },
  };
  const KH = { red: RED, yel: YEL, stem: STEM, leaf: LEAF };
  function homeFlowers(h, L) {
    let s = '', st = '';
    L.bed.forEach(([x, g, sh, r, kind, lean], i) => { st += stem(x, g, x + lean, g - sh, r, i % 2 ? 1 : -1, 2, KH); });
    s += h.svg(st + (L.box ? '<path d="M7 50 H73 L70.2 57.6 Q69.8 58.8 68.5 58.8 H11.5 Q10.2 58.8 9.8 57.6 Z" fill="#ffffff" opacity=".92"/><path d="M9.6 53.6 H70.4" stroke="#e3e8f0" stroke-width="1.2"/>' : ''));
    L.bed.forEach(([x, g, sh, r, kind, lean], i) => { s += h.part('pe-h', head(kind, x + lean, g - sh, r, kind === 'r' ? RED : YEL), `${h.origin(x + lean, g - sh)};--pd:${ripple(x, L.x0, L.x1)}`); });
    L.add.forEach(([x, g, sh, r, kind, lean], i) => {
      const hx = x + lean, hy = g - sh;
      s += `<span class="hl pe-x${i < more ? ' pe-in' : ''}" data-i="${i}">`
        + `<span class="hl pe-xs" style="${h.origin(x, g)}"><svg viewBox="0 0 80 60" aria-hidden="true">${stem(x, g, hx, hy, r, i % 2 ? -1 : 1, 1.7, KH)}</svg></span>`
        + `<span class="hl pe-xh" style="${h.origin(hx, hy)};--pd:${ripple(x, L.x0, L.x1)}"><svg viewBox="0 0 80 60" aria-hidden="true">${head(kind, hx, hy, r, kind === 'r' ? RED : YEL)}</svg></span></span>`;
    });
    return s;
  }
  /** night in the user's place now (the Mimouna's window is lit at night, pale by day) */
  function nightNow() {
    try { const S = root.Sky, p = S.prefs().place; const ph = S.state(Date.now(), p && p.lat ? p : S.TLV).phase; return ph === 'night' || ph === 'dusk'; } catch (e) { return false; }
  }

  A.add('pesach', {
    css,
    scene(c) {
      const { look, house: hs } = c, w = hs.win, ground = hs.base, night = c.night;
      // the flowers keep their colours (they are the point), a little softer at night and in the dark theme
      const dim = night ? .24 : c.dark ? .12 : 0, to = night ? c.near : c.ink;
      const k = { red: tint(RED, to, dim), yel: tint(YEL, to, dim), stem: A.mix(STEM, to, dim + .05), leaf: A.mix(LEAF, to, dim) };
      const s = c.still();
      // in the window: the seder's cup of wine; the Mimouna's mufletot with honey
      if (look.part === 'seder') s.insertAdjacentHTML('beforeend', wine(w.x + w.w / 2, w.y + w.h - .4, .95));
      if (look.part === 'mimouna') s.insertAdjacentHTML('beforeend', mufleta(w.x + w.w / 2, w.y + w.h - .1, 1.15));
      // the bed beside the house: stems and leaves still, a tuft of grass at their feet, each head its own part
      const xl = hs.x - hs.w / 2;
      let st = '';
      // by the lake and in Eilat the land starts near the house: a little shore under the bed
      if (c.kind === 'lake' || c.kind === 'eilat') st += `<path d="M${n(xl - 76)} ${c.H} Q${n(xl - 72)} ${ground - 2.6} ${n(xl - 54)} ${ground - 2.6} H${n(xl + 4)} V${c.H} Z" fill="${c.near}"/>`;
      BED.forEach(([dx, h, r, kind, lean], i) => { st += stem(xl + dx, ground, xl + dx + lean, ground - h, r, i % 2 ? 1 : -1, 1.3, k); });
      st += `<path d="M${n(xl - 58)} ${ground + .4} q1 -3.4 2.2 -4.2 M${n(xl - 45)} ${ground + .4} q-.6 -3 .6 -4.6 M${n(xl - 33)} ${ground + .4} q.8 -2.6 2.4 -3.4 M${n(xl - 21)} ${ground + .4} q-.4 -3.2 .8 -4.4 M${n(xl - 9)} ${ground + .4} q.6 -2.4 2 -3" fill="none" stroke="${k.leaf}" stroke-width="1" stroke-linecap="round"/>`;
      s.insertAdjacentHTML('beforeend', st);
      BED.forEach(([dx, h, r, kind, lean], i) => {
        const hx = xl + dx + lean, hy = ground - h;
        const b = c.box('pe-h', hx - r - .8, hy - r - .8, 2 * r + 1.6, 2 * r + 1.6, `--pd:${ripple(dx, -62, -6)}`);
        b.innerHTML = head(kind, hx, hy, r, kind === 'r' ? k.red : k.yel);
      });
      ADD.forEach((f, i) => addScene(c, i, f, ground, k));
      // the seventh day by the sea: the sea parts on open
      if (look.part === 'seventh' && SEA[c.kind]) parting(c);
    },
    home(look, h) {
      if (look.part !== 'seder' && look.part !== 'mimouna') return homeFlowers(h, HOME.bed);
      // a window with the cup of wine or the mufletot, the flowers beside it
      const lit = look.part === 'seder' || nightNow();
      let s = h.svg(`<rect x="2" y="13" width="45" height="36" rx="6" fill="#ffffff" opacity=".92"/><rect x="5" y="16" width="39" height="30" rx="4" fill="${lit ? '#ffcf7a' : '#e8eef7'}"/>`
        + (lit ? '<rect x="5" y="16" width="39" height="30" rx="4" fill="#ffb347" opacity=".35"/>' : '')
        + (look.part === 'seder' ? wine(24.5, 44, 2.2) : mufleta(24.5, 44, 2.4))
        + '<rect x="0" y="48" width="80" height="4" rx="2" fill="#ffffff" opacity=".92"/>');
      return s + homeFlowers(h, HOME.win);
    },
    homeZone: (fx) => (fx < .7 ? 'house' : 'side'),
    tap(host) {
      // the flower that opened on the last tap stays open; the next place in the bed opens now (all open: they all
      // open again)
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
