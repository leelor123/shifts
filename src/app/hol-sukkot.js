/* ============================================================
 * hol-sukkot.js — Sukkot and Simchat Torah (HOLIDAY-THEMES-PLAN.md §20). On the pay card's edge (and the first
 * screens' sheet) stands the front of a sukkah: two posts at the card's corners, a beam, green schach heaped on it and
 * colourful paper chains hanging under it; on the edge between the posts a lulav and an etrog. At night it glows warm
 * from inside. On open the chains sway in the wind, and again on a tap. Simchat Torah (from the sunset before it): two
 * Simchat Torah flags stand in the sukkah instead, an apple on each stick, their cloth caught by the same wind.
 * Sticker: an etrog. The coin: holds a lulav.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const LINKS = ['#ef4f5f', '#f7c533', '#3ea8e5', '#55c46a', '#a979e6', '#f58a3a'];
  const DAY = { post: '#9a6a3a', postD: '#6e4824', sch: '#4aa35a', sch2: '#68be5f', schD: '#2f7a40' };
  const NIGHT = { post: '#6b4422', postD: '#4a2e16', sch: '#3e8a4c', sch2: '#58a858', schD: '#2a5e33' };

  /** a paper chain hanging from (x0, y) to (x1, y), sagging `sag`: links one way and the other along its curve */
  function chain(x0, x1, y, sag, s, from) {
    const cx = (x0 + x1) / 2, cy = y + 2 * sag, n = Math.max(5, Math.round((x1 - x0) / (2.1 * s)));
    let m = '';
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1, yy = u * u * y + 2 * u * t * cy + t * t * y;
      const a = Math.atan2(2 * u * (cy - y) + 2 * t * (y - cy), 2 * u * (cx - x0) + 2 * t * (x1 - cx)) * 57.3;
      const col = LINKS[(i + from) % 6], p = `cx="${x.toFixed(2)}" cy="${yy.toFixed(2)}" transform="rotate(${a.toFixed(1)} ${x.toFixed(2)} ${yy.toFixed(2)})"`;
      m += i % 2
        ? `<ellipse ${p} rx="${1.15 * s}" ry="${.36 * s}" fill="${col}"/>`
        : `<ellipse ${p} rx="${1.1 * s}" ry="${.78 * s}" fill="none" stroke="${col}" stroke-width="${.5 * s}"/>`;
    }
    return m;
  }

  /** a Simchat Torah flag: its stick from (bx, g) up to (tx, ty) with an apple on top; its cloth (drawn apart) */
  const stick = (bx, g, tx, ty, s) => `<path d="M${bx} ${g} L${tx} ${ty}" stroke="#a8743c" stroke-width="${.9 * s}" stroke-linecap="round"/>`
    + `<circle cx="${tx}" cy="${ty - 1.3 * s}" r="${1.6 * s}" fill="#d8303b"/><path d="M${tx} ${ty - 2.8 * s} l${.4 * s} ${-.9 * s}" stroke="#6b4422" stroke-width="${.4 * s}" stroke-linecap="round"/>`
    + `<ellipse cx="${tx - .55 * s}" cy="${ty - 1.75 * s}" rx="${.4 * s}" ry="${.28 * s}" fill="#ff9a9a"/>`;
  /** the cloth (x, y) w x h: white, thin blue lines at top and bottom, a Torah scroll in its blue mantle in the middle */
  function cloth(x, y, w, h, s) {
    const cx = x + w / 2, cy = y + h / 2 + .3 * s;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${.5 * s}" fill="#ffffff" stroke="#c9d3e3" stroke-width="${.25 * s}"/>`
      + `<rect x="${x}" y="${y + .5 * s}" width="${w}" height="${.6 * s}" fill="#3b78d8"/><rect x="${x}" y="${y + h - 1.1 * s}" width="${w}" height="${.6 * s}" fill="#3b78d8"/>`
      + `<circle cx="${cx - .95 * s}" cy="${cy - 2.15 * s}" r="${.62 * s}" fill="#e5a823"/><circle cx="${cx + .95 * s}" cy="${cy - 2.15 * s}" r="${.62 * s}" fill="#e5a823"/>`
      + `<rect x="${cx - 1.75 * s}" y="${cy - 1.75 * s}" width="${3.5 * s}" height="${3.9 * s}" rx="${.8 * s}" fill="#2d5bc2"/>`
      + `<rect x="${cx - 1.75 * s}" y="${cy - .35 * s}" width="${3.5 * s}" height="${.7 * s}" fill="#f2c230"/>`;
  }

  /** the lulav upright, in the coin's own units (its spine at x 111, its foot at y 77.6): the palm frond's spine,
   *  willow leaves to the left, myrtle to the right, the woven holder around their foot */
  function lulav() {
    const x = 111;
    let myrtle = '';
    for (let i = 0; i < 5; i++) {
      const y = 54 - i * 6.2, sx = x + 3.2 + i * .25;
      myrtle += `<ellipse cx="${sx + 2.2}" cy="${y - 1}" rx="2.1" ry="1.15" transform="rotate(-30 ${sx + 2.2} ${y - 1})" fill="#2f7f45"/><ellipse cx="${sx - .2}" cy="${y - 2.6}" rx="1.15" ry="2" fill="#2f7f45"/>`;
    }
    return `<path d="M${x + 2.4} 60 L${x + 4.4} 27" stroke="#2a6b3a" stroke-width="1" stroke-linecap="round"/>${myrtle}`
      + `<path d="M${x - 1} 60 C${x - 4} 48 ${x - 6.6} 40 ${x - 7.4} 30 C${x - 4.6} 38 ${x - 2.6} 46 ${x + .4} 58 Z" fill="#a3cf74"/>`
      + `<path d="M${x - .4} 60 C${x - 2.4} 50 ${x - 3.6} 42 ${x - 3.4} 33 C${x - 1.6} 41 ${x - .6} 50 ${x + .8} 59 Z" fill="#8fc062"/>`
      + `<path d="M${x - 2.2} 76 L${x - 2} 22 Q${x - .6} 8 ${x} 3 Q${x + .6} 8 ${x + 2} 22 L${x + 2.2} 76 Q${x} 77.6 ${x - 2.2} 76 Z" fill="#8cbf4b" stroke="#5f8f2c" stroke-width=".5"/>`
      + `<path d="M${x} 74 V12" stroke="#6b9a34" stroke-width=".9" stroke-linecap="round"/><path d="M${x} 6.5 l-1.4 -2.6 M${x} 6.5 l1.4 -2.6" stroke="#8cbf4b" stroke-width="1" stroke-linecap="round"/>`
      + `<rect x="${x - 3.8}" y="60.5" width="8.4" height="7.4" rx="2" fill="#cdb065"/><path d="M${x - 3.8} 63 h8.4 M${x - 3.8} 65.5 h8.4" stroke="#a88a44" stroke-width=".7"/>`;
  }

  // the etrog, upright in its own units (40 x 40): a plump, bumpy yellow citron narrowing to its pitam, a green blush at
  // its stem; the leaf apart
  const EB = 'M20 7.2 C23.6 7.4 26.8 11.2 28.8 15.6 C31.2 20.8 31.8 26.6 29.2 30.8 C26.8 34.8 23 36.2 20 36.2 C17 36.2 13.2 34.8 10.8 30.8 C8.2 26.6 8.8 20.8 11.2 15.6 C13.2 11.2 16.4 7.4 20 7.2 Z';
  const EL = 'M19.6 37 C15.4 40.6 10 40.4 7.6 37.6 C11.4 35 16 35 19.6 37 Z';
  const BUMPS = [[15, 17], [22.5, 14], [25.5, 21], [17.5, 24.5], [23.5, 28.5], [13.5, 29.5], [19.5, 31.8], [27.4, 26.2], [12.6, 22.6], [20.4, 19.6]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? .55 : .7}" fill="#d99c12" opacity=".6"/><circle cx="${x - .5}" cy="${y - .5}" r=".45" fill="#fff2a6" opacity=".8"/>`).join('');
  const ETROG = `<path d="${EL}" fill="#4f9e3e"/><path d="M19 36.9 Q13.6 37 8.6 37.6" stroke="#3a7f2e" stroke-width=".6" fill="none"/>`
    + '<path d="M20 35.6 v2" stroke="#6b5a2a" stroke-width="1.6" stroke-linecap="round"/>'
    + `<path d="${EB}" fill="#f6d32e" stroke="#d9a114" stroke-width=".5"/>`
    + '<path d="M24.6 9.6 C29.6 13.6 32.4 24.4 29.2 30.8 C26.8 34.8 23 36.2 20 36.2 C24.8 33 28 26.4 27.6 19.6 C27.4 15.4 26.4 12.2 24.6 9.6 Z" fill="#e2a91a" opacity=".75"/>'
    + '<path d="M11.4 30.6 C13.4 34.2 17 36 20 36 C22.6 36 25.4 35 27.4 33 C22 34.4 15.8 33.6 11.4 30.6 Z" fill="#9fbf3a" opacity=".7"/>'
    + BUMPS
    + '<ellipse cx="15.6" cy="17.6" rx="2" ry="5.6" transform="rotate(18 15.6 17.6)" fill="#fff6c4" opacity=".8"/>'
    + '<path d="M19.3 7.8 V4.6 h1.4 V7.8 Z" fill="#b59a3a"/><circle cx="20" cy="4" r="1.15" fill="#8a6428"/>';

  // the sukkah's front on the perch (360 x 80, the edge at 80): posts at 33 and 327, the beam at 19..25, the schach on
  // it, two swags of chains from the beam (40..180..320, sagging to 38)
  const BEAM = 19, CY = 27, SAG = 11;
  function front(k) {
    let m = `<rect x="30" y="${BEAM}" width="6.4" height="${80 - BEAM}" rx="1.6" fill="${k.post}" stroke="${k.postD}" stroke-width="1"/>`
      + `<rect x="323.6" y="${BEAM}" width="6.4" height="${80 - BEAM}" rx="1.6" fill="${k.post}" stroke="${k.postD}" stroke-width="1"/>`;
    // fronds hanging over both ends, a dark underside, the heaped green, fronds sticking up, leaf tips under the beam
    m += `<path d="M30 14 q-9 2 -12 16 q5 -6 13 -9 Z M330 14 q9 2 12 16 q-5 -6 -13 -9 Z" fill="${k.sch}"/>`;
    m += `<rect x="22" y="${BEAM - 4}" width="316" height="9" rx="4.5" fill="${k.schD}"/>`;
    for (let i = 0; i < 21; i++) {
      const x = 28 + i * 15.2, y = 12 + (i % 2 ? 2.6 : 0) - (i % 3 === 1 ? 1.4 : 0);
      m += `<circle cx="${x}" cy="${y}" r="${i % 2 ? 9 : 9.8}" fill="${i % 2 ? k.sch : k.sch2}"/>`;
    }
    for (let i = 0; i < 7; i++) {
      const x = 52 + i * 43, a = i % 2 ? 1 : -1;
      m += `<path d="M${x - 3} 8 q${a * 4} -7 ${a * 9} -8 q${-a * 3} 5 ${-a * 6} 9 Z" fill="${k.sch2}"/>`;
    }
    for (let i = 0; i < 12; i++) {
      const x = 46 + i * 24.5;
      m += `<path d="M${x - 3} ${BEAM + 4} L${x + (i % 2 ? 1.5 : -1.5)} ${BEAM + 9 + (i % 3) * 1.5} L${x + 3} ${BEAM + 4} Z" fill="${k.schD}"/>`;
    }
    // the beam, in front of the schach's foot
    m += `<rect x="25" y="${BEAM + 2}" width="310" height="5" rx="2.5" fill="${k.post}" stroke="${k.postD}" stroke-width="1"/>`;
    return m;
  }

  // the chains' sway: the wind lifts and swings them, and they settle (two swags, a moment apart); the flags' cloth
  // flaps in the same gust
  const SW = 'animation:sk-sway 1.25s ease-in-out both', FL = 'animation:sk-flap 1.25s ease-in-out both';
  const css = [
    `.hol-play .sk-ch{${SW};animation-delay:calc(.15s + var(--sd,0s) - var(--hp,0s))}`,
    `.hol-tap .sk-ch{${SW};animation-delay:var(--sd,0s)}`,
    `.hol-play .sk-fl{${FL};animation-delay:calc(.15s + var(--sd,0s) - var(--hp,0s))}`,
    `.hol-tap .sk-fl{${FL};animation-delay:var(--sd,0s)}`,
    '@keyframes sk-sway{0%{transform:skewX(0deg) scaleY(1)}14%{transform:skewX(-14deg) scaleY(.62)}32%{transform:skewX(9deg) scaleY(1.08)}50%{transform:skewX(-6deg) scaleY(.82)}68%{transform:skewX(3deg) scaleY(1.03)}84%{transform:skewX(-1deg) scaleY(.96)}100%{transform:skewX(0deg) scaleY(1)}}',
    '@keyframes sk-flap{0%{transform:skewY(0deg) scaleX(1)}16%{transform:skewY(-10deg) scaleX(.84)}34%{transform:skewY(7deg) scaleX(.94)}52%{transform:skewY(-4deg) scaleX(.9)}70%{transform:skewY(2deg) scaleX(.98)}86%{transform:skewY(-.8deg) scaleX(.99)}100%{transform:skewY(0deg) scaleX(1)}}',
  ].join('');

  A.add('sukkot', {
    css,
    perch(look, h, o) {
      const night = !!(o && o.night), st = look.part === 'simchat', k = night ? NIGHT : DAY;
      let s = '';
      // at night a warm light inside the sukkah, fading to nothing
      if (night) s += '<defs><radialGradient id="sk-pg"><stop offset="0" stop-color="#ffd98a" stop-opacity=".6"/><stop offset=".6" stop-color="#ffc95e" stop-opacity=".2"/><stop offset="1" stop-color="#ffc95e" stop-opacity="0"/></radialGradient></defs>'
        + '<ellipse cx="180" cy="54" rx="150" ry="42" fill="url(#sk-pg)"/>';
      if (st) {
        // two flags in the sukkah, leaning out, their cloth outward (drawn apart, it flaps)
        s += stick(163, 80, 154, 46, 2.8) + stick(197, 80, 206, 46, 2.8);
      } else {
        // the lulav and the etrog standing on the edge in the middle
        s += `<g transform="translate(${(174 - 111 * .72).toFixed(2)} ${(80 - 77.6 * .72).toFixed(2)}) scale(.72)">${lulav()}</g>`;
        s += `<g transform="translate(${(214 - 20 * 1.2).toFixed(2)} ${(66 - 21.5 * 1.2).toFixed(2)}) scale(1.2)"><g transform="rotate(72 20 21.5)">${ETROG}</g></g>`;
      }
      s += front(k);
      let out = h.svg(s);
      out += h.part('sk-ch', chain(40, 180, CY, SAG, 2.4, 0), `${h.origin(110, CY)};--sd:0s`);
      out += h.part('sk-ch', chain(180, 320, CY, SAG, 2.4, 3), `${h.origin(250, CY)};--sd:.09s`);
      if (st) {
        const fs = 2.8, w = 9.6 * fs, fh = 7 * fs;
        out += h.part('sk-fl', cloth(154 - w, 47, w, fh, fs), `${h.origin(154, 47)};--sd:.04s`);
        out += h.part('sk-fl', cloth(206, 47, w, fh, fs), `${h.origin(206, 47)};--sd:.12s`);
      }
      return out;
    },
    perchZone: () => 'side',
    sticker(look, h) {
      // an etrog, tilted so its pitam points up to the right, a leaf at its stem
      const T = (inner) => `<g transform="rotate(35 20 21.5)">${inner}</g>`;
      return h.die(T(`<path d="${EB}"/><path d="${EL}"/><path d="M19.2 7.6 V4.4 h1.6 V7.6 Z"/><circle cx="20" cy="4" r="1.4"/>`)) + T(ETROG);
    },
    costume() {
      // a lulav upright in its hand; the hand closes over it
      return { held: lulav() + '<path class="m-arm" d="M108.6 58.6 q1 -1 1.4 -2.6"/>' };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
