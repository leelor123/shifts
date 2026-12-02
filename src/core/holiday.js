/* ============================================================
 * holiday.js — which holiday look the app wears right now (the user's plan, 2 Dec 2026: HOLIDAY-THEMES-PLAN.md).
 *
 * One answer for a moment, a city and a language: a festival (a drawing in the sky, a sticker on the main button, a
 * greeting, the coin in costume), a memorial day (grey, a candle, the sirens), Yom Kippur (one white screen while the
 * fast lasts) or nothing. Pure and offline: the Hebrew dates and the sun's times come from hebcal.js, Ramadan and the
 * two Eids from the phone's own Islamic calendar (Intl, umm al-qura), with a tabular one where the phone has none.
 *
 *  - Each holiday is a window [start, end) cut into parts (the eve, the night the candles burn, the seder...), so the
 *    look at any minute is the part it falls in, and `next` is the next minute anything changes.
 *  - One holiday at a time: a memorial day first, then Yom Kippur, then a festival, last the summer holiday.
 *  - Languages: the Israeli days in he/en/ru/fr/es/am (Russian also Novy God, Amharic also Sigd); Arabic: Ramadan, the
 *    two Eids and the summer holiday.
 *  - Times are the city's (sunset, nightfall at 8.5°, candle lighting with the city's minutes), Tel Aviv without one.
 * ============================================================ */
(function (root) {
  'use strict';
  const U = root.U, HC = root.HebCal;
  const MIN = 60000, DAY = 86400000;
  const M = HC.MONTHS;
  // i18n-keep-start the city names are keys (the settings keep them in Hebrew), never shown from here
  const TLV = { name: 'תל אביב-יפו', lat: 32.0809, lon: 34.7806 };
  const JERUSALEM = 'ירושלים';
  // i18n-keep-end
  const IL = ['he', 'en', 'ru', 'fr', 'es', 'am'];
  // what can be seen in each class: 0 memorial, 1 Yom Kippur, 2 festival, 3 the summer holiday
  const CLS = { memorial: 0, grey: 0, yk: 1, fest: 2, summer: 3 };

  /* ---------------- the words ---------------- */
  // the greeting (it replaces "good morning"/"good evening"), and on a memorial day the day's name (no first name)
  const GREET = {
    hanukkah: 'חנוכה שמח', tubishvat: 'ט״ו בשבט שמח', purim: 'פורים שמח', pesach: 'חג פסח שמח', mimouna: 'תרבחו ותסעדו',
    shoah: 'יום השואה', zikaron: 'יום הזיכרון', atzmaut: 'חג עצמאות שמח', lagbaomer: 'ל״ג בעומר שמח',
    shavuot: 'חג שבועות שמח', summer: 'חופש נעים', tishabav: 'תשעה באב', tubeav: 'ט״ו באב שמח', rosh: 'שנה טובה',
    oct7: '7 באוקטובר', ykeve: 'צום קל', sukkot: 'חג סוכות שמח', simchat: 'חג שמח',
    ironswords: 'יום הזיכרון לחללי חרבות ברזל',
  };
  // greetings seen in one language only, in that language's own words
  // i18n-keep-start
  const OWN = { novygod: 'С Новым годом', sigd: 'እንኳን ለሲግድ በዓል አደረሳችሁ', ramadan: 'رمضان كريم', eidfitr: 'عيد مبارك', eidadha: 'عيد أضحى مبارك' };
  // i18n-keep-end

  /* ---------------- the place and its sun ---------------- */
  function geo(place) {
    const p = place && place.lat ? place : TLV;
    let candle = 18;
    try { const c = HC.findCity(p.name); if (c && c.name === p.name && c.candle) candle = +c.candle; } catch (e) { /* 18 */ }
    return { name: p.name || '', lat: +p.lat, lon: +p.lon, candle };
  }
  const D0 = (k) => U.dayStart(k);
  const D1 = (k) => U.dayStart(U.addDays(k, 1));
  const add = U.addDays;
  function suns(g) {
    const memo = new Map();
    const get = (k, f) => { const id = f + k; if (!memo.has(id)) memo.set(id, f === 'S' ? Math.round(HC.sunset(k, g.lat, g.lon) / MIN) * MIN
      : f === 'R' ? Math.round(HC.sunrise(k, g.lat, g.lon) / MIN) * MIN
        : f === 'T' ? Math.ceil(HC.tzeit(k, g.lat, g.lon, 8.5) / MIN) * MIN
          : Math.floor((HC.sunset(k, g.lat, g.lon) - g.candle * MIN) / MIN) * MIN); return memo.get(id); };
    // sunset, sunrise, nightfall (tzeit), candle lighting
    return { S: (k) => get(k, 'S'), R: (k) => get(k, 'R'), T: (k) => get(k, 'T'), C: (k) => get(k, 'C') };
  }
  const heb = (hy, m, d) => HC.hebToKey(hy, m, d);
  const hebYearOf = (k) => HC.hebrewFromFixed(HC.keyToRd(k)).y;

  /* ---------------- the holidays of one Hebrew year ---------------- */
  // a window: { id, cls, langs, start, end, parts: [{ from, to, part, lit, candles, siren }] }
  function win(id, cls, start, end, parts, extra) {
    const w = Object.assign({ id, cls, langs: IL, start, end, parts: parts || [{ from: start, to: end }] }, extra);
    w.parts = w.parts.filter((p) => p.to > p.from);
    return w;
  }
  /** night and day by the sun: parts that say lit = true from sunset to sunrise */
  function dayNight(start, end, s) {
    const out = [];
    let k = U.epochKey(start - DAY);
    for (let i = 0; i < 400 && D0(k) < end; i++, k = add(k, 1)) {
      out.push({ from: s.R(k), to: s.S(k), lit: false }, { from: s.S(k), to: s.R(add(k, 1)), lit: true });
    }
    return clip(out, start, end);
  }
  function clip(parts, start, end) {
    return parts.map((p) => Object.assign({}, p, { from: Math.max(p.from, start), to: Math.min(p.to, end) })).filter((p) => p.to > p.from);
  }
  /** a memorial day: grey from sunset to nightfall, sirens at their minutes */
  function memorial(id, k, s, sirens, whole) {
    const start = whole ? D0(k) : s.S(add(k, -1)), end = whole ? D1(k) : s.T(k);
    const parts = [];
    let t = start;
    for (const [day, hm, ms] of sirens || []) {
      const at = U.toEpoch(day, hm);
      if (at < start || at >= end) continue;
      parts.push({ from: t, to: at }, { from: at, to: at + ms, siren: ms });
      t = at + ms;
    }
    parts.push({ from: t, to: end });
    return win(id, CLS.memorial, start, end, parts, { kind: 'memorial', candle: true });
  }

  function hebrewYear(hy, g) {
    const s = suns(g), out = [];
    // Rosh Hashana: the eve's morning to nightfall of the second day
    const rh = heb(hy, M.TISHREI, 1);
    out.push(win('rosh', CLS.fest, D0(add(rh, -1)), s.T(add(rh, 1))));
    // Yom Kippur: the eve's morning "easy fast"; from candle lighting to nightfall, the screen
    const yk = heb(hy, M.TISHREI, 10), ye = add(yk, -1);
    out.push(win('yk', CLS.yk, D0(ye), s.T(yk), [{ from: D0(ye), to: s.C(ye), part: 'eve' }, { from: s.C(ye), to: s.T(yk), part: 'fast' }], { kind: 'yk' }));
    // Sukkot to Simchat Torah: the sukkah, lit at night; Simchat Torah from the sunset before it
    const sk = heb(hy, M.TISHREI, 15), sk22 = add(sk, 7);
    out.push(win('sukkot', CLS.fest, D0(add(sk, -1)), s.T(sk22),
      dayNight(D0(add(sk, -1)), s.S(add(sk22, -1)), s).concat([{ from: s.S(add(sk22, -1)), to: s.T(sk22), part: 'simchat', lit: true }])));
    // the state's memorial day for the Swords of Iron war, 24 Tishrei (Friday or Saturday: the Sunday after)
    let iw = heb(hy, M.TISHREI, 24);
    if (U.dow(iw) === 5) iw = add(iw, 2); else if (U.dow(iw) === 6) iw = add(iw, 1);
    out.push(memorial('ironswords', iw, s));
    // Sigd, 29 Cheshvan, the whole day (Amharic)
    const sg = heb(hy, M.MARHESHVAN, 29);
    out.push(win('sigd', CLS.fest, D0(sg), D1(sg), null, { langs: ['am'] }));
    // Hanukkah: the eve's morning to nightfall of the eighth day; the candles of each night burn from their lighting
    // (sunset; Friday before Shabbat comes in; Saturday when it goes out) to the next sunrise
    const h1 = heb(hy, M.KISLEV, 25), he = add(h1, -1), h8 = add(h1, 7);
    const light = (d) => (U.dow(d) === 5 ? s.C(d) : U.dow(d) === 6 ? s.T(d) : s.S(d));
    const hp = [];
    let t = D0(he);
    for (let n = 1; n <= 8; n++) {
      const d = add(he, n - 1), at = light(d), out1 = s.R(add(d, 1));
      hp.push({ from: t, to: at, lit: false, candles: n }, { from: at, to: out1, lit: true, candles: n });
      t = out1;
    }
    hp.push({ from: t, to: s.T(h8), lit: false, candles: 8 });
    out.push(win('hanukkah', CLS.fest, D0(he), s.T(h8), hp));
    // Tu BiShvat
    const tb = heb(hy, M.SHEVAT, 15);
    out.push(win('tubishvat', CLS.fest, D0(add(tb, -1)), s.T(tb)));
    // Purim, 14 Adar (Adar II in a leap year): the eve's morning to the end of the day; Jerusalem also Shushan Purim
    const pu = heb(hy, HC.isLeap(hy) ? M.ADARII : M.ADAR, 14);
    out.push(win('purim', CLS.fest, D0(add(pu, -1)), D1(g.name === JERUSALEM ? add(pu, 1) : pu), null, { costume: ['clown', 'pirate', 'astronaut', 'wizard'][hy % 4] }));
    // Pesach: the eve, the seder night (the cup), the days (the 7th from the sunset before it: the sea parts), and the
    // Mimouna from nightfall of the 7th day to the end of the next (after Shabbat when the 7th day is a Friday)
    const p1 = heb(hy, M.NISAN, 15), pe = add(p1, -1), p7 = add(p1, 6), fri = U.dow(p7) === 5;
    const pdEnd = fri ? s.T(add(p7, 1)) : s.T(p7), mk = fri ? add(p7, 2) : add(p7, 1);
    out.push(win('pesach', CLS.fest, D0(pe), D1(mk), [
      { from: D0(pe), to: s.S(pe), part: 'eve' }, { from: s.S(pe), to: s.R(p1), part: 'seder', lit: true },
      { from: s.R(p1), to: s.S(add(p7, -1)), part: 'days' }, { from: s.S(add(p7, -1)), to: s.T(p7), part: 'seventh' },
      { from: s.T(p7), to: pdEnd, part: 'days' }, { from: pdEnd, to: D1(mk), part: 'mimouna' }]));
    // Yom HaShoah, 27 Nisan (Friday: the Thursday before; Sunday: the Monday after); the siren at 10:00, two minutes
    let sh = heb(hy, M.NISAN, 27);
    if (U.dow(sh) === 5) sh = add(sh, -1); else if (U.dow(sh) === 0) sh = add(sh, 1);
    out.push(memorial('shoah', sh, s, [[sh, '10:00', 2 * MIN]]));
    // Yom HaZikaron and Yom HaAtzmaut, as hebcal moves them; the sirens at 20:00 (a minute) and 11:00 (two)
    // (hebcal's rule, here so the year's whole list is not made: 5 Iyyar, Friday or Shabbat to Thursday, Monday to Tuesday)
    let atRd = HC.fixedFromHebrew(hy, M.IYYAR, 5);
    const aw = ((atRd % 7) + 7) % 7; // 0 Sunday
    if (aw === 5) atRd -= 1; else if (aw === 6) atRd -= 2; else if (aw === 1) atRd += 1;
    const at = HC.rdToKey(atRd), zk = add(at, -1);
    out.push(memorial('zikaron', zk, s, [[add(zk, -1), '20:00', MIN], [zk, '11:00', 2 * MIN]]));
    out.push(win('atzmaut', CLS.fest, s.T(zk), D1(at), dayNight(s.T(zk), D1(at), s), { after: 'zikaron' }));
    // Lag BaOmer, 18 Iyyar: the woodpile on the eve, the bonfire from sunset all night, embers the next day; on a
    // Sunday the bonfires wait for its own evening (Shabbat before it)
    const lb = heb(hy, M.IYYAR, 18), sun = U.dow(lb) === 0, fire = sun ? lb : add(lb, -1);
    out.push(win('lagbaomer', CLS.fest, D0(add(lb, -1)), s.T(add(fire, 1)), [
      { from: D0(add(lb, -1)), to: s.S(fire), part: 'wood' }, { from: s.S(fire), to: s.R(add(fire, 1)), part: 'fire', lit: true },
      { from: s.R(add(fire, 1)), to: s.T(add(fire, 1)), part: 'embers' }]));
    // Shavuot, 6 Sivan
    const sv = heb(hy, M.SIVAN, 6);
    out.push(win('shavuot', CLS.fest, D0(add(sv, -1)), s.T(sv)));
    // Tisha B'Av (put off to Sunday when it falls on Shabbat): grey, no candle, no siren
    let av = heb(hy, M.AV, 9);
    if (U.dow(av) === 6) av = add(av, 1);
    out.push(win('tishabav', CLS.memorial, s.S(add(av, -1)), s.T(av), null, { kind: 'grey' }));
    // Tu B'Av, the whole day
    const ta = heb(hy, M.AV, 15);
    out.push(win('tubeav', CLS.fest, D0(ta), D1(ta)));
    return out;
  }
  /** the civil ones of a Gregorian year */
  function civilYear(gy, g) {
    const s = suns(g), out = [];
    const k = (m, d) => gy + '-' + U.pad(m) + '-' + U.pad(d);
    // Novy God (Russian): 31 December and 1 January, the tree's lights on at night
    out.push(win('novygod', CLS.fest, D0(k(12, 31)), D1(add(k(12, 31), 1)), dayNight(D0(k(12, 31)), D1(add(k(12, 31), 1)), s), { langs: ['ru'], over: 'hanukkah' }));
    // the summer holiday, the first week of July, every language
    out.push(win('summer', CLS.summer, D0(k(7, 1)), D1(k(7, 7)), dayNight(D0(k(7, 1)), D1(k(7, 7)), s), { langs: IL.concat('ar') }));
    // 7 October, the whole day
    out.push(memorial('oct7', k(10, 7), s, null, true));
    return out;
  }

  /* ---------------- Ramadan and the two Eids (Arabic) ---------------- */
  let islamicFmt;
  /** { y, m, d } of the Islamic date of a day: the phone's umm al-qura calendar, else the tabular one */
  const isl = new Map();
  function islamic(k) {
    if (!isl.has(k)) { if (isl.size > 3000) isl.clear(); isl.set(k, islamic0(k)); }
    return isl.get(k);
  }
  function islamic0(k) {
    const noon = new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10), 12);
    if (islamicFmt === undefined) {
      islamicFmt = null;
      for (const cal of ['islamic-umalqura', 'islamic-civil']) {
        try {
          const f = new Intl.DateTimeFormat('en-u-ca-' + cal, { day: 'numeric', month: 'numeric', year: 'numeric' });
          if (f.resolvedOptions().calendar === cal) { islamicFmt = f; break; }
        } catch (e) { /* not this one */ }
      }
    }
    if (islamicFmt) {
      try {
        const o = {};
        islamicFmt.formatToParts(noon).forEach((p) => { o[p.type] = p.value; });
        const r = { y: parseInt(o.year, 10), m: parseInt(o.month, 10), d: parseInt(o.day, 10) };
        if (r.y && r.m && r.d) return r;
      } catch (e) { /* the tabular one */ }
    }
    // the tabular (arithmetic) Islamic calendar, from the Julian day
    const jd = Math.floor(HC.keyToRd(k)) + 1721424.5 + .5;
    const l0 = Math.floor(jd) - 1948440 + 10632, n = Math.floor((l0 - 1) / 10631), l1 = l0 - 10631 * n + 354;
    const j = Math.floor((10985 - l1) / 5316) * Math.floor((50 * l1) / 17719) + Math.floor(l1 / 5670) * Math.floor((43 * l1) / 15238);
    const l2 = l1 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
    const m = Math.floor((24 * l2) / 709), d = l2 - Math.floor((709 * m) / 24), y = 30 * n + j - 30;
    return { y, m, d };
  }
  /** the first day (a date key) of Islamic month m of year y, found from the phone's calendar near day k0 (h0 its date):
   *  estimated by the mean month, then put right in a few steps (each step asks the calendar once) */
  function monthStart(y, m, k0, h0) {
    let k = add(k0, Math.round(((y - h0.y) * 12 + (m - h0.m)) * 29.5306 - (h0.d - 1)));
    for (let i = 0; i < 8; i++) {
      const h = islamic(k), dm = (h.y - y) * 12 + (h.m - m);
      if (dm === 0 && h.d === 1) return k;
      k = dm === 0 ? add(k, -(h.d - 1)) : dm < 0 ? add(k, 31 - h.d) : add(k, -h.d);
    }
    return k;
  }
  /** Ramadan (the whole of month 9), Eid al-Fitr (1–3 of month 10) and Eid al-Adha (10–13 of month 12) near a day
   *  (asked of the calendar a few times, not day by day: each answer costs the phone time at the start) */
  function islamicNear(k0, g) {
    const s = suns(g), out = [], h0 = islamic(k0);
    for (const y of [h0.y - 1, h0.y, h0.y + 1]) {
      const r1 = monthStart(y, 9, k0, h0), sh = monthStart(y, 10, k0, h0), dh = monthStart(y, 12, k0, h0);
      const near = (k) => Math.abs(U.diffDays(k0, k)) < 60;
      const one = (id, from, to) => { if (near(from) || near(to)) out.push(win(id, CLS.fest, D0(from), D0(to), dayNight(D0(from), D0(to), s), { langs: ['ar'] })); };
      one('ramadan', r1, sh);
      one('eidfitr', sh, add(sh, 3));
      one('eidadha', add(dh, 9), add(dh, 13));
    }
    return out;
  }

  /* ---------------- the look at a moment ---------------- */
  const cache = new Map();
  const memo = (key, fn) => { if (!cache.has(key)) { if (cache.size > 400) cache.clear(); cache.set(key, fn()); } return cache.get(key); };
  /** every holiday window near a day (the Hebrew years and Gregorian years around it), for one place */
  function near(k, g, lang) {
    const pl = '|' + g.name + '|' + g.lat + '|' + g.lon + '|' + g.candle, ar = lang === 'ar';
    return memo('n' + k + pl + (ar ? '|ar' : ''), () => {
      const hy = hebYearOf(k), gy = +k.slice(0, 4);
      let all = [];
      for (const y of [hy - 1, hy, hy + 1]) all = all.concat(memo('h' + y + pl, () => hebrewYear(y, g)));
      for (const y of [gy - 1, gy, gy + 1]) all = all.concat(memo('c' + y + pl, () => civilYear(y, g)));
      // (Ramadan and the Eids are seen in Arabic only: the calendar is not asked otherwise)
      return ar ? all.concat(islamicNear(k, g)) : all;
    });
  }
  const langOk = (w, lang) => w.langs.includes(IL.includes(lang) || lang === 'ar' ? lang : 'he');
  /** the one window that is seen at `now` (or none) among windows */
  function pick(ws, now) {
    let best = null;
    for (const w of ws) {
      if (now < w.start || now >= w.end) continue;
      if (!best || w.cls < best.cls || (w.cls === best.cls && w.over === best.id)) best = w;
    }
    return best;
  }

  /**
   * The look at `now` (epoch ms). o: { lang, place: {name, lat, lon}, on (false: the switch is off) }.
   * Returns null, or { id, kind: 'fest'|'memorial'|'grey'|'yk', part, lit, candles, siren (ms, while one sounds),
   *   greet, sticker, costume (null on memorial days), name (true: the first name follows the greeting), screen (Yom
   *   Kippur's white screen), until (the fast's end, for the screen), start, end, next (the next minute anything changes),
   *   sig (a short string: two looks with the same sig draw the same) }.
   */
  function at(now, o) {
    o = o || {};
    if (o.on === false) return null;
    const lang = o.lang || 'he', g = geo(o.place), k = U.epochKey(now);
    const ws = near(k, g, lang).filter((w) => langOk(w, lang));
    const w = pick(ws, now);
    // the next change: the next start or end of any window, or of a part of the one seen
    // (at most a month ahead: Ramadan and the Eids are only looked for 45 days around today)
    let next = D0(add(k, 30));
    for (const x of ws) { if (x.start > now && x.start < next) next = x.start; if (x.end > now && x.end < next) next = x.end; }
    if (!w) return { none: true, next };
    const p = w.parts.find((x) => now >= x.from && now < x.to) || {};
    for (const x of w.parts) { if (x.from > now && x.from < next) next = x.from; if (x.to > now && x.to < next) next = x.to; }
    const kind = w.kind || 'fest';
    const id = w.id === 'pesach' && p.part === 'mimouna' ? 'mimouna' : w.id === 'sukkot' && p.part === 'simchat' ? 'simchat'
      : w.id === 'yk' && p.part === 'eve' ? 'ykeve' : w.id;
    const fest = kind === 'fest';
    const look = {
      id, base: w.id, kind, part: p.part || '', lit: !!p.lit, candles: p.candles || 0, siren: p.siren || 0,
      greet: OWN[id] || GREET[id] || (id === 'yk' ? GREET.ykeve : ''),
      // memorial days, the fast and its eve: none of the festive touches
      sticker: fest ? (id === 'simchat' ? 'sukkot' : id) : null,
      costume: fest ? (w.costume ? 'purim-' + w.costume : id === 'mimouna' ? 'pesach' : id === 'simchat' ? 'sukkot' : id) : null,
      art: id === 'ykeve' ? null : id === 'mimouna' || id === 'simchat' ? w.id : id,
      name: fest || id === 'ykeve',
      screen: id === 'yk' && p.part === 'fast',
      candle: !!w.candle, grey: kind === 'memorial' || kind === 'grey',
      start: w.start, end: w.end, until: w.id === 'yk' ? w.end : 0, after: w.after || '',
      next,
    };
    look.sig = [look.id, look.part, look.lit ? 1 : 0, look.candles, look.siren ? 1 : 0].join(':');
    return look;
  }

  /** Every window seen in a language between two moments (the tests' time machine, the settings preview):
   *  [{ id, start, end, kind }] in order, overlaps already settled (each minute belongs to one). */
  function list(from, to, o) {
    o = o || {};
    const out = [];
    let t = from;
    for (let i = 0; i < 5000 && t < to; i++) {
      const l = at(t, Object.assign({}, o, { on: true }));
      const id = l.none ? null : l.id;
      const last = out[out.length - 1];
      if (id && last && last.id === id && last.end === t) last.end = Math.min(l.next, to);
      else if (id) out.push({ id, kind: l.kind, start: t, end: Math.min(l.next, to) });
      t = l.next;
    }
    return out;
  }

  /** The minutes notifications keep quiet between two moments: [{ from, to, what: 'all' | 'daily' }] — the fast (all), a
   *  siren (all), a memorial day or Tisha B'Av (the daily message). Nothing with the switch off or in Arabic. */
  function quiet(from, to, o) {
    o = o || {};
    if (o.on === false || o.lang === 'ar') return [];
    const out = [];
    let t = from;
    for (let i = 0; i < 2000 && t < to; i++) {
      const l = at(t, o);
      const end = Math.min(l.next, to);
      if (!l.none) {
        if (l.screen || l.siren) out.push({ from: t, to: end, what: 'all' });
        else if (l.grey) out.push({ from: t, to: end, what: 'daily' });
      }
      t = l.next;
    }
    return out;
  }

  /** The planned notifications without the quiet ones: [{ at, alert }] less those inside the fast or a siren, and the
   *  daily message on a memorial day. q: quiet(...). */
  function mute(list, q) {
    if (!q || !q.length) return list;
    return list.filter((x) => !q.some((w) => x.at >= w.from && x.at < w.to && (w.what === 'all' || (x.alert && x.alert.type === 'daily'))));
  }

  /** The fast's end as the screen says it: "19:05" */
  const hm = (ms) => U.epochHM(ms);

  root.Holiday = { at, list, quiet, mute, islamic, geo, hm, GREET, OWN, IL };
})(typeof window !== 'undefined' ? window : globalThis);
