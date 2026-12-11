/* The link between the open page and the Android app (the user, 11 Dec 2026: a shift started or ended in the app did
 * not show on the widget). Android ends the app's process at will, and the message channel with it: the page kept its
 * port and sent into nothing, and coming back from the recent apps asked for no new channel. The app now keeps its
 * Chrome session's id and attaches to it again whenever something wakes it (android/widgets/java/WidgetLink.java), and
 * answers every snapshot; the page wakes it from a tap when a snapshot goes unanswered (src/app/widgets.js,
 * WakeActivity.java). */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const T = require('./t.js');
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
const java = (f) => code(read('android/widgets/java/' + f));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

T.section('the link between the page and the Android app');

T.test('the app keeps its session\'s id and attaches to the same session again when Android ended its process', () => {
  const wl = java('WidgetLink.java');
  T.ok(/putString\(BROWSER, browser\)\.putInt\(ID, id\)/.test(wl), 'adopt keeps the browser and the id');
  T.ok(/CustomTabsClient\.bindCustomTabsService\(app, browser, conn\)/.test(wl), 'a later process binds to the same browser');
  T.ok(/client\.warmup\(0\);\s*sOwn = client\.newSession\(callback\(app, null, null\), id\);/.test(wl), 'and attaches to the same session id, warmed up first');
  T.ok(/if \(sOwn != null\) \{ sRequested = false; request\(0\); \}/.test(wl), 'then asks for a new channel');
  T.ok(/if \(sLauncher != null \|\| sOwn != null \|\| sAttaching\) \{\s*if \(force && session\(\) != null\) \{ sRequested = false; request\(0\); \}\s*return;\s*\}\s*attach\(app\);/.test(wl),
    'never a second session in a process that has one; the page\'s own wake asks for a new channel there');
  T.ok(/if \(sConn != this\) return; \/\/ the launcher/.test(read('android/widgets/java/WidgetLink.java')), 'an attach the launcher overtook stops');
  const ready = wl.slice(wl.indexOf('public void onMessageChannelReady'), wl.indexOf('public void onPostMessage'));
  T.ok(ready.indexOf('"shaati:ack"') > ready.indexOf('"shaati:signin"') && ready.indexOf('"shaati:signin"') > ready.indexOf('"shaati:widgets"'), 'the hello says it answers, after the sign-in\'s hello');
  const post = wl.slice(wl.indexOf('public void onPostMessage'));
  T.ok(/WidgetData\.save\(app, message\);\s*post\("shaati:got"\);/.test(post), 'every snapshot is answered');
  T.ok(/if \("shaati:ping"\.equals\(message\)\) \{ post\("shaati:got"\); return; \}/.test(post), 'and a ping');
  T.ok(/if \(navigationEvent == TAB_SHOWN && !sChannelUp\)/.test(wl), 'back to the front with no channel: asked for again');
  const la = read('tools/android.js');
  T.ok(/int session = com\.google\.androidbrowserhelper\.trusted\.SessionStore\.makeSessionId\(getTaskId\(\)\);\s*mShaatiLauncher = new com\.google\.androidbrowserhelper\.trusted\.TwaLauncher\(this, CHROME, session,/.test(la)
    && la.includes('adoptForWidgets(CHROME, session);'), 'the launcher hands over the id it opened the page with');
  T.ok(la.includes('adoptForWidgets(null, 0);'), 'without Chrome: no id kept (the browser helper\'s own session)');
});

T.test('whatever wakes the app attaches it again: a widget, its refresh, the tile, an alarm, the page', () => {
  T.ok(/WidgetLink\.sendTaps\(c\);\s*WidgetLink\.wake\(c, false\);/.test(java('WidgetData.java')), 'a tap on a widget, the tile or the notification: sent to the open page, else attached');
  const sw = java('ShaatiWidget.java');
  T.ok(/public void onUpdate\([\s\S]*?WidgetLink\.wake\(c, false\);\s*\}/.test(sw), 'the home screen\'s own refresh');
  T.ok(/public void onStartListening\(\) \{\s*show\(\);\s*WidgetLink\.wake\(this, false\);/.test(java('ShiftTile.java')), 'the tile shown');
  T.ok(/WidgetLink\.wake\(app, false\);/.test(java('NoteWake.java')), 'the app\'s own alarms');
  const wa = java('WakeActivity.java');
  T.ok(/super\.onCreate\(savedInstanceState\);\s*WidgetLink\.wake\(this, true\);\s*finish\(\);\s*overridePendingTransition\(0, 0\);/.test(wa), 'the page\'s wake: closed at once, never a frame of its own');
  const a = read('tools/android.js');
  const act = (a.match(/<activity android:name="\.WakeActivity"[\s\S]*?<\/activity>/) || [''])[0];
  T.ok(/android:exported="true"/.test(act) && /android:theme="@android:style\/Theme\.NoDisplay"/.test(act), 'opened from Chrome, never shows');
  T.ok(/<data android:scheme="shaati-link" android:host="wake" \/>/.test(act) && /category\.BROWSABLE/.test(act), 'shaati-link://wake');
  T.ok(!/taskAffinity/.test(act), 'in the app\'s own task: no task switch over the page');
  T.ok(read('src/app/widgets.js').includes("root.location.href = 'shaati-link://wake';"), 'the page opens the same address');
});

T.test('the running-shift notification counts the time worked, as the widget does', () => {
  const rn = java('RunningNote.java'), sw = java('ShaatiWidget.java');
  T.ok(/long worked = \(breakAt > 0 \? breakAt : System\.currentTimeMillis\(\)\) - start - breaks;/.test(sw), 'the widget: breaks left out');
  T.ok(/long worked = Math\.max\(0, \(breakAt > 0 \? breakAt : now\) - start - breaks\);/.test(rn) && /long when = onBreak \? start : start \+ breaks;/.test(rn), 'the notification too');
  T.ok(!/\.setWhen\(start\)/.test(rn) && (rn.match(/\.setWhen\(when\)/g) || []).length === 2, 'both looks');
});

/** The page's widgets code with an Android app that answers (or not), a tap just made (or not). */
function page(opts) {
  opts = opts || {};
  const win = {}, doc = {};
  const ls = new Map(opts.ls || []);
  const went = [];
  const ctx = {
    console: { warn() {}, log() {} }, setTimeout, clearTimeout, setInterval: () => 0,
    App: { androidApp: opts.app !== false, model: {}, afterUnlock: (fn) => fn() },
    Store: { S: { meta: { widgetsTip: 1 }, settings: { onboarded: true } }, on() {}, setMeta: async () => {} },
    U: { LANG: 'he' }, Engine: {}, UI: { toast() {} },
    localStorage: { getItem: (k) => (ls.has(k) ? ls.get(k) : null), setItem: (k, v) => ls.set(k, String(v)) },
    navigator: { userActivation: { isActive: opts.tap !== false } },
    performance: { now: () => (opts.early ? 1000 : 60000) },
    document: { visibilityState: 'visible', addEventListener: (t, fn) => { doc[t] = fn; } },
    addEventListener: (t, fn) => { win[t] = fn; },
  };
  ctx.location = { origin: 'https://site', host: 'site', get href() { return 'https://site/'; }, set href(v) { went.push(v); } };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(read('src/app/widgets.js'), ctx, { filename: 'app/widgets.js' });
  let n = 0;
  ctx.App.widgetSnapshot = () => ({ v: 1, at: 1, gross: '₪' + (++n), periodTo: '2099-12-31' });
  const port = {
    sent: [], onmessage: null,
    postMessage(m) {
      this.sent.push(m);
      // an app that answers: "got" for each snapshot and ping, as WidgetLink does
      if (opts.answers && (m.charAt(0) === '{' || m === 'shaati:ping')) setTimeout(() => port.onmessage({ data: 'shaati:got' }), 5);
    },
  };
  const P = {
    ctx, ls, went, port, doc,
    get W() { return ctx.App.widgets; },
    connect() {
      win.message({ origin: 'android-app://site', data: '', ports: [port] });
      for (const h of opts.hellos || ['shaati:widgets', 'shaati:signin', 'shaati:ack']) port.onmessage({ data: h });
    },
  };
  return P;
}

T.atest('the page wakes the Android app when its numbers go unanswered right after a tap, and only then', async () => {
  const lost = page(), answered = page({ answers: true }), web = page({ app: false }), noTap = page({ tap: false });
  const old = page({ hellos: ['shaati:widgets', 'shaati:signin', 'shaati:notes'] });
  for (const p of [lost, answered, web, noTap, old]) { p.connect(); p.W.send(true); }
  T.eq(lost.ls.get('shaati.linkAck'), '1', 'an app that answers is known, for the next opening too');
  T.eq(old.ls.get('shaati.linkAck'), '0', 'an app before it is not');
  await wait(1300);
  T.eq(lost.went.join(), 'shaati-link://wake', 'unanswered right after a tap: the app is woken');
  T.eq(lost.W.link.dead, true, 'and the link is known to be gone');
  T.eq(answered.went.length, 0, 'answered: nothing');
  T.eq(answered.W.link.dead, false);
  T.eq(web.went.length, 0, 'the site in a browser never opens the app\'s address');
  T.eq(old.went.length, 0, 'an app that never answers is never woken (it has no such screen)');
  T.eq(noTap.went.length, 0, 'no tap: Chrome would refuse, nothing is tried');
  T.eq(noTap.W.link.dead, true, 'but the link is known to be gone');
  // the next change comes from a tap: woken at once, no waiting for another snapshot to go unanswered
  noTap.ctx.navigator.userActivation.isActive = true;
  noTap.W.push();
  T.eq(noTap.went.join(), 'shaati-link://wake', 'the next tap wakes it at once');
  // once in a while: a wake that did not help is not repeated on every change
  lost.W.push();
  T.eq(lost.went.length, 1, 'not again within 15 seconds');
  // the app came back: a new port, and the link holds again
  lost.port.sent.length = 0;
  lost.connect();
  T.eq(lost.W.link.dead, false, 'a new channel is alive');
  T.ok(lost.port.sent.some((m) => m.charAt(0) === '{'), 'and gets the numbers at once');
});

T.atest('back to the front the page checks the link; a page whose channel never came wakes the app from a tap', async () => {
  const p = page({ answers: true });
  p.connect();
  p.port.sent.length = 0;
  p.doc.visibilitychange();
  T.ok(p.port.sent.includes('ask') && p.port.sent.includes('shaati:ping'), 'the taps asked for, and a ping');
  await wait(60);
  T.eq(p.W.link.dead, false, 'answered: alive');
  // the page loaded while the app's process was already gone: no port at all
  const none = page({ ls: [['shaati.linkAck', '1']] });
  none.W.push();
  T.eq(none.went.join(), 'shaati-link://wake', 'a change from a tap wakes the app');
  const early = page({ ls: [['shaati.linkAck', '1']], early: true });
  early.W.push();
  T.eq(early.went.length, 0, 'not in the first seconds after the load: the channel is still on its way');
  const never = page();
  never.W.push();
  T.eq(never.went.length, 0, 'never known to answer: nothing');
});

T.test('the app\'s clock turns its seconds together with the widget\'s and the notification\'s', () => {
  const app = code(read('src/app/app.js'));
  T.ok(/let into = a \? \(now - a\.start - brk\) % 1000 : 0;/.test(app) && /tickId = setTimeout\(\(\) => \{ tickId = 0; App\.tickTimer\(\); \}, 1000 - into \+ 15\);/.test(app),
    'each tick just after the running clock\'s next whole second');
  T.ok(/else if \(!want && tickId\) \{ clearTimeout\(tickId\); tickId = 0; \}/.test(app), 'stopped with the shift or the app hidden');
  T.ok(!/setInterval\(App\.tickTimer/.test(app), 'no free-running interval');
});
