/* ============================================================
 * holiday.js — the holiday look in the app (core/holiday.js decides it, hol-*.js draw it): the look of the moment for
 * the user's city, language and switch; the memorial days' grey; the sirens (the screen dims to the candle, "standing
 * still", and comes back by itself); Yom Kippur's one white screen; and the two changes seen while the app is open:
 * a Hanukkah candle lit at its minute, and the colours coming back as Yom HaAtzmaut comes in. Every other change waits
 * for the next drawing of the screen (going back to home, the next open).
 *
 * The opening runs before the database is open, so what it needs is in the sky's small copy (Sky.prefs): the city, the
 * switch (hol: false when off) and whether a shift is running (run: the one guard on Yom Kippur's screen: a shift left
 * open from before the fast can still be ended). App.rememberSky keeps them.
 * ============================================================ */
(function (root) {
  'use strict';
  const HL = {};
  root.HolLook = HL;
  const Core = () => root.Holiday;

  /** the engine's options now: the language of the page, the city and the switch from the sky's copy */
  HL.opts = function () {
    const Sky = root.Sky, p = Sky ? Sky.prefs() : {};
    const lang = (root.U && root.U.LANG) || (document.documentElement.lang || 'he');
    return { lang, place: p.place, on: p.hol !== false };
  };
  let memo = null;
  /** The look at a moment (now when not given); a { none: true } when there is none. Cached for the same minute. */
  HL.get = function (now) {
    const H = Core();
    if (!H) return { none: true, next: Date.now() + 864e5 };
    const t = now || Date.now(), o = HL.opts(), key = Math.floor(t / 60000) + '|' + JSON.stringify(o);
    if (memo && memo.key === key) return memo.look;
    let look = null;
    try { look = H.at(t, o); } catch (e) { console.warn('holiday', e); }
    if (!look) look = { none: true, next: t + 864e5 };
    memo = { key, look };
    return look;
  };
  const on = (l) => !!(l && !l.none);
  /** a festival's look (one with its touches), or null */
  HL.fest = () => { const l = HL.get(); return on(l) && l.kind === 'fest' ? l : null; };
  /** a memorial day or Tisha B'Av: no celebrations (confetti, the shift's sparks) */
  HL.calm = () => { const l = HL.get(); return on(l) && !!l.grey; };
  /** the greeting for the hour, or the holiday's (null when none): { text, name (the first name follows) } */
  HL.greet = function (now) {
    const l = HL.get(now);
    return on(l) && l.greet ? { text: l.greet, name: l.name } : null;
  };

  /* ---------------- the memorial days' grey ---------------- */
  /** The app's colours: grey on a memorial day (only red alerts keep theirs). */
  HL.paint = function (look) {
    const l = look || HL.get();
    const de = document.documentElement, g = on(l) && !!l.grey;
    if (de.classList.contains('hol-grey') !== g) de.classList.toggle('hol-grey', g);
  };

  /* ---------------- the motion on open ---------------- */
  HL.playAt = 0;
  /** A drawing's motion on open, starting at `at` (epoch ms), in a host already drawn (the screen under the opening's
   *  short splash: its sky was drawn still, and moves once the splash goes). */
  HL.play = function (host, at) {
    if (!host || !host.isConnected) return;
    host.classList.remove('hol-tap', 'hol-play');
    void host.offsetWidth; // from its start, also where it played before
    host.style.setProperty('--hp', ((Date.now() - at) / 1000).toFixed(3) + 's');
    host.classList.add('hol-play');
  };
  /** the app has opened (the opening has started to leave): what is on the screen plays its motion */
  HL.opened = function () {
    HL.playAt = Date.now() + 120;
    document.querySelectorAll('.skyscreen .sky, .home-sky .sky, .hol-home, .hol-perch').forEach((h) => { if (!h.closest('#intro') && !h.classList.contains('hol-play')) HL.play(h, HL.playAt); });
  };
  /** a drawing made in the moment right after the open plays its motion too */
  HL.playing = () => (HL.playAt && Date.now() - HL.playAt < 900 ? HL.playAt : 0);

  /* ---------------- the home screen's picture ---------------- */
  /** Puts the home screen's small picture in the sky between the greeting and the buttons, where there is room; none
   *  where the greeting leaves none (it never pushes or cuts the words). */
  HL.placeHome = function (v) {
    // the perch before the pay card (it has its own band: nothing to place): its state kept through redraws, its play
    const perch = v && v.querySelector('#view .hol-perch');
    if (perch) {
      if (root.Dom) root.Dom.keep(perch, ['style', 'data-tap'], ['hol-play', 'hol-tap', 'hol-live']);
      if (HL.playing() && !perch.classList.contains('hol-play')) HL.play(perch, HL.playAt);
    }
    const box = v && v.querySelector('.hol-home');
    if (!box) return;
    if (root.Dom) root.Dom.keep(box, ['style', 'data-tap'], ['hol-play', 'hol-tap', 'hol-live']); // set here: a redraw keeps them
    if (HL.playing() && !box.classList.contains('hol-play')) HL.play(box, HL.playAt);
    // the words' width changes when the fonts arrive: placed again then
    if (document.fonts && document.fonts.status !== 'loaded' && !HL.placeHome.wait) { HL.placeHome.wait = true; document.fonts.ready.then(() => { HL.placeHome.wait = false; HL.placeHome(v); }); }
    const top = v.querySelector('.home-top'), titles = top && top.querySelector('.titles'), btns = top ? [...top.querySelectorAll('.icon-btn')] : [];
    if (!titles || !btns.length) { box.style.display = 'none'; return; }
    const op = box.offsetParent || top, tb = op.getBoundingClientRect(), rtl = getComputedStyle(top).direction === 'rtl';
    // the words' own extent (not their boxes): the greeting and the line under it
    let start = rtl ? Infinity : -Infinity;
    titles.querySelectorAll('h1, .sub').forEach((n) => { const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width) start = rtl ? Math.min(start, b.left) : Math.max(start, b.right); });
    const bb = btns.map((b) => b.getBoundingClientRect());
    const edge = rtl ? Math.max(...bb.map((b) => b.right)) : Math.min(...bb.map((b) => b.left));
    const gap = rtl ? start - edge : edge - start;
    const W = Math.min(68, gap - 14);
    if (!isFinite(gap) || W < 40) { if (box.style.display !== 'none') box.style.display = 'none'; return; }
    const mid = rtl ? (edge + start) / 2 : (start + edge) / 2;
    const H = W * .75, tt = titles.getBoundingClientRect();
    const st = `display:block;width:${W.toFixed(1)}px;height:${H.toFixed(1)}px;left:${(mid - tb.left - W / 2).toFixed(1)}px;top:${(tt.top - tb.top + tt.height / 2 - H / 2).toFixed(1)}px`;
    if (box.getAttribute('style') !== st) box.setAttribute('style', st);
    if (!box.__tap) {
      box.__tap = true;
      box.addEventListener('click', (e) => {
        e.stopPropagation();
        const r = box.getBoundingClientRect(), art = root.HolArt && root.HolArt.arts[(HL.get() || {}).art];
        const fx = (e.clientX - r.left) / r.width;
        root.HolArt.tap(box, HL.get(), art && art.homeZone ? art.homeZone(fx) : 'house');
      });
    }
  };

  /** A tap on a perch (home's or a sheet's, not the opening's): its reaction, by the zone tapped (art.perchZone) */
  document.addEventListener('click', (e) => {
    const p = e.target && e.target.closest && e.target.closest('.hol-perch');
    if (!p || p.closest('#intro') || !root.HolArt) return;
    const L = HL.get(), art = root.HolArt.arts[L.art], r = p.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    root.HolArt.tap(p, L, art && art.perchZone ? art.perchZone(fx) : 'house');
  });
  /** The perch on a sheet's edge of a screen made with App.skyHead (views-login mountSky), playing as its sky does. */
  HL.ledge = function (scr, play) {
    const sheet = scr && scr.querySelector('.w-sheet');
    if (!sheet || !root.HolArt) return;
    const L = HL.get();
    const el = root.HolArt.ledge(sheet, L.none ? null : L);
    if (el && play && !el.classList.contains('hol-play')) HL.play(el, play);
  };

  /* ---------------- the sirens ---------------- */
  let sirenEl = null, sirenT = 0;
  // a memorial candle in its glass, the same as the one in the house's window (hol-memorial.js)
  const CANDLE = '<svg viewBox="0 0 60 90" aria-hidden="true"><defs><radialGradient id="hs-glow"><stop offset="0" stop-color="#ffe2a0" stop-opacity=".55"/><stop offset=".4" stop-color="#ffd27a" stop-opacity=".22"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient><linearGradient id="hs-wax" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".45"/><stop offset=".45" stop-color="#ffcf7a" stop-opacity="0"/></linearGradient></defs><circle cx="30" cy="30.2" r="28" fill="url(#hs-glow)"/><g transform="translate(30 84) scale(1.05)"><ellipse cx="0" cy="-.3" rx="20" ry="2.4" fill="#000000" opacity=".22"/><path d="M-18 -40 L-16 -3 Q-15.8 0 -13 0 L13 0 Q15.8 0 16 -3 L18 -40 Z" fill="#ffffff" fill-opacity=".16" stroke="#26272b" stroke-opacity=".45" stroke-width="1.3" stroke-linejoin="round"/><path d="M-14.8 -35 L-13.2 -4.5 Q-13 -3 -11.4 -3 L11.4 -3 Q13 -3 13.2 -4.5 L14.8 -35 Z" fill="#ece8e0"/><path d="M6 -35 L7.6 -3 L11.4 -3 Q13 -3 13.2 -4.5 L14.8 -35 Z" fill="#d6d0c4"/><path d="M-16 -3 Q-15.8 0 -13 0 L13 0 Q15.8 0 16 -3 Z" fill="#ffffff" opacity=".28"/><ellipse cx="0" cy="-35" rx="14.8" ry="2.6" fill="#ddd7ca"/><ellipse cx="0" cy="-34.7" rx="9.5" ry="1.6" fill="#d0c9bb"/><ellipse cx="0" cy="-40" rx="18" ry="2.4" fill="none" stroke="#ffffff" stroke-opacity=".8" stroke-width="1.3"/><path d="M-12.2 -32.5 L-10.9 -7" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity=".6"/><path d="M11.7 -31 L12.1 -22" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" opacity=".38"/><path d="M0 -35 q.8 -3 -.3 -6.2" fill="none" stroke="#3a3530" stroke-width="1.9" stroke-linecap="round"/><path d="M-14.8 -35 L-13.2 -4.5 Q-13 -3 -11.4 -3 L11.4 -3 Q13 -3 13.2 -4.5 L14.8 -35 Z" fill="url(#hs-wax)"/><ellipse cx="0" cy="-35" rx="12" ry="2.2" fill="#ffe0a0" opacity="0.7"/></g></svg><span class="hs-fl"><svg viewBox="0 0 60 90" aria-hidden="true"><g transform="translate(30 84) scale(1.05)"><path d="M0 -66.3 C9.672 -51.23 7.8 -38.9 0 -38.9 C-7.8 -38.9 -9.672 -51.23 0 -66.3 Z" fill="#f59f2a"/><path d="M0 -65.5 C8.68 -51.2 7 -39.5 0 -39.5 C-7 -39.5 -8.68 -51.2 0 -65.5 Z" fill="#ffc93d"/><path d="M0 -53.31999999999999 C3.6456 -45.884 2.94 -39.8 0 -39.8 C-2.94 -39.8 -3.6456 -45.884 0 -53.31999999999999 Z" fill="#fff4cf"/></g></svg></span>';
  /** The screen dims to a candle, "standing still", while a siren sounds; it comes back by itself, or at a tap. */
  HL.siren = function (look) {
    if (sirenEl || !look || !look.siren) return;
    const until = look.next;
    if (until - Date.now() < 3000) return;
    sirenEl = document.createElement('div');
    sirenEl.id = 'hol-siren';
    sirenEl.setAttribute('role', 'status');
    sirenEl.innerHTML = `<div class="hs-in"><div class="hs-candle">${CANDLE}</div><p class="hs-t">עומדים דום</p></div>`;
    sirenEl.addEventListener('click', () => HL.sirenEnd());
    document.body.appendChild(sirenEl);
    requestAnimationFrame(() => requestAnimationFrame(() => sirenEl && sirenEl.classList.add('on')));
    clearTimeout(sirenT);
    sirenT = setTimeout(HL.sirenEnd, Math.max(0, until - Date.now()));
  };
  HL.sirenEnd = function () {
    clearTimeout(sirenT);
    const e = sirenEl;
    if (!e) return;
    sirenEl = null;
    e.classList.remove('on');
    e.classList.add('out');
    setTimeout(() => e.remove(), 900);
  };

  /* ---------------- Yom Kippur ---------------- */
  let ykEl = null, ykT = 0;
  const LOGO = '<svg class="hy-logo" viewBox="0 0 1024 1024" aria-hidden="true"><path class="g" d="M300 660 A258 258 0 0 1 603 271 L603 600"/><path class="y" d="M420 422 L420 753 A258 258 0 0 0 720 362"/></svg>';
  /** a shift running: the screen stays away so it can be ended (the database's word once it is open, else the copy's) */
  HL.running = function () {
    const S = root.Store && root.Store.S;
    if (S && HL.loaded) return !!S.activeShift;
    const p = root.Sky ? root.Sky.prefs() : {};
    return !!p.run;
  };
  /** Shows or takes away the white screen as the look says. */
  HL.yk = function (look) {
    const l = look || HL.get();
    const want = on(l) && l.screen && !HL.running();
    if (want && !ykEl) {
      const t = root.Holiday.hm(l.until);
      ykEl = document.createElement('div');
      ykEl.id = 'hol-yk';
      ykEl.setAttribute('role', 'document');
      ykEl.tabIndex = -1;
      ykEl.innerHTML = `<div class="hy-in">${LOGO}<p class="hy-1">שעתי נחה ביום כיפור.</p><p class="hy-2">נפתחת בצאת הצום, ב־${t}.</p><p class="hy-3">צום קל.</p></div>`;
      document.body.appendChild(ykEl);
      for (const c of document.body.children) if (c !== ykEl && !c.inert && !c.matches('script, noscript, #intro')) { c.inert = true; c.__ykInert = true; }
      setTimeout(() => { try { if (ykEl) ykEl.focus({ preventScroll: true }); } catch (e) { /* none */ } }, 400);
    } else if (!want && ykEl) {
      const e = ykEl;
      ykEl = null;
      for (const c of document.body.children) if (c.__ykInert) { c.inert = false; c.__ykInert = false; }
      e.classList.add('out');
      setTimeout(() => e.remove(), 700);
    }
    clearTimeout(ykT);
    if (ykEl) ykT = setTimeout(() => HL.yk(), Math.max(1000, Math.min(l.until - Date.now() + 50, 36e5)));
  };
  HL.ykShown = () => !!ykEl;

  /* ---------------- the moments while the app is open ---------------- */
  let cur = null, tickT = 0;
  /** the skies on the screen now (the screens that show one), with the look they were drawn with */
  const skies = () => [...document.querySelectorAll('.skyscreen .sky, .home-sky .sky')].filter((h) => !h.closest('#intro') && h.isConnected);
  function tick() {
    clearTimeout(tickT);
    const look = HL.get(Date.now());
    const prev = cur;
    cur = look;
    if (prev && (prev.sig || 'none') !== (look.sig || 'none')) changed(prev, look);
    HL.yk(look);
    if (on(look) && look.siren && document.visibilityState === 'visible') HL.siren(look);
    // the next minute anything changes (timers sleep in the background: the page's return checks again)
    tickT = setTimeout(tick, Math.max(1000, Math.min((look.next || Date.now() + 36e5) - Date.now() + 30, 36e5)));
  }
  /** a change seen at once: the candles lit, the colours coming back; the rest waits for the next drawing */
  function changed(prev, look) {
    const App = root.App;
    const lit = prev.id === 'hanukkah' && look.id === 'hanukkah' && !prev.lit && look.lit;
    const back = prev.grey && look.id === 'atzmaut' && look.after === prev.id;
    if (!(lit || back) || !App) return;
    const live = Date.now() + (back ? 2600 : 150);
    const draw = () => {
      skies().forEach((h) => HL.redraw(h, { live: lit ? live : 0, play: back ? live : 0 }));
      // the perch on a first screen's sheet: the new look, its moment played (the candles lit, the flags unfurling)
      document.querySelectorAll('.skyscreen').forEach((scr) => {
        const el = root.HolArt && root.HolArt.ledge(scr.querySelector('.w-sheet'), look);
        if (!el) return;
        const k = ((Date.now() - live) / 1000).toFixed(3) + 's';
        if (lit) { el.style.setProperty('--hl', k); el.classList.add('hol-live'); } else { el.style.setProperty('--hp', k); el.classList.add('hol-play'); }
      });
    };
    if (back) colorsBack(draw); else draw();
    const box = document.querySelector('.hol-home, #view .hol-perch');
    if (box && App.tab === 'home' && App.render) { App.render({ keepScroll: true }); requestAnimationFrame(() => { const b = document.querySelector('.hol-home, #view .hol-perch'); if (b) { b.style.setProperty('--hl', ((Date.now() - live) / 1000).toFixed(3) + 's'); b.classList.add(lit ? 'hol-live' : 'hol-play'); if (back) b.style.setProperty('--hp', ((Date.now() - live) / 1000).toFixed(3) + 's'); } }); }
  }
  /** draws a sky again with the look of now (its city and weather as before), playing a moment from `o` */
  HL.redraw = function (host, o) {
    const Sky = root.Sky;
    if (!Sky || !host) return;
    const p = Sky.prefs(), r = host.getBoundingClientRect();
    const home = !!host.closest('.home-sky');
    try {
      Sky.render(host, { now: Date.now(), place: p.place, weather: Sky.weatherNow(p), width: home ? r.width : undefined, height: home ? r.height : undefined, hol: HL.get(), play: o.play || 0, live: o.live || 0, tap: !home });
    } catch (e) { console.warn('sky', e); }
  };
  /** Yom HaAtzmaut comes in: the grey goes slowly, the whole screen at once (a crossfade of a few seconds where the
   *  browser has one, View Transitions), then the flags. Without one, the colours just come. */
  function colorsBack(draw) {
    const de = document.documentElement;
    const swap = () => { de.classList.remove('hol-grey'); draw(); };
    if (typeof document.startViewTransition !== 'function' || !(root.Fx ? root.Fx.motion() : true)) { swap(); return; }
    de.classList.add('vt-colors');
    try {
      const vt = document.startViewTransition(swap);
      vt.finished.finally(() => de.classList.remove('vt-colors'));
    } catch (e) { de.classList.remove('vt-colors'); swap(); }
  }

  /** Starts watching the clock (once the app is up; the opening calls the parts it needs itself). */
  HL.start = function () {
    if (HL.started) return;
    HL.started = true;
    cur = HL.get();
    tick();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { memo = null; tick(); } });
  };

  // before the first frame of the opening: the grey of a memorial day, and Yom Kippur's screen (not on a first visit,
  // where the language doors are the whole screen: the app looks once it starts, and the doors stay as light as they are)
  if (!document.documentElement.classList.contains('lp-bare')) try {
    const l0 = HL.get();
    HL.paint(l0);
    if (on(l0) && l0.screen) HL.yk(l0);
  } catch (e) { console.warn('holiday', e); }
})(typeof window !== 'undefined' ? window : globalThis);
