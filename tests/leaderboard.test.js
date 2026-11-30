/* The champions table: period keys, packed scores, what a new score improves, nicknames. */
const { Leaderboard: LB, Analysis, U } = globalThis;
const T = require('./t.js');

T.section('leaderboard');
T.test('period keys: day, its Sunday, month, year', () => {
  const k = LB.keys('2026-10-15'); // a Thursday
  T.eq(k.d, 20261015); T.eq(k.w, 20261011); T.eq(k.m, 202610); T.eq(k.y, 2026);
  T.eq(LB.keys('2026-10-11').w, 20261011, 'Sunday starts its own week');
  T.eq(LB.keys('2026-10-17').w, 20261011, 'Saturday ends it');
  T.eq(LB.keys('2026-01-01').w, 20251228, 'a week across the new year');
});
T.test('a score is stored with its period and read back', () => {
  const v = LB.pack(20261015, 1234);
  T.eq(LB.scoreOf(v), 1234); T.eq(LB.keyOf(v), 20261015);
  T.ok(Number.isSafeInteger(LB.pack(21001231, 99999)), 'fits a safe integer');
  const [from, to] = LB.range('d', '2026-10-15');
  T.ok(v >= from && v < to, 'in today\'s range');
  T.ok(!(LB.pack(20261014, 4999) >= from), 'yesterday is out of today\'s range');
  T.eq(LB.range('a', '2026-10-15'), null);
});
T.test('a new score improves only the periods it beats', () => {
  const today = '2026-10-15';
  const row = { d: LB.pack(20261015, 50), w: LB.pack(20261011, 80), m: LB.pack(202610, 80), y: LB.pack(2026, 200), a: 300 };
  const up = LB.improve(row, 'coins', 70, today);
  T.eq(JSON.stringify(Object.keys(up)), JSON.stringify(['d']), 'only today');
  T.eq(LB.scoreOf(up.d), 70);
  T.eq(Object.keys(LB.improve(row, 'coins', 40, today)).length, 0, 'lower: nothing');
  T.eq(Object.keys(LB.improve(row, 'coins', 50, today)).length, 0, 'equal: nothing');
  const all = LB.improve(row, 'coins', 400, today);
  T.eq(Object.keys(all).join(), 'd,w,m,y,a'); T.eq(all.a, 400);
});
T.test('yesterday\'s best does not count today', () => {
  const row = { d: LB.pack(20261014, 900), w: LB.pack(20261011, 900) };
  T.eq(LB.scoreIn(row, 'd', '2026-10-15'), 0);
  T.eq(LB.scoreIn(row, 'w', '2026-10-15'), 900, 'same week');
  const up = LB.improve(row, 'coins', 10, '2026-10-15');
  T.ok('d' in up && !('w' in up), 'a new day starts from zero');
  T.eq(LB.scoreIn({ w: LB.pack(20261004, 900) }, 'w', '2026-10-15'), 0, 'last week');
});
T.test('scores are kept inside each game\'s range', () => {
  T.eq(LB.improve({}, 'facts', 99, '2026-10-15').a, 10, 'facts: at most 10');
  T.eq(Object.keys(LB.improve({}, 'quiz', -5, '2026-10-15')).length, 0, 'negative: nothing');
  T.eq(Object.keys(LB.improve({}, 'nogame', 5, '2026-10-15')).length, 0, 'unknown game: nothing');
  T.eq(LB.scoreOf(LB.improve({}, 'pairs', 12.6, '2026-10-15').d), 13, 'whole points');
});
T.test('nicknames: public, so checked', () => {
  T.eq(LB.nickProblem('שועל זריז 27'), '');
  T.eq(LB.nickProblem('Dana_K'), '');
  T.eq(LB.nickProblem('מלך ההומור'), '', 'a word that only contains a short bad word passes');
  T.eq(LB.nickProblem('מזין'), '');
  T.ok(LB.nickProblem('א'), 'too short');
  T.ok(LB.nickProblem('א'.repeat(17)), 'too long');
  T.ok(LB.nickProblem('0541234567'), 'a phone number');
  T.ok(LB.nickProblem('<b>x</b>'), 'markup');
  T.ok(LB.nickProblem('כוס'), 'a bad word');
  T.ok(LB.nickProblem('F.u.c.k'), 'a bad word with dots');
  T.ok(LB.nickProblem('Admin'), 'looks like the team');
  T.ok(LB.nickProblem('מנהל הטבלה'), 'looks like the team (Hebrew)');
  T.ok(LB.nickProblem('שעתי רשמי'), 'the app name');
  for (let s = 0; s < 300; s++) { const n = LB.randomNick(s); T.eq(LB.nickProblem(n), '', 'random nickname ' + n); }
});
T.test('names: a first name in every language of the app; the first name from the full name', () => {
  for (const n of ['נועה', "ג'ני", 'Léa', 'Lucía', 'Аня', 'نور', "D'Angelo", 'Noa K']) T.eq(LB.nickProblem(n), '', n);
  T.ok(LB.nickProblem('12'), 'digits only: no letter');
  T.ok(LB.nickProblem('<i>Léa</i>'), 'markup');
  T.eq(LB.firstName('נועה כהן'), 'נועה');
  T.eq(LB.firstName('  Lucía  Pérez '), 'Lucía');
  T.eq(LB.firstName('Аня Смирнова'), 'Аня');
  T.eq(LB.firstName('0541234567'), '', 'not a name');
  T.eq(LB.firstName(''), '');
  T.eq(LB.firstName('אבגדהוזחטיכלמנסעפצ').length, 16, 'cut to 16 letters');
});
T.test('reset texts', () => {
  T.ok(/שעות|דקות/.test(LB.resetText('d', '2026-10-15', new Date(2026, 9, 15, 10, 0).getTime())));
  T.eq(LB.resetText('w', '2026-10-17', 0), 'מתאפס מחר (יום ראשון)');
  T.eq(LB.resetText('m', '2026-12-05', 0), 'מתאפס ב-1 בינואר');
  T.eq(LB.resetText('y', '2026-12-05', 0), 'מתאפס ב-1 בינואר 2027');
});

T.section('advanced analysis');
const shift = (dateKey, startH, hours, perHour, extra) => {
  const [y, m, d] = dateKey.split('-').map(Number);
  const start = new Date(y, m - 1, d, startH, 0).getTime();
  return Object.assign({ kind: 'shift', status: 'done', dateKey, start, paidHours: hours, wage: hours * perHour, total: hours * perHour + 10, otPremium: 0, restPremium: 0, nightPremium: 0, evePremium: 0 }, extra || {});
};
T.test('too little to analyse', () => {
  const a = Analysis.analyse([shift('2026-10-01', 9, 5, 40), shift('2026-10-02', 9, 5, 40)], '2026-10-15');
  T.eq(a.enough, false); T.eq(a.count, 2);
});
T.test('the best day and time per hour, records, premiums and "what if"', () => {
  const list = [];
  // Fridays (dow 5) pay 60 an hour in the evening; other days 40 in the morning
  for (const k of ['2026-09-04', '2026-09-11', '2026-09-18', '2026-09-25', '2026-10-02', '2026-10-09']) list.push(shift(k, 18, 4, 60, { restPremium: 40 }));
  for (const k of ['2026-09-06', '2026-09-13', '2026-09-20', '2026-09-27', '2026-10-04', '2026-10-11']) list.push(shift(k, 8, 6, 40));
  list.push(shift('2026-10-12', 8, 9, 40, { otPremium: 25 }));
  list.push(Object.assign(shift('2026-10-13', 8, 5, 40), { status: 'planned' })); // planned: ignored
  list.push(shift('2025-09-01', 8, 5, 99)); // more than a year ago: ignored
  const a = Analysis.analyse(list, '2026-10-15');
  T.ok(a.enough); T.eq(a.count, 13);
  T.eq(a.bestDay.d, 5); T.eq(a.bestDay.perHour, 60);
  T.eq(a.bestSlot.id, 'evening');
  T.eq(a.premiums, 6 * 40 + 25);
  T.eq(a.longest.hours, 9); T.eq(a.longest.dateKey, '2026-10-12');
  T.eq(a.bestShift.total, 9 * 40 + 10);
  T.eq(a.whatIf.extraShift, Math.round(240 * 52 / 12), 'one more Friday a week');
  T.ok(a.whatIf.raise2 > 0);
  T.eq(a.months.length, 6); T.eq(a.months[5].mk, '2026-10');
  T.ok(a.trend && a.trend.mk === '2026-10', 'trend of the last month with shifts');
  T.near(a.avgHour, a.wage / a.hours, 0.01);
});
T.test('a night shift that starts after midnight is a night shift', () => {
  T.eq(Analysis.slotOf(new Date(2026, 9, 15, 2, 0).getTime()).id, 'night');
  T.eq(Analysis.slotOf(new Date(2026, 9, 15, 23, 0).getTime()).id, 'night');
  T.eq(Analysis.slotOf(new Date(2026, 9, 15, 5, 0).getTime()).id, 'morning');
});
T.test('one lucky shift is not a pattern once there are enough shifts', () => {
  const list = [shift('2026-10-03', 9, 4, 200)]; // one Saturday at 200
  for (let i = 0; i < 9; i++) list.push(shift(U.addDays('2026-09-01', i * 3), 9, 5, 40));
  const a = Analysis.analyse(list, '2026-10-15');
  T.ok(a.bestDay.d !== 6 || a.days[6].n >= 2, 'a day with one shift is not "the best day"');
});
T.test('a game played before joining the table counts today, this week, month and year too (not only all time)', () => {
  const LB = globalThis.Leaderboard;
  const now = Date.UTC(2026, 9, 30, 12);
  // played on this phone today (not in the table yet), then joined: everything goes up, with its time
  const local = LB.record(null, 'coins', 420, '2026-10-30', now);
  const send = LB.pending(local, {}, '2026-10-30');
  for (const p of ['d', 'w', 'm', 'y', 'a']) T.eq(LB.scoreIn(send, p, '2026-10-30'), 420, p);
  T.eq(send.t.d, now); T.eq(send.t.a, now);
  // the table already has more for the year: only what is better goes
  const remote = { y: LB.pack(2026, 500), a: 500 };
  const s2 = LB.pending(local, remote, '2026-10-30');
  T.eq(Object.keys(s2).filter((k) => k !== 't').sort().join(','), 'd,m,w');
  // a day later, yesterday's copy is nothing for today
  T.eq(LB.scoreIn(LB.pending(local, {}, '2026-10-31'), 'd', '2026-10-31'), 0);
  T.eq(LB.scoreIn(LB.pending(local, {}, '2026-10-31'), 'w', '2026-10-31'), 420, 'still this week');
  // the time of each record
  const later = LB.record(local, 'coins', 300, '2026-10-31', now + 86400000);
  T.eq(LB.timeOf(later, 'd'), now + 86400000, 'a new day: its own best and time');
  T.eq(LB.timeOf(later, 'a'), now, 'all time: still the 420 of the day before');
});
T.test('the server refuses every team-like name the app refuses (firestore.rules notStaff = leaderboard.js STAFF)', () => {
  const fs = require('fs'); const path = require('path');
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'core', 'leaderboard.js'), 'utf8');
  const rules = fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8');
  const staff = JSON.parse(src.match(/const STAFF = (\[[^\]]+\])/)[1].replace(/'/g, '"'));
  const words = rules.match(/function notStaff[\s\S]*?\.\*\(([^)]+)\)\.\*/)[1].split('|');
  T.ok(rules.includes('&& notStaff(n)') && /validLb[\s\S]*?validNick\(d\.n\)/.test(rules), 'nicknames, invitations and the table all check it');
  for (const w of staff) T.ok(words.some((x) => w.includes(x)), 'the rules cover ' + w);
});
// security audit 30 Nov 2026: accented Latin look-alikes and "rn" for "m" passed both the app and the server
T.test('accented and "rn" look-alikes of the team are refused by the app and by firestore.rules (run as written)', () => {
  const fs = require('fs'); const path = require('path');
  const LB = globalThis.Leaderboard;
  const fake = ['Ádmin', 'Suppórt', 'Shaatí', 'SHAATÍ', 'Adrnin', 'Mõderator', 'Sùppórt Têam', 'Shäati'];
  const fine = ['Léa', 'Lucía', 'José', 'Bjørn', 'Ana Ruiz', 'Arnon', 'Ornit', 'Zoë'];
  for (const n of fake) T.ok(LB.nickProblem(n), n + ' is refused by the app');
  for (const n of fine) T.eq(LB.nickProblem(n), '', n + ' passes the app');
  // the rules' own text: foldNick's replace() chain and notStaff's pattern, applied the way the rules read them
  const rules = fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8');
  const body = rules.match(/function foldNick\(n\) \{\s*return n\.lower\(\)([\s\S]*?);\s*\}/)[1];
  const pairs = [...body.matchAll(/\.replace\((['"])(.*?)\1, '(.*?)'\)/g)].map((m) => [new RegExp(m[2], 'g'), m[3]]);
  T.ok(pairs.length > 20, 'the fold chain was read');
  const pat = new RegExp('^' + rules.match(/notStaff\(n\) \{\s*return !foldNick\(n\)\.matches\('(.*?)'\)/)[1] + '$');
  // lower() taken both ways (every letter, or only A-Z), so the rules hold whichever the server does
  const lowers = [(s) => s.toLowerCase(), (s) => s.replace(/[A-Z]/g, (c) => c.toLowerCase())];
  for (const lower of lowers) {
    const notStaff = (n) => !pat.test(pairs.reduce((x, [re, to]) => x.replace(re, to), lower(n)));
    for (const n of fake) T.ok(!notStaff(n), n + ' is refused by the rules');
    for (const n of fine) T.ok(notStaff(n), n + ' passes the rules');
  }
});
T.test('a best with no date counts for 2026 (the games came out then): the year is never below all time', () => {
  const LB = globalThis.Leaderboard;
  // a friend joined with a best kept before the phone kept its copy: only all time went up, and they were missing
  // from "this year"; a row read 466 for all time and 357 for the year
  const s = LB.pending(null, { a: 471 }, '2026-11-02', 'coins', 471);
  T.eq(LB.scoreIn(s, 'y', '2026-11-02'), 471, 'the year gets the best of all time');
  T.eq(s.a, undefined, 'all time is already right');
  T.eq(s.t, undefined, 'no made-up time');
  const r = LB.pending(null, { y: LB.pack(2026, 357), a: 466 }, '2026-11-02', 'coins', 0);
  T.eq(LB.scoreIn(r, 'y', '2026-11-02'), 466);
  T.eq(Object.keys(LB.pending(null, { y: LB.pack(2026, 500), a: 500 }, '2026-11-02', 'coins', 400)).length, 0, 'nothing when the table has it');
  const b = LB.pending(null, {}, '2026-11-02', 'facts', 99);
  T.eq(b.a, 10, 'the phone\'s best goes to all time too, cut to the game\'s highest');
  T.eq(LB.scoreIn(b, 'y', '2026-11-02'), 10);
  T.eq(Object.keys(LB.pending(null, { a: 471 }, '2027-01-05', 'coins', 471)).length, 0, 'from 2027 an undated best is not this year\'s');
  T.eq(Object.keys(LB.pending(null, {}, '2026-11-02', 'nogame', 50)).length, 0, 'an unknown game sends nothing');
  // a time kept for the year's own record stays with it; the year taken from all time has none
  const local = LB.record(null, 'coins', 300, '2026-11-02', 1793000000000);
  const m = LB.pending(local, { a: 900 }, '2026-11-02', 'coins', 900);
  T.eq(LB.scoreIn(m, 'y', '2026-11-02'), 900); T.eq(m.t.y, undefined); T.eq(m.t.d, 1793000000000);
});
T.test('a patch goes as one game per write; a game\'s copy merges its times like Firestore does', () => {
  const LB = globalThis.Leaderboard;
  T.eq(JSON.stringify(LB.split({ coins: { a: 1 }, quiz: { a: 2 }, facts: {} })), JSON.stringify([{ coins: { a: 1 } }, { quiz: { a: 2 } }]));
  T.eq(LB.split({}).length, 0); T.eq(LB.split(null).length, 0);
  const g = LB.mergeGame({ a: 9, t: { a: 1 } }, { d: 5, t: { d: 2 } });
  T.eq(JSON.stringify(g.t), JSON.stringify({ a: 1, d: 2 })); T.eq(g.a, 9); T.eq(g.d, 5);
  T.eq(LB.mergeGame(undefined, { a: 3 }).a, 3);
});
T.test('the table\'s day is Israel\'s, on a phone in any time zone', () => {
  const LB = globalThis.Leaderboard;
  // 23:30 UTC on 1 Nov is 01:30 on 2 Nov in Israel (winter, UTC+2); 21:00 UTC is 23:00 there
  T.eq(LB.israel(Date.UTC(2026, 10, 1, 23, 30)).day, '2026-11-02');
  T.eq(LB.israel(Date.UTC(2026, 10, 1, 21, 0)).day, '2026-11-01');
  const n = LB.israel(Date.UTC(2026, 6, 1, 20, 59)); // summer, UTC+3
  T.eq(n.day, '2026-07-01'); T.eq(n.h, 23); T.eq(n.min, 59);
});
T.test('guards: the rules check only the games a write changes, the app writes one game at a time and syncs', () => {
  const fs = require('fs'); const path = require('path');
  const rd = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
  const rules = rd('firestore.rules'), view = rd('src/app/views-leaderboard.js'), cloud = rd('src/app/cloud.js');
  // checking the whole row went over Firestore's 1000 expressions: every write of a player with two games was refused
  T.ok(rules.includes('request.resource.data.g.diff(resource.data.g).affectedKeys()'), 'update checks the changed games only');
  T.ok(/async function writeMine[\s\S]*?LB\.split\(gPatch\)/.test(view), 'writeMine sends one game per write');
  T.ok(/Champions\.submit[\s\S]*?readMine\(true\)/.test(view) && /Champions\.sync[\s\S]*?readMine\(true\)/.test(view), 'submit and sync read the row fresh');
  T.ok((cloud.match(/Champions\.sync\(\)/g) || []).length >= 2, 'the sync runs after connecting and when back online');
  T.ok(/class="lb-step"><span>\$\{x\.rank\}/.test(view), 'the podium shows the place, not the position (ties)');
});

// security scan 2 Nov 2026: a staff name with separators, look-alike letters or digits, or two languages in one name
T.test('nicknames: staff names read as read, one language per name', () => {
  const LB = globalThis.Leaderboard;
  for (const n of ['Sha.ati Supp.ort', 'ЅНААТІ', '5upp0rt', 'ש.עתי', 'Admln']) T.ok(LB.nickProblem(n), n + ' is refused');
  T.ok(LB.nickProblem('Lee לי'), 'two languages in one name are refused');
  for (const n of ['לי', 'זינגה המלךךך', 'באקה12', "D'Angelo", 'ג׳ני', 'Иван', 'محمد', 'Swift Fox 27', 'Lilia', 'Ali']) T.eq(LB.nickProblem(n), '', n + ' passes');
  const rules = require('fs').readFileSync(require('path').join(__dirname, '..', 'firestore.rules'), 'utf8');
  T.ok(rules.includes('function foldNick') && rules.includes('foldNick(n).matches('), 'the rules read the name the same way');
});
// security scan 2 Nov 2026: the code lock can be turned off or changed only with the code; while it is up nothing under it
// can be reached, and a shortcut waits for it
T.test('the code lock: guards in the code', () => {
  const fs = require('fs'), path = require('path'), src = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', 'app', f), 'utf8');
  const set = src('views-settings.js'), app = src('app.js'), ui = src('ui.js');
  T.ok(set.split('App.checkPin()').length - 1 >= 3, 'turning the lock off, changing the code and the fingerprint ask for the code');
  T.ok(app.includes('App.checkPin = async function') && app.slice(app.indexOf('App.checkPin = async')).includes('pinWaitUntil'), 'the check counts wrong codes like the lock screen');
  T.ok(ui.includes("const locked = !!lock && !lock.classList.contains('out')"), 'while locked, every other layer is inert');
  T.ok(app.includes('if (action) App.doAction(action);') && /App\.doAction = function \(action\) \{\s*App\.afterUnlock\(/.test(app), 'a shortcut (and a tap on a notification) waits for the code');
});
T.test('the champions tabs shrink in whole steps: the last size (0.60rem) is really tried', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/app/views-leaderboard.js'), 'utf8');
  T.ok(!/f -= 0\.04/.test(src) && /i >= 15; i--\) b\.style\.fontSize = \(i \* 0\.04\)/.test(src), 'no float loop that stops at 0.5999…');
});
