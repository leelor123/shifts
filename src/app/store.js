/* ============================================================
 * store.js — IndexedDB persistence, in-memory state, undo,
 * data migrations between app versions, backup & restore.
 *
 * Data lives only on this device (per origin). Keep the app at a
 * fixed HTTPS address so updates keep reading the same database.
 * ============================================================ */
(function (root) {
  'use strict';
  const U = root.U;

  const DB_NAME = 'shiftpay';
  const DB_VERSION = 4; // bump only to add object stores / indexes (2: ledger, the signed shift log; 3: parked; 4: snaps)
  const SCHEMA_VERSION = 1; // bump when the shape of saved records changes (see MIGRATIONS)
  const STORES = ['kv', 'employers', 'roles', 'shifts', 'entries', 'templates', 'dayRules', 'payslips', 'files', 'notifications', 'gaps', 'ledger', 'parked', 'snaps'];
  // snaps: the automatic copies of the data kept inside the app (see "snapshots" below), never a file on the phone
  // parked: what only this phone held for an account that signed out (payslip files, their raw text, the AI key, the
  // code lock), kept for that account alone until it signs in here again (see "parked" below)
  const LIST_STORES = STORES.filter((s) => s !== 'kv' && s !== 'files' && s !== 'parked' && s !== 'snaps');
  // stores mirrored to the cloud (notifications are derived per device; files stay on the phone)
  const SYNC_STORES = ['employers', 'roles', 'shifts', 'entries', 'templates', 'dayRules', 'payslips', 'gaps', 'ledger'];
  // the signed shift log (core/ledger.js, app/shift-log.js) only grows: its records are never deleted or replaced,
  // here, by the cloud or by a merge (a removed record would break the chain)
  const APPEND_ONLY = ['ledger'];
  // settings that never leave the phone (cloud.js leaves them out): the AI key, the code lock, the backup dates, and the
  // suggestion at work (workGeo: the workplace spot and its radius). The Android app keeps that spot itself
  // (android/widgets/java/WorkGeo.java) and the page never stores it; the name is kept here so that, if any version
  // ever puts it in the settings, it still never syncs (tests/sync.test.js)
  const LOCAL_SETTINGS = ['ai', 'lock', 'backup', 'workGeo'];
  const SECRET_SETTINGS = ['ai', 'lock']; // parked only encrypted (park)

  /* ---------------- migrations ----------------
   * MIGRATIONS[n] upgrades data from schema n-1 to n. They run on load
   * and on restore of an older backup. Never edit an old migration —
   * add a new one. */
  const MIGRATIONS = {
    // 2: (S) => { for (const s of S.shifts) s.newField = s.newField ?? null; },
  };

  let db = null;
  // true when this browser can't keep a local database (some private modes, a broken storage engine):
  // the app then runs from memory and the cloud account keeps the data
  let memoryOnly = false;
  // when the storage stopped (0: it did not, or is not tried again), and whether it failed at the start (the database
  // was never read then)
  let lostAt = 0, lostAtStart = false, reviving = null;
  let retryMs = 30000; // the database is tried again this long after it stopped, at the next save
  // what memory-only mode would have written to the stores kept apart from the lists (a payslip's file, a parked item,
  // an automatic copy): written to the database once it works again. The lists and kv are written from memory then.
  let journal = [];
  const S = { settings: null, meta: {}, activeShift: null };
  LIST_STORES.forEach((s) => (S[s] = []));
  const listeners = new Set();
  const undoStack = [];

  function openDb() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const d = req.result;
        for (const name of STORES) {
          if (!d.objectStoreNames.contains(name)) d.createObjectStore(name, { keyPath: name === 'kv' ? 'key' : 'id' });
        }
      };
      req.onsuccess = () => {
        const d = req.result;
        // the browser may drop the connection (iPhones do when the app goes to the background): reopen on next use
        d.onclose = () => { if (db === d) db = null; };
        d.onversionchange = () => { d.close(); if (db === d) db = null; };
        resolve(d);
      };
      req.onerror = () => reject(req.error);
      // another page of the app still holds the older version: it closes on versionchange, so wait a little for it
      // (rejecting at once ran the app from memory: no data, no account, "signed out", 11 Nov 2026)
      req.onblocked = () => setTimeout(() => reject(root.U.oops('מסד הנתונים חסום. צריך לסגור לשוניות אחרות של האפליקציה')), 4000);
    });
  }
  /** Opening the database fails now and then on Android Chrome for a moment ("Internal error opening backing store");
   *  run from memory after one failure, the app opened with no data and no account, as if signed out (the user,
   *  11 Nov 2026). Tried again a few times first. */
  async function openDbRetry() {
    let last = null;
    for (const wait of [0, 250, 700, 1500]) {
      if (wait) await new Promise((r) => setTimeout(r, wait));
      try { return await openDb(); } catch (e) { last = e; }
    }
    throw last;
  }
  /** The account this phone is signed in to, kept outside the database too (localStorage): when the database comes up
   *  empty or broken, the app knows whose phone this is and reconnects to the account instead of asking to sign in or
   *  starting the questions again. Only the account id and email: the data stays in the account. */
  const HINT = 'shaati.account';
  function keepHint() {
    try {
      if (S.meta.cloudUid) localStorage.setItem(HINT, JSON.stringify({ uid: S.meta.cloudUid, email: S.meta.cloudEmail || '' }));
      else if (S.settings && S.settings.onboarded && !memoryOnly) localStorage.removeItem(HINT); // signed out on purpose, or a guest
    } catch (e) { /* private mode */ }
  }
  function accountHint() {
    try { const h = JSON.parse(localStorage.getItem(HINT) || 'null'); return h && h.uid ? h : null; } catch (e) { return null; }
  }
  function done(t) {
    return new Promise((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error || new Error('transaction aborted')); });
  }
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const STORAGE_LOST = ['UnknownError', 'InvalidStateError', 'TransactionInactiveError', 'AbortError', 'QuotaExceededError', 'NotFoundError', 'VersionError', 'Error'];
  /**
   * Runs one transaction: body(t) queues the reads/writes and run() waits for the commit.
   * A lost or broken connection is reopened and the transaction tried again (bodies only write
   * the current in-memory state, so repeating one is safe). In memory-only mode body gets null.
   */
  async function run(stores, mode, body) {
    for (let attempt = 0; ; attempt++) {
      if (memoryOnly) {
        // the phone's storage may work again (storage freed, the connection back): tried again now and then, never
        // locked for the whole session (one QuotaExceeded made every later save memory-only, 1.46 review)
        if (lostAt && Date.now() - lostAt >= retryMs && !reviving) reviving = revive().finally(() => { reviving = null; });
        return body(memTx());
      }
      try {
        if (!db) db = await openDb();
        const t = db.transaction(stores, mode || 'readonly');
        const out = body(t);
        await done(t);
        return out;
      } catch (e) {
        try { if (db) db.close(); } catch (x) { /* already closed */ }
        db = null;
        if (attempt >= 2) {
          // the phone's storage stopped working (lost connection, storage full): carry on from memory for
          // this session, so nothing freezes; the cloud copy keeps the data, and the app says so once
          if (!e || !e.name || STORAGE_LOST.includes(e.name)) {
            console.warn('local database lost, continuing from memory', e);
            memoryOnly = true;
            lostAt = Date.now();
            db = null;
            emit({ type: 'storage-lost' });
            return body(memTx());
          }
          throw e;
        }
        await pause(120 * (attempt + 1));
      }
    }
  }
  /** In memory-only mode: a stand-in for a transaction. The lists and kv live in memory (S) already; a write to the
   *  other stores (files, parked, snaps) is kept in the journal, and a read of one finds what the journal holds. */
  const JOURNAL_STORES = ['files', 'parked', 'snaps'];
  function memTx() {
    return {
      objectStore(name) {
        const keep = JOURNAL_STORES.includes(name);
        const latest = (id) => {
          for (let i = journal.length - 1; i >= 0; i--) { const j = journal[i]; if (j.store !== name) continue; if (j.clear) return undefined; if (j.id === id) return j.rec; }
          return undefined;
        };
        return {
          put(rec) { if (keep) journal.push({ store: name, id: rec && rec.id, rec }); return {}; },
          delete(id) { if (keep) journal.push({ store: name, id, rec: undefined }); return {}; },
          clear() { if (keep) journal.push({ store: name, clear: true }); return {}; },
          get(id) { return { result: keep ? latest(id) : undefined }; },
          getAll() { return { result: undefined }; },
          getAllKeys() { return { result: undefined }; },
        };
      },
    };
  }
  /**
   * The database tried again after the storage stopped. When it opens, everything in memory is written to it (the
   * lists, the settings, the running shift, the journal) and the app works from the phone's storage again
   * ('storage-back'). A database that failed at the start was never read: when it opens holding data of its own, that
   * data is never overwritten (this session stays in memory, the next opening reads it); an empty one takes this
   * session's data.
   */
  async function revive() {
    let d;
    try { d = await openDb(); } catch (e) { lostAt = Date.now(); return false; }
    if (lostAtStart) {
      let had = null;
      try {
        const t = d.transaction(['kv'], 'readonly');
        const req = t.objectStore('kv').get('schemaVersion'); // written by every opening that read the database
        await done(t);
        had = req.result;
      } catch (e) { had = true; }
      if (had) { try { d.close(); } catch (x) { /* closed */ } lostAt = 0; return false; } // not tried again this session
    }
    db = d;
    d.onclose = () => { if (db === d) db = null; };
    d.onversionchange = () => { d.close(); if (db === d) db = null; };
    memoryOnly = false;
    try {
      await saveAll();
      const j = journal;
      if (j.length && !memoryOnly) {
        await run(JOURNAL_STORES, 'readwrite', (t) => {
          if (!t || memoryOnly) return; // (stopped again: the journal stays as it is)
          for (const x of j) { const os = t.objectStore(x.store); if (x.clear) os.clear(); else if (x.rec === undefined) os.delete(x.id); else os.put(x.rec); }
        });
      }
      if (memoryOnly) return false; // it stopped again while writing (run said so): tried again later, the journal kept
      journal = journal.slice(j.length);
    } catch (e) {
      console.warn('local database still not working', e);
      memoryOnly = true; lostAt = Date.now(); db = null;
      return false;
    }
    lostAt = 0; lostAtStart = false;
    emit({ type: 'storage-back' });
    return true;
  }
  /** Reads every record of a store. */
  async function getAll(store) {
    let req = null;
    await run([store], 'readonly', (t) => { if (t) req = t.objectStore(store).getAll(); });
    return (req && req.result) || [];
  }

  async function load() {
    try {
      db = await openDbRetry();
    } catch (e) {
      // no local database in this browser: keep going from memory (the cloud account keeps the data)
      console.warn('local database unavailable, running from memory', e);
      memoryOnly = true;
      lostAt = Date.now(); lostAtStart = true;
      db = null;
    }
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { /* optional */ }
    const kv = await getAll('kv');
    const kvMap = Object.fromEntries(kv.map((x) => [x.key, x.value]));
    S.settings = mergeDeep(root.Defaults.defaultSettings(), kvMap.settings || {});
    S.meta = cleanMeta(kvMap.meta || {});
    // the account's memory and this phone's made one (a phone from before 1.36.4 sends up what it remembers)
    if (joinMem(true)) { await rawKv('settings', S.settings); await rawKv('meta', S.meta); }
    S.activeShift = kvMap.activeShift || null;
    for (const s of LIST_STORES) S[s] = safeList(s, await getAll(s));
    for (const s of LIST_STORES) S[s].forEach(markRec);
    markActive(); markSettings();
    if (S.meta.cloudUid) keepHint(); // a phone signed in before this version gets its hint now
    await loadSnaps();
    // first run: default employer
    if (!S.employers.length) {
      S.employers = [root.Defaults.defaultEmployer()];
      await rawPut('employers', S.employers[0]);
    } else {
      S.employers = S.employers.map((e) => Object.assign(root.Defaults.defaultEmployer(e.id), e));
    }
    // every synced record needs a version; records without one are treated as the oldest possible
    for (const st of SYNC_STORES) for (const r of S[st]) if (!r.updatedAt) { r.updatedAt = 1; await rawPut(st, r); }
    const from = +(kvMap.schemaVersion || SCHEMA_VERSION);
    if (from < SCHEMA_VERSION) {
      runMigrations(S, from);
      await saveAll();
    }
    await rawKv('schemaVersion', SCHEMA_VERSION);
    // the files no payslip names (a payslip deleted in an earlier opening, or a read never saved, kept by older versions): a few
    // seconds after the start, out of the way of the first screen
    sweepSoon(4000);
    // the app hears it at the start too (the home screen's banner, with its backup and sign-in buttons), not only later
    if (memoryOnly) emit({ type: 'storage-lost', startup: true });
    return S;
  }
  function runMigrations(state, from) {
    for (let v = from + 1; v <= SCHEMA_VERSION; v++) if (MIGRATIONS[v]) MIGRATIONS[v](state);
  }

  // keys that would reach an object's prototype: never copied from a file, the cloud or a merge (audit 27 Nov 2026)
  const BAD_KEYS = ['__proto__', 'constructor', 'prototype'];
  function mergeDeep(base, over) {
    if (!over || typeof over !== 'object' || Array.isArray(over)) return over === undefined ? base : over;
    const out = Array.isArray(base) ? base.slice() : Object.assign({}, base);
    for (const k of Object.keys(over)) {
      if (BAD_KEYS.includes(k)) continue;
      if (base && typeof base[k] === 'object' && base[k] !== null && !Array.isArray(base[k]) && typeof over[k] === 'object' && over[k] !== null && !Array.isArray(over[k])) out[k] = mergeDeep(base[k], over[k]);
      else out[k] = over[k];
    }
    return out;
  }

  // meta that describes this phone (account link, sync progress), never taken from a backup
  const DEVICE_META = ['cloudUid', 'cloudEmail', 'cloudName', 'cloudPhoto', 'cloudReady', 'lastSync', 'designV2', 'chat', 'chatShareData',
    'installId', 'statsSentAt', 'activeDays', 'firstActiveDay', 'lastActiveDay',
    // Shaati Plus is checked on each phone (Google Play / the purchase code): never taken from a backup file
    'plus', 'plusInst', 'plusPreview', 'plusSeen', 'plusTrial', 'plusTrialEnd', 'plusNudge', 'plusUse', 'plusWall', 'plusSim',
    'plusGift', 'plusGiftEnd', // a month of Plus for inviting a friend (or being invited): worked out from the account's documents (invite.js)
    'review', // when this phone was last asked for a rating
    'skinPhoto', // the pay card's own photo (Plus): this phone only
    'rolePhotos', // { roleId: a small square photo } a role's own picture: this phone only, never in a backup file
    'userMark', // { uid, app, schema, day }: the account marker this phone last wrote (cloud.js: once a day)
    'statsSig', // what the last statistics record held (stats.js: the same record is not sent again)
    'heard', // { uid, at, full }: when this phone last heard everything from the account (cloud.js: openings read only what changed)
    'adminUid', // the account this phone last heard is an admin (the server's rules decide what an admin may do)
    'guest', // this phone is used without an account, by choice (its data lives here only)
    'setupAt', 'settingsEditedAt', // when this phone's setup was saved, and its settings last edited here (cloud.js initialMerge)
    'ledgerChain', // this phone's own chain in the signed shift log (another phone, or a restored backup, starts its own)
    'refOk']; // "<uid>:<code>": the invitation code this account was seen to own (invite.js myCode)
  /* Settings that belong to the signed-in account and what it shares, never taken from a backup file: anyone may have
   * made the file, and these name other people or the account's own codes. The friends card's list of who may read it
   * (fr.f) and its switch, the champions table's switch and name, the invitation code (refCode), the workplace codes
   * this account shares (wpShare), and the NFC stickers that start a shift without a question (nfcTags). A file with
   * someone else's friend list gave them the restorer's pay card, and their invitation code made the restorer's
   * invites credit them and stopped the account from being deleted (security audit, 30 Nov 2026). The account's own
   * phones still share these through the account (settings sync). */
  const ACCOUNT_SETTINGS = ['fr', 'lb', 'refCode', 'wpShare', 'nfcTags'];
  // (restorePending: a "replace" restore the account does not know of yet, cloud.js settleRestore)
  const SYNC_META = ['pendingDeletes', 'settingsDirty', 'activeDirty', 'activeUpdatedAt', 'restorePending'];
  /*
   * What the app remembers about the person, for the account and not for one phone: the answers they gave (did the
   * salary arrive, how much), what they already saw or finished (the guide, the month's story, what's new, a rating
   * request) and what it learned (the last role). Each is kept in meta, where the screens read it, and also in
   * settings.mem, which goes to the cloud with the settings, so another phone (or this one after a reinstall) does not
   * ask again (the user, 11 Nov 2026: "the app keeps asking about the payslip... and does not remember me").
   * How two phones' copies join (mergeMem): a map joins entry by entry (the later answer, by its `at`), a flag that was
   * ever set stays set, a "seen up to" keeps the latest, the guide's start the earliest, and the last role the newest copy.
   */
  const ACCOUNT_META = {
    salaryAns: { kind: 'map', cap: 12 }, celebrated: { kind: 'map', cap: 40 }, netLearnReset: { kind: 'max' },
    recapSeen: { kind: 'max' }, wrappedSeen: { kind: 'max' }, whatsNew: { kind: 'version' }, guide: { kind: 'min' },
    guideDone: { kind: 'or' }, coachDone: { kind: 'or' }, usedRights: { kind: 'or' }, usedTaxRefund: { kind: 'or' },
    ms: { kind: 'maxEach' }, plusNudge: { kind: 'maxEach' }, review: { kind: 'latest' }, lastRole: { kind: 'last' },
    // the monthly "the payslip came?" offer: the pay periods answered and the "not now"s (n), so no phone offers it again
    slipNudge: { kind: 'latest' },
    // the Android testers' card (review.js): the days it showed (n), the last "not now", and whether feedback was given
    testerNudge: { kind: 'latest' },
    // the statistics question (views-home.js): when it last showed, how many times (n) and the admin's one preview
    statsAsk: { kind: 'latest' },
  };
  const isMap = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
  const verNum = (v) => String(v || '').split('.').map((x) => +x || 0);
  function verCmp(a, b) {
    const x = verNum(a), y = verNum(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
    return 0;
  }
  /** One remembered value from two copies (local: this phone's, remote: the account's). */
  function mergeOne(key, local, remote) {
    const spec = ACCOUNT_META[key];
    if (local === undefined || local === null) return remote;
    if (remote === undefined || remote === null) return local;
    switch (spec.kind) {
      case 'map': {
        if (!isMap(local)) return remote;
        if (!isMap(remote)) return local;
        const out = Object.assign({}, local);
        const when = (v) => (isMap(v) ? +v.at || 0 : +v || 0);
        for (const k of Object.keys(remote)) if (!(k in out) || when(remote[k]) >= when(out[k])) out[k] = remote[k];
        const keys = Object.keys(out);
        if (keys.length > spec.cap) {
          // the oldest go: answers by their pay period, celebrations by their time
          const order = key === 'salaryAns' ? keys.sort() : keys.sort((a, b) => when(out[a]) - when(out[b]));
          order.slice(0, keys.length - spec.cap).forEach((k) => delete out[k]);
        }
        return out;
      }
      case 'max': return String(remote) > String(local) ? remote : local;
      case 'version': return verCmp(remote, local) > 0 ? remote : local;
      case 'min': return +remote > 0 && (!(+local > 0) || +remote < +local) ? remote : local;
      case 'or': return !!(local || remote);
      case 'maxEach': {
        if (!isMap(local) || !isMap(remote)) return isMap(remote) ? remote : local;
        const out = Object.assign({}, local);
        for (const k of Object.keys(remote)) out[k] = Math.max(+out[k] || 0, +remote[k] || 0);
        return out;
      }
      case 'latest': return isMap(remote) && isMap(local) ? ((+remote.at || 0) >= (+local.at || 0) ? Object.assign({}, remote, { n: Math.max(+remote.n || 0, +local.n || 0) }) : Object.assign({}, local, { n: Math.max(+remote.n || 0, +local.n || 0) })) : remote;
      default: return remote; // 'last': the account's copy is the newest
    }
  }
  /** Both copies joined: { key: value } of every remembered key either one holds. */
  function mergeMem(local, remote) {
    const out = {};
    for (const k of Object.keys(ACCOUNT_META)) {
      const v = mergeOne(k, local ? local[k] : undefined, remote ? remote[k] : undefined);
      if (v !== undefined && v !== null) out[k] = v;
    }
    return out;
  }
  const memOfMeta = () => { const o = {}; for (const k of Object.keys(ACCOUNT_META)) if (S.meta[k] !== undefined && S.meta[k] !== null) o[k] = S.meta[k]; return o; };
  /**
   * The account's memory (settings.mem) and this phone's (meta) made one. Both sides get what they lack; when the
   * account's copy lacks something this phone knows, the settings are marked to go up again. Returns true then.
   * later: on opening, before the account was heard: the new version waits (meta.memUp) for flushMem after the first
   * pull, so a phone left closed for a while never sends its older settings over newer ones with a newer stamp.
   */
  function joinMem(later) {
    if (!isMap(S.settings.mem)) S.settings.mem = {};
    const remote = S.settings.mem;
    const merged = mergeMem(memOfMeta(), remote);
    Object.assign(S.meta, merged);
    if (U.same(merged, remote)) { if (!later) delete S.meta.memUp; return false; } // the account has it all already
    S.settings.mem = merged;
    if (later) { S.meta.memUp = true; return true; }
    S.settings._updatedAt = Date.now();
    S.meta.settingsDirty = true;
    return true;
  }
  /** After the account was heard (cloud.js): what only this phone remembered goes up as a new version of the settings. */
  async function flushMem() {
    if (!S.meta.memUp) return false;
    delete S.meta.memUp;
    joinMem();
    S.settings._updatedAt = Date.now();
    S.meta.settingsDirty = true;
    markSettings();
    await rawKv('settings', S.settings);
    await rawKv('meta', S.meta);
    emit({ type: 'mem', keys: [] });
    return true;
  }
  /*
   * Every record that comes from outside this code (a backup file, the cloud, the phone's own database) passes
   * here before it is used: the screens put ids, times and counts into HTML, so a record whose fields are not
   * the plain shapes the app itself writes is repaired or dropped (null). A backup with a shift id that closes
   * an HTML attribute once could put its own markup into the page (security scan, 1 Nov 2026).
   */
  const SAFE_ID = /^[A-Za-z0-9_.:-]{1,120}$/;
  // an id is also a key of the engine's maps (per role, per payslip): never one of an object's own built-in names (a
  // backup with a role id __proto__ turned every pay sum into NaN, security scan 2 Nov 2026)
  const RESERVED = ['__proto__', 'constructor', 'prototype', 'hasOwnProperty', 'toString', 'valueOf'];
  const safeId = (v) => typeof v === 'string' && SAFE_ID.test(v) && !RESERVED.includes(v);
  const HHMM = /^\d{2}:\d{2}$/;
  const HEX = /^#[0-9a-f]{3,8}$/i;
  const SEVERITY = ['info', 'warn', 'critical', 'good'];
  const REFS = ['roleId', 'employerId', 'fileId', 'payslipId', 'shiftId', 'templateId'];
  // a role's emoji: exactly one (a flag, a skin tone, a joined family or a keycap count as one), so nothing but an
  // emoji ever reaches the page from this field
  const EMOJI = /^(?:\p{Regional_Indicator}{2}|[#*0-9]️?⃣|\p{Extended_Pictographic}[️\p{Emoji_Modifier}]*(?:‍\p{Extended_Pictographic}[️\p{Emoji_Modifier}]*)*)$/u;
  function cleanIcon(s) {
    if (typeof s !== 'string') return '';
    const t = s.trim(); if (!t || t.length > 32) return '';
    const first = typeof Intl !== 'undefined' && Intl.Segmenter ? (([...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(t)][0] || {}).segment || '') : Array.from(t)[0];
    return first.length <= 16 && EMOJI.test(first) ? first : '';
  }
  function safeRecord(store, r) {
    if (!r || typeof r !== 'object' || Array.isArray(r) || !safeId(r.id)) return null;
    for (const k of REFS) if (r[k] != null && r[k] !== '' && !safeId(r[k])) r[k] = null;
    // a role switch in a shift names a role too: kept only with a safe role id and a time
    if (r.splits != null) r.splits = Array.isArray(r.splits) ? r.splits.filter((x) => x && typeof x === 'object' && safeId(x.roleId) && Number.isFinite(+x.at)).map((x) => ({ ...x, at: +x.at })) : [];
    // a colour goes into a style attribute: a #hex string only, whatever its type (an array printed its own text there,
    // security review 2 Nov 2026)
    if (r.color != null && !(typeof r.color === 'string' && HEX.test(r.color))) r.color = '#888888';
    if (store === 'roles' && r.icon != null) r.icon = cleanIcon(r.icon) || null;
    // an employer's settings keep the types the app writes: numbers, switches, and short codes (a time, a mode). The
    // shift editor shows them, so a backup's markup in one never reaches the page (security scan, 2 Nov 2026)
    if (store === 'employers' && root.Defaults) {
      const def = root.Defaults.defaultEmployer(r.id);
      for (const k of Object.keys(def)) {
        if (k === 'id' || k === 'name' || r[k] == null) continue;
        const t = typeof def[k];
        if (t === 'number') r[k] = Number.isFinite(+r[k]) && typeof r[k] !== 'object' ? +r[k] : def[k];
        else if (t === 'boolean') r[k] = !!r[k];
        else if (t === 'string' && !(typeof r[k] === 'string' && /^[A-Za-z0-9:]{1,20}$/.test(r[k]))) r[k] = def[k];
      }
    }
    if (store === 'notifications') {
      // the home screen puts these into class and data attributes
      if (!SEVERITY.includes(r.severity)) r.severity = 'info';
      for (const k of ['type', 'cat']) if (r[k] != null && !safeId(r[k])) r[k] = null;
      r.createdAt = Number.isFinite(+r.createdAt) ? +r.createdAt : 0;
      if (r.data != null && (typeof r.data !== 'object' || Array.isArray(r.data))) r.data = null;
      if (r.data && r.data.year != null) r.data.year = Number.isInteger(+r.data.year) ? +r.data.year : null;
      r.read = !!r.read;
    }
    if (store === 'templates') {
      if (typeof r.startT !== 'string' || !HHMM.test(r.startT) || typeof r.endT !== 'string' || !HHMM.test(r.endT)) return null;
      if (r.breakMin != null && !Number.isFinite(+r.breakMin)) r.breakMin = 0; else if (r.breakMin != null) r.breakMin = +r.breakMin;
    }
    if (store === 'ledger' && !(root.Ledger && root.Ledger.clean(r))) return null; // signed shift log: its own shapes only
    if (store === 'dayRules' && !(typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date))) return null;
    if (store === 'payslips') {
      if (r.period != null && !(typeof r.period === 'string' && /^\d{4}-\d{2}$/.test(r.period))) r.period = null; // kept, shown without a month
      const c = r.summary && r.summary.counts;
      if (c && typeof c === 'object') for (const k of Object.keys(c)) c[k] = Number.isFinite(+c[k]) ? Math.max(0, Math.round(+c[k])) : 0;
      else if (r.summary && typeof r.summary === 'object') r.summary.counts = {};
    }
    return r;
  }
  const safeList = (store, list) => list.map((r) => safeRecord(store, r)).filter(Boolean);
  /** The phone's own notes (meta) from its database or a backup: the counts the screens print are numbers and the days
   *  are dates (a backup's games streak once put its own markup into the games sheet, security scan 2 Nov 2026). */
  function cleanMeta(m) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return {};
    const int = (v) => (Number.isFinite(+v) && typeof v !== 'object' ? Math.max(0, Math.floor(+v)) : 0);
    if (m.gameDays != null) {
      const g = m.gameDays && typeof m.gameDays === 'object' ? m.gameDays : {};
      m.gameDays = { last: typeof g.last === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g.last) ? g.last : '', n: int(g.n), best: int(g.best) };
    }
    if (m.games != null) {
      const g = m.games && typeof m.games === 'object' && !Array.isArray(m.games) ? m.games : {};
      m.games = {};
      for (const k of Object.keys(g)) if (/^[a-z]{1,20}$/.test(k)) m.games[k] = int(g[k]);
    }
    return m;
  }
  /** A stored payslip file: only a PDF or a picture is kept, decoded here (never fetched), with that type. */
  const FILE_TYPES = /^data:(application\/pdf|image\/(?:png|jpeg|webp|gif|heic|heif));base64,([A-Za-z0-9+/=\s]*)$/;

  async function rawPut(store, obj) {
    return run([store], 'readwrite', (t) => { if (t) t.objectStore(store).put(obj); });
  }
  async function rawDel(store, id) {
    return run([store], 'readwrite', (t) => { if (t) t.objectStore(store).delete(id); });
  }
  async function rawKv(key, value) {
    return rawPut('kv', { key, value });
  }
  async function saveAll() {
    return run(STORES, 'readwrite', (t) => {
      if (!t) return;
      for (const s of LIST_STORES) {
        const os = t.objectStore(s);
        os.clear();
        for (const x of S[s]) os.put(x);
      }
      const kv = t.objectStore('kv');
      kv.put({ key: 'settings', value: S.settings });
      kv.put({ key: 'meta', value: S.meta });
      kv.put({ key: 'activeShift', value: S.activeShift });
      kv.put({ key: 'schemaVersion', value: SCHEMA_VERSION });
    });
  }

  function emit(what) {
    for (const fn of listeners) { try { fn(what); } catch (e) { console.error(e); } }
  }
  function on(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  const clone = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));
  /** The same record, apart from its version stamps (updatedAt, createdAt, _syncedAt). A field left empty (null or '')
   *  is the same as no field: the editor writes overrides: null and overrideReason: '' into a shift that came from the
   *  timer or the sample data without them. (false is kept: a missing breakPaid means a paid break.) */
  const STAMPS = ['updatedAt', 'createdAt', '_syncedAt'];
  const bare = (r) => { const o = Object.assign({}, r); for (const k of STAMPS) delete o[k]; for (const k of Object.keys(o)) if (o[k] === null || o[k] === '') delete o[k]; return o; };
  const sameRecord = (a, b) => U.same(bare(a), bare(b));
  /* What was last saved, kept apart from the live objects: a caller that changes a saved object in place (a shallow
   * copy whose nested break was then edited) changed the very thing "the same as saved?" compared with, so a real
   * change was taken for no change and never saved (back from a break, 7 Nov 2026). Each record's saved form is kept
   * as text the moment it is loaded, saved or received; the running shift's and the settings' too. */
  const canon = (x) => { const k = (v) => (v && typeof v === 'object' ? (Array.isArray(v) ? v.map(k) : Object.keys(v).sort().reduce((o, n) => ((o[n] = k(v[n])), o), {})) : v); return JSON.stringify(k(x === undefined ? null : x)); };
  const savedRec = new WeakMap();
  const markRec = (r) => { if (r && typeof r === 'object') savedRec.set(r, canon(bare(r))); return r; };
  let savedActive = 'null', savedSettings = null;
  const markActive = () => { savedActive = canon(S.activeShift); };
  const markSettings = () => { savedSettings = clone(S.settings); };
  const find =(store, id) => S[store].find((x) => x.id === id);

  /**
   * Apply a group of operations as one undoable step.
   * ops: [{store, put: obj} | {store, del: id}]
   */
  async function apply(ops, label, opts) {
    opts = opts || {};
    const inverse = [];
    const now = Date.now();
    const writes = []; // [store, record] or [store, null, id] for a delete
    const pend = S.meta.pendingDeletes || (S.meta.pendingDeletes = []);
    let metaChanged = false, settingsChanged = false, activeChanged = false;
    const shiftChanges = []; // [before, after] of each shift, for the signed shift log (shift-log.js)
    for (const op of ops) {
      const arr = S[op.store];
      if (op.store && APPEND_ONLY.includes(op.store) && (op.del || (op.put && arr.some((x) => x.id === op.put.id)))) continue;
      if (op.put) {
        const obj = op.put;
        // the record as it is already (a save with nothing changed): no new version, no upload, no undo step
        const had = obj.id ? arr.find((x) => x.id === obj.id) : null;
        if (had && had !== obj && (savedRec.has(had) ? savedRec.get(had) === canon(bare(obj)) : sameRecord(had, obj))) continue;
        if (!obj.id) obj.id = U.uid();
        if (!obj.createdAt) obj.createdAt = now;
        obj.updatedAt = now;
        const i = arr.findIndex((x) => x.id === obj.id);
        inverse.push(i >= 0 ? { store: op.store, put: clone(arr[i]) } : { store: op.store, del: obj.id });
        if (op.store === 'shifts') shiftChanges.push([i >= 0 ? clone(arr[i]) : null, obj]);
        if (i >= 0) arr[i] = obj; else arr.push(obj);
        markRec(obj);
        writes.push([op.store, obj]);
        if (op.store === 'payslips' && obj.fileId) freshFiles.delete(obj.fileId); // its file is named now (sweepFiles)
        const pi = pend.findIndex((d) => d.store === op.store && d.id === obj.id);
        if (pi >= 0) { pend.splice(pi, 1); metaChanged = true; }
      } else if (op.del) {
        const i = arr.findIndex((x) => x.id === op.del);
        if (i < 0) continue;
        inverse.push({ store: op.store, put: clone(arr[i]) });
        if (op.store === 'shifts') shiftChanges.push([clone(arr[i]), null]);
        arr.splice(i, 1);
        writes.push([op.store, null, op.del]);
        if (SYNC_STORES.includes(op.store)) { pend.push({ store: op.store, id: op.del, at: now }); metaChanged = true; }
      } else if (op.meta) {
        // a value kept on this phone that changes together with the records (a role's photo): saved and undone with them
        const k = op.meta.key, was = S.meta[k];
        if (U.same(was, op.meta.value)) continue;
        inverse.push({ meta: { key: k, value: was === undefined ? undefined : clone(was) } });
        if (op.meta.value === undefined) delete S.meta[k]; else S.meta[k] = op.meta.value;
        metaChanged = true;
      } else if ('active' in op) {
        // the running shift, in the same step as the records: the end of a shift saves it and stops the timer in one
        // write, and its undo brings the timer back as it was (two writes lost the shift on undo, and a crash between
        // them left the timer running with the shift saved: ending it again saved it twice)
        const next = op.active == null ? null : op.active;
        if (canon(next) === canon(S.activeShift)) continue;
        inverse.push({ active: clone(S.activeShift) });
        S.activeShift = next;
        S.meta.activeUpdatedAt = now;
        S.meta.activeDirty = true;
        activeChanged = true; metaChanged = true;
      } else if (op.setting) {
        // a setting that changes together with the records (a workplace code's work week): saved and undone with them
        const p = op.setting.path, last = p[p.length - 1];
        let o = S.settings;
        for (const k of p.slice(0, -1)) o = o[k] && typeof o[k] === 'object' ? o[k] : (o[k] = {});
        if (U.same(o[last], op.setting.value)) continue;
        inverse.push({ setting: { path: p.slice(), value: o[last] === undefined ? undefined : clone(o[last]) } });
        if (op.setting.value === undefined) delete o[last]; else o[last] = op.setting.value;
        settingsChanged = true;
      }
    }
    // nothing differs from what is saved: nothing is written, sent, logged or offered to undo (null: the caller says so)
    if (!writes.length && !metaChanged && !settingsChanged) return null;
    if (settingsChanged) { S.settings._updatedAt = now; S.meta.settingsDirty = true; S.meta.settingsEditedAt = now; metaChanged = true; }
    await run([...new Set(ops.map((o) => o.store).filter(Boolean).concat(['kv']))], 'readwrite', (t) => {
      if (!t) return;
      for (const [st, rec, id] of writes) { if (rec) t.objectStore(st).put(rec); else t.objectStore(st).delete(id); }
      if (metaChanged) t.objectStore('kv').put({ key: 'meta', value: S.meta });
      if (settingsChanged) t.objectStore('kv').put({ key: 'settings', value: S.settings });
      if (activeChanged) t.objectStore('kv').put({ key: 'activeShift', value: S.activeShift });
    });
    if (activeChanged) markActive();
    if (settingsChanged) emit({ type: 'settings', keys: [...new Set(ops.filter((o) => o.setting).map((o) => o.setting.path[0]))] });
    if (label && opts.undo !== false) {
      undoStack.push({ label, ops: inverse.reverse() });
      // the oldest step can no longer be undone: a payslip it would bring back is gone for good, and so is its file
      if (undoStack.length > 30 && stepFiles(undoStack.shift()).length) sweepSoon();
    }
    // a payslip saved, deleted or undone: a file nothing can show any more goes (one kept for an undo stays)
    if (ops.some((o) => o.store === 'payslips')) sweepSoon();
    // every change to a worked shift (the timer, the editor, an undo, an import) gets its record in the signed log
    if (shiftChanges.length && root.ShiftLog) root.ShiftLog.onShifts(shiftChanges, opts.via);
    emit({ type: 'data', stores: ops.map((o) => o.store).filter(Boolean), active: activeChanged || undefined });
    return !!(label && opts.undo !== false); // (null is kept for "nothing changed")
  }

  /* ---------------- cloud sync hooks ----------------
   * Records carry updatedAt (set on every local change) and _syncedAt
   * (the version known to be in the cloud). A record is "dirty" when they differ.
   * Deletions are queued in meta.pendingDeletes and sent as tombstones. */
  async function applyRemote(ops) {
    if (!ops.length) return;
    const writes = [];
    // a record taken from the account settles this phone's tombstone of it: the account's version stands (else the
    // refused tombstone was sent again with every push, a sync error for ever, 1.39 review)
    const pend = S.meta.pendingDeletes || [];
    const before = pend.length;
    for (const op of ops) {
      const id = op.put ? op.put.id : op.del;
      for (let i = pend.length - 1; i >= 0; i--) if (pend[i].store === op.store && pend[i].id === id) pend.splice(i, 1);
    }
    const metaChanged = pend.length !== before;
    for (const op of ops) {
      const arr = S[op.store];
      if (APPEND_ONLY.includes(op.store) && (op.del || (op.put && arr.some((x) => x.id === op.put.id)))) continue; // never removed or replaced
      if (op.put) {
        const obj = safeRecord(op.store, Object.assign({}, op.put, { _syncedAt: op.put.updatedAt }));
        if (!obj) continue; // a cloud record of a shape the app never writes is not taken in
        const i = arr.findIndex((x) => x.id === obj.id);
        if (i >= 0) arr[i] = obj; else arr.push(obj);
        markRec(obj);
        writes.push([op.store, obj]);
      } else if (op.del) {
        const i = arr.findIndex((x) => x.id === op.del);
        if (i >= 0) arr.splice(i, 1);
        writes.push([op.store, null, op.del]);
      }
    }
    await run([...new Set(ops.map((o) => o.store).concat(metaChanged ? ['kv'] : []))], 'readwrite', (t) => {
      if (!t) return;
      for (const [st, rec, id] of writes) { if (rec) t.objectStore(st).put(rec); else t.objectStore(st).delete(id); }
      if (metaChanged) t.objectStore('kv').put({ key: 'meta', value: S.meta });
    });
    // (a payslip deleted here and kept for its undo, or deleted on another phone: its file goes with the undo)
    if (undoStack.some((s) => stepFiles(s).length) || ops.some((o) => o.store === 'payslips')) sweepSoon();
    undoStack.length = 0; // remote changes invalidate local undo history
    emit({ type: 'data', remote: true, stores: ops.map((o) => o.store) });
  }
  /** After a successful push: remember which versions are in the cloud (silent). */
  async function markSynced(items, deletes) {
    const recs = [];
    for (const it of items) {
      const rec = S[it.store].find((x) => x.id === it.id);
      if (rec && rec.updatedAt === it.at) { rec._syncedAt = it.at; recs.push([it.store, rec]); }
    }
    if (deletes && deletes.length) {
      S.meta.pendingDeletes = (S.meta.pendingDeletes || []).filter((d) => !deletes.some((x) => x.store === d.store && x.id === d.id && x.at === d.at));
    }
    await run([...new Set(items.map((x) => x.store).concat(['kv']))], 'readwrite', (t) => {
      if (!t) return;
      for (const [st, rec] of recs) t.objectStore(st).put(rec);
      t.objectStore('kv').put({ key: 'meta', value: S.meta });
    });
  }
  function dirtyRecords() {
    const out = [];
    for (const st of SYNC_STORES) for (const r of S[st]) if ((r.updatedAt || 0) !== r._syncedAt) out.push({ store: st, rec: r });
    return out;
  }
  /** This phone has never synced with the signed-in account: offer every local record to it. */
  async function forgetSyncState() {
    for (const st of SYNC_STORES) for (const r of S[st]) delete r._syncedAt;
    await saveAll();
  }
  /** Mark every local record dirty with a fresh timestamp (used to make the cloud match this device). */
  async function touchAll() {
    const now = Date.now();
    for (const st of SYNC_STORES) for (const r of S[st]) { r.updatedAt = now; delete r._syncedAt; }
    S.settings._updatedAt = now;
    S.meta.settingsDirty = true;
    await saveAll();
  }
  async function applyRemoteSettings(remote, localOnlyKeys) {
    const keep = {};
    for (const k of localOnlyKeys) keep[k] = S.settings[k];
    S.settings = mergeDeep(root.Defaults.defaultSettings(), remote);
    const plain = root.Defaults.defaultSettings();
    for (const k of localOnlyKeys) {
      if (keep[k] !== undefined) S.settings[k] = keep[k];
      // a phone-only setting with no default (workGeo) that came from the account anyway: not taken
      else if (plain[k] === undefined) delete S.settings[k];
    }
    S.meta.settingsDirty = false;
    joinMem(); // what the account remembers comes to this phone; what only this phone knew goes up again
    markSettings();
    await rawKv('settings', S.settings);
    await rawKv('meta', S.meta);
    emit({ type: 'settings', remote: true });
  }
  async function applyRemoteActive(a, u) {
    S.activeShift = a;
    markActive();
    S.meta.activeUpdatedAt = u;
    S.meta.activeDirty = false;
    await rawKv('activeShift', a);
    await rawKv('meta', S.meta);
    emit({ type: 'active', remote: true });
  }
  const put = (store, obj, label, opts) => apply([{ store, put: obj }], label, opts);
  const del = (store, id, label) => apply([{ store, del: id }], label);
  async function undo() {
    const step = undoStack.pop();
    if (!step) return null;
    // an ended shift brought back while another one runs (started since): it would replace the new one
    if (step.ops.some((o) => 'active' in o && o.active) && S.activeShift) return null;
    await apply(step.ops, null, { undo: false });
    return step.label;
  }
  function canUndo() { return undoStack.length > 0; }

  async function setSettings(patchFn, label) {
    const before = clone(S.settings);
    patchFn(S.settings);
    // which settings changed (the screen may need only a new look, not a new calculation)
    const was = savedSettings || before; // as last saved: a setting changed in place before this call still counts
    const keys = [...new Set(Object.keys(was).concat(Object.keys(S.settings)))].filter((k) => k !== '_updatedAt' && !U.same(was[k], S.settings[k]));
    // the same settings again (a tap on the choice already made, a save with nothing new): nothing is written or sent,
    // and the screens are not calculated again
    if (!keys.length) return;
    // only what stays on this phone (the code lock, the AI key, the backup dates): saved here, not a new version for the
    // account (each automatic backup sent the whole settings to the cloud)
    if (keys.some((k) => !LOCAL_SETTINGS.includes(k))) {
      S.settings._updatedAt = Date.now();
      S.meta.settingsDirty = true;
      S.meta.settingsEditedAt = S.settings._updatedAt; // edited here (the account's memory, settings.mem, is not an edit)
      await rawKv('meta', S.meta);
    }
    await rawKv('settings', S.settings);
    markSettings();
    if (label) {
      undoStack.push({ label, ops: [], settings: before });
    }
    emit({ type: 'settings', keys });
  }
  async function setMeta(patch) {
    Object.assign(S.meta, patch);
    if ('cloudUid' in patch) keepHint();
    // an answer, a "seen" or something learned: also in the account's memory (settings.mem), for the other phones
    const mem = Object.keys(patch).filter((k) => ACCOUNT_META[k]);
    if (mem.length) {
      const m = Object.assign({}, isMap(S.settings.mem) ? S.settings.mem : {});
      for (const k of mem) { if (patch[k] === undefined || patch[k] === null) delete m[k]; else m[k] = clone(patch[k]); }
      if (!U.same(m, S.settings.mem)) {
        S.settings.mem = m;
        S.settings._updatedAt = Date.now();
        S.meta.settingsDirty = true;
        await rawKv('settings', S.settings);
        markSettings();
      }
    }
    await rawKv('meta', S.meta);
    if (mem.length) emit({ type: 'mem', keys: mem });
  }
  async function setActive(a) {
    if (canon(a) === savedActive) return; // the running shift as last saved: no new version for the other phones
    S.activeShift = a;
    markActive();
    S.meta.activeUpdatedAt = Date.now();
    S.meta.activeDirty = true;
    await rawKv('meta', S.meta);
    await rawKv('activeShift', a);
    emit({ type: 'active' });
  }
  // undo of a settings step
  const _undo = undo;
  async function undoAny() {
    const step = undoStack[undoStack.length - 1];
    if (step && step.settings) {
      undoStack.pop();
      S.settings = Object.assign(step.settings, { mem: S.settings.mem }); // an undone setting never takes back an answer given since
      S.settings._updatedAt = Date.now();
      markSettings();
      S.meta.settingsDirty = true;
      S.meta.settingsEditedAt = S.settings._updatedAt;
      await rawKv('meta', S.meta);
      await rawKv('settings', S.settings);
      emit({ type: 'settings' });
      return step.label;
    }
    return _undo();
  }

  /* ---------------- files (payslip images / PDFs) ----------------
   * A payslip's file (a photo of it: a name, an ID number, a bank account, the pay) stays on the phone only while
   * something can still show it: a saved payslip that names it, or an undo step that would bring such a payslip back.
   * A payslip deleted for good (the undo gone: 30 steps later, a change from another phone, a restore, the app
   * opened again, or the undo of its own save) leaves no file behind, and neither does a read that was never saved.
   * Before, every file read stayed on the phone and in "backup with files" after the payslip was deleted (intake P1).
   * The sweep reads the payslips on the phone too (a record the app could not load still names its file), and a file
   * stored a moment ago for a payslip being saved waits for it (freshFiles). */
  const freshFiles = new Map(); // id → when it was stored, until a payslip names it (at most 10 minutes)
  const FRESH_MS = 10 * 60 * 1000;
  async function putFile(id, blob, name, type) {
    freshFiles.set(id, Date.now());
    await rawPut('files', { id, blob, name, type, at: Date.now() });
  }
  const stepFiles = (step) => (step && step.ops || []).filter((o) => o.store === 'payslips' && o.put && o.put.fileId).map((o) => o.put.fileId);
  /** Deletes every stored file no payslip names and no undo step can bring back; returns how many went. */
  async function sweepFiles() {
    if (memoryOnly) return 0;
    let keysReq = null, slipsReq = null;
    await run(['files', 'payslips'], 'readonly', (t) => {
      if (!t) return;
      keysReq = t.objectStore('files').getAllKeys();
      slipsReq = t.objectStore('payslips').getAll();
    });
    const ids = (keysReq && keysReq.result) || [];
    if (!ids.length) return 0;
    // what names a file is gathered after the read, right before the delete (nothing awaits in between)
    const keep = new Set();
    const now = Date.now();
    for (const [id, at] of freshFiles) { if (now - at < FRESH_MS) keep.add(id); else freshFiles.delete(id); }
    for (const p of S.payslips.concat((slipsReq && slipsReq.result) || [])) if (p && p.fileId) keep.add(p.fileId);
    for (const step of undoStack) for (const id of stepFiles(step)) keep.add(id);
    const gone = ids.filter((id) => !keep.has(id));
    if (gone.length) await run(['files'], 'readwrite', (t) => { if (t) for (const id of gone) t.objectStore('files').delete(id); });
    return gone.length;
  }
  // a sweep soon after a change that may have let a payslip go for good (several changes in a row: one sweep)
  let sweepTimer = null;
  function sweepSoon(ms) {
    clearTimeout(sweepTimer);
    sweepTimer = setTimeout(() => { sweepTimer = null; sweepFiles().catch((e) => console.warn('file sweep', e)); }, ms == null ? 1500 : ms);
    if (sweepTimer && sweepTimer.unref) sweepTimer.unref(); // (a test in node does not wait for it)
  }
  async function getFile(id) {
    let req = null;
    await run(['files'], 'readonly', (t) => { if (t) req = t.objectStore('files').get(id); });
    return req ? req.result : undefined;
  }
  async function delFile(id) { return rawDel('files', id); }

  /* ---------------- backup & restore ---------------- */
  function blobToDataUrl(blob) {
    return new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
  }
  function dataUrlToBlob(url) {
    const m = typeof url === 'string' && FILE_TYPES.exec(url);
    if (!m) throw new Error('not a pdf or picture');
    const bin = atob(m[2].replace(/\s/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: m[1] });
  }
  async function exportBackup(includeFiles) {
    const out = {
      app: 'shiftpay', schemaVersion: SCHEMA_VERSION, appVersion: root.APP_VERSION, exportedAt: new Date().toISOString(),
      // keys stay out of files: the AI key, the Shaati Plus purchase code (a shared backup would give it away), and the
      // code lock: its hash over a 4-8 digit code is found in seconds by trying them all (security scan, 2 Nov 2026)
      settings: Object.assign({}, S.settings, { ai: Object.assign({}, S.settings.ai, { apiKey: '' }), lock: { enabled: false, hash: null, salt: null, bioId: null, timeoutMin: (S.settings.lock || {}).timeoutMin || 1 }, plusKey: '' }),
      // (and not the pay card's or the roles' own photos: big, and private if the file is shared)
      meta: Object.fromEntries(Object.entries(S.meta).filter(([k]) => !/^plus/.test(k) && k !== 'skinPhoto' && k !== 'rolePhotos' && k !== 'adminUid')), activeShift: S.activeShift,
    };
    for (const s of LIST_STORES) out[s] = S[s];
    if (includeFiles) {
      const files = await getAll('files');
      out.files = [];
      for (const f of files) out.files.push({ id: f.id, name: f.name, type: f.type, data: await blobToDataUrl(f.blob) });
    }
    return out;
  }
  /*
   * A backup is a file from outside the app (maybe old, maybe edited by hand, maybe damaged), so it is
   * cleaned before anything is replaced: lists must be lists of records with an id, shifts and entries
   * must make sense, pay rates must be numbers, and there is a limit to how much a file may hold.
   * Then the whole thing is calculated once on the side: a file the app can't calculate is refused and
   * the data on the phone stays as it was.
   */
  const MAX_RECORDS = 50000;
  const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
  function cleanList(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const x of list) {
      if (!isObj(x) || typeof x.id !== 'string' || !x.id || x.id.length > 120 || seen.has(x.id)) continue;
      seen.add(x.id);
      out.push(x);
      if (out.length >= MAX_RECORDS) break;
    }
    return out;
  }
  function cleanIncoming(inc) {
    const E = root.Engine;
    inc.settings = isObj(inc.settings) ? inc.settings : {};
    inc.meta = cleanMeta(isObj(inc.meta) ? inc.meta : {});
    if (!isObj(inc.activeShift) || !Number.isFinite(inc.activeShift.start) || inc.activeShift.start > Date.now() + 60000) inc.activeShift = null;
    for (const s of LIST_STORES) inc[s] = safeList(s, cleanList(inc[s]));
    inc.shifts = inc.shifts.filter((x) => E.validShift(x));
    inc.entries = inc.entries.filter((x) => E.validEntry(x));
    const okDay = (k) => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
    inc.roles = inc.roles.filter((r) => {
      // a role without usable rates is kept with rate 0, so it shows up (as below the minimum) and can be fixed
      r.rates = (Array.isArray(r.rates) ? r.rates : []).filter((x) => isObj(x) && okDay(x.from) && Number.isFinite(+x.rate) && +x.rate >= 0 && +x.rate < 10000).map((x) => Object.assign({}, x, { rate: +x.rate }));
      if (typeof r.name !== 'string') r.name = String(r.name == null ? '' : r.name);
      r.name = r.name.slice(0, 60);
      if (!r.rates.length) r.rates = [{ from: '2000-01-01', rate: 0 }];
      return true;
    });
    inc.employers = inc.employers.map((e) => Object.assign(root.Defaults.defaultEmployer(e.id), e, { name: String(e.name == null ? '' : e.name).slice(0, 60) }));
    return inc;
  }
  /** The settings of a backup file (anyone may have made it), against the defaults: a known field keeps its kind (a
   *  number stays a number or a number's text, a yes/no or a text stays a plain value, a group a group), else it is dropped and the default
   *  stands; a field the defaults do not know is kept as it is; __proto__, constructor and prototype never pass. Values
   *  put into the page are escaped there too (UI.esc); this keeps a crafted file from breaking the screens. */
  function cleanSettings(over, base) {
    const out = {};
    if (!isObj(over)) return out;
    for (const k of Object.keys(over)) {
      if (BAD_KEYS.includes(k)) continue;
      const d = isObj(base) ? base[k] : undefined, v = over[k];
      const num = (x) => typeof x === 'number' && Number.isFinite(x);
      if (d === undefined || d === null) out[k] = isObj(v) ? cleanSettings(v, null) : v;
      else if (isObj(d)) { if (isObj(v)) out[k] = cleanSettings(v, d); }
      else if (Array.isArray(d)) { if (Array.isArray(v)) out[k] = v.filter((x) => x == null || typeof x !== 'object' || Array.isArray(x) || isObj(x)).map((x) => (isObj(x) ? cleanSettings(x, null) : x)); }
      else if (typeof d === 'number') { if (num(v) || v === '' || v === null || (typeof v === 'string' && v.length < 30 && v.trim() !== '' && Number.isFinite(+v))) out[k] = v; }
      // (a yes/no or a text field: any plain value; some hold a third state such as null or a word)
      else if (typeof d === 'boolean' || typeof d === 'string') { if (v === null || (typeof v !== 'object' && typeof v !== 'function' && v !== undefined)) out[k] = v; }
      else out[k] = v;
    }
    return out;
  }
  /** mode: 'replace' | 'merge' */
  async function importBackup(json, mode) {
    if (!isObj(json) || json.app !== 'shiftpay') throw root.U.oops('הקובץ אינו גיבוי של האפליקציה');
    if ((+json.schemaVersion || 1) > SCHEMA_VERSION) throw root.U.oops('הגיבוי נוצר בגרסה חדשה יותר של האפליקציה. עדכן קודם את האפליקציה.');
    const incoming = { settings: json.settings, meta: json.meta || {}, activeShift: json.activeShift || null };
    for (const s of LIST_STORES) incoming[s] = json[s] || [];
    cleanIncoming(incoming);
    runMigrations(incoming, +json.schemaVersion || 1);
    // (after the migrations, which bring an older file's settings to today's shape)
    incoming.settings = cleanSettings(incoming.settings, root.Defaults.defaultSettings());
    // calculate it once on the side; a file that can't be calculated is refused before anything changes
    try {
      const trial = root.Engine.buildModel({
        settings: mergeDeep(root.Defaults.defaultSettings(), incoming.settings), employers: incoming.employers.length ? incoming.employers : [root.Defaults.defaultEmployer()],
        roles: incoming.roles, dayRules: incoming.dayRules, shifts: incoming.shifts, entries: incoming.entries,
      });
      root.Engine.totals(trial, '2000-01-01', '2100-12-31');
    } catch (e) {
      console.warn('backup refused', e);
      throw root.U.oops('הקובץ פגום ואי אפשר לשחזר ממנו. הנתונים בטלפון לא השתנו.');
    }
    // the data as it is now is kept inside the app first, so a wrong file or a wrong choice can be undone
    try { await snapshot('before'); } catch (e) { console.warn('copy before restore skipped', e); }
    const keepKey = S.settings && S.settings.ai ? S.settings.ai.apiKey : '';
    const keepPlus = (S.settings && S.settings.plusKey) || '';
    // the code lock is this phone's: a backup never turns it off, changes the code or brings another phone's
    const keepLock = Object.assign({}, root.Defaults.defaultSettings().lock, S.settings && S.settings.lock);
    const keepAccount = {};
    for (const k of ACCOUNT_SETTINGS) keepAccount[k] = S.settings ? S.settings[k] : undefined;
    for (const s of SYNC_STORES) for (const x of incoming[s]) delete x._syncedAt; // that sync state belongs to the device that made the backup
    if (mode === 'replace') {
      S.settings = mergeDeep(root.Defaults.defaultSettings(), incoming.settings || {});
      S.settings.ai.apiKey = keepKey;
      S.settings.lock = keepLock;
      S.settings.plusKey = keepPlus;
      const def = root.Defaults.defaultSettings();
      for (const k of ACCOUNT_SETTINGS) {
        const v = keepAccount[k] !== undefined ? keepAccount[k] : def[k];
        if (v === undefined) delete S.settings[k];
        else S.settings[k] = JSON.parse(JSON.stringify(v));
      }
      // keep this phone's account link and sync bookkeeping; take everything else from the backup
      const device = {};
      for (const k of DEVICE_META) if (S.meta[k] !== undefined) device[k] = S.meta[k];
      S.meta = Object.assign({}, incoming.meta);
      for (const k of DEVICE_META.concat(SYNC_META)) delete S.meta[k];
      Object.assign(S.meta, device);
      S.activeShift = incoming.activeShift;
      S.meta.activeUpdatedAt = Date.now();
      S.meta.activeDirty = true;
      for (const s of LIST_STORES) S[s] = incoming[s];
      await run(['files'], 'readwrite', (t) => { if (t) t.objectStore('files').clear(); });
    } else {
      for (const s of LIST_STORES) {
        const ids = new Set(S[s].map((x) => x.id));
        for (const x of incoming[s]) if (!ids.has(x.id)) S[s].push(x);
      }
    }
    if (!S.employers.length) S.employers = [root.Defaults.defaultEmployer()];
    // a backup without any job still leaves something to start a shift with (at the legal minimum)
    if (!S.roles.some((r) => !r.archived)) {
      let rate = 0;
      try { rate = root.Engine.minWageFor(S.settings, root.U.todayKey()).hourly || 0; } catch (e) { /* keep 0 */ }
      S.roles.push({ id: 'r_' + root.U.uid(), name: 'העבודה שלי', color: root.Defaults.ROLE_COLORS[0], employerId: S.employers[0].id, rates: [{ from: '2000-01-01', rate }], archived: false });
    }
    if (mode === 'replace') {
      // The restore itself is the newest version of everything, also when it was made offline or before the account
      // connected (1.39 review: the account's newer copies came back over it on reconnect). Every record and the
      // settings get the restore's time, and an account linked to this phone learns what the restore removed once it
      // answers (cloud.js settleRestore, then the flag goes).
      const now = Date.now();
      for (const s of SYNC_STORES) for (const r of S[s]) { r.updatedAt = now; delete r._syncedAt; }
      S.settings._updatedAt = now;
      S.meta.settingsDirty = true;
      if (S.meta.cloudUid) S.meta.restorePending = now;
    }
    for (const s of LIST_STORES) S[s].forEach(markRec);
    markActive(); markSettings();
    await saveAll();
    for (const f of json.files || []) {
      if (!f || !safeId(f.id)) continue;
      try { const b = dataUrlToBlob(f.data); await putFile(f.id, b, String(f.name || '').slice(0, 120), b.type); } catch (e) { console.warn('file restore skipped', e); }
      freshFiles.delete(f.id); // (a file in the backup is kept only if a payslip names it: older backups carried others)
    }
    undoStack.length = 0;
    sweepSoon();
    emit({ type: 'restore', mode });
  }
  /* ---------------- snapshots: automatic copies kept inside the app ----------------
   * Until 1.44.4 the automatic backup put a file in the phone's Downloads every week or month, with no tap (users told
   * the owner "the app downloads something to my phone"). Nothing automatic leaves the app now: the copies are kept in
   * this database ('snaps'), up to SNAP_KEEP automatic ones plus the one taken just before a restore. They hold what a
   * backup file holds without the payslip files (exportBackup(false): no AI key, no lock, no Plus code), and they live
   * only on this phone: uninstalling the app or clearing its data removes them, as "delete everything" and signing
   * out do (wipe). Only a tap on "download" or "share" makes a file. */
  const SNAP_KEEP = { auto: 4, before: 1 };
  const SNAP_MAX = 12 * 1024 * 1024; // one copy bigger than this is not kept (characters of JSON)
  const SNAP_ROOM = 20 * 1024 * 1024; // free space the phone keeps after a copy
  let snapMeta = []; // what the settings list shows, newest first: { id, kind, at, shifts, size }
  const metaOf = (r) => ({ id: r.id, kind: r.kind, at: r.at, shifts: r.shifts, size: r.size });
  async function loadSnaps() {
    try { snapMeta = (await getAll('snaps')).filter((r) => r && typeof r.id === 'string' && Number.isFinite(r.at)).map(metaOf).sort((a, b) => b.at - a.at); } catch (e) { snapMeta = []; }
  }
  /** The copies kept in the app, newest first (metadata only). */
  function snaps() { return snapMeta.slice(); }
  /** How much room the phone has left for this origin (Infinity when the browser does not say). */
  async function freeRoom() {
    try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); if (Number.isFinite(e.quota) && Number.isFinite(e.usage)) return e.quota - e.usage; } } catch (e) { /* unknown */ }
    return Infinity;
  }
  async function dropSnap(id) {
    await rawDel('snaps', id);
    snapMeta = snapMeta.filter((m) => m.id !== id);
  }
  /** Keeps a copy of the data as it is now. kind: 'auto' (the weekly or monthly copy) or 'before' (just before a
   *  restore). Returns the copy's metadata, or null when none was kept (switched off, the demo, nothing to keep, the
   *  phone keeps no database, too big, no room). Never makes a file. */
  async function snapshot(kind) {
    kind = kind === 'before' ? 'before' : 'auto';
    const B = (S.settings && S.settings.backup) || {};
    if (memoryOnly || !S.settings || S.settings.demo || B.autoEvery === 'off') return null;
    if (!S.shifts.length && !S.entries.length && !S.payslips.length) return null;
    const json = JSON.stringify(await exportBackup(false));
    if (json.length > SNAP_MAX) return null;
    // the oldest copies of this kind go first: to stay within the count, then while the phone is short of room
    const same = snapMeta.filter((m) => m.kind === kind).sort((a, b) => a.at - b.at);
    while (same.length >= SNAP_KEEP[kind]) await dropSnap(same.shift().id);
    while ((await freeRoom()) < json.length * 2 + SNAP_ROOM) {
      if (!same.length) return null;
      await dropSnap(same.shift().id);
    }
    const rec = { id: 'snap_' + root.U.uid(), kind, at: Date.now(), shifts: S.shifts.length, size: json.length, json };
    await rawPut('snaps', rec);
    if (memoryOnly) return null; // (the database stopped working while saving)
    snapMeta = [metaOf(rec)].concat(snapMeta.filter((m) => m.id !== rec.id)).sort((a, b) => b.at - a.at);
    return metaOf(rec);
  }
  /** The weekly or monthly copy, when it is due (on opening the app). Users from before this change whose file
   *  download was due get this copy instead: nothing is downloaded. */
  async function autoSnapshot(now) {
    const B = (S.settings && S.settings.backup) || {};
    if (!B.autoEvery || B.autoEvery === 'off' || S.settings.demo) return null;
    const days = B.autoEvery === 'monthly' ? 30 : 7;
    const last = snapMeta.filter((m) => m.kind === 'auto').reduce((a, m) => Math.max(a, m.at), 0);
    if ((now || Date.now()) - last < days * root.U.DAY) return null;
    const m = await snapshot('auto');
    if (m) await setSettings((s) => { s.backup.lastAuto = m.at; });
    return m;
  }
  /** One copy's data, as a backup file holds it (for importBackup). */
  async function snapData(id) {
    let req = null;
    await run(['snaps'], 'readonly', (t) => { if (t) req = t.objectStore('snaps').get(id); });
    const rec = req && req.result;
    if (!rec || typeof rec.json !== 'string') throw root.U.oops('העותק הזה כבר לא שמור בטלפון.');
    return JSON.parse(rec.json);
  }
  /** Removes every copy (the automatic copies switched off). */
  async function dropSnaps() {
    await run(['snaps'], 'readwrite', (t) => { if (t) t.objectStore('snaps').clear(); });
    snapMeta = [];
  }
  /* ---------------- parked: an account's phone-only items while it is signed out ----------------
   * Signing out empties the phone, and what the account holds comes back with the next sign-in. Some things never go
   * to the account: the payslip files (a photo or PDF with a name, an ID number, a bank account), the raw text read
   * from them, the Claude API key, the code lock and this phone's own photos. Signing out used to delete them for good
   * (the user's 3 payslip files, 23 Nov 2026), while the question said everything stays in the account. Now they are
   * parked here under the account's id, out of every screen, backup and sweep, and come back only when the SAME account
   * signs in on this phone again (Cloud.connect). Another account never gets them: unpark reads only its own uid.
   * When the account's key could be read (cloud.js vaultKey: a random key kept in the account itself, kv/vault), every
   * parked item is encrypted with it (AES-GCM), so the phone alone holds only ciphertext and the key is only in the
   * account; without a connection they are parked as they are, still under the uid. Nothing parked ever leaves the phone.
   * Records: { id: uid + '/data' | uid + '/f/' + fileId, uid, at, enc, iv, b } (b: the base64 of the bytes). */
  const PARK_META = ['skinPhoto', 'rolePhotos'];
  const subtle = () => (root.crypto && root.crypto.subtle) || null;
  function toB64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function fromB64(b) {
    const s = atob(b);
    const out = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
    return out;
  }
  // one item as bytes: a 4-byte length, its JSON head, then the file's own bytes (if any)
  function pack(head, body) {
    const h = new TextEncoder().encode(JSON.stringify(head));
    const b = body || new Uint8Array(0);
    const out = new Uint8Array(4 + h.length + b.length);
    new DataView(out.buffer).setUint32(0, h.length);
    out.set(h, 4); out.set(b, 4 + h.length);
    return out;
  }
  function unpack(bytes) {
    const n = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0);
    return { head: JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))), body: bytes.subarray(4 + n) };
  }
  // (the record's id is bound into the encryption: an item copied under another id or account does not open)
  async function seal(uid, id, bytes, key, at) {
    const rec = { id: uid + id, uid, at, enc: false, iv: '', b: '' };
    if (key && subtle()) {
      const iv = root.crypto.getRandomValues(new Uint8Array(12));
      rec.b = toB64(new Uint8Array(await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(rec.id) }, key, bytes)));
      rec.iv = toB64(iv); rec.enc = true;
    } else rec.b = toB64(bytes);
    return rec;
  }
  async function unseal(rec, key) {
    const bytes = fromB64(rec.b);
    if (!rec.enc) return bytes;
    return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: fromB64(rec.iv), additionalData: new TextEncoder().encode(rec.id) }, key, bytes));
  }
  async function fileBytes(blob) {
    if (blob && typeof blob.arrayBuffer === 'function') return { bytes: new Uint8Array(await blob.arrayBuffer()), str: false };
    return { bytes: new TextEncoder().encode(String(blob == null ? '' : blob)), str: true };
  }
  /** What this phone holds that the account does not: { files, any } (the sign-out question says it). */
  async function phoneOnly() {
    const files = memoryOnly ? 0 : (await getAll('files')).length;
    const st = S.settings || {};
    const any = !!(files || (st.ai && st.ai.apiKey) || (st.lock && st.lock.enabled) || S.payslips.some((p) => p && p.text) || PARK_META.some((k) => S.meta[k] != null));
    return { files, any };
  }
  /** Parks this phone's phone-only items for uid (key: the account's CryptoKey, or null). Returns how many items.
   *  Throws when the phone could not keep them (storage full): the caller asks before anything is deleted. */
  async function park(uid, key) {
    if (memoryOnly || !uid) return 0;
    const at = Date.now();
    const defaults = root.Defaults.defaultSettings();
    const settings = {};
    // secrets (the AI key, the lock code) are parked only encrypted: without the account's key (offline, or another
    // account signing in over this one) they are dropped, never left readable on the phone
    for (const k of LOCAL_SETTINGS) {
      if (!key && SECRET_SETTINGS.includes(k)) continue;
      if (S.settings[k] !== undefined && !U.same(S.settings[k], defaults[k])) settings[k] = clone(S.settings[k]);
    }
    const slips = {};
    for (const p of S.payslips) {
      if (!p || !safeId(p.id)) continue;
      const o = {};
      for (const f of ['text', 'fileId', 'fileName']) if (p[f]) o[f] = p[f];
      if (Object.keys(o).length) slips[p.id] = o;
    }
    const meta = {};
    for (const k of PARK_META) if (S.meta[k] != null) meta[k] = clone(S.meta[k]);
    const recs = [];
    if (Object.keys(settings).length || Object.keys(slips).length || Object.keys(meta).length) recs.push(await seal(uid, '/data', pack({ settings, slips, meta }), key, at));
    for (const f of await getAll('files')) {
      if (!f || !safeId(f.id)) continue;
      const { bytes, str } = await fileBytes(f.blob);
      recs.push(await seal(uid, '/f/' + f.id, pack({ id: f.id, name: f.name, type: f.type, at: f.at, str }, bytes), key, at));
    }
    if (!recs.length) return 0;
    // one transaction, without run()'s fall-back to memory: all of them are kept, or (storage full) none, and the
    // caller hears it before the phone is emptied
    if (!db) db = await openDb();
    const tx = db.transaction(['parked'], 'readwrite');
    for (const r of recs) tx.objectStore('parked').put(r);
    await done(tx);
    return recs.length;
  }
  async function parkedOf(uid) {
    if (memoryOnly || !uid) return [];
    return (await getAll('parked')).filter((r) => r && r.uid === uid);
  }
  /** What is parked for uid: { n, enc } (enc: some of it needs the account's key). */
  async function parked(uid) {
    if (memoryOnly || !uid) return { n: 0, enc: false };
    // (every opening asks: the ids first, so another account's parked files are never read into memory)
    let keys = null;
    await run(['parked'], 'readonly', (t) => { if (t) keys = t.objectStore('parked').getAllKeys(); });
    if (!((keys && keys.result) || []).some((k) => String(k).startsWith(uid + '/'))) return { n: 0, enc: false };
    const list = await parkedOf(uid);
    return { n: list.length, enc: list.some((r) => r.enc) };
  }
  /** Removes what uid parked here ("also remove from this phone", the account deleted). */
  async function dropParked(uid) {
    const list = await parkedOf(uid);
    if (list.length) await run(['parked'], 'readwrite', (t) => { if (t) for (const r of list) t.objectStore('parked').delete(r.id); });
    return list.length;
  }
  /** Brings back what uid parked here (key: the account's CryptoKey; false: the account has no key, so encrypted items
   *  can never be read and go). Only what the phone lacks is filled in: a setting made since stays. Returns the number
   *  of files that came back, or -1 when encrypted items wait for the key (no connection: tried at the next opening). */
  async function unpark(uid, key) {
    const list = await parkedOf(uid);
    if (!list.length) return 0;
    if (list.some((r) => r.enc) && !key && key !== false) return -1;
    const files = [];
    let data = null;
    for (const r of list) {
      if (r.enc && !key) continue; // (the account's key is gone: these can never be read)
      try {
        const { head, body } = unpack(await unseal(r, key));
        if (r.id === uid + '/data') data = head;
        else if (safeId(head.id)) files.push({ id: head.id, blob: head.str ? new TextDecoder().decode(body) : new Blob([body], { type: head.type || '' }), name: String(head.name || '').slice(0, 120), type: head.type, at: head.at || Date.now() });
      } catch (e) { console.warn('parked item unreadable', e); }
    }
    const slipsPut = [];
    if (data) {
      const defaults = root.Defaults.defaultSettings();
      const back = {};
      for (const k of LOCAL_SETTINGS) {
        const v = data.settings && data.settings[k];
        if (v === undefined) continue;
        const cur = S.settings[k];
        if (k === 'ai') { if (!(cur && cur.apiKey) && v.apiKey) back.ai = Object.assign({}, cur, v); }
        else if (k === 'lock') { if (!(cur && cur.enabled)) back.lock = v; }
        else if (cur === undefined || U.same(cur, defaults[k])) back[k] = v;
      }
      if (Object.keys(back).length) {
        Object.assign(S.settings, back);
        markSettings();
        await rawKv('settings', S.settings); // (local-only settings: nothing goes to the account)
        emit({ type: 'settings', keys: Object.keys(back) });
      }
      const metaBack = {};
      for (const k of PARK_META) if (data.meta && data.meta[k] != null && S.meta[k] == null) metaBack[k] = data.meta[k];
      if (Object.keys(metaBack).length) { Object.assign(S.meta, metaBack); await rawKv('meta', S.meta); }
      // a payslip's own fields come back onto the account's copy of it (the same version: nothing to upload)
      for (const p of S.payslips) {
        const o = data.slips && data.slips[p.id];
        if (!o) continue;
        let changed = false;
        for (const f of ['text', 'fileId', 'fileName']) if (o[f] && !p[f]) { p[f] = o[f]; changed = true; }
        if (changed) slipsPut.push(p);
      }
    }
    // the payslips that name the files and the files, together; then the parked copies go
    for (const f of files) freshFiles.set(f.id, Date.now());
    await run(['payslips', 'files', 'parked'], 'readwrite', (t) => {
      if (!t) return;
      for (const p of slipsPut) t.objectStore('payslips').put(p);
      for (const f of files) t.objectStore('files').put(f);
      for (const r of list) t.objectStore('parked').delete(r.id);
    });
    for (const f of files) freshFiles.delete(f.id);
    if (slipsPut.length) emit({ type: 'data', remote: true, stores: ['payslips'] });
    sweepSoon(); // a file whose payslip the account no longer has goes, as any other
    return files.length;
  }

  async function wipe() {
    // the phone no longer belongs to the account (signed out, deleted, another account): no reconnecting by itself
    try { localStorage.removeItem(HINT); } catch (e) { /* private mode */ }
    // (parked items stay: they belong to an account that is not here, and only it takes them back or removes them)
    const clear = STORES.filter((s) => s !== 'parked');
    await run(clear, 'readwrite', (t) => { if (t) for (const s of clear) t.objectStore(s).clear(); });
    S.settings = root.Defaults.defaultSettings();
    S.meta = {}; S.activeShift = null;
    snapMeta = []; // (the copies went with the rest: "delete everything" and signing out leave none behind)
    for (const s of LIST_STORES) S[s] = [];
    S.employers = [root.Defaults.defaultEmployer()];
    for (const s of LIST_STORES) S[s].forEach(markRec);
    markActive(); markSettings();
    await saveAll();
    undoStack.length = 0;
    emit({ type: 'restore' });
  }

  root.Store = {
    S, load, on, apply, isMemoryOnly: () => memoryOnly, _retryMs: (ms) => { retryMs = ms; }, // (tests: how soon the storage is tried again)
    accountHint, keepHint, put, del, undo: undoAny, canUndo, setSettings, setMeta, setActive, find, clone,
    putFile, getFile, delFile, sweepFiles, phoneOnly, park, parked, unpark, dropParked, exportBackup, importBackup, snaps, snapshot, autoSnapshot, snapData, dropSnaps, wipe, saveAll, SCHEMA_VERSION, DB_NAME, cleanIcon,
    SYNC_STORES, APPEND_ONLY, LOCAL_SETTINGS, ACCOUNT_META, mergeMem, flushMem, sameRecord, applyRemote, markSynced, dirtyRecords, touchAll, forgetSyncState, applyRemoteSettings, applyRemoteActive,
  };
})(typeof window !== 'undefined' ? window : globalThis);
