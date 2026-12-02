/* ============================================================
 * hol-atzmaut.js — Yom HaAtzmaut (HOLIDAY-THEMES-PLAN.md §10). Day and night, two strings of little flags of Israel
 * hang from the top corners of the sky, and the house flies a flag on its roof. On open, by day three small planes
 * cross the sky in formation (the flypast); at night three fireworks go up. A tap: by day the flags sway, at night one
 * more firework (they take turns). As the day comes in after Yom HaZikaron (holiday.js colorsBack: the grey goes,
 * then this drawing plays), the flags drop onto their strings one by one before the fireworks. Sticker: the flag of
 * Israel. The coin: waves a little flag.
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
  function little(a, b, h, white) {
    const p = (q, v) => `${n2(q[0])} ${n2(q[1] + v * h)}`;
    const quad = (v0, v1) => `M${p(a, v0)}L${p(b, v0)}L${p(b, v1)}L${p(a, v1)}Z`;
    return `<path d="${quad(0, 1)}" fill="${white}"/><path d="${quad(.094, .25)}${quad(.75, .906)}" fill="${BLUE}"/>`
      + star((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h / 2, h * .2, h * .065);
  }

  /** a string hanging from two points (a curve through cp), measured along its length */
  function string(p0, cp, p2) {
    const pts = [], len = [0];
    for (let i = 0; i <= 120; i++) { const t = i / 120, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, d = t * t; pts.push([a * p0[0] + b * cp[0] + d * p2[0], a * p0[1] + b * cp[1] + d * p2[1]]); }
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const at = (s) => { let i = 1; while (i < len.length - 1 && len[i] < s) i++; const k = (s - len[i - 1]) / (len[i] - len[i - 1] || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]; };
    return { pts, len, at, d: `M${n2(p0[0])} ${n2(p0[1])}Q${n2(cp[0])} ${n2(cp[1])} ${n2(p2[0])} ${n2(p2[1])}` };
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
    const at = [[0, 0], [10 * k, -7.5 * k], [10 * k, 7.5 * k]];
    let s = '';
    at.forEach(([dx, dy]) => { s += `<rect x="${n2(x + dx + 11 * k)}" y="${n2(y + dy - .9 * k)}" width="${n2(trail)}" height="${n2(1.8 * k)}" rx="${n2(.9 * k)}" fill="url(#${grad})"/>`; });
    at.forEach(([dx, dy]) => { s += `<path d="${JET}" transform="translate(${n2(x + dx)} ${n2(y + dy)}) scale(${k})" fill="#f6f8fc"/>`; });
    return s;
  }
  const trailGrad = (id) => `<linearGradient id="${id}"><stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>`;

  const css = [
    // by day the planes cross once, at night the fireworks go up: none of them is there at rest
    '.az-pl{opacity:0}',
    '.hol-play .az-pl{animation:az-fly 1.45s linear both;animation-delay:calc(var(--fd,0s) - var(--hp,0s))}',
    '.az-rk{opacity:0}',
    '.az-bu{opacity:0;transform:scale(.2)}',
    '.hol-play .az-rk{animation:az-rise .45s ease-out both;animation-delay:calc(var(--fd,0s) - var(--hp,0s))}',
    '.hol-play .az-bu{animation:az-burst .85s ease-out both;animation-delay:calc(var(--fd,0s) + .4s - var(--hp,0s))}',
    // a tap at night: the next firework in turn
    '.hol-tap .az-rk.az-on{animation:az-rise .45s ease-out both}',
    '.hol-tap .az-bu.az-on{animation:az-burst .85s ease-out .4s both}',
    // as the day comes in after Yom HaZikaron: the flags drop onto their strings one by one
    '.hol-play .az-in{animation:az-drop .55s ease-out both;animation-delay:calc(var(--dd,0s) - var(--hp,0s))}',
    // a tap by day: the flags sway along the strings, the flags on their poles flap
    '.hol-tap .az-fd{animation:az-sway 1.1s ease-in-out both;animation-delay:var(--wd,0s)}',
    '.hol-tap .az-ff{animation:az-flap 1.1s ease-in-out both}',
    '@keyframes az-fly{0%{opacity:0;transform:none}15%{opacity:1}85%{opacity:1}100%{opacity:0;transform:translateX(-100%)}}',
    '@keyframes az-rise{0%{opacity:0;transform:none}25%{opacity:1}80%{opacity:1}100%{opacity:0;transform:translateY(-100%)}}',
    '@keyframes az-burst{0%{opacity:0;transform:scale(.2)}15%{opacity:1}60%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.06) translateY(4%)}}',
    '@keyframes az-drop{0%{opacity:0;transform:scaleY(0)}30%{opacity:1}55%{transform:scaleY(1.08)}78%{transform:skewX(-5deg)}100%{transform:none}}',
    '@keyframes az-sway{0%,100%{transform:none}20%{transform:skewX(26deg) scaleY(.88)}45%{transform:skewX(-18deg) scaleY(.95)}68%{transform:skewX(10deg)}86%{transform:skewX(-4deg)}}',
    '@keyframes az-flap{0%,100%{transform:none}20%{transform:scaleX(.8) skewY(-9deg)}45%{transform:scaleX(1.03) skewY(7deg)}68%{transform:scaleX(.9) skewY(-4deg)}86%{transform:skewY(2deg)}}',
  ].join('');

  // the little flags on the strings: their width along the string, their height, the space between them
  const FW = 11, FH = 8.5, STEP = 16.2;

  /** the two strings of flags, hanging from the top corners (the middle is the logo's) */
  function bunting(c, day, back) {
    const { W } = c, s = c.still();
    const strs = [string([-26, -12], [52, 94], [130, -12]), string([W - 130, -12], [W - 52, 94], [W + 26, -12])];
    s.innerHTML = strs.map((t) => `<path d="${t.d}" fill="none" stroke="${c.night ? '#c6d0e6' : '#ffffff'}" stroke-width=".9" opacity=".85"/>`).join('');
    const flags = [];
    strs.forEach((t) => {
      // only where the string is clearly in the sky (it comes down from above the top edge)
      const seen = t.pts.map((p, i) => (p[1] >= 7 ? t.len[i] : null)).filter((v) => v != null);
      const sa = seen[0], sb = seen[seen.length - 1], n = Math.floor((sb - sa - FW) / STEP) + 1, off = (sb - sa - FW - (n - 1) * STEP) / 2;
      for (let k = 0; k < n; k++) { const m = sa + off + FW / 2 + k * STEP; flags.push([t.at(m - FW / 2), t.at(m + FW / 2)]); }
    });
    // right to left: the order they drop in, and the way a sway runs
    flags.sort((p, q) => q[0][0] - p[0][0]);
    const white = c.night ? '#eef2fa' : '#ffffff';
    flags.forEach(([a, b], i) => {
      const bx = Math.min(a[0], b[0]) - 3, by = Math.min(a[1], b[1]) - 1, bw = Math.max(a[0], b[0]) + 3 - bx, bh = Math.max(a[1], b[1]) + FH + 2 - by;
      const ox = ((a[0] + b[0]) / 2 - bx) / bw * 100, oy = ((a[1] + b[1]) / 2 - by) / bh * 100;
      const cls = 'az-f' + (day ? ' az-fd' : '') + (back ? ' az-in' : '');
      const box = c.box(cls, bx, by, bw, bh, `transform-origin:${n2(ox)}% ${n2(oy)}%;--wd:${(i * .035).toFixed(3)}s;--dd:${(i * .05).toFixed(2)}s`);
      box.innerHTML = little(a, b, FH, white);
    });
  }

  A.add('atzmaut', {
    css,
    scene(c) {
      const { look, W } = c, hs = c.house, day = !look.lit;
      // the colours coming back after Yom HaZikaron: the only drawing whose motion is set to begin seconds from now
      // (holiday.js colorsBack); there the flags drop onto their strings first
      const back = !!c.play && c.play - Date.now() > 1500;
      if (day) {
        // the flypast: three jets in a V from beyond the right edge to beyond the left, behind the strings of flags
        const x0 = W + 8, y0 = 30, D = W + 110;
        const pl = c.box('az-pl', x0 - D, y0 - 12, D, 24, '--fd:.05s');
        pl.innerHTML = `<defs>${trailGrad(c.id + 'azt')}</defs>` + formation(x0, y0, 1.1, 64, c.id + 'azt');
      } else {
        // three fireworks on the sides, clear of the moon, the strings and the words
        const m = c.moon;
        const spots = [[58, 100, 20], [W - 60, 88, 20], [W - 92, 120, 14], [94, 70, 14], [30, 122, 14], [W - 30, 118, 14]]
          .filter(([x, y, r]) => !m || Math.hypot(x - m[0], y - m[1]) > r + 30).slice(0, 3);
        spots.forEach(([x, y, r], i) => {
          const t0 = (back ? 1 : .05) + i * .14, rise = 46;
          const rk = c.box('az-fw az-rk', x - 2.5, y + 3, 5, rise, `--fd:${t0.toFixed(2)}s`);
          rk.innerHTML = rocket(x, y + 3 + rise - 1.5);
          rk.parentNode.dataset.n = i;
          const bu = c.box('az-fw az-bu', x - r - 3, y - r - 3, 2 * r + 6, 2 * r + 6, `--fd:${t0.toFixed(2)}s`);
          bu.innerHTML = burst(x, y, r, COL[i % COL.length]);
          bu.parentNode.dataset.n = i;
        });
      }
      bunting(c, day, back);
      // the house flies a flag from a short pole on its roof
      const px = hs.x, py = hs.base - hs.h + 1, st = c.still();
      st.innerHTML = `<path d="M${n2(px)} ${n2(py)}V${n2(py - 18)}" stroke="${A.mix(c.ink, '#ffffff', .6)}" stroke-width="1.3" stroke-linecap="round"/><circle cx="${n2(px)}" cy="${n2(py - 18.6)}" r="1.3" fill="#f2c94c"/>`;
      const fw = 14, fh = 10, fx = px - .6 - fw, fy = py - 17.4;
      const rf = c.box('az-rf' + (day ? ' az-ff' : ''), fx - 1, fy - 2.5, fw + 1.6, fh + 5, 'transform-origin:100% 50%');
      rf.innerHTML = waving(fx, fy, fw, fh, 1.3, true).cloth;
    },
    home(look, h) {
      const day = !look.lit;
      let s = '';
      if (day) s += h.part('az-pl', `<defs>${trailGrad('az-ht')}</defs>` + formation(80, 6.5, .62, 9, 'az-ht'), '--fd:.15s');
      else {
        // two fireworks behind the flag, at its top corners
        [[69, 15, 10.5, 1], [10, 11, 7, 2]].forEach(([x, y, r, ci], i) => {
          s += `<span class="hl az-fw az-bu" data-n="${i}" style="${h.origin(x, y)};--fd:${(i * .25 - .3).toFixed(2)}s"><svg viewBox="0 0 80 60" aria-hidden="true">${burst(x, y, r, COL[ci])}</svg></span>`;
        });
      }
      // a flag of Israel on its pole
      s += h.svg('<path d="M20 15V57" stroke="#eef1f6" stroke-width="2.2" stroke-linecap="round"/><circle cx="20" cy="13.4" r="2.5" fill="#f2c94c"/>');
      s += h.part('az-hf' + (day ? ' az-ff' : ''), waving(21.2, 15, 40, 29, 2.6, false, '#d3dae6').cloth, h.origin(21.2, 29.5));
      return s;
    },
    homeZone: () => 'house',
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
