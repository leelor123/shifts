/* ============================================================
 * hol-base.js — what every holiday drawing shares (HOLIDAY-THEMES-PLAN.md): the little house with a window in each of
 * the seven landscapes, the layers of the sky drawing, the home screen's small picture, the sticker on the main button,
 * the coin's costume, the one motion on open and the reaction to a tap. Each holiday's own drawing is its own file
 * (hol-<id>.js), registered here with HolArt.add(id, art):
 *
 *   art = {
 *     css: '...',                  rules for its motion (keyframes on .hol-play / .hol-tap), injected once when seen
 *     house: true,                 the house is drawn (default); false, or house(look) for a choice by the moment
 *     scene(c),                    draws into the sky (c below), after the land and the weather
 *     home(look, h) -> markup      the home screen's picture, viewBox 0 0 80 60 (h below)
 *     sticker(look, h) -> markup   the sticker, viewBox 0 0 40 40, drawn twice by h.die for its white edge
 *     costume(look) -> { hat, held, face, coin, eyes, mouth, sprout }   parts of the coin (viewBox 0 0 120 124)
 *   }
 *
 * The scene context c: { W, H, HZ, X(v), el(tag, attrs, kids), mix(a, b, t), still() -> <svg> (a still drawing),
 *   layer(cls, style) -> <svg> (a part that moves: a div the compositor moves, around its own drawing), origin(x, y)
 *   (a CSS transform-origin at a drawing point), at(x, y) (CSS left/top of a drawing point), kind (the landscape), phase,
 *   night, dark, sky [top, middle, horizon], ink, far, near (the land's colours), look, house {x, base, w, h, win {x, y,
 *   w, h}, lit} , r() (the place's own random numbers), weather, season, sun [x, y, r] | null, moon [x, y, r, lit 0..1] |
 *   null (where sky.js drew them), id (a prefix for ids of gradients in the scene), box(cls, x, y, w, h, style, inside)
 *   (a small moving part over a rect of the drawing: see below) }.
 *
 * Motion: every part that moves is a div (sky.js: the compositor never moves an SVG element). The one motion on open
 * plays under .hol-play, its delay counted from the moment it began (--hp), so the opening and the screen under it
 * move as one; without .hol-play everything rests in its last frame. Reduced motion or effects off: the drawings stay
 * still (styles.css stops every animation in .sky).
 * ============================================================ */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const arts = {};
  const HolArt = { arts };
  root.HolArt = HolArt;

  HolArt.add = function (id, art) { arts[id] = art; };
  const artOf = (look) => (look && !look.none && look.art ? arts[look.art] : null);
  HolArt.has = (look) => !!artOf(look);

  /** the art's own rules, once, when it is first seen */
  const injected = new Set();
  function css(id, art) {
    if (injected.has(id) || !art || !art.css || typeof document === 'undefined') return;
    injected.add(id);
    const s = document.createElement('style');
    s.id = 'hol-css-' + id;
    s.textContent = art.css;
    document.head.appendChild(s);
  }
  HolArt.css = (look) => { const a = artOf(look); if (a) css(look.art, a); };

  const el = (tag, attrs, kids) => { const e = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]); (kids || []).forEach((c) => e.appendChild(c)); return e; };
  HolArt.el = el;
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  HolArt.mix = mix;
  /** a colour without its hue (the memorial days' grey) */
  HolArt.grey = (c) => { const [r, g, b] = hex(c), y = Math.round(.299 * r + .587 * g + .114 * b).toString(16).padStart(2, '0'); return '#' + y + y + y; };

  /* ---------------- the house ---------------- */
  // where it stands in each landscape: on the land to the right of the middle (the words are in the middle, the sea
  // or the lake on the left), its foot this far below the horizon
  const HOUSE = { sea: [300, 30], carmel: [318, 24], eilat: [300, 30], lake: [306, 28], hills: [300, 26], desert: [300, 26], town: [300, 26] };
  function house(c) {
    const [hx, dy] = HOUSE[c.kind] || HOUSE.town;
    const x = c.X(hx), base = c.HZ + dy, w = 54, wall = 26, roof = 15, h = wall + roof;
    const s = c.still();
    s.setAttribute('class', 'hol-house');
    const body = mix(c.near, c.sky[1], c.night ? .16 : .26), top = mix(c.near, '#000000', .18);
    const g = el('g');
    // the roof, the walls, a little chimney
    g.appendChild(el('path', { d: `M${x + 12} ${base - wall - roof + 2} h5 v7 h-5 z`, fill: top }));
    g.appendChild(el('path', { d: `M${x - w / 2 - 4} ${base - wall + 1} L${x} ${base - h} L${x + w / 2 + 4} ${base - wall + 1} Z`, fill: top, 'stroke-linejoin': 'round' }));
    g.appendChild(el('rect', { x: x - w / 2, y: base - wall, width: w, height: wall + 6, fill: body }));
    // the window: wide enough for a menorah, framed, glowing warm when lit
    const ww = 30, wh = 15, wx = x - ww / 2 - 4, wy = base - wall + 5;
    const lit = !!c.houseLit || c.night;
    if (lit) g.appendChild(el('circle', { cx: wx + ww / 2, cy: wy + wh / 2, r: 26, fill: `url(#${c.id}hglow)`, opacity: c.look.grey ? .55 : .8 }));
    g.appendChild(el('rect', { x: wx - 1.6, y: wy - 1.6, width: ww + 3.2, height: wh + 3.2, rx: 2.4, fill: mix(body, '#ffffff', c.night ? .12 : .32) }));
    g.appendChild(el('rect', { x: wx, y: wy, width: ww, height: wh, rx: 1.4, fill: lit ? `url(#${c.id}hwin)` : mix(c.sky[2], '#ffffff', .45) }));
    // the sill
    g.appendChild(el('rect', { x: wx - 3, y: wy + wh + 1, width: ww + 6, height: 2.2, rx: 1.1, fill: mix(body, '#ffffff', c.night ? .2 : .45) }));
    // a door at the other side
    g.appendChild(el('rect', { x: x + w / 2 - 13, y: base - 15, width: 8, height: 15, rx: 3, fill: top }));
    const defs = el('defs', {}, [
      el('radialGradient', { id: c.id + 'hglow' }, [el('stop', { offset: 0, 'stop-color': '#ffd27a', 'stop-opacity': .7 }), el('stop', { offset: 1, 'stop-color': '#ffd27a', 'stop-opacity': 0 })]),
      el('linearGradient', { id: c.id + 'hwin', x1: 0, y1: 0, x2: 0, y2: 1 }, [el('stop', { offset: 0, 'stop-color': '#ffe7ae' }), el('stop', { offset: 1, 'stop-color': '#ffbf66' })]),
    ]);
    s.appendChild(defs);
    s.appendChild(g);
    return { x, base, w, h, wall, win: { x: wx, y: wy, w: ww, h: wh }, lit, body, top };
  }
  HolArt.HOUSE = HOUSE;

  /**
   * Draws the look into a sky host (called by sky.js render, after the land and the weather).
   * o: the context sky.js builds (see the top of this file); o.play: when the motion on open began (epoch ms), or 0.
   */
  HolArt.scene = function (host, o) {
    const look = o.look, art = artOf(look);
    host.classList.toggle('hol-mono', !!(look && look.grey));
    host.classList.remove('hol-play', 'hol-tap', 'hol-live');
    if (!art) return null;
    css(look.art, art);
    const { W, H } = o;
    const c = Object.assign({}, o, { el, mix });
    const vb = `0 0 ${W} ${H}`;
    c.still = () => { const s = el('svg', { viewBox: vb, preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' }); host.appendChild(s); return s; };
    c.layer = (cls, style) => {
      const d = document.createElement('div');
      d.className = 'sk-lay hol-l ' + (cls || '');
      if (style) d.setAttribute('style', style);
      const s = el('svg', { viewBox: vb, preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' });
      d.appendChild(s);
      host.appendChild(d);
      return s;
    };
    /** a small moving part over a rect of the drawing: a div sized to it, with a drawing whose viewBox is that rect
     *  (so the drawing's own coordinates stay as they are); inside another box's div when `inside` (its svg) is given.
     *  Its transform-origin is in its own box (e.g. 50% 100%: the middle of its foot). */
    c.box = (cls, x, y, w, h, style, inside) => {
      const d = document.createElement('div');
      d.className = 'hol-b ' + (cls || '');
      const pos = inside ? 'left:0;top:0;width:100%;height:100%' : c.at(x, y) + `;width:calc(${w}px * var(--sku, 1));height:calc(${h}px * var(--sku, 1))`;
      d.setAttribute('style', pos + (style ? ';' + style : ''));
      const s = el('svg', { viewBox: `${x} ${y} ${w} ${h}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
      d.appendChild(s);
      (inside ? inside.parentNode : host).appendChild(d);
      return s;
    };
    // a drawing point in the box's pixels: the drawing is scaled by --sku and anchored at the bottom middle
    const px = (x, y) => [`calc(50% + ${(x - W / 2).toFixed(1)}px * var(--sku, 1))`, `calc(100% - ${(H - y).toFixed(1)}px * var(--sku, 1))`];
    c.origin = (x, y) => { const [a, b] = px(x, y); return `transform-origin:${a} ${b}`; };
    c.at = (x, y) => { const [a, b] = px(x, y); return `left:${a};top:${b}`; };
    c.houseLit = typeof art.lit === 'function' ? art.lit(look) : look.lit;
    // a drawing that stands on the sheet's edge (perch) draws only its sky here (sky); the older kind, a house in the
    // landscape and its scene (house: false, or a function of the look: the summer's night has none)
    const ledge = typeof art.perch === 'function';
    if (!ledge && (typeof art.house === 'function' ? art.house(look) : art.house !== false)) c.house = house(c);
    try { if (ledge) { if (art.sky) art.sky(c); } else art.scene(c); } catch (e) { console.warn('holiday art', look.art, e); }
    // the motion on open, counted from the moment it began, so two drawings of it move as one (the clock of the
    // drawing's own start, not the scene's moment: the screen under the opening is drawn a little after it)
    const t = Date.now();
    if (o.play) {
      host.style.setProperty('--hp', ((t - o.play) / 1000).toFixed(3) + 's');
      host.classList.add('hol-play');
    }
    // a moment seen live (the candles lit at their minute)
    host.classList.toggle('hol-live', !!o.live);
    if (o.live) host.style.setProperty('--hl', ((t - o.live) / 1000).toFixed(3) + 's');
    // a tap on the drawing (the screens that show it for a while: the welcome, the sign-in and the lock screen)
    if (o.tap && c.house) {
      const hit = document.createElement('div');
      hit.className = 'hol-hit';
      const x0 = Math.min(c.house.x - c.house.w / 2 - 60, c.house.x - 90), y0 = c.house.base - c.house.h - 30;
      hit.setAttribute('style', c.at(x0, y0) + `;width:calc(${(c.house.x + c.house.w / 2 + 8 - x0).toFixed(0)}px * var(--sku, 1));height:calc(${(c.house.h + 40).toFixed(0)}px * var(--sku, 1))`);
      hit.addEventListener('click', (e) => {
        e.stopPropagation();
        // which thing was tapped: the house (and what is in its window) or what stands beside it
        const b = hit.getBoundingClientRect(), hb = host.getBoundingClientRect(), k = parseFloat(getComputedStyle(host).getPropertyValue('--sku')) || 1;
        const hx = (e.clientX - hb.left - hb.width / 2) / k + W / 2;
        HolArt.tap(host, look, hx >= c.house.x - c.house.w / 2 - 4 ? 'house' : 'side');
        void b;
      });
      host.appendChild(hit);
    }
    return c;
  };

  /** A tap on a drawing: its own reaction once more, and a short buzz. Reduced motion: the buzz only. */
  HolArt.tap = function (host, look, zone) {
    if (root.Fx && root.Fx.haptic) root.Fx.haptic(8);
    const art = artOf(look);
    if (!art || !(root.Fx ? root.Fx.motion() : true)) return;
    host.classList.remove('hol-play', 'hol-live'); // the open motion is over: the tap's own plays from its start
    if (typeof art.tap === 'function') { try { art.tap(host, look, zone); } catch (e) { /* a tap is only a moment */ } }
    host.classList.remove('hol-tap');
    void host.offsetWidth; // the reaction plays from its start again
    host.dataset.tap = zone || 'house';
    host.classList.add('hol-tap');
  };

  /* ---------------- the small pictures (home screen, sticker, costume) ---------------- */
  // the helpers a drawing gets for its markup: a still picture, a moving part (a span the compositor moves, around
  // its own drawing of the same box), an origin in the box, and the sticker's white die-cut edge
  const pic = (vb) => ({
    svg: (inner) => `<svg viewBox="${vb}" aria-hidden="true">${inner}</svg>`,
    part: (cls, inner, style) => `<span class="hl ${cls}"${style ? ` style="${style}"` : ''}><svg viewBox="${vb}" aria-hidden="true">${inner}</svg></span>`,
    origin: (x, y) => { const [, , w, h] = vb.split(' ').map(Number); return `transform-origin:${(x / w * 100).toFixed(2)}% ${(y / h * 100).toFixed(2)}%`; },
    die: (inner) => `<g class="die">${inner}</g>${inner}`,
  });
  HolArt.pic = pic;
  // ids inside the small pictures get a suffix of their own drawing (a hash of it): the same drawing keeps the same
  // markup on every redraw (a redraw that changed it would replace the element: a flash), and two different drawings
  // never share an id
  const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const own = (s) => { if (!s || s.indexOf('id="') < 0) return s; const n = hash(s); return s.replace(/id="([^"]+)"/g, `id="$1-${n}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${n})`); };
  /** Is it night where the user is (the sky's own hours): the perch's lights follow the sky over it. */
  const nightNow = () => { try { const S = root.Sky, st = S.state(Date.now(), (S.prefs() || {}).place || S.TLV); return st.phase === 'night' || st.phase === 'dusk'; } catch (e) { return false; } };
  /**
   * The holiday standing on the edge: on the pay card's top edge on home, on the sheet's top edge on the opening, the
   * welcome, the sign-in and the lock screen (the user, 3 Dec 2026: bigger, the screen's main thing celebrating).
   * art.perch(look, h, { night }) draws in viewBox 0 0 360 80, the edge at y 80 (things stand on it; the card's round
   * corners leave x 26..334). Markup of a div.hol-perch (empty when none). where: 'hol-ledge' on a sheet.
   */
  HolArt.perch = function (look, where) {
    const art = artOf(look);
    if (!art || typeof art.perch !== 'function') return '';
    css(look.art, art);
    let inner = '';
    try { inner = art.perch(look, pic('0 0 360 80'), { night: nightNow() }); } catch (e) { console.warn('holiday perch', look.art, e); return ''; }
    inner = own(inner);
    return inner ? `<div class="hol-perch hol-${look.art}${look.grey ? ' hol-mono' : ''}${where ? ' ' + where : ''}" data-key="hol-perch" data-sig="${look.sig}" aria-hidden="true">${inner}</div>` : '';
  };
  HolArt.hasPerch = (look) => { const a = artOf(look); return !!(a && typeof a.perch === 'function'); };
  /** The perch on a sheet's top edge (the opening's sheet, the welcome's, the sign-in's, the lock's): put once more on
   *  each drawing of the screen, the same markup, so a redraw changes nothing. Returns the element or null. */
  HolArt.ledge = function (sheet, look) {
    if (!sheet) return null;
    const old = sheet.querySelector(':scope > .hol-ledge');
    const html = look && !look.none ? HolArt.perch(look, 'hol-ledge') : '';
    if (!html) { if (old) old.remove(); return null; }
    if (old && old.dataset.sig === look.sig) return old;
    const t = document.createElement('template');
    t.innerHTML = html;
    const el = t.content.firstElementChild;
    if (old) old.replaceWith(el); else sheet.insertBefore(el, sheet.firstChild);
    return el;
  };
  /** The home screen's picture: markup of a div.hol-home (empty string when the look has none). */
  HolArt.home = function (look) {
    const art = artOf(look);
    if (!art || typeof art.home !== 'function') return '';
    css(look.art, art);
    let inner = '';
    try { inner = art.home(look, pic('0 0 80 60')); } catch (e) { console.warn('holiday home', look.art, e); return ''; }
    inner = own(inner);
    return inner ? `<div class="hol-home hol-${look.art}${look.grey ? ' hol-mono' : ''}" data-key="hol-home" data-sig="${look.sig}" aria-hidden="true">${inner}</div>` : '';
  };
  /** The sticker for the main button's corner: markup (empty when none). */
  HolArt.sticker = function (look) {
    const art = artOf(look);
    if (!art || !look.sticker || typeof art.sticker !== 'function') return '';
    let inner = '';
    try { inner = art.sticker(look, pic('0 0 40 40')); } catch (e) { return ''; }
    inner = own(inner);
    return inner ? `<span class="hol-stk" aria-hidden="true"><svg viewBox="0 0 40 40">${inner}</svg></span>` : '';
  };
  /** The coin's costume: { hat, held, face, coin, eyes, mouth, sprout } (markup in the coin's own viewBox 0 0 120 124). */
  HolArt.costume = function (look) {
    const art = artOf(look);
    if (!art || !look.costume || typeof art.costume !== 'function') return null;
    try { const c = art.costume(look); if (c) for (const k in c) if (typeof c[k] === 'string') c[k] = own(c[k]); return c || null; } catch (e) { return null; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
