// End-to-end checks in a real (headless) Chrome. Needs: npm i --no-save puppeteer-core; CHROME_PATH if Chrome is elsewhere.
// Full smoke test: every screen and action, errors collected per step.
//   node smoke.js <docsDir> <outDir>
const http = require('http');
const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer-core');
const [docs, out] = process.argv.slice(2);
// PORT=… runs it next to another smoke run (several sessions build and test at once); 8783 by default
const PORT = +process.env.PORT || 8783;
fs.mkdirSync(out, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(docs, p === '/' ? 'index.html' : p);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  let body = fs.readFileSync(file);
  if (file.endsWith('index.html') && !/cloud=1/.test(req.url)) body = Buffer.from(body.toString('utf8').replace('window.FIREBASE_CONFIG = {', 'window.__NO_CLOUD = {').replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, ''));
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  res.end(body);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Every visible button on the top layer must really receive a tap at its centre (nothing invisible on top of it).
// A message bubble is shown first, because a hidden message used to swallow taps.
const HIT = () => {
  if (window.UI) UI.toast('בדיקה');
  const sheet = [...document.querySelectorAll('.sheet.show')].pop();
  const scope = document.querySelector('.coach') ? null : sheet || document;
  if (!scope) return [];
  const navTop = sheet ? Infinity : (document.getElementById('nav').getBoundingClientRect().top || Infinity);
  const out = [];
  scope.querySelectorAll('button, a[href], [role="button"]').forEach((b) => {
    if (!sheet && b.closest('.sheet, .dialog')) return;
    const r = b.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight) return;
    if (!b.closest('#nav') && cy > navTop) return; // scrolled under the bottom bar
    const st = getComputedStyle(b);
    if (st.visibility === 'hidden' || st.pointerEvents === 'none' || b.closest('.toast')) return;
    const t = document.elementFromPoint(cx, cy);
    if (!t || !(b === t || b.contains(t) || (t.closest && t.closest('button, a') === b))) out.push((b.dataset.act || b.className || b.tagName) + ' ← ' + (t ? (t.id || String(t.className && t.className.baseVal != null ? 'svg' : t.className) || t.tagName) : 'nothing'));
  });
  return out;
};
// Cards that come by the calendar (the year card in Dec/Jan, the last month's recap the first 13 days of a period) are
// marked seen through the app's own card functions, not by reading home: home shows two cards, so the one below the
// first was never on screen to be found (the saving and rating steps failed every December, 3 Dec 2026).
const CLOCK_OFF = process.env.QCLOCK ? ((c) => new Date(c[0], c[1], c[2], c[3], c[4]).getTime() - Date.now())(JSON.parse(process.env.QCLOCK)) : 0;
const NOW = () => Date.now() + CLOCK_OFF; // the page's time, for a step that compares with it here
/** In a page: its clock moved by OFF ms, running on. */
const FAKE_DATE = (OFF) => { const R = Date; class D extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + OFF); } static now() { return R.now() + OFF; } } window.Date = D; };
const SEE_CALENDAR_CARDS = async () => {
  const pk = (h) => (/data-pk="([^"]+)"/.exec(h || '') || [])[1];
  const W = App.wrappedCard && pk(App.wrappedCard()), R = App.recapCard && pk(App.recapCard());
  if (W) await Store.setMeta({ wrappedSeen: W });
  if (R) await Store.setMeta({ recapSeen: R });
};
const results = [];
let errors = [];
(async () => {
  await new Promise((r) => server.listen(PORT, r));
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--hide-scrollbars'].concat(process.env.NOGPU ? ['--disable-gpu'] : []) }); // NOGPU=1: drawn without the graphics card (its path stopped giving frames on the test PC, 27 Nov 2026)
  const page = await browser.newPage();
  await require('./quiet.js').quiet(page);
  // QCLOCK='[y,m0,d,h,min]': the whole run on a chosen day, the clock running on from it (checks for date-bound steps).
  // One offset for the run, so a reload does not turn the clock back, and NOW() here agrees with the page.
  if (CLOCK_OFF) await page.evaluateOnNewDocument(FAKE_DATE, CLOCK_OFF);
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !/vibrate|favicon|ERR_|net::|Failed to launch 'shaati-signin:/.test(m.text())) errors.push('console: ' + m.text()); });
  page.on('dialog', async (d) => { errors.push('native dialog: ' + d.message()); await d.dismiss(); });
  await page.setViewport({ width: 412, height: 860, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
  const svgSeen = await require('./svg-moves.js').attach(page);
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  // the Android back button: on Chrome a close request (Esc on a computer), handled by the top layer's CloseWatcher
  const back = () => page.keyboard.press('Escape');
  const closeAll = async () => {
    await ev(() => { document.querySelectorAll('.dialog').forEach((d) => { if (d._resolve) d._resolve(null); d.remove(); }); UI.closeAll(); });
    await sleep(500);
    const left = await ev(() => UI.sheets.length);
    if (left) throw new Error(left + ' sheet(s) still open after closeAll');
    const inApp = await ev((p) => location.host === 'localhost:' + p, PORT);
    if (!inApp) throw new Error('left the app');
  };
  async function step(name, fn) {
    errors = [];
    let fail = null;
    try {
      await Promise.race([fn(), new Promise((_, rej) => setTimeout(() => rej(new Error('step timed out (20s)')), 20000))]);
    } catch (e) {
      fail = e.message.split('\n')[0];
      // a step waiting on an in-app confirmation: answer it so the next step starts clean
      await page.evaluate(() => { document.querySelectorAll('.dialog').forEach((d) => { if (d._resolve) d._resolve(null); d.remove(); }); }).catch(() => {});
    }
    await sleep(150);
    const ok = !fail && !errors.length;
    results.push({ name, ok, fail, errors: errors.slice(0, 3) });
    console.log((ok ? '  ✓ ' : '  ✗ ') + name + (fail ? '  FAIL: ' + fail : '') + (errors.length ? '  ERR: ' + errors.slice(0, 2).join(' | ') : ''));
    if (!ok) await page.screenshot({ path: path.join(out, 'fail-' + results.length + '.png') }).catch(() => {});
  }

  await step('first open: intro, terms', async () => {
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: 'networkidle0' });
    await page.waitForSelector('#lg-ok', { timeout: 15000 });
    await page.waitForFunction(() => !document.getElementById('intro'), { timeout: 15000 });
    await page.click('#lg-ok'); await page.click('#lg-go');
    await page.waitForSelector('[data-next]', { timeout: 5000 });
    // the language doors written into the page go when they are not opened, and never leave the screen hidden
    const doors = await ev(() => ({ left: !!document.getElementById('lp-static'), hidden: document.documentElement.classList.contains('lp-open') || document.documentElement.classList.contains('lp-first') }));
    if (doors.left || doors.hidden) throw new Error('first doors left behind: ' + JSON.stringify(doors));
  });
  await step('setup wizard, all steps with defaults', async () => {
    for (let i = 0; i < 12; i++) {
      const done = await ev(() => !App.blocking);
      if (done) break;
      await page.click((await page.$('[data-save]')) ? '[data-save]' : '[data-next]'); await sleep(300);
    }
    if (await ev(() => !!App.blocking)) throw new Error('wizard did not finish');
    await sleep(1500);
    // the first-run tour: close it so the next steps can tap freely
    for (let i = 0; i < 5 && (await page.$('.coach')); i++) { await page.click('.coach-tip'); await sleep(350); }
  });
  await step('the tour: a tap on the lit card goes through to it (and ends the tour), a tap beside it only moves on, דלג ends it', async () => {
    await ev(() => { UI.closeAll(); App.go('home'); scrollTo(0, 0); }); await sleep(500);
    const start = () => ev(() => { const b = document.querySelector('.home-action .btn.start').getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, top: b.top }; });
    await ev(() => UI.coach([{ el: '.home-action .btn.start', text: 'a' }, { el: '#nav .fab', text: 'b', round: true }, { el: '.home-hero', text: 'c' }])); await sleep(500);
    // 4px above the button: inside the lit ring, but a pane takes it (a near miss never lands on a neighbour)
    let b = await start(); await page.mouse.click(b.x, b.top - 4); await sleep(400);
    let st = await ev(() => ({ coach: !!document.querySelector('.coach:not(.out)'), n: (document.querySelector('.coach .ct-n') || {}).textContent || '', running: !!Store.S.activeShift }));
    if (!st.coach || !/2/.test(st.n) || st.running) throw new Error('a tap beside the button: ' + JSON.stringify(st));
    await page.click('.coach [data-coach-skip]'); await sleep(450);
    if (await page.$('.coach')) throw new Error('דלג did not end the tour');
    // the lit pay card (it opens the month's summary; a started shift would sync to the cloud: tests/e2e has no network)
    await ev(() => UI.coach([{ el: '.home-hero', text: 'a' }, { el: '#nav .fab', text: 'b', round: true }])); await sleep(500);
    const h = await ev(() => { const r = document.querySelector('.home-hero').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await page.mouse.click(h.x, h.y); await sleep(900);
    st = await ev(() => ({ coach: !!document.querySelector('.coach:not(.out)'), tab: App.tab }));
    if (st.coach || st.tab !== 'reports') throw new Error('a tap on the lit pay card: ' + JSON.stringify(st));
  });
  await step('every button on the main screens can really be tapped', async () => {
    const bad = [];
    for (const tab of ['home', 'calendar', 'reports', 'settings']) { await ev((t) => App.go(t), tab); await sleep(450); bad.push(...(await ev(HIT)).map((x) => tab + ': ' + x)); }
    await ev(() => App.go('home')); await sleep(300);
    await page.click('#nav [data-act="add-menu"]'); await sleep(600);
    bad.push(...(await ev(HIT)).map((x) => '+menu: ' + x));
    const fits = await ev(() => [...document.querySelectorAll('.sheet .am-tile')].every((t) => t.getBoundingClientRect().bottom <= innerHeight));
    if (!fits) bad.push('+menu: a tile is below the screen edge');
    await closeAll();
    if (bad.length) throw new Error(bad.slice(0, 6).join(' | '));
  });
  await step('+ menu: the payslip tile opens the payslip sheet, even with a message on screen', async () => {
    await ev(() => UI.toast('המשמרת נשמרה', { label: 'ביטול', fn: () => {} }));
    await page.tap('#nav [data-act="add-menu"]'); await sleep(600);
    const b = await (await page.$('.sheet [data-act="payslip-new"]')).boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height * 0.85); await sleep(900);
    const t = await ev(() => [...document.querySelectorAll('.sheet.show h2')].map((x) => x.textContent).join('|'));
    await closeAll();
    if (!t.includes('תלוש')) throw new Error('opened: ' + t);
  });
  await step('home renders', async () => { await ev(() => App.go('home')); await sleep(400); if (!(await page.$('.home-hero'))) throw new Error('no hero'); });
  // presses settle with the ease-out, no overshoot (an older, stronger rule once kept the bounce on every button)
  await step('presses: transform eases out, no overshoot, within 160ms', async () => {
    const r = await ev(() => { let n = 0; const bad = [...document.querySelectorAll('#view .btn, #view .chip, #view .item, #nav .pill')].slice(0, 30).map((el) => {
      const c = getComputedStyle(el); const p = c.transitionProperty.split(', '), i = p.indexOf('transform');
      if (i < 0) return null;
      n++;
      const t = c.transitionTimingFunction.split(/,\s*(?![^(]*\))/)[i] || '', d = parseFloat(c.transitionDuration.split(', ')[i]);
      const y = (t.match(/cubic-bezier\(([^)]+)\)/) || [, '0,0,1,1'])[1].split(',').map(Number);
      return (y[1] > 1 || y[3] > 1 || d > 0.16) ? el.className + ' ' + t + ' ' + d : null;
    }).filter(Boolean); return { n, bad, fx: document.body.classList.contains('fx') }; });
    if (!r.fx || r.n < 5) throw new Error('nothing measured: ' + JSON.stringify(r));
    if (r.bad.length) throw new Error(r.bad.slice(0, 3).join(' | '));
  });
  await step('start shift → break → back → stop', async () => {
    await page.click('[data-act="timer-start"]'); await sleep(600);
    if (!(await ev(() => !!Store.S.activeShift))) throw new Error('not started');
    await ev(() => { Store.S.activeShift.start -= 3 * 3600000; });
    await page.click('[data-act="timer-break"]'); await sleep(300);
    await page.click('[data-act="timer-break"]'); await sleep(300);
    await page.click('[data-act="timer-stop"]'); await sleep(1200);
    if (await ev(() => !!Store.S.activeShift)) throw new Error('not stopped');
    if (!(await ev(() => Store.S.shifts.length === 1))) throw new Error('shift not saved');
    await closeAll();
  });
  await step('manual shift via the + menu and editor', async () => {
    await page.click('#nav [data-act="add-menu"]'); await sleep(500);
    await page.click('.sheet [data-act="shift-new"]'); await sleep(900);
    await ev(() => {
      const set = (f, v) => { const el = document.querySelector(`.sheet [data-f="${f}"]`); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
      set('date', U.addDays(U.todayKey(), -2)); set('startT', '16:00'); set('endT', '23:30');
    });
    await sleep(300);
    await page.click('.sheet [data-save]'); await sleep(900);
    if (!(await ev(() => Store.S.shifts.length === 2))) throw new Error('manual shift not saved');
    await closeAll();
  });
  await step('editor validation shakes on missing time', async () => {
    await ev(() => App.sheetsApi.shiftEditor()); await sleep(700);
    await ev(() => { const el = document.querySelector('.sheet [data-f="endT"]'); el.value = ''; el.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.click('.sheet [data-save]'); await sleep(300);
    const toast = await ev(() => (document.getElementById('toast') || {}).textContent || '');
    if (!toast.includes('מלא')) throw new Error('no validation message');
    await closeAll();
  });
  await step('shift detail: weekly repeat ×4', async () => {
    const id = await ev(() => Store.S.shifts[0].id);
    await ev((i) => App.sheetsApi.shiftDetail(i), id); await sleep(700);
    await ev(() => document.querySelector('.sheet [data-x="repeat"]').click()); await sleep(400);
    await page.click('.dialog [data-i="1"]'); await sleep(900);
    const planned = await ev(() => Store.S.shifts.filter((s) => s.status === 'planned').length);
    if (planned !== 4) throw new Error('planned copies: ' + planned);
    await closeAll();
  });
  await step('undo the weekly repeat', async () => {
    await ev(() => App.undo()); await sleep(500);
    const planned = await ev(() => Store.S.shifts.filter((s) => s.status === 'planned').length);
    if (planned !== 0) throw new Error('undo left ' + planned);
  });
  // (the user, 9 Nov 2026: notifications came only when the app was opened) the Android app shows them while closed:
  // the page hands it the coming week's list over the widgets' channel once it hears "shaati:notes" (app/phone-notes.js)
  await step('the Android app gets the coming notifications, in words and with buttons, over the widgets\' channel', async () => {
    const got = await ev(async () => {
      await Store.setSettings((st) => { st.alerts.push = true; st.alerts.remindPlanned = true; st.alerts.reminders.before = [60]; });
      const k = U.addDays(U.todayKey(), 2);
      await Store.apply([{ store: 'shifts', put: { id: 'e2e-plan', kind: 'shift', employerId: Store.S.employers[0].id, roleId: App.roles()[0].id, status: 'planned', start: U.toEpoch(k, '16:00'), end: U.toEpoch(k, '22:00'), breakMin: 0, breakPaid: true, items: [], splits: [] } }], null);
      const ch = new MessageChannel();
      const msgs = [];
      ch.port1.onmessage = (e) => msgs.push(e.data);
      window.postMessage('', location.origin, [ch.port2]); // as Chrome hands the page its end of the channel
      await new Promise((r) => setTimeout(r, 300));
      ch.port1.postMessage('shaati:notes');
      for (let i = 0; i < 40 && !msgs.some((m) => typeof m === 'string' && m.startsWith('{"notes"') && m.includes('"plan"')); i++) await new Promise((r) => setTimeout(r, 250));
      const m = msgs.find((x) => typeof x === 'string' && x.startsWith('{"notes"') && x.includes('"plan"'));
      await Store.apply([{ store: 'shifts', del: 'e2e-plan' }], null);
      await Store.setSettings((st) => { st.alerts.remindPlanned = false; });
      return m ? JSON.parse(m) : null;
    });
    if (!got || !Array.isArray(got.plan)) throw new Error('no list sent');
    const up = got.plan.find((n) => n.tag === 'up-e2e-plan-60');
    if (!up) throw new Error('the reminder before the planned shift is not in the list: ' + got.plan.map((n) => n.tag).join(','));
    if (!up.title || !up.body || up.ch !== 'shifts' || !up.acts.length || !(up.at > NOW()) || !up.url.includes('action=note')) throw new Error('its look: ' + JSON.stringify(up));
  });
  // (22 Nov 2026: people said the app looked like it ran "inside Google") in the Android app, Google opens Android's
  // own account picker: the page asks the app over the channel, and only a token with the page's nonce counts
  // (app/native-signin.js). This browser has no app for shaati-signin://, so it says it could not open it: expected.
  await step('the Android app: Google sign-in asks Android\'s own picker over the channel, never Google\'s window', async () => {
    const got = await ev(async () => {
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const was = App.androidApp;
      App.androidApp = true;
      const ch = new MessageChannel();
      const msgs = [];
      ch.port1.onmessage = (e) => msgs.push(e.data);
      window.postMessage('', location.origin, [ch.port2]); // as Chrome hands the page its end of the channel
      await wait(300);
      ch.port1.postMessage('shaati:widgets');
      ch.port1.postMessage('shaati:signin');
      await wait(300);
      const way = NativeSignIn.way();
      const p = NativeSignIn.token();
      await wait(300);
      const ask = msgs.map((m) => { try { return JSON.parse(m); } catch (e) { return null; } }).find((m) => m && m.signin === 1 && m.ask === 1);
      let ok = false;
      if (ask) {
        const b64 = (o) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        const t = b64({ alg: 'RS256' }) + '.' + b64({ nonce: ask.n, aud: 'x' }) + '.sig';
        ch.port1.postMessage(JSON.stringify({ signin: 1, n: 'not-this-ask-0000000000', t: t.replace(ask.n, 'x') }));
        ch.port1.postMessage(JSON.stringify({ signin: 1, n: ask.n, open: 1 }));
        ch.port1.postMessage(JSON.stringify({ signin: 1, n: ask.n, t }));
        ok = (await Promise.race([p, wait(3000).then(() => 'timeout')])) === t;
      }
      App.androidApp = was;
      return { way, ask, ok, still: location.protocol };
    });
    if (got.way !== 'native') throw new Error('the hello did not count: ' + got.way);
    if (!got.ask || !/^[A-Za-z0-9_-]{22}$/.test(got.ask.n)) throw new Error('no ask over the channel');
    if (!got.ok) throw new Error('the token did not come back');
    if (got.still !== 'http:') throw new Error('the page left: ' + got.still);
  });
  // (the user, 6 Nov 2026: nothing is saved, versioned or said to be updated without a change; a double tap does a thing once)
  await step('a double tap starts one shift and ends it once; "save" twice saves one shift; a save with no change says so', async () => {
    const count = () => ev(() => ({ n: Store.S.shifts.length, starts: Store.S.ledger.filter((x) => x.k === 'start').length, stops: Store.S.ledger.filter((x) => x.k === 'stop').length }));
    const b = await count();
    await ev(() => { App.startShift(); App.startShift(); }); await sleep(700);
    let c = await count();
    if (c.starts !== b.starts + 1) throw new Error('starts logged: ' + (c.starts - b.starts));
    await ev(() => { Store.S.activeShift.start -= 2 * 3600000; });
    await ev(() => { App.stopShift(); App.stopShift(); }); await sleep(1500);
    c = await count();
    if (await ev(() => !!Store.S.activeShift)) throw new Error('not stopped');
    if (c.n !== b.n + 1) throw new Error('shifts saved by a double end: ' + (c.n - b.n));
    if (c.stops !== b.stops + 1) throw new Error('ends logged: ' + (c.stops - b.stops));
    await closeAll();
    await ev(() => App.sheetsApi.shiftEditor()); await sleep(800);
    await ev(() => {
      const set = (f, v) => { const el = document.querySelector(`.sheet [data-f="${f}"]`); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
      set('date', U.addDays(U.todayKey(), -5)); set('startT', '08:00'); set('endT', '12:00');
    });
    await sleep(300);
    const at = await ev(() => { const r = document.querySelector('.sheet [data-save]').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await page.mouse.click(at[0], at[1]); await sleep(110); await page.mouse.click(at[0], at[1]); await sleep(1000);
    const d = await count();
    if (d.n !== c.n + 1) throw new Error('shifts saved by a double "save": ' + (d.n - c.n));
    if (await ev(() => !!document.querySelector('.dialog'))) throw new Error('a question came up for the second tap');
    await closeAll();
    const id = await ev(() => Store.S.shifts.find((s) => U.epochKey(s.start) === U.addDays(U.todayKey(), -5) && U.epochHM(s.start) === '08:00').id);
    const v0 = await ev((i) => App.shift(i).updatedAt, id);
    await ev((i) => App.sheetsApi.shiftEditor(i), id); await sleep(800);
    await page.click('.sheet [data-save]'); await sleep(700);
    const toast = await ev(() => (document.getElementById('toast') || {}).textContent || '');
    if (!toast.includes('לא היו שינויים לשמור')) throw new Error('the toast said: ' + toast);
    if ((await ev((i) => App.shift(i).updatedAt, id)) !== v0) throw new Error('a new version with nothing changed');
    await closeAll();
  });
  await step('demo data loads', async () => { await ev(() => App.demo.load()); await sleep(1500); if (!(await ev(() => Store.S.shifts.length > 20))) throw new Error('no demo'); });
  for (const tab of ['home', 'calendar', 'reports', 'settings']) await step('tab ' + tab, async () => {
    await ev((t) => App.go(t), tab); await sleep(500);
    // no opaque bar or fade ends inside the column (tests/e2e/edge-boxes.js)
    const bad = await require('./edge-boxes.js').check(page, 'tab ' + tab);
    if (bad.length) throw new Error('edge box: ' + bad.map((b) => `${b.name} ${b.side} edge at ${b.edge}px: ${b.why}`).join(' | '));
  });
  await step('calendar: week view, next/prev month, a day sheet', async () => {
    await ev(() => App.go('calendar')); await sleep(300);
    const btns = await page.$$('#view button');
    for (const b of btns.slice(0, 6)) { await b.click().catch(() => {}); await sleep(250); await closeAll(); }
    await ev(() => App.sheetsApi.daySheet(U.todayKey())); await sleep(600); await closeAll();
  });
  await step('reports: every sub-tab and period type', async () => {
    for (const sub of ['summary', 'charts', 'list', 'payslips']) for (const type of ['week', 'month', 'year']) {
      await ev((s, t) => { App.reportsState.sub = s; App.reportsState.type = t; App.go('reports'); }, sub, type); await sleep(250);
    }
  });
  await step('reports: shift search and filters', async () => {
    await ev(() => { App.reportsState.sub = 'list'; App.reportsState.f.q = 'מזנון'; App.go('reports'); }); await sleep(400);
    await ev(() => { App.reportsState.f.q = ''; App.reportsState.f.ov = true; App.go('reports'); }); await sleep(300);
    await ev(() => { App.reportsState.f.ov = false; App.go('reports'); });
  });
  // every section opens from its door, and back returns to the door (in two halves: 20 seconds per step)
  const doorsOpened = [];
  const openDoors = async (from, to) => {
    await closeAll(); await ev(() => App.go('settings')); await sleep(300);
    const cats = (await ev(() => [...document.querySelectorAll('[data-act="settings-cat"]')].map((b) => b.dataset.cat))).slice(from, to);
    for (const c of cats) {
      await ev((c) => document.querySelector(`[data-act="settings-cat"][data-cat="${c}"]`).click(), c); await sleep(400);
      const keys = await ev(() => [...document.querySelectorAll('.sheet.show [data-act="settings-open"]')].map((b) => b.dataset.k));
      for (const k of keys) {
        await ev((key) => document.querySelector(`.sheet.show [data-act="settings-open"][data-k="${key}"]`).click(), k); await sleep(380);
        await ev(() => { document.querySelectorAll('.dialog').forEach((d) => { if (d._resolve) d._resolve(null); d.remove(); }); UI.closeTop(); }); await sleep(320);
        if (!(await ev(() => !!document.querySelector('.sheet.show #set-cat-list')))) throw new Error('back did not return to the door after ' + k);
      }
      doorsOpened.push(...keys);
      await closeAll();
    }
  };
  await step('settings sections open from their doors (1/2)', () => openDoors(0, 4));
  await step('settings sections open from their doors (2/2)', async () => {
    await openDoors(4, 99);
    if (doorsOpened.length < 18 || new Set(doorsOpened).size !== doorsOpened.length) throw new Error('sections: ' + doorsOpened.join(','));
  });
  await step('legal documents open', async () => { for (const d of ['terms', 'privacy', 'disclaimer', 'accessibility', 'about']) { await ev((x) => App.sheetsApi.legal(x), d); await sleep(350); await closeAll(); } });
  await step('rights center: checks, search, topic, youth section', async () => {
    await ev(() => Store.setSettings((s) => { s.birthDate = '2010-02-01'; }));
    await ev(() => App.actions.rights()); await sleep(700);
    const txt = await ev(() => document.querySelector('.sheet').innerText);
    if (!txt.includes('27.94') && !txt.includes('30.92')) throw new Error('youth minimum missing');
    if (!txt.includes('לבני נוער')) throw new Error('youth section missing');
    // scroll down first: a search must still show its answer right under the box, without scrolling
    await ev(() => { document.querySelector('.sheet .sh-body').scrollTop = 900; });
    const search = (s) => ev((x) => { const q = document.querySelector('.rt-search'); q.value = x; q.dispatchEvent(new Event('input')); }, s);
    for (const word of ['נסיעות', 'בשבת', 'פיטרו', 'הבראה']) {
      await search(word); await sleep(250);
      const r = await ev(() => {
        const q = document.querySelector('.rt-search').getBoundingClientRect();
        const hit = document.querySelector('.rt-results .rt-hit');
        const h = hit && hit.getBoundingClientRect();
        return { main: document.querySelector('.rt-main').hidden, hits: document.querySelectorAll('.rt-hit').length, gap: h ? h.top - q.bottom : null, inView: h ? h.top < innerHeight - 80 : false, qTop: q.top };
      });
      if (!r.main) throw new Error(word + ': the rest of the page was not hidden');
      if (!r.hits) throw new Error(word + ': no result');
      if (r.gap < 0 || r.gap > 40 || !r.inView || r.qTop < 0) throw new Error(word + ': result not right under the box ' + JSON.stringify(r));
    }
    await search('מעלית חללית'); await sleep(200);
    if (!(await ev(() => !!document.querySelector('.rt-none [data-rt-ai]')))) throw new Error('no "ask the assistant" for an unknown question');
    await search(''); await sleep(200);
    if (await ev(() => document.querySelector('.rt-main').hidden || !document.querySelector('.rt-results').hidden)) throw new Error('clearing the search did not bring the guide back');
    await closeAll();
  });
  // since 1.18 a "not legal" finding is shown where it belongs, never as a notification
  await step('youth law: found for a 16-year-old night shift, but not sent as a notification', async () => {
    await ev(async () => {
      const k = U.addDays(U.todayKey(), -3);
      await Store.apply([{ store: 'shifts', put: { kind: 'shift', employerId: Store.S.employers[0].id, roleId: App.roles()[0].id, status: 'done', start: U.toEpoch(k, '17:00'), end: U.toEpoch(k, '23:45'), breakMin: 0, breakPaid: true, items: [], splits: [] } }], null);
      await App.runInsights();
    });
    const st = await ev(() => ({ found: App.insights.alerts.some((a) => a.type === 'youth'), sent: Store.S.notifications.some((n) => n.type === 'youth') }));
    if (!st.found) throw new Error('the youth law finding is gone');
    if (st.sent) throw new Error('the youth law finding was sent as a notification');
  });
  await step('insights sheet and filters', async () => {
    await ev(() => App.actions.insights()); await sleep(600);
    const chips = await page.$$('.sheet .chip, .sheet .seg button');
    for (const c of chips.slice(0, 5)) { await c.click().catch(() => {}); await sleep(200); }
    await closeAll();
  });
  await step('payslip: new payslip sheet and the demo analysis', async () => {
    await ev(() => App.actions['payslip-new']()); await sleep(700); await closeAll();
    await ev(() => App.sheetsApi.payslip('demo_slip')); await sleep(700); await closeAll();
  });
  await step('assistant without a key shows setup, no crash', async () => { await ev(() => App.actions.assistant()); await sleep(600); await closeAll(); });
  await step('theme, accent, font, effects off/on', async () => {
    await ev(() => Store.setSettings((s) => { s.theme = 'dark'; s.accent = Object.keys(App.ACCENTS)[3]; s.font = 'heebo'; s.fx.effects = false; })); await sleep(400);
    await ev(() => Store.setSettings((s) => { s.theme = 'system'; s.accent = 'petrol'; s.font = 'rubik'; s.fx.effects = true; })); await sleep(300);
  });
  await step('backup: export and replace-restore keep the data', async () => {
    const n = await ev(async () => { const b = await Store.exportBackup(false); const before = Store.S.shifts.length; await Store.importBackup(JSON.parse(JSON.stringify(b)), 'replace'); return [before, Store.S.shifts.length]; });
    if (n[0] !== n[1]) throw new Error('count changed ' + n.join('→'));
  });
  await step('CSV, monthly CSV and calendar files download', async () => {
    const dl = path.resolve(out, 'downloads');
    fs.mkdirSync(dl, { recursive: true });
    const cdp = await page.createCDPSession();
    await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: dl });
    await ev(async () => { const rs = [...App.model.results.values()]; await App.exporter.shiftsCsv(rs, 'shifts.csv'); await App.exporter.monthlyCsv(); await App.exporter.ics(rs, 'shifts.ics'); });
    await sleep(1500);
    const files = fs.readdirSync(dl);
    if (files.length < 3) throw new Error('downloaded: ' + files.join(', '));
    const csv = fs.readFileSync(path.join(dl, files.find((f) => f.startsWith('shifts') && f.endsWith('.csv'))), 'utf8');
    if (!/^﻿/.test(csv) || csv.split('\n').length < 10) throw new Error('CSV looks wrong');
  });
  await step('PIN lock: 5 wrong codes → wait, right code unlocks', async () => {
    await ev(async () => { const salt = 'x1'; const hash = await App.hashPin('2468', salt); await Store.setSettings((s) => { s.lock = Object.assign(s.lock, { enabled: true, hash, salt, len: 4 }); }); App.lock(); });
    await sleep(300);
    const press = async (code) => { for (const ch of code) { await ev((c) => document.querySelector(`#lock [data-k="${c}"]`).click(), ch); await sleep(60); } await sleep(150); };
    for (let i = 0; i < 5; i++) await press('1111');
    const msg = await ev(() => document.getElementById('lock').innerText);
    if (!msg.includes('יותר מדי')) throw new Error('no lockout');
    const stillLocked = await ev(async () => { document.querySelector('#lock [data-k="2"]').click(); return !!document.getElementById('lock'); });
    if (!stillLocked) throw new Error('unlocked during the wait');
  });
  await step('fingerprint unlock (virtual authenticator)', async () => {
    const cdp = await page.createCDPSession();
    await cdp.send('WebAuthn.enable');
    await cdp.send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true } });
    await ev(() => { document.getElementById('lock').remove(); });
    const id = await ev(() => App.bio.enroll());
    await ev((x) => Store.setSettings((s) => { s.lock.bioId = x; }), id);
    await ev(() => App.lock()); await sleep(1200);
    if (await ev(() => !!document.getElementById('lock'))) throw new Error('still locked after fingerprint');
    await ev(() => Store.setSettings((s) => { s.lock.enabled = false; s.lock.hash = null; s.lock.bioId = null; }));
  });
  await step('pull to refresh does not move the page on a tap', async () => {
    await ev(() => { App.go('home'); window.scrollTo(0, 0); }); await sleep(300);
    const cdp = await page.createCDPSession();
    const t = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: 200, y }] });
    await t('touchStart', 300); await t('touchMove', 306); await t('touchMove', 310); await t('touchEnd', 310);
    const moved = await ev(() => (document.getElementById('view') || {}).style.transform || '');
    if (moved && moved !== 'none' && moved !== '') throw new Error('page moved: ' + moved);
  });
  await step('pull to refresh: a swipe then a pull refreshes once and the page settles back', async () => {
    await ev(() => { window.__ptrN = 0; const o = App.refresh; App.refresh = function () { window.__ptrN++; return o.apply(this, arguments); }; App.go('home'); window.scrollTo(0, 0); });
    await sleep(400);
    const cdp = await page.createCDPSession();
    const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    // a sideways swipe first: Chrome may hand its last move to the next gesture late
    await t('touchStart', 200, 300); for (let i = 1; i <= 5; i++) await t('touchMove', 200 - i * 18, 302); await t('touchEnd');
    await sleep(200);
    await t('touchStart', 200, 220);
    const track = [];
    for (let i = 1; i <= 12; i++) { await t('touchMove', 200, 220 + i * 22); await sleep(16); track.push(await ev(() => { const m = getComputedStyle(document.getElementById('view')).transform; return m === 'none' ? 0 : +m.split(',')[5].replace(')', ''); })); }
    await t('touchEnd');
    for (let i = 1; i < track.length; i++) if (Math.abs(track[i] - track[i - 1]) > 30) throw new Error('page jumped: ' + track.map(Math.round).join(','));
    await sleep(3000);
    const r = await ev(() => ({ n: window.__ptrN, tf: document.getElementById('view').style.transform, tab: App.tab }));
    if (r.n !== 1) throw new Error('refreshed ' + r.n + ' times');
    if (r.tf) throw new Error('page left moved: ' + r.tf);
    if (r.tab !== 'home') throw new Error('navigated to ' + r.tab);
  });
  await step('pull to refresh survives a redraw mid-pull and a second finger', async () => {
    await ev(() => { App.go('home'); window.scrollTo(0, 0); }); await sleep(400);
    const cdp = await page.createCDPSession();
    const t = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    await t('touchStart', [{ x: 200, y: 230, id: 1 }]);
    for (let i = 1; i <= 12; i++) { await t('touchMove', [{ x: 200, y: 230 + i * 22, id: 1 }]); await sleep(16); if (i === 3) await ev(() => App.rerender()); }
    await t('touchEnd', []);
    await sleep(3000);
    const a = await ev(() => document.getElementById('view').style.transform);
    if (a) throw new Error('after a redraw the page stayed moved: ' + a);
    await t('touchStart', [{ x: 200, y: 230, id: 1 }]);
    for (let i = 1; i <= 5; i++) { await t('touchMove', [{ x: 200, y: 230 + i * 20, id: 1 }]); await sleep(16); }
    await t('touchMove', [{ x: 200, y: 340, id: 1 }, { x: 300, y: 300, id: 2 }]); await sleep(16);
    await t('touchEnd', []);
    await sleep(800);
    const b = await ev(() => document.getElementById('view').style.transform);
    if (b) throw new Error('after a second finger the page stayed moved: ' + b);
  });
  await step('time picker: the wheels go round (23 → 00, 00 → 59)', async () => {
    await ev(() => { window.__t = undefined; UI.pickTime({ value: '23:00' }).then((v) => { window.__t = v; }); }); await sleep(500);
    await ev(() => { const [h, m] = document.querySelectorAll('.pk-wheel'); h.scrollTop += 44; m.scrollTop -= 44; }); await sleep(700);
    const shown = await ev(() => document.querySelector('.pk-clock').textContent.replace(/\s/g, ''));
    if (shown !== '00:59') throw new Error('shows ' + shown);
    const mid = await ev(() => [...document.querySelectorAll('.pk-wheel')].every((w) => Math.floor(Math.round(w.scrollTop / 44) / +w.dataset.n) === +w.dataset.mid));
    if (!mid) throw new Error('a wheel was not moved back to the middle');
    await ev(() => document.querySelector('[data-pk-ok]').click()); await sleep(300);
    if ((await ev(() => window.__t)) !== '00:59') throw new Error('result ' + (await ev(() => window.__t)));
  });
  await step('back button: closes only the top picker or question, never the app', async () => {
    await ev(() => { App.go('reports'); }); await sleep(300);
    await ev(() => document.querySelector('[data-act="rep-sub"][data-s="list"]').click()); await sleep(400);
    await ev(() => document.querySelector('.pk-field').click()); await sleep(400);
    await back(); await sleep(450);
    const s1 = await ev(() => ({ inApp: !!window.App, dialogs: document.querySelectorAll('.dialog').length, layers: UI.sheets.length }));
    if (!s1.inApp || s1.dialogs || s1.layers) throw new Error('page picker: ' + JSON.stringify(s1));
    await ev(() => App.sheetsApi.shiftEditor()); await sleep(600);
    await ev(() => document.querySelector('.sheet .pk-field.pk-date').click()); await sleep(400);
    await back(); await sleep(450);
    const s2 = await ev(() => ({ dialogs: document.querySelectorAll('.dialog').length, sheets: document.querySelectorAll('.sheet.show').length }));
    if (s2.dialogs !== 0 || s2.sheets !== 1) throw new Error('picker over a sheet: ' + JSON.stringify(s2));
    await ev(() => { UI.confirm('x', 'y'); }); await sleep(300);
    await back(); await sleep(450);
    const s3 = await ev(() => ({ dialogs: document.querySelectorAll('.dialog').length, sheets: document.querySelectorAll('.sheet.show').length }));
    if (s3.dialogs !== 0 || s3.sheets !== 1) throw new Error('question over a sheet: ' + JSON.stringify(s3));
    await closeAll(); await ev(() => App.go('home')); await sleep(300);
  });
  await step('back button: a screen the app opened by itself (shortcut, startup) closes alone, the app stays', async () => {
    // opened from code with no tap, like the add-shift shortcut: Chrome skips history entries made this way
    await ev(() => App.sheetsApi.shiftEditor()); await sleep(600);
    await back(); await sleep(450);
    const s = await ev(() => ({ inApp: !!window.App, sheets: document.querySelectorAll('.sheet.show').length, layers: UI.sheets.length, len: history.length }));
    if (!s.inApp || s.sheets || s.layers) throw new Error(JSON.stringify(s));
    // two layers: back closes only the top one each time
    await ev(() => App.sheetsApi.shiftEditor()); await sleep(600);
    await page.tap('.sheet .pk-field.pk-time'); await sleep(500);
    await back(); await sleep(450);
    const t = await ev(() => ({ picker: !!document.querySelector('.dialog.pk'), sheets: document.querySelectorAll('.sheet.show').length }));
    if (t.picker || t.sheets !== 1) throw new Error('picker then editor: ' + JSON.stringify(t));
    await back(); await sleep(450);
    if (await ev(() => document.querySelectorAll('.sheet.show').length)) throw new Error('editor still open');
  });
  await step('games: all five open, play a turn and stop when closed', async () => {
    await ev(() => App.actions.games()); await sleep(600);
    if (!(await ev(() => document.querySelectorAll('.gm-card').length === App.games.LIST.length && App.games.LIST.length === 5))) throw new Error('hub');
    await ev(() => document.querySelector('[data-game="coins"]').click()); await sleep(700);
    await ev(() => document.querySelector('[data-go]').click()); await sleep(2600);
    const t = await ev(() => +document.querySelector('[data-time]').textContent);
    if (!(t > 30 && t <= 40)) throw new Error('coin clock ' + t);
    await ev(() => UI.closeTop()); await sleep(500);
    if (await ev(() => !!document.querySelector('.cg'))) throw new Error('coin game still there');
    await ev(() => document.querySelector('[data-game="quiz"]').click()); await sleep(700);
    await ev(() => document.querySelector('.qz-opt').click()); await sleep(300);
    if (!(await ev(() => !!document.querySelector('.qz-opt.right')))) throw new Error('quiz answer');
    await ev(() => UI.closeTop()); await sleep(500);
    await ev(() => document.querySelector('[data-game="facts"]').click()); await sleep(700);
    await ev(() => document.querySelector('.tf-yes').click()); await sleep(300);
    if (!(await ev(() => !!document.querySelector('.tf-card.ok, .tf-card.no')))) throw new Error('facts answer');
    await ev(() => UI.closeTop()); await sleep(500);
    // pairs: a word and its meaning stay up together; two that don't belong turn back
    await ev(() => document.querySelector('[data-game="pairs"]').click()); await sleep(700);
    const pr = await ev(() => {
      const cs = [...document.querySelectorAll('.pr-card')]; const t = cs.map((c) => c.querySelector('.pr-face').textContent);
      const p = Games.PAIRS.find((x) => x.t === t[0] || x.d === t[0]); const j = t.indexOf(p.t === t[0] ? p.d : p.t);
      const wrong = t.findIndex((_, k) => k !== 0 && k !== j);
      return { n: cs.length, j, wrong };
    });
    if (pr.n !== 12 || pr.j < 1) throw new Error('pairs board ' + JSON.stringify(pr));
    await ev((w) => { const cs = document.querySelectorAll('.pr-card'); cs[0].click(); cs[w].click(); }, pr.wrong); await sleep(1200);
    if (await ev(() => document.querySelectorAll('.pr-card.up').length)) throw new Error('a wrong pair did not turn back');
    await ev((j) => { const cs = document.querySelectorAll('.pr-card'); cs[0].click(); cs[j].click(); }, pr.j); await sleep(300);
    if ((await ev(() => document.querySelectorAll('.pr-card.done').length)) !== 2) throw new Error('a right pair was not kept');
    await ev(() => UI.closeTop()); await sleep(500);
    // how many hours: the hidden price is revealed after an answer
    await ev(() => document.querySelector('[data-game="hours"]').click()); await sleep(700);
    if (!(await ev(() => !!document.querySelector('.hw-card.b .hw-q')))) throw new Error('second price not hidden');
    await ev(() => document.querySelector('.hw-more').click()); await sleep(400);
    if (!(await ev(() => !!document.querySelector('.hw-card.b.shown .hw-h')))) throw new Error('price not revealed');
    await closeAll();
  });
  await step('payslip check: a short summary that adds up, then the analysis', async () => {
    await ev(() => App.payslipVerify({ period: '2026-09', source: 'pdf', text: 'x', other: [], fields: { base: { value: 1600, qty: 40 }, travel: { value: 135.6 }, gross: { value: 1735.6 }, nationalInsurance: { value: 21.35 }, totalDeductions: { value: 21.35 }, net: { value: 1714.25 } } }));
    await sleep(700);
    const ok = await ev(() => [...document.querySelectorAll('.vf-chk')].map((c) => c.classList.contains('ok')));
    if (ok.length !== 2 || !ok.every(Boolean)) throw new Error('checks ' + JSON.stringify(ok));
    const wide = await ev(() => { const b = document.querySelector('.vf-sheet .sh-body'); return b.scrollWidth > b.clientWidth; });
    if (wide) throw new Error('wider than the screen');
    await ev(() => document.querySelector('[data-go]').click()); await sleep(900);
    if (await ev(() => !!document.querySelector('.vf-sheet'))) throw new Error('still on the check');
    await closeAll();
  });
  await step('monthly recap: a story of last month that the back button closes', async () => {
    const pk = await ev(() => U.addMonthKey(Engine.periodOf(U.todayKey(), Store.S.employers[0]).key, -1));
    const has = await ev((pk) => !!App.recap.dataFor(pk), pk);
    if (!has) return; // no work last month in this test's data: nothing to show
    await ev((pk) => App.recap.open(pk), pk); await sleep(600);
    const n = await ev(() => document.querySelectorAll('.story .st-bars i').length);
    if (n < 4) throw new Error('cards: ' + n);
    const txt = await ev(() => document.querySelector('.story').innerText);
    if (/NaN|undefined|Infinity/.test(txt)) throw new Error('broken text');
    await back(); await sleep(500);
    if (await ev(() => !!document.querySelector('.story') || UI.sheets.length > 0)) throw new Error('still open after back');
  });
  await step('medals: the collection opens and explains each one', async () => {
    await ev(() => App.actions.games()); await sleep(600);
    await ev(() => document.querySelector('[data-medals]').click()); await sleep(700);
    const n = await ev(() => document.querySelectorAll('.ach').length);
    if (n !== (await ev(() => App.achievements().length))) throw new Error('medals: ' + n);
    await closeAll();
  });
  await step('a damaged backup is refused or cleaned, never a broken app', async () => {
    const r1 = await ev(async () => { try { await Store.importBackup({ app: 'nope' }, 'merge'); return 'ok'; } catch (e) { return e.message; } });
    if (!/אינו גיבוי/.test(r1)) throw new Error('not refused: ' + r1);
    const r2 = await ev(async () => {
      const now = Date.now();
      try {
        await Store.importBackup({ app: 'shiftpay', shifts: [null, 'x', { id: 'bad', start: 'a', end: 1 }, { id: 'e2e-ok', kind: 'shift', employerId: Store.S.employers[0].id, roleId: Store.S.roles[0].id, status: 'done', start: now - 5 * 3600e3, end: now - 3600e3 }], roles: 'x', entries: [{ id: 'q', date: 'never' }] }, 'merge');
        return 'ok';
      } catch (e) { return e.message; }
    });
    if (r2 !== 'ok') throw new Error('clean import refused: ' + r2);
    const st = await ev(() => ({ bad: Store.S.shifts.some((s) => !s || s.id === 'bad'), ok: Store.S.shifts.some((s) => s.id === 'e2e-ok'), q: Store.S.entries.some((e) => e.id === 'q') }));
    if (st.bad || !st.ok || st.q) throw new Error('not cleaned: ' + JSON.stringify(st));
    for (const tab of ['home', 'calendar', 'reports', 'settings']) {
      await ev((t) => App.go(t), tab); await sleep(250);
      if (await ev(() => !!document.querySelector('.render-err'))) throw new Error(tab + ' failed to draw');
    }
    await ev(() => Store.apply([{ store: 'shifts', del: 'e2e-ok' }], 'x'));
    await ev(() => App.go('home'));
  });
  await step('saving up for something: set it, see it on home, remove it', async () => {
    await ev(() => Store.setSettings((s) => { s.saving = { name: 'אוזניות', price: 900, from: U.addDays(U.todayKey(), -30) }; }));
    // home shows two cards at most, the most urgent first: answer the ones the demo puts above the saving card
    await ev(async () => {
      await Store.setSettings((s) => { s.statsAsked = true; s.backup.lastBackup = Date.now(); s.home = Object.assign({}, s.home, { highlight: false }); });
      // (and the pay day is not today: on it the payday card comes first; this step failed on 9 Nov, a 9th)
      const e = Store.S.employers[0]; await Store.apply([{ store: 'employers', put: Object.assign({}, e, { payDay: (new Date().getDate() % 27) + 1 }) }], 'x');
    });
    await ev(SEE_CALENDAR_CARDS);
    await ev(() => { App.go('home'); App.render(); }); await sleep(400);
    if (!(await ev(() => App.homeCardKeys.includes('saving')))) throw new Error('no place for the saving card: ' + (await ev(() => App.homeCardKeys.join())));
    const c = await ev(() => { const x = document.querySelector('.save-card'); return x ? x.innerText : ''; });
    if (!/אוזניות/.test(c) || !/%/.test(c)) throw new Error('card: ' + c);
    if (/NaN|undefined/.test(c)) throw new Error('broken numbers: ' + c);
    await ev(() => Store.setSettings((s) => { s.saving = { name: '', price: 0, from: '' }; }));
    await ev(() => Store.setSettings((s) => { s.home = Object.assign({}, s.home, { highlight: true }); }));
    await ev(() => App.render()); await sleep(200);
    if (await ev(() => !!document.querySelector('.save-card'))) throw new Error('still shown after removing');
  });
  await step('rating ask: a light card in the home queue after a good moment, never a screen; "not now" puts it away', async () => {
    await ev(SEE_CALENDAR_CARDS);
    await ev(async () => {
      await Store.setSettings((s) => { s.home = Object.assign({}, s.home, { highlight: false }); });
      // the card never shows at night (Moments.quietHour): this step runs as if it were midday
      window.__quietHour = Moments.quietHour; Moments.quietHour = () => false;
      App._review.pending = { why: 'milestone', n: 25, until: Date.now() + 60000, counted: false };
      App.go('home'); App.render();
    });
    await sleep(400);
    const got = await ev(() => ({ keys: App.homeCardKeys.join(), sheets: UI.sheets.length, text: (document.querySelector('#view .rv-card') || {}).innerText || '', wide: document.documentElement.scrollWidth > innerWidth }));
    if (!got.keys.includes('review') || got.keys.split(',').length > 2) throw new Error('home queue: ' + got.keys);
    if (got.sheets) throw new Error('a screen opened');
    if (!/25/.test(got.text) || !/לא עכשיו/.test(got.text) || !/לא לשאול שוב/.test(got.text)) throw new Error('card: ' + got.text);
    if (got.wide) throw new Error('the page got wider than the screen');
    const blocked = (await ev(HIT)).filter((x) => /^rv-/.test(x));
    if (blocked.length) throw new Error('buttons covered: ' + blocked.join(', '));
    await ev(() => document.querySelector('[data-act="rv-later"]').click()); await sleep(400);
    const after = await ev(() => ({ card: !!document.querySelector('.rv-card'), at: (Store.S.meta.review || {}).at || 0, n: (Store.S.meta.review || {}).n || 0 }));
    if (after.card || !after.at || after.n !== 1) throw new Error('after "not now": ' + JSON.stringify(after));
    await ev(async () => { Moments.quietHour = window.__quietHour; await Store.setMeta({ review: null }); await Store.setSettings((s) => { s.home = Object.assign({}, s.home, { highlight: true }); }); App.render(); });
  });
  await step('settings search finds sections by everyday words', async () => {
    await ev(() => App.go('settings')); await sleep(400);
    const find = (q) => ev((q) => { const i = document.getElementById('set-q'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); return [...new Set([...document.querySelectorAll('#set-res [data-act="settings-go"]:not(.prob)')].map((x) => x.dataset.k))].join(','); }, q);
    const a = await find('נסיעות'), b = await find('צבע'), c = await find('');
    if (!a.split(',').includes('pay')) throw new Error('travel: ' + a);
    if (b !== 'look') throw new Error('colour: ' + b);
    if (c !== '' || await ev(() => document.getElementById('set-home').hidden)) throw new Error('clear: ' + c);
    await ev(() => App.go('home'));
  });
  await step('no flicker: the time wheel, the dimming and the tap ring', async () => {
    await closeAll(); await ev(() => App.go('home')); await sleep(300);
    // the wheel is in place from the first frame, and the dimming fades in
    const first = await ev(() => { UI.pickTime({ value: '09:00' }); const w = document.querySelector('.dialog.pk .pk-wheel'); const bd = document.querySelector('.dialog.pk .backdrop'); return { on: !!w.querySelector('.pk-opt.on'), top: w.scrollTop, op: +getComputedStyle(bd).opacity }; });
    if (!first.on || first.top < 440) throw new Error('wheel not in place: ' + JSON.stringify(first));
    if (first.op > 0.5) throw new Error('dimming did not fade in: ' + first.op);
    // the card keeps its own layer (on Android one frame came out without its background when it lost it)
    const wc = await ev(() => getComputedStyle(document.querySelector('.dialog.pk .pk-card')).willChange);
    if (!/transform/.test(wc)) throw new Error('picker card lost will-change: ' + wc);
    // tapping OK: the tap ring goes as soon as the picker starts to close
    const ghost = await ev(() => new Promise((res) => {
      document.querySelector('.dialog.pk [data-pk-ok]').click();
      let n = 0, frames = 0;
      (function rec() { frames++; if (document.querySelector('.fx-ring') && document.querySelector('.dialog.pk.out')) n++; if (frames < 25) requestAnimationFrame(rec); else res(n); })();
    }));
    if (ghost > 1) throw new Error('tap ring left floating for ' + ghost + ' frames');
    // a redraw does not restart the pay card's dial (its second hand, drawn on .hh-dial::before)
    const prog = () => ev(() => { const a = document.getAnimations().find((x) => x.effect && x.effect.pseudoElement === '::before' && x.effect.target && x.effect.target.closest && x.effect.target.closest('.home-hero .hh-dial')); if (!a) return null; const c = a.effect.getComputedTiming(); return (c.currentIteration || 0) + (c.progress || 0); });
    await sleep(600);
    const p1 = await prog(); await ev(() => App.rerender()); const p2 = await prog();
    if (p1 != null && p2 != null && Math.abs(p2 - p1) > 0.02) throw new Error('dial restarted: ' + p1 + ' -> ' + p2);
  });
  await step('switching tabs: the bottom bar stays put, the page never gets wider than the screen or fades', async () => {
    // On a phone a page wider than the screen, even while the next tab slides in, zooms out a little:
    // the bottom bar dropped ~30px and flickered on every switch.
    await closeAll(); await ev(() => { App.go('home'); scrollTo(0, 0); }); await sleep(400);
    for (const tab of ['calendar', 'reports', 'settings', 'home', 'reports', 'calendar', 'home']) {
      const r = await ev((tab) => new Promise((res) => {
        const nav = document.getElementById('nav'); const top0 = nav.getBoundingClientRect().top; const h0 = innerHeight; const t0 = performance.now(); const bad = [];
        (function f() {
          const de = document.documentElement; const top = nav.getBoundingClientRect().top;
          const pv = document.querySelector('#view .view'); const op = pv ? +getComputedStyle(pv).opacity : 1;
          // and the new screen is never shown faded (it looked like a flash on home)
          if (Math.abs(top - top0) > 0.5 || innerHeight !== h0 || de.scrollWidth > de.clientWidth + 1 || op < 0.99) bad.push({ top: Math.round(top - top0), h: innerHeight - h0, w: de.scrollWidth - de.clientWidth, op });
          if (performance.now() - t0 < 450) requestAnimationFrame(f); else res(bad);
        })();
        document.querySelector(`.nav [data-tab="${tab}"]`).click();
      }), tab);
      if (r.length) throw new Error(`to ${tab}: ` + JSON.stringify(r[0]) + ` in ${r.length} frames`);
    }
  });
  await step('the nights the clocks change: the editor shows what is paid (9 h in October, 7 h in March)', async () => {
    const cdp = await page.createCDPSession();
    await cdp.send('Emulation.setTimezoneOverride', { timezoneId: 'Asia/Jerusalem' });
    try {
      for (const [date, want] of [['2026-10-24', '9:00'], ['2026-03-26', '7:00']]) {
        await closeAll(); await ev(() => App.sheetsApi.shiftEditor()); await sleep(600);
        const r = await ev(async (date) => {
          const set = (f, v) => { const i = document.querySelector(`.sheet [data-f="${f}"]`); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); };
          set('date', date); set('startT', '22:00'); set('endT', '06:00'); set('breakMin', '0');
          await new Promise((res) => setTimeout(res, 400));
          // the user asked (13 Nov 2026) to remove the quick 4-9 hour row from the editor
          const chips = !!document.querySelector('.sheet [data-dur], .sheet .dur-row');
          return { shown: document.querySelector('.sheet #ed-preview').textContent, chips };
        }, date);
        if (r.chips) throw new Error('the quick 4-9 hour row is back in the shift editor');
        if (!r.shown.includes(want)) throw new Error(`${date}: editor shows "${r.shown.slice(0, 120)}", paid ${want}`);
      }
    } finally { await cdp.send('Emulation.setTimezoneOverride', { timezoneId: '' }).catch(() => {}); await closeAll(); }
  });
  await step('Shaati Plus: out of sight until set up; bought in Google Play or with a code from the web, the skins work', async () => {
    await closeAll(); await ev(() => App.go('settings')); await sleep(300);
    if (await ev(() => !!document.querySelector('[data-act="plus-open"]'))) throw new Error('Plus shown without Google Play');
    // a pretend Google Play: the product exists, the payment sheet pays at once
    await ev(async () => {
      window.__realPR = window.PaymentRequest;
      window.__pb = { owned: false };
      window.getDigitalGoodsService = async () => ({
        getDetails: async (ids) => ids.map((itemId) => ({ itemId, price: { currency: 'ILS', value: '14.90' } })),
        listPurchases: async () => (__pb.owned ? [{ itemId: Plus.SKU, purchaseToken: 't' }] : []),
      });
      window.PaymentRequest = class { async show() { __pb.owned = true; return { details: { purchaseToken: 't' }, complete: async () => {} }; } };
      await Plus.init(); App.go('settings');
    });
    await sleep(300);
    if (!/14\.90/.test(await ev(() => (document.querySelector('[data-act="plus-open"]') || {}).textContent || ''))) throw new Error('no Plus row with the price');
    await ev(() => App.actions['plus-open']()); await sleep(500);
    await ev(() => document.querySelector('.plus-sheet [data-plus-buy]').click()); await sleep(600);
    if (!(await ev(() => Plus.owned()))) throw new Error('not owned after paying');
    await ev(() => Plus.pickSkin('gold')); await sleep(200);
    if ((await ev(() => document.documentElement.dataset.skin)) !== 'gold') throw new Error('skin not applied');
    // the web: a purchase code from Lemon Squeezy (a pretend licence service), saved in the account
    await ev(async () => {
      delete window.getDigitalGoodsService; window.PaymentRequest = window.__realPR; Plus.available = false;
      await Store.setMeta({ plus: { active: false }, plusInst: null });
      PAY_CONFIG.lemon = { checkout: 'https://x.lemonsqueezy.com/buy/t', productId: 42, price: '₪14.90' };
      window.__realFetch = window.fetch;
      window.fetch = async (u, o) => (String(u).startsWith('https://api.lemonsqueezy.com/')
        ? new Response(JSON.stringify({ activated: true, valid: true, instance: { id: 'i1' }, meta: { product_id: 42 } }), { status: 200 }) : window.__realFetch(u, o));
    });
    if (!(await ev(() => Plus.webShop()))) throw new Error('web checkout not offered');
    if (!(await ev(() => Plus.redeem('GOOD-1111-2222-3333-444455556666')))) throw new Error('purchase code not accepted');
    if ((await ev(() => Plus.source())) !== 'web' || !(await ev(() => Store.S.settings.plusKey))) throw new Error('web purchase not saved in the account');
    // back to a plain phone
    await ev(async () => {
      window.fetch = window.__realFetch; PAY_CONFIG.lemon = { checkout: '', productId: 0, price: '' };
      await Store.setMeta({ plus: { active: false }, plusInst: null }); await Store.setSettings((s) => { s.skin = ''; s.plusKey = ''; }); App.applyTheme();
    });
    await closeAll(); await ev(() => App.go('home'));
  });
  await step('Shaati Plus: try it on the card, a free trial, then free allowances (analysis, exports; never the games)', async () => {
    await closeAll();
    await ev(async () => {
      window.__realPR = window.PaymentRequest;
      window.getDigitalGoodsService = async () => ({ getDetails: async (ids) => ids.map((itemId) => ({ itemId, price: { currency: 'ILS', value: '9.90' } })), listPurchases: async () => [] });
      await Plus.init(); App.go('home');
    });
    await sleep(400);
    await ev(() => document.querySelector('#view .home-hero .hh-skin').click()); await sleep(500);
    if (!(await ev(() => !!document.querySelector('.design-sheet .design-prev .hero-num')))) throw new Error('no preview of the user\'s card');
    await ev(() => document.querySelector('[data-pick="ocean"]').click());
    await ev(() => document.querySelector('[data-design-trial]').click()); await sleep(600);
    if (!(await ev(() => Plus.inTrial() && document.documentElement.dataset.skin === 'ocean' && Plus.left('game') === Infinity))) throw new Error('trial did not start');
    // the trial ends: the regular card, and the free allowances
    await ev(async () => { await Store.setMeta({ plusTrial: { from: 1, until: 2 }, plusUse: {} }); App.go('home'); }); await sleep(300);
    if (await ev(() => !!document.documentElement.dataset.skin)) throw new Error('skin kept after the trial');
    const an = await ev(() => { const r = []; for (let i = 0; i < 4; i++) r.push(Plus.use('analysis')); return r.join(); });
    if (an !== 'true,true,true,false' || !(await ev(() => !!document.querySelector('.limit-sheet')))) throw new Error('analysis allowance: ' + an);
    if (!(await ev(() => Plus.use('game') && Plus.left('game') === Infinity))) throw new Error('games must never be limited');
    await closeAll();
    const exp = await ev(() => { const r = []; for (let i = 0; i < 6; i++) r.push(Plus.use('export')); return r.join(); });
    if (exp !== 'true,true,true,true,true,false') throw new Error('exports allowance: ' + exp);
    // back to a plain phone: nothing can be bought, so no limits at all
    await ev(async () => {
      delete window.getDigitalGoodsService; window.PaymentRequest = window.__realPR; Plus.available = false;
      await Store.setMeta({ plusTrial: null, plusTrialEnd: null, plusUse: {}, plusWall: null, plusNudge: null }); await Store.setSettings((s) => { s.skin = ''; }); App.applyTheme();
    });
    if (!(await ev(() => Plus.use('analysis') && Plus.use('export') && Plus.left('analysis') === Infinity))) throw new Error('limits without a way to buy');
    await closeAll(); await ev(() => App.go('home'));
  });
  await step('champions table: join with a nickname, a game result lands on today\'s board, leaving deletes the row', async () => {
    await closeAll();
    const r = await ev(async () => {
      // a pretend Firestore with one other player (set with merge on leaf paths, like Firestore)
      const docs = new Map();
      const get = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
      const merge = (o, d) => { for (const [k, v] of Object.entries(d)) { if (v && typeof v === 'object' && Object.keys(v).length) { o[k] = o[k] && typeof o[k] === 'object' ? o[k] : {}; merge(o[k], v); } else o[k] = v; } return o; };
      const fs = {
        doc: (db, ...p) => ({ path: p.join('/') }), collection: (db, c) => ({ c }),
        getDoc: async (ref) => ({ exists: () => docs.has(ref.path), data: () => JSON.parse(JSON.stringify(docs.get(ref.path) || {})) }),
        setDoc: async (ref, d, o) => { docs.set(ref.path, o && o.merge ? merge(docs.get(ref.path) || {}, JSON.parse(JSON.stringify(d))) : d); },
        deleteDoc: async (ref) => { docs.delete(ref.path); },
        where: (f, op, v) => ({ f, op, v }), orderBy: (f) => ({ f, ord: 1 }), limit: (n) => ({ n }), query: (col, ...c) => ({ col, c }),
        getDocs: async (q) => {
          const w = q.c.filter((x) => x.op); const of = q.c.find((x) => x.ord).f;
          const rows = [...docs].filter(([p]) => p.startsWith('lb/')).filter(([, d]) => w.every((x) => { const v = get(d, x.f); return v != null && (x.op === '>=' ? v >= x.v : v < x.v); }))
            .filter(([, d]) => get(d, of) != null).sort((a, b) => get(b[1], of) - get(a[1], of));
          return { docs: rows.map(([p, d]) => ({ id: p.split('/')[1], data: () => d })) };
        },
      };
      window.__realCloud = { user: Cloud.user, sdk: Cloud.sdk };
      Cloud.user = { uid: 'me-e2e' }; Cloud.sdk = async () => ({ fs, db: {} });
      const LB = Leaderboard; const k = LB.keys(U.todayKey());
      docs.set('lb/other', { n: 'נמר מהיר 11', e: '🐯', t: 1, g: { coins: { d: LB.pack(k.d, 300), a: 300 } } });
      await Store.setSettings((s) => { s.lb = { on: true, n: 'בודק e2e', e: '🚀', bg: '' }; });
      Champions._reset();
      const first = await Champions.submit('coins', 200);
      const second = await Champions.submit('coins', 450);
      const mine = docs.get('lb/me-e2e');
      Champions.open('coins');
      await new Promise((x) => setTimeout(x, 600));
      const podium = [...document.querySelectorAll('.lb-pod .lb-n')].map((x) => x.textContent).join('|');
      UI.closeAll();
      await Champions.forget();
      const out = { first: first && first.rank, second: second && second.rank, n: mine && mine.n, d: mine && LB.scoreOf(mine.g.coins.d), podium, gone: !docs.has('lb/me-e2e'), on: Store.S.settings.lb.on };
      Cloud.user = __realCloud.user; Cloud.sdk = __realCloud.sdk; Champions._reset();
      return out;
    });
    if (r.first !== 2 || r.second !== 1) throw new Error('places: ' + JSON.stringify(r));
    if (r.n !== 'בודק e2e' || r.d !== 450) throw new Error('row: ' + JSON.stringify(r));
    if (!/נמר מהיר 11\|בודק e2e/.test(r.podium)) throw new Error('podium: ' + r.podium);
    if (!r.gone || r.on) throw new Error('leaving: ' + JSON.stringify(r));
    await closeAll();
  });
  await step('anonymous stats: record has only the allowed fields', async () => {
    const [r, hasShift] = await ev(() => [Stats._record(), Store.S.shifts.some((s) => +s.createdAt > 0)]);
    const keys = Object.keys(r).sort().join(',');
    // fsd (days from the first day to the first shift, the funnel's 'within a day') is there exactly when a shift is
    if (keys !== (hasShift ? 'age,days,f,first,fsd,ios,last,p,ps,s30,sh,t,v' : 'age,days,f,first,ios,last,p,ps,s30,sh,t,v')) throw new Error('keys: ' + keys);
    if ('fsd' in r && !(Number.isInteger(r.fsd) && r.fsd >= 0 && r.fsd < 10000)) throw new Error('fsd: ' + r.fsd);
    if (typeof r.ios !== 'boolean') throw new Error('ios');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r.first) || !/^\d{4}-\d{2}-\d{2}$/.test(r.last)) throw new Error('dates');
    if (!['android', 'pwa', 'web'].includes(r.p) || !['u18', '18p', ''].includes(r.age)) throw new Error('enums');
    if (Object.keys(r.f).length > 22 || Object.values(r.f).some((x) => typeof x !== 'boolean')) throw new Error('features');
    if (JSON.stringify(r).match(/@|uid|name|email/i)) throw new Error('personal data in the record');
  });
  await step('admin dashboard: real numbers, safe from hostile records, add-admin validation', async () => {
    const res = await ev(async () => {
      const k = U.todayKey();
      const evil = '<img src=x onerror="window.__xss=1">';
      const rows = [
        { v: '1.6.0', p: 'android', first: k, last: k, days: 12, sh: 40, s30: 9, ps: 2, age: 'u18', f: { rights: true, notif: true }, t: 1 },
        { v: '1.6.0', p: 'web', first: U.addDays(k, -20), last: U.addDays(k, -3), days: 4, sh: 10, s30: 3, ps: 0, age: '18p', f: { dark: true }, t: 1 },
        { v: evil, p: evil, first: U.addDays(k, -50), last: U.addDays(k, -40), days: 1, sh: 1, s30: 0, ps: 0, age: evil, f: { [evil]: true }, t: 1 },
      ];
      const writes = [];
      const snap = (list) => ({ docs: list.map(([id, d]) => ({ id, data: () => d })) });
      const fs = {
        collection: (db, ...p) => ({ path: p.join('/') }), doc: (db, ...p) => ({ path: p.join('/') }),
        getDocsFromServer: async (c) => (c.path === 'stats' ? snap(rows.map((r, i) => ['dev' + i, r])) : c.path === 'admins' ? snap([['adminUid0123456789abcdef', { added: 1, by: 'x' }]]) : snap([['t1', { uid: 'u5', reason: 'bug', text: evil + ' does not work', status: 'open', created: 1, updated: Date.now(), last: 'user', seen: true, name: evil }]])),
        setDoc: async (ref, d) => { writes.push([ref.path, d]); },
      };
      Cloud._useSdk({ fs, db: {} });
      Cloud.user = { uid: 'adminUid0123456789abcdef' };
      App.isAdmin = true;
      App.go('settings');
      await new Promise((r) => setTimeout(r, 400));
      const entry = document.querySelector('[data-act="admin-dashboard"]');
      if (!entry) return { err: 'no admin entry in settings' };
      entry.click();
      await new Promise((r) => setTimeout(r, 900));
      const sh = document.querySelector('.sheet .sh-body');
      if (!sh || !sh.querySelector('.admin')) return { err: 'dashboard did not render' };
      const inbox = !!sh.querySelector('[data-adm-ticket="t1"]');
      const kpis = [...sh.querySelectorAll('.kpi .v')].map((x) => x.textContent.trim());
      const imgs = sh.querySelectorAll('img').length;
      const input = sh.querySelector('#adm-uid');
      input.value = 'not valid!'; sh.querySelector('[data-adm-add]').click();
      await new Promise((r) => setTimeout(r, 200));
      const badWrites = writes.length;
      input.value = 'NewAdmin0123456789abcdefgh'; sh.querySelector('[data-adm-add]').click();
      await new Promise((r) => setTimeout(r, 300));
      return { kpis, imgs, xss: !!window.__xss, badWrites, writes, text: sh.innerText.includes('<img'), inbox };
    });
    await closeAll();
    await ev(() => { App.isAdmin = false; Cloud.user = null; Cloud._useSdk(null); App.go('home'); });
    if (res.err) throw new Error(res.err);
    if (res.imgs || res.xss) throw new Error('hostile record ran as HTML');
    if (!res.inbox) throw new Error('support request not in the admin inbox');
    if (!res.text) throw new Error('hostile record should show as plain text');
    if (res.kpis[0] !== '3' || res.kpis[1] !== '1' || res.kpis[2] !== '2' || res.kpis[3] !== '2') throw new Error('wrong numbers: ' + res.kpis.join(','));
    if (res.badWrites) throw new Error('an invalid user id was written');
    const w = res.writes[0];
    if (!w || w[0] !== 'admins/NewAdmin0123456789abcdefgh' || w[1].by !== 'adminUid0123456789abcdef' || !Number.isInteger(w[1].added) || Object.keys(w[1]).length !== 2) throw new Error('add-admin write: ' + JSON.stringify(w));
  });
  await step('a regular user never sees the dashboard', async () => {
    await ev(() => { App.go('settings'); }); await sleep(400);
    if (await page.$('[data-act="admin-dashboard"]')) throw new Error('admin entry visible');
    await ev(() => App.actions['admin-dashboard']()); await sleep(300);
    if (await page.$('.sheet .admin')) throw new Error('dashboard opened without admin rights');
    await closeAll();
  });
  await step('impossible dates are refused: a future "done" shift becomes planned, future sick day refused', async () => {
    await ev(() => App.sheetsApi.shiftEditor()); await sleep(700);
    await ev(() => { const el = document.querySelector('.sheet [data-f="date"]'); el.value = U.addDays(U.todayKey(), 2); el.dispatchEvent(new Event('input', { bubbles: true })); });
    await sleep(300);
    // the date in the future switched it to "planned" by itself; force "done" to test the guard
    await ev(() => document.querySelector('.sheet [data-status="done"]').click()); await sleep(300);
    const before = await ev(() => Store.S.shifts.filter((s) => s.status === 'planned').length);
    await page.click('.sheet [data-save]'); await sleep(500);
    const asked = await ev(() => (document.querySelector('.dialog h3') || {}).textContent || '');
    await page.click('.dialog [data-i="1"]'); await sleep(900);
    const after = await ev(() => Store.S.shifts.filter((s) => s.status === 'planned').length);
    if (!asked.includes('עוד לא')) throw new Error('no question about a future shift: ' + asked);
    if (after !== before + 1) throw new Error('not saved as planned');
    await closeAll();
    await ev(() => App.sheetsApi.entryEditor(null, { kind: 'sick' })); await sleep(600);
    const max = await ev(() => document.getElementById('en-date').max);
    await ev(() => { const el = document.getElementById('en-date'); el.value = U.addDays(U.todayKey(), 3); }); await sleep(100);
    const n0 = await ev(() => Store.S.entries.length);
    await page.click('.sheet [data-save]'); await sleep(400);
    const n1 = await ev(() => Store.S.entries.length);
    await closeAll();
    if (max !== await ev(() => U.todayKey())) throw new Error('sick day date picker allows the future');
    if (n1 !== n0) throw new Error('a future sick day was saved');
  });
  await step('custom date and time pickers replace the system ones', async () => {
    await ev(() => App.sheetsApi.shiftEditor()); await sleep(700);
    if (!(await ev(() => document.querySelectorAll('.sheet .pk-field').length >= 3))) throw new Error('no picker buttons');
    await page.click('.sheet .pk-field.pk-date'); await sleep(500);
    const k = await ev(() => U.addDays(U.todayKey(), -1));
    await page.click('.pk-quick [data-k="' + k + '"]'); await sleep(500);
    const v = await ev(() => document.querySelector('.sheet [data-f="date"]').value);
    if (v !== k) throw new Error('date picker gave ' + v);
    await page.click('.sheet .pk-field.pk-time'); await sleep(500);
    await page.click('.pk-quick [data-t="12:00"]'); await sleep(500);
    const t = await ev(() => document.querySelector('.sheet [data-f="startT"]').value);
    if (t !== '12:00') throw new Error('time picker gave ' + t);
    const label = await ev(() => document.querySelector('.sheet .pk-field.pk-date').textContent);
    if (!label.includes('אתמול')) throw new Error('date button text: ' + label);
    await closeAll();
  });
  await step('help centre: search the questions, send a request (not signed in: needs an email)', async () => {
    await ev(() => { window.__tickets = []; Cloud._useSdk({ db: {}, fs: { collection: (db, ...p) => ({ path: p.join('/') }), addDoc: async (c, d) => { window.__tickets.push([c.path, d]); return { id: 'x' }; } } }); });
    await ev(() => App.actions.support()); await sleep(700);
    await ev(() => { const q = document.getElementById('sp-q'); q.value = 'תלוש'; q.dispatchEvent(new Event('input')); }); await sleep(200);
    const shown = await ev(() => [...document.querySelectorAll('.sp-f')].filter((d) => !d.hidden).length);
    if (!shown || shown > 4) throw new Error('search shows ' + shown);
    await page.click('[data-sp-new]'); await sleep(900);
    await page.click('[data-r="login"]'); await sleep(300);
    await page.type('#sp-text', 'לא מצליח להתחבר עם גוגל מהאינסטגרם');
    // without an email the button looks not ready, and a tap only says what is missing
    const paleNoMail = await ev(() => document.querySelector('[data-sp-send]').getAttribute('aria-disabled') === 'true');
    await page.click('[data-sp-send]'); await sleep(500);
    const disabledNoMail = paleNoMail && (await ev(() => window.__tickets.length === 0 && /אימייל/.test((document.querySelector('.toast') || {}).textContent || '')));
    await page.type('#sp-mail', 'kid@example.com'); await sleep(100);
    await page.click('[data-sp-send]'); await sleep(900);
    const t = await ev(() => window.__tickets);
    await ev(() => { document.querySelectorAll('.dialog').forEach((d) => { if (d._resolve) d._resolve(null); d.remove(); }); Cloud._useSdk(null); });
    await closeAll();
    if (!disabledNoMail) throw new Error('could send without an email');
    const d = t[0] && t[0][1];
    if (!d || t[0][0] !== 'tickets' || d.uid !== '' || d.email !== 'kid@example.com' || d.reason !== 'login' || d.status !== 'open' || d.last !== 'user') throw new Error('request: ' + JSON.stringify(t));
  });
  // the NFC sticker at work (app/nfc.js): the app opened at the sticker's address starts or ends the shift
  const openAt = async (q) => {
    await page.goto(`http://localhost:${PORT}/` + q, { waitUntil: 'load' });
    await page.waitForFunction(() => window.App && App.model && !document.getElementById('intro'), { timeout: 15000 });
    await sleep(1500);
  };
  // every sticker open asks with one tap (security audit, 30 Nov 2026: an address cannot tell a touch from a link);
  // the question's title, then a real tap on its last button, the "yes"
  const askTitle = () => ev(() => { const d = [...document.querySelectorAll('.dialog')].find((x) => !x.classList.contains('out')); return d ? d.querySelector('h3').textContent : ''; });
  const tapYes = async () => { await page.tap('.dialog:not(.out) .actions [data-i]:last-child'); await sleep(800); };
  await step('NFC sticker: a touch asks once, "yes" starts the shift with its role, a repeat or a reload does nothing, the next touch ends it', async () => {
    await ev(async () => {
      await UI.closeAll();
      if (Store.S.settings.lock.enabled) await Store.setSettings((s) => { s.lock.enabled = false; });
      await Store.setActive(null);
      await Store.setSettings((s) => { s.nfcTags = [{ id: 'e2etag0001', roleId: App.roles()[0].id, at: Date.now() }]; });
      localStorage.removeItem('shaati.nfcLast');
    });
    await openAt('?action=nfc&tag=e2etag0001');
    const q1 = await askTitle();
    if (q1 !== 'להתחיל משמרת?') throw new Error('a known sticker did not ask first: ' + JSON.stringify(q1));
    if (await ev(() => !!Store.S.activeShift)) throw new Error('started before the answer');
    await tapYes();
    const a = await ev(() => ({ on: !!Store.S.activeShift, role: Store.S.activeShift && Store.S.activeShift.roleId, want: App.roles()[0].id, q: location.search, full: window.Intro ? Intro.full : null }));
    if (!a.on || a.role !== a.want) throw new Error('not started: ' + JSON.stringify(a));
    if (a.q) throw new Error('the address still holds the action: ' + a.q);
    if (a.full) throw new Error('the full opening show played for a sticker');
    const start = await ev(() => Store.S.activeShift.start);
    await page.reload({ waitUntil: 'load' }); await sleep(1500);
    await openAt('?action=nfc&tag=e2etag0001'); // the same touch read again a moment later
    const b = await ev(() => ({ on: !!Store.S.activeShift, start: Store.S.activeShift && Store.S.activeShift.start }));
    if (!b.on || b.start !== start) throw new Error('a repeat toggled the shift: ' + JSON.stringify(b));
    if (await askTitle()) throw new Error('a repeat asked again');
    // the next touch, later: half an hour of work, then the end
    await ev(async () => { await Store.setActive(Object.assign({}, Store.S.activeShift, { start: Date.now() - 30 * 60000 })); localStorage.setItem('shaati.nfcLast', String(Date.now() - 60000)); });
    const before = await ev(() => Store.S.shifts.filter((x) => x.status === 'done').length);
    await openAt('?action=nfc&tag=e2etag0001');
    const q2 = await askTitle();
    if (q2 !== 'לסיים משמרת?') throw new Error('the end did not ask: ' + JSON.stringify(q2));
    await tapYes();
    const c = await ev(() => ({ on: !!Store.S.activeShift, done: Store.S.shifts.filter((x) => x.status === 'done').length }));
    await closeAll();
    if (c.on || c.done !== before + 1) throw new Error('not ended: ' + JSON.stringify(c));
  });
  await step('NFC sticker: an address with an id this account never wrote asks too, and "cancel" starts nothing', async () => {
    await ev(() => localStorage.removeItem('shaati.nfcLast'));
    await openAt('?action=nfc&tag=zzzzzz9999');
    const d = await ev(() => ({ dlg: (document.querySelector('.dialog h3') || {}).textContent || '', on: !!Store.S.activeShift }));
    await closeAll();
    if (d.dlg !== 'להתחיל משמרת?' || d.on) throw new Error('did not ask: ' + JSON.stringify(d));
    if (await ev(() => !!Store.S.activeShift)) throw new Error('started after "cancel"');
  });
  await step('NFC sticker: writing one (Web NFC mocked), its errors, and the message where it cannot', async () => {
    await ev(() => { delete window.NDEFReader; App.actions['nfc-write'](); }); await sleep(500);
    const no = await ev(() => (document.querySelector('.dialog h3') || {}).textContent || '');
    await closeAll();
    if (no !== 'כאן אי אפשר לכתוב מדבקה') throw new Error('no "not here" message: ' + no);
    // a phone with NFC: the sticker takes the address, the account keeps the id
    await ev(() => { window.NDEFReader = class { async write(m, o) { window.__nfcW = { m, o }; await new Promise((r) => setTimeout(r, 2500)); } }; });
    const before = await ev(() => (Store.S.settings.nfcTags || []).length);
    await ev(() => App.actions['nfc-write']()); await sleep(450);
    if (await page.$('.sheet.show [data-pick]')) { await page.tap('.sheet.show [data-pick]'); await sleep(500); }
    const wait = await ev(() => (document.querySelector('.nfc-w') || {}).textContent || '');
    if (!wait.includes('הצמידו את המדבקה לגב הטלפון')) throw new Error('no guide while waiting: ' + wait);
    const blocked = await ev(HIT); if (blocked.length) throw new Error('covered buttons: ' + blocked.join(' | '));
    await page.screenshot({ path: path.join(out, 'nfc-wait.png') });
    const hWait = await ev(() => document.querySelector('.nfc-sheet').getBoundingClientRect().height);
    await sleep(2700);
    const w = await ev(() => ({ state: document.querySelector('.nfc-w').dataset.state, url: window.__nfcW && window.__nfcW.m.records[0].data, type: window.__nfcW && window.__nfcW.m.records[0].recordType, tags: Store.S.settings.nfcTags, h: document.querySelector('.nfc-sheet').getBoundingClientRect().height }));
    await page.screenshot({ path: path.join(out, 'nfc-ok.png') });
    const last = w.tags[w.tags.length - 1];
    if (w.state !== 'ok' || w.type !== 'url' || w.tags.length !== before + 1 || w.url !== 'https://leelor123.github.io/shifts/?action=nfc&tag=' + last.id) throw new Error('write: ' + JSON.stringify(w));
    if (Math.abs(w.h - hWait) > 1) throw new Error('the sheet changed height: ' + hWait + ' → ' + w.h);
    await closeAll();
    // NFC off in the phone's settings: says so, with a second try
    await ev(() => { window.NDEFReader = class { async write() { throw new DOMException('NFC setting is disabled.', 'NotReadableError'); } }; App.actions['nfc-write'](); }); await sleep(600);
    if (await page.$('.sheet.show [data-pick]')) { await page.tap('.sheet.show [data-pick]'); await sleep(500); }
    const f = await ev(() => ({ t: (document.querySelector('.nfc-w') || {}).textContent || '', again: !document.querySelector('[data-nfc-again]').hidden }));
    await page.screenshot({ path: path.join(out, 'nfc-off.png') });
    await closeAll();
    if (!f.t.includes('NFC כבוי בטלפון') || !f.again) throw new Error('NFC off: ' + JSON.stringify(f));
    // the section in Settings lists the sticker
    await ev(() => App.sheetsApi.settingsSection('nfc')); await sleep(600);
    const n = await ev(() => document.querySelectorAll('.sheet.show .nfc-item').length);
    await page.screenshot({ path: path.join(out, 'nfc-settings.png') });
    await closeAll();
    if (n !== before + 1) throw new Error('stickers listed: ' + n);
    await ev(() => { delete window.NDEFReader; });
  });
  // the suggestion at work (app/arrive.js): a browser says it is the Android app's, the app's channel turns it on and
  // off, and nothing about it lands in the account's data
  await step('suggestion at work: honest in a browser; with the Android app, radius, status and a one-tap off', async () => {
    await ev(() => App.sheetsApi.settingsSection('arrive')); await sleep(600);
    const web = await ev(() => ({ t: (document.querySelector('.sheet.show .nfc-card') || {}).textContent || '', save: !!document.querySelector('.sheet.show [data-arrive-save]') }));
    await closeAll();
    if (!web.t.includes('רק באפליקציית שעתי לאנדרואיד') || web.save) throw new Error('browser: ' + JSON.stringify(web));
    // the Android app's channel, faked: what the page sends is kept
    await ev(() => { window.__geoSent = []; window.__geoPost = App.widgets.post; App.widgets.post = (m) => { window.__geoSent.push(m); return true; }; App.arrive.hello(); App.arrive.status({ geo: 1, on: false, r: 300, bg: false, fg: false, saved: false }); });
    let after = null;
    try {
    await ev(() => App.sheetsApi.settingsSection('arrive')); await sleep(600);
    await ev(() => document.querySelector('.sheet.show [data-arrive-r="150"]').click()); await sleep(200);
    const off = await ev(() => ({ save: !!document.querySelector('.sheet.show [data-arrive-save]'), r: (document.querySelector('.sheet.show [data-arrive-r].on') || { dataset: {} }).dataset.arriveR, sent: window.__geoSent.slice(), url: Arrive.setupUrl(150) }));
    await page.screenshot({ path: path.join(out, 'arrive-off.png') });
    if (!off.save || off.r !== '150' || !off.sent.includes('{"geo":1,"ask":1}')) throw new Error('native, off: ' + JSON.stringify(off));
    // the phone says it is on: one tap turns it off, with no question
    await ev(() => App.arrive.status({ geo: 1, on: true, r: 150, bg: true, fg: true, saved: true })); await sleep(300);
    const on = await ev(() => ({ off: !!document.querySelector('.sheet.show [data-arrive-off]'), t: document.querySelector('.sheet.show .nfc-card').textContent }));
    await page.screenshot({ path: path.join(out, 'arrive-on.png') });
    if (!on.off || !on.t.includes('ברדיוס 150 מטר')) throw new Error('native, on: ' + JSON.stringify(on));
    await ev(() => document.querySelector('.sheet.show [data-arrive-off]').click()); await sleep(400);
    after = await ev(() => ({ dlg: !!document.querySelector('.dialog'), sent: window.__geoSent.slice(), save: !!document.querySelector('.sheet.show [data-arrive-save]'), active: !!Store.S.activeShift, data: JSON.stringify(Store.S.settings) + JSON.stringify(Store.S.meta) }));
    await closeAll();
    } finally {
      // the fake channel goes, whatever happened: the next steps use the real one
      await ev(() => { App.widgets.post = window.__geoPost; document.querySelectorAll('.dialog').forEach((d) => { if (d._resolve) d._resolve(null); d.remove(); }); UI.closeAll(); });
      await sleep(500);
    }
    if (after.dlg || !after.sent.includes('{"geo":1,"off":1}') || !after.save) throw new Error('off: ' + JSON.stringify(after).slice(0, 300));
    if (/workGeo|"geo":1|"saved":true/.test(after.data)) throw new Error('the account data holds the suggestion at work');
  });
  // the 1.35 audit of error and empty states: a server refusal says so (never "no permission"), stays long enough to
  // read, a refused copy opens the text to copy by hand, and an empty search offers to clear it
  await step('errors: a server refusal names the cause and the next step, and stays on screen to be read', async () => {
    const t = await ev(() => Cloud.errorText({ code: 'permission-denied' }, 'לא הצלחנו לשמור את הקוד'));
    if (/הרשאה|permission/i.test(t) || !t.startsWith('לא הצלחנו לשמור את הקוד. ') || !/עזרה ותמיכה/.test(t)) throw new Error('refusal text: ' + t);
    const t2 = await ev(() => Cloud.errorText({ code: 'resource-exhausted' }));
    if (t2 === t || /resource|exhausted/i.test(t2)) throw new Error('quota text: ' + t2);
    await ev((x) => UI.toast(x), t);
    await sleep(4500);
    const still = await ev(() => document.getElementById('toast').classList.contains('show'));
    if (!still) throw new Error('a two-sentence error left the screen after 4.5 s');
    await ev(() => document.getElementById('toast').classList.remove('show'));
    // a pull-to-refresh whose sync failed must not end in "everything is up to date"
    const r = await ev(async () => {
      const keep = [Cloud.user, Cloud.syncNow];
      Cloud.user = { uid: 'u-test' }; Cloud.syncNow = () => Promise.reject(Object.assign(new Error('x'), { code: 'permission-denied' }));
      try { return await App.refresh(); } finally { Cloud.user = keep[0]; Cloud.syncNow = keep[1]; }
    });
    if (!r || r.syncFailed !== true) throw new Error('a failed sync was reported as ' + JSON.stringify(r));
  });
  await step('a copy the phone refuses opens the text, selected, to copy by hand', async () => {
    const ok = await ev(async () => {
      const keep = [navigator.clipboard && navigator.clipboard.writeText, document.execCommand];
      if (navigator.clipboard) navigator.clipboard.writeText = () => Promise.reject(new Error('NotAllowedError'));
      document.execCommand = () => false;
      try { return await UI.copied('ABCD-2345', 'הקוד הועתק'); } finally { if (navigator.clipboard) navigator.clipboard.writeText = keep[0]; document.execCommand = keep[1]; }
    });
    await sleep(500);
    const box = await ev(() => { const ta = document.querySelector('.dialog [data-copy-by-hand]'); return ta ? { v: ta.value, sel: ta.selectionEnd - ta.selectionStart } : null; });
    await ev(() => document.querySelectorAll('.dialog').forEach((d) => { if (d._resolve) d._resolve(null); }));
    await sleep(300);
    if (ok !== false || !box || box.v !== 'ABCD-2345') throw new Error('copy by hand: ' + JSON.stringify({ ok, box }));
  });
  await step('a search that finds nothing offers to clear it', async () => {
    await ev(() => { App.reportsState.sub = 'list'; App.go('reports'); }); await sleep(500);
    await page.type('#flt-q', 'zzzz-nothing'); await sleep(700);
    const t = await ev(() => { const e = document.querySelector('#view .empty'); return e ? e.innerText : ''; });
    if (!/לא נמצאו משמרות/.test(t) || !(await page.$('#view .empty [data-act="flt-clear"]'))) throw new Error('empty search: ' + t);
    await page.click('#view .empty [data-act="flt-clear"]'); await sleep(600);
    if (await page.$('#view .empty')) throw new Error('clearing the search left the list empty');
  });
  await step('demo data clears', async () => { await ev(() => App.demo.clear()); await sleep(800); });
  await step('delete-all (local) wipes', async () => { await ev(() => Store.wipe()); await sleep(300); if (await ev(() => Store.S.shifts.length)) throw new Error('not wiped'); });
  await step('no shifts at all: the shift list offers to add one, not to change a search', async () => {
    await ev(() => { App.recompute(); App.reportsState.sub = 'list'; App.go('reports'); }); await sleep(600);
    const t = await ev(() => { const e = document.querySelector('#view .empty'); return e ? e.innerText : ''; });
    if (!/עוד אין משמרות/.test(t) || /לשנות את החיפוש/.test(t)) throw new Error('no-shift list: ' + t);
    await page.click('#view .empty [data-act="shift-new"]'); await sleep(800);
    const opened = await ev(() => UI.sheets.length);
    await closeAll();
    if (!opened) throw new Error('the add button opened nothing');
  });

  // brand-new users (sign-in set up, Google stubbed): the questions come first, sign-in at the end
  async function newUserPage() {
    const ctx = await (browser.createBrowserContext ? browser.createBrowserContext() : browser.createIncognitoBrowserContext());
    const p = await ctx.newPage();
    // the run's clock (QCLOCK) here too; and at quiet hours (23:00-06:00, Moments.quietHour) the statistics question
    // never comes, so a run at night has this page at noon of the same day (the step failed at 03:26, 11 Dec 2026)
    const h = new Date(NOW()).getHours();
    const noon = new Date(NOW()); noon.setHours(12, 0, 0, 0);
    const off = h >= 23 || h < 6 ? noon.getTime() - Date.now() : CLOCK_OFF;
    if (off) await p.evaluateOnNewDocument(FAKE_DATE, off);
    p.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    // this page has no network (every request off localhost is refused below): a setting saved once the stubbed
    // account is in (the statistics answer, 1.45) sends Firestore looking for its server, and it says so
    p.on('console', (m) => { if (m.type() === 'error' && !/vibrate|favicon|ERR_|net::|Failed to fetch|dynamically imported|Could not reach Cloud Firestore backend/.test(m.text())) errors.push('console: ' + m.text()); });
    await p.setViewport({ width: 412, height: 860, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await p.setRequestInterception(true);
    p.on('request', (r) => (r.url().startsWith(`http://localhost:${PORT}/`) ? r.continue() : r.abort()));
    await p.evaluateOnNewDocument(() => {
      const stubs = {
        probe: async () => true,
        start: async () => null,
        sdkReady: () => true,
        signIn: () => { window.__signIn = (window.__signIn || 0) + 1; return Promise.resolve({ uid: 'newUser0123456789abcdef', displayName: 'Test', email: 'test@example.com' }); },
        connect: async (u) => { window.Cloud.user = u; window.Cloud.connected = true; window.__connected = u.uid; },
      };
      let C;
      Object.defineProperty(window, 'Cloud', { configurable: true, get: () => C, set: (v) => { C = v; for (const k of Object.keys(stubs)) Object.defineProperty(v, k, { configurable: true, get: () => stubs[k], set: () => {} }); } });
    });
    await p.goto(`http://localhost:${PORT}/?cloud=1`, { waitUntil: 'load' });
    await p.waitForFunction(() => !document.getElementById('intro'), { timeout: 15000 });
    // the very first open asks for the language: Hebrew (this page's) goes on to the questions
    const picker = await p.waitForSelector('.lp-host.in', { timeout: 8000 }).then(() => true).catch(() => false);
    if (picker) { await p.evaluate(() => document.querySelector('.lp-card[data-lang="he"]').click()); await p.waitForFunction(() => !document.querySelector('.lp-host'), { timeout: 8000 }); }
    await p.waitForSelector('.skyscreen.step-hi', { timeout: 8000 });
    return { ctx, p, picker, e: (fn, ...a) => p.evaluate(fn, ...a), shot: (n) => p.screenshot({ path: path.join(out, n + '.png') }).catch(() => {}) };
  }
  const N = await newUserPage();
  const p2 = N.p, e2 = N.e, shot = N.shot;
  await step('new user: the language first, then the welcome screen', async () => {
    if (!N.picker) throw new Error('no language picker on the very first open');
    if (!(await e2(() => localStorage.getItem('shaati.lang') === 'he' && document.documentElement.lang === 'he'))) throw new Error('Hebrew not kept');
  });
  await step('new user: welcome screen first, no sign-in wall', async () => {
    if (await e2(() => App.blocking !== 'onboarding')) throw new Error('sign-in screen shown before the questions');
    if (!(await p2.$('[data-have]'))) throw new Error('no "I already have an account"');
    const blocked = await e2(HIT); if (blocked.length) throw new Error('covered buttons: ' + blocked.join(' | '));
    await shot('ob-0');
  });
  await step('new user: fun questions with live previews, nothing filled in advance', async () => {
    await p2.click('[data-next]'); await sleep(450);
    if (!(await e2(() => App.legalAccepted()))) throw new Error('terms not accepted on start');
    if (await e2(() => document.getElementById('ob-name').value)) throw new Error('name pre-filled');
    await p2.type('#ob-name', 'נועה');
    await p2.click('[data-gender="f"]'); await sleep(700);
    if (!(await p2.$('#ob-birth'))) throw new Error('gender did not move on to the age question');
    await e2(() => { const b = document.getElementById('ob-birth'); b.value = U.addDays(U.todayKey(), -16 * 366); b.dispatchEvent(new Event('input', { bubbles: true })); });
    await sleep(300);
    const age = await e2(() => document.getElementById('ob-live-age').textContent);
    if (!age.includes('27.94')) throw new Error('age preview: ' + age);
    if (await e2(() => document.getElementById('ob-birth').max > U.addDays(U.todayKey(), -365 * 12))) throw new Error('a birthday in the future is allowed');
    await shot('ob-age');
    await p2.click('[data-next]'); await sleep(450);
    if (await e2(() => document.querySelector('[data-jr="0"]').value)) throw new Error('hourly rate pre-filled');
    if (!(await e2(() => document.querySelector('[data-jr="0"]').placeholder === '27.94'))) throw new Error('suggested rate is not the youth minimum');
    await p2.click('[data-jobname="מלצרות"]'); await sleep(300);
    await e2(() => { const i = document.querySelector('[data-jr="0"]'); i.value = '50'; i.dispatchEvent(new Event('input', { bubbles: true })); });
    if (!(await e2(() => document.getElementById('ob-live-roles').textContent.includes('400')))) throw new Error('pay preview did not react');
    await p2.click('[data-next]'); await sleep(450);
    // the break and the work week: one screen, two taps, then it moves on by itself
    if (!(await p2.$('[data-brk]')) || !(await p2.$('[data-week]'))) throw new Error('no break / work week question');
    if (await p2.$('.step-rules input')) throw new Error('the break / work week screen has a field to type in');
    await p2.click('[data-brk="no"]'); await sleep(200);
    if (await p2.$('[data-travel]')) throw new Error('moved on after one answer of two');
    await p2.click('[data-week="6"]'); await sleep(800);
    if (!(await p2.$('[data-travel]'))) throw new Error('two answers did not move on to travel');
    await p2.click('[data-travel="yes"]'); await sleep(300);
    if (!(await e2(() => document.getElementById('ob-travel').placeholder === '16'))) throw new Error('travel suggestion is not 16');
    if (!(await e2(() => document.getElementById('ob-live-travel').textContent.includes('240')))) throw new Error('no travel preview');
    await p2.click('[data-next]'); await sleep(450);
    // the city: the place picker (search, then the first result), and the wizard moves on by itself
    await p2.click('[data-pick-city]'); await sleep(900);
    if (!(await p2.$('.sheet.show.pp-sheet'))) throw new Error('the place picker did not open');
    await p2.type('.sheet.show .pp-q', 'חיפה'); await sleep(300);
    await p2.click('.sheet.show .pp-res .pp-row'); await sleep(1600);
    if (await p2.$('.sheet.show.pp-sheet')) throw new Error('the place picker did not close');
    await p2.click('[data-start="months"]'); await sleep(900);
    if (!(await p2.$('.ob-google'))) throw new Error('no "save with Google" on the last step');
    const blocked = await e2(HIT); if (blocked.length) throw new Error('covered buttons: ' + blocked.join(' | '));
    await shot('ob-done');
  });
  // the full walk (5 widths, light and dark, he/en/ar, the website): node tests/e2e/edge-boxes.js docs
  await step('no edge boxes: the bar under the last question spans the screen, side to side', async () => {
    for (const y of [0, 1e5]) {
      await e2((t) => scrollTo(0, t), y); await sleep(150);
      const bad = await require('./edge-boxes.js').check(p2, 'last question');
      if (bad.length) throw new Error(bad.map((b) => `${b.name} ${b.side} edge at ${b.edge}px (column ${b.column.join('-')}): ${b.why}`).join(' | '));
    }
    await e2(() => scrollTo(0, 0));
  });
  await step('new user: save with Google signs in and opens the app', async () => {
    await p2.click('.ob-google'); await sleep(1500);
    const st = await e2(() => ({ signIn: window.__signIn, connected: window.__connected, onboarded: Store.S.settings.onboarded, blocking: App.blocking, roles: App.roles().map((r) => r.name + ':' + Engine.roleRate(r, U.todayKey())), birth: Store.S.settings.birthDate, city: Store.S.settings.rest.city, travel: Store.S.employers[0].travelPerDay, cp: Store.S.settings.tax.creditPoints, name: Store.S.settings.userName, start: Store.S.settings.startDate, hero: !!document.querySelector('.home-hero'), brkPaid: Store.S.employers[0].defaultBreakPaid, otLaw: Store.S.employers[0].otLaw, week: Store.S.settings.leave.workWeek }));
    if (st.brkPaid !== false || st.otLaw !== true || st.week !== 6) throw new Error('break / work week not saved ' + JSON.stringify(st));
    if (st.signIn !== 1 || st.connected !== 'newUser0123456789abcdef') throw new Error('sign-in not done ' + JSON.stringify(st));
    if (!st.onboarded || st.blocking || !st.hero) throw new Error('not in the app ' + JSON.stringify(st));
    if (st.roles.join() !== 'מלצרות:50' || !st.birth || st.city !== 'חיפה' || st.travel !== 16 || st.cp !== 2.75 || st.name !== 'נועה' || !st.start) throw new Error('answers not saved ' + JSON.stringify(st));
    await shot('ob-home');
  });
  await step('new user: the statistics question first (switch on in Israel), then a short tour, then the first-steps card', async () => {
    // a new account is asked once, right after the setup (views-home.js App.statsAsk); the tour waits for the answer
    await p2.waitForSelector('.sheet.stats-ask.show', { timeout: 6000 });
    if (await p2.$('.coach')) throw new Error('the tour came under the statistics question');
    await sleep(400);
    // the switch turned off first: a "no" (a "yes" here would send a record to the real cloud, which this test has not)
    const on = await e2(() => document.querySelector('.sheet.stats-ask [data-ask-on]').checked);
    if (on !== (await e2(() => App.statsAskOn()))) throw new Error('the switch does not start as the time zone says');
    if (on) { await p2.click('.sheet.stats-ask .sa-switch'); await sleep(250); }
    await p2.click('.sheet.stats-ask [data-ask-ok]');
    await p2.waitForSelector('.coach', { timeout: 4000 });
    const ans = await e2(() => ({ asked: Store.S.settings.statsAsked, share: Store.S.settings.shareStats }));
    if (!ans.asked || ans.share !== false) throw new Error('statistics answer: ' + JSON.stringify(ans));
    for (let i = 0; i < 5 && (await p2.$('.coach')); i++) { await p2.click('.coach-tip'); await sleep(350); }
    await sleep(400);
    if (await p2.$('.coach')) throw new Error('tour did not close');
    if (!(await p2.$('.card.guide'))) throw new Error('no first-steps card');
    const blocked = await e2(HIT); if (blocked.length) throw new Error('covered buttons: ' + blocked.join(' | '));
  });
  await N.ctx.close();
  await step('new user who skips every question gets the usual answers', async () => {
    const M = await newUserPage();
    await M.p.click('[data-next]'); await sleep(400);
    for (let i = 0; i < 7; i++) { await M.p.click('[data-skip]'); await sleep(350); }
    if (!(await M.p.$('.ob-google'))) throw new Error('skipping did not reach the end');
    await M.p.click('.ob-google'); await sleep(1400);
    const st = await M.e(() => ({ roles: App.roles().map((r) => r.name + ':' + Engine.roleRate(r, U.todayKey())), travel: Store.S.employers[0].travelPerDay, city: Store.S.settings.rest.city, birth: Store.S.settings.birthDate, start: Store.S.settings.startDate, onboarded: Store.S.settings.onboarded, brkPaid: Store.S.employers[0].defaultBreakPaid, otLaw: Store.S.employers[0].otLaw, week: Store.S.settings.leave.workWeek }));
    await M.ctx.close();
    if (st.roles.join() !== 'העבודה שלי:35.4' || st.travel !== 16 || st.city !== 'תל אביב-יפו' || st.birth !== null || st.start !== null || !st.onboarded) throw new Error('defaults: ' + JSON.stringify(st));
    // a skipped break question is "not sure": unpaid; overtime by the law is on for everyone since 1.40.0 (e0a66ea),
    // with a five-day week
    if (st.brkPaid !== false || st.otLaw !== true || st.week !== 5) throw new Error('break / work week defaults: ' + JSON.stringify(st));
  });
  await step('Google popup blocked: a clear message and a second try works', async () => {
    const M = await newUserPage();
    await M.e(() => { let n = 0; Object.defineProperty(window.Cloud, 'signIn', { configurable: true, get: () => () => (++n === 1 ? Promise.reject(Object.assign(new Error('blocked'), { code: 'auth/popup-blocked' })) : Promise.resolve({ uid: 'u9', email: 'x@example.com' })) }); });
    await M.p.click('[data-next]'); await sleep(400);
    for (let i = 0; i < 7; i++) { await M.p.click('[data-skip]'); await sleep(350); }
    await M.p.click('.ob-google'); await sleep(600);
    const msg = await M.e(() => (document.querySelector('.ob-done .banner') || {}).textContent || '');
    const redirect = !!(await M.p.$('[data-redirect]'));
    await M.p.click('.ob-google'); await sleep(1200);
    const inApp = await M.e(() => !App.blocking && !!document.querySelector('.home-hero'));
    await M.ctx.close();
    if (!msg.includes('חסם')) throw new Error('message: ' + msg);
    if (!redirect) throw new Error('no other way offered');
    if (!inApp) throw new Error('second try did not get in');
  });
  // 2 Nov 2026 (the user): a guest (no account, data on this phone only) and an email + password, not only Google
  const tapText = (M, t) => M.e((t) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === t); if (!b) return false; b.click(); return true; }, t);
  await step('new user as a guest: a warning first, the app opens, still a guest after a reload, Settings offers to save', async () => {
    const M = await newUserPage();
    await M.p.click('[data-next]'); await sleep(400);
    for (let i = 0; i < 7; i++) { await M.p.click('[data-skip]'); await sleep(350); }
    const both = !!(await M.p.$('[data-guest]')) && !!(await M.p.$('[data-email-pass]'));
    await M.p.click('[data-guest]'); await sleep(500);
    const warned = await M.e(() => document.body.innerText.includes('נשמר רק בטלפון הזה'));
    const tapped = await tapText(M, 'להמשיך כאורח'); await sleep(1600);
    const st = await M.e(() => ({ guest: Store.S.meta.guest, blocking: App.blocking, hero: !!document.querySelector('.home-hero'), signIn: window.__signIn || 0, onboarded: Store.S.settings.onboarded }));
    // opened again with sign-in set up: this test server leaves it out of a page asked for without ?cloud=1, and the
    // offline copy holds such a page (its worker fetched index.html plain), so the copy goes first
    await M.e(() => Promise.all([navigator.serviceWorker.getRegistrations().then((rs) => Promise.all(rs.map((r) => r.unregister()))), caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k))))]));
    await M.p.goto(`http://localhost:${PORT}/?cloud=1`, { waitUntil: 'load' });
    await M.p.waitForFunction(() => window.App && App.tab && (!document.getElementById('intro') || document.querySelector('#intro.q-on')), { timeout: 15000 });
    await M.e(() => { if (window.Intro && Intro.enter && document.getElementById('intro')) Intro.enter(null); }); await sleep(1500);
    const after = await M.e(() => ({ blocking: App.blocking, hero: !!document.querySelector('.home-hero'), login: !!document.querySelector('.wizard.login'), cloud: !!window.FIREBASE_CONFIG, guest: !!Store.S.meta.guest, local: !!App.localOnly, card: App.accountSection() }));
    await M.ctx.close();
    if (!both) throw new Error('the last step has no guest or email-and-password button');
    if (!warned || !tapped) throw new Error('no warning that the data stays on this phone');
    if (!st.guest || st.blocking || !st.hero || st.signIn || !st.onboarded) throw new Error('not in the app as a guest: ' + JSON.stringify(st));
    if (!after.cloud || !after.guest || !after.local || after.blocking || !after.hero || after.login) throw new Error('after a reload: ' + JSON.stringify({ cloud: after.cloud, guest: after.guest, local: after.local, blocking: after.blocking, hero: after.hero, login: after.login }));
    if (!/כאורח/.test(after.card) || !/data-login/.test(after.card)) throw new Error('Settings does not offer to save the guest data');
  });
  await step('new user with an email and a password: a short password is refused, then a new account opens the app', async () => {
    const M = await newUserPage();
    await M.e(() => { Object.defineProperty(window.Cloud, 'signInEmail', { configurable: true, get: () => (email, pass, create) => { window.__email = [email, pass.length, create]; return Promise.resolve({ uid: 'mailUser0123456789abcd', email }); } }); });
    await M.p.click('[data-next]'); await sleep(400);
    for (let i = 0; i < 7; i++) { await M.p.click('[data-skip]'); await sleep(350); }
    await M.p.click('[data-email-pass]');
    await M.p.waitForSelector('input[name=password]', { timeout: 4000 });
    await M.p.type('input[name=email]', 'noa@example.com'); await M.p.type('input[name=password]', 'abc');
    await tapText(M, 'יצירת חשבון'); await sleep(600);
    const short = await M.e(() => document.body.innerText.includes('קצרה מדי'));
    await M.p.waitForSelector('input[name=password]', { timeout: 4000 });
    await M.p.type('input[name=password]', 'a-long-password');
    await tapText(M, 'יצירת חשבון'); await sleep(1600);
    const st = await M.e(() => ({ email: window.__email, connected: window.__connected, blocking: App.blocking, hero: !!document.querySelector('.home-hero'), guest: !!Store.S.meta.guest }));
    await M.ctx.close();
    if (!short) throw new Error('a 3-letter password was not refused with a message');
    if (!st.email || st.email[0] !== 'noa@example.com' || st.email[1] !== 15 || st.email[2] !== true) throw new Error('signInEmail: ' + JSON.stringify(st.email));
    if (st.connected !== 'mailUser0123456789abcd' || st.blocking || !st.hero || st.guest) throw new Error('not signed in: ' + JSON.stringify(st));
  });
  await step('nothing moved as an SVG element on any screen (on the phone those stop when the page is busy: no compositor runs them)', async () => {
    const seen = svgSeen();
    if (seen.length) throw new Error(seen.join(', '));
  });

  await step('the questions keep working when the phone storage fails', async () => {
    const M = await newUserPage();
    // every IndexedDB write from now on fails, like the iPhone "Indexed Database server lost" error
    await M.e(() => { const orig = IDBDatabase.prototype.transaction; IDBDatabase.prototype.transaction = function (s, m) { if (m === 'readwrite') throw new DOMException('Connection to Indexed Database server lost', 'UnknownError'); return orig.call(this, s, m); }; });
    await M.p.click('[data-next]'); await sleep(450);
    const moved = await M.e(() => !!document.getElementById('ob-name'));
    for (let i = 0; i < 7; i++) { await M.p.click('[data-skip]'); await sleep(350); }
    await M.p.click('.ob-google'); await sleep(2500);
    const st = await M.e(() => ({ blocking: App.blocking, hero: !!document.querySelector('.home-hero'), onboarded: Store.S.settings.onboarded, banner: (document.querySelector('.banner') || {}).textContent || '' }));
    await M.ctx.close();
    if (!moved) throw new Error('the first button did nothing');
    if (st.blocking || !st.hero || !st.onboarded) throw new Error('stuck: ' + JSON.stringify(st));
  });

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} steps passed`);
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(results, null, 1));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
