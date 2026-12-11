/* A suggestion at work (src/core/arrive.js, src/app/arrive.js, android/widgets/java/WorkGeo*.java): when the suggestion
 * comes, that it only suggests (never starts or ends a shift itself), that the spot never leaves the phone, that the
 * disclosure comes before Android's permission windows, and that the web rules and the phone's rules stay the same. */
const fs = require('fs');
const path = require('path');
const T = require('./t.js');
const A = globalThis.Arrive;
const ROOT = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const MIN = 60000;
const now = 1_800_000_000_000;

T.section('a suggestion at work');
T.test('an Android app from before 1.38 is told the feature comes with its update, never to open "the Android app"', () => {
  const s = read('src/app/arrive.js');
  T.ok(/const oldApp = \(\) => !native && !!\(App\.widgets && App\.widgets\.connected\);/.test(s), 'old app: widgets talk, no geofence hello');
  T.ok(s.indexOf('if (oldApp())') < s.indexOf("if (!native) return 'באפליקציה לאנדרואיד"), 'checked before the browser line (subtitle)');
  T.ok(s.indexOf('if (oldApp()) {') < s.indexOf('if (!native) {'), 'checked before the browser card (section)');
});
T.test('arriving with no shift running suggests a start; with one running, nothing', () => {
  T.eq(A.decide({ kind: 'in', active: false, now }), 'start');
  T.eq(A.decide({ kind: 'in', active: true, now }), null);
});
T.test('the same arrival is suggested once: Android sending the stay again, or out and back within 30 minutes', () => {
  // suggested at now - 10 min and never left since
  T.eq(A.decide({ kind: 'in', active: false, now, lastInNote: now - 10 * MIN, lastExit: now - 60 * MIN }), null);
  // left 5 minutes after the suggestion and came back 10 minutes later: the same stay
  T.eq(A.decide({ kind: 'in', active: false, now, lastInNote: now - 15 * MIN, lastExit: now - 10 * MIN }), null);
  // away 40 minutes since the last suggestion: a new arrival
  T.eq(A.decide({ kind: 'in', active: false, now, lastInNote: now - 5 * 60 * MIN, lastExit: now - 40 * MIN }), 'start');
});
T.test('leaving suggests an end only while a shift runs, and once per hour at most', () => {
  T.eq(A.decide({ kind: 'out', active: false, now }), null);
  T.eq(A.decide({ kind: 'out', active: true, now }), 'stop');
  T.eq(A.decide({ kind: 'out', active: true, now, lastOutNote: now - 20 * MIN }), null);
  T.eq(A.decide({ kind: 'out', active: true, now, lastOutNote: now - 61 * MIN }), 'stop');
  T.eq(A.decide({ kind: 'sideways', active: true, now }), null);
});
T.test('the radius is one of the offered ones; anything else is the default', () => {
  T.eq(A.radius(150), 150);
  T.eq(A.radius('500'), 500);
  T.eq(A.radius(5), A.DEFAULT_R);
  T.eq(A.radius('x'), A.DEFAULT_R);
  T.ok(A.RADII.includes(A.DEFAULT_R));
  T.ok(Math.min(...A.RADII) >= 100, 'Android geofences below ~100 m miss often');
});
T.test('the setup link opens the Android app screen with the radius only', () => {
  const u = A.setupUrl(150);
  T.eq(u, 'intent://save?r=150#Intent;scheme=shaati-geo;package=io.github.leelor123.shifts;end');
  T.eq(A.setupUrl('9999'), 'intent://save?r=300#Intent;scheme=shaati-geo;package=io.github.leelor123.shifts;end');
});
T.test('several workplaces: up to MAX_PLACES, each with its id, radius, name and employer, never a spot', () => {
  T.eq(A.MAX_PLACES, 3);
  T.eq(A.nextId([]), 'p1');
  T.eq(A.nextId([{ id: 'work' }, { id: 'p1' }]), 'p2');
  T.eq(A.nextId([{ id: 'p2' }]), 'p1');
  T.eq(A.nextId([{ id: 'work' }, { id: 'p1' }, { id: 'p2' }]), null, 'full');
  const s = A.readStatus({ geo: 1, on: true, places: [{ id: 'p1', r: 150, n: '  הסניף\n בדיזנגוף ', e: 'emp_1', lat: 32.1, lng: 34.8 }, { id: 'p1' }, { id: 'zz' }, { id: 'p2', e: 'a b' }, { id: 'p3' }, { id: 'work' }] });
  T.eq(JSON.stringify(s.places), JSON.stringify([{ id: 'p1', r: 150, n: 'הסניף בדיזנגוף', e: 'emp_1' }, { id: 'p2', r: 300, n: '', e: '' }, { id: 'p3', r: 300, n: '', e: '' }]), 'cleaned, no spot, no repeats, at most 3');
  T.eq(A.readStatus({ geo: 1, on: true }).places, undefined, 'an app before 1.39 sends no list');
  T.eq(A.cleanName('x'.repeat(50)).length, 30);
  T.eq(A.cleanEmp('../x'), '');
  T.eq(A.setupUrl(500, { id: 'p2', name: 'בר', emp: 'e1' }), 'intent://save?r=500&id=p2&n=%D7%91%D7%A8&e=e1#Intent;scheme=shaati-geo;package=io.github.leelor123.shifts;end');
  T.eq(A.setupUrl(500, { id: '../x', emp: 'a&b' }), 'intent://save?r=500#Intent;scheme=shaati-geo;package=io.github.leelor123.shifts;end', 'nothing else rides in it');
});
T.test('the phone keeps the same places rules: the same maximum and ids, the old single spot kept as "work"', () => {
  const j = read('android/widgets/java/WorkGeo.java');
  const rc = read('android/widgets/java/WorkGeoReceiver.java');
  T.ok(j.includes('MAX_PLACES = ' + A.MAX_PLACES + ';'), 'maximum');
  T.ok(j.includes('id.equals("work") || id.equals("p1") || id.equals("p2") || id.equals("p3")'), 'ids as Arrive.PLACE_ID');
  T.eq(String(A.PLACE_ID), '/^(work|p[1-3])$/', 'page ids');
  T.ok(/if \(!p\.getBoolean\("on", false\) \|\| !p\.contains\("lat"\)\) return out;[\s\S]*put\("id", "work"\)/.test(j), 'an update keeps the place saved before 1.39');
  T.ok(j.includes('.setRequestId(o.optString("id"))'), 'one circle per place');
  T.ok(rc.includes('ids.add(g.getRequestId())'), 'a crossing names its places');
  T.ok(j.includes('"./?action=arrive&t=" + now + (emp.isEmpty() ? "" : "&emp=" + Uri.encode(emp))'), 'the start button names the moment and the employer');
  T.ok(j.includes('offIntent(c, id)') && rc.includes('WorkGeo.off(app, i.getStringExtra("id"))'), 'the notification turns off that place only');
  T.ok(read('android/widgets/java/WorkGeoActivity.java').includes('if (!WorkGeo.canSave(this, mId)) { finish(); return; }'), 'full: the screen asks nothing');
});
T.test('review fixes (15 Nov 2026): an emoji is never cut in half, the next place starts empty, a failed re-save keeps the place, one crossing uses up one suggestion', () => {
  const name = 'a'.repeat(29) + String.fromCodePoint(0x1F600) + 'b';
  T.eq(Array.from(A.cleanName(name)).length, 30);
  T.ok(A.setupUrl(300, { id: 'p1', name }).includes('&n='), 'the link is built (it threw)');
  const j = read('android/widgets/java/WorkGeo.java');
  T.ok(j.includes('Character.isHighSurrogate(t.charAt(29)) ? 29 : 30'), 'the phone cuts the same way');
  T.ok(/addName = '';\s*addEmp = '';\s*root\.location\.href = url;/.test(read('src/app/arrive.js')), 'the form empties on save');
  T.ok(read('android/widgets/java/WorkGeoActivity.java').includes('if (mPrev != null) WorkGeo.putBack(getApplicationContext(), mPrev);'), 'a place saved again comes back on a refusal');
  T.ok(j.includes('o.put("start".equals(x) ? "lastInNote" : "lastOutNote", now);') && j.includes('if (ids.contains(prefs(c).getString("noteFor", ""))) cancel(nm, TAG_IN);'), 'only the noted place counts; leaving another place keeps the suggestion');
});
T.test('?action=start&emp=: the shift starts at that employer, after the same question', () => {
  const app = read('src/app/app.js');
  T.ok(app.includes("App.pendingEmp = (action === 'start' || action === 'arrive') && root.Arrive ? root.Arrive.cleanEmp(p.get('emp')) : '';"), 'read and cleaned (App.readTarget)');
  T.ok(/UI\.confirm\('התחל משמרת', emp && S\.employers\.length > 1 \? emp\.name \|\| '' : '', 'התחלה'\)\.then\(\(ok\) => \{ if \(ok && !S\.activeShift\) startAt\(emp\); \}\);/.test(app), 'asks first');
  T.ok(read('src/app/phone-notes.js').includes('App.openTarget(e.data.url);') && /App\.openTarget = function[\s\S]*?App\.readTarget\(u\.search\)/.test(app), 'a tap while the app is open too (the same reader)');
});
T.test('the arrival suggestion (1.45): "start a shift" asks when you came; "no, thanks" only closes it', () => {
  const j = read('android/widgets/java/WorkGeo.java');
  const rc = read('android/widgets/java/WorkGeoReceiver.java');
  T.ok(j.includes('lc.getString(start ? R.string.w_geo_no : R.string.w_geo_off), start ? noIntent(c) : offIntent(c, id)'), 'arriving: no, thanks; leaving: turn off');
  T.ok(rc.includes('if (WorkGeo.ACTION_NO.equals(a)) {') && j.includes('if (nm != null) cancel(nm, TAG_IN);'), 'no, thanks closes the arrival suggestion and nothing else');
  for (const l of ['', '-en', '-ru', '-ar', '-fr', '-es', '-am']) T.ok(/<string name="w_geo_no">[^<]+<\/string>/.test(read('android/widgets/res/values' + l + '/w_strings.xml')), 'w_geo_no ' + (l || 'he'));
  const app = read('src/app/app.js');
  T.ok(app.includes("App.pendingArrive = action === 'arrive' && root.Arrive ? root.Arrive.arrivedAt(p.get('t'), Date.now()) : null;") && app.includes("if (action === 'arrive' && !S.activeShift && App.arriveSheet) App.arriveSheet(emp, came);"), 'the app asks');
  T.ok(read('src/app/phone-notes.js').includes('App.openTarget(e.data.url);') && read('src/app/widgets.js').includes("App.openTarget(data.slice(12))"), 'a tap while the app is open too (a browser, the Android app)');
  // the notification's body opens what "start a shift" opens (the user, 30 Nov 2026)
  T.ok(j.includes('NoteCenter.open(c, go, tag.hashCode())'), 'the body: the arrival question too');
  // when you came: the moment the phone had stayed inside, less the dwell, on the whole minute
  const now = new Date(2026, 10, 26, 13, 7, 30).getTime();
  T.eq(A.arrivedAt(String(now - 60000), now), new Date(2026, 10, 26, 13, 1).getTime());
  T.eq(A.arrivedAt(String(now + 3600000), now), null, 'in the future');
  T.eq(A.arrivedAt(String(now - 25 * 3600000), now), null, 'over a day old');
  T.eq(A.arrivedAt('x', now), null);
  T.eq(A.arrivedAt(null, now), null);
  T.eq(A.arrivedAt('', now), null);
  // a time of day typed: today, or yesterday when today's is still to come
  T.eq(A.lastAt('12:30', now), new Date(2026, 10, 26, 12, 30).getTime());
  T.eq(A.lastAt('13:07', now), new Date(2026, 10, 26, 13, 7).getTime());
  T.eq(A.lastAt('22:10', now), new Date(2026, 10, 25, 22, 10).getTime(), 'after midnight about the evening before');
  T.eq(A.lastAt('24:00', now), null);
  T.eq(A.lastAt('7:00', now), null);
});
T.test('the status message from the phone keeps on, radius and permissions; a spot in it is dropped', () => {
  const s = A.readStatus({ geo: 1, on: true, r: 150, bg: true, fg: true, lat: 32.1, lng: 34.8 });
  T.eq(JSON.stringify(s), JSON.stringify({ on: true, r: 150, bg: true, fg: true, attn: false }));
  // attn: saved and allowed, but Google Play services refused to watch the place; never together with on
  T.eq(A.readStatus({ geo: 1, on: false, attn: true, bg: true, fg: true }).attn, true);
  T.eq(A.readStatus({ geo: 1, on: true, attn: true }).attn, false);
  T.eq(A.readStatus({ geo: 1, attn: 'yes' }).attn, false);
  T.eq(A.readStatus({ notes: 1 }), null);
  T.eq(A.readStatus(null), null);
  T.eq(A.readStatus({ geo: 1, on: 'yes' }).on, false);
});

T.section('a suggestion at work: the phone and the page stay in step');
const java = read('android/widgets/java/WorkGeo.java');
const act = read('android/widgets/java/WorkGeoActivity.java');
const recv = read('android/widgets/java/WorkGeoReceiver.java');
const all = java + act + recv;
const code = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
T.test('the same numbers on the phone as in core/arrive.js', () => {
  T.ok(java.includes(`RADII = { ${A.RADII.join(', ')} }`), 'radii');
  T.ok(java.includes(`DEFAULT_R = ${A.DEFAULT_R};`), 'default radius');
  T.ok(java.includes(`AWAY_MS = ${A.AWAY_MS / MIN} * MIN;`), 'away');
  T.ok(java.includes(`LEAVE_GAP_MS = ${A.LEAVE_GAP_MS / MIN} * MIN;`), 'leave gap');
  T.ok(java.includes(`DWELL_MS = ${A.DWELL_MS / MIN} * 60000;`), 'dwell');
  T.ok(/if \(active\) return null;\s*if \(lastInNote > 0 && \(lastExit < lastInNote \|\| now - lastExit < AWAY_MS\)\) return null;\s*return "start";/.test(java), 'arrival rule');
  T.ok(/if \(!active\) return null;\s*if \(lastOutNote > 0 && now - lastOutNote < LEAVE_GAP_MS\) return null;\s*return "stop";/.test(java), 'leaving rule');
});
T.test('quiet hours: the phone uses the app\'s one night rule (Moments.quietHour), and comes silent then', () => {
  const m = read('src/core/moments.js');
  T.ok(/const quietHour = \(ms\) => \{ const h = new Date\(ms\)\.getHours\(\); return h >= 23 \|\| h < 6; \};/.test(m), 'moments.js rule as known');
  T.ok(java.includes('return h >= 23 || h < 6;'), 'WorkGeo.quietHour is the same');
  T.ok(/\.setSilent\(quiet\)/.test(java), 'silent at night, not dropped (a night shift starts then)');
});
T.test('it never starts or ends a shift itself: the buttons open ?action=arrive / ?action=stop, which ask first', () => {
  T.ok(!/WidgetData\.tap\s*\(|"taps"|startShift|stopShift/.test(code(all)), 'no widget tap and no shift change in WorkGeo*');
  T.ok(java.includes('"./?action=arrive&t="') && java.includes('"./?action=stop"'), 'the two buttons');
  const app = read('src/app/app.js');
  T.ok(/action === 'start' && !S\.activeShift\) UI\.confirm\(/.test(app), '?action=start (an Android app before 1.45) asks');
  // ?action=arrive asks when you came and whether you are still there: the shift starts only from that sheet's "still at work"
  const sh = read('src/app/views-shift.js');
  const ask = sh.slice(sh.indexOf('App.arriveSheet = function'), sh.indexOf('App.sheetsApi.shiftEditor = function'));
  const here = ask.indexOf("el.querySelector('[data-aa-here]').onclick"), gone = ask.indexOf("el.querySelector('[data-aa-gone]').onclick");
  T.ok(ask.length > 100 && (ask.match(/startShift/g) || []).length === 1 && ask.indexOf('startShift') > here && ask.indexOf('startShift') < gone && here > 0, '?action=arrive asks first');
  T.ok(/action === 'stop' && S\.activeShift\) UI\.confirm\(/.test(app), '?action=stop asks');
  const web = code(read('src/app/arrive.js'));
  T.ok(!/startShift|stopShift|timer-start/.test(web), 'the settings section never starts a shift');
});
T.test('the spot never leaves the phone: not to the page, the database, a backup or anywhere', () => {
  // the status the page gets holds no coordinates
  const st = java.slice(java.indexOf('static String status('), java.indexOf('static int radius(Uri'));
  T.ok(st.length > 50 && !/lat|lng|getString\("l/.test(st), 'status() has no coordinates');
  // the page side has no geolocation, no coordinates, no Store write, no network
  const web = code(read('src/app/arrive.js')) + code(read('src/core/arrive.js'));
  T.ok(!/geolocation|latitude|longitude|\blat\b|\blng\b/.test(web.replace(/lat: 32\.1|lng: 34\.8/g, '')), 'no coordinates on the page');
  T.ok(!/Store\.set|setSettings|setMeta|fetch\(|Cloud\.|Sentry|Stats\./.test(web), 'nothing saved or sent from the page');
  // the phone keeps it out of the backups
  for (const f of ['w_backup_rules.xml', 'w_data_extraction.xml']) {
    const x = read('android/widgets/res/xml/' + f);
    T.eq((x.match(/path="shaati_geo\.xml"/g) || []).length, f === 'w_backup_rules.xml' ? 1 : 2, f);
  }
  T.ok(/getSharedPreferences\(PREFS, Context\.MODE_PRIVATE\)/.test(java) && java.includes('PREFS = "shaati_geo"'), 'kept in shaati_geo.xml');
  T.ok(!/HttpURLConnection|OkHttp|URL\(|postMessage/.test(code(all)), 'WorkGeo* send nothing anywhere');
});
T.test('the disclosure comes first, then precise location, then "all the time"; "not now" asks nothing', () => {
  const c = code(act);
  const disc = c.indexOf('w_geo_disc_t'), fine = c.indexOf('ACCESS_FINE_LOCATION'), bg = c.indexOf('ACCESS_BACKGROUND_LOCATION');
  T.ok(disc > 0 && fine > disc && bg > fine, 'order in the code');
  T.ok(/setPositiveButton\([^;]*askFine\(\)\)/.test(c), 'precise location only from the disclosure button');
  T.ok(/w_geo_not_now\), \(d, w\) -> finish\(\)\)/.test(c), 'not now: finish');
  T.eq((c.match(/requestPermissions\(/g) || []).length, 3, 'three requests: location, all the time, notifications');
  // the disclosure says background, the purpose and that it stays on the phone, in every language
  for (const d of ['values', 'values-en', 'values-ru', 'values-ar', 'values-fr', 'values-es', 'values-am']) {
    T.ok(/name="w_geo_disc">[^<]{120,}</.test(read(`android/widgets/res/${d}/w_strings.xml`)), d + ' disclosure');
  }
  // each language's own words for "collects", "closed or not in use" and "on this phone": tests/geo-audit.test.js
});
T.test('the Android build: the permissions, the screen and the receiver go in together; the hello only with them', () => {
  const t = read('tools/android.js');
  T.ok(/const WORK_GEOFENCE = process\.env\.SHAATI_GEOFENCE !== '0';/.test(t), 'one switch');
  T.ok(/if \(WORK_GEOFENCE\) \{\s*m = m\.replace\('<application', `<uses-permission android:name="android\.permission\.ACCESS_COARSE_LOCATION" \/>\s*<uses-permission android:name="android\.permission\.ACCESS_FINE_LOCATION" \/>\s*<uses-permission android:name="android\.permission\.ACCESS_BACKGROUND_LOCATION" \/>/.test(t), 'permissions behind the switch');
  T.ok(/const geo = !WORK_GEOFENCE \? '' :/.test(t) && t.includes('android:scheme="shaati-geo" android:host="save"'), 'the screen behind the switch, its link as the page builds it');
  T.ok(t.includes('<receiver android:name=".WorkGeoReceiver" android:exported="false" />'), 'the receiver is not exported');
  const wl = read('android/widgets/java/WidgetLink.java');
  T.ok(/if \(GEO\) \{\s*\/\/[^\n]*\n\s*s\.postMessage\("shaati:geo", null\);/.test(wl) && wl.includes('static final boolean GEO = true;'), 'the hello behind the switch (WidgetLink.GEO)');
  T.ok(/if \(!WORK_GEOFENCE\) \{[\s\S]{0,500}'static final boolean GEO = true;', 'static final boolean GEO = false;'/.test(t), 'the build without it sets the switch off');
  T.ok(t.includes("play-services-location:"), 'the location library');
  for (const f of ['android.hardware.location', 'android.hardware.location.gps', 'android.hardware.location.network']) {
    T.ok(t.includes(`<uses-feature android:name="${f}" android:required="false" />`), `${f} is optional, so Play keeps devices without it`);
  }
  T.ok(!/noHistory/.test(t.slice(t.indexOf('WorkGeoActivity'), t.indexOf('WorkGeoReceiver'))), 'the screen survives Android\'s settings page (background permission)');
});
T.test('the page: off until the Android app says it can, nothing saved in the database, one tap turns it off', () => {
  const s = read('src/app/views-settings.js');
  T.ok(/keys: \['roles', 'pay', 'templates', 'nfc', 'arrive'\]/.test(s), 'in Settings › My work');
  T.ok(!/arrive|geofence|workGeo/i.test(read('src/core/defaults.js')), 'no setting of its own (nothing to sync)');
  const w = read('src/app/widgets.js');
  T.ok(w.includes("data === 'shaati:geo'") && /m\.geo === 1\) \{ if \(App\.arrive\) App\.arrive\.status\(m\); return; \}/.test(w), 'the channel hands both over');
  const web = read('src/app/arrive.js');
  T.ok(/const msg = id \? \{ geo: 1, off: 1, id \} : \{ geo: 1, off: 1 \};[\s\S]{0,200}?if \(!\(App\.widgets && App\.widgets\.post\(JSON\.stringify\(msg\)\)\)\)/.test(web), 'off: one tap, no question (one place, or the one place of an older app)');
  T.ok(/if \(!native\) \{/.test(web), 'a browser gets the honest note and no button');
  T.ok(read('android/widgets/java/WorkGeoReceiver.java').includes('WorkGeo.ACTION_OFF.equals(a)'), 'the notification turns it off too');
});

// Review 16 Nov 2026: with the channel to the Android app gone, "remove" and "turn off" said done (and showed "off")
// while the phone kept watching the place. The screen changes only when the message was sent.
T.test('turning a place off says done only when the Android app got the message', () => {
  const vm = require('vm');
  const toasts = [];
  let alive = true;
  const sent = [];
  const App = { roles: () => [], widgets: { post: (t) => { if (!alive) return false; sent.push(t); return true; }, get connected() { return alive; } } };
  const ctx = {
    App, Arrive: A, Store: { S: { employers: [] } }, console: { warn() {} }, location: {},
    UI: { icon: () => '', esc: (s) => String(s), tile: () => '', toast: (m) => toasts.push(m) },
    document: { addEventListener() {} },
  };
  vm.runInNewContext(read('src/app/arrive.js'), ctx);
  App.arrive.hello();
  App.arrive.status({ geo: 1, on: true, saved: true, bg: true, fg: true, r: 300, places: [{ id: 'p1', r: 300, n: 'A', e: '' }, { id: 'p2', r: 150, n: 'B', e: '' }] });
  const before = App.arriveSub();
  const btns = [{ dataset: { arriveOff: 'p1' } }, { dataset: { arriveOff: 'p2' } }];
  const el = { isConnected: true, querySelector: () => null, querySelectorAll: (q) => (q === '[data-arrive-off]' ? btns : []) };
  alive = false;
  App.arriveMount(el, () => {});
  btns[0].onclick();
  T.eq(toasts.length, 0, 'not sent: no "removed"');
  T.eq(App.arriveSub(), before, 'and the places are still shown as on');
  T.ok(App.arrive.on, 'still on');
  alive = true;
  btns[0].onclick();
  T.eq(sent.length >= 1 && JSON.parse(sent[sent.length - 1]).id, 'p1', 'sent: the place goes');
  T.eq(toasts.length, 1, 'and it says so');
});
