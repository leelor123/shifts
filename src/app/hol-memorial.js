/* ============================================================
 * hol-memorial.js — the memorial days (HOLIDAY-THEMES-PLAN.md §8 Yom HaShoah, §9 Yom HaZikaron, §18 7 October, §21 the
 * state memorial day for the fallen of the Swords of Iron war). One drawing for all four: a memorial candle (a short
 * candle in a glass, as lit at home in Israel) burning in the house's window, day and night. The sky turns black and
 * white by itself (hol-base: .hol-mono); the flame and the light it casts in the window keep their warmth (.hol-keep).
 * The flame moves slowly all the time, and that is the only motion: nothing on open, nothing at a tap (the tap gives
 * the phone's buzz only), no sticker, no costume. Tisha B'Av (§15) is grey with no candle: it has no drawing here.
 * The candle is of one family with the siren screen's (holiday.js CANDLE): the same flame, wax and wick colours.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  // the candle's colours (the siren screen's wax, top and wick; the flame of the Hanukkah candles)
  const WAX = '#e9e6df', WAX_TOP = '#d6d1c6', WICK = '#3a3530', GLASS = '#cfd8de', RIM = '#f1f4f6';
  const FLAME = '#ffc93d', CORE = '#fff4cf', LIGHT = '#ffb347';
  const f = (v) => +v.toFixed(2);

  /** the memorial candle standing at (x, g): a glass filled with wax up to just under its lip, a highlight on the glass
   *  and the wick (the flame is drawn apart: it moves). s: its size (1: 14 wide, 15 tall). */
  function cup(x, g, s) {
    return `<rect x="${f(x - 7 * s)}" y="${f(g - 15 * s)}" width="${f(14 * s)}" height="${f(15 * s)}" rx="${f(2 * s)}" fill="${GLASS}" opacity=".5"/>`
      + `<rect x="${f(x - 5.6 * s)}" y="${f(g - 13.2 * s)}" width="${f(11.2 * s)}" height="${f(11.8 * s)}" rx="${f(1.4 * s)}" fill="${WAX}"/>`
      + `<ellipse cx="${f(x)}" cy="${f(g - 13.2 * s)}" rx="${f(5.6 * s)}" ry="${f(1.2 * s)}" fill="${WAX_TOP}"/>`
      + `<rect x="${f(x - 7.3 * s)}" y="${f(g - 15.5 * s)}" width="${f(14.6 * s)}" height="${f(1.1 * s)}" rx="${f(.55 * s)}" fill="${RIM}" opacity=".85"/>`
      + `<path d="M${f(x - 4.6 * s)} ${f(g - 10.6 * s)} V${f(g - 3.4 * s)}" stroke="#ffffff" stroke-width="${f(1.1 * s)}" stroke-linecap="round" opacity=".7"/>`
      + `<path d="M${f(x)} ${f(g - 13.2 * s)} v${f(-3.2 * s)}" stroke="${WICK}" stroke-width="${f(.9 * s)}" stroke-linecap="round"/>`;
  }
  /** where the flame stands on the candle at (x, g), just above the glass's lip, and its size */
  const flameAt = (g, s) => ({ base: g - 15.9 * s, w: 7 * s, h: 12.4 * s });
  // the flame: a drop with a light core (as the Hanukkah candles' and the siren screen's)
  const flame = (x, y, w, h) => `<path d="M${f(x)} ${f(y - h)} C${f(x + w * .62)} ${f(y - h * .45)} ${f(x + w * .5)} ${f(y)} ${f(x)} ${f(y)} C${f(x - w * .5)} ${f(y)} ${f(x - w * .62)} ${f(y - h * .45)} ${f(x)} ${f(y - h)} Z" fill="${FLAME}"/>`
    + `<path d="M${f(x)} ${f(y - h * .55)} C${f(x + w * .25)} ${f(y - h * .25)} ${f(x + w * .2)} ${f(y)} ${f(x)} ${f(y)} C${f(x - w * .2)} ${f(y)} ${f(x - w * .25)} ${f(y - h * .25)} ${f(x)} ${f(y - h * .55)} Z" fill="${CORE}"/>`;
  /** the candle's warm light on the dark window around it: a radial light over the window's rect */
  const light = (id, x, y, r, rx, ry, rw, rh, rr) => `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f(x)}" cy="${f(y)}" r="${f(r)}">`
    + `<stop offset="0" stop-color="${LIGHT}" stop-opacity=".62"/><stop offset=".45" stop-color="${LIGHT}" stop-opacity=".24"/><stop offset="1" stop-color="${LIGHT}" stop-opacity="0"/></radialGradient></defs>`
    + `<rect x="${f(rx)}" y="${f(ry)}" width="${f(rw)}" height="${f(rh)}" rx="${f(rr)}" fill="url(#${id})"/>`;

  // the flame's slow life, all the time: a sway (5.2 s) and a breath (3.6 s), each a smooth sine through its rest pose
  // (none), so the two never repeat together. Its clock: the sky's (--sk0, two drawings of the sky move as one), or
  // the home picture's own (--ph, kept by the screen's redraw: going back to home never restarts it)
  const loop = (name, a, b) => `@keyframes ${name}{0%{transform:none;animation-timing-function:cubic-bezier(.61,1,.88,1)}25%{transform:${a};animation-timing-function:cubic-bezier(.37,0,.63,1)}75%{transform:${b};animation-timing-function:cubic-bezier(.12,0,.39,0)}100%{transform:none}}`;
  const css = [
    '.mm-fl{animation:mm-sway 5.2s linear infinite;animation-delay:var(--ph,var(--sk0,0s))}',
    '.mm-fl2{animation:mm-breathe 3.6s linear infinite;animation-delay:var(--ph,var(--sk0,0s))}',
    loop('mm-sway', 'rotate(-5deg)', 'rotate(5deg)'),
    loop('mm-breathe', 'scale(.92,1.1)', 'scale(1.06,.93)'),
  ].join('');

  const art = {
    css,
    scene(c) {
      const w = c.house.win, x = w.x + w.w / 2, g = w.y + w.h - .4, s = .43, fl = flameAt(g, s);
      // the window dark inside (a lit candle shows in a dim room), the candle on its sill
      const room = c.mix(c.near, '#000000', c.night ? .45 : .3);
      const st = c.still();
      st.innerHTML = `<rect x="${f(w.x)}" y="${f(w.y)}" width="${f(w.w)}" height="${f(w.h)}" rx="1.4" fill="${room}"/>` + cup(x, g, s);
      // its warm light in the window (still), then the flame (moving): both keep their colour in the grey sky
      const gl = c.box('mm-gl hol-keep', w.x, w.y, w.w, w.h);
      gl.innerHTML = light(c.id + 'mml', x, fl.base - fl.h * .4, 13, w.x, w.y, w.w, w.h, 1.4);
      const bx = x - fl.w * .7, by = fl.base - fl.h * 1.12, bw = fl.w * 1.4, bh = fl.h * 1.2;
      const org = `transform-origin:50% ${f(((fl.base - by) / bh) * 100)}%`;
      const outer = c.box('mm-fl hol-keep', bx, by, bw, bh, org);
      const inner = c.box('mm-fl2', bx, by, bw, bh, org, outer);
      inner.innerHTML = flame(x, fl.base, fl.w, fl.h);
    },
    home(look, h) {
      // the window with the candle lit in it, calm, a soft white frame and sill
      const x = 40, g = 46.5, s = 1.1, fl = flameAt(g, s);
      const ph = Math.round(typeof performance !== 'undefined' && performance.now ? performance.now() : 0);
      return h.svg('<rect x="17" y="6" width="46" height="44" rx="6" fill="#ffffff" opacity=".92"/><rect x="20" y="9" width="40" height="38" rx="4" fill="#2e2f33"/>'
        + cup(x, g, s) + '<rect x="14" y="48" width="52" height="4" rx="2" fill="#ffffff" opacity=".92"/>')
        + h.part('mm-gl hol-keep', light('mm-hl', x, fl.base - fl.h * .4, 24, 20, 9, 40, 38, 4))
        + `<span class="hl mm-fl hol-keep" style="${h.origin(x, fl.base)};--ph:-${ph}ms">${h.part('mm-fl2', flame(x, fl.base, fl.w, fl.h), h.origin(x, fl.base))}</span>`;
    },
  };
  // one candle for every memorial day (Tisha B'Av has none: no drawing, so nothing is drawn)
  ['shoah', 'zikaron', 'oct7', 'ironswords'].forEach((id) => A.add(id, art));
})(typeof window !== 'undefined' ? window : globalThis);
