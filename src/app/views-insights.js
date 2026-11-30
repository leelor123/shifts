/* ============================================================
 * views-insights.js — notification center with history and
 * explanations, filters by category.
 * ============================================================ */
(function (root) {
  'use strict';
  const { U, Store, UI, App } = root;
  const S = Store.S;
  const { icon, esc } = UI;
  const CATS = [['all', 'הכול'], ['summary', 'סיכומים'], ['money', 'שיאים ויעדים'], ['reminder', 'תזכורות']];

  /** The list of notifications; focus (a record's key or id): opened on that one, in view, marked a moment, read.
   *  A record not here yet (a cold start, before the account's sync) never holds the list back: it opens at once and
   *  goes to that row when the record comes, within a few seconds (seen on the phone, 30 Nov 2026: 3.7 s of nothing). */
  App.actions.insights = (focus) => {
    let cat = 'all';
    let sheetEl = null;
    const find = () => (focus ? S.notifications.find((x) => x.key === focus || x.id === focus) : null);
    const rec = find();
    // kept in the rows while it fades, so a redraw (marked read, a new one) never cuts the tint off
    let focusId = rec ? rec.id : '';
    if (focusId) setTimeout(() => { focusId = ''; }, 2600);
    /** That row in the middle of the list (instant: before the sheet rises; else a short scroll), and read. */
    const toRow = (r, instant) => {
      const row = [...sheetEl.querySelectorAll('[data-n]')].find((x) => x.dataset.n === r.id);
      if (!row) return;
      const sb = sheetEl.querySelector('.sh-body');
      const top = Math.max(0, row.getBoundingClientRect().top - sb.getBoundingClientRect().top + sb.scrollTop - (sb.clientHeight - row.offsetHeight) / 2);
      if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) sb.scrollTop = top; else sb.scrollTo({ top, behavior: 'smooth' });
      if (!r.read) Store.put('notifications', Object.assign({}, r, { read: true })).catch(() => {});
    };
    // not here yet: looked for while the list is open, a quarter second apart, for three seconds
    const awaitRec = () => {
      let n = 0;
      const look = () => {
        if (!sheetEl || !sheetEl.isConnected || ++n > 12) return;
        const r = find();
        if (!r) { setTimeout(look, 250); return; }
        focusId = r.id; setTimeout(() => { focusId = ''; }, 2600);
        redraw(); toRow(r, false);
      };
      setTimeout(look, 250);
    };
    const body = () => {
      const live = App.insights ? App.insights.live : [];
      const list = S.notifications.filter((n) => cat === 'all' || n.cat === cat).sort((a, b) => b.createdAt - a.createdAt);
      const unread = S.notifications.filter((n) => !n.read).length;
      // only the kinds that have something (and "all")
      const cats = CATS.filter(([k]) => k === 'all' || k === cat || S.notifications.some((n) => n.cat === k));
      return `<div class="chips">${cats.length > 2 ? cats.map(([k, l]) => `<button class="chip ${cat === k ? 'on' : ''}" data-cat="${k}">${l}</button>`).join('') : ''}</div>
        ${live.length && (cat === 'all' || cat === 'money') ? `<div class="card tonal">${live.map((a) => App.insightRow(a)).join('')}</div>` : ''}
        <div class="row-flex small" style="margin:4px 4px 8px"><span>${list.length} התראות${unread ? ` · ${unread} חדשות` : ''}</span><span class="spacer"></span>${unread ? '<button class="btn text sm" data-readall>סמן הכול כנקרא</button>' : ''}<button class="btn text sm" data-settings>${icon('settings', 's')} הגדרות</button></div>
        ${list.length ? `<div class="card" style="padding:4px 12px">${list.map((n) => `<div class="card-link${n.id === focusId ? ' nt-focus' : ''}" data-n="${esc(n.id)}">${App.insightRow(n, { notif: true })}</div>`).join('')}</div>`
          : UI.emptyState('bell', 'אין התראות', 'כאן יופיעו הסיכום השבועי והחודשי, שיאים ויעדים, ותזכורות חשובות בלבד.')}
        <div class="tiny muted" style="margin:10px 4px">התראות פוש: ${('Notification' in window) ? (Notification.permission === 'granted' ? 'מופעלות' : Notification.permission === 'denied' ? 'חסומות בדפדפן' : 'לא אושרו עדיין') : 'לא נתמכות'} · לכל היותר התראת חריגה אחת ביום; תזכורות קריטיות בנפרד.</div>`;
    };
    const redraw = () => { root.Dom.patch(sheetEl.querySelector('.sh-body'), body()); };
    UI.openSheet({
      title: 'התראות ותובנות', full: true, body: body(),
      onMount: (el) => {
        sheetEl = el;
        // opened from that notification: its row in the middle of the list before the sheet rises (no jump after)
        if (rec) toRow(rec, true); else if (focus) awaitRec();
        el.addEventListener('click', async (e) => {
          const c = e.target.closest('[data-cat]');
          if (c) { cat = c.dataset.cat; redraw(); return; }
          if (e.target.closest('[data-readall]')) {
            await Store.apply(S.notifications.filter((n) => !n.read).map((n) => ({ store: 'notifications', put: Object.assign({}, n, { read: true }) })), null);
            redraw(); return;
          }
          if (e.target.closest('[data-settings]')) { UI.closeTop(); setTimeout(() => App.sheetsApi.settingsSection('alerts'), 320); return; }
          const n = e.target.closest('[data-n]');
          if (n) {
            const rec = S.notifications.find((x) => x.id === n.dataset.n);
            if (!rec) return;
            if (!rec.read) { await Store.put('notifications', Object.assign({}, rec, { read: true })); redraw(); }
            App.openNote(rec, true);
          }
        });
      },
    });
  };

  /** Where a notification leads: its shift, its payslip, the month's story, the backup... The same from the list of
   *  notifications (inList: that list is open and closes first) and from a tap on the phone's notification, which opens
   *  the app with ?action=note and what the record holds (core/noteplan.js noteUrl), maybe before the app has it. */
  App.openNote = function (rec, inList) {
    const later = (fn) => { if (inList) { UI.closeTop(); setTimeout(fn, 320); } else setTimeout(fn, 300); };
    const data = rec.data || {};
    if (rec.ref && App.shift(rec.ref)) App.sheetsApi.shiftDetail(rec.ref);
    else if (rec.ref && S.payslips.find((p) => p.id === rec.ref)) App.sheetsApi.payslip(rec.ref);
    // the backup reminder opens the backup page: a file is made only when the person taps "download" or "share" there
    // (opening the app from the phone's notification once downloaded a file at once)
    else if (rec.type === 'backup') later(() => App.sheetsApi.settingsSection('backup'));
    else if (rec.type === 'workweek') later(() => App.sheetsApi.settingsSection('calc'));
    else if (rec.type === 'plusend' && root.Plus && !root.Plus.noOffers()) later(() => root.Plus.sheet()); // a notice; never a sale to a minor
    else if (rec.type === 'taxrefund') later(() => App.actions['tax-refund']({ dataset: { year: data.year } }));
    else if (rec.type === 'payslipDue') {
      // the payslip came in since (here or on another phone): its check opens, never a request to upload it again
      const pk = data.pk || String(rec.key || '').replace(/^payslip-/, '');
      const slip = root.Insights.slipFor(S.payslips, pk, S.employers[0]);
      if (slip) later(() => App.sheetsApi.payslip(slip.id)); else later(() => App.actions['payslip-new']());
    }
    else if (rec.type === 'monthly' && App.recap && data.pk) later(() => App.recap.open(data.pk));
    // a summary, a record, a goal: the list, where it is explained, opened on that one. A cold start may come before
    // the record (it comes with the account's sync): the list opens at once and goes to it when it comes
    else if (!inList) later(() => App.actions.insights(rec.key));
    // read: the record (when the app has it already) is marked as such
    const known = S.notifications.find((x) => x.key === rec.key || x.id === rec.key);
    if (!inList && known && !known.read) Store.put('notifications', Object.assign({}, known, { read: true })).catch(() => {});
  };

  App.actions['weekly-share'] = (el) => {
    const n = S.notifications.find((x) => x.id === el.dataset.id);
    if (!n || !n.data) return;
    const { from, to } = n.data;
    const t = root.Engine.rangeSummary(App.model, from, to);
    const p = root.Engine.rangeSummary(App.model, U.addDays(from, -7), U.addDays(to, -7));
    App.exporter.summaryImage({ from, to, label: `השבוע \u2066${U.fmtDate(from, 'dm')}\u2060–\u2060${U.fmtDate(to, 'dm')}\u2069` }, t, p, n.body);
  };
})(typeof window !== 'undefined' ? window : globalThis);
