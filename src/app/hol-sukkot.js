/* ============================================================
 * hol-sukkot.js — Sukkot and Simchat Torah (HOLIDAY-THEMES-PLAN.md §20). A sukkah beside the house: cloth walls, green
 * schach, colourful paper chains under it; at night it glows warm from inside. On open the chains sway in the wind,
 * and again on a tap. Simchat Torah (from the sunset before it): two Simchat Torah flags beside the sukkah, an apple
 * on each stick, their cloth caught by the same wind. Sticker: an etrog. The coin: holds a lulav.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  const mix = A.mix;
  const SHORE = { sea: 140, eilat: 220, lake: 236 }; // where the land begins in sky.js (left of it: water)
  const LINKS = ['#ef4f5f', '#f7c533', '#3ea8e5', '#55c46a', '#a979e6', '#f58a3a'];
  const DAY = { inside: '#d8c6a0', cloth: '#f8f2e4', fold: '#e4d8bd', band: '#4a86de', band2: '#e8505b', post: '#9a6a3a', sch: '#4aa35a', sch2: '#68be5f', schD: '#2f7a40', table: '#ffffff' };
  const LIT = { inside: '#ffcf7e', cloth: '#ffe7b4', fold: '#f6cf86', band: '#7b95d6', band2: '#ee7a6e', post: '#6b4422', sch: '#3e8a4c', sch2: '#58a858', schD: '#2a5e33', table: '#fff4d8' };

  /** the sukkah standing on (sx, g), scale s: the inside seen through its open front (a table in it), cloth walls on
   *  both sides, posts and a beam, the schach heaped on top with fronds hanging over. gid: ids for its light. */
  function sukkah(sx, g, s, k, lit, gid) {
    const hw = 17 * s, wh = 20 * s, top = g - wh, pw = 7 * s;
    let m = '';
    if (lit) {
      m += `<defs><radialGradient id="${gid}gl"><stop offset="0" stop-color="#ffd27a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>`
        + `<linearGradient id="${gid}in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe7ae"/><stop offset="1" stop-color="#ffb95c"/></linearGradient></defs>`
        + `<circle cx="${sx}" cy="${g - 11 * s}" r="${31 * s}" fill="url(#${gid}gl)"/>`;
    } else m += `<ellipse cx="${sx}" cy="${g + .5 * s}" rx="${hw + 3 * s}" ry="${1.6 * s}" fill="#000" opacity=".16"/>`;
    m += `<rect x="${sx - hw}" y="${top}" width="${2 * hw}" height="${wh}" fill="${lit ? `url(#${gid}in)` : k.inside}"/>`;
    // a table with a white cloth inside
    m += `<path d="M${sx - 4.2 * s} ${g - 6 * s} V${g} M${sx + 4.2 * s} ${g - 6 * s} V${g}" stroke="${k.post}" stroke-width="${s}" stroke-linecap="round"/>`
      + `<path d="M${sx - 6.5 * s} ${g - 7.6 * s} H${sx + 6.5 * s} V${g - 4.8 * s} Q${sx} ${g - 3.8 * s} ${sx - 6.5 * s} ${g - 4.8 * s} Z" fill="${k.table}"/>`;
    // the cloth walls, a fold and two coloured bands on each
    [sx - hw, sx + hw - pw].forEach((x, i) => {
      m += `<rect x="${x}" y="${top}" width="${pw}" height="${wh}" fill="${k.cloth}"/>`
        + `<rect x="${i ? x : x + pw - 1.1 * s}" y="${top}" width="${1.1 * s}" height="${wh}" fill="${k.fold}"/>`
        + `<rect x="${x}" y="${g - 6.4 * s}" width="${pw}" height="${1.3 * s}" fill="${k.band}"/><rect x="${x}" y="${g - 4.3 * s}" width="${pw}" height="${.7 * s}" fill="${k.band2}"/>`;
    });
    // the posts and the beam
    m += `<rect x="${sx - hw - .7 * s}" y="${top}" width="${1.6 * s}" height="${wh}" rx="${.4 * s}" fill="${k.post}"/><rect x="${sx + hw - .9 * s}" y="${top}" width="${1.6 * s}" height="${wh}" rx="${.4 * s}" fill="${k.post}"/>`
      + `<rect x="${sx - hw - 1.2 * s}" y="${top - .6 * s}" width="${2 * hw + 2.4 * s}" height="${1.8 * s}" rx="${.6 * s}" fill="${k.post}"/>`;
    // the schach: fronds hanging over the ends, a dark underside, round heaps of green
    const x0 = sx - hw - 2.5 * s, x1 = sx + hw + 2.5 * s, n = 9;
    m += `<path d="M${x0 + 2 * s} ${top - 2.4 * s} q${-3 * s} ${.6 * s} ${-4.6 * s} ${4.4 * s} q${2.6 * s} ${-1.4 * s} ${4.6 * s} ${-2.6 * s} Z M${x1 - 2 * s} ${top - 2.4 * s} q${3 * s} ${.6 * s} ${4.6 * s} ${4.4 * s} q${-2.6 * s} ${-1.4 * s} ${-4.6 * s} ${-2.6 * s} Z" fill="${k.sch}"/>`;
    m += `<rect x="${x0}" y="${top - 2.6 * s}" width="${x1 - x0}" height="${2.8 * s}" rx="${1.2 * s}" fill="${k.schD}"/>`;
    for (let i = 0; i < n; i++) {
      const x = x0 + 1.6 * s + i * (x1 - x0 - 3.2 * s) / (n - 1), y = top - 3.2 * s - (i % 2) * .9 * s;
      m += `<circle cx="${x}" cy="${y}" r="${2.5 * s}" fill="${i % 2 ? k.sch : k.sch2}"/>`;
    }
    for (let i = 0; i < n - 1; i++) {
      const x = x0 + 3.2 * s + i * (x1 - x0 - 6.4 * s) / (n - 2);
      m += `<path d="M${x - .9 * s} ${top - .4 * s} L${x + (i % 2 ? .5 : -.5) * s} ${top + (1.6 + (i % 3) * .5) * s} L${x + .9 * s} ${top - .4 * s} Z" fill="${k.schD}"/>`;
    }
    return m;
  }

  /** a paper chain hanging from (x0, y) to (x1, y), sagging `sag`: links one way and the other along its curve */
  function chain(x0, x1, y, sag, s, from, dim, ink) {
    const cx = (x0 + x1) / 2, cy = y + 2 * sag, n = Math.max(5, Math.round((x1 - x0) / (2.1 * s)));
    let m = '';
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      const x = u * u * x0 + 2 * u * t * cx + t * t * x1, yy = u * u * y + 2 * u * t * cy + t * t * y;
      const a = Math.atan2(2 * u * (cy - y) + 2 * t * (y - cy), 2 * u * (cx - x0) + 2 * t * (x1 - cx)) * 57.3;
      const col = dim ? mix(LINKS[(i + from) % 6], ink, dim) : LINKS[(i + from) % 6];
      m += i % 2
        ? `<ellipse cx="${x.toFixed(2)}" cy="${yy.toFixed(2)}" rx="${1.15 * s}" ry="${.36 * s}" transform="rotate(${a.toFixed(1)} ${x.toFixed(2)} ${yy.toFixed(2)})" fill="${col}"/>`
        : `<ellipse cx="${x.toFixed(2)}" cy="${yy.toFixed(2)}" rx="${1.1 * s}" ry="${.78 * s}" transform="rotate(${a.toFixed(1)} ${x.toFixed(2)} ${yy.toFixed(2)})" fill="none" stroke="${col}" stroke-width="${.5 * s}"/>`;
    }
    return m;
  }

  /** a Simchat Torah flag: its stick from (bx, g) up to (tx, ty) with an apple on top; its cloth (drawn apart) */
  const stick = (bx, g, tx, ty, s) => `<path d="M${bx} ${g} L${tx} ${ty}" stroke="#a8743c" stroke-width="${.9 * s}" stroke-linecap="round"/>`
    + `<circle cx="${tx}" cy="${ty - 1.3 * s}" r="${1.6 * s}" fill="#d8303b"/><path d="M${tx} ${ty - 2.8 * s} l${.4 * s} ${-.9 * s}" stroke="#6b4422" stroke-width="${.4 * s}" stroke-linecap="round"/>`
    + `<ellipse cx="${tx - .55 * s}" cy="${ty - 1.75 * s}" rx="${.4 * s}" ry="${.28 * s}" fill="#ff9a9a"/>`;
  /** the cloth (x, y) w x h: white, thin blue lines at top and bottom, a Torah scroll in its blue mantle in the middle */
  function cloth(x, y, w, h, s, dim, ink) {
    const cx = x + w / 2, cy = y + h / 2 + .3 * s, d = (col) => (dim ? mix(col, ink, dim) : col);
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${.5 * s}" fill="${d('#ffffff')}"/>`
      + `<rect x="${x}" y="${y + .5 * s}" width="${w}" height="${.6 * s}" fill="${d('#3b78d8')}"/><rect x="${x}" y="${y + h - 1.1 * s}" width="${w}" height="${.6 * s}" fill="${d('#3b78d8')}"/>`
      + `<circle cx="${cx - .95 * s}" cy="${cy - 2.15 * s}" r="${.62 * s}" fill="${d('#e5a823')}"/><circle cx="${cx + .95 * s}" cy="${cy - 2.15 * s}" r="${.62 * s}" fill="${d('#e5a823')}"/>`
      + `<rect x="${cx - 1.75 * s}" y="${cy - 1.75 * s}" width="${3.5 * s}" height="${3.9 * s}" rx="${.8 * s}" fill="${d('#2d5bc2')}"/>`
      + `<rect x="${cx - 1.75 * s}" y="${cy - .35 * s}" width="${3.5 * s}" height="${.7 * s}" fill="${d('#f2c230')}"/>`;
  }

  // the chains' sway: the wind lifts and swings them, and they settle (two swags, a moment apart)
  const SW = 'animation:sk-sway 1.25s ease-in-out both', FL = 'animation:sk-flap 1.25s ease-in-out both';
  const css = [
    `.hol-play .sk-ch{${SW};animation-delay:calc(.15s + var(--sd,0s) - var(--hp,0s))}`,
    `.hol-tap .sk-ch{${SW};animation-delay:var(--sd,0s)}`,
    `.hol-play .sk-fl{${FL};animation-delay:calc(.15s + var(--sd,0s) - var(--hp,0s))}`,
    `.hol-tap .sk-fl{${FL};animation-delay:var(--sd,0s)}`,
    '@keyframes sk-sway{0%{transform:skewX(0deg) scaleY(1)}14%{transform:skewX(-14deg) scaleY(.62)}32%{transform:skewX(9deg) scaleY(1.08)}50%{transform:skewX(-6deg) scaleY(.82)}68%{transform:skewX(3deg) scaleY(1.03)}84%{transform:skewX(-1deg) scaleY(.96)}100%{transform:skewX(0deg) scaleY(1)}}',
    '@keyframes sk-flap{0%{transform:skewY(0deg) scaleX(1)}16%{transform:skewY(-10deg) scaleX(.84)}34%{transform:skewY(7deg) scaleX(.94)}52%{transform:skewY(-4deg) scaleX(.9)}70%{transform:skewY(2deg) scaleX(.98)}86%{transform:skewY(-.8deg) scaleX(.99)}100%{transform:skewY(0deg) scaleX(1)}}',
    // Simchat Torah lights the sukkah only after dark (the home picture follows the home sky's hour)
    '.home-sky[data-phase=night] ~ * .sk-dy,.home-sky[data-phase=dusk] ~ * .sk-dy{display:none}',
    '.home-sky:not([data-phase=night]):not([data-phase=dusk]) ~ * .sk-nt{display:none}',
  ].join('');

  A.add('sukkot', {
    css,
    // the house's window lights at night; on Simchat Torah's day (a part lit from the sunset before it) it rests
    lit: (look) => !!look.lit && look.part !== 'simchat',
    scene(c) {
      // beside the house; by the gulf and the lake (where the land is narrow) closer to it, so its posts and the
      // flags' sticks stand on the ground, not in the water
      const hs = c.house, g = hs.base, st = c.look.part === 'simchat', lit = hs.lit;
      const shore = SHORE[c.kind] != null ? c.X(SHORE[c.kind]) : -1e9;
      const sx = Math.min(hs.win.x - 20.5, Math.max(hs.x - hs.w / 2 - 26, shore + (st ? 28.5 : 18.5)));
      const sh = lit ? .35 : c.dark ? .12 : 0, dk = (o) => { const r = {}; for (const n in o) r[n] = sh ? mix(o[n], c.ink, n === 'cloth' || n === 'inside' || n === 'table' || n === 'fold' ? sh * .15 : sh) : o[n]; return r; };
      const k = dk(lit ? LIT : DAY);
      const s = c.still();
      s.innerHTML = sukkah(sx, g, 1, k, lit, c.id + 'sk');
      // the chains: two swags under the beam, each its own part that the wind moves
      const top = g - 20, y = top + 1.4, sag = 5, dim = c.night ? .12 : 0;
      [[sx - 15.8, sx, 0, '0s'], [sx, sx + 15.8, 3, '.09s']].forEach(([x0, x1, from, d]) => {
        const bh = sag + 4;
        c.box('sk-ch', x0 - 1.5, y - 1.5, x1 - x0 + 3, bh, `transform-origin:50% ${(1.5 / bh * 100).toFixed(1)}%;--sd:${d}`).innerHTML = chain(x0, x1, y, sag, 1, from, dim, c.ink);
      });
      // Simchat Torah: two flags beside the sukkah, a tall one and a small one, their cloth to the left of the stick
      if (st) {
        const f = c.still(), fd = c.night ? .2 : 0;
        [[sx - 21.5, sx - 22.5, g - 26, '.04s'], [sx - 27, sx - 28.6, g - 15, '.12s']].forEach(([bx, tx, ty, d]) => {
          f.insertAdjacentHTML('beforeend', stick(bx, g, tx, ty, 1));
          c.box('sk-fl', tx - 9.6, ty + .4, 9.6, 7, `transform-origin:100% 0%;--sd:${d}`).innerHTML = cloth(tx - 9.6, ty + .4, 9.6, 7, 1, fd, c.ink);
        });
      }
    },
    home(look, h) {
      const st = look.part === 'simchat', s = st ? 1.3 : 1.6, sx = st ? 31 : 40, g = 54;
      // by day, lit at night; Simchat Torah draws both and the home sky's hour shows one
      const day = `<svg viewBox="0 0 80 60" aria-hidden="true">${sukkah(sx, g, s, DAY, false, 'skh')}</svg>`;
      const nt = `<svg viewBox="0 0 80 60" aria-hidden="true">${sukkah(sx, g, s, LIT, true, 'skh')}</svg>`;
      let m = !look.lit ? day : st ? `<span class="hl sk-dy">${day}</span><span class="hl sk-nt">${nt}</span>` : nt;
      const top = g - 20 * s, y = top + 1.4 * s, sag = 5 * s, hw = 15.8 * s;
      m += h.part('sk-ch', chain(sx - hw, sx, y, sag, s, 0), `${h.origin(sx - hw / 2, y)};--sd:0s`);
      m += h.part('sk-ch', chain(sx, sx + hw, y, sag, s, 3), `${h.origin(sx + hw / 2, y)};--sd:.09s`);
      if (st) {
        const fs = 1.25, tx = 67.4, ty = 15;
        m += h.svg(stick(66, 55, tx, ty, fs));
        m += h.part('sk-fl', cloth(tx, ty + .5, 9.6 * fs, 7 * fs, fs), `${h.origin(tx, ty + .5)};--sd:.05s`);
      }
      return m;
    },
    homeZone: () => 'side',
    sticker(look, h) {
      // an etrog: a plump, bumpy yellow citron narrowing to its pitam, a green blush and a leaf at its stem; drawn
      // upright, then tilted so the pitam points up to the right
      const body = 'M20 7.2 C23.6 7.4 26.8 11.2 28.8 15.6 C31.2 20.8 31.8 26.6 29.2 30.8 C26.8 34.8 23 36.2 20 36.2 C17 36.2 13.2 34.8 10.8 30.8 C8.2 26.6 8.8 20.8 11.2 15.6 C13.2 11.2 16.4 7.4 20 7.2 Z';
      const leaf = 'M19.6 37 C15.4 40.6 10 40.4 7.6 37.6 C11.4 35 16 35 19.6 37 Z';
      const T = (inner) => `<g transform="rotate(35 20 21.5)">${inner}</g>`;
      let bumps = '';
      [[15, 17], [22.5, 14], [25.5, 21], [17.5, 24.5], [23.5, 28.5], [13.5, 29.5], [19.5, 31.8], [27.4, 26.2], [12.6, 22.6], [20.4, 19.6]].forEach(([x, y], i) => {
        bumps += `<circle cx="${x}" cy="${y}" r="${i % 3 ? .55 : .7}" fill="#d99c12" opacity=".6"/><circle cx="${x - .5}" cy="${y - .5}" r=".45" fill="#fff2a6" opacity=".8"/>`;
      });
      return h.die(T(`<path d="${body}"/><path d="${leaf}"/><path d="M19.2 7.6 V4.4 h1.6 V7.6 Z"/><circle cx="20" cy="4" r="1.4"/>`))
        + T(`<path d="${leaf}" fill="#4f9e3e"/><path d="M19 36.9 Q13.6 37 8.6 37.6" stroke="#3a7f2e" stroke-width=".6" fill="none"/>`
          + '<path d="M20 35.6 v2" stroke="#6b5a2a" stroke-width="1.6" stroke-linecap="round"/>'
          + `<path d="${body}" fill="#f6d32e"/>`
          + '<path d="M24.6 9.6 C29.6 13.6 32.4 24.4 29.2 30.8 C26.8 34.8 23 36.2 20 36.2 C24.8 33 28 26.4 27.6 19.6 C27.4 15.4 26.4 12.2 24.6 9.6 Z" fill="#e2a91a" opacity=".75"/>'
          + '<path d="M11.4 30.6 C13.4 34.2 17 36 20 36 C22.6 36 25.4 35 27.4 33 C22 34.4 15.8 33.6 11.4 30.6 Z" fill="#9fbf3a" opacity=".7"/>'
          + bumps
          + '<ellipse cx="15.6" cy="17.6" rx="2" ry="5.6" transform="rotate(18 15.6 17.6)" fill="#fff6c4" opacity=".8"/>'
          + '<path d="M19.3 7.8 V4.6 h1.4 V7.8 Z" fill="#b59a3a"/><circle cx="20" cy="4" r="1.15" fill="#8a6428"/>');
    },
    costume() {
      // a lulav upright in its hand: the palm frond's spine, willow leaves to the left, myrtle to the right, the
      // woven holder around their foot; the hand closes over it
      const x = 111;
      let myrtle = '';
      for (let i = 0; i < 5; i++) {
        const y = 54 - i * 6.2, sx = x + 3.2 + i * .25;
        myrtle += `<ellipse cx="${sx + 2.2}" cy="${y - 1}" rx="2.1" ry="1.15" transform="rotate(-30 ${sx + 2.2} ${y - 1})" fill="#2f7f45"/><ellipse cx="${sx - .2}" cy="${y - 2.6}" rx="1.15" ry="2" fill="#2f7f45"/>`;
      }
      return {
        held: `<path d="M${x + 2.4} 60 L${x + 4.4} 27" stroke="#2a6b3a" stroke-width="1" stroke-linecap="round"/>${myrtle}`
          + `<path d="M${x - 1} 60 C${x - 4} 48 ${x - 6.6} 40 ${x - 7.4} 30 C${x - 4.6} 38 ${x - 2.6} 46 ${x + .4} 58 Z" fill="#a3cf74"/>`
          + `<path d="M${x - .4} 60 C${x - 2.4} 50 ${x - 3.6} 42 ${x - 3.4} 33 C${x - 1.6} 41 ${x - .6} 50 ${x + .8} 59 Z" fill="#8fc062"/>`
          + `<path d="M${x - 2.2} 76 L${x - 2} 22 Q${x - .6} 8 ${x} 3 Q${x + .6} 8 ${x + 2} 22 L${x + 2.2} 76 Q${x} 77.6 ${x - 2.2} 76 Z" fill="#8cbf4b"/>`
          + `<path d="M${x} 74 V12" stroke="#6b9a34" stroke-width=".9" stroke-linecap="round"/><path d="M${x} 6.5 l-1.4 -2.6 M${x} 6.5 l1.4 -2.6" stroke="#8cbf4b" stroke-width="1" stroke-linecap="round"/>`
          + `<rect x="${x - 3.8}" y="60.5" width="8.4" height="7.4" rx="2" fill="#cdb065"/><path d="M${x - 3.8} 63 h8.4 M${x - 3.8} 65.5 h8.4" stroke="#a88a44" stroke-width=".7"/>`
          + '<path class="m-arm" d="M108.6 58.6 q1 -1 1.4 -2.6"/>',
      };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
