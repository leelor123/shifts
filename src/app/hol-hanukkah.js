/* ============================================================
 * hol-hanukkah.js — Hanukkah (HOLIDAY-THEMES-PLAN.md §1). By day an unlit menorah in the window and a blue-and-white
 * dreidel by the house; from the night's lighting (sunset; before Shabbat on Friday; when it goes out on Saturday) the
 * candles of the night burn, with the shamash, until morning. On open the dreidel spins and stops on פ; a tap on it
 * spins it again onto a letter of chance, a tap on the menorah makes the flames flicker a moment. Lit while the app is
 * open: the flames come one by one. Sticker: a sufganiya. The coin: wrapped in gold foil, a chocolate coin.
 * ============================================================ */
(function (root) {
  'use strict';
  const A = root.HolArt;
  if (!A) return;
  // i18n-keep-start the dreidel's letters
  const LETTERS = ['נ', 'ג', 'ה', 'פ'];
  // i18n-keep-end
  // the faces it shows while it spins: z (the letter it stood on), a, b, c, d, a, b, c, d (d: the one it stops on)
  const ROLES = ['z', 'a', 'b', 'c', 'd'];
  let last = 3, before = 3; // the letter it last stopped on (פ) and the one before it, kept for the next drawing
  const faces = (end, from) => [LETTERS[from], LETTERS[(end + 1) % 4], LETTERS[(end + 2) % 4], LETTERS[(end + 3) % 4], LETTERS[end]];
  const CANDLES = ['#3d7bd9', '#ffffff', '#f2c94c', '#3d7bd9', '#ffffff', '#f2c94c', '#3d7bd9', '#ffffff'];

  /** the menorah's holders around a middle x: the eight, right to left (the first night's candle is the rightmost) */
  const holders = (cx, gap) => [4, 3, 2, 1, -1, -2, -3, -4].map((i) => cx + i * gap - Math.sign(i) * gap * .5);

  /** the menorah as markup in any box: cx, the arm's y, the gap between candles, the candle's size, the colours */
  function menorah(o) {
    const { cx, y, gap, cw, ch, metal, n } = o, xs = holders(cx, gap), half = gap * 4.1, sh = ch * .8;
    let s = `<path d="M${cx - half} ${y} Q${cx - half} ${y + ch * .9} ${cx} ${y + ch * .9} Q${cx + half} ${y + ch * .9} ${cx + half} ${y}" fill="none" stroke="${metal}" stroke-width="${cw * .7}" stroke-linecap="round"/>`;
    s += `<path d="M${cx} ${y - sh} V${y + ch * 2.1} M${cx - gap * 1.6} ${y + ch * 2.1} H${cx + gap * 1.6}" stroke="${metal}" stroke-width="${cw * .9}" stroke-linecap="round" fill="none"/>`;
    s += `<path d="M${cx - half - cw} ${y} H${cx + half + cw}" stroke="${metal}" stroke-width="${cw * .8}" stroke-linecap="round"/>`;
    // the cups, the candles of the night (from the right), the shamash raised in the middle
    xs.forEach((x, i) => {
      s += `<rect x="${x - cw * .9}" y="${y - cw * .5}" width="${cw * 1.8}" height="${cw}" rx="${cw * .3}" fill="${metal}"/>`;
      if (i < n) s += `<rect x="${x - cw / 2}" y="${y - ch}" width="${cw}" height="${ch}" rx="${cw * .3}" fill="${CANDLES[i]}"/>`;
    });
    s += `<rect x="${cx - cw * .9}" y="${y - sh - cw * .5}" width="${cw * 1.8}" height="${cw}" rx="${cw * .3}" fill="${metal}"/>`;
    s += `<rect x="${cx - cw / 2}" y="${y - sh - ch}" width="${cw}" height="${ch}" rx="${cw * .3}" fill="#ffffff"/>`;
    return s;
  }
  /** where the flames stand: [x, y] of each lit candle's wick, the shamash first */
  const wicks = (o) => [[o.cx, o.y - o.ch * .8 - o.ch]].concat(holders(o.cx, o.gap).slice(0, o.n).map((x) => [x, o.y - o.ch]));
  const flame = (x, y, w, h) => `<path d="M${x} ${y - h} C${x + w * .62} ${y - h * .45} ${x + w * .5} ${y} ${x} ${y} C${x - w * .5} ${y} ${x - w * .62} ${y - h * .45} ${x} ${y - h} Z" fill="#ffc93d"/><path d="M${x} ${y - h * .55} C${x + w * .25} ${y - h * .25} ${x + w * .2} ${y} ${x} ${y} C${x - w * .2} ${y} ${x - w * .25} ${y - h * .25} ${x} ${y - h * .55} Z" fill="#fff4cf"/>`;

  /** the dreidel standing on its point at (x, ground): body, the handle, the face (its letter is drawn apart) */
  function dreidelBody(x, g, s) {
    const w = 6 * s, top = g - 21 * s, mid = g - 7 * s;
    return `<rect x="${x - s}" y="${top}" width="${2 * s}" height="${5 * s}" rx="${s}" fill="#e9eef7"/>`
      + `<path d="M${x - w} ${top + 4.5 * s} H${x + w} V${mid - 2 * s} L${x} ${g} L${x - w} ${mid - 2 * s} Z" fill="#2f6fd6" stroke="#1d4f9f" stroke-width="${.6 * s}" stroke-linejoin="round"/>`
      + `<path d="M${x - w} ${top + 4.5 * s} H${x - w * .45} V${mid - 2.4 * s} L${x} ${g} L${x - w} ${mid - 2 * s} Z" fill="#5d93ea"/>`;
  }
  const letter = (x, y, s, ch) => `<text x="${x}" y="${y}" font-size="${8.4 * s}" font-weight="700" text-anchor="middle" fill="#ffffff" font-family="Rubik, Arial, sans-serif">${ch}</text>`;

  // the letters' faces after a tap: the one it stops on last, the three before it in the round
  function setLetters(scope, end, from) {
    const f = faces(end, from);
    scope.querySelectorAll('.hk-l').forEach((n) => { const i = ROLES.indexOf(n.dataset.r); const t = n.querySelector('text'); if (t && i >= 0) t.textContent = f[i]; });
  }

  const SPIN = 'animation:hk-spin 1.25s linear both';
  const css = [
    '.hk-dr{transform-origin:50% 100%}',
    '.hk-lz,.hk-la,.hk-lb,.hk-lc{opacity:0}',
    // on open (from the moment it began, --hp), and once more on a tap on it
    `.hol-play .hk-dr{${SPIN};animation-delay:calc(.25s - var(--hp,0s))}`,
    ...ROLES.map((r) => `.hol-play .hk-l${r}{animation:hk-${r} 1.25s linear both;animation-delay:calc(.25s - var(--hp,0s))}`),
    `.hol-tap[data-tap=side] .hk-dr{${SPIN}}`,
    ...ROLES.map((r) => `.hol-tap[data-tap=side] .hk-l${r}{animation:hk-${r} 1.25s linear both}`),
    // the flames: a flicker on a tap on the menorah; one by one when lit before one's eyes
    '.hk-fl{transform-origin:50% 100%}',
    '.hol-tap[data-tap=house] .hk-fl{animation:hk-flick .7s ease-in-out both;animation-delay:var(--hd,0s)}',
    '.hol-live .hk-fl{animation:hk-ign .5s cubic-bezier(.23,1,.32,1) both;animation-delay:calc(var(--hd,0s) - var(--hl,0s))}',
    '@keyframes hk-flick{25%{transform:scale(.82,1.22)}50%{transform:scale(1.14,.84) rotate(7deg)}75%{transform:scale(.9,1.12) rotate(-5deg)}}',
    '@keyframes hk-ign{from{transform:scale(.2);opacity:0}}',
    // eight turns, each slower: at each one it is edge-on (scaleX .14) and its face changes; it settles upright on the
    // last. It starts as it stood (upright, its old letter: z), so a spin begun late never jumps
    '@keyframes hk-spin{0%{transform:none}4%{transform:rotate(-8deg) scaleX(.14)}6.8%{transform:rotate(8deg)}9.6%{transform:rotate(7deg) scaleX(.14)}12.8%{transform:rotate(-7deg)}16%{transform:rotate(-6deg) scaleX(.14)}19.6%{transform:rotate(6deg)}23.2%{transform:rotate(5deg) scaleX(.14)}27.6%{transform:rotate(-5deg)}32%{transform:rotate(-4deg) scaleX(.14)}37.2%{transform:rotate(4deg)}42.4%{transform:rotate(3deg) scaleX(.14)}48.4%{transform:rotate(-3deg)}54.4%{transform:rotate(-2deg) scaleX(.14)}61.6%{transform:rotate(2deg)}68.8%{transform:rotate(1deg) scaleX(.14)}80%{transform:rotate(-1deg)}90%{transform:rotate(.5deg)}100%{transform:none}}',
    '@keyframes hk-z{0%,3.9%{opacity:1}4%,100%{opacity:0}}',
    '@keyframes hk-a{0%,3.9%{opacity:0}4%,9.5%{opacity:1}9.6%,31.9%{opacity:0}32%,42.3%{opacity:1}42.4%,100%{opacity:0}}',
    '@keyframes hk-b{0%,9.5%{opacity:0}9.6%,15.9%{opacity:1}16%,42.3%{opacity:0}42.4%,54.3%{opacity:1}54.4%,100%{opacity:0}}',
    '@keyframes hk-c{0%,15.9%{opacity:0}16%,23.1%{opacity:1}23.2%,54.3%{opacity:0}54.4%,68.7%{opacity:1}68.8%,100%{opacity:0}}',
    '@keyframes hk-d{0%,23.1%{opacity:0}23.2%,31.9%{opacity:1}32%,68.7%{opacity:0}68.8%,100%{opacity:1}}',
  ].join('');

  A.add('hanukkah', {
    css,
    scene(c) {
      const { look, house: hs } = c, w = hs.win;
      // the menorah in the window: unlit by day (tonight's candles in place), lit with the shamash at night
      const m = { cx: w.x + w.w / 2, y: w.y + w.h - 6.4, gap: 3.05, cw: 1.25, ch: 4.4, metal: look.lit ? '#6b4a12' : '#b8913a', n: look.candles };
      const s = c.still();
      s.innerHTML = menorah(m);
      // each flame its own small part (they flicker on a tap and come one by one when lit before one's eyes)
      if (look.lit) {
        // a warm glow over the candles, then each flame its own small part
        s.insertAdjacentHTML('beforeend', `<ellipse cx="${m.cx}" cy="${m.y - m.ch - 2}" rx="${m.gap * 5}" ry="4.5" fill="#fff1c2" opacity=".55"/>`);
        wicks(m).forEach(([x, y], i) => {
          const b = c.box('hk-fl', x - 2, y - 4.6, 4, 4.9, `--hd:${(i * .12).toFixed(2)}s`);
          b.innerHTML = flame(x, y + .2, 2.5, 4.5);
        });
      }
      // the dreidel beside the house, its four faces as parts inside it
      const dx = hs.x - hs.w / 2 - 22, g = hs.base, sc = 1;
      const dr = c.box('hk-dr', dx - 9, g - 24, 18, 24);
      dr.innerHTML = dreidelBody(dx, g, sc);
      const f = faces(last, last); // drawn standing on its letter
      ROLES.forEach((r, i) => {
        const l = c.box('hk-l hk-l' + r, dx - 9, g - 24, 18, 24, '', dr);
        l.parentNode.dataset.r = r;
        l.innerHTML = letter(dx, g - 9.4 * sc, sc, f[i]);
      });
      // a soft shadow under it
      s.insertAdjacentHTML('beforeend', `<ellipse cx="${dx}" cy="${g + .6}" rx="6" ry="1.3" fill="#000" opacity=".18"/>`);
    },
    home(look, h) {
      // a window with the menorah, and the dreidel beside it
      const m = { cx: 29, y: 38.6, gap: 4.7, cw: 2.3, ch: 7.2, metal: look.lit ? '#5e3f0c' : '#a77b22', n: look.candles }; // bold enough for 64 px
      const win = look.lit ? '#ffcf7a' : '#e8eef7';
      let s = h.svg(`<rect x="4" y="13" width="50" height="36" rx="6" fill="#ffffff" opacity=".92"/><rect x="7" y="16" width="44" height="30" rx="4" fill="${win}"/>`
        + (look.lit ? '<rect x="7" y="16" width="44" height="30" rx="4" fill="#ffb347" opacity=".35"/>' : '')
        + menorah(m) + '<rect x="2" y="48" width="54" height="4" rx="2" fill="#ffffff" opacity=".92"/>'
        + '<ellipse cx="68" cy="53.6" rx="7.5" ry="1.6" fill="#000" opacity=".22"/>');
      if (look.lit) wicks(m).forEach(([x, y], i) => { s += h.part('hk-fl', flame(x, y + .3, 4, 7.4), `${h.origin(x, y)};--hd:${(i * .12).toFixed(2)}s`); });
      const f = faces(last, last); // drawn standing on its letter
      s += `<span class="hl hk-dr" style="${h.origin(68, 53)}"><svg viewBox="0 0 80 60" aria-hidden="true">${dreidelBody(68, 53, 1.45)}</svg>`
        + ROLES.map((r, i) => `<span class="hl hk-l hk-l${r}" data-r="${r}"><svg viewBox="0 0 80 60" aria-hidden="true">${letter(68, 53 - 9.4 * 1.45, 1.45, f[i])}</svg></span>`).join('') + '</span>';
      return s;
    },
    homeZone: (fx) => (fx < .7 ? 'house' : 'side'),
    perch(look, h) {
      // the pay card (or the sheet) is the menorah's base: the night's candles stand on its top edge in gold cups, the
      // shamash raised in the middle, lit at their minute; the dreidel stands at the end of the row
      const xs = [306, 276, 246, 216, 144, 114, 84, 54], sx = 180, cw = 11, ch = 38, foot = 80;
      const candle = (x, top, i) => `<rect x="${x - cw / 2}" y="${top}" width="${cw}" height="${ch}" rx="2.4" fill="${CANDLES[i % CANDLES.length]}" stroke="rgba(0,0,0,.12)" stroke-width=".8"/><rect x="${x - cw / 2 + 1.6}" y="${top + 2}" width="2.4" height="${ch - 5}" rx="1.2" fill="#ffffff" opacity=".45"/>`;
      const cup = (x, y) => `<path d="M${x - 9} ${y} h18 l-2.4 5 h-13.2 z" fill="#e2b53c"/><rect x="${x - 9.5}" y="${y - 1.6}" width="19" height="2.4" rx="1.2" fill="#f3d27a"/>`;
      let s = '';
      // the shamash's stand, a gold column rising from the edge
      s += `<path d="M${sx - 4} ${foot} V${foot - 16} h8 V${foot} z" fill="#d6a634"/><rect x="${sx - 11}" y="${foot - 4}" width="22" height="4" rx="2" fill="#e2b53c"/>`;
      s += cup(sx, foot - 20) + candle(sx, foot - 20 - ch, 1);
      xs.forEach((x, i) => { s += cup(x, foot - 5); if (i < look.candles) s += candle(x, foot - 5 - ch, i); });
      // the wicks; by night the glow over the lit ones
      const wick = [[sx, foot - 20 - ch]].concat(xs.slice(0, look.candles).map((x) => [x, foot - 5 - ch]));
      wick.forEach(([x, y]) => { s += `<path d="M${x} ${y} v-4" stroke="#3a2a14" stroke-width="1.6" stroke-linecap="round"/>`; });
      // (a soft warm light around each flame, fading to nothing: no hard disc)
      if (look.lit) { s = '<defs><radialGradient id="hk-pg"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset=".55" stop-color="#ffc95e" stop-opacity=".18"/><stop offset="1" stop-color="#ffc95e" stop-opacity="0"/></radialGradient></defs>' + s; wick.forEach(([x, y]) => { s += `<ellipse cx="${x}" cy="${y - 14}" rx="22" ry="26" fill="url(#hk-pg)"/>`; }); }
      s += `<ellipse cx="30" cy="${foot - .5}" rx="10" ry="2" fill="#000" opacity=".22"/>`;
      let out = h.svg(s);
      if (look.lit) wick.forEach(([x, y], i) => { out += h.part('hk-fl', flame(x, y - 2.5, 14, 25), `${h.origin(x, y - 2)};--hd:${(i * .12).toFixed(2)}s`); });
      const f = faces(last, last), sc = 1.7;
      out += `<span class="hl hk-dr" style="${h.origin(30, foot)}"><svg viewBox="0 0 360 80" aria-hidden="true">${dreidelBody(30, foot, sc)}</svg>`
        + ROLES.map((r, i) => `<span class="hl hk-l hk-l${r}" data-r="${r}"><svg viewBox="0 0 360 80" aria-hidden="true">${letter(30, foot - 9.4 * sc, sc, f[i])}</svg></span>`).join('') + '</span>';
      return out;
    },
    perchZone: (fx) => (fx < .14 ? 'side' : 'house'),
    tap(host, look, zone) {
      if (zone !== 'side') return;
      before = last;
      last = Math.floor(Math.random() * 4);
      setLetters(host, last, before);
    },
    sticker(look, h) {
      // a sufganiya: the dough, the jam on top, powdered sugar
      const dough = '<ellipse cx="20" cy="23" rx="15" ry="11.5" fill="#d98b3a"/>';
      return h.die(dough) + dough
        + '<ellipse cx="20" cy="20.5" rx="13" ry="8.2" fill="#eba55a"/><path d="M8 25 Q20 31 32 25" fill="none" stroke="#f6e3c4" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>'
        + '<ellipse cx="20" cy="17.5" rx="5" ry="3.2" fill="#c81d3b"/><path d="M22.5 19 q1.4 2.6 .2 4.2 q-1.6 -.6 -1.4 -3.6 z" fill="#c81d3b"/><ellipse cx="18.6" cy="16.6" rx="1.6" ry=".8" fill="#ff6b84"/>'
        + '<g fill="#ffffff"><circle cx="11" cy="20" r=".9"/><circle cx="14" cy="15.5" r=".8"/><circle cx="27" cy="15.5" r=".9"/><circle cx="29.5" cy="20.5" r=".8"/><circle cx="25" cy="24" r=".7"/><circle cx="14.5" cy="24.5" r=".8"/><circle cx="31" cy="23" r=".6"/></g>';
    },
    costume() {
      // a chocolate coin: gold foil crimped round its edge, an embossed rim, a bright fold of light and crinkles (solid
      // colours only: no gradient to go missing in a copy that is not shown)
      let crimp = 'M';
      for (let i = 0; i < 64; i++) { const t = (i / 64) * Math.PI * 2, r = i % 2 ? 39.6 : 43.2; crimp += `${(60 + r * Math.cos(t)).toFixed(1)} ${(64 + r * Math.sin(t)).toFixed(1)} ${i < 63 ? 'L' : 'Z'}`; }
      return {
        coin: `<path d="${crimp}" fill="#d9a531" stroke="#b07d16" stroke-width="1" stroke-linejoin="round"/>`
          + '<circle cx="60" cy="64" r="37.6" fill="#f2c94f"/><circle cx="60" cy="64" r="33.2" fill="none" stroke="#c18c1d" stroke-width="2.6"/>'
          + '<circle cx="60" cy="64" r="35.6" fill="none" stroke="#fff0b5" stroke-width="1.1" opacity=".9"/>'
          + '<path d="M30 52 Q40 34 62 28 Q50 38 44 56 Z" fill="#fff8d8" opacity=".7"/>'
          + '<path d="M34 76 l6 -3 M80 38 l-4 6 M88 72 l-6 -1 M46 92 l4 -5 M72 95 l1 -6 M86 54 l-5 3" stroke="#fff6cf" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>'
          + '<path d="M38 82 l5 -2 M76 30 l-3 5 M92 64 l-5 1" stroke="#b9861a" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>',
      };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
