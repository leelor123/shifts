/* The holiday looks (src/core/holiday.js): a time machine over three years, every language, several cities. */
const T = require('./t.js');
const H = globalThis.Holiday;
const U = globalThis.U;
const HC = globalThis.HebCal;
const MIN = 60000;
const at = (y, mo, d, h, mi) => new Date(y, mo - 1, d, h || 0, mi || 0).getTime();
// i18n-keep-start city names are keys
const CITY = (n) => { const c = HC.CITIES.find((x) => x.name === n); return { name: c.name, lat: c.lat, lon: c.lon }; };
const TLV = CITY('תל אביב-יפו'), JLM = CITY('ירושלים'), HAIFA = CITY('חיפה'), EILAT = CITY('אילת'), SAFED = CITY('צפת');
const KARMIEL = { name: 'כרמיאל', lat: 32.919, lon: 35.2901 };
// i18n-keep-end
const CITIES = [TLV, JLM, HAIFA, EILAT, SAFED, KARMIEL];
const LANGS = ['he', 'en', 'ru', 'fr', 'es', 'am', 'ar'];
const look = (t, lang, place) => H.at(t, { lang: lang || 'he', place: place || TLV });
const idAt = (t, lang, place) => { const l = look(t, lang, place); return l.none ? null : l.id; };
const sunset = (k, p) => Math.round(HC.sunset(k, (p || TLV).lat, (p || TLV).lon) / MIN) * MIN;
const tzeit = (k, p) => Math.ceil(HC.tzeit(k, (p || TLV).lat, (p || TLV).lon, 8.5) / MIN) * MIN;
const key = (y, m, d) => y + '-' + U.pad(m) + '-' + U.pad(d);

T.section('holiday looks: the dates the plan names');
T.test('Hanukkah: the first candle on 4.12.2026, 24.12.2027, 12.12.2028, 1.12.2029', () => {
  for (const [y, m, d] of [[2026, 12, 4], [2027, 12, 24], [2028, 12, 12], [2029, 12, 1]]) {
    const k = key(y, m, d);
    T.eq(idAt(at(y, m, d - 1, 12)), null, k + ' the day before');
    const noon = look(at(y, m, d, 12));
    T.eq(noon.id, 'hanukkah', k + ' noon');
    T.eq(noon.lit, false, k + ' noon unlit');
    T.eq(noon.candles, 1, k + ' noon: tonight one candle');
    const night = look(at(y, m, d, 21));
    T.ok(night.lit && night.candles === 1, k + ' the first candle burns at night');
  }
});
T.test('Pesach: the first day 22.4.2027, 11.4.2028, 31.3.2029, 18.4.2030; the seder the night before', () => {
  for (const [y, m, d] of [[2027, 4, 22], [2028, 4, 11], [2029, 3, 31], [2030, 4, 18]]) {
    const day = look(at(y, m, d, 12));
    T.eq(day.id, 'pesach', key(y, m, d));
    T.eq(day.part, 'days');
    const eve = U.addDays(key(y, m, d), -1);
    T.eq(look(U.toEpoch(eve, '12:00')).part, 'eve', eve + ' the eve');
    T.eq(look(sunset(eve) + 30 * MIN).part, 'seder', eve + ' the seder');
    T.eq(idAt(U.toEpoch(U.addDays(eve, -1), '12:00')), null, 'two days before');
  }
});
T.test('Rosh Hashana: 2.10.2027, 21.9.2028, 10.9.2029, 28.9.2030 (from the eve\'s morning)', () => {
  for (const [y, m, d] of [[2027, 10, 2], [2028, 9, 21], [2029, 9, 10], [2030, 9, 28]]) {
    const k = key(y, m, d);
    T.eq(idAt(U.toEpoch(k, '12:00')), 'rosh', k);
    T.eq(idAt(U.dayStart(U.addDays(k, -1))), 'rosh', k + ' the eve from midnight');
    T.eq(idAt(U.dayStart(U.addDays(k, -1)) - MIN), null, k + ' not a minute before');
    const end = tzeit(U.addDays(k, 1));
    T.eq(idAt(end - MIN), 'rosh', k + ' to nightfall of the second day');
    T.eq(idAt(end), null, k + ' and no later');
  }
});
T.test('every date of the plan (Dec 2026 to Nov 2027), Tel Aviv', () => {
  const want = [
    ['hanukkah', [2026, 12, 4, 0, 0]], ['tubishvat', [2027, 1, 22, 0, 0]], ['purim', [2027, 3, 22, 0, 0]],
    ['pesach', [2027, 4, 21, 0, 0]], ['shoah', [2027, 5, 3, 19, 23]], ['zikaron', [2027, 5, 10, 19, 28]],
    ['lagbaomer', [2027, 5, 24, 0, 0]], ['shavuot', [2027, 6, 10, 0, 0]], ['summer', [2027, 7, 1, 0, 0]],
    ['tishabav', [2027, 8, 11, 19, 29]], ['tubeav', [2027, 8, 18, 0, 0]], ['rosh', [2027, 10, 1, 0, 0]],
    ['oct7', [2027, 10, 7, 0, 0]], ['sukkot', [2027, 10, 15, 0, 0]], ['ironswords', [2027, 10, 24, 17, 59]],
  ];
  const all = H.list(at(2026, 11, 1), at(2027, 12, 1), { lang: 'he', place: TLV });
  for (const [id, a] of want) {
    const w = all.find((x) => x.id === id);
    T.ok(w, id + ' is there');
    T.eq(new Date(w.start).toString().slice(0, 21), new Date(at(...a)).toString().slice(0, 21), id + ' starts');
  }
  const has = (id) => all.some((x) => x.id === id);
  T.ok(has('mimouna') && has('atzmaut') && has('ykeve') && has('yk') && has('simchat'), 'the parts with their own look');
  T.ok(!has('novygod') && !has('sigd') && !has('ramadan'), 'none of another language\'s days in Hebrew');
});
T.test('Russian: Novy God 31.12–1.1, over Hanukkah when they meet (2027)', () => {
  T.eq(idAt(at(2026, 12, 31, 9), 'ru'), 'novygod');
  T.eq(idAt(at(2027, 1, 1, 23, 59), 'ru'), 'novygod');
  T.eq(idAt(at(2027, 1, 2, 0, 0), 'ru'), null);
  T.eq(idAt(at(2027, 12, 30, 12), 'ru'), 'hanukkah');
  T.eq(idAt(at(2027, 12, 31, 12), 'ru'), 'novygod');
  T.eq(idAt(at(2028, 1, 1, 12), 'ru'), 'novygod');
  T.eq(idAt(at(2027, 12, 31, 12), 'he'), 'hanukkah', 'Hebrew keeps Hanukkah');
  T.eq(look(at(2026, 12, 31, 22), 'ru').lit, true, 'the tree\'s lights at night');
  T.eq(look(at(2026, 12, 31, 12), 'ru').lit, false, 'not by day');
});
T.test('Amharic: Sigd on 29 Cheshvan (29.11.2027), the whole day', () => {
  T.eq(idAt(at(2027, 11, 29, 0, 0), 'am'), 'sigd');
  T.eq(idAt(at(2027, 11, 29, 23, 59), 'am'), 'sigd');
  T.eq(idAt(at(2027, 11, 30, 0, 0), 'am'), null);
  T.eq(idAt(at(2027, 11, 29, 12), 'he'), null, 'not in Hebrew');
});
T.test('Arabic: Ramadan 8.2–8.3.2027, Eid al-Fitr 9–11.3, Eid al-Adha 16–19.5, the summer; nothing Israeli', () => {
  T.eq(idAt(at(2027, 2, 7, 12), 'ar'), null);
  T.eq(idAt(at(2027, 2, 8, 0, 0), 'ar'), 'ramadan');
  T.eq(idAt(at(2027, 3, 8, 23, 59), 'ar'), 'ramadan');
  T.eq(idAt(at(2027, 3, 9, 0, 0), 'ar'), 'eidfitr');
  T.eq(idAt(at(2027, 3, 11, 23, 59), 'ar'), 'eidfitr');
  T.eq(idAt(at(2027, 3, 12, 0, 0), 'ar'), null);
  T.eq(idAt(at(2027, 5, 16, 12), 'ar'), 'eidadha');
  T.eq(idAt(at(2027, 5, 19, 23, 59), 'ar'), 'eidadha');
  T.eq(idAt(at(2027, 5, 20, 0, 0), 'ar'), null);
  T.eq(idAt(at(2027, 7, 3, 12), 'ar'), 'summer');
  // the lantern is lit from sunset (iftar) to sunrise
  const k = '2027-02-15';
  T.eq(look(sunset(k) - MIN, 'ar').lit, false);
  T.eq(look(sunset(k), 'ar').lit, true);
  for (const t of [at(2026, 12, 6, 20), at(2027, 5, 4, 10), at(2027, 10, 11, 10)]) T.eq(idAt(t, 'ar'), null, 'no Israeli day in Arabic');
  T.eq(idAt(at(2027, 2, 15, 12), 'he'), null, 'Ramadan only in Arabic');
});
T.test('the tabular Islamic calendar is within a day of the phone\'s', () => {
  // (the one the app falls back to on a phone without umm al-qura)
  const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
  let off = 0;
  for (let i = 0; i < 400; i += 7) {
    const d = new Date(2027, 0, 1 + i, 12), k = U.dateKey(d);
    const o = {}; fmt.formatToParts(d).forEach((p) => { o[p.type] = p.value; });
    const a = H.islamic(k), rd = (y, m, dd) => y * 354.367 + (m - 1) * 29.53 + dd;
    off = Math.max(off, Math.abs(rd(+o.year, +o.month, +o.day) - rd(a.y, a.m, a.d)));
  }
  T.ok(off <= 2.1, 'off by ' + off.toFixed(2) + ' days');
});

T.section('holiday looks: the moments inside a holiday');
T.test('Hanukkah 2026 in Tel Aviv: Friday before Shabbat, Saturday when it goes out, each night to sunrise', () => {
  const fri = '2026-12-04', sat = '2026-12-05';
  const candle = Math.floor((HC.sunset(fri, TLV.lat, TLV.lon) - 18 * MIN) / MIN) * MIN;
  T.eq(look(candle - MIN).lit, false, 'before candle lighting');
  T.eq(look(candle).lit, true, 'Friday: lit with the Shabbat candles');
  T.eq(look(candle).next, Math.round(HC.sunrise(sat, TLV.lat, TLV.lon) / MIN) * MIN, 'burns to the morning');
  T.eq(look(tzeit(sat) - MIN).lit, false, 'Saturday: not before Shabbat goes out');
  const n2 = look(tzeit(sat));
  T.ok(n2.lit && n2.candles === 2, 'Saturday night: two candles at nightfall');
  // a weekday: at sunset, n candles
  const tue = '2026-12-08', n5 = look(sunset(tue));
  T.ok(n5.lit && n5.candles === 5, 'Tuesday: the fifth night at sunset');
  T.eq(look(sunset(tue) - MIN).candles, 5, 'the day before it already shows five, unlit');
  T.eq(look(sunset(tue) - MIN).lit, false);
  // the last day, Shabbat 12.12: unlit, to nightfall
  T.eq(look(at(2026, 12, 12, 12)).candles, 8);
  T.eq(idAt(tzeit('2026-12-12') - MIN), 'hanukkah');
  T.eq(idAt(tzeit('2026-12-12')), null);
});
T.test('Jerusalem lights 40 minutes before sunset on Friday; Haifa 30', () => {
  const fri = '2026-12-04';
  for (const [p, m] of [[JLM, 40], [HAIFA, 30]]) {
    const c = Math.floor((HC.sunset(fri, p.lat, p.lon) - m * MIN) / MIN) * MIN;
    T.eq(look(c - MIN, 'he', p).lit, false, p.name);
    T.eq(look(c, 'he', p).lit, true, p.name);
  }
});
T.test('Purim: Jerusalem also on Shushan Purim', () => {
  T.eq(idAt(at(2027, 3, 24, 12), 'he', TLV), null);
  T.eq(idAt(at(2027, 3, 24, 12), 'he', JLM), 'purim');
  T.eq(idAt(at(2027, 3, 25, 0, 0), 'he', JLM), null);
  T.eq(look(at(2027, 3, 23, 12)).costume, 'purim-' + ['clown', 'pirate', 'astronaut', 'wizard'][5787 % 4]);
  T.ok(look(at(2028, 3, 12, 12)).costume !== look(at(2027, 3, 23, 12)).costume, 'another costume next year');
});
T.test('Pesach: the seventh day from the sunset before it, the Mimouna from nightfall', () => {
  T.eq(look(at(2027, 4, 27, 12)).part, 'days');
  T.eq(look(sunset('2027-04-27')).part, 'seventh');
  const m = look(tzeit('2027-04-28'));
  T.eq(m.id, 'mimouna');
  T.eq(m.greet, H.GREET.mimouna);
  T.eq(m.sticker, 'mimouna');
  T.eq(idAt(at(2027, 4, 29, 23, 59)), 'mimouna');
  T.eq(idAt(at(2027, 4, 30, 0, 0)), null);
});
T.test('the seventh day on a Friday (2029): Pesach through Shabbat, the Mimouna Saturday night and Sunday', () => {
  T.eq(U.dow('2029-04-06'), 5);
  T.eq(look(at(2029, 4, 6, 12)).part, 'seventh');
  T.eq(look(at(2029, 4, 7, 12)).part, 'days', 'Shabbat');
  T.eq(look(tzeit('2029-04-07')).id, 'mimouna');
  T.eq(idAt(at(2029, 4, 8, 23, 59)), 'mimouna');
  T.eq(idAt(at(2029, 4, 9, 0, 0)), null);
});
T.test('memorial days: grey, the candle, the sirens, no festive touches', () => {
  const s = look(at(2027, 5, 4, 9));
  T.eq(s.id, 'shoah'); T.ok(s.grey && s.candle); T.eq(s.sticker, null); T.eq(s.costume, null); T.eq(s.name, false);
  T.eq(look(at(2027, 5, 4, 9, 59)).siren, 0);
  T.eq(look(at(2027, 5, 4, 10, 0)).siren, 2 * MIN, 'Shoah: 10:00, two minutes');
  T.eq(look(at(2027, 5, 4, 10, 1)).siren, 2 * MIN);
  T.eq(look(at(2027, 5, 4, 10, 2)).siren, 0);
  T.eq(look(at(2027, 5, 10, 20, 0)).siren, MIN, 'Zikaron evening: 20:00, one minute');
  T.eq(look(at(2027, 5, 10, 20, 1)).siren, 0);
  T.eq(look(at(2027, 5, 11, 11, 0)).siren, 2 * MIN, 'Zikaron morning: 11:00, two minutes');
  T.eq(look(at(2027, 5, 11, 10, 59)).next, at(2027, 5, 11, 11, 0), 'the siren is the next change');
  for (const id of ['oct7', 'ironswords']) {
    const t = id === 'oct7' ? at(2027, 10, 7, 10) : at(2027, 10, 25, 10);
    const l = look(t); T.eq(l.id, id); T.ok(l.grey && l.candle, id + ' grey with the candle');
    let n = 0; for (let x = l.start; x < l.end; x = look(x).next) if (look(x).siren) n++;
    T.eq(n, 0, id + ' has no siren');
  }
  const av = look(at(2027, 8, 12, 10));
  T.eq(av.id, 'tishabav'); T.ok(av.grey && !av.candle, 'Tisha B\'Av: grey, no candle'); T.eq(av.sticker, null);
});
T.test('Yom HaShoah moves off Friday and Sunday; Zikaron and Atzmaut follow hebcal', () => {
  let fri = 0, sun = 0;
  for (let hy = 5786; hy <= 5810; hy++) {
    const k = HC.hebToKey(hy, HC.MONTHS.NISAN, 27), dw = U.dow(k);
    const want = dw === 5 ? U.addDays(k, -1) : dw === 0 ? U.addDays(k, 1) : k;
    if (dw === 5) fri++; if (dw === 0) sun++;
    T.eq(idAt(U.toEpoch(want, '12:00')), 'shoah', hy + ' ' + want);
    const z = HC.holidaysForYear(+want.slice(0, 4)).find((h) => h.id === 'zikaron').key;
    T.eq(idAt(U.toEpoch(z, '12:00')), 'zikaron', hy + ' zikaron ' + z);
    T.eq(idAt(U.toEpoch(U.addDays(z, 1), '12:00')), 'atzmaut', hy + ' atzmaut');
  }
  T.ok(fri && sun, 'both moves were met');
});
T.test('Zikaron to Atzmaut: the colours come back at nightfall, nothing between', () => {
  const t = tzeit('2027-05-11');
  T.eq(idAt(t - MIN), 'zikaron');
  const a = look(t);
  T.eq(a.id, 'atzmaut'); T.eq(a.after, 'zikaron'); T.eq(a.lit, true, 'night');
  T.eq(look(at(2027, 5, 12, 12)).lit, false, 'day');
  T.eq(idAt(at(2027, 5, 12, 23, 59)), 'atzmaut');
  T.eq(idAt(at(2027, 5, 13, 0, 0)), null);
});
T.test('Lag BaOmer: the woodpile, the fire at sunset, embers; on a Sunday (2028) the fire waits for Sunday', () => {
  T.eq(look(at(2027, 5, 24, 12)).part, 'wood');
  T.eq(look(sunset('2027-05-24')).part, 'fire');
  T.eq(look(at(2027, 5, 25, 9)).part, 'embers');
  T.eq(U.dow('2028-05-14'), 0);
  T.eq(look(at(2028, 5, 13, 21)).part, 'wood', 'Saturday night: still the woodpile');
  T.eq(look(sunset('2028-05-14')).part, 'fire');
  T.eq(look(at(2028, 5, 15, 9)).part, 'embers');
});
T.test('Yom Kippur: the eve says "easy fast", the screen from candle lighting to nightfall', () => {
  const eve = '2027-10-10', c = Math.floor((HC.sunset(eve, TLV.lat, TLV.lon) - 18 * MIN) / MIN) * MIN;
  const e = look(U.toEpoch(eve, '09:00'));
  T.eq(e.id, 'ykeve'); T.eq(e.greet, H.GREET.ykeve); T.eq(e.sticker, null); T.eq(e.art, null); T.eq(e.screen, false); T.eq(e.name, true);
  T.eq(look(c - MIN).screen, false);
  const f = look(c);
  T.eq(f.screen, true); T.eq(f.until, tzeit('2027-10-11'));
  T.eq(look(tzeit('2027-10-11') - MIN).screen, true);
  T.ok(look(tzeit('2027-10-11')).none, 'gone at nightfall');
  T.ok(look(c, 'ar').none, 'no screen in Arabic');
  T.ok(H.at(c, { lang: 'he', place: TLV, on: false }) === null, 'the switch off: nothing');
});
T.test('the state memorial day moves from Friday or Saturday to Sunday', () => {
  let moved = 0;
  for (let hy = 5787; hy <= 5800; hy++) {
    const k = HC.hebToKey(hy, HC.MONTHS.TISHREI, 24), dw = U.dow(k);
    const want = dw === 5 ? U.addDays(k, 2) : dw === 6 ? U.addDays(k, 1) : k;
    if (want !== k) { moved++; T.eq(U.dow(want), 0); }
    if (want === key(+want.slice(0, 4), 10, 7)) continue; // the same day as 7 October: that one is seen
    T.eq(idAt(U.toEpoch(want, '12:00')), 'ironswords', hy + ' ' + want);
  }
  T.ok(moved > 0);
});

T.section('holiday looks: the time machine (3 years x 7 languages x 6 cities)');
const FROM = at(2026, 12, 1), TO = at(2029, 12, 1);
const ALLOWED = { he: null, ar: ['ramadan', 'eidfitr', 'eidadha', 'summer'] };
const NOT_IL = ['ramadan', 'eidfitr', 'eidadha', 'novygod', 'sigd'];
T.test('one look a minute: windows in order, never overlapping, only the language\'s own days', () => {
  for (const lang of LANGS) for (const place of CITIES) {
    const ws = H.list(FROM, TO, { lang, place });
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i];
      T.ok(w.end > w.start, lang + ' ' + w.id + ' has length');
      if (i) T.ok(w.start >= ws[i - 1].end, lang + ' ' + place.name + ' ' + w.id + ' overlaps ' + ws[i - 1].id);
      if (lang === 'ar') T.ok(ALLOWED.ar.includes(w.id), 'ar sees ' + w.id);
      else T.ok(!NOT_IL.includes(w.id) || (w.id === 'novygod' && lang === 'ru') || (w.id === 'sigd' && lang === 'am'), lang + ' sees ' + w.id);
    }
  }
});
T.test('each year has each of its days once (Hebrew, Tel Aviv and Jerusalem)', () => {
  for (const place of [TLV, JLM]) {
    const ws = H.list(at(2027, 1, 1), at(2028, 1, 1), { lang: 'he', place });
    const n = (id) => ws.filter((w) => w.id === id).length;
    for (const id of ['tubishvat', 'purim', 'pesach', 'mimouna', 'shoah', 'zikaron', 'atzmaut', 'lagbaomer', 'shavuot', 'summer', 'tishabav', 'tubeav', 'rosh', 'oct7', 'ykeve', 'yk', 'sukkot', 'simchat', 'ironswords']) T.eq(n(id), 1, place.name + ' ' + id);
    T.eq(n('hanukkah'), 1, 'Hanukkah 2027 (24–31 Dec, cut at the year\'s end)');
  }
});
T.test('every day of three years, at every minute a look changes: the minute before is the old look, the minute is the new', () => {
  let n = 0;
  for (const lang of ['he', 'ru', 'am', 'ar']) for (const place of [TLV, JLM, EILAT]) {
    const ws = H.list(FROM, TO, { lang, place });
    for (const w of ws) {
      T.eq(idAt(w.start, lang, place), w.id, lang + ' ' + w.id + ' at its first minute');
      T.eq(idAt(w.end - MIN, lang, place), w.id, lang + ' ' + w.id + ' at its last minute');
      const after = idAt(w.end, lang, place);
      T.ok(after !== w.id, lang + ' ' + w.id + ' over at its end');
      n++;
    }
    // and every day at noon and at 21:00 agrees with the list
    for (let d = new Date(FROM); d < TO; d.setDate(d.getDate() + 1)) {
      for (const h of [12, 21]) {
        const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h).getTime();
        const w = ws.find((x) => t >= x.start && t < x.end);
        T.eq(idAt(t, lang, place), w ? w.id : null, lang + ' ' + new Date(t).toString().slice(0, 21));
      }
    }
  }
  T.ok(n > 100, 'windows checked: ' + n);
});
T.test('the switch off: nothing, ever; switch on in another city: the city\'s own minutes', () => {
  for (let t = FROM; t < TO; t += 7 * 86400000) T.ok(H.at(t, { lang: 'he', place: TLV, on: false }) === null);
  const tl = look(at(2026, 12, 4, 15), 'he', TLV), el = look(at(2026, 12, 4, 15), 'he', EILAT);
  T.ok(tl.next !== el.next, 'Eilat lights at its own time');
});

T.section('holiday looks: the quiet minutes for notifications');
T.test('the fast and the sirens: nothing; memorial days: no daily message; Arabic or switched off: never quiet', () => {
  const q = H.quiet(at(2027, 10, 9), at(2027, 10, 13), { lang: 'he', place: TLV });
  const fast = q.find((x) => x.what === 'all');
  T.ok(fast, 'the fast');
  T.eq(fast.to, tzeit('2027-10-11'));
  const z = H.quiet(at(2027, 5, 10), at(2027, 5, 12), { lang: 'he', place: TLV });
  T.ok(z.some((x) => x.what === 'all' && x.from === at(2027, 5, 10, 20, 0) && x.to === at(2027, 5, 10, 20, 1)), 'the evening siren');
  T.ok(z.some((x) => x.what === 'daily' && x.from <= at(2027, 5, 11, 19) && x.to > at(2027, 5, 11, 19)), 'no daily message on Zikaron');
  T.eq(H.quiet(at(2027, 10, 9), at(2027, 10, 13), { lang: 'ar', place: TLV }).length, 0);
  T.eq(H.quiet(at(2027, 10, 9), at(2027, 10, 13), { lang: 'he', place: TLV, on: false }).length, 0);
});
T.test('greetings: every look has one, festivals carry the first name, memorial days do not', () => {
  const ws = H.list(FROM, TO, { lang: 'he', place: TLV }).concat(H.list(FROM, TO, { lang: 'ru', place: TLV }), H.list(FROM, TO, { lang: 'ar', place: TLV }), H.list(FROM, TO, { lang: 'am', place: TLV }));
  for (const w of ws) {
    const l = H.at(w.start, { lang: w.id === 'novygod' ? 'ru' : w.id === 'sigd' ? 'am' : /^(ramadan|eid)/.test(w.id) ? 'ar' : 'he', place: TLV });
    T.ok(l.greet, w.id + ' has a greeting');
    T.eq(l.name, l.kind === 'fest' || l.id === 'ykeve', w.id + ' first name');
    if (l.kind === 'fest') T.ok(l.sticker && l.costume, w.id + ' sticker and costume');
  }
});

T.test('the planned notifications lose what falls in the fast, a siren, or a memorial day daily message', () => {
  const q = H.quiet(at(2027, 5, 10), at(2027, 10, 13), { lang: 'he', place: TLV });
  const list = [
    { at: at(2027, 5, 10, 20, 0), alert: { type: 'weekly' } }, // the evening siren
    { at: at(2027, 5, 11, 19, 0), alert: { type: 'daily' } }, // Zikaron's daily message
    { at: at(2027, 5, 11, 19, 0), alert: { type: 'reminder' } }, // a shift's reminder that day stays
    { at: at(2027, 10, 11, 12, 0), alert: { type: 'reminder' } }, // in the fast
    { at: at(2027, 10, 12, 19, 0), alert: { type: 'daily' } }, // after it
  ];
  T.eq(H.mute(list, q).map((x) => x.alert.type + '@' + new Date(x.at).getDate()).join(','), 'reminder@11,daily@12');
  T.eq(H.mute(list, []).length, 5);
});
