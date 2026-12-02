/* ============================================================
 * hol-tubeav.js — Tu B'Av (HOLIDAY-THEMES-PLAN.md §16). A pink sunset: a soft pink glow over the horizon, strongest in
 * the golden hour and at dusk, faint by day; at night the full moon (the sky draws it: it is always full on 15 Av) with
 * a faint pink halo. On open small hearts rise from the house; a tap sends up one more. Sticker: a heart. The coin: its
 * own love face.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;

  const PINK = '#ff7fa8';
  // how much of the pink sunset each part of the day shows
  const GLOW = { night: 0, dusk: .5, golden: .6, dawn: .3, morning: .16, day: .14 };
  const COL = { heart: '#ff5c8d', deep: '#e83f74', shine: '#ffc2d4', soft: '#ff9dbb' };

  const f1 = (v) => +v.toFixed(2);
  /** a heart around (x, y), r its half width */
  const heartPath = (x, y, r) => `M${f1(x)} ${f1(y + .92 * r)} C${f1(x - .28 * r)} ${f1(y + .7 * r)} ${f1(x - r)} ${f1(y + .22 * r)} ${f1(x - r)} ${f1(y - .3 * r)} C${f1(x - r)} ${f1(y - .78 * r)} ${f1(x - .48 * r)} ${f1(y - 1.02 * r)} ${f1(x)} ${f1(y - .52 * r)} C${f1(x + .48 * r)} ${f1(y - 1.02 * r)} ${f1(x + r)} ${f1(y - .78 * r)} ${f1(x + r)} ${f1(y - .3 * r)} C${f1(x + r)} ${f1(y + .22 * r)} ${f1(x + .28 * r)} ${f1(y + .7 * r)} ${f1(x)} ${f1(y + .92 * r)} Z`;
  const heart = (x, y, r, k) => `<path d="${heartPath(x, y, r)}" fill="${k.heart}"/>`
    + `<ellipse cx="${f1(x - .5 * r)}" cy="${f1(y - .42 * r)}" rx="${f1(.22 * r)}" ry="${f1(.14 * r)}" transform="rotate(-38 ${f1(x - .5 * r)} ${f1(y - .42 * r)})" fill="${k.shine}"/>`;

  // the hearts that rise from the house: where they start (from its middle x and its foot), how far they go (up is
  // negative), their size, their sway, when they start (s); o: on open (else the tap's)
  const RISE = [
    { x: -8, y: -38, dx: 5, dy: -60, r: 3.6, sw: 2.2, d: 0, o: 1 },
    { x: 8, y: -46, dx: 9, dy: -66, r: 4.4, sw: -2.6, d: .08, o: 1 },
    { x: -2, y: -30, dx: 3, dy: -54, r: 3.1, sw: 2, d: .14, o: 1 },
    { x: 20, y: -34, dx: 11, dy: -58, r: 3.6, sw: -2.2, d: .2, o: 1 },
    { x: -4, y: -20, dx: 6, dy: -66, r: 4.6, sw: 2.4, d: 0, o: 0 },
  ];
  // the same on the home picture (its own 80 x 60)
  const HRISE = [
    { x: 22, y: 20, dx: -3, dy: -16, r: 3.2, sw: 1.6, d: 0, o: 1 },
    { x: 42, y: 15, dx: 2, dy: -15, r: 2.6, sw: -1.4, d: .1, o: 1 },
    { x: 61, y: 10, dx: 3, dy: -13, r: 2.8, sw: 1.4, d: .2, o: 1 },
    { x: 33, y: 22, dx: 1, dy: -19, r: 3.6, sw: -1.6, d: 0, o: 0 },
  ];

  // each rising heart is a div that rises and fades in and out, around a div that sways; their units are the
  // drawing's own (the sky's --sku pixels in the scene, the picture's 80 x 60 on the home screen)
  const RISING = 'animation:ta-rise 1.15s cubic-bezier(.3,.55,.45,1) both';
  const SWAY = 'animation:ta-sway 1.15s ease-in-out both';
  const css = [
    '.ta-h{opacity:0}',
    '.sky .ta-h{--ux:calc(var(--sku,1) * 1px);--uy:calc(var(--sku,1) * 1px)}',
    '.hol-home .ta-h{--ux:1.25%;--uy:1.6667%}',
    `.hol-play .ta-o{${RISING};animation-delay:calc(var(--d,0s) + .15s - var(--hp,0s))}`,
    `.hol-play .ta-o .ta-s{${SWAY};animation-delay:calc(var(--d,0s) + .15s - var(--hp,0s))}`,
    `.hol-tap .ta-x{${RISING};animation-delay:var(--d,0s)}`, `.hol-tap .ta-x .ta-s{${SWAY};animation-delay:var(--d,0s)}`,
    '@keyframes ta-rise{0%{opacity:0;transform:none}18%{opacity:1}68%{opacity:1}100%{opacity:0;transform:translate(calc(var(--dx) * var(--ux)),calc(var(--dy) * var(--uy)))}}',
    '@keyframes ta-sway{0%{transform:none}35%{transform:translateX(calc(var(--sw) * var(--ux))) rotate(-9deg)}75%{transform:translateX(calc(var(--sw) * -.8 * var(--ux))) rotate(8deg)}100%{transform:none}}',
  ].join('');
  const vars = (p) => `--d:${p.d}s;--dx:${p.dx};--dy:${p.dy};--sw:${p.sw}`;

  A.add('tubeav', {
    css,
    scene(c) {
      const hs = c.house;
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
      // the hearts that rise from the house: a div each (it rises), a div in it (it sways), the heart in the inner one
      const k = c.dark ? { heart: c.mix(COL.heart, c.sky[1], .12), shine: c.mix(COL.shine, c.sky[1], .12) } : COL;
      RISE.forEach((p, i) => {
        const x = hs.x + p.x, y = hs.base + p.y, b = p.r + 1;
        const out = c.box('ta-h ' + (p.o ? 'ta-o' : 'ta-x'), x - b, y - b, 2 * b, 2 * b, vars(p));
        const inn = c.box('ta-s', x - b, y - b, 2 * b, 2 * b, '', out);
        inn.innerHTML = heart(x, y, p.r, i % 2 ? { heart: k.heart, shine: k.shine } : { heart: c.mix(k.heart, '#ffffff', .18), shine: k.shine });
      });
    },
    home(look, h) {
      // two hearts leaning together
      let m = h.svg(`<path d="${heartPath(33, 35.6, 17)}" fill="${COL.deep}"/><path d="${heartPath(33, 34, 17)}" fill="${COL.heart}"/>`
        + `<ellipse cx="24.6" cy="26" rx="3.8" ry="2.4" transform="rotate(-38 24.6 26)" fill="${COL.shine}"/>`
        + `<g transform="rotate(14 56 24)"><path d="${heartPath(56, 24, 11.5)}" fill="#ffffff"/><path d="${heartPath(56, 24.4, 9.6)}" fill="${COL.soft}"/>`
        + `<ellipse cx="51.4" cy="20.6" rx="2.2" ry="1.4" transform="rotate(-38 51.4 20.6)" fill="#ffe1ea"/></g>`);
      HRISE.forEach((p) => {
        m += `<span class="hl ta-h ${p.o ? 'ta-o' : 'ta-x'}" style="${vars(p)}"><span class="hl ta-s" style="${h.origin(p.x, p.y)}"><svg viewBox="0 0 80 60" aria-hidden="true">${heart(p.x, p.y, p.r, { heart: '#ff7aa2', shine: COL.shine })}</svg></span></span>`;
      });
      return m;
    },
    homeZone: () => 'side',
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
