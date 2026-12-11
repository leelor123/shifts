/* The rating ask (src/app/review.js): only engaged people, only right after a good moment, never at night, in the
 * first minute or after an error, at most 3 times, never again after "rate" or "don't ask again", a card in the
 * home queue (never a screen over the app), the same ways out for everyone, and Google's In-App Review through the
 * Android app only when the app says it can. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const T = require('./t.js');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const SRC = read('src/app/review.js');
const DAY = 86400000;

function load(opts) {
  const o = Object.assign({ activeDays: 8, shifts: 12, review: undefined, hour: 12, date: [2026, 10, 10] }, opts);
  let now = new Date(o.date[0], o.date[1], o.date[2], o.hour, 0, 0).getTime();
  const intervals = [], timeouts = [];
  const results = new Map();
  for (let i = 0; i < o.shifts; i++) results.set('s' + i, { status: 'done', dateKey: '2026-11-0' + ((i % 9) + 1) });
  const meta = { activeDays: o.activeDays, guideDone: true, review: o.review, testerNudge: o.tester };
  const posted = [], listeners = {};
  const App = {
    actions: {}, model: { results }, tab: 'home', blocking: false, androidApp: !!o.android, rerenders: 0,
    rerender() { App.rerenders++; }, go(t) { App.tab = t; },
    widgets: o.channel ? { connected: true, post: (m) => { posted.push(m); return true; } } : undefined,
  };
  if (o.wnPending) App.whatsNewPending = () => true;
  const Store = { S: { meta, settings: { demo: !!o.demo, onboarded: true }, payslips: [] }, async setMeta(p) { Object.assign(meta, p); } };
  const sheets = [], toasts = [], docListeners = {};
  const UI = {
    icon: () => '', esc: (s) => String(s), sheets: [], toast(t) { toasts.push(t); }, closeAll() {},
    // a sheet: its buttons as objects with onclick, closed by closeTop (the X, a swipe and Back close it the same way)
    openSheet(opts) { const btns = {}; opts.el = { querySelector: (q) => (btns[q] = btns[q] || {}) }; opts.btns = btns; sheets.push(opts); if (opts.onMount) opts.onMount(opts.el); },
    closeTop() { const o = sheets.pop(); if (o && o.onClose) o.onClose(); },
  };
  const ctx = {
    App, Store, UI,
    Moments: { quietHour: (ms) => { const h = new Date(ms).getHours(); return h >= 23 || h < 6; } },
    document: { querySelector: () => null, visibilityState: 'visible', hidden: false, addEventListener: (k, fn) => { docListeners[k] = fn; } },
    Intro: { after: (fn) => { timeouts.push(fn); } },
    location: { href: '' },
    addEventListener: (k, fn) => { listeners[k] = fn; },
    setInterval: (fn) => { intervals.push(fn); return intervals.length; },
    clearInterval: (id) => { intervals[id - 1] = null; },
    setTimeout: (fn) => { timeouts.push(fn); return 0; },
    console,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  ctx.__now = () => now;
  vm.runInContext('Date.now = () => __now();', ctx);
  vm.runInContext(SRC, ctx);
  const tick = (ms) => { for (let t = 0; t < ms; t += 500) { now += 500; intervals.forEach((f) => f && f()); } };
  const flush = () => { while (timeouts.length) timeouts.shift()(); };
  const away = (ms) => { ctx.document.hidden = true; docListeners.visibilitychange(); now += ms; ctx.document.hidden = false; docListeners.visibilitychange(); };
  return { App, meta, posted, listeners, UI, ctx, tick, flush, sheets, toasts, away, later: (ms) => { now += ms; } };
}

T.section('rating ask');
T.test('only engaged people, never in the first minute, at night or after an error', () => {
  let r = load(); T.eq(r.App.reviewDue(), false, 'first minute'); r.later(61000); T.eq(r.App.reviewDue(), true, 'engaged');
  r = load({ activeDays: 2 }); r.later(61000); T.eq(r.App.reviewDue(), false, 'few days');
  r = load({ shifts: 3 }); r.later(61000); T.eq(r.App.reviewDue(), false, 'few shifts');
  r = load({ demo: true }); r.later(61000); T.eq(r.App.reviewDue(), false, 'demo');
  r = load({ hour: 23 }); r.later(61000); T.eq(r.App.reviewDue(), false, 'quiet hours');
  r = load(); r.later(61000); r.listeners.error(); T.eq(r.App.reviewDue(), false, 'right after an error');
  r.later(11 * 60000); T.eq(r.App.reviewDue(), true, 'ten minutes after the error');
});
T.test('at most 3 asks, a long gap after "not now", never after "rate" or "don\'t ask again"', () => {
  const at = new Date(2026, 10, 10, 12).getTime();
  const due = (review) => { const r = load({ review }); r.later(61000); return r.App.reviewDue(); };
  T.eq(due({ n: 3, at: at - 400 * DAY }), false, 'three asks');
  T.eq(due({ n: 1, at: at - 30 * DAY }), false, '30 days after not now');
  T.eq(due({ n: 1, at: at - 61 * DAY }), true, '61 days after not now');
  T.eq(due({ n: 1, at: at - 90 * DAY, native: true }), false, 'Google window 90 days ago');
  T.eq(due({ n: 1, at: at - 400 * DAY, rated: true }), false, 'rated');
  T.eq(due({ n: 1, at: at - 400 * DAY, never: true }), false, 'do not ask again');
  T.eq(due({ n: 1, at: at - 400 * DAY, done: true }), false, 'shared');
});
T.test('a good moment arms a home card once the screen stays clear; shown once, counted once', () => {
  const r = load(); r.later(61000);
  r.UI.sheets.push({}); // a screen is open: wait
  r.App.reviewMoment('milestone', 10); r.tick(5000);
  T.eq(r.App.reviewCard(), '', 'nothing while a screen is open');
  r.UI.sheets.pop(); r.tick(1000); T.eq(r.App.reviewCard(), '', 'not before 2 clear seconds');
  r.tick(1500);
  const html = r.App.reviewCard();
  T.ok(html.includes('rv-card') && html.includes('10'), 'the card, about the 10th shift');
  for (const a of ['rv-go', 'rv-idea', 'rv-later', 'rv-never']) T.ok(html.includes(`data-act="${a}"`), a);
  r.flush(); T.eq(r.meta.review.n, 1, 'counted'); r.App.reviewCard(); r.flush(); T.eq(r.meta.review.n, 1, 'counted once');
  r.App.actions['rv-never'](); r.flush();
  T.eq(r.meta.review.never, true); T.eq(r.App.reviewCard(), '', 'gone');
});
T.test('no moment, no card; a card lasts a day', () => {
  const r = load(); r.later(61000);
  r.App.reviewMoment(null); r.tick(3000); T.eq(r.App.reviewCard(), '');
  r.App.reviewMoment('payslip-match'); r.tick(3000); T.ok(r.App.reviewCard() !== '');
  r.later(DAY + 1000); T.eq(r.App.reviewCard(), '', 'a day later');
});
T.test('shift ends: the 10th shift is a moment, the 11th is not', () => {
  for (const [n, want] of [[10, 'milestone'], [11, null]]) {
    const r = load({ shifts: n }); let got = null;
    r.App.reviewMoment = (w) => { got = w; };
    r.App.reviewAfterShift(); T.eq(got, want, n + ' shifts');
  }
});
T.test('the Android app asks Google only when it said it can; the card when Google could not be asked', () => {
  let r = load({ android: true, channel: true }); r.later(61000);
  r.App.reviewMoment('milestone', 25); r.tick(3000);
  T.eq(r.posted.length, 0, 'an older app (no hello): nothing sent to it'); T.ok(r.App.reviewCard().includes('rv-go'), 'the card instead');
  r = load({ android: true, channel: true }); r.later(61000);
  r.App.reviewNative('shaati:review');
  r.App.reviewMoment('milestone', 25); r.tick(3000);
  T.eq(r.posted.join(), 'shaati:review'); T.eq(r.App.reviewCard(), '', 'no card while Google decides');
  T.eq(r.meta.review.native, true); T.eq(r.meta.review.n, 1);
  r.App.reviewNative('shaati:review:no'); T.ok(r.App.reviewCard().includes('rv-card'), 'card after a failed ask');
});
T.test('wired: home queue, payslip moments, the widgets channel, the Android build', () => {
  // the rating ask (the testers' ask below it is a sheet at the opening: the owner's call, 9 Dec 2026)
  T.ok(SRC.includes('the testers\' ask') && !/openSheet|UI\.confirm/.test(SRC.slice(0, SRC.indexOf('the testers\' ask'))), 'never a screen over the app');
  // the testers' ask too (Google: no reward for feedback either); פרס as a word, not inside מתפרסם
  T.ok(!/מתנה|(^|[\s'"`(])פרס|בונוס/.test(SRC), 'no reward for rating');
  T.ok(/\['review', \(\) => \(App\.reviewCard/.test(read('src/app/views-home.js')), 'home queue');
  const ps = read('src/app/views-payslip.js');
  T.ok(ps.includes("'payslip-owed'") && ps.includes("'payslip-match'") && ps.includes("reviewMoment('money-back')"), 'payslip moments');
  T.ok(/startsWith\('shaati:review'\)\) \{ if \(App\.reviewNative\)/.test(read('src/app/widgets.js')), 'widgets channel');
  const an = read('tools/android.js');
  T.ok(an.includes("implementation 'com.google.android.play:review:"), 'gradle dependency');
  const wl = read('android/widgets/java/WidgetLink.java');
  T.ok(wl.includes('s.postMessage("shaati:review", null)') && wl.includes('PlayReview.ask(activity, session())'), 'the channel\'s hello and ask');
  T.ok(fs.existsSync(path.join(ROOT, 'android/widgets/java/PlayReview.java')), 'PlayReview.java');
});

/* The testers' ask (review.js App.testerAsk): the Android app only, from the second day of use, a sheet a moment after
 * the opening show (or on a return after 30 minutes away), counted when it opens, one a day, 2 days apart, 4 in all,
 * never for the owner, ended for good by the Play button, off after TESTER_NUDGE.until. */
T.section('testers\' ask');
// an open: the ask, then the opening show's wait (Intro.after) runs
const open = (r) => { const asked = r.App.testerAsk(); r.flush(); return asked; };
const AT = new Date(2026, 10, 10, 12).getTime(); // the tests' clock (load's date and hour)
const shown = (r) => r.sheets.length === 1 && r.sheets[0].cls === 'tn-sheet';
T.test('the website never; the Android app from the second day of use', () => {
  let r = load({ android: false }); T.eq(open(r), false, 'website'); T.eq(r.sheets.length, 0);
  r = load({ android: true, activeDays: 1 }); T.eq(open(r), false, 'first day');
  r = load({ android: true, demo: true }); T.eq(open(r), false, 'demo');
  r = load({ android: true, activeDays: 2 }); T.eq(open(r), true, 'second day'); T.ok(shown(r), 'the sheet');
  const o = r.sheets[0];
  T.ok(/Google Play/.test(o.body) && /מה חסר/.test(o.body) && /לא מתפרסם/.test(o.body), 'what, where, private');
  T.ok(/data-tn-play/.test(o.foot) && /data-tn-later/.test(o.foot), 'two buttons');
});
T.test('never with another ask, at night, over an open screen or for the owner', () => {
  let r = load({ android: true, wnPending: true }); T.eq(open(r), false, 'what\'s new pending');
  r = load({ android: true }); r.App.whatsNewThisOpen = true; T.eq(open(r), false, 'what\'s new shown');
  r = load({ android: true }); r.App._review.pending = { why: 'milestone', n: 10, until: Date.now() + DAY }; T.eq(open(r), false, 'rating card');
  r = load({ android: true, hour: 23 }); T.eq(open(r), false, 'night');
  r = load({ android: true, hour: 5 }); T.eq(open(r), false, 'before six');
  // decided when the sheet is about to open: nothing shown, nothing counted
  r = load({ android: true }); r.App.testerAsk(); r.App.isAdmin = true; r.flush(); T.eq(r.sheets.length, 0, 'the owner'); T.eq(r.meta.testerNudge, undefined, 'not counted');
  r = load({ android: true }); r.App.testerAsk(); r.UI.sheets.push({}); r.flush(); T.eq(r.sheets.length, 0, 'a sheet already open');
  r = load({ android: true }); r.App.testerAsk(); r.App.tab = 'pay'; r.flush(); T.eq(r.sheets.length, 0, 'not on home');
  r = load({ android: true }); r.App.testerAsk(); r.App.blocking = true; r.flush(); T.eq(r.sheets.length, 0, 'the code lock');
  r = load({ android: true }); r.App.testerAsk(); r.flush(); r.later(61000); T.eq(r.App.reviewDue(), false, 'no rating ask in the same open');
  T.ok(/if \(!asked && !action && App\.testerAsk\) App\.testerAsk\(\);/.test(read('src/app/app.js')), 'app.js: after what\'s new, not for a shortcut');
  T.ok(!/testerCard|'tester'/.test(read('src/app/views-home.js')), 'no card on home');
});
T.test('counted when it opens; one a day, 2 days apart, 4 in all', () => {
  const at = new Date(2026, 10, 10, 12).getTime();
  let r = load({ android: true }); open(r);
  T.eq(r.meta.testerNudge.n, 1, 'one'); T.eq(r.meta.testerNudge.day, '2026-11-10');
  r.UI.closeTop(); r.App._tester.reset(); T.eq(open(r), false, 'not again the same day');
  T.eq(open(load({ android: true, tester: { n: 1, day: '2026-11-09', at: at - DAY } })), false, 'a day later');
  r = load({ android: true, tester: { n: 1, day: '2026-11-08', at: at - 2 * DAY } }); T.eq(open(r), true, '2 days later'); T.eq(r.meta.testerNudge.n, 2);
  T.eq(open(load({ android: true, tester: { n: 4, day: '2026-10-01', at: at - 40 * DAY } })), false, 'four: done');
  // the card's record from before (2 in all) still counts toward the 4
  T.eq(open(load({ android: true, tester: { n: 2, day: '2026-11-01', at: at - 9 * DAY, later: '2026-11-01' } })), true, 'after the old card');
});
T.test('Play ends it for good; not now, the X or a swipe close it for 2 days', () => {
  let r = load({ android: true }); let opened = '';
  r.App.openPlayStore = (h) => { opened = h; };
  open(r); r.sheets[0].btns['[data-tn-play]'].onclick(); r.flush();
  T.eq(r.meta.testerNudge.done, 'play', 'done');
  T.ok(opened.includes('details?id=io.github.leelor123.shifts') && opened.includes(encodeURIComponent('https://play.google.com/store/apps/details?id=io.github.leelor123.shifts')), 'the Play listing');
  r.later(400 * DAY); r.App._tester.reset(); T.eq(open(r), false, 'never again');
  r = load({ android: true }); open(r); r.sheets[0].btns['[data-tn-later]'].onclick(); r.flush();
  T.ok(!r.meta.testerNudge.done && /בעוד כמה ימים/.test(r.toasts.join()), 'not now: a short note');
  r = load({ android: true, tester: { n: 3, day: '2026-11-01', at: AT - 9 * DAY } }); open(r); r.sheets[0].btns['[data-tn-later]'].onclick();
  T.ok(/לא נשאל שוב/.test(r.toasts.join()), 'the last one says so');
  r = load({ android: true }); open(r); r.UI.closeTop(); r.flush();
  T.ok(!r.meta.testerNudge.done && !r.toasts.length && !r.App._tester.open, 'the X: closed quietly, counted');
  r.later(2 * DAY + 1000); r.App._tester.reset(); T.eq(open(r), true, 'again 2 days later');
});
T.test('a return after 30 minutes away asks too (only once the app asked on its open)', () => {
  let r = load({ android: true }); r.away(60 * 60000); r.flush(); T.eq(r.sheets.length, 0, 'not before the open asked');
  r = load({ android: true, tester: { n: 1, day: '2026-11-08', at: AT - 2 * DAY } });
  r.App.isAdmin = true; open(r); r.App.isAdmin = false; T.eq(r.sheets.length, 0, 'the open skipped it');
  r.away(10 * 60000); r.flush(); T.eq(r.sheets.length, 0, '10 minutes away');
  r.away(31 * 60000); r.flush(); T.ok(shown(r), '31 minutes away'); T.eq(r.meta.testerNudge.n, 2);
});
T.test('the admin\'s preview counts nothing', () => {
  const r = load({ android: true }); r.App.isAdmin = true; let opened = '';
  r.App.openPlayStore = (h) => { opened = h; };
  r.App.actions['tn-preview'](); r.flush(); T.ok(shown(r), 'shown');
  r.sheets[0].btns['[data-tn-play]'].onclick(); r.flush();
  T.eq(r.meta.testerNudge, undefined, 'nothing kept'); T.eq(opened, '', 'no store');
});
T.test('kill switch: off after TESTER_NUDGE.until', () => {
  const r = load({ android: true });
  T.ok(/turn off when production access is granted/.test(SRC) && /const TESTER_NUDGE = \{ until: '\d{4}-\d\d-\d\d' \}/.test(SRC), 'one constant, with its note');
  const u = r.App._tester.TESTER_NUDGE.until.split('-').map(Number);
  T.eq(open(load({ android: true, date: [u[0], u[1] - 1, u[2]] })), true, 'on the last day');
  T.eq(open(load({ android: true, date: [u[0], u[1] - 1, u[2] + 1] })), false, 'the day after');
});
