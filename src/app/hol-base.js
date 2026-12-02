/* ============================================================
 * hol-base.js — what every holiday drawing shares (HOLIDAY-THEMES-PLAN.md, and the user's pick of 3 Dec 2026: the
 * holiday stands on the edge, big): the perch (the drawing standing on the pay card's top edge on home and on the
 * sheet's edge on the first screens), what a holiday adds to the sky, the sticker on the main button, the coin's
 * costume, the one motion on open and the reaction to a tap. Each holiday's own drawing is its own file
 * (hol-<id>.js), registered here with HolArt.add(id, art):
 *
 *   art = {
 *     css: '...',                  rules for its motion (keyframes on .hol-play / .hol-tap), injected once when seen
 *     perch(look, h, o) -> markup  standing on the edge, viewBox 0 0 360 80 (the edge at y 80); o.night
 *     perchZone(fx) -> zone        'house' or 'side' for a tap at fx (0..1 across the perch)
 *     sky(c)                       what it adds to the sky (c below), after the land and the weather
 *     sticker(look, h) -> markup   the sticker, viewBox 0 0 40 40, drawn twice by h.die for its white edge
 *     costume(look) -> { hat, held, face, coin, eyes, mouth, sprout }   parts of the coin (viewBox 0 0 120 124)
 *   }
 *
 * The sky context c: { W, H, HZ, X(v), el(tag, attrs, kids), mix(a, b, t), still() -> <svg> (a still drawing),
 *   layer(cls, style) -> <svg> (a part that moves: a div the compositor moves, around its own drawing), origin(x, y)
 *   (a CSS transform-origin at a drawing point), at(x, y) (CSS left/top of a drawing point), kind (the landscape), phase,
 *   night, dark, sky [top, middle, horizon], ink, far, near (the land's colours), look, r() (the place's own random
 *   numbers), weather, season, sun [x, y, r] | null, moon [x, y, r, lit 0..1] | null (where sky.js drew them), id (a
 *   prefix for ids of gradients), box(cls, x, y, w, h, style, inside) (a small moving part over a rect of the drawing) }.
 *
 * Motion: every part that moves is a div or a span (the compositor never moves an SVG element). The one motion on open
 * plays under .hol-play, its delay counted from the moment it began (--hp), so the opening and the screen under it
 * move as one; without .hol-play everything rests in its last frame. Reduced motion or effects off: still drawings.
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
    // the holiday stands on the edge below (perch); what belongs in the sky is drawn here (sky)
    try { if (art.sky) art.sky(c); } catch (e) { console.warn('holiday art', look.art, e); }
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
