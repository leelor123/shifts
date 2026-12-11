/* A tap on a notification opens the app at what the notification is about (the user, 30 Nov 2026: "every notification
 * I tap opens the app at its own place; the arrival one opens the start of the shift"). Each kind declares its target
 * (an address with its ?action=), one handler routes it (App.openTarget: on a cold start, from the worker in a browser,
 * from the Android app while it is open), and inside the Android app a tap while the app is open reaches the page over
 * its channel (NoteOpen.java) instead of loading it again. */
const fs = require('fs');
const path = require('path');
const T = require('./t.js');
const { U, Engine, Defaults, NotePlan: NP } = globalThis;
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const javaDir = 'android/widgets/java';
const java = (f) => code(read(javaDir + '/' + f));

// the actions the app knows (App.doAction) and the kinds App.openNote opens a place of their own for
const app = code(read('src/app/app.js'));
const doAction = app.slice(app.indexOf('App.doAction = function'), app.indexOf('let quickFirst'));
const ACTIONS = new Set([...doAction.matchAll(/action === '([\w-]+)'/g)].map((m) => m[1]));
const ins = code(read('src/app/views-insights.js'));
const openNote = ins.slice(ins.indexOf('App.openNote = function'), ins.indexOf("App.actions['weekly-share']"));
const OWN = new Set([...openNote.matchAll(/rec\.type === '(\w+)'/g)].map((m) => m[1]));
// kinds whose place is the list of notifications, where they are explained (a summary, good news, a holiday's pay)
const LIST = new Set(['weekly', 'record', 'goal', 'birthday', 'holidayPay']);

function model() {
  const settings = Defaults.defaultSettings();
  settings.startDate = '2026-01-01';
  settings.onboarded = true;
  const start = U.toEpoch('2026-11-30', '16:00');
  const shifts = [{ id: 'p1', kind: 'shift', employerId: 'emp1', roleId: 'r_sadran', status: 'planned', start, end: start + 7 * 3600000, items: [] }];
  return { m: Engine.buildModel({ settings, employers: [Defaults.defaultEmployer()], roles: Defaults.defaultRoles(), dayRules: [], shifts, entries: [] }), start };
}
const target = (url) => { const u = new URL(url, 'https://x.test/shifts/'); return { action: u.searchParams.get('action') || '', type: u.searchParams.get('type') || '', u }; };

T.section('notifications: a tap opens what the notification is about');
T.test('every kind the app sends declares a target the app knows, and goes where its button goes', () => {
  const sent = ((app.match(/const NOTIFY = new Set\(\[([^\]]+)\]\)/) || [])[1] || '').replace(/['\s]/g, '').split(',');
  T.ok(sent.length >= 13, 'the kinds app.js sends');
  const { m, start } = model();
  const now = start - 50 * 60000;
  const cases = sent.map((k) => ({ key: (k === 'timer' ? 'timer-' + (now - 9 * 3600000) : k + '-x'), type: k, ref: k === 'upcoming' || k === 'confirmDone' ? 'p1' : undefined, title: 't', body: 'b', data: {} }));
  cases.push({ key: 'away-x', type: 'away', title: 't', body: 'b', data: { days: 3 } });
  for (const kind of ['tomorrow', 'usual', 'month', 'tip']) cases.push({ key: 'daily-' + kind, type: 'daily', ref: kind === 'tomorrow' ? 'p1' : undefined, title: '', body: '', data: { kind, dow: 1, shifts: 2, hours: 9, gross: 400, left: 3, tip: NP.TIPS[0].id } });
  for (const a of cases) {
    const l = NP.look(a, m, { now, roleName: () => 'סדרן' });
    const name = a.type + (a.data && a.data.kind ? ':' + a.data.kind : '');
    const t = target(l.url);
    T.ok(t.u.hash === '#home', name + ': the address is the app\'s own (' + l.url + ')');
    if (t.action) T.ok(ACTIONS.has(t.action), name + ': ?action=' + t.action + ' is one App.doAction knows');
    if (t.action === 'note') T.ok(OWN.has(t.type) || (t.type === a.type && (a.ref || LIST.has(t.type))), name + ': App.openNote has a place for it (' + l.url + ')');
    // with buttons, the body leads to one of them (the timer's body opened the list of notifications, not its "end and fix")
    if (l.acts.length) T.ok(l.acts.some((x) => x.url === l.url), name + ': the body goes where a button goes (' + l.url + ' / ' + l.acts.map((x) => x.url).join(' ') + ')');
  }
});
T.test('the targets the user was given (30 Nov 2026), kind by kind', () => {
  const { m, start } = model();
  const now = start - 50 * 60000;
  const url = (a) => NP.look(Object.assign({ title: 't', body: 'b', data: {} }, a), m, { now, roleName: () => 'סדרן' }).url;
  T.eq(target(url({ key: 'timer-' + (now - 9 * 3600000), type: 'timer' })).action, 'stop', 'the timer left on: end and fix');
  T.eq(target(url({ key: 'away-x', type: 'away', data: { days: 3 } })).action, 'add', 'forgot to log: the editor');
  T.eq(target(url({ key: 'daily-m', type: 'daily', data: { kind: 'month', shifts: 2, hours: 9, gross: 400, left: 3 } })).action, 'summary', 'the period so far: its summary');
  T.ok(doAction.includes("action === 'summary' && App.actions['go-summary']"), 'the summary opens the period\'s summary');
  T.ok(doAction.includes("action === 'notes' && App.actions.insights"), 'the group of notifications: the list');
  T.ok(/action === 'running'[\s\S]{0,300}timer-card[\s\S]{0,300}scrollIntoView/.test(doAction), 'the running shift: its card in view');
  // the list's kinds: the list opened on that one, in view, marked a moment, read. A record not here yet never holds the
  // list back (seen on the phone, 30 Nov 2026: 3.7 s of nothing): it opens at once and goes to the row when it comes
  T.ok(openNote.includes('later(() => App.actions.insights(rec.key))') && !/setTimeout\(open, 250\)|\+\+n > 12\) App\.actions\.insights/.test(openNote), 'the list at once, on it');
  const li = ins.slice(ins.indexOf('App.actions.insights = (focus)'), ins.indexOf('App.openNote = function'));
  T.ok(/if \(rec\) toRow\(rec, true\); else if \(focus\) awaitRec\(\);/.test(li) && /sheetEl\.isConnected/.test(li) && /redraw\(\); toRow\(r, false\)/.test(li), 'a record that comes later: its row then, while the list is open');
  T.ok(li.includes("n.id === focusId ? ' nt-focus'") && li.includes('sb.scrollTop = ') && li.includes('read: true'), 'its row: tinted, in view, read');
  T.ok(/\.card-link\.nt-focus::before \{[^}]*opacity: 0; animation: nt-focus/.test(read('src/styles.css')), 'a calm tint that fades');
});
T.test('the running shift, the settings test and the browser\'s ones carry their target too', () => {
  const rn = code(read('src/app/run-note.js'));
  T.ok(/data: \{ url: '\.\/\?action=running#home'/.test(rn), 'the browser\'s running-shift notification: the running shift');
  T.ok(ACTIONS.has('running'), 'App.doAction knows "running"');
  const st = code(read('src/app/views-settings.js'));
  const test = st.slice(st.indexOf("App.webNote(look.title"), st.indexOf("App.webNote(look.title") + 260);
  T.ok(/data: \{ url: look\.url/.test(test), 'the settings test in a browser: its target');
  const sw = code(read('src/sw.js'));
  const rc = sw.slice(sw.indexOf('async function runClick'), sw.indexOf("self.addEventListener('notificationclose'"));
  T.ok(rc.includes("type: 'shaati-open'") && rc.includes('d.url'), 'the worker hands the running shift\'s target to the open app like every other one');
});

T.test('one handler routes a target: on a cold start, from the worker, from the Android app', () => {
  T.ok(/App\.readTarget = function/.test(app) && /App\.openTarget = function/.test(app), 'App.readTarget and App.openTarget');
  const boot = app.slice(app.indexOf('App.fieldHints(document)'), app.indexOf('const Cloud = root.Cloud;'));
  T.ok(/App\.pendingAction = App\.readTarget\(location\.search\)/.test(boot), 'the cold start reads the address through it');
  T.ok(!/pendingNote = App\.pendingAction === 'note'/.test(boot), 'no second reader at boot');
  const pn = code(read('src/app/phone-notes.js'));
  T.ok(/'shaati-open'[\s\S]{0,200}App\.openTarget\(e\.data\.url\)/.test(pn) && !/p\.get\('action'\)/.test(pn), 'the worker\'s message goes through it');
  const w = code(read('src/app/widgets.js'));
  const i = w.indexOf("data.startsWith('shaati:open ')"), j = w.indexOf('NativeSignIn.other()');
  T.ok(i > 0 && j > i && /App\.openTarget\(data\.slice\(12\)\)/.test(w), 'the Android app\'s message goes through it (before the sign-in\'s "another hello")');
  const ot = app.slice(app.indexOf('App.openTarget = function'), app.indexOf('App.doAction = function'));
  T.ok(/origin !== location\.origin/.test(ot), 'only the app\'s own addresses');
  T.ok(/visibilityState/.test(ot), 'it waits until the app is on the screen (the sheet rises in view)');
  T.ok(/same/.test(ot), 'a second tap on the same notification never opens it twice');
});

T.section('notifications in the Android app: the target, and no second load');
T.test('every notification\'s body declares its target (none opens the bare home screen)', () => {
  const bad = [];
  for (const f of fs.readdirSync(path.join(ROOT, javaDir)).filter((x) => x.endsWith('.java'))) {
    const c = java(f);
    const re = /\.setContentIntent\(([^;]*?)\)\s*\n/g;
    let mm;
    while ((mm = re.exec(c))) {
      const arg = mm[1];
      // the builder around it: a group's summary (it only gathers the others) may open home
      const from = c.lastIndexOf('Builder(', mm.index), to = c.indexOf(';', mm.index);
      const summary = /setGroupSummary\(true\)/.test(c.slice(from, to));
      if (/"\.\/#home"/.test(arg)) bad.push(f + ': ' + arg.trim());
      // several of ours in one group: the list of notifications
      if (summary && f === 'NoteCenter.java') T.ok(/action=notes/.test(arg), 'the group of notifications opens the list');
    }
  }
  T.eq(bad.join(' | '), '', 'a body that opens only the home screen');
});
T.test('the arrival and the leaving: the body opens what the first button opens', () => {
  const g = java('WorkGeo.java');
  const post = g.slice(g.indexOf('private static void post(Context c, NotificationManager nm, boolean start'), g.indexOf('static boolean isGeo'));
  T.ok(/String go = start \? "\.\/\?action=arrive&t=" \+ now/.test(post) && /: "\.\/\?action=stop"/.test(post), 'one target: the arrival question, or the end of the shift');
  const uses = (post.match(/NoteCenter\.open\(c, go,/g) || []).length;
  T.eq(uses, 3, 'the body, the first button and the group\'s summary open the same');
  T.ok(!/NoteCenter\.open\(c, "\.\/#home"/.test(post), 'never the bare home screen');
});
T.test('the running shift opens the running shift', () => {
  T.ok(/NoteCenter\.open\(c, "\.\/\?action=running#home", 7400\)/.test(java('RunningNote.java')), 'RunningNote');
});
T.test('a tap while the app is open reaches the page over its channel (no second load, no flicker)', () => {
  const nc = java('NoteCenter.java'), sw = java('ShaatiWidget.java'), no = java('NoteOpen.java');
  T.ok(/new Intent\(Intent\.ACTION_VIEW, address\(url\), c, NoteOpen\.class\)/.test(nc), 'the notifications open through NoteOpen');
  T.ok(/new Intent\(Intent\.ACTION_VIEW, u, c, NoteOpen\.class\)/.test(sw), 'the widgets and the tile too');
  T.ok(!/LauncherActivity\.class/.test(nc + sw), 'nothing starts the launcher around it');
  T.ok(/static volatile Sink sink;/.test(no) && /isTaskRoot\(\)/.test(no) && /LauncherActivity\.class/.test(no), 'NoteOpen: to the open page, else the launcher with the address');
  T.ok(/overridePendingTransition\(0, 0\)/.test(no), 'it never shows a frame of its own');
  const and = read('tools/android.js'), wl = read('android/widgets/java/WidgetLink.java');
  T.ok(/NoteOpen\.sink = /.test(wl) && /"shaati:open " \+ url/.test(wl) && /RESULT_SUCCESS/.test(wl), 'the channel hands the address to the page, and says whether the page took it');
  // the launcher finishes itself right after Chrome opens (seen on the phone, 30 Nov 2026): what goes to the page later
  // must not hang on it, or every tap on a notification starts the app again and the page loads again
  const ready = wl.slice(wl.indexOf('public void onMessageChannelReady'), wl.indexOf('public void onPostMessage'));
  T.ok(ready.length > 0 && !/isFinishing\(\)|runOnUiThread|LauncherActivity/.test(ready), 'the later messages to the page do not depend on the launcher being alive');
  T.ok(/SignInActivity\.sink = \(m\) -> MAIN\.post\(\(\) -> post\(m\)\);/.test(ready) && /NoteOpen\.sink = \(url\) -> post\(/.test(ready) && /WorkGeo\.sink = \(st\) -> MAIN\.post\(\(\) -> post\(st\)\);/.test(ready),
    'sign-in, the notification target and the workplace status go over the session that reaches the page then');
  T.ok(/static boolean post\(String message\) \{\s*CustomTabsSession s = session\(\);/.test(wl), 'post() looks the session up at the time');
  T.ok(!/NoteOpen\.sink = null/.test(and + wl), 'the open page is not forgotten when the launcher goes');
  T.ok(/<activity android:name="\.NoteOpen"[^>]*android:theme="@style\/SignInTheme"[^>]*android:noHistory="true"/.test(and) && /<activity android:name="\.NoteOpen"[^>]*android:exported="false"/.test(and), 'registered: see-through, not kept, not open to other apps');
});
