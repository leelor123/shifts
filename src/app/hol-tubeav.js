/* ============================================================
 * hol-tubeav.js — Tu B'Av (HOLIDAY-THEMES-PLAN.md §16). Heart balloons in pairs float over the pay card's top edge (or
 * the sheet's), each pair's strings tied to it with a bow. In the sky a pink sunset: a soft pink glow over the horizon,
 * strongest in the golden hour and at dusk, faint by day; at night the full moon (the sky draws it: it is always full on
 * 15 Av) with a faint pink halo. On open small hearts rise from the bows; a tap sends up one more from its side.
 * Sticker: a heart. The coin: its own love face.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;

  const PINK = '#ff7fa8';
  // how much of the pink sunset each part of the day shows
  const GLOW = { night: 0, dusk: .5, golden: .6, dawn: .3, morning: .16, day: .14 };
  const NIGHT = '#0b1f4d';
  const FOOT = 80;

  const f1 = (v) => +v.toFixed(2);
  /** a heart around (x, y), r its half width */
  const heartPath = (x, y, r) => `M${f1(x)} ${f1(y + .92 * r)} C${f1(x - .28 * r)} ${f1(y + .7 * r)} ${f1(x - r)} ${f1(y + .22 * r)} ${f1(x - r)} ${f1(y - .3 * r)} C${f1(x - r)} ${f1(y - .78 * r)} ${f1(x - .48 * r)} ${f1(y - 1.02 * r)} ${f1(x)} ${f1(y - .52 * r)} C${f1(x + .48 * r)} ${f1(y - 1.02 * r)} ${f1(x + r)} ${f1(y - .78 * r)} ${f1(x + r)} ${f1(y - .3 * r)} C${f1(x + r)} ${f1(y + .22 * r)} ${f1(x + .28 * r)} ${f1(y + .7 * r)} ${f1(x)} ${f1(y + .92 * r)} Z`;
  /** a heart with its own darker edge and a shine */
  const heart = (x, y, r, fill, edge) => `<path d="${heartPath(x, y, r)}" fill="${fill}" stroke="${edge}" stroke-width="${f1(Math.max(.9, r * .07))}" stroke-linejoin="round"/>`
    + `<ellipse cx="${f1(x - .5 * r)}" cy="${f1(y - .42 * r)}" rx="${f1(.22 * r)}" ry="${f1(.14 * r)}" transform="rotate(-38 ${f1(x - .5 * r)} ${f1(y - .42 * r)})" fill="#ffffff" opacity=".7"/>`;

  // the balloons, in pairs whose strings are tied together on the edge with a bow: where each heart floats (its
  // middle), its half width, its colour and its darker edge, its tilt, and the bow its string goes to
  const BOWS = [76, 176, 278];
  const BALLOONS = [
    { x: 50, y: 34, r: 18, c: '#ff7aa2', e: '#d9497a', a: -12, to: 0 },
    { x: 101, y: 26, r: 22, c: '#e8336b', e: '#b71f50', a: 6, to: 0 },
    { x: 150, y: 40, r: 17, c: '#ffa3c0', e: '#e0789c', a: -8, to: 1 },
    { x: 201, y: 26, r: 25, c: '#ff4f86', e: '#cf2c62', a: 5, to: 1 },
    { x: 252, y: 38, r: 18, c: '#ff8fb1', e: '#dc6690', a: -7, to: 2 },
    { x: 303, y: 28, r: 22, c: '#d92a62', e: '#a8194a', a: 9, to: 2 },
  ];
  // the small hearts that rise from the bows: where they start, how far they go (up is negative), their size and
  // colour, their sway, when they start (s); o: on open, else the tap's on that side
  const RISE = [
    { x: 76, y: 70, dx: -4, dy: -60, r: 5, c: '#ff6b98', sw: 2.4, d: 0, o: 1 },
    { x: 176, y: 70, dx: 3, dy: -64, r: 6, c: '#ff4f86', sw: -2.6, d: .1, o: 1 },
    { x: 278, y: 70, dx: -3, dy: -60, r: 5, c: '#ff8fb1', sw: 2.2, d: .2, o: 1 },
    { x: 76, y: 70, dx: 3, dy: -62, r: 6, c: '#ff4f86', sw: -2.4, d: 0, o: 'side' },
    { x: 278, y: 70, dx: -3, dy: -62, r: 6, c: '#ff4f86', sw: 2.4, d: 0, o: 'house' },
  ];

  // each rising heart is a span that rises (fading in and out) around a span that sways; both fill the perch, so a
  // unit of the drawing is 1/360 of its width and 1/80 of its height
  const RISING = 'animation:ta-rise 1.15s cubic-bezier(.3,.55,.45,1) both';
  const SWAY = 'animation:ta-sway 1.15s ease-in-out both';
  const css = [
    '.ta-h{opacity:0;--ux:.27778%;--uy:1.25%}',
    `.hol-play .ta-o{${RISING};animation-delay:calc(var(--d,0s) + .15s - var(--hp,0s))}`,
    `.hol-play .ta-o .ta-s{${SWAY};animation-delay:calc(var(--d,0s) + .15s - var(--hp,0s))}`,
    ...['side', 'house'].map((z) => `.hol-tap[data-tap=${z}] .ta-${z}{${RISING};animation-delay:var(--d,0s)}.hol-tap[data-tap=${z}] .ta-${z} .ta-s{${SWAY};animation-delay:var(--d,0s)}`),
    '@keyframes ta-rise{0%{opacity:0;transform:none}18%{opacity:1}68%{opacity:1}100%{opacity:0;transform:translate(calc(var(--dx) * var(--ux)),calc(var(--dy) * var(--uy)))}}',
    '@keyframes ta-sway{0%{transform:none}35%{transform:translateX(calc(var(--sw) * var(--ux))) rotate(-9deg)}75%{transform:translateX(calc(var(--sw) * -.8 * var(--ux))) rotate(8deg)}100%{transform:none}}',
  ].join('');

  A.add('tubeav', {
    css,
    sky(c) {
      // the pink sunset: a glow over the horizon behind the land and the clouds (right after the sky's own drawing),
      // fainter on a grey day and in the dark theme
      const glow = (GLOW[c.phase] || 0) * (['cloudy', 'rain', 'storm', 'fog', 'snow'].includes(c.weather) ? .5 : 1) * (c.dark ? .7 : 1);
      if (glow) {
        const s = c.still(), host = s.parentNode;
        if (host.firstChild && host.firstChild !== s) host.insertBefore(s, host.firstChild.nextSibling);
        s.innerHTML = `<defs><linearGradient id="${c.id}tapk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${PINK}" stop-opacity="0"/>`
          + `<stop offset=".55" stop-color="${PINK}" stop-opacity="${f1(glow * .38)}"/><stop offset="1" stop-color="${PINK}" stop-opacity="${f1(glow)}"/></linearGradient></defs>`
          + `<rect x="0" y="${c.HZ - 170}" width="${c.W}" height="178" fill="url(#${c.id}tapk)"/><rect x="0" y="${c.HZ + 8}" width="${c.W}" height="${c.H - c.HZ}" fill="${PINK}" opacity="${f1(glow)}"/>`;
      }
      // the full moon's faint pink halo
      if (c.moon) {
        const [mx, my, R] = c.moon, s = c.still();
        s.innerHTML = `<defs><radialGradient id="${c.id}tamh"><stop offset="0" stop-color="${PINK}" stop-opacity="0"/><stop offset="${f1(R / 34)}" stop-color="${PINK}" stop-opacity="0"/>`
          + `<stop offset="${f1(R / 34 + .12)}" stop-color="${PINK}" stop-opacity="${c.dark ? .16 : .22}"/><stop offset="1" stop-color="${PINK}" stop-opacity="0"/></radialGradient></defs>`
          + `<circle cx="${f1(mx)}" cy="${f1(my)}" r="34" fill="url(#${c.id}tamh)"/>`;
      }
    },
    perch(look, h, o) {
      // the balloons: each string from the knot under its heart down to the edge, then the heart, tilted a little
      const night = o && o.night, string = night ? '#f2cbd9' : '#ffe6ee';
      let s = '';
      BALLOONS.forEach((b) => {
        const t = (b.a * Math.PI) / 180, tx = b.x - Math.sin(t) * b.r * .92, ty = b.y + Math.cos(t) * b.r * .92, to = BOWS[b.to];
        s += `<path d="M${f1(tx)} ${f1(ty + 2.6)} C${f1(tx)} ${f1(ty + 16)} ${f1(to + (tx - to) * .3)} ${FOOT - 12} ${to} ${FOOT - 3}" fill="none" stroke="${string}" stroke-width="1.3" stroke-linecap="round"/>`;
      });
      BALLOONS.forEach((b) => {
        const fill = night ? A.mix(b.c, NIGHT, .1) : b.c;
        s += `<g transform="rotate(${b.a} ${b.x} ${b.y})">${heart(b.x, b.y, b.r, fill, b.e)}`
          + `<path d="M${b.x - 2.4} ${f1(b.y + b.r * .92 + 3)} L${b.x} ${f1(b.y + b.r * .92 - .6)} L${b.x + 2.4} ${f1(b.y + b.r * .92 + 3)} Z" fill="${b.e}"/></g>`;
      });
      // the bows that tie each pair to the edge
      BOWS.forEach((x) => { s += `<path d="M${x} ${FOOT - 3} l-6.4 -4 q-1.2 4 0 8 z M${x} ${FOOT - 3} l6.4 -4 q1.2 4 0 8 z" fill="#ff4f86" stroke="#cf2c62" stroke-width=".9" stroke-linejoin="round"/><circle cx="${x}" cy="${FOOT - 3}" r="2" fill="#e8336b" stroke="#cf2c62" stroke-width=".8"/>`; });
      let m = h.svg(s);
      RISE.forEach((p) => {
        const cls = p.o === 1 ? 'ta-o' : 'ta-' + p.o;
        m += `<span class="hl ta-h ${cls}" style="--d:${p.d}s;--dx:${p.dx};--dy:${p.dy};--sw:${p.sw}"><span class="hl ta-s" style="${h.origin(p.x, p.y)}"><svg viewBox="0 0 360 80" aria-hidden="true">${heart(p.x, p.y, p.r, p.c, '#ffffff')}</svg></span></span>`;
      });
      return m;
    },
    // a tap sends a heart up on its own side
    perchZone: (fx) => (fx < .5 ? 'side' : 'house'),
    sticker(look, h) {
      // a plump heart, its shine
      const p = heartPath(20, 21, 15.5);
      return h.die(`<path d="${p}"/>`)
        + `<defs><linearGradient id="ta-stk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7aa2"/><stop offset="1" stop-color="#e3356b"/></linearGradient></defs>`
        + `<path d="${p}" fill="url(#ta-stk)"/><ellipse cx="12.6" cy="13.6" rx="3.6" ry="2.2" transform="rotate(-38 12.6 13.6)" fill="#ffd2df"/><circle cx="16.6" cy="11.2" r="1" fill="#ffd2df"/>`;
    },
    costume: () => ({ eyes: 'love', mouth: 'grin' }),
  });
})(typeof window !== 'undefined' ? window : globalThis);
