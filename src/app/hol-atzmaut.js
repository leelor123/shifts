/* ============================================================
 * hol-atzmaut.js — Yom HaAtzmaut (HOLIDAY-THEMES-PLAN.md §10). On the edge (the pay card's, the sheet's): three flags
 * of Israel on tall poles, and between them strings of little flags. On open, by day three small jets cross above the
 * flags in formation (the flypast); at night fireworks go up between the flags and in the sky. A tap: by day the flags
 * flap and the little ones sway, at night one more firework (they take turns). As the day comes in after Yom HaZikaron
 * (holiday.js colorsBack: the grey goes, then this plays), the big flags unfurl and the little ones drop onto their
 * strings one by one, then the fireworks. Sticker: the flag of Israel. The coin: waves a little flag.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const BLUE = '#0038b8';
  const n2 = (v) => +(+v).toFixed(2);
  let tapN = -1; // the firework a tap at night set off last (they take turns)

  /** the star of David: two triangles, outlined */
  const star = (cx, cy, R, sw) => {
    const a = R * .866, b = R / 2;
    return `<path d="M${n2(cx)} ${n2(cy - R)}L${n2(cx + a)} ${n2(cy + b)}L${n2(cx - a)} ${n2(cy + b)}ZM${n2(cx)} ${n2(cy + R)}L${n2(cx + a)} ${n2(cy - b)}L${n2(cx - a)} ${n2(cy - b)}Z" fill="none" stroke="${BLUE}" stroke-width="${n2(sw)}" stroke-linejoin="round"/>`;
  };

  /** a waving flag of Israel, w × h from (x, y); the side by its pole (the hoist) at the right when `right`; amp: how
   *  much it waves; edge: a thin outline (on a white ground). { out: its outline (a path), cloth: the markup } */
  function waving(x, y, w, h, amp, right, edge) {
    const N = 16;
    const wave = (u) => amp * Math.sin(u * Math.PI * 1.5) * (.3 + .7 * u);
    const pt = (u, v) => `${n2(right ? x + w - u * w : x + u * w)} ${n2(y + v * h + wave(u))}`;
    const run = (v, u0, u1) => { const p = []; for (let i = 0; i <= N; i++) p.push(pt(u0 + ((u1 - u0) * i) / N, v)); return p.join('L'); };
    const patch = (u0, u1, v0, v1) => `M${run(v0, u0, u1)}L${run(v1, u1, u0)}Z`;
    const out = patch(0, 1, 0, 1), mid = pt(.5, .5).split(' ').map(Number);
    const cloth = `<path d="${out}" fill="#ffffff"/>`
      // the fold turning away, a touch darker
      + `<path d="${patch(.48, .8, 0, 1)}" fill="#1b2d5c" opacity=".08"/>`
      + `<path d="${patch(0, 1, .094, .25)}${patch(0, 1, .75, .906)}" fill="${BLUE}"/>`
      + star(mid[0], mid[1], h * .19, h * .056)
      + (edge ? `<path d="${out}" fill="none" stroke="${edge}" stroke-width="${n2(h * .035)}" stroke-linejoin="round"/>` : '');
    return { out, cloth };
  }

  /** a little flag on the string: its top edge from A to B along the string, its sides hanging straight down */
  function little(a, b, h) {
    const p = (q, v) => `${n2(q[0])} ${n2(q[1] + v * h)}`;
    const quad = (v0, v1) => `M${p(a, v0)}L${p(b, v0)}L${p(b, v1)}L${p(a, v1)}Z`;
    return `<path d="${quad(0, 1)}" fill="#ffffff" stroke="#c5cedc" stroke-width=".5" stroke-linejoin="round"/><path d="${quad(.094, .25)}${quad(.75, .906)}" fill="${BLUE}"/>`
      + star((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h / 2, h * .2, h * .065);
  }

  /** a string hanging between two points (a curve through cp), measured along its length */
  function string(p0, cp, p2) {
    const pts = [], len = [0];
    for (let i = 0; i <= 120; i++) { const t = i / 120, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, d = t * t; pts.push([a * p0[0] + b * cp[0] + d * p2[0], a * p0[1] + b * cp[1] + d * p2[1]]); }
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const at = (s) => { let i = 1; while (i < len.length - 1 && len[i] < s) i++; const k = (s - len[i - 1]) / (len[i] - len[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; };
    return { len: len[len.length - 1], at, d: `M${n2(p0[0])} ${n2(p0[1])}Q${n2(cp[0])} ${n2(cp[1])} ${n2(p2[0])} ${n2(p2[1])}` };
  }

  /* ---------------- the fireworks ---------------- */
  const COL = [['#5fb2ff', '#dcefff'], ['#ffd44d', '#fff4c4'], ['#ff74ad', '#ffd9ea'], ['#6fe0a0', '#dcffea']];
  /** a burst of light: rays from its middle with bright tips, an inner ring of sparks */
  function burst(x, y, r, col) {
    let rays = '', tips = '';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + .2, cs = Math.cos(a), sn = Math.sin(a);
      rays += `M${n2(x + cs * r * .34)} ${n2(y + sn * r * .34)}L${n2(x + cs * r * .8)} ${n2(y + sn * r * .8)}`;
      tips += `<circle cx="${n2(x + cs * r)}" cy="${n2(y + sn * r)}" r="${n2(r * .078)}"/>`;
    }
    for (let i = 0; i < 7; i++) { const a = ((i + .5) / 7) * Math.PI * 2; tips += `<circle cx="${n2(x + Math.cos(a) * r * .56)}" cy="${n2(y + Math.sin(a) * r * .56)}" r="${n2(r * .06)}"/>`; }
    return `<path d="${rays}" stroke="${col[0]}" stroke-width="${n2(r * .085)}" stroke-linecap="round" fill="none"/><g fill="${col[1]}">${tips}</g>`
      + `<circle cx="${n2(x)}" cy="${n2(y)}" r="${n2(r * .12)}" fill="#ffffff" opacity=".85"/>`;
  }
  /** the rocket going up to its burst: a bright head and a short tail under it */
  const rocket = (x, y) => `<path d="M${n2(x)} ${n2(y + 1.2)}V${n2(y + 7)}" stroke="#ffd27a" stroke-width=".9" stroke-linecap="round" opacity=".55"/><circle cx="${n2(x)}" cy="${n2(y)}" r="1.1" fill="#fff3cf"/>`;

  /* ---------------- the flypast ---------------- */
  // a jet seen from below, its nose at (0, 0) pointing left, 12 long: the body, the wings and the tail swept back
  const JET = 'M0 0C.8-1 2.4-1.25 3.6-1.25H10.4L12-.7V.7L10.4 1.25H3.6C2.4 1.25.8 1 0 0Z'
    + 'M4.2-1.1L8.5-6.6H10L8.6-1.1ZM4.2 1.1L8.5 6.6H10L8.6 1.1Z'
    + 'M10.1-1L11.8-3.5H12.8L12.2-.8ZM10.1 1L11.8 3.5H12.8L12.2.8Z';
  /** three jets in a V, the lead's nose at (x, y), each with a white trail behind it */
  function formation(x, y, k, trail, grad) {
    const at = [[0, 0], [10 * k, -6 * k], [10 * k, 6 * k]];
    let s = '';
    at.forEach(([dx, dy]) => { s += `<rect x="${n2(x + dx + 11 * k)}" y="${n2(y + dy - .9 * k)}" width="${n2(trail)}" height="${n2(1.8 * k)}" rx="${n2(.9 * k)}" fill="url(#${grad})"/>`; });
    at.forEach(([dx, dy]) => { s += `<path d="${JET}" transform="translate(${n2(x + dx)} ${n2(y + dy)}) scale(${k})" fill="#f6f8fc" stroke="#9fb0c8" stroke-width="${n2(.5 / k)}" stroke-linejoin="round"/>`; });
    return s;
  }
  const trailGrad = (id) => `<linearGradient id="${id}"><stop offset="0" stop-color="#ffffff" stop-opacity=".9"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>`;

  /** The colours coming back after Yom HaZikaron (holiday.js colorsBack): the whole screen crossfading (vt-colors), or
   *  the first seconds of the day. There the flags unfurl before the fireworks. */
  const comingBack = (look) => {
    try { if (document.documentElement.classList.contains('vt-colors')) return true; } catch (e) { /* none */ }
    return !!look.after && Date.now() - look.start < 8000;
  };

  const css = [
    // by day the jets cross once, at night the fireworks go up: none of them is there at rest
    '.az-pp,.az-rk{opacity:0}',
    '.az-bu{opacity:0;transform:scale(.2)}',
    '.hol-play .az-pp{animation:az-fly 1.5s linear both;animation-delay:calc(var(--fd,0s) - var(--hp,0s))}',
    '.hol-play .az-rk{animation:az-rise .45s ease-out both;animation-delay:calc(var(--fd,0s) - var(--hp,0s))}',
    '.hol-play .az-bu{animation:az-burst .85s ease-out both;animation-delay:calc(var(--fd,0s) + .4s - var(--hp,0s))}',
    // a tap at night: the next firework in turn
    '.hol-tap .az-rk.az-on{animation:az-rise .45s ease-out both}',
    '.hol-tap .az-bu.az-on{animation:az-burst .85s ease-out .4s both}',
    // as the day comes in after Yom HaZikaron: the big flags unfurl, the little ones drop onto their strings
    '.hol-play .az-up{animation:az-unfurl .6s ease-out both;animation-delay:calc(var(--dd,0s) - var(--hp,0s))}',
    '.hol-play .az-in{animation:az-drop .55s ease-out both;animation-delay:calc(var(--dd,0s) - var(--hp,0s))}',
    // a tap by day: the big flags flap, the little ones sway along their strings
    '.hol-tap .az-ff{animation:az-flap 1.1s ease-in-out both;animation-delay:var(--wd,0s)}',
    '.hol-tap .az-fd{animation:az-sway 1.1s ease-in-out both;animation-delay:var(--wd,0s)}',
    '@keyframes az-fly{0%{opacity:0;transform:none}8%{opacity:1}92%{opacity:1}100%{opacity:0;transform:translateX(-128%)}}',
    '@keyframes az-rise{0%{opacity:0;transform:none}25%{opacity:1}80%{opacity:1}100%{opacity:0;transform:translateY(-100%)}}',
    '@keyframes az-burst{0%{opacity:0;transform:scale(.2)}15%{opacity:1}60%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.06) translateY(4%)}}',
    '@keyframes az-unfurl{0%{opacity:0;transform:scaleX(0)}20%{opacity:1}65%{transform:scaleX(1.06) skewY(-4deg)}100%{transform:none}}',
    '@keyframes az-drop{0%{opacity:0;transform:scaleY(0)}30%{opacity:1}55%{transform:scaleY(1.08)}78%{transform:skewX(-5deg)}100%{transform:none}}',
    '@keyframes az-flap{0%,100%{transform:none}20%{transform:scaleX(.86) skewY(-7deg)}45%{transform:scaleX(1.03) skewY(5deg)}68%{transform:scaleX(.93) skewY(-3deg)}86%{transform:skewY(1.5deg)}}',
    '@keyframes az-sway{0%,100%{transform:none}20%{transform:skewX(22deg) scaleY(.9)}45%{transform:skewX(-15deg) scaleY(.96)}68%{transform:skewX(8deg)}86%{transform:skewX(-3deg)}}',
  ].join('');

  /* ---------------- the edge ---------------- */
  // the three poles (feet on the edge at y 80, the card's round corners leave x 26..334), the big flags flying right
  // of them, the strings of little flags hung between the poles under the big flags
  const POLES = [30, 161, 292], TOP = 7, FLAG = [40, 29], STR = 45;
  const FW = 12.5, FH = 9.5, STEP = 18.5;
  // a part of the edge over a rect of it (its own drawing of that rect), so its motion is counted in its own box
  const span = (cls, [bx, by, bw, bh], inner, style, data) => `<span class="hl ${cls}"${data || ''} style="inset:auto;left:${n2((bx / 360) * 100)}%;top:${n2((by / 80) * 100)}%;width:${n2((bw / 360) * 100)}%;height:${n2((bh / 80) * 100)}%${style ? ';' + style : ''}"><svg viewBox="${n2(bx)} ${n2(by)} ${n2(bw)} ${n2(bh)}" preserveAspectRatio="none" aria-hidden="true">${inner}</svg></span>`;
  // the edge's fireworks: between the flags, over the strings [x, y, r, colour]
  const EDGE_FW = [[248, 17, 16, 1], [116, 21, 16, 2]];

  A.add('atzmaut', {
    css,
    sky(c) {
      // at night three more fireworks in the sky, on its sides, clear of the moon and the words
      const { look, W } = c;
      if (!look.lit) return;
      const back = !!c.play && c.play - Date.now() > 1500; // the colours coming back: set to begin seconds from now
      const m = c.moon;
      const spots = [[58, 92, 20], [W - 60, 80, 20], [W - 92, 124, 14], [94, 62, 14], [30, 128, 14], [W - 30, 120, 14]]
        .filter(([x, y, r]) => !m || Math.hypot(x - m[0], y - m[1]) > r + 30).slice(0, 3);
      spots.forEach(([x, y, r], i) => {
        const t0 = (back ? 1.3 : .2) + i * .16, rise = 46;
        c.box('az-rk', x - 2.5, y + 3, 5, rise, `--fd:${t0.toFixed(2)}s`).innerHTML = rocket(x, y + 3 + rise - 1.5);
        c.box('az-bu', x - r - 3, y - r - 3, 2 * r + 6, 2 * r + 6, `--fd:${t0.toFixed(2)}s`).innerHTML = burst(x, y, r, COL[i % COL.length]);
      });
    },
    perch(look, h) {
      const day = !look.lit, back = comingBack(look);
      let s = '';
      if (day) {
        // the flypast: three jets in a V from beyond the right edge to beyond the left, above the flags
        s += h.part('az-pp', `<defs>${trailGrad('az-pt')}</defs>` + formation(372, 4, .8, 46, 'az-pt'), '--fd:.05s');
      } else {
        // two fireworks between the flags, behind them; a tap sets off one of them, in turn
        EDGE_FW.forEach(([x, y, r, ci], i) => {
          const t0 = (back ? 1.15 : .05) + i * .18, rise = 44, dn = ` data-n="${i}"`;
          s += span('az-rk', [x - 2.5, y + 3, 5, rise], rocket(x, y + 3 + rise - 1.5), `--fd:${t0.toFixed(2)}s`, dn);
          s += span('az-bu', [x - r - 3, y - r - 3, 2 * r + 6, 2 * r + 6], burst(x, y, r, COL[ci]), `--fd:${t0.toFixed(2)}s`, dn);
        });
      }
      // the poles on their stands, outlined so they read on the sky, the card and the sheet; the strings between them
      let still = '';
      POLES.forEach((x) => {
        still += `<path d="M${x} ${TOP + 1}V78" stroke="#8a97ad" stroke-width="3.6" stroke-linecap="round"/><path d="M${x} ${TOP + 1}V78" stroke="#eef2f7" stroke-width="2.2" stroke-linecap="round"/>`
          + `<rect x="${x - 7}" y="75" width="14" height="5.5" rx="2.4" fill="#4f5d78"/><circle cx="${x}" cy="${TOP}" r="2.9" fill="#f2c94c" stroke="#c99a2a" stroke-width=".8"/>`;
      });
      const strs = [];
      for (let i = 0; i < POLES.length - 1; i++) {
        const x0 = POLES[i] + 1.5, x1 = POLES[i + 1] - 1.5;
        strs.push(string([x0, STR], [(x0 + x1) / 2, STR + 34], [x1, STR]));
      }
      still += strs.map((t) => `<path d="${t.d}" fill="none" stroke="#5d6b86" stroke-width="1.8" opacity=".55"/><path d="${t.d}" fill="none" stroke="#f1f4f9" stroke-width="1"/>`).join('');
      s += h.svg(still);
      // the little flags, right to left (the order they drop in and the way a sway runs)
      const flags = [];
      strs.forEach((t) => {
        const n = Math.floor((t.len - 8 - FW) / STEP) + 1, off = (t.len - FW - (n - 1) * STEP) / 2;
        for (let k = 0; k < n; k++) { const m = off + FW / 2 + k * STEP; flags.push([t.at(m - FW / 2), t.at(m + FW / 2)]); }
      });
      flags.sort((p, q) => q[0][0] - p[0][0]);
      flags.forEach(([a, b], i) => {
        const bx = Math.min(a[0], b[0]) - 3, by = Math.min(a[1], b[1]) - 1, bw = Math.max(a[0], b[0]) + 3 - bx, bh = Math.max(a[1], b[1]) + FH + 2 - by;
        const o = `transform-origin:${n2((((a[0] + b[0]) / 2 - bx) / bw) * 100)}% ${n2((((a[1] + b[1]) / 2 - by) / bh) * 100)}%`;
        s += span('az-f' + (day ? ' az-fd' : '') + (back ? ' az-in' : ''), [bx, by, bw, bh], little(a, b, FH), `${o};--wd:${(i * .035).toFixed(3)}s;--dd:${(.4 + i * .045).toFixed(3)}s`);
      });
      // the big flags at the poles' tops, flying right; right to left as they unfurl
      [...POLES].reverse().forEach((x, i) => {
        const fx = x + 1.2, fy = TOP + 2.6, [fw, fh] = FLAG;
        s += span('az-pf' + (day ? ' az-ff' : '') + (back ? ' az-up' : ''), [fx - 1, fy - 4, fw + 3, fh + 8], waving(fx, fy, fw, fh, 3, false, '#c5cedc').cloth,
          `transform-origin:0% 50%;--wd:${(i * .08).toFixed(2)}s;--dd:${(i * .1).toFixed(2)}s`);
      });
      return s;
    },
    perchZone: () => 'house',
    tap(host, look) {
      if (!look.lit) return;
      const n = host.querySelectorAll('.az-bu').length;
      if (!n) return;
      tapN = (tapN + 1) % n;
      host.querySelectorAll('.az-rk, .az-bu').forEach((e) => e.classList.toggle('az-on', +e.dataset.n === tapN));
    },
    sticker(look, h) {
      const fl = waving(4.5, 9.5, 31, 22.5, 2.3, false, '#c5cedc');
      return h.die(`<path d="${fl.out}" fill="#ffffff"/>`) + fl.cloth;
    },
    costume() {
      // a little flag on a stick in its right hand, flying over its shoulder; the fist closes over the stick
      const fl = waving(90, 17.5, 21, 15, 1.5, true, '#c5cedc');
      return {
        held: '<path d="M110.3 61.5L111.9 15.5" stroke="#9c6a3a" stroke-width="2.4" stroke-linecap="round"/><circle cx="112" cy="14.6" r="2.2" fill="#f2c94c"/>'
          + fl.cloth + '<circle cx="110" cy="56" r="3.6" fill="#e8990c"/>',
      };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
