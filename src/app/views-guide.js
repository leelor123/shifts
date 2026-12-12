/* ============================================================
 * views-guide.js — keeping it simple for everyone:
 *  - "the first steps" card on the home screen (a short checklist
 *    with one clear next action) for a new user's first days;
 *  - coach marks: a spotlight with the mascot pointing at the main
 *    buttons, once, right after the setup questions;
 *  - words explained: tapping a dotted word (ברוטו, נטו, …) opens a
 *    plain-language explanation.
 * ============================================================ */
(function (root) {
  'use strict';
  const { U, Store, UI, App } = root;
  const S = Store.S;
  const { icon, esc } = UI;
  const Fx = () => root.Fx;

  /* ---------------- first steps ---------------- */
  const hasNotif = () => 'Notification' in root;
  const STEPS = [
    { id: 'setup', t: 'ההגדרה הושלמה', done: () => true },
    // the payslip check before the first shift: it needs no shifts, and no other app does it (14 Nov 2026)
    {
      id: 'slip', t: 'בדיקת התלוש האחרון', s: 'מעלים PDF או צילום, והאפליקציה בודקת שכר מינימום, פנסיה וניכויים. התלוש נקרא בטלפון ונשאר בו.',
      done: () => S.payslips.some((p) => !p.demo), acts: [['payslip-new', 'receipt', 'בדיקת תלוש']],
    },
    {
      id: 'shift', t: 'רישום המשמרת הראשונה', s: 'בתחילת משמרת לוחצים "התחל משמרת". אפשר גם לרשום משמרת שכבר התקיימה.',
      done: () => !!S.activeShift || S.shifts.some((x) => x.status === 'done' && !x.demo),
      acts: [['timer-start', 'play', 'התחלת משמרת'], ['shift-new', 'plus', 'רישום משמרת']],
    },
    {
      id: 'notif', t: 'הפעלת תזכורות', s: 'תזכורת לסיים משמרת, והתראה כשמשהו בשכר לא נראה תקין.',
      done: () => !hasNotif() || Notification.permission !== 'default', acts: [['guide-notif', 'bell', 'הפעלה']],
    },
    { id: 'rights', t: 'היכרות עם הזכויות שלך', s: 'שכר מינימום לגילך, נסיעות, הפסקות, שבת ועוד.', done: () => !!S.meta.usedRights, acts: [['rights', 'shield', 'לזכויות שלי']] },
  ];
  App.guideCard = function () {
    if (!S.meta.guide || S.meta.guideDone || S.settings.demo) return '';
    if (Date.now() - S.meta.guide > 21 * U.DAY) return '';
    const st = STEPS.map((x) => Object.assign({}, x, { ok: x.done() }));
    const n = st.filter((x) => x.ok).length;
    if (n === st.length) {
      Store.setMeta({ guideDone: Date.now() }).catch(() => {});
      App.celebrateOnce('guide-done', () => { if (Fx()) Fx().celebrate('big'); UI.toast('סיימת את כל הצעדים הראשונים! 🏆'); });
      return '';
    }
    const next = st.find((x) => !x.ok);
    return `<div class="card guide">
      <div class="guide-head">${App.mascot('happy', { size: 54 })}<div class="gh-t"><b>הצעדים הראשונים שלך</b><div class="small">${n} מתוך ${st.length} · עוד ${st.length - n} ${st.length - n === 1 ? 'צעד' : 'צעדים'} וסיימת!</div></div>
        <button class="icon-btn" data-act="guide-hide" aria-label="הסתר את הצעדים">${icon('x', 's')}</button></div>
      <div class="guide-bar"><i style="width:${Math.round((n / st.length) * 100)}%"></i></div>
      <div class="guide-steps">${st.map((x) => `<div class="gs ${x.ok ? 'ok' : ''} ${x === next ? 'next' : ''}"><span class="gs-dot">${x.ok ? '✓' : ''}</span><div class="gs-b"><div class="gs-t">${x.t}</div>
        ${x === next && x.s ? `<div class="gs-s">${x.s}</div>` : ''}
        ${x === next && x.acts ? `<div class="gs-acts">${x.acts.map(([a, ic, l], i) => `<button class="btn sm ${i ? 'tonal' : 'go'}" data-act="${a}">${icon(ic, 's')} ${l}</button>`).join('')}</div>` : ''}</div></div>`).join('')}</div>
    </div>`;
  };
  App.actions['guide-hide'] = async () => {
    await Store.setMeta({ guideDone: Date.now() });
    App.rerender();
    UI.toast('אפשר תמיד לקבל עזרה בהגדרות › עזרה ותמיכה');
  };
  App.actions['guide-notif'] = async () => {
    if (hasNotif()) { try { await Notification.requestPermission(); } catch (e) { /* ignore */ } }
    if (hasNotif() && Notification.permission === 'denied') UI.toast(App.androidApp ? 'ההתראות חסומות בהגדרות הטלפון. מאשרים שם: אפליקציות › Shaati › התראות.' : 'ההתראות חסומות בהגדרות הדפדפן. אפשר לאשר שם בכל רגע.'); // the Android app has no browser settings: its notifications are the phone's
    App.rerender();
  };

  /* ---------------- coach marks ---------------- */
  /** steps: [{ el: selector | element, text, round }]. A spotlight on each, with the mascot explaining.
   * The lit button is the real one (the onboarding review, 16 Nov 2026: step 1 said "tap here" and a tap there only moved
   * the tour on): four clear panes cover the screen around it, so a tap on it reaches the app (its own press feedback
   * too), ends the tour and does what the button does. A tap anywhere else, or on the bubble, goes to the next step;
   * "דלג" and Escape end it. The panes cover the hole's padding ring too, so a tap that misses by a little never lands
   * on a neighbour (the FAB sits between the tabs). */
  UI.coach = function (steps, done) {
    let i = -1, target = null, over = false;
    const el = document.createElement('div');
    el.className = 'coach';
    el.setAttribute('role', 'dialog');
    document.body.appendChild(el);
    // a sheet or dialog that opens meanwhile wins: the tour steps aside
    const watch = setInterval(() => { if (document.querySelector('.sheet.show, .dialog')) end(); }, 400);
    const PAD = 8;
    /** where the hole, the panes and the bubble go, from the target's place now (also after a scroll or a turn) */
    function place() {
      if (!target || !el.firstChild) return;
      const s = steps[i];
      const r = target.getBoundingClientRect();
      const W = innerWidth, H = innerHeight;
      const px = (n) => Math.round(n) + 'px';
      const hole = el.querySelector('.coach-hole');
      Object.assign(hole.style, { left: px(r.left - PAD), top: px(r.top - PAD), width: px(r.width + PAD * 2), height: px(r.height + PAD * 2), borderRadius: s.round ? '50%' : '24px' });
      const [top, bottom, start, end2] = el.querySelectorAll('.coach-b');
      Object.assign(top.style, { left: '0', top: '0', width: px(W), height: px(Math.max(0, r.top)) });
      Object.assign(bottom.style, { left: '0', top: px(r.bottom), width: px(W), height: px(Math.max(0, H - r.bottom)) });
      Object.assign(start.style, { left: '0', top: px(r.top), width: px(Math.max(0, r.left)), height: px(r.height) });
      Object.assign(end2.style, { left: px(r.right), top: px(r.top), width: px(Math.max(0, W - r.right)), height: px(r.height) });
      const tip = el.querySelector('.coach-tip');
      const below = r.top + r.height / 2 < H / 2;
      tip.classList.toggle('below', below); tip.classList.toggle('above', !below);
      tip.style.top = below ? px(r.bottom + 18) : '';
      tip.style.bottom = below ? '' : px(H - r.top + 18);
    }
    function end() {
      if (over) return;
      over = true;
      clearInterval(watch);
      document.removeEventListener('click', through, true);
      document.removeEventListener('keydown', key, true);
      root.removeEventListener('resize', place);
      root.removeEventListener('scroll', place, true);
      el.classList.add('out');
      setTimeout(() => el.remove(), 260);
      if (done) done();
    }
    function next() {
      if (over) return;
      i++;
      if (i >= steps.length) { end(); return; }
      const s = steps[i];
      const t = typeof s.el === 'string' ? document.querySelector(s.el) : s.el;
      if (!t || !t.getBoundingClientRect().width) { next(); return; }
      target = t;
      const last = i === steps.length - 1;
      el.innerHTML = `<div class="coach-hole"></div><div class="coach-b"></div><div class="coach-b"></div><div class="coach-b"></div><div class="coach-b"></div>
        <div class="coach-tip">${App.mascot(last ? 'party' : 'wave', { size: 58 })}<div class="ct-b"><div class="ct-t">${s.text}</div><div class="ct-n">${steps.length > 1 ? `${i + 1} מתוך ${steps.length} · ` : ''}לחצו להמשך</div></div>
          ${last ? '' : '<button class="btn text sm coach-skip" data-coach-skip>דלג</button>'}</div>`;
      place();
      if (Fx()) Fx().play('pop');
    }
    // a tap on the lit button itself: the app takes it (this listener only watches), and the tour is over
    function through(e) {
      if (over || el.contains(e.target)) return;
      if (target && target.contains(e.target)) end();
    }
    function key(e) { if (e.key === 'Escape') { e.stopPropagation(); end(); } }
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('[data-coach-skip]')) end(); else next();
    });
    document.addEventListener('click', through, true);
    document.addEventListener('keydown', key, true);
    root.addEventListener('resize', place);
    root.addEventListener('scroll', place, true);
    next();
  };

  App.views.home_mount = function (v) {
    if (App.homeSky) App.homeSky(v);
    // right after the setup questions: a short tour of the three things that matter
    if (!App.firstRun || S.meta.coachDone) return;
    App.firstRun = false;
    // the statistics question comes first (views-home.js App.statsAsk): the tour waits until it is answered and its
    // sheet has gone (a minute at most), then starts; any other sheet or dialog in the way skips the tour, as before
    let waits = 0;
    const start = () => {
      if (App.tab !== 'home' || App.blocking) return;
      if (App.statsAsking) waits = Math.max(waits, 1);
      if (App.statsAsking || document.querySelector('.sheet, .dialog')) { if (waits && waits++ < 150) setTimeout(start, 400); return; }
      UI.coach([
        { el: '.home-action .btn.start', text: 'כשמגיעים לעבודה לוחצים כאן.<br>בסוף לוחצים "סיים משמרת". זה הכול!' },
        { el: '#nav .fab', text: 'שכחת ללחוץ? כאן מוסיפים משמרת שכבר הייתה, חופשה, בונוס ותלוש', round: true },
        { el: '.home-hero', text: 'וכאן רואים כמה הרווחת החודש.<br>לחיצה פותחת את כל הפירוט' },
      ], () => Store.setMeta({ coachDone: Date.now() }).catch(() => {}));
    };
    setTimeout(start, 900);
  };

  /* ---------------- what's new (once per big update, for people who already used the app) ---------------- */
  const WHATS_NEW = {
    id: '1.49.5',
    // 1.49.5 (the estimated net is never above the gross) opens no sheet.
    // 1.49.4 (a shift started or ended in the Android app reaches the widget and the notification again; no sparkle
    // signs; the games in the app's own colours) opens no sheet.
    // 1.49.3 (the Android testers' request for feedback comes as the app opens, not as a card on home) opens no sheet:
    // a what's-new sheet would take that open's one ask.
    // 1.49.2 (the holiday drawing on home moves once the opening is gone) opens no sheet.
    // 1.49.1 (the payslip check reads a Malam PDF with the department inside the line again) opens no sheet.
    // 1.49.0 (the holiday looks) opens no sheet: each look says itself, with no notes (the user, 2 Dec 2026).
    // 1.48.1 (a notification tap with the app open goes there without a reload; the list opens at once) opens no sheet.
    // 1.48.0 (a tap on a notification opens what it is about, the app open or closed) opens no sheet.
    // 1.47.0 (a review of the whole app: pay and tax checks, undo, security, dark mode, accessibility, texts) opens no sheet.
    // 1.46.4 (fixes: a lost PM in a photographed report, the daily tip never two days running) opens no sheet.
    // 1.46.3 (a space between the running-shift title and its live time) opens no sheet.
    // 1.46.2 (the running-shift notification: the role below the title, one coin) opens no sheet.
    // 1.46.1 (the running-shift notification's new look in the Android app) opens no sheet.
    // 1.46.0 (every notification in the Android app is the phone's own; the running shift on the lock screen) opens no sheet.
    // 1.45.0 (the statistics question, a sheet of its own: views-home.js App.statsAsk) opens no what's-new sheet.
    // 1.44.4 (the Android app feels like an app: no text selection, no pinch zoom) opens no sheet.
    // 1.44.3 (a card that asks Android testers for feedback) opens no sheet: whoever saw 1.44.0's sheet is not shown it again.
    // 1.44.2 (found on the user's phone) brings fixes only: whoever saw 1.44.0's sheet is not shown it again.
    // 1.44.1 (hours-report photos) brings fixes only: whoever saw 1.44.0's sheet is not shown it again.
    // 1.44.0: the period so far against the one before by the same day, under the big number (the user, 23 Nov 2026).
    // Google sign-in in the Android app opens Android's own account picker. A sign-in happens once, so it opens
    // no sheet: whoever has not seen 1.43.0's daily message still gets it (seen lists nothing, features stays true).
    // 1.42.0: the convalescence rate from July 2025 changes the numbers people see; everyone before 1.42.0 gets it.
    // 1.42.1 (the coin's spoken lines) brings fixes only: whoever saw 1.42.0's sheet is not shown it again.
    // (1.40.0's items, overtime by the law and the rest, stay in the full list of updates.)
    // 1.43.0: the daily message (the user, 21 Nov 2026); everyone gets it, with where to switch it off.
    seen: ['1.44.0', '1.44.1', '1.44.2', '1.44.3', '1.44.4', '1.45.0', '1.46.0', '1.46.1', '1.46.2', '1.46.3', '1.46.4', '1.47.0', '1.48.0', '1.48.1'],
    // true only when the items hold a real feature: a release of fixes alone opens no sheet (the user, 6 Nov 2026)
    features: true,
    items: [
      ['chart', 'mint', 'השוואה לחודש שעבר', 'מתחת לסכום בכרטיס הראשי רואים כמה יותר או פחות הרווחת לעומת אותו יום בחודש שעבר. בפעמון יש את הפירוט.'],
    ],
  };



  // 23:00 to 06:00: no sheet; it waits for the next open in the day (nothing is marked as seen)
  const quietHours = () => root.Moments.quietHour(Date.now()); // one night rule for the whole app (core/moments.js)
  let wnArmed = false; // the app is in (afterLogin asked once): only then may a return from the background ask again
  App.whatsNew = function () {
    wnArmed = true;
    if (!S.settings.onboarded || S.settings.demo || S.meta.whatsNew === WHATS_NEW.id || WHATS_NEW.seen.includes(S.meta.whatsNew)) return;
    if (WHATS_NEW.features && quietHours()) return;
    Store.setMeta({ whatsNew: WHATS_NEW.id }).catch(() => {});
    if (!WHATS_NEW.features) return; // fixes only: nothing to show
    if (S.meta.guide && Date.now() - S.meta.guide < 3 * U.DAY) return; // a brand-new user already got the tour
    App.whatsNewThisOpen = true; // the sheet is on its way: no other ask on this open (review.js, the testers' card)
    // a moment after the opening show has gone (it never slides up under the leaving show)
    const later = (fn) => (root.Intro && root.Intro.after ? root.Intro.after(fn, 900) : setTimeout(fn, 1400));
    later(() => {
      if (App.blocking || document.querySelector('.sheet, .dialog, .coach')) return;
      UI.openSheet({
        title: 'מה חדש?',
        body: `<div class="whats-new">${App.mascotSays('party', 'עדכנו את האפליקציה בשבילך! 🎉', { size: 72 })}
          ${WHATS_NEW.items.map(([ic, tint, t, s], i) => `<div class="wn" style="--d:${i}">${UI.tile(ic, tint)}<div><b>${esc(t)}</b><div class="small muted">${esc(s)}</div></div></div>`).join('')}</div>`,
        foot: '<button class="btn tonal" data-act="changelog" style="flex:0 0 auto">כל העדכונים</button><button class="btn" data-wn-ok>הבנתי, תודה</button>',
        onMount: (el) => { el.querySelector('[data-wn-ok]').onclick = () => UI.closeTop(); },
      });
    });
  };

  /** A what's-new sheet is still to come for this person (asked before the first screen is drawn, when App.whatsNew has
   *  not run yet): the testers' card (review.js) keeps out of that open. */
  App.whatsNewPending = () => !!(S.settings.onboarded && !S.settings.demo && WHATS_NEW.features && S.meta.whatsNew !== WHATS_NEW.id && !WHATS_NEW.seen.includes(S.meta.whatsNew));

  // a phone often brings the app back from the background instead of starting it again: a sheet held back at night
  // shows on that return too
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (!document.hidden && wnArmed && !App.blocking) App.whatsNew(); });

  /* ---------------- every update (settings › about › all the updates) ---------------- */
  // newest first: [version, the day it went out, what changed — said to the user, not to a developer]
  const CHANGELOG = [
    ['1.49.5', '2026-12-12', 'הנטו המשוער כבר לא עובר את הברוטו. זה קרה אחרי שנכנסו משכורות גבוהות מהחישוב: שעתי העלתה את הנטו גם כשלא ירדו ממנו מיסים. היעד, הצפי לסוף החודש והווידג׳ט הציגו את אותו מספר, ותוקנו יחד איתו.'],
    ['1.49.4', '2026-12-11', 'באפליקציה לאנדרואיד, משמרת שמתחילים או מסיימים בתוך האפליקציה מגיעה לווידג׳ט ולהתראה במסך הנעילה, גם אחרי שהטלפון סגר את האפליקציה ברקע. השעון בהתראה סופר רק זמן עבודה, בלי ההפסקות. מראה: בכותרות ובהודעות כבר אין סימן ניצוץ. ברשימת המשחקים כל כרטיס בצבע של הסמל שלו, ב"נכון או לא?" המסגרת בצבע אחד, וב"זוגות" לכל הקלפים אותו גב בצבע של האפליקציה, עם ₪.'],
    ['1.49.3', '2026-12-09', 'לבודקים באפליקציה מ-⁠Google Play: הבקשה לכתוב משוב מופיעה כשפותחים את האפליקציה, במקום כרטיס במסך הבית.'],
    ['1.49.2', '2026-12-09', 'קישוטי חגים: הציור של החג במסך הבית מתחיל לזוז רק אחרי שמסך הפתיחה נעלם, ואפשר לראות את כל התנועה מההתחלה.'],
    ['1.49.1', '2026-12-09', 'בדיקת התלוש קוראת שוב נכון תלושי PDF שבהם שם המחלקה מודפס בשורה, בין התעריף לסכום. שורות השעות כבר לא נשארות "להשלים", יתרת ימי החופשה נקראת, ולא מופיעה יותר תוספת ותק שאין בתלוש.'],
    ['1.49.0', '2026-12-03','קישוטי חגים: בכל חג יש ציור גדול של החג במסך הבית, ברכה, מדבקה על כפתור המשמרת ושעתי בתחפושת. בימי הזיכרון האפליקציה אפורה ויש נר זיכרון, וביום כיפור שעתי נחה עד צאת הצום. אפשר לכבות בהגדרות › מראה.'],
    ['1.48.1', '2026-11-30', 'כשהאפליקציה פתוחה, לחיצה על התראה עוברת ישר למסך שלה בלי לטעון את האפליקציה מחדש. רשימת ההתראות נפתחת מיד, בלי המתנה של כמה שניות.'],
    ['1.48.0', '2026-11-30', 'לחיצה על התראה פותחת את מה שההתראה מדברת עליו: התראת ההגעה לעבודה פותחת את השאלה על תחילת המשמרת, התראת משמרת שרצה פותחת את המשמרת, ותזכורת התלוש פותחת את בדיקת התלוש. כשהאפליקציה כבר פתוחה, היא נפתחת שם בלי להיטען מחדש. כשנוגעים במדבקת NFC, האפליקציה שואלת לפני שהיא מתחילה או מסיימת משמרת.'],
    ['1.47.0', '2026-11-27', 'בדיקה של כל האפליקציה ותיקונים: חישוב מס ונקודות זיכוי של נוער, בדיקת תלוש בשבת ובכמה מקומות עבודה, החזר מס עם כמה תלושים בחודש, ביטול אחרי סיום משמרת, תלוש סרוק בכמה עמודים, מצב כהה ברור יותר, טקסט שגדל עם גודל הגופן בטלפון, והגנה טובה יותר על הנתונים.'],
    ['1.46.4', '2026-11-27', 'קריאת דוח שעות מצילום מבינה שעת ערב שה-PM שלה לא נקלט בתמונה. ההודעה היומית לא חוזרת על אותו טיפ יומיים ברצף.'],
    ['1.46.3', '2026-11-27', 'בהתראה של משמרת שרצה יש רווח בין הכותרת לבין הזמן שרץ.'],
    ['1.46.2', '2026-11-27', 'בהתראה של משמרת שרצה, שם התפקיד עבר לשורה שמתחת לכותרת, כדי שלא ייחתך.'],
    ['1.46.1', '2026-11-27', 'באנדרואיד, ההתראה של משמרת שרצה קיבלה עיצוב חדש: פס התקדמות עד הסוף הרגיל של המשמרת, עם המטבע של שעתי, והיא מופיעה מעל שאר ההתראות.'],
    ['1.46.0', '2026-11-27', 'באפליקציה לאנדרואיד כל ההתראות מגיעות בעיצוב של שעתי, בלי כתובת האתר. משמרת שרצה מוצגת במסך הנעילה ובראש המסך, עם הזמן שרץ וכפתור לסיום (הגדרות › התראות), ובמשמרת הראשונה שעתי מציעה להפעיל את זה.'],
    ['1.45.0', '2026-11-26', 'שעתי שואלת פעם אחת, בחלון קטן, אם לשתף סטטיסטיקת שימוש בלי פרטים מזהים. שום דבר לא נשלח לפני שלוחצים "אישור", ואפשר לשנות את התשובה בכל רגע בהגדרות. באפליקציה לאנדרואיד, ההצעה כשמגיעים לעבודה שואלת באיזו שעה הגעת ואם עדיין בעבודה: אם כן, הטיימר רץ מאותה שעה, ואם לא, שומרים את המשמרת כרגיל.'],
    ['1.44.4', '2026-11-24', 'האפליקציה לאנדרואיד מרגישה יותר כמו אפליקציה: בלי סימון טקסט בלחיצה ארוכה ובלי הגדלה בצביטה, עם פס גלילה משלה. הגיבוי האוטומטי נשמר בתוך האפליקציה ולא מוריד קבצים לטלפון. והמעבר בין חודש לשבוע בלוח השנה מגיב בשני הכיוונים.'],
    ['1.44.3', '2026-11-24', 'מי שבודק את האפליקציה באנדרואיד יכול לשלוח לנו משוב ישירות מהמסך הראשי, ב-Google Play או כאן באפליקציה.'],
    ['1.44.2', '2026-11-23', 'האפליקציה נפתחת מהר יותר אחרי סגירה ובלי הבהוב לבן. הדוחות משווים את החודש עד היום לאותם ימים בחודש הקודם. חלון היום בלוח השנה מתעדכן מיד אחרי מחיקה או עריכה. התנתקות לא מוחקת יותר את קובצי התלושים מהטלפון. ולכפתור התחלת משמרת יש עיצוב חדש.'],
    ['1.44.1', '2026-11-23', 'דוח שעות מתמונה נקרא נכון גם כשבתמונה נמחקה ספרה משעת היציאה, וגם כשהשעה כתובה עם AM או PM.'],
    ['1.44.0', '2026-11-23', 'מתחת לסכום בכרטיס הראשי רואים כמה יותר או פחות הרווחת לעומת אותו יום בחודש שעבר. באפליקציה לאנדרואיד, ההתחברות עם Google פותחת את חלון בחירת החשבון של הטלפון, בלי מעבר לדפדפן. בדיקת התלוש משתמשת בשכר המינימום הנכון של אפריל 2023 עד מרץ 2024, והודעות רבות כתובות עכשיו בלשון שמתאימה לכולם.'],
    ['1.43.0', '2026-11-21', 'פעם ביום, ביום שאין בו התראה אחרת, שעתי שולחת הודעה קצרה: המשמרת של מחר, איך תקופת השכר מתקדמת או עובדה על זכות. בשבת ובחג ההודעה מחכה לערב. בהגדרות › התראות אפשר לבחור שעה או לכבות אותה.'],
    ['1.42.1', '2026-11-20', 'המטבע בשאלות הפתיחה מקריא כל שאלה נכון, בלשון זכר ובלשון נקבה. כשהקול בטלפון לא מבטא נכון מילה בלשון נקבה, המטבע שואל במילים אחרות, למשל "מה השם?" במקום "איך קוראים לך?".'],
    ['1.42.0', '2026-11-19', 'דמי ההבראה מחושבים לפי 451.50 ₪ ליום מ־1 ביולי 2025, ובתשלומים של 2024 ושל 2025 יורד יום אחד, כמו שקבע החוק. בכניסה הראשונה יש הדרכה קצרה שבה לוחצים על הכפתורים עצמם, ואפשר להציץ בנתונים לדוגמה בלי להתחבר. באייפון, הוראות ההוספה למסך הבית מתאימות לדפדפן שלך. טבלת האלופים נטענת רק כשפותחים אותה, והמעבר למסך הבית בפעם הראשונה חלק.'],
    ['1.41.1', '2026-11-18', 'אם שעתי לא מצאה את השם שלך בסידור העבודה, אפשר לבחור את השורה שלך מתוך השורות בלי שם, וסידור מעודכן מחליף משמרת שזזה. בבדיקת התלוש ובשעות שעתי אומרת מה לא נקרא בבירור, ותלוש שמחקת לא משאיר את הקובץ שלו בטלפון. אחרי עדכון, האפליקציה נפתחת ישר בגרסה החדשה.'],
    ['1.41.0', '2026-11-18', 'שעתי קוראת בדיוק רב יותר תלושים, סידורי עבודה ודוחות שעות מתמונה או מקובץ PDF. כששעתי לא בטוחה במספר, היא מבקשת לבדוק אותו ולא מנחשת. תלוש של שני עמודים נקרא עד הסוף, משמרות של עובד אחר בסידור לא נרשמות אצלך, וקובץ נעול או פגום מקבל הסבר מה לעשות.'],
    ['1.40.1', '2026-11-17', 'המטבע בשאלות הפתיחה מקריא בקול רק אחרי שמפעילים את הרמקול שלידו או בהגדרות › מראה. הוא משתמש רק בקול שמותקן בטלפון ועובד בלי אינטרנט, כך שהמילים לא יוצאות מהטלפון, ובטלפון בלי קול כזה אין רמקול. המטבע מזיז את הפה רק כשהוא מדבר, קורא את הבועה ואת השאלה כשני משפטים עם הפסקה קצרה, ואומר מספרים עם %, ₪ או ש"ח במילים.'],
    ['1.40.0', '2026-11-17', 'שעות נוספות מחושבות עכשיו לפי החוק, ומי שקבע שעות משלו נשאר כמו שהיה. תיקנו את החישוב של חג בשבת, תוספת לילה בשעות נוספות, ערב חג וימי חופשה. קורא התלושים מדויק יותר, מחיקות ושחזורים נשמרים גם בלי רשת, ובאייפון ההתחברות מתאוששת אחרי חיבור שנקטע.'],
    ['1.39.0', '2026-11-15', 'באפליקציה לאנדרואיד אפשר לשמור עד 3 מקומות עבודה להצעה כשמגיעים. ההתראה אומרת לאיזה מקום הגעת, וכשמתחילים ממנה משמרת, שעתי רושמת אותה במקום העבודה הזה. ודף Plus מסודר מחדש: המעקב והדוחות קודם, והעיצובים אחריהם.'],
    ['1.38.2', '2026-11-15', 'ההצעה כשמגיעים לעבודה מופעלת רק אחרי שהטלפון באמת יכול לעקוב אחרי המקום. אם דיוק המיקום כבוי, שעתי מבקשת להפעיל אותו ולא מציגה שהיא פועלת.'],
    ['1.38.1', '2026-11-15', 'הווידג׳טים והחיבור לאפליקציה לאנדרואיד עובדים גם עם גרסה ישנה של Chrome, ו־Chrome כבר לא מציע לתרגם את שעתי. באפליקציה לאנדרואיד נוספה הצעה לבחירתך להתחיל משמרת כשמגיעים לעבודה. המיקום נשאר בטלפון.'],
    ['1.38.0', '2026-11-14', 'בדיקת תלוש כבר במסך הראשון, בלחיצה אחת ובלי חשבון. קורא התלוש קורא נכון יותר נטו, שעות וימי עבודה, מדבר על פער אפשרי, ומאפשר לתקן קריאה שגויה או לספר לנו. בלי משמרות רשומות נבדק רק מה שהתלוש מראה לבד. סביב יום התשלום מגיעה הצעה לבדוק את התלוש. ב־Plus יש עכשיו השוואה בין חודשים, בדיקה של כל התלושים יחד ודוח תלושים מפורט. בקשת הדירוג מופיעה רק אחרי משהו טוב, בכרטיס קטן שלא חוסם את המסך.'],
    ['1.37.4', '2026-11-13', 'קורא התלוש מקבל רק קובץ PDF או תמונה, עד 25MB, גם כשהקובץ נשלח מאפליקציה אחרת.'],
    ['1.37.3', '2026-11-13', 'תיקוני אבטחה: שעתי לא נפתחת בתוך אתר אחר, והספריות הראשיות לקריאת תלושים וקבצים נטענות רק אם הן זהות לגרסה שבדקנו.'],
    ['1.37.2', '2026-11-13', 'הורדנו את שורת משך המשמרת (הכפתורים של 4 עד 9 שעות) ממסך המשמרת. את השעות כותבים בשדות ההתחלה והסיום.'],
    ['1.37.1', '2026-11-12', 'בלי הפעולות המהירות, האפליקציה נפתחת עם מסך טעינה קצר ונכנסת ישר למסך הבית.'],
    ['1.37.0', '2026-11-11', 'התלוש נבדק מול החישוב של שעתי, שורה אחרי שורה, עם הסיבה לכל הפרש ושאלה כשהסיבה לא ברורה. ההבדלים בין התלוש להגדרות (נקודות זיכוי, ותק, נסיעות, פנסיה) מתעדכנים בלחיצה, ובין תלוש לתלוש מוצג רק השינוי בימי החופשה והמחלה. קורא התלוש לא סופר יתרת ימי מחלה או שנות ותק ככסף, ותיקון בתלוש נשמר. אחרי שהעלית תלוש השאלות עליו נפסקות, והתשובות שלך מגיעות לכל טלפון. אחרי שלושה ימים בלי כניסה מגיעה תזכורת "שכחת לרשום משמרת?". משמרת חדשה מתחילה עם שעת הסיום של עכשיו. האפליקציה נפתחת ישר במסך הבית (את הפעולות המהירות אפשר להדליק בהגדרות), ולא מתנתקת מהחשבון כשהטלפון מתקשה לפתוח את הנתונים שלו.'],
    ['1.36.3', '2026-11-09', 'מדיניות הפרטיות עודכנה לגרסה 1.8: אם הסכמת לסטטיסטיקה, דיווח תקלה נשלח גם ל-⁠Sentry בגרמניה, כדי שנמצא ונתקן תקלות מהר יותר. הדיווח לא כולל כתובת IP, מיקום או פרט מזהה.'],
    ['1.36.2', '2026-11-09', 'התראה נעלמת מהטלפון כשהסיבה שלה נגמרת: העלית את התלוש, אישרת את המשמרת או עצרת את הטיימר.'],
    ['1.36.1', '2026-11-09', 'באנדרואיד הווידג׳טים וההתראות מקבלים את הנתונים מהרגע שהאפליקציה נפתחת.'],
    ['1.36.0', '2026-11-09', 'באנדרואיד ההתראות מגיעות בזמן גם כשהאפליקציה סגורה: תזכורת לפני משמרת, "עבדת במשמרת?", טיימר שנשאר פועל, יום המשכורת והסיכומים. ההתראות קיבלו עיצוב חדש, עם המטבע של שעתי, השורה החשובה בראש וכפתור לפעולה עצמה. לחיצה על התראה פותחת את המקום שלה.'],
    ['1.35.1', '2026-11-09', 'כרטיס יום המשכורת במסך הבית מראה שוב את הכותרת ואת הסכום (הוא הופיע ריק), ושני הכפתורים שלו באותו גודל, אחד מתחת לשני. גם כרטיס יום ההולדת קיבל בחזרה את הצבע שלו.'],
    ['1.35.0', '2026-11-07', 'מדבקת NFC שמתחילה ומסיימת משמרת בנגיעה (הגדרות › העבודה שלי). באנדרואיד: התחלת משמרת מהתפריט המהיר, והווידג׳טים בשפה של האפליקציה. הפתיחה, הקמע והגרפים זזים בלי להיתקע, והאפליקציה נפתחת מהר יותר. שמירה בלי שינוי לא נשמרת שוב, ולחיצה כפולה עושה פעולה אחת. הודעות השגיאה אומרות מה קרה ומה עושים, ויצירת קוד מקום עבודה עובדת שוב.'],
    ['1.34.0', '2026-11-07', 'בזמן משמרת אפשר להדליק התראה קבועה עם הסכום עד עכשיו וכפתור ״סיום משמרת״ (הגדרות › התראות). הפתיחה של האפליקציה חלקה יותר: השמיים זזים מהרגע הראשון, והכפתורים עולים יחד עם החלונית. באתר יש דף לארגונים ולבתי ספר שמשבצים את מחשבון המשמרת באתר שלהם, ובלוח הניהול יש משפך לפי תקופה ומכשיר.'],
    ['1.33.0', '2026-11-06', 'שאלות הפתיחה שואלות אם ההפסקה בתשלום וכמה ימים בשבוע עובדים, ומס הכנסה עד גיל 18 מחושב לפי המדרגות. מסך הבית רגוע יותר, עם שני כרטיסים לכל היותר ושורה מתחת לכרטיס השכר על מה החישוב מניח. מה חדש מופיע רק על דברים חדשים באמת, ואף פעם לא בלילה. בסוף משמרת רואים מה נוסף לשכר, ובמשמרת של נוער מופיעה שורה לפי חוק עבודת הנוער. ביום המשכורת שעתי שואלת אם המשכורת הגיעה, והנטו לומד מהתשובות. דיווח שגיאות נשלח רק עם הסכמה לסטטיסטיקה ונמחק אחרי 30 יום. בבדיקת התלוש: הסיבות הפשוטות לפער לפני המכתב, וכל שורה מוסברת בשפה שלך. קוד מקום עבודה משתף את החוקים עם החברים לעבודה, והסידור מראה איזו משמרת הכי משתלמת ומה ישתנה אם תחליפו. יומן המשמרות החתום נכנס לדוח השעות ולדוח לבירור מול המעסיק, ואפשר להשוות את דוח הנוכחות למשמרות לפני יום המשכורת. המטבע קורא בקול את שאלות הפתיחה ומגיב, ובאתר יש מחשבון לשכר משמרת. תיקונים: החצים בשורות נפתחות בעברית ובערבית, טבלאות הדוחות, וסכום שלא נשבר אחרי סוגריים.'],
    ['1.32.5', '2026-11-05', 'באפליקציית האנדרואיד מתחילים ומסיימים משמרת ישר מהווידג׳ט במסך הבית, בלי לפתוח את שעתי. המשמרת נשמרת כשפותחים את האפליקציה.'],
    ['1.32.4', '2026-11-04', 'שעתי באמהרית, השפה השביעית. באייפון האפליקציה נפתחת גם ב-Safari ישן, החלונות לא נחתכים מתחת לסרגל, ובאתר יש הסבר איך מוסיפים אותה למסך הבית. כשפותחים מהאתר, הגרסה החדשה עולה כבר בפתיחה. טבלת האלופים מראה את 20 הראשונים ונטענת מהר יותר. באפליקציית האנדרואיד יש ווידג׳טים למסך הבית, בשישה סגנונות.'],
    ['1.32.3', '2026-11-03', 'מחיקת כל הנתונים מהגיבוי עובדת גם בחשבון עם סיסמה. פנייה לתמיכה שולחת רק את מערכת ההפעלה והדפדפן, בלי דגם הטלפון. מדיניות הפרטיות מפרטת בדיוק מה נשאר אחרי מחיקת חשבון.'],
    ['1.32.2', '2026-11-03', 'אפשר לדווח לצוות על כינוי לא מתאים בטבלת האלופים ועל תשובה לא תקינה של עוזר ה-\u2060AI. באפליקציית האנדרואיד מופיעה רק דרך התשלום של Google Play.'],
    ['1.32.1', '2026-11-03', 'אבטחה: כדי לבטל את נעילת הקוד או לשנות אותה צריך את הקוד הנוכחי, ובזמן שהאפליקציה נעולה אי אפשר להגיע למה שמתחתיה. קובץ גיבוי לא כולל את הקוד, ושחזור מקובץ של מישהו אחר לא משנה את מה שמוצג במסכים. כינוי בטבלת האלופים לא יכול להתחזות לצוות האפליקציה.'],
    ['1.32.0', '2026-11-02', 'כניסה עם אימייל וסיסמה, ומצב אורח: הנתונים נשמרים רק בטלפון עד שמחברים חשבון. לכל תפקיד אפשר לבחור אימוג׳י או תמונה מהטלפון. סטטיסטיקת שימוש נשלחת רק אחרי הסכמה, ובתחרות עם החברים הסכומים מוסתרים עד שבוחרים להציג אותם. בפתיחה כפתור הכניסה הוא הראשי, והפעולות המהירות עולות יחד איתה. קל יותר ללחוץ על כפתורים קטנים, הטקסט הקטן גדל, וקוראי מסך עובדים טוב יותר בחלונות. מדיניות הפרטיות, תנאי השימוש והצהרת הנגישות עודכנו.'],
    ['1.31.0', '2026-11-02', 'פעולות מהירות בפתיחה: התחלת משמרת עם בחירת תפקיד, רישום משמרת, החודש עד עכשיו ולוח השנה, וכפתור כניסה לאפליקציה. הפתיחה בלי צליל. בכניסה הראשונה מסך השפות מופיע מיד, בלי לחכות שכל האפליקציה תיטען.'],
    ['1.30.0', '2026-11-02', 'פתיחה חדשה עם שמיים חיים לפי השעה, העונה ומזג האוויר בעיר שלך, וברכה בשמך. משתמש חדש יכול להיכנס כבר במסך הראשון לחשבון שכבר יש לו, ובשאלות הפתיחה אפשר להוסיף עוד מקום עבודה. מסך הנעילה וההתחברות בעיצוב החדש.'],
    ['1.29.1', '2026-11-01', 'מראה חדש בכחול לילה וזהב, פתיחה מהירה יותר ולחיצות רכות. ואבטחה: קובץ גיבוי ממישהו אחר לא יכול לשנות את האפליקציה, נעילת הקוד חזקה יותר, וקישור או קובץ ששותף לא משנים כלום בלי אישור שלך.'],
    ['1.29.0', '2026-10-30', 'בדיקת החזר מס: כמה מס נלקח ממך מיותר בכל שנה, עד 6 שנים אחורה, לפי המשמרות, התלושים או טופס 106, ואיך מקבלים אותו בחזרה. פתיחה חדשה: שעון יוקרה בלילה, מדויק ושקט, עם צלצול רך אחד. קצרה פי שניים, ואף פעם לא מחכה לרשת.'],
    ['1.28.0', '2026-10-29', 'מצב פרטיות חזק עם אנימציה על כל הסכומים, בלי הבהובים בכרטיס השכר ובמסכים, האינטרו לא נתקע גם ברשת איטית, וטקסט שלא נחתך ולא נשבר בשום שפה. שעות נוספות לפי החוק כאפשרות בהגדרות, ורשימת כל העדכונים.'],
    ['1.27.0', '2026-10-29', 'שעות נוספות לפי החוק: לפי שבוע העבודה, משמרת לילה ו-42 שעות בשבוע, גם לנוער.'],
    ['1.26.0', '2026-10-28', 'התחרות עם החברים, והשם הפרטי שלך במקום כינוי.'],
    ['1.25.0', '2026-10-28', 'מסך הבית כמו שנוח לך, והנטו כמספר הגדול בכרטיס השכר.'],
    ['1.24.0', '2026-10-28', 'הדרכה להתקנה באייפון, טקסטים שלמים בכל שפה, והאתר פותח תמיד את הגרסה העדכנית.'],
    ['1.23.0', '2026-10-28', 'צרפתית וספרדית, תזכורות למשמרת בשליטה מלאה, משכורת חודשית ממוצעת, ונתוני החוק של השנה.'],
    ['1.22.2', '2026-10-28', 'אישור משמרות שעברו, דוח שעות כקובץ PDF, וצפי שכולל משמרות מתוכננות.'],
    ['1.22.1', '2026-10-23', 'תרגומים ארוכים יורדים שורה בין מילים במקום להיחתך.'],
    ['1.22.0', '2026-10-23', 'שעתי באנגלית, ברוסית ובערבית.'],
    ['1.21.1', '2026-10-23', 'דוח שעות מתמונה נקרא כטבלה, וכרטיס השכר לא מהבהב בסוף הפתיחה.'],
    ['1.21.0', '2026-10-22', 'סידור עבודה מתמונה או מוואטסאפ, תשלום על חגים, דוח ומכתב למעסיק, ו"שכחת לסיים?".'],
    ['1.20.3', '2026-10-22', 'מסך הפתיחה נשאר עד שהאפליקציה מוכנה, ועדכונים נכנסים רק ברקע.'],
    ['1.20.2', '2026-10-22', 'מעבר חלק ממסך הפתיחה למסך הבית.'],
    ['1.20.1', '2026-10-21', 'עיצוב לכרטיס השכר עם תמונה משלך.'],
    ['1.20.0', '2026-10-21', 'מסך פתיחה חדש, ווידג\'טים למסך הבית, הגדרות מסודרות ותעריפים מיוחדים.'],
    ['1.19.0', '2026-10-17', 'בחירת מקום מכל היישובים בישראל, ו"המיקום שלי".'],
    ['1.18.0', '2026-10-17', 'רגעים קטנים בתחילת משמרת, הפסקות לפי החוק, פחות התראות, ומשיכה לרענון שלא נתקעת.'],
    ['1.17.0', '2026-10-16', 'המשחקים התעוררו: צבע, ניצוצות, צלילים וכוכבים.'],
    ['1.16.2', '2026-10-16', 'טבעת המגע חזרה לכל כפתור, ומילים לא נשברות באמצע.'],
    ['1.16.1', '2026-10-16', 'ספירה לאחור ליום המשכורת במסך הבית.'],
    ['1.16.0', '2026-10-16', 'כל כפתור מגיב ללחיצה, "לחיצה נוספת על חזרה כדי לצאת", רצפים במשחקים ושיתוף המקום שלך.'],
    ['1.15.1', '2026-10-15', 'משיכה לרענון חלקה יותר, ומתג נסיעות מעל רשימות המשמרות.'],
    ['1.15.0', '2026-10-15', 'מוזיקה במשחקים, ומשיכה לרענון בעיצוב של שעתי.'],
    ['1.14.2', '2026-10-15', 'ההצעה של Shaati Plus במסך הבית חוזרת רק יום אחרי שסוגרים אותה.'],
    ['1.14.1', '2026-10-15', 'טבלת האלופים מתחלפת בלי הבהוב.'],
    ['1.14.0', '2026-10-15', 'טבלת האלופים, ניתוח מתקדם וניסיון חינם.'],
    ['1.12.0', '2026-10-15', 'Shaati Plus: רכישה לא חובה דרך Google Play.'],
    ['1.11.5', '2026-10-15', 'בלי הבהוב במעבר בין המסכים.'],
    ['1.11.4', '2026-10-15', 'לוח משחק הזוגות מתאים גם למסך רחב ונמוך.'],
    ['1.11.3', '2026-10-15', 'בלילה שבו מזיזים את השעון, עורך המשמרת מראה בדיוק מה משולם.'],
    ['1.11.2', '2026-10-15', 'קיצורי הדרך במסך הבית מתאימים לטלפונים קטנים ולטקסט גדול.'],
    ['1.11.1', '2026-10-15', 'היסטוריה ארוכה נפתחת מהר, ותגיות המשמרת תמיד נראות.'],
    ['1.11.0', '2026-10-15', 'שני משחקים חדשים ומדליות חדשות.'],
    ['1.10.7', '2026-10-15', 'הסרגל התחתון לא קופץ במעבר בין מסכים.'],
    ['1.10.6', '2026-10-14', 'משיכה לרענון בלי הבהובים.'],
    ['1.10.5', '2026-10-14', 'מעבר בין מסכים וגלגל השעות בלי גמגום.'],
    ['1.10.4', '2026-10-14', 'כפתור החזרה לא סוגר את האפליקציה בטעות.'],
    ['1.10.3', '2026-10-14', 'בוחר התאריך והשעה נפתח בלי הבהוב, ועדכונים מגיעים גם כשהאפליקציה נשארת פתוחה.'],
    ['1.10.2', '2026-10-14', 'בלי ריצודים בבוררים, בחלונות ובמסך הבית.'],
    ['1.10.1', '2026-10-14', 'חיפוש בהגדרות, מספרים בטוחים יותר וגיבויים שקטים.'],
    ['1.10.0', '2026-10-14', 'חיסכון למשהו שרוצים לקנות.'],
    ['1.9.2', '2026-10-14', 'נתונים פגומים לא שוברים את האפליקציה.'],
    ['1.9.1', '2026-10-14', 'נגישות בכל המסכים, במצב בהיר ובמצב כהה.'],
    ['1.9.0', '2026-10-14', 'סיכום חודשי כמו סטורי, ואוסף מדליות.'],
    ['1.8.1', '2026-10-14', 'תיקונים בכפתור החזרה, במשיכה לרענון ובאבטחה.'],
    ['1.8.0', '2026-10-14', 'משחקים, בדיקת תלוש בעיצוב חדש וגרפים חיים.'],
    ['1.7.2', '2026-10-13', 'תנועה חיה ועדינה בכל האפליקציה.'],
    ['1.7.1', '2026-10-13', 'ליטוש של העיצוב.'],
    ['1.7.0', '2026-10-13', 'כניסה ראשונה אמינה, עיצוב חדש, פנייה לתמיכה ובוררים חדשים.'],
    ['1.6.0', '2026-10-13', 'שאלות היכרות לפני ההתחברות, וחיפוש זכויות מיידי.'],
    ['1.5.0', '2026-10-13', 'חלונות מהירים ויציבים יותר.'],
    ['1.4.1', '2026-10-13', 'מסך בית רגוע ומעבר יציב בין המסכים.'],
    ['1.4.0', '2026-10-12', 'אנימציית פתיחה, משיכה לרענון והפתעות קטנות.'],
    ['1.3.1', '2026-10-12', 'עדכונים מותקנים בשקט.'],
    ['1.3.0', '2026-10-12', 'שעתי: שם ולוגו חדשים, ואפקטים במגע.'],
    ['1.2.0', '2026-10-12', 'מחיקת חשבון, מסמכים משפטיים פתוחים לכולם והשוואות ברורות יותר.'],
    ['1.1.1', '2026-10-12', 'גופן Rubik, ובחירת גופן בהגדרות.'],
    ['1.1.0', '2026-10-12', 'התחברות עם Google וגיבוי בענן, עוזר חכם ותאריך לידה.'],
    ['1.0.0', '2026-10-11', 'הגרסה הראשונה: מעקב משמרות ושכר.'],
  ];
  App.CHANGELOG = CHANGELOG;
  App.actions.changelog = () => {
    const mine = root.APP_VERSION;
    UI.openSheet({
      title: 'כל העדכונים',
      cls: 'changelog-sheet',
      body: `<ol class="cl-list">${CHANGELOG.map(([v, d, t]) => `<li class="cl-row${v === mine ? ' cl-now' : ''}"><div class="cl-v"><b dir="ltr">${v}</b><span>${U.fmtDate(d)}</span></div><div class="cl-t">${v === mine ? '<span class="tag good">הגרסה שלך</span> ' : ''}${esc(t)}</div></li>`).join('')}</ol>`,
    });
  };

  /* ---------------- words explained ---------------- */
  const TERMS = {
    gross: ['ברוטו', 'כל הכסף שהרווחת לפני שמורידים ממנו מס, ביטוח לאומי ופנסיה.'],
    net: ['נטו', 'הכסף שבאמת נכנס לחשבון הבנק, אחרי כל ההורדות. מתחת לגיל 18 בדרך כלל אין מס, אז הנטו קרוב לברוטו.'],
    ot: ['שעות נוספות', 'שעות מעבר ליום עבודה רגיל (בדרך כלל אחרי 8 שעות). השעתיים הראשונות שוות 125%, ואחר כך 150%.'],
    rest: ['שבת וחג', 'שעה שעבדת בשבת או בחג שווה לפחות 150% מהשכר הרגיל. האפליקציה יודעת לבד מתי שבת נכנסת ויוצאת לפי העיר שלך.'],
    travel: ['נסיעות', 'כסף שהמעסיק מחזיר לך על הנסיעה לעבודה ובחזרה, לכל יום עבודה, בנוסף לשכר.'],
    pension: ['פנסיה', 'חיסכון לגיל מבוגר. מגיל 21 (גברים) או 20 (נשים), אחרי חצי שנה בעבודה, המעסיק חייב להפריש לך כסף לקרן פנסיה.'],
    payslip: ['תלוש שכר', 'הדף שהמעסיק נותן כל חודש, ובו כמה שעות עבדת וכמה שילמו לך. באפליקציה אפשר לצלם אותו ולבדוק שהכול נכון.'],
    minwage: ['שכר מינימום', 'הכי מעט שמותר לשלם לשעה. מתחת לגיל 18 הוא קצת נמוך יותר, לפי הגיל. מעסיק שמשלם פחות עובר על החוק.'],
    credit: ['נקודות זיכוי', 'הנחה במס הכנסה שכל עובד מקבל. לגברים 2.25 נקודות, לנשים 2.75. יש נקודות נוספות (ילדים, תואר, שחרור מצבא) והן מופיעות בתלוש.'],
    period: ['תקופת שכר', 'הימים שעליהם מקבלים משכורת אחת. אצל רוב המעסיקים זה חודש רגיל, מה-1 ועד סוף החודש.'],
    planned: ['משמרת מתוכננת', 'משמרת עתידית שרשמת כדי לא לשכוח. היא לא נספרת בשכר עד שמסמנים שהיא בוצעה.'],
    recup: ['דמי הבראה', 'תוספת שנתית שמגיעה אחרי שנה בעבודה, לפי הוותק והיקף המשרה.'],
  };
  /** A word with a dotted underline; tapping it explains it. */
  UI.term = (key, label) => `<button class="term" data-act="term" data-term="${key}">${esc(label || (TERMS[key] || [''])[0])}</button>`;
  App.actions.term = async (el, e) => {
    if (e) e.stopPropagation();
    const t = TERMS[el.dataset.term];
    if (!t) return;
    // the net: what the salaries that arrived taught (app/salary-check.js), with a way back to the plain calculation
    const learned = el.dataset.term === 'net' && App.netLearnHtml ? App.netLearnHtml() : '';
    const buttons = [{ label: 'הבנתי', value: true, cls: '' }];
    if (learned) buttons.push({ label: 'איפוס התיקון', value: 'reset', cls: 'text' });
    const v = await UI.dialog({ title: '', html: `<div class="term-box">${App.mascot('think', { size: 64 })}<div><h3>מה זה ${esc(t[0])}?</h3><p>${esc(t[1])}</p></div></div>` + learned, buttons });
    if (v === 'reset') App.actions['net-learn-reset']();
  };
  App.TERMS = TERMS;
})(typeof window !== 'undefined' ? window : globalThis);
