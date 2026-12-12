/* The net that learns from the salaries that arrived (src/core/netlearn.js) and the engine applying it. */
const T = require('./t.js');
const { NetLearn: L, Engine, Defaults, U } = globalThis;

T.section('the net that learns');
T.test('one answer is not enough; two are', () => {
  T.eq(L.learn({ '2026-08': { a: 'other', exp: 4000, amt: 3800 } }), null);
  const r = L.learn({ '2026-08': { a: 'other', exp: 4000, amt: 3800 }, '2026-09': { a: 'other', exp: 4200, amt: 4000 } });
  T.eq(r.adj, 200); T.eq(r.n, 2);
});
T.test('"yes, exactly" counts as no gap; "not yet" and empty answers do not count', () => {
  const r = L.learn({ '2026-07': { a: 'yes', exp: 4000, amt: 4000 }, '2026-08': { a: 'other', exp: 4000, amt: 3700 }, '2026-09': { a: 'not', exp: 4000 }, '2026-10': { a: 'other', exp: 0, amt: 100 } });
  T.eq(r.adj, 150); T.eq(r.n, 2);
});
T.test('the estimate before the correction is what is learned from (no loop)', () => {
  // the card showed 3800 (already corrected by 200), the raw calculation was 4000, 3800 came in: still 200
  const r = L.learn({ '2026-08': { a: 'yes', exp: 3800, raw: 4000, amt: 3800 }, '2026-09': { a: 'yes', exp: 3800, raw: 4000, amt: 3800 } });
  T.eq(r.adj, 200);
});
T.test('more than calculated: a negative correction', () => {
  const r = L.learn({ '2026-08': { a: 'other', exp: 3000, amt: 3150 }, '2026-09': { a: 'other', exp: 3000, amt: 3100 } });
  T.eq(r.adj, -125);
});
T.test('a month far off (a bonus, a partial month) is left out', () => {
  T.eq(L.learn({ '2026-08': { a: 'other', exp: 4000, amt: 1500 }, '2026-09': { a: 'other', exp: 4000, amt: 3800 } }), null);
});
T.test('a small usual gap is no correction', () => {
  T.eq(L.learn({ '2026-08': { a: 'other', exp: 4000, amt: 3990 }, '2026-09': { a: 'other', exp: 4000, amt: 3985 } }), null);
});
T.test('only the latest six answers count', () => {
  const a = {};
  for (let m = 1; m <= 9; m++) a['2025-0' + m] = { a: 'other', exp: 4000, amt: 3900 };
  for (let m = 1; m <= 6; m++) a['2026-0' + m] = { a: 'other', exp: 4000, amt: m <= 3 ? 3500 : 3700 };
  T.eq(L.learn(a).adj, 400); // 2026-01..06: 500,500,500,300,300,300
});
T.test('a reset: answers up to its period no longer count', () => {
  const a = { '2026-07': { a: 'other', exp: 4000, amt: 3700 }, '2026-08': { a: 'other', exp: 4000, amt: 3700 } };
  T.eq(L.resetKeyOf(a), '2026-08');
  T.eq(L.learn(a, '2026-08'), null);
  a['2026-09'] = { a: 'other', exp: 4000, amt: 3900 };
  a['2026-10'] = { a: 'other', exp: 4000, amt: 3900 };
  T.eq(L.learn(a, '2026-08').adj, 100);
});
T.test('never more than 25% of the gross, either way; nothing on a month with no gross', () => {
  T.eq(L.capped(900, 2000), 500);
  T.eq(L.capped(-900, 2000), -500);
  T.eq(L.capped(300, 2000), 300);
  T.eq(L.capped(300, 0), 0);
  const n = L.apply({ gross: 2000, net: 1900 }, 900);
  T.eq(n.net, 1400); T.eq(n.learned, 500); T.eq(n.rawNet, 1900);
  const same = { gross: 0, net: 0 };
  T.ok(L.apply(same, 200) === same);
});
// the user's home card, 12 Dec 2026: net 3,483 over gross 2,787 with no taxes at all. The salaries that arrived were
// higher than the calculation, and the correction gave back deductions nobody had taken
T.test('the net is never above the gross: a correction up gives back only what the calculation took off', () => {
  const none = { gross: 2786.5, net: 2786.5, deductions: 0 };
  T.ok(L.apply(none, -900) === none, 'nothing taken off: nothing to give back');
  const some = L.apply({ gross: 2000, net: 1900, deductions: 0 }, -500);
  T.eq(some.net, 2000); T.eq(some.learned, -100); T.eq(some.rawNet, 1900);
  const own = L.apply({ gross: 2000, net: 1600, deductions: 300 }, -500);
  T.eq(own.net, 1700, 'a deduction the person wrote down stays off');
  for (const gross of [1, 300, 2787, 8000, 30000]) for (const part of [0.6, 0.85, 0.99, 1]) for (const adj of [-1e6, -900, -50, 50, 900, 1e6]) {
    T.ok(L.apply({ gross, net: gross * part, deductions: 0 }, adj).net <= gross + 1e-9, [gross, part, adj].join());
  }
});
T.test('an answer about another calculation teaches nothing: the month calculates differently now, or more than its gross came in', () => {
  const ans = { '2026-08': { a: 'other', exp: 4000, raw: 4000, amt: 4500 }, '2026-09': { a: 'other', exp: 4000, raw: 4000, amt: 4500 } };
  T.eq(L.learn(ans, '', () => ({ gross: 5000, raw: 4000 })).adj, -500, 'the same calculation: learned');
  T.eq(L.learn(ans, '', () => ({ gross: 5000, raw: 4990 })), null, 'the taxes were switched off, or shifts added, since');
  T.eq(L.learn(ans, '', () => ({ gross: 4100, raw: 4000 })), null, 'more than the gross: not a matter of deductions');
  T.eq(L.learn(ans, '', () => null), null, 'a month with nothing in it');
  T.eq(L.learn(ans, '', (k) => ({ gross: 5000, raw: k === '2026-08' ? 4000 : 4700 })), null, 'one answer left is not enough');
});
T.test('broken answers do not break it', () => {
  T.eq(L.learn(null), null);
  T.eq(L.learn({ a: null, b: 'x', c: { a: 'other', exp: 'abc', amt: 5 } }), null);
});

T.section('the engine with the learned net');
function model(netAdj, months) {
  const settings = Defaults.defaultSettings();
  settings.startDate = '2025-01-01';
  const emp = Object.assign(Defaults.defaultEmployer(), { otLaw: false, otThreshold: 8 });
  const shifts = [];
  for (const mon of months || ['2026-09']) for (let d = 1; d <= 20; d++) {
    const k = mon + '-' + U.pad(d);
    if (U.dow(k) > 4) continue;
    shifts.push({ id: 'n' + mon + d, kind: 'shift', employerId: 'emp1', roleId: 'r_sadran', status: 'done', start: U.toEpoch(k, '08:00'), end: U.toEpoch(k, '16:00'), breakMin: 0, breakPaid: true, items: [] });
  }
  return Engine.buildModel({ settings, employers: [emp], roles: Defaults.defaultRoles(), dayRules: [], shifts, entries: [], netAdj });
}
T.test('the period summary moves the net by the correction and says so', () => {
  const a = Engine.periodSummary(model(0), '2026-09', 'emp1');
  const b = Engine.periodSummary(model(150), '2026-09', 'emp1');
  T.near(b.net.net, a.net.net - 150, 0.01); T.eq(b.net.learned, 150); T.eq(a.net.learned, undefined);
  T.near(b.gross, a.gross, 0.01);
});
T.test('the period summary caps it at 25% of the gross', () => {
  const b = Engine.periodSummary(model(1e6), '2026-09', 'emp1');
  T.near(b.net.learned, b.gross * 0.25, 0.01);
});
T.test('an empty month gets no correction', () => {
  const b = Engine.periodSummary(model(150), '2026-11', 'emp1');
  T.ok(!b.net.learned); T.eq(b.net.net, 0);
});
T.test('a range summary takes its share of the correction', () => {
  const a = Engine.rangeSummary(model(0), '2026-09-01', '2026-09-30');
  const b = Engine.rangeSummary(model(200), '2026-09-01', '2026-09-30');
  T.near(b.net.net, a.net.net - 200, 0.01); T.near(b.net.learned, 200, 0.01);
});

/** The same shifts with the settings as the person set them, and the answers about the salaries that arrived. */
function taught(answers, change) {
  const m = model(0);
  if (change) change(m.ctx.settings);
  return { m, L: Engine.learnNet(m, answers, '', 'emp1') };
}
const noTaxes = (s) => { s.birthDate = '2010-06-01'; s.tax.creditPoints = 50; };
T.test('no taxes: whatever arrived, the net stays the gross', () => {
  const g = Engine.periodSummary(model(0), '2026-09', 'emp1').gross;
  const ans = { '2026-08': { a: 'other', raw: 4000, exp: 4000, amt: 4900 }, '2026-09': { a: 'other', raw: Math.round(g), exp: Math.round(g), amt: Math.round(g * 1.3) } };
  const { m, L: got } = taught(ans, noTaxes);
  const b = Engine.periodSummary(m, '2026-09', 'emp1');
  T.eq(got, null); T.near(b.net.net, b.gross, 0.01); T.ok(!b.net.learned);
  // and with the old correction forced in: the last line of defence
  m.ctx.netAdj = -900;
  const c = Engine.periodSummary(m, '2026-09', 'emp1'), r = Engine.rangeSummary(m, '2026-09-01', '2026-09-30');
  T.near(c.net.net, c.gross, 0.01); T.ok(r.net.net <= r.gross + 0.01, 'the reports too');
});
T.test('the engine learns from answers about the calculation as it is now, and broken keys are passed over', () => {
  const raw = Math.round(Engine.periodSummary(model(0), '2026-09', 'emp1').net.net);
  const two = (amt) => ({ '2026-09': { a: 'other', raw, exp: raw, amt }, 'x': { a: 'other', raw, exp: raw, amt }, '2026-99': { a: 'other', raw, exp: raw, amt } });
  T.eq(taught(two(raw - 200)).L, null, 'one real month');
  const m = model(0, ['2026-08', '2026-09']), was = {}, ans = {};
  for (const pk of ['2026-08', '2026-09']) { was[pk] = Engine.periodSummary(m, pk, 'emp1').net.net; ans[pk] = { a: 'other', raw: Math.round(was[pk]), exp: Math.round(was[pk]), amt: Math.round(was[pk]) - 200 }; }
  T.eq(Engine.learnNet(m, ans, '', 'emp1').adj, 200); T.eq(m.ctx.netAdj, 200);
  T.near(Engine.periodSummary(m, '2026-09', 'emp1').net.net, was['2026-09'] - 200, 0.01);
  T.eq(Engine.learnNet(m, ans, '', 'emp1').adj, 200, 'again on a corrected model: the same');
  T.eq(Engine.learnNet(m, ans, '2026-09', 'emp1'), null, 'a reset'); T.eq(m.ctx.netAdj, 0);
  T.eq(Engine.learnNet(m, null, '', 'emp1'), null);
});
T.test('the app takes the correction from the engine, after the model is built', () => {
  const app = require('fs').readFileSync(require('path').join(__dirname, '../src/app/app.js'), 'utf8');
  T.ok(/Engine\.learnNet\(model, S\.meta\.salaryAns, S\.meta\.netLearnReset, /.test(app), 'recompute');
  T.ok(!/netAdj: App\.netLearned/.test(app), 'never from the answers alone');
});
