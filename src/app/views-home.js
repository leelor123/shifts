/* ============================================================
 * views-home.js — home dashboard + shared shift list items.
 * ============================================================ */
(function (root) {
  'use strict';
  const { U, Engine, Store, UI, App, HebCal } = root;
  const S = Store.S;
  const { icon, esc, money } = UI;

  /* ---------------- shared fragments ---------------- */
  App.restTag = (r) => (r.restHours > 0.01 ? `<span class="tag rest">${icon('candle')}${esc(r.restLabels[0] || 'שבת/חג')}</span>` : '');
  App.ovTag = (r) => (r.overridden || r.dayRuleHit ? `<span class="tag override" title="עקיפה ידנית">${icon('hand')}ידני</span>` : '');
  /** A shift's amount as the lists show it: with its travel pay, or without (the "travel" switch). */
  App.shiftAmount = (r) => (S.settings.withTravel === false ? r.total - ((r.travel && r.travel.amount) || 0) : r.total);
  /** Does this person get travel pay at all? (only then is there a switch for it) */
  App.hasTravel = () => { for (const r of App.model.results.values()) if (r.travel && r.travel.amount > 0) return true; return false; };
  /** The "travel" switch over a list of shifts. */
  App.travelSwitch = () => {
    if (!App.hasTravel()) return '';
    const on = S.settings.withTravel !== false;
    return `<button class="tr-toggle ${on ? 'on' : ''}" role="switch" aria-checked="${on}" aria-label="הסכומים כוללים נסיעות" data-act="travel-toggle"><span class="tr-l">${icon('bus', 's')}נסיעות</span><span class="tr-sw" aria-hidden="true"><i></i></span></button>`;
  };
  let travelTimer = 0;
  App.actions['travel-toggle'] = (el) => {
    // the knob slides at once (every switch on the screen); the amounts follow when it has arrived
    const on = !el.classList.contains('on');
    document.querySelectorAll('.tr-toggle').forEach((b) => { b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
    clearTimeout(travelTimer);
    travelTimer = setTimeout(() => {
      const before = shownAmounts();
      Store.setSettings((s) => { s.withTravel = on; }).then(() => rollAmounts(before)).catch(() => {});
    }, 190);
  };
  /* The amounts follow the switch: each one (every shift, the list's total, each month's total - marked with
   * data-tr) rolls from what it showed to its new value, tinted green on the way up (the travel pay comes
   * back) and amber on the way down. The screen is redrawn by the save, so the values shown just before are
   * kept by their keys; a roll still running when the switch is flipped again starts from where it got to. */
  function shownAmounts() {
    const m = new Map();
    document.querySelectorAll('#view [data-tr]').forEach((x) => { const v = root.Fx.shownNumber(x); if (v != null) m.set(x.dataset.tr, v); });
    return m;
  }
  function rollAmounts(before) {
    if (!before.size || !root.Fx) return;
    document.querySelectorAll('#view [data-tr]').forEach((x) => {
      const from = before.get(x.dataset.tr), to = root.Fx.shownNumber(x);
      if (from == null || to == null || from === to) return;
      x.classList.add(to > from ? 'tr-up' : 'tr-down');
      root.Fx.tween(x, from, 600);
    });
  }
  App.shiftItem = function (r, opts) {
    opts = opts || {};
    const sh = App.shift(r.id);
    if (!sh) return '';
    const roles = [...new Set(r.segments.map((s) => s.roleId))];
    const role = App.role(roles[0]);
    const title = roles.map(App.roleName).join(' → ');
    const date = opts.noDate ? '' : U.fmtDate(r.dateKey, 'short') + ' · ' + (U.LANG === 'he' ? U.DAYS : U.DAYS_SHORT)[U.dow(r.dateKey)] + ' · '; // ("Thu" in English: the Hebrew name is already short)
    const planned = r.status === 'planned' ? (r.end <= Date.now() ? '<span class="tag warn">ממתינה לאישור</span>' : '<span class="tag planned">מתוכננת</span>') : '';
    const emp = App.multiEmp() ? ' · ' + esc(App.employer(r.employerId).name) : '';
    return `<button class="item" data-act="shift-open" data-id="${esc(r.id)}">
      <span class="role-bar" style="background:${role ? role.color : '#999'}"></span>
      <span class="body"><span class="t shift-title"><span class="tt">${esc(date)}${esc(title)}</span>${App.restTag(r)}${App.ovTag(r)}${planned}</span>
      <span class="s"><span class="num">\u2066${U.epochHM(r.start)}\u2060–\u2060${U.epochHM(r.rawEnd)}\u2069</span> · ${U.hm(r.paidMin)} ש׳${emp}${sh.note ? ' · ' + esc(sh.note) : ''}</span></span>
      <span class="trail"><span class="a" data-tr="s:${r.id}">${money(App.shiftAmount(r), 0)}</span></span></button>`;
  };
  App.entryItem = function (e) {
    const v = App.model.entryVals.get(e.id) || { amount: 0, label: '' };
    const map = { vacation: ['beach', 'יום חופשה'], sick: ['thermo', 'יום מחלה'], adjustment: [e.type === 'deduction' ? 'minus' : 'gift', v.label] };
    const [ic, label] = map[e.kind] || ['info', ''];
    const sub = e.kind === 'sick' && v.dayIndex ? `יום ${v.dayIndex} · ${v.pct}%` : e.note || '';
    const sign = e.kind === 'adjustment' && e.type === 'deduction' ? '−' : '';
    return `<button class="item" data-act="entry-open" data-id="${e.id}"><span class="lead" style="background:var(--surface-3)">${icon(ic)}</span>
      <span class="body"><span class="t">${U.fmtDate(e.date, 'short')} · ${esc(label)} ${e.status === 'planned' ? '<span class="tag planned">מתוכנן</span>' : ''}</span><span class="s">${esc(sub)}</span></span>
      <span class="trail"><span class="a">${sign}${money(v.amount, 0)}</span></span></button>`;
  };
  App.severityIcon = { info: 'info', warn: 'alert', critical: 'alert', good: 'okc' };
  // a severity goes into a class name: one of the known four only (store.js checks too)
  const sev = (s) => (App.severityIcon[s] ? s : 'info');
  App.insightRow = (a, opts) => `<div class="insight sev-${sev(a.severity)}${opts && opts.notif ? 'notif' + (a.read ? '' : ' unread') : ''}" ${a.id ? `data-nid="${esc(a.id)}"` : ''}>
    <span class="ic">${icon(App.severityIcon[a.severity] || 'bulb', 's')}</span>
    <div style="flex:1;min-width:0"><div class="t">${esc(a.title)}</div><div class="b">${esc(a.body)}</div>${a.explain ? `<div class="x">${icon('info', 's')} ${esc(a.explain)}</div>` : ''}${opts && opts.notif ? `<div class="when">${UI.timeAgo(a.createdAt)}</div>` : ''}</div></div>`;

  function greeting() {
    const h = new Date().getHours();
    return h < 5 ? 'לילה טוב' : h < 12 ? 'בוקר טוב' : h < 17 ? 'צהריים טובים' : h < 21 ? 'ערב טוב' : 'לילה טוב';
  }
  /** the holiday's look on home (holiday.js), or null */
  const holLook = () => { const L = root.HolLook && root.HolLook.get(); return L && !L.none ? L : null; };
  /** the sticker on the main button's corner (a festival only) */
  const sticker = () => { const L = holLook(); return L && root.HolArt ? root.HolArt.sticker(L) : ''; };

  /* ---------------- home: one number, one action, one highlight ----------------
   * The home screen answers three questions at a glance: how much have I earned this month,
   * what do I do now (start / stop a shift), and is there anything I should know (one line).
   * Everything else is one tap away: the number opens the summary, the line opens insights,
   * the + button holds every kind of entry (and payslips), the ✨ opens the assistant. */

  /* ---------------- the moments of a shift ----------------
   * Starting one: a power-up sound, sparks and two shock rings from the button, and the timer card springs
   * in. A break: a soft falling sound (a rising one coming back), the clock breathes, the dot turns amber.
   * Ending one: a cash register's "ka-ching", a fountain of coins from the button, and the start button
   * springs back. The sparks are on one layer over the whole screen, made once and kept (gamefx.js). A card's
   * entrance is drawn once, by the first redraw after the start (or the end): a later redraw (the insights a
   * moment after every save) must not play it again - the card would pop in twice. */
  const ENTER_MS = 1200;
  // the rings start at the button's edge (r0): from its centre they began as a solid dot, a frame that looked like a blink
  App.shiftMoment = function (kind, at) {
    const F = root.Fx;
    if (!F) return;
    // a memorial day (holiday.js): no sparks, rings or festive sounds; the touch says it was heard
    if (root.HolLook && root.HolLook.calm()) { F.haptic(12); return; }
    const fx = root.GameFx ? root.GameFx.screen() : null;
    const [x, y] = at || [root.innerWidth / 2, root.innerHeight * 0.42];
    if (kind === 'start') {
      F.play('shiftStart'); F.haptic([12, 40, 24]);
      if (fx) {
        fx.burst(x, y, { palette: 'good', n: 36, kinds: ['spark', 'star', 'confetti'], speed: [180, 540] });
        fx.ring(x, y, { r0: 26, color: '#21d47f', r1: 170, width: 8 });
        setTimeout(() => fx.ring(x, y, { r0: 26, color: '#ffd84d', r1: 120, width: 5 }), 130);
      }
    } else if (kind === 'stop') {
      F.play('cash'); setTimeout(() => F.play('success'), 280); F.haptic([10, 40, 10, 40, 20]);
      if (fx) {
        fx.burst(x, y, { palette: 'gold', n: 50, kinds: ['coin', 'star', 'confetti', 'coin'], speed: [260, 700], up: 240 });
        fx.ring(x, y, { r0: 26, color: '#ffd84d', r1: 180, width: 9 });
      }
    } else if (kind === 'pause' || kind === 'resume') {
      F.play(kind); F.haptic(10);
      if (fx) fx.ring(x, y, { r0: 26, color: kind === 'pause' ? '#ffb524' : '#21d47f', r1: 64, width: 5 });
    }
  };
  /** The centre of the element that was tapped (screen coordinates), for the sparks to start there. */
  const tapped = (el) => { if (!el || !el.getBoundingClientRect) return null; const r = el.getBoundingClientRect(); return r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; };
  // true once, for the first redraw after the moment (and only soon after it)
  const once = (k) => { const t = App[k]; App[k] = 0; return !!t && Date.now() - t < ENTER_MS; };

  /* ---------------- "did you forget to end it?" on the running shift ---------------- */
  // the likely end ready to tap: the planned end, or the usual length of this person's shifts (App.overdue)
  const overdueBlock = () => (App.youthLine ? App.youthLine() : '') + overdueQuestion(); // with the youth law's line (youth-guard.js)
  function overdueQuestion() {
    const od = App.overdue && App.overdue();
    if (!od) return '';
    const k = U.epochKey(od.end);
    const when = U.epochHM(od.end) + (k === U.todayKey() ? '' : k === U.addDays(U.todayKey(), -1) ? ' אתמול' : ' · ' + U.fmtDate(k, 'short'));
    const why = od.why === 'planned' ? `המשמרת הייתה אמורה להסתיים ב-${U.epochHM(od.end)}` : `בדרך כלל המשמרות שלך נמשכות כ-${U.hm(Math.round(od.usual / 60000))} שעות`;
    return `<div class="tc-overdue" role="status"><div class="tc-od-t">${icon('clock', 's')}<span><b>שכחת לסיים את המשמרת?</b><small>${esc(why)}</small></span></div>
      <div class="tc-od-a"><button class="btn sm tc-od-end" data-act="timer-stop-at" data-at="${od.end}">סיום ב-${esc(when)}</button><button class="btn text sm" data-act="timer-still">עדיין בעבודה</button></div></div>`;
  }

  /* ---------------- action: start, or the running shift ---------------- */
  function actionBlock() {
    const a = S.activeShift;
    if (a) {
      const role = App.role(App.currentRole());
      const onBreak = App.onBreak();
      const others = App.roles(a.employerId).filter((r) => r.id !== App.currentRole());
      return `<div class="card timer-card running${onBreak ? ' on-break' : ''}${once('justStarted') ? ' tc-enter' : ''}">
        <div class="tc-head"><span class="pulse" style="${App.phase()}"></span>${onBreak ? 'בהפסקה' : 'משמרת פעילה'}${role ? ' · ' + esc(role.name) : ''}<span class="spacer"></span><span class="tiny">מ-${U.epochHM(a.start)}</span></div>
        <div class="clock" data-clock="net">0:00:00</div>
        <div class="meta">עד עכשיו <b data-live-pay></b>${(a.breaks || []).length ? ' · הפסקות לא נספרות' : ''}</div>
        ${overdueBlock()}
        <div class="tc-actions">
          <button class="btn big" data-act="timer-stop">${icon('stop') + sticker()} סיים משמרת</button>
          <button class="icon-btn tonal lg" data-act="timer-break" aria-label="${onBreak ? 'חזור מהפסקה' : 'הפסקה'}">${icon(onBreak ? 'play' : 'coffee')}</button>
          ${others.length ? `<button class="icon-btn tonal lg" data-act="timer-switch" aria-label="החלף תפקיד">${icon('swap')}</button>` : ''}
        </div></div>`;
    }
    const roles = App.roles();
    const sel = S.meta.lastRole && App.role(S.meta.lastRole) ? S.meta.lastRole : roles[0] && roles[0].id;
    const role = App.role(sel);
    return `<div class="home-action${once('justStopped') ? ' ha-enter' : ''}">
      <button class="btn big start" data-act="timer-start" data-role="${sel || ''}">${icon('play') + sticker()} התחל משמרת</button>
      ${roles.length > 1 && role ? `<button class="role-chip" data-act="choose-role" aria-label="בחר תפקיד">${UI.roleMini(role)}<span class="rc-n">${esc(role.name)}</span><span class="chev">${icon('left', 's')}</span></button>` : ''}
    </div>`;
  }

  /* ---------------- payday ---------------- */
  function paydayCard() {
    const emp = S.employers[0];
    const today = U.todayKey();
    const P = Engine.periodOf(today, emp);
    const due = [Engine.periodOf(U.addDays(P.from, -1), emp), P].find((x) => x.payDate === today);
    if (!due) return '';
    const sum = Engine.periodSummary(App.model, due.key, emp.id);
    if (!(sum.gross > 0)) return '';
    App.celebrateOnce('payday-' + today, () => root.Fx.celebrate('money'));
    // the payslip already in (here or on another phone): the card no longer asks for it, it opens its check
    const slip = root.Insights.slipFor(S.payslips, due.key, emp);
    const amounts = `לפי המשמרות שרשמת, על ${esc(due.label)} צפויים <span class="money-glue">כ-<b>${money(sum.net.net, 0)}</b></span> ${sum.net.minor ? '' : 'נטו '}<span class="money-glue">(${money(sum.gross, 0)} ברוטו)</span>.`;
    if (slip) {
      return `<div class="card payday"><div class="pd-title"><span class="pd-emoji" aria-hidden="true">💸</span> היום יום משכורת!</div>
      <div class="pd-text">${amounts} התלוש כבר שמור אצלך.</div>
      <div class="pd-acts"><button class="btn quiet" data-act="payslip-open" data-id="${esc(slip.id)}">${icon('file', 's')} לבדיקת התלוש</button></div></div>`;
    }
    return `<div class="card payday"><div class="pd-title"><span class="pd-emoji" aria-hidden="true">💸</span> היום יום משכורת!</div>
      <div class="pd-text">${amounts} כשהתלוש מגיע, כדאי לבדוק שהוא תואם.</div>
      <div class="pd-acts"><button class="btn go" data-act="payslip-new">${icon('file', 's')} בדיקת תלוש</button><button class="btn quiet" data-act="hours-check">${icon('table', 's')} בדיקת דוח נוכחות</button></div></div>`;
  }

  /* ---------------- the month, in one number ---------------- */
  function hero() {
    const emp = S.employers[0];
    const P = Engine.periodOf(U.todayKey(), emp);
    const sum = Engine.periodSummary(App.model, P.key, emp.id);
    const proj = App.insights && App.insights.projection;
    const goal = +S.settings.goal.amount || 0;
    const goalNet = S.settings.goal.type === 'net';
    const curVal = goalNet ? sum.net.net : sum.gross;
    const pct = goal ? Math.min(100, (curVal / goal) * 100) : 0;
    if (goal && pct >= 100) App.celebrateOnce('goal-' + P.key, () => { root.Fx.celebrate('money'); UI.toast('הגעת ליעד החודשי! 🎯'); });
    const fc = proj && proj.forecast != null ? proj.forecast : null; // what was earned + the planned shifts + the pace after them
    const netShare = sum.gross ? sum.net.net / sum.gross : 0.85;
    const projPct = goal && fc ? Math.min(100, ((goalNet ? fc * netShare : fc) / goal) * 100) : 0;
    const fcNote = proj && proj.plannedCount ? ` <span class="hh-fc-n">(כולל ${proj.plannedCount} מתוכננות)</span>` : '';
    const periodName = emp.periodStartDay > 1 ? 'תקופת השכר' : esc(P.label);
    // the whole card opens the summary on a tap; keyboards and screen readers get a real button for it
    // (the card itself holds the "what is gross?" buttons, so it can't be one)
    const P2 = root.Plus;
    // the big number: gross, or the net estimate if the user chose it (settings › appearance › home screen)
    const bigNet = (S.settings.home || {}).big === 'net';
    // the forecast in the kind it stands next to: a net goal, or a net big number
    const fcShown = (net) => (net ? fc * netShare : fc);
    const grossT = UI.term ? UI.term('gross', 'ברוטו') : 'ברוטו';
    // an estimate for everyone: a minor may pay a little income tax too, so the net is not promised to equal the gross
    const netT = UI.term ? UI.term('net', 'נטו משוער') : 'נטו משוער';
    return `<section class="home-hero" data-act="go-summary"><button class="vh" data-act="go-summary">פירוט ${periodName}</button>
      ${P2 && P2.visible() ? `<button class="hh-skin" data-act="plus-design" aria-label="עיצוב כרטיס השכר">${icon('palette', 's')}</button>` : ''}
      <button class="hh-eye ${S.settings.hideMoney ? 'off' : ''}" data-act="toggle-money" aria-label="${S.settings.hideMoney ? 'הצגת הסכומים' : 'הסתרת הסכומים'}" aria-pressed="${!!S.settings.hideMoney}">${icon('eye', 's')}</button>
      <span class="hh-dial" aria-hidden="true" style="${App.phase()}"></span>
      <div class="hh-label">${bigNet ? netT : grossT} ${emp.periodStartDay > 1 ? 'בתקופת השכר' : 'ב' + periodName} עד עכשיו</div>
      <div class="hero-num">${money(bigNet ? sum.net.net : sum.gross, 0)}</div>
      ${soFarLine(bigNet, netShare, emp)}
      <div class="hh-stats"><span><b>${money(bigNet ? sum.gross : sum.net.net, 0)}</b><small>${bigNet ? grossT : netT}</small></span><span><b class="num">${U.hm(sum.hours * 60)}</b><small>שעות</small></span><span><b>${sum.shifts}</b><small>${sum.shifts === 1 ? 'משמרת' : 'משמרות'}</small></span></div>
      ${goal ? `<div class="hh-goal"><div class="progress thin"><b style="width:${projPct}%"></b><i style="width:${pct}%"></i></div>
        <div class="hh-goal-l">${U.num(pct, 0)}% מיעד ${money(goal, 0)}${fc ? ` · צפי ${money(fcShown(goalNet), 0)}${fcNote}` : ''}</div></div>`
        : (fc ? `<div class="hh-goal-l">${emp.periodStartDay > 1 ? 'צפי לסוף התקופה' : 'צפי לסוף החודש'}: ${money(fcShown(bigNet), 0)}${fcNote}</div>` : '')}
    </section>`;
  }

  // the period so far against the one before by the same day ("+420 ₪ from this time last month"), in the big number's kind
  function soFarLine(bigNet, netShare, emp) {
    const sf = root.Insights.soFarOf(App.model, emp, U.todayKey());
    if (!sf || Math.abs(sf.diff) < 1) return '';
    const d = bigNet ? sf.diff * netShare : sf.diff;
    const then = emp.periodStartDay > 1 ? 'מאותו זמן בתקופה הקודמת' : 'מאותו זמן בחודש שעבר';
    return `<div class="hh-cmp ${d > 0 ? 'up' : 'down'}">${d > 0 ? 'יותר ב-' : 'פחות ב-'}${money(Math.abs(d), 0)} ${then}</div>`;
  }

  App.homeHero = hero; // the "try it on your card" preview (plus.js)

  /* ---------------- one line worth knowing (opens everything else) ---------------- */
  function highlight() {
    const now = Date.now();
    const sevOrder = { critical: 0, warn: 1, good: 2, info: 3 };
    const unread = S.notifications.filter((n) => !n.read && n.cat !== 'summary').sort((a, b) => (sevOrder[a.severity] - sevOrder[b.severity]) || b.createdAt - a.createdAt);
    const urgent = unread.filter((n) => n.severity === 'critical' || n.severity === 'warn');
    const next = [...App.model.results.values()].filter((r) => r.status === 'planned' && r.start > now && r.start - now < 36 * 3600000).sort((a, b) => a.start - b.start)[0];
    const weekly = S.notifications.filter((n) => n.type === 'weekly' && !n.read && now - n.createdAt < 4 * U.DAY).sort((a, b) => b.createdAt - a.createdAt)[0];
    const live = App.insights ? App.insights.live.slice().sort((a, b) => b.priority - a.priority) : [];
    let item = null, pay = null;
    const soon = !S.activeShift && [...App.model.results.values()].filter((r) => r.status === 'planned' && r.start > now - 60 * 60000 && r.start < now + 30 * 60000).sort((a, b) => a.start - b.start)[0];
    if (soon) item = { act: 'start-planned', id: soon.id, ic: 'play', cls: 'go', t: `התחל את המשמרת של ${U.epochHM(soon.start)}` };
    else if (urgent[0]) item = { act: 'insights', ic: 'alert', cls: 'sev-' + sev(urgent[0].severity), t: urgent[0].title };
    else if (next) item = { act: 'shift-open', id: next.id, ic: 'calendar', cls: '', t: `משמרת ${U.epochKey(next.start) === U.todayKey() ? 'היום' : 'מחר'} ב-${U.epochHM(next.start)} · ${App.roleName(next.segments[0].roleId)}` };
    else if (weekly) item = { act: 'insights', ic: 'sparkle', cls: '', t: 'הסיכום השבועי שלך מוכן' };
    // the week before payday: how many days are left and about how much is coming (before tips and notes)
    else if ((pay = paydaySoon())) item = pay;
    // a likely tax refund opens its own sheet, at its year
    else if (unread[0] && unread[0].type === 'taxrefund') item = { act: 'tax-refund', year: unread[0].data && unread[0].data.year, ic: 'calc', cls: 'sev-good', t: unread[0].title };
    else if (unread[0]) item = { act: 'insights', ic: App.severityIcon[unread[0].severity] || 'bulb', cls: 'sev-' + sev(unread[0].severity), t: unread[0].title };
    else if (live[0]) item = { act: 'insights', ic: 'bulb', cls: '', t: live[0].title };
    if (!item) return '';
    const more = item.cls === 'go' ? 0 : Math.max(0, unread.length - (unread.some((n) => n.title === item.t) ? 1 : 0));
    return `<button class="highlight ${item.cls}" data-act="${item.act}"${item.id ? ` data-id="${esc(item.id)}"` : ''}${item.year ? ` data-year="${esc(item.year)}"` : ''}>
      <span class="hl-ic">${icon(item.ic, 's')}</span><span class="hl-t">${esc(item.t)}</span>${more ? `<span class="hl-more">+${more}</span>` : ''}${icon('left', 's')}</button>`;
  }

  /** The next pay date within a week (of the period that ended, or this one), with its expected net. */
  function paydaySoon() {
    const emp = S.employers[0];
    if (!emp) return null;
    const today = U.todayKey();
    const P = Engine.periodOf(today, emp);
    const next = [Engine.periodOf(U.addDays(P.from, -1), emp), P].find((x) => x.payDate && x.payDate > today);
    if (!next) return null;
    const days = U.diffDays(today, next.payDate);
    if (!(days >= 1 && days <= 7)) return null;
    const sum = Engine.periodSummary(App.model, next.key, emp.id);
    if (!(sum.gross > 0)) return null;
    const when = days === 1 ? 'מחר משכורת' : `עוד ${days} ימים למשכורת`;
    return { act: 'go-summary', ic: 'wallet', cls: 'payday-soon', t: `💸 ${when} · כ-${U.money(sum.net.net, 0)}` }; // short enough for one line on a small phone
  }

  /* ---------------- saving up for something ---------------- */
  function savingCard() {
    const g = S.settings.saving || {};
    const price = +g.price || 0;
    if (!(price > 0) || !g.name) return '';
    const today = U.todayKey();
    const from = g.from && g.from <= today ? g.from : today;
    const sum = Engine.rangeSummary(App.model, from, today);
    const have = Math.max(0, (sum.net && sum.net.net) || 0);
    const pct = Math.min(100, (have / price) * 100);
    const done = have >= price;
    // hours still needed, at the net per hour of the last three months
    const recent = Engine.rangeSummary(App.model, U.addDays(today, -90), today);
    const role = App.roles()[0];
    const perHour = recent.hours > 0 ? recent.net.net / recent.hours : role ? Engine.roleRate(role, today) : 0;
    const hoursLeft = !done && perHour > 0 ? Math.ceil((price - have) / perHour) : null;
    if (done) App.celebrateOnce('saving-' + g.name + '-' + price, () => { root.Fx.celebrate('money'); UI.toast(`יש לך מספיק בשביל ${g.name}! 🎉`); });
    return `<button class="save-card ${done ? 'done' : ''}" data-act="settings-open" data-k="goal" aria-label="יעד חיסכון: ${esc(g.name)}, ${Math.floor(pct)}%">
      <span class="sv-top"><span class="sv-e" aria-hidden="true">${done ? '🎉' : '🎯'}</span><b>${esc(g.name)}</b><span class="sv-pct">${Math.floor(pct)}%</span></span>
      <span class="progress thin"><i style="width:${pct}%"></i></span>
      <span class="sv-sub">${done ? `יש לך מספיק! הרווחת ${money(have, 0)} מאז שהתחלת לחסוך` : `הרווחת ${money(have, 0)} מתוך ${money(price, 0)}${hoursLeft ? ` · עוד כ-${hoursLeft} שעות עבודה` : ''}`}</span></button>`;
  }

  /* ---------------- four big doors to the things people look for ---------------- */
  function shortcuts() {
    const d = (act, ic, label, tint) => `<button class="sc" data-act="${act}">${UI.tile(ic, tint)}<span>${label}</span></button>`;
    return `<div class="shortcuts">${d('shift-new', 'plus', 'משמרת חדשה', 'violet')}${d('rights', 'shield', 'הזכויות שלי', 'mint')}${d('payslip-new', 'receipt', 'בדיקת תלוש', 'amber')}${d('games', 'game', 'משחקים', 'pink')}</div>`;
  }

  function birthdayCard() {
    const b = S.settings.birthDate;
    if (!b || b.slice(5) !== U.todayKey().slice(5)) return '';
    const age = Engine.ageAt(b, U.todayKey());
    App.celebrateOnce('bday-' + U.todayKey(), () => root.Fx.celebrate('big'));
    return `<div class="card bday"><div class="bday-confetti" aria-hidden="true"></div><div class="bday-title">מזל טוב${S.settings.userName ? ', ' + esc(S.settings.userName) : ''}!</div>
      <div>יום הולדת ${age} שמח 🎂 שתהיה שנה של משמרות טובות, בוסים הוגנים ותלושים בלי הפתעות.</div>${age === 18 ? '<div class="small" style="margin-top:6px">מהיום החישוב כולל ניכויי חובה רגילים.</div>' : ''}</div>`;
  }
  /* the slim lines: each one is its own card in the queue below (homeCards) */
  // the phone's storage stopped (at the start or later): what to do about it is one tap away, a backup file (the person
  // taps it: a download only from a tap) and, without an account, the sign-in. It goes once the storage works again.
  function memoryBanner() {
    if (!(Store.isMemoryOnly && Store.isMemoryOnly())) return '';
    const signed = !!(root.Cloud && root.Cloud.user);
    return `<div class="banner slim warn mem-banner">${icon('alert', 's')}<div style="flex:1">${signed ? 'הדפדפן לא שומר נתונים בטלפון כרגע. הכול נשמר בחשבון שלך.' : 'הדפדפן לא שומר נתונים בטלפון. כדאי להתחבר לחשבון כדי לא לאבד אותם.'}
      <div class="mem-acts"><button class="btn text sm" data-act="storage-backup">${icon('download', 's')} שמירת גיבוי</button>${signed ? '' : `<button class="btn text sm" data-act="ios-signin">${icon('cloud', 's')} התחברות</button>`}</div></div></div>`;
  }
  function demoBanner() {
    return S.settings.demo ? `<div class="banner slim">${icon('flask', 's')}<div style="flex:1">מצב הדגמה: נתונים לדוגמה</div><button class="btn text sm" data-act="demo-clear">מחק</button></div>` : '';
  }
  function backupBanner() {
    const B = S.settings.backup;
    const last = Math.max(B.lastBackup || 0);
    if (S.meta.cloudUid || !(S.shifts.length > 5) || !(Date.now() - last > (+S.settings.alerts.backupDays || 30) * U.DAY)) return '';
    return `<div class="banner slim warn">${icon('cloud', 's')}<div style="flex:1">${last ? 'עבר זמן מאז הגיבוי האחרון' : 'עוד לא גיבית'}</div><button class="btn text sm" data-act="backup-now">גבה</button></div>`;
  }
  function overlapBanner() {
    const issues = Engine.dataIssues(App.model).filter((i) => i.type === 'overlap');
    return issues.length ? `<div class="banner slim warn">${icon('alert', 's')}<div style="flex:1">${esc(issues[0].text)}</div><button class="btn text sm" data-act="shift-open" data-id="${issues[0].ids[1]}">בדוק</button></div>` : '';
  }

  /* ---------------- the cards above the shifts: two at most, the most urgent first ----------------
   * Up to 17 blocks could stack on the home screen. The pay card, start/stop, the shifts waiting for a "done" and
   * the recent shifts always show; every other card waits in this queue, and only the first two that have
   * something to say are drawn. A card that did not fit is not lost: it comes back when one above it is answered
   * or gone, or on a later open. Each card's function runs only when its turn comes, so a hidden birthday or
   * payday does not celebrate unseen. The order alone decides (no memory of what was shown): the first screen is
   * drawn with the insights already in (afterLogin), so a card rarely changes places under the user's eyes, and a
   * card that comes back (the iPhone card after its two weeks) takes its place by its rank.
   * The demo line is not a card: a slim note that the numbers are samples, drawn above the queue outside its count. */
  const HOME_CARDS_MAX = 2;
  const HOME_QUEUE = [
    // [key, the card], most urgent first: data warnings, then the user's priorities (6 Nov 2026)
    ['memory', memoryBanner],
    ['backup', backupBanner],
    ['overlap', overlapBanner],
    ['ios', () => iosCard()],
    ['guide', () => (App.guideCard ? App.guideCard() : '')],
    ['payday', () => paydayCard()],
    ['salary', () => (App.salaryCard ? App.salaryCard() : '')],
    ['slipcheck', () => (App.slipNudgeCard ? App.slipNudgeCard() : '')],
    ['wrapped', () => (App.wrappedCard ? App.wrappedCard() : '')],
    ['recap', () => (App.recapCard ? App.recapCard() : '')],
    ['bday', () => birthdayCard()],
    // the Android app's testers: feedback for Google Play, only when no card above it waits (review.js)
    ['tester', (keys) => (App.testerCard ? App.testerCard(keys) : '')],
    // a rating or a share, only in the day after a good moment (review.js)
    ['review', () => (App.reviewCard ? App.reviewCard() : '')],
    ['highlight', () => ((S.settings.home || {}).highlight !== false ? highlight() : '')],
    ['saving', () => savingCard()],
    ['plus', () => (root.Plus ? root.Plus.nudgeCard() : '')],
  ];
  function homeCards() {
    // a Plus trial that ended while the app was open: the card goes back to the regular look. Plus.nudgeCard does this
    // too, but it runs only when the offer gets a place, and the look must change either way
    const P = root.Plus;
    if (P && P.skin && (document.documentElement.dataset.skin || '') !== P.skin()) App.applyTheme();
    const keys = [], html = [];
    for (const [k, fn] of HOME_QUEUE) {
      if (keys.length >= HOME_CARDS_MAX) break;
      if (k === 'plus' && keys.includes('tester')) continue; // one ask on home at a time: no offer beside the testers' card
      const h = fn(keys);
      if (h) { keys.push(k); html.push(h); }
    }
    App.homeCardKeys = keys; // for the tests
    return html.join('');
  }

  /* ---------------- what the pay card's number assumes ----------------
   * One line under the card: the first employer's two rules that move the number most (is the break paid, where
   * overtime starts); a screen reader also hears the travel pay (three parts took two or three lines on a phone).
   * A tap opens settings › calculation rules. It sits outside the card, so the card's height, and the living sky
   * that follows it, do not change. */
  function assumptions() {
    const e = S.employers[0];
    if (!e) return '';
    const th = +e.otThreshold || 8;
    const tr = +e.travelPerDay || 0;
    const parts = [
      String(e.defaultBreakPaid) === 'false' ? 'הפסקה ללא תשלום' : 'הפסקה בתשלום',
      Engine.otByLaw(e) ? 'נוספות לפי החוק' : `נוספות אחרי ${U.num(th, 1)} שעות ביום`,
    ];
    const heard = parts.concat(tr > 0 ? `נסיעות ${U.money(tr, 0)} ליום` : 'בלי נסיעות');
    return `<button class="hh-assume" data-act="calc-rules" aria-label="חוקי החישוב: ${esc(heard.join(', '))}">${icon('settings', 's')}${parts.map((p) => `<span>${esc(p)}</span>`).join('<i aria-hidden="true">·</i>')}</button>`;
  }
  App.actions['calc-rules'] = () => App.sheetsApi.settingsSection('calc');

  /* The living sky at the top of the home screen (the user, 2 Nov night: "more life, it looks a little tired"): the
   * opening's sky (sky.js), for the user's city, hour and weather, from the top of the screen down to the middle of
   * the pay card, which sits on it like a bank card. It is drawn by code after the screen, kept by every redraw
   * (Dom.own: a patch never touches it), and drawn again only when its size changes or ten minutes have passed. */
  App.homeSky = function (v) {
    const host = v && v.querySelector('.home-sky'), Sky = root.Sky;
    if (!host || !Sky) return;
    if (root.Dom) root.Dom.keep(host, ['style', 'data-phase']); // set here, not in the screen's HTML: a redraw keeps them
    const hero = v.querySelector('.home-hero');
    // offsetTop and offsetHeight ignore the cards' entrance transforms
    const h = Math.max(150, Math.round(hero ? hero.offsetTop + hero.offsetHeight * .42 : 190));
    if (host.style.height !== h + 'px') host.style.height = h + 'px';
    const w = host.clientWidth || 390;
    let svg = host.querySelector('.sky');
    if (!svg) {
      svg = document.createElement('div'); // sky.js draws into a div: its moving parts are divs the compositor moves
      svg.setAttribute('class', 'sky'); // drawn in the same frame as the screen: no fade (it played again on every tab switch)
      svg.setAttribute('aria-hidden', 'true');
      const a = host.querySelector('.hs-a');
      a.after(svg);
      if (root.Dom) root.Dom.own(svg, a);
    }
    const HL = root.HolLook, L = HL ? HL.get() : null, look = L && !L.none ? L : null;
    if (HL) { HL.paint(L); HL.placeHome(v); }
    const p = Sky.prefs(), key = [w, Math.round(h / 12), p.place && p.place.name, Sky.weatherNow(p), Sky.isDark && Sky.isDark() ? 'dark' : '', look ? look.sig : ''].join('|');
    if (svg.dataset.key === key && Date.now() - (+svg.dataset.at || 0) < 600000) return;
    try {
      const out = Sky.render(svg, { now: Date.now(), place: p.place, weather: Sky.weatherNow(p), width: w, height: h, hol: look, play: HL ? HL.playing() : 0 });
      host.dataset.phase = out.phase;
      App.skyTop = out.top;
    } catch (e) { console.warn('sky', e); return; }
    svg.dataset.key = key; svg.dataset.at = String(Date.now());
    // the sky follows the pay card's size whenever it changes, in the same frame: a card that settles a moment after the
    // first draw (a longer line in English that fits a frame later) left the sky 8 px too tall until the next redraw, and
    // the eye button's redraw then moved its edge (redraw-guard en, 3 Nov 2026)
    if (hero && 'ResizeObserver' in window && host.__roHero !== hero) {
      if (host.__ro) host.__ro.disconnect();
      host.__roHero = hero;
      host.__ro = new ResizeObserver(() => { if (hero.isConnected && host.isConnected) App.homeSky(v); });
      host.__ro.observe(hero);
    }
    // the status bar follows the sky while it is on the screen (App.statusBar)
    if (!host.__io && 'IntersectionObserver' in window) {
      host.__io = new IntersectionObserver(([e]) => { App.skyInView = e.isIntersecting; App.statusBar(); }, { rootMargin: '-24px 0px 0px 0px' });
      host.__io.observe(host);
    }
    App.statusBar();
  };

  App.views.home = function () {
    if (!S.meta.ms && App.milestones) App.milestones(); // notes where the user is, so the next medal is a real one
    const unread = S.notifications.filter((n) => !n.read && n.cat !== 'summary').length;
    const today = U.todayKey();
    const hd = HebCal.hebrewDate(today);
    // (a holiday's look says the holiday in the greeting: the line under it keeps only the dates, and the room for its
    // picture; "Hanukkah (the first candle the evening before)" took two lines and left none)
    const hol = holLook() ? '' : HebCal.holidaysOn(today).map((h) => h.name).join(', ');
    const results = [...App.model.results.values()];
    const now = Date.now();
    // planned shifts whose time has passed wait for a "done" tap, so they come first
    const pending = results.filter((r) => r.status === 'planned' && r.end <= now).sort((a, b) => b.start - a.start);
    // what the user chose to see here (settings › appearance › home screen)
    const HS = S.settings.home || {};
    const nRecent = HS.recent == null ? 3 : +HS.recent;
    const recent = results.filter((r) => r.status === 'done').sort((a, b) => b.start - a.start).slice(0, 8);
    const name = S.settings.userName ? ', ' + esc(String(S.settings.userName).split(' ')[0]) : '';
    // a holiday's greeting (with the first name on a festival; a memorial day's name alone), and its small picture
    // (the greeting and the name stay two parts of the line: the translated template is the same)
    const L = holLook(), hg = L && L.greet && !L.screen, gA = hg ? esc(L.greet) : greeting(), gB = hg && !L.name ? '' : name;
    const date = U.fmtDate(today, 'wdm');
    return `
      <div class="home-sky" data-key="home-sky" aria-hidden="true"><i class="hs-a"></i></div>
      <div class="home-top"><div class="titles"><h1>${gA}${gB}</h1>
        <div class="sub">${root.Plus && root.Plus.owned() ? '<span class="plus-badge">Plus ✨</span>' : ''}${date}${HS.hebDate !== false ? `${hd.dayStr ? ' · ' + esc(hd.toString().replace(/\s\S+$/, '')) : ''}${hol ? ' · ' + esc(hol) : ''}` : ''}</div></div>
        <span id="sync-dot">${App.syncDot ? App.syncDot() : ''}</span>
        <button class="icon-btn" data-act="support" aria-label="עזרה ותמיכה">${icon('help')}</button>
        <button class="icon-btn" data-act="insights" aria-label="התראות ותובנות">${icon('bell')}${unread ? `<span class="dot-badge">${unread > 9 ? '9+' : unread}</span>` : ''}</button></div>
      ${(L && root.HolArt ? (root.HolArt.hasPerch(L) ? root.HolArt.perch(L) : root.HolArt.home(L)) : '') + hero()}
      ${assumptions()}
      ${actionBlock()}
      ${demoBanner()}
      ${homeCards()}
      ${HS.shortcuts !== false ? shortcuts() : ''}
      ${pendingCard(pending)}
      ${recent.length ? !nRecent ? '' : `<div class="home-list-head"><h2>משמרות אחרונות</h2><span class="spacer"></span>${App.travelSwitch()}<button class="btn text sm" data-act="go-shifts">הכול</button></div>
        <div class="list home-list">${recent.slice(0, nRecent - (pending.length ? 1 : 0)).map((r) => App.shiftItem(r)).join('')}</div>`
        : pending.length ? ''
        : S.meta.guide && !S.meta.guideDone ? '' : `<div class="empty fun">${App.mascot ? App.mascot('sleepy', { size: 92 }) : ''}<h2 class="h3">עוד אין משמרות</h2><div>בתחילת משמרת לוחצים על "התחל משמרת".<br>משמרת שכבר התקיימה מוסיפים בכפתור <b>+</b>.</div></div>`}
    `;
  };

  /** Planned shifts whose time has passed: not in the pay until confirmed, so they ask for it plainly. */
  function pendingCard(pending) {
    if (!pending.length) return '';
    const total = pending.reduce((s, r) => s + (r.wage || 0), 0);
    const row = (r) => `<div class="pd-row"><button class="pd-info" data-act="shift-open" data-id="${r.id}"><b>${U.fmtDate(r.dateKey, 'short')} · ${(U.LANG === 'he' ? U.DAYS : U.DAYS_SHORT)[U.dow(r.dateKey)]}</b><span>${U.span(U.epochHM(r.start), U.epochHM(r.end))} · ${esc(App.roleName(r.segments[0] && r.segments[0].roleId))}</span></button>
      <button class="btn go pd-ok" data-act="mark-done" data-id="${r.id}">${icon('check', 's')} עבדתי · ${money(r.wage, 0)}</button></div>`;
    return `<div class="card pending-card"><div class="pd-head">${icon('alert', 's')}<div><b>${pending.length === 1 ? 'עבדת במשמרת הזאת?' : 'עבדת במשמרות האלה?'}</b><div class="small">משמרת מתוכננת נכנסת לשכר רק אחרי שמאשרים שעבדת בה.</div></div></div>
      ${pending.slice(0, 3).map(row).join('')}
      ${pending.length > 1 ? `<button class="btn tonal block pd-all" data-act="mark-done-all">${icon('check', 's')} עבדתי בכולן${pending.length > 3 ? ` (${pending.length})` : ''} · ${money(total, 0)}</button>` : ''}</div>`;
  }

  /* ---------------- on an iPhone: add to the home screen ----------------
   * In Safari on an iPhone the app is a website: Safari may delete a site's data after 7 days without a visit,
   * and reminders can only be shown by an app on the home screen. A card shows how to add it from the start
   * (the app on the home screen keeps its data apart from Safari's, so the sooner the better); closed, it comes
   * back once after two weeks, then never. */
  const IOS_REST = 14 * U.DAY;
  App.iosBrowser = function () {
    const ua = navigator.userAgent || '';
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    const home = navigator.standalone || (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches);
    return ios && !home;
  };
  /* ---------------- the statistics question ----------------
   * One sheet with one switch and one "confirm" (the user, 26 Nov 2026). It replaced the home card of 2 Nov, whose
   * two equal buttons most people passed by. A signed-in person sees it once: an existing one on an open of the app,
   * a new one right after the setup questions (the tour waits for it, views-guide.js). Nothing is sent before the
   * confirm, and the switch's position then is the answer (errors.js reads the same answer for error reports).
   * The switch starts on only in Israel's time zone: Israeli law takes a consent "explicitly or by implication"
   * (Privacy Protection Law, s. 1), the GDPR does not count a switch that starts on (CJEU Planet49), so anywhere
   * else it starts off. A "no" (here, on the old card or in Settings) is never asked again. A close without an
   * answer (the back button) asks again after 3 days, and the sheet shows twice at most; Settings › account and
   * sync keeps the switch. The admin is shown it once more as a preview, and from the dashboard at any time. */
  const ASK_REST = 3 * U.DAY, ASK_MAX = 2;
  const inIsrael = () => { try { return /^Asia\/(Jerusalem|Tel_Aviv)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone || ''); } catch (e) { return false; } };
  const askState = () => S.meta.statsAsk || {};
  App.statsAskOn = inIsrael; // the switch's first position (for the tests)
  /** Is the question due for this person now? */
  App.statsAskDue = function () {
    if (!root.Stats || !S.settings.onboarded || S.settings.demo) return false;
    if (!(root.Cloud && root.Cloud.user) && !S.meta.cloudUid) return false; // a guest sends nothing: asked once signed in
    const st = askState();
    if (App.isAdmin && !st.adminSeen) return true;
    if (S.settings.statsAsked || (st.n || 0) >= ASK_MAX) return false;
    return !st.at || Date.now() - st.at >= ASK_REST;
  };
  let askArmed = false; // the app is in (the first screen asked once): a return from the background may ask too
  /** With the first screen: true when the question is on its way, the one ask of this open (what's new waits). */
  App.statsAsk = function () {
    askArmed = true;
    if (App.statsAsking || !App.statsAskDue() || (root.Moments && root.Moments.quietHour(Date.now()))) return false;
    App.statsAsking = true;
    const later = (fn) => (root.Intro && root.Intro.after ? root.Intro.after(fn, 700) : setTimeout(fn, 700));
    later(() => App.afterUnlock(() => {
      // something else holds the screen: not now, a later open asks (nothing is counted)
      if (App.blocking || App.tab !== 'home' || document.querySelector('.sheet, .dialog, .coach') || !App.statsAskDue()) { App.statsAsking = false; return; }
      askSheet(false);
    }));
    return true;
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && askArmed && !App.blocking) App.statsAsk(); });
  App.actions['stats-ask-preview'] = () => {
    if (!App.isAdmin) return;
    UI.closeAll();
    setTimeout(() => { if (!App.blocking && !document.querySelector('.sheet, .dialog')) askSheet(true); }, 350);
  };
  function askSheet(preview) {
    App.statsAsking = true;
    const st = askState();
    // counted when shown, so a phone closed with the sheet up does not ask for ever; the admin's preview counts nothing
    if (!preview) Store.setMeta({ statsAsk: Object.assign({}, st, App.isAdmin && !st.adminSeen ? { adminSeen: Date.now() } : { n: (st.n || 0) + 1 }, { at: Date.now() }) }).catch(() => {});
    let answered = false;
    UI.openSheet({
      title: 'עוזרים לנו לשפר את שעתי?',
      firm: true,
      cls: 'stats-ask',
      body: `<p class="sa-lead">פעם ביום שעתי שולחת לנו כמה מספרים על השימוש בה, בלי פרטים מזהים. רק מנהלי שעתי רואים אותם, כדי לדעת מה לשפר.</p>
        <div class="sa-row">${UI.tile('check', 'mint')}<div><b>נשלח</b><div class="small muted">כמה ימים השתמשת, כמה משמרות ותלושים יש, אילו תכונות פעילות וקבוצת גיל (מתחת ל־18 או מעל). כשמשהו נכשל, גם דיווח טכני על התקלה.</div></div></div>
        <div class="sa-row">${UI.tile('lock', 'sky')}<div><b>לא נשלח</b><div class="small muted">שם, אימייל, תאריכי משמרות, סכומים ומה שהקלדת.</div></div></div>
        <a href="#" class="small sa-policy" data-legal="privacy">מדיניות הפרטיות</a>`,
      // the switch stands by the button, in view on any screen (on a small phone it scrolled out of sight under the text)
      foot: `<label class="switch-row sa-switch"><span class="body"><span class="t">שיתוף סטטיסטיקת שימוש</span><span class="s">זה לא חובה, וגם עם מתג כבוי האפליקציה עובדת אותו דבר. אפשר לשנות בכל רגע בהגדרות.</span></span><input type="checkbox" class="switch" data-ask-on ${inIsrael() ? 'checked' : ''}></label>
        <button class="btn" data-ask-ok>אישור</button>`,
      onMount: (el) => {
        el.querySelector('[data-ask-ok]').onclick = () => {
          if (answered) return;
          answered = true;
          const yes = el.querySelector('[data-ask-on]').checked;
          UI.closeTop();
          Store.setSettings((s) => { s.statsAsked = true; s.shareStats = yes; }).then(() => (yes ? root.Stats.report(true) : root.Stats.forget())).catch((e) => console.warn('stats answer', e));
        };
      },
      onClose: () => { App.statsAsking = false; },
    });
  }
  /* The way to the home screen differs by browser (iOS 26 moved Safari's share button behind ⋯):
   *  safari26: Safari 26 and later. Its UA keeps the system at 18_6, so the Safari version ("Version/26") tells.
   *    The compact layout (the default) has ⋯ next to the address bar; the bottom/top layouts show the share button.
   *  safari: older Safari, the share button in the bottom bar (on an iPad, at the top).
   *  other: Chrome, Edge or Firefox for iPhone (iOS 16.4 and later): the share button by the address bar.
   *  inapp: inside Instagram, TikTok and the like: no way to add from there, Safari first. */
  App.iosWay = function () {
    const ua = navigator.userAgent || '';
    if (App.inAppBrowser && App.inAppBrowser()) return 'inapp';
    if (/CriOS|FxiOS|EdgiOS/.test(ua)) return 'other';
    return +((ua.match(/Version\/(\d+)/) || [])[1] || 0) >= 26 ? 'safari26' : 'safari';
  };
  // the steps of each way: [icon, what to tap, a hint]
  const iosSteps = (way) => {
    const add = ['addSq', 'בוחרים "הוספה למסך הבית"', 'לא רואים? גוללים מטה ברשימה או לוחצים על "עוד"'];
    if (way === 'safari26') {
      return [
        ['dots', 'לוחצים על ⋯', 'ליד שורת הכתובת, בתחתית המסך (באייפד: למעלה)'],
        ['iosShare', 'בוחרים "שיתוף"', 'כפתור השיתוף כבר מופיע בשורה? אפשר ללחוץ עליו ישר'],
        add,
        ['check', 'לוחצים "הוספה"', 'אם מופיע מתג של פתיחה כאפליקציה, משאירים אותו דלוק'],
      ];
    }
    if (way === 'other') return [['iosShare', 'לוחצים על כפתור השיתוף', 'ליד שורת הכתובת, או בתפריט של הדפדפן'], add, ['check', 'לוחצים "הוספה"', '']];
    return [['iosShare', 'לוחצים על כפתור השיתוף', 'בשורה שבתחתית המסך (באייפד: למעלה)'], add, ['check', 'לוחצים "הוספה"', '']];
  };
  function iosCard() {
    if (!App.iosBrowser()) return '';
    const m = S.meta.iosInstall || {};
    if ((m.n || 0) >= 2 || (m.x && Date.now() - m.x < IOS_REST)) return '';
    const way = App.iosWay();
    return `<div class="card ios-card"><div class="ic-head"><span class="ic-app">${icon('addSq')}</span><div class="ic-t"><b>שעתי על מסך הבית</b>
        <div class="small">כך הנתונים שלך נשמרים, ותזכורות למשמרות עובדות גם באייפון.</div></div>
        <button class="icon-btn" data-act="ios-install-x" aria-label="סגירה">${icon('x', 's')}</button></div>
      <button class="btn go block" data-act="ios-install">${icon('iosShare', 's')} ${way === 'inapp' ? 'איך מוסיפים?' : `איך מוסיפים? ${iosSteps(way).length} צעדים`}</button></div>`;
  }
  App.actions['ios-install-x'] = async () => {
    const m = S.meta.iosInstall || {};
    await Store.setMeta({ iosInstall: { x: Date.now(), n: (m.n || 0) + 1 } });
    App.rerender();
  };
  App.actions['ios-install'] = () => {
    const way = App.iosWay();
    // inside another app: only Safari (or Chrome) can add it, so the way there, and the link to paste
    if (way === 'inapp') {
      UI.openSheet({
        title: 'הוספה למסך הבית',
        cls: 'ios-install',
        body: `<div class="ii-first warn">${icon('alert', 's')}<div><b>מכאן אי אפשר להוסיף למסך הבית.</b> פותחים את שעתי בספארי, ושם מוסיפים.</div></div>
          <div class="ii-steps">
            ${[['dots', 'לוחצים על <b>⋯</b> בפינת המסך'], ['compass', 'בוחרים <bdi><b>"פתיחה ב-⁠Safari"</b></bdi> או <bdi><b>"Open in browser"</b></bdi>']].map(([ic, t], i) => `<div class="ii-step"><span class="ii-n">${i + 1}</span><div class="ii-b"><div class="ii-t">${t}</div></div><span class="ii-ic">${icon(ic)}</span></div>`).join('')}
          </div>
          <button class="btn tonal block" data-copy-link>${icon('copy', 's')} העתק את הקישור</button>`,
        onMount: (el) => { if (App.bindOpenInBrowser) App.bindOpenInBrowser(el); },
      });
      return;
    }
    const step = (n, ic, t, s) => `<div class="ii-step"><span class="ii-n">${n}</span><div class="ii-b"><div class="ii-t">${t}</div>${s ? `<div class="small">${s}</div>` : ''}</div><span class="ii-ic">${icon(ic)}</span></div>`;
    // the app on the home screen starts with its own, empty storage: the shifts move over through the account
    const first = !S.shifts.length
      ? `<div class="ii-first">${icon('sparkle', 's')}<div>הכי טוב עכשיו, לפני שמוסיפים משמרות: האפליקציה שעל מסך הבית שומרת נתונים בנפרד מספארי.</div></div>`
      : S.meta.cloudUid
        ? `<div class="ii-first">${icon('cloud', 's')}<div>אחרי ההוספה: פותחים את האפליקציה החדשה ומתחברים עם אותו חשבון Google, והמשמרות חוזרות.</div></div>`
        : `<div class="ii-first warn">${icon('alert', 's')}<div><b>חשוב, לפני ההוספה:</b> באייפון האפליקציה שעל מסך הבית מתחילה ריקה. כדי שהמשמרות יעברו אליה, קודם מתחברים עם Google, ואחר כך מתחברים שוב באפליקציה החדשה.
          <button class="btn sm go" data-act="ios-signin">${icon('cloud', 's')} התחברות עם Google</button></div></div>`;
    UI.openSheet({
      title: 'הוספה למסך הבית',
      cls: 'ios-install',
      body: `${first}<div class="ii-steps">
          ${iosSteps(way).map(([ic, t, s], i) => step(i + 1, ic, t, s)).join('')}
        </div>
        <div class="section-title">למה כדאי</div>
        <div class="card small ii-why"><div>${icon('lock', 's')} ספארי עלול למחוק נתונים של אתר שלא נפתח 7 ימים. אפליקציה על מסך הבית שומרת עליהם.</div>
          <div>${icon('bell', 's')} תזכורות לפני משמרת (באייפון 16.4 ומעלה).</div>
          <div>${icon('sparkle', 's')} נפתחת במסך מלא, מהר, וגם בלי אינטרנט.</div></div>
        <div class="tiny muted ii-note">לא מוצאים את האפשרות? פותחים את הקישור בספארי ומנסים שוב.</div>`,
    });
  };
  App.actions['ios-signin'] = () => { UI.closeAll(); App.go('settings'); setTimeout(() => App.sheetsApi.settingsSection('account'), 350); };

  /* ---------------- actions ---------------- */
  App.actions['pick-role'] = async (el) => { await Store.setMeta({ lastRole: el.dataset.id }); App.rerender(); };
  App.actions['start-planned'] = (el) => { const sh = App.shift(el.dataset.id); if (sh && !S.activeShift) App.startShift(sh.roleId, { fromPlanned: sh.id, at: tapped(el) }); };
  App.actions['choose-role'] = () => App.sheetsApi.pickRole('תפקיד למשמרת', async (rid) => { await Store.setMeta({ lastRole: rid }); App.rerender(); });
  App.actions['timer-start'] = async (el) => {
    const roles = App.roles();
    let id = el && el.dataset && el.dataset.role;
    if (!id && roles.length > 1 && !S.meta.lastRole) {
      App.sheetsApi.pickRole('באיזה תפקיד?', (rid) => App.startShift(rid));
      return;
    }
    App.startShift(id || S.meta.lastRole || (roles[0] && roles[0].id), { at: tapped(el) });
  };
  App.actions['timer-stop'] = (el) => App.stopShift(tapped(el));
  App.actions['timer-stop-at'] = (el) => App.stopShift(tapped(el), +el.dataset.at);
  App.actions['timer-still'] = async () => {
    const a = S.activeShift;
    if (!a) return;
    await Store.setActive(Object.assign({}, a, { stillAt: Date.now() }));
    UI.toast('בסדר, נשאל שוב בעוד שעתיים');
  };
  App.actions['timer-break'] = (el) => App.toggleBreak(tapped(el));
  App.actions['timer-switch'] = () => {
    const a = S.activeShift;
    App.sheetsApi.pickRole('לאיזה תפקיד עברת?', (rid) => App.switchRole(rid), App.roles(a.employerId).filter((r) => r.id !== App.currentRole()));
  };
  App.actions['go-summary'] = () => { App.reportsState.sub = 'summary'; App.reportsState.type = 'month'; App.reportsState.anchor = U.todayKey(); App.go('reports'); };
  App.actions['go-shifts'] = () => { App.reportsState.sub = 'list'; App.go('reports'); };
  App.actions['mark-done'] = async (el, e) => {
    e.stopPropagation();
    const sh = App.shift(el.dataset.id);
    if (sh) await App.markDone(sh);
  };
  App.actions['toggle-money'] = async (el, e) => {
    if (e) e.stopPropagation(); // the card under it opens the summary
    // the blur fades in (or out) at once on every amount; the eye and the saved setting follow (the screen is
    // patched, not drawn anew: drawing it anew made the card black for a frame on a phone)
    const on = !S.settings.hideMoney;
    document.documentElement.classList.toggle('hide-money', on);
    if (root.Fx) root.Fx.play('on');
    await Store.setSettings((s) => { s.hideMoney = on; });
  };
  App.actions['mark-done-all'] = async () => {
    const now = Date.now();
    const list = S.shifts.filter((s) => s.status === 'planned' && s.end <= now);
    if (!list.length) return;
    const total = list.reduce((sum, s) => sum + ((App.result(s.id) || {}).wage || 0), 0);
    await App.saveOps(list.map((s) => ({ store: 'shifts', put: Object.assign(Store.clone(s), { status: 'done' }) })), 'סימון כבוצעה', `${list.length} משמרות נכנסו לשכר: +${U.money(total, 0)}`);
    if (root.Fx) root.Fx.play('coin');
  };
  App.actions['notif-read'] = async (el) => {
    const n = S.notifications.find((x) => x.id === el.dataset.id);
    if (n) await Store.put('notifications', Object.assign({}, n, { read: true }));
  };
  App.actions['settings-goal'] = (el, e) => { e.stopPropagation(); App.sheetsApi.settingsSection('goal'); };
  // the banner's "back up" opens the backup page, where the person chooses a file or Drive (no file at once)
  App.actions['backup-now'] = () => App.sheetsApi.settingsSection('backup');
  // the storage banner's own button: a backup file at once (the data lives only in memory then), from the tap itself
  App.actions['storage-backup'] = () => App.doBackup(false);
})(typeof window !== 'undefined' ? window : globalThis);
