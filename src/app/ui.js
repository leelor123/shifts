/* ============================================================
 * ui.js — small UI toolkit: icons, escaping, toasts, bottom
 * sheets, dialogs, routing and shared fragments.
 * Views render HTML strings; events use data-act delegation.
 * ============================================================ */
(function (root) {
  'use strict';
  const U = root.U;

  /* ---------------- icons (stroke, 24px) ---------------- */
  const P = {
    home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2z"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    chart: '<path d="M3 3v18h18"/><path d="M18 17V9M13 17V5M8 17v-3"/>',
    settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    play: '<path d="M7 4v16l13-8z"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>',
    copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    chevdown: '<path d="m6 9 6 6 6-6"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    receipt: '<path d="M5 2v20l2-1.5L9 22l2-1.5L13 22l2-1.5L17 22l2-1.5V2l-2 1.5L15 2l-2 1.5L11 2 9 3.5 7 2z"/><path d="M9 8h6M9 12h6M9 16h4"/>',
    bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V16h8v-1.3A7 7 0 0 0 12 2z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>',
    // the iPhone's share button and "add to home screen", as they look there
    iosShare: '<path d="M8.5 8H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1.5M12 3v11M8.5 6.5 12 3l3.5 3.5"/>',
    nfc: '<rect x="3" y="2.5" width="11" height="19" rx="2.5"/><path d="M8.5 18h.01M17.5 9a4.5 4.5 0 0 1 0 6M20.5 6.5a8 8 0 0 1 0 11"/>',
    addSq: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/>',
    // Safari's ⋯ (the page menu by the address bar since iOS 26) and its compass
    dots: '<circle cx="12" cy="12" r="9.5"/><path d="M7.6 12h.01M12 12h.01M16.4 12h.01" stroke-width="2.6"/>',
    compass: '<circle cx="12" cy="12" r="9.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
    finger: '<path d="M12 11v2.5a7 7 0 0 1-1.2 4"/><path d="M9 11a3 3 0 0 1 6 0v1.5a10 10 0 0 1-.8 4"/><path d="M6.2 14.5A8 8 0 0 0 7 11a5 5 0 0 1 8.6-3.5"/><path d="M17.6 9.5A5 5 0 0 1 18 11v1.5c0 1.6-.2 3.1-.6 4.5"/><path d="M4.5 9A8 8 0 0 1 16 4.3"/><path d="M19.4 7a8 8 0 0 1 .6 3"/>',
    hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/>',
    lock: '<rect x="4" y="11" width="16" height="11" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5z"/>',
    candle: '<path d="M8 22V12M16 22V12M5 22h14M8 12c-1.2-1.2-1.2-2.8 0-4.5 1.2 1.7 1.2 3.3 0 4.5zM16 12c-1.2-1.2-1.2-2.8 0-4.5 1.2 1.7 1.2 3.3 0 4.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/>',
    coffee: '<path d="M17 8h1a4 4 0 1 1 0 8h-1M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"/><path d="M6 2v2M10 2v2M14 2v2"/>',
    swap: '<path d="m16 3 4 4-4 4M20 7H4M8 21l-4-4 4-4M4 17h16"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
    sparkle: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>',
    alert: '<path d="m21.7 18-8-14a2 2 0 0 0-3.4 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3z"/><path d="M12 9v4M12 17h.01"/>',
    okc: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
    xc: '<circle cx="12" cy="12" r="9"/><path d="m15 9-6 6M9 9l6 6"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
    wallet: '<path d="M20 12V8H6a2 2 0 0 1 0-4h12v4"/><path d="M4 6v12a2 2 0 0 0 2 2h14v-4"/><path d="M18 12a2 2 0 0 0 0 4h4v-4z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    pin: '<path d="M20 10c0 5.5-8 12-8 12s-8-6.5-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    up: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    down: '<path d="m22 17-8.5-8.5-5 5L2 7"/><path d="M16 17h6v-6"/>',
    car: '<path d="M5 17h14M6 17v2M18 17v2M3 13l2-6h14l2 6v4H3z"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/>',
    thermo: '<path d="M14 4v10.5a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0z"/>',
    palm: '<path d="M13 8c0-2.8 2.2-5 5-5M13 8c-.5-2.6-2.8-4-5-4M13 8c2.6.3 4.5 2.6 4.5 5M13 8c-2.6.3-4.5 2.6-4.5 5M13 8l-1 14"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    minus: '<circle cx="12" cy="12" r="9"/><path d="M8 12h8"/>',
    layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
    more: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z"/>',
    send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
    palette: '<circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2c0-1.1-.9-2-2-2h-1a2 2 0 0 1 0-4h5a6 6 0 0 0 6-6c0-3.3-4.5-6-10-6z"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
    table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 3.1a4 4 0 0 1 0 7.8M22 21a7 7 0 0 0-5-6.7"/>',
    flask: '<path d="M9 3h6M10 3v6L4 19a2 2 0 0 0 1.7 3h12.6a2 2 0 0 0 1.7-3L14 9V3"/>',
    beach: '<path d="M12 21v-9M5 12a7 7 0 0 1 14 0z"/><path d="M3 21h18"/>',
    key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14 9l2 2"/>',
    calc: '<rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 6.5h8M8 11h.01M12 11h.01M16 11h.01M8 15h.01M12 15h.01M16 15h.01M8 18.5h.01M12 18.5h.01M16 18.5h.01"/>',
    bug: '<rect x="7" y="7" width="10" height="13" rx="5"/><path d="M9 7.5V6a3 3 0 0 1 6 0v1.5M12 11v9M7 12H3M21 12h-4M7 16.5l-3 1.5M17 16.5l3 1.5M7.5 8.5 5 6.5M16.5 8.5 19 6.5"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-10 6L2 7"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.2 9.2a3 3 0 0 1 5.7 1.1c0 2-2.9 2.6-2.9 4.2M12 17.5h.01"/>',
    chat: '<path d="M21 14.5a2.5 2.5 0 0 1-2.5 2.5H8l-5 4V5.5A2.5 2.5 0 0 1 5.5 3h13A2.5 2.5 0 0 1 21 5.5z"/><path d="M8 9h8M8 12.5h5"/>',
    bus: '<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M8 18v3M16 18v3M8 14.5h.01M16 14.5h.01"/>',
    walk: '<circle cx="13.5" cy="4" r="2"/><path d="m10 21 2.2-6.2 2.8 2.7V21M8 13l1.8-4 4.2.6 2.6 3"/>',
    star: '<path d="m12 2.5 2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
    smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
    music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
    musicOff: '<path d="M9 18V9m0-4V5l11-2v9"/><circle cx="6" cy="18" r="3"/><path d="M3 3l18 18"/>',
    voice: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.6 5.4a9.5 9.5 0 0 1 0 13.2"/>',
    voiceOff: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
    trophy: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4.5a2.5 2.5 0 0 0 2.6 4M17 6h2.5a2.5 2.5 0 0 1-2.6 4M12 14v4M8 21h8M9.5 18h5"/>',
    game: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4M15.5 11.5h.01M18 13.5h.01"/>',
    rocket: '<path d="M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22.4 22.4 0 0 1-4 2z"/><path d="M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5"/>',
  };
  // the icons that point along the reading direction: mirrored in a left-to-right language (styles-v3.css)
  const DIR = new Set(['left', 'right', 'send', 'undo']);
  function icon(name, cls) {
    return `<svg class="i ${DIR.has(name) ? 'i-dir ' : ''}${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || P.info}</svg>`;
  }

  /* ---------------- escaping & fragments ---------------- */
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ESC[c]);
  const money = (n, d) => `<span class="money">${U.money(n, d)}</span>`;
  const numv = (n, d) => `<span class="num">${U.num(n, d)}</span>`;
  function delta(cur, prev, opts) {
    opts = opts || {};
    if (prev == null || !isFinite(prev)) return '';
    if (prev === 0 && cur === 0) return '<span class="delta flat">—</span>';
    // nothing in the previous period to compare with
    if (prev === 0) return opts.compact
      ? '<span class="delta flat" title="אין נתונים בתקופה הקודמת">—</span>'
      : '<span class="delta flat" title="בתקופה הקודמת אין נתונים, אז אין למה להשוות">אין נתוני השוואה</span>';
    const d = ((cur - prev) / Math.abs(prev)) * 100;
    if (Math.abs(d) < 0.5) return '<span class="delta flat">= 0%</span>';
    const good = opts.invert ? d < 0 : d > 0;
    return `<span class="delta ${good ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${U.num(Math.abs(d), 0)}%</span>`;
  }
  function roleDot(role, size) {
    return `<i style="display:inline-block;width:${size || 10}px;height:${size || 10}px;border-radius:50%;background:${esc(role ? role.color : '#999')}"></i>`;
  }
  // the text colour that reads on a role's colour: white or a dark ink, whichever contrasts more (launch check: white
  // on the green role was 2.82:1, on the orange 3.2:1); with the letter at large-text size every colour reaches 3:1
  function ink(hex) {
    const m = /^#([0-9a-f]{6}|[0-9a-f]{3})/i.exec(hex || ''); if (!m) return '#fff';
    const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
    const lum = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    const L = 0.2126 * lum[0] + 0.7152 * lum[1] + 0.0722 * lum[2];
    return 1.05 / (L + 0.05) >= (L + 0.05) / 0.0597 ? '#fff' : '#141821';
  }
  // a role's own picture: a photo kept on this phone (Store meta rolePhotos), checked again here because it goes into src
  const PHOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
  function rolePhoto(role) {
    const m = root.Store && root.Store.S && root.Store.S.meta, p = role && m && m.rolePhotos && m.rolePhotos[role.id];
    return typeof p === 'string' && p.length < 300000 && PHOTO.test(p) ? p : '';
  }
  // the emoji sits on a light wash of the role's colour (its colour stays the role's mark in lists and charts)
  const wash = (c) => `background:${esc(c)};background:color-mix(in srgb, ${esc(c)} 24%, var(--surface))`;
  // a role's square: its photo, else its emoji, else its first letter (an emoji in the name stays whole);
  // `pending` is a photo not saved yet (the role editor shows it; '' = none)
  function roleLead(role, pending) {
    const photo = pending === undefined ? rolePhoto(role) : (typeof pending === 'string' && PHOTO.test(pending) ? pending : '');
    if (photo) return `<span class="lead role-lead pic" style="background:${esc(role.color)}"><img src="${photo}" alt=""></span>`;
    if (role.icon) return `<span class="lead role-lead emo" style="${wash(role.color)}">${esc(role.icon)}</span>`;
    return `<span class="lead role-lead" style="background:${esc(role.color)};color:${ink(role.color)}">${esc(Array.from(role.name || '?')[0] || '?')}</span>`;
  }
  // the small mark beside a role's name (the home screen's role chip): its photo or emoji, else its colour dot
  function roleMini(role) {
    const photo = rolePhoto(role);
    if (photo) return `<span class="role-mini" aria-hidden="true"><img src="${photo}" alt=""></span>`;
    if (role.icon) return `<span class="role-mini emo" aria-hidden="true">${esc(role.icon)}</span>`;
    return `<span class="sw" style="background:${esc(role.color)}"></span>`;
  }
  function emptyState(ic, title, text, action) {
    return `<div class="empty"><div class="art">${icon(ic)}</div><h3>${esc(title)}</h3><div>${text || ''}</div>${action ? `<div style="margin-top:16px">${action}</div>` : ''}</div>`;
  }

  /* ---------------- toast ---------------- */
  let toastTimer = null;
  // opts.ok: something was saved: a little check mark draws itself next to the message
  const TICK = '<span class="tk" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11"/><path d="m7 12.5 3.2 3.2L17 9"/></svg></span>';
  // the note's box is a live region (role=status): a screen reader reads a change inside one that is already on the
  // page, and skips a region that arrives together with its text (TalkBack and NVDA said nothing for the first note:
  // a11y audit, 23 Nov 2026). So the empty box is put on the page as the app starts, hidden like a note that ended.
  function toastBox() {
    let el = document.getElementById('toast');
    if (!el && document.body) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    return el;
  }
  if (typeof document !== 'undefined' && document.getElementById) {
    if (document.body) { try { toastBox(); } catch (e) { /* a page without a DOM to add to */ } } else if (document.addEventListener) document.addEventListener('DOMContentLoaded', toastBox, { once: true });
  }
  function toast(text, action, opts) {
    const el = toastBox();
    const wasShown = el.classList.contains('show');
    el.innerHTML = (opts && opts.ok ? TICK : '') + `<div style="flex:1">${esc(text)}</div>` + (action ? `<button class="act">${esc(action.label)}</button>` : '');
    // a new note over one still showing: the box gives a little bump (its own layer, its own transform). Sliding
    // the new text in instead made the whole box draw see-through for a frame now and then (a blink)
    if (wasShown && root.Fx && root.Fx.motion() && el.animate) el.animate([{ transform: 'scale(.96)' }, { transform: 'scale(1.015)', offset: 0.6 }, { transform: 'none' }], { duration: 240, easing: 'ease-out' });
    if (action) el.querySelector('.act').onclick = () => { hideToast(); action.fn(); };
    requestAnimationFrame(() => el.classList.add('show'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, (opts && opts.ms) || toastMs(text, action));
  }
  /** How long a note stays: long enough to read it (an error that says why and what to do is two sentences; at 3.2 s
   *  it left before the second one was read). About 60 ms a character on top of a second, from 3.2 s up to 10 s. */
  function toastMs(text, action) {
    const read = Math.min(10000, 1000 + 60 * String(text == null ? '' : text).length);
    return Math.max(action ? 6000 : 3200, read);
  }
  function hideToast() { const el = document.getElementById('toast'); if (el) el.classList.remove('show'); }

  /* ---------------- sheets (with Android back button support) ---------------- */
  // Each open sheet owns one history entry ({sheet: depth}) so the Android back button closes the top
  // sheet. Back-navigation is asynchronous and closeAll() produces a single popstate for many steps,
  // so the depth that pending navigations will land on is tracked: quick repeated closes never walk
  // back out of the app, and a sheet opened while a close is still travelling gets its history entry
  // only after the close has landed.
  const sheets = [];
  let sheetSeq = 0;
  let pendingDepth = null;
  let pendingTimer = null;
  const committed = () => sheets.filter((s) => s.pushed);
  // On Chrome (the Android app runs on it) the back button closes the top layer through a CloseWatcher
  // instead: Chrome's back button skips history entries that a page adds without a finger tap, so a
  // screen the app opened by itself (the "add shift" shortcut, a note at startup) used to close the
  // whole app on back. Browsers without CloseWatcher keep one history entry per layer.
  const CW = typeof root.CloseWatcher === 'function' ? root.CloseWatcher : null;
  function track(entry) {
    sheets.push(entry);
    if (CW) {
      try { entry.watcher = new CW(); } catch (e) { return; }
      entry.watcher.onclose = () => { entry.watcher = null; if (root.UI) root.UI.lastLayerClose = performance.now(); removeSheet(entry); };
      return;
    }
    if (pendingDepth === null) pushEntry(entry);
  }
  function unwatch(entry) { const w = entry.watcher; entry.watcher = null; if (w) w.destroy(); }
  function pushEntry(entry) { entry.pushed = true; history.pushState({ sheet: committed().length }, ''); }
  function settlePending() {
    pendingDepth = null;
    clearTimeout(pendingTimer);
    sheets.filter((s) => !s.pushed && !s.closed).forEach(pushEntry);
  }
  function navigateBack(steps, depth) {
    pendingDepth = depth;
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(settlePending, 1500); // never stay stuck if the browser drops the event
    if (steps === 1) history.back(); else history.go(-steps);
  }
  /* ---------------- focus for the layers on top ----------------
   * A sheet or a dialog is modal: while it is open, what is under it is out of reach (inert: no Tab stop, nothing for a
   * screen reader), the focus is in it, and when it closes the focus goes back to what opened it (launch check, WCAG
   * 2.4.3: Tab walked the home screen under an open sheet, and closing it left the focus on <body>). The toast and the
   * opening stay as they are (the toast is read out; the opening is above everything). */
  const modalStack = [];
  const KEEP = '#toast, #intro, #hol-yk, #hol-siren, script, noscript';
  function syncInert() {
    const top = modalStack[modalStack.length - 1];
    // the code lock is above every layer: while it is up, nothing else can be reached, by touch, a keyboard or a screen
    // reader, and a sheet that opens under it never takes the lock's place (TalkBack read the pay card under the
    // lock, and a dialog opened there made the lock itself inert; security scan, 2 Nov 2026)
    const lock = document.getElementById('lock');
    const locked = !!lock && !lock.classList.contains('out');
    for (const el of document.body.children) {
      if (locked) {
        if (el === lock || el.matches('#intro, script, noscript')) { if (el.__inertBy) { el.inert = false; el.__inertBy = false; } }
        else if (!el.inert) { el.inert = true; el.__inertBy = true; }
        continue;
      }
      if (el.matches(KEEP)) { if (el.__inertBy) { el.inert = false; el.__inertBy = false; } continue; }
      if (!top || top.els.includes(el)) { if (el.__inertBy) { el.inert = false; el.__inertBy = false; } } else if (!el.inert) { el.inert = true; el.__inertBy = true; }
    }
  }
  function modalOpen(els, focusEl) {
    const m = { els, opener: document.activeElement };
    modalStack.push(m);
    syncInert();
    // the focus moves in once the sheet has been drawn: focus() lays the page out on the spot, and inside the tap
    // that opened the sheet it was the whole layout of the new sheet, ahead of its frame (the place picker's tap
    // was a 149 ms task on a 4x slower phone; pp-perf). Not if a newer layer took over or the focus moved meanwhile.
    if (focusEl) {
      focusEl.setAttribute('tabindex', '-1');
      const was = document.activeElement;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (modalStack[modalStack.length - 1] !== m || !focusEl.isConnected || (document.activeElement !== was && document.activeElement !== document.body)) return;
        try { focusEl.focus({ preventScroll: true }); } catch (e) { /* an old browser */ }
      }));
    }
    return m;
  }
  function modalClose(m) {
    const i = modalStack.indexOf(m);
    if (i < 0) return;
    const wasTop = i === modalStack.length - 1;
    modalStack.splice(i, 1);
    syncInert();
    const o = m.opener;
    if (wasTop && o && o.isConnected && o !== document.body && !o.closest('[inert]')) { try { o.focus({ preventScroll: true }); } catch (e) { /* gone */ } }
  }
  function openSheet(opts) {
    // opts: { title, body (html), foot (html), full, onMount(el), onClose(), cls, firm }
    // firm: a question that only its own button answers (views-home.js, the statistics): no handle, no ✕, no swipe down and
    // no tap outside, so a stray touch never answers or loses it. The back button still closes it.
    const firm = !!opts.firm;
    const bd = document.createElement('div');
    bd.className = 'backdrop';
    const sh = document.createElement('div');
    sh.className = 'sheet' + (opts.full ? ' full' : '') + (firm ? ' firm' : '') + (opts.cls ? ' ' + opts.cls : '');
    sh.setAttribute('role', 'dialog');
    sh.setAttribute('aria-modal', 'true');
    // screen readers announce the sheet by its title
    const hid = 'sh-t-' + (++sheetSeq);
    sh.setAttribute('aria-labelledby', hid);
    sh.innerHTML = `${firm ? '' : '<div class="grab"></div>'}<div class="sh-head"><h2 id="${hid}">${esc(opts.title || '')}</h2>${firm ? '' : `<button class="icon-btn" data-close aria-label="סגור">${icon('x')}</button>`}</div><div class="sh-body">${opts.body || ''}</div>${opts.foot ? `<div class="sh-foot">${opts.foot}</div>` : ''}`;
    document.body.append(bd, sh);
    const entry = { bd, sh, opts, closed: false, pushed: false };
    // a sheet on its way out takes no more taps: "save" pressed twice (the second while the sheet was closing) saved a
    // new shift, a bonus or a day off twice. Every sheet that saves and closes is covered here.
    sh.addEventListener('click', (e) => { if (entry.closed || entry.leaving) { e.stopPropagation(); e.preventDefault(); } }, true);
    entry.modal = modalOpen([bd, sh], sh);
    track(entry);
    requestAnimationFrame(() => { bd.classList.add('show'); sh.classList.add('show'); });
    if (!firm) {
      bd.onclick = () => closeTop();
      sh.querySelector('[data-close]').onclick = () => closeTop();
      // swipe down on the grab handle to close
      let y0 = null;
      const head = sh.querySelector('.grab');
      sh.querySelector('.sh-head').addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
      head.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; }, { passive: true });
      sh.addEventListener('touchend', (e) => { if (y0 != null && e.changedTouches[0].clientY - y0 > 80) closeTop(); y0 = null; });
    }
    if (opts.live) liveSheet(entry);
    if (opts.onMount) opts.onMount(sh, entry);
    return entry;
  }
  /* A sheet that shows saved data (opts.live: () => the body's html, or null to leave it) is drawn again on every
   * change of the data while it is open: an edit, a delete or an undo in a sheet above it, a sync from another phone.
   * It showed a deleted shift and the old day total under the toast until it was closed (the day sheet, user report,
   * 23 Nov 2026). Only what changed is touched (Dom.redraw keeps every row that stayed, so nothing enters again), and
   * a sheet whose height changes glides to the new height instead of jumping. A sheet already on its way out is left. */
  function liveSheet(entry) {
    const St = root.Store;
    if (!St || !St.on) return;
    const sh = entry.sh;
    entry.offLive = St.on((ev) => {
      // 'mem' remembers a "seen"; 'active' is the running timer: neither changes what a sheet lists
      if (!ev || ev.type === 'mem' || ev.type === 'active') return;
      if (entry.closed || entry.leaving || !sh.isConnected) return;
      const body = sh.querySelector('.sh-body');
      if (!body || !root.Dom) return;
      let html;
      try { html = entry.opts.live(); } catch (e) { console.error('sheet redraw', e); return; }
      if (html == null) return;
      const h0 = sh.offsetHeight; // where it stands now (mid-glide too)
      if (entry.glide) { entry.glide.cancel(); entry.glide = null; }
      root.Dom.redraw(body, html);
      const h1 = sh.offsetHeight;
      if (Math.abs(h1 - h0) < 1 || !sh.animate || !sh.classList.contains('show')) return;
      if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      entry.glide = sh.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 260, easing: 'cubic-bezier(.32, .72, 0, 1)' });
    });
  }
  /*
   * Dialogs and pickers are layers too: each owns a history entry like a sheet, so the back
   * button closes the top dialog (and only it) instead of the sheet underneath, or the app.
   * onBack runs when back (or closeTop / closeAll) closes it; a dialog that closes itself with
   * one of its own buttons calls closeLayer, which drops its history entry.
   */
  function pushLayer(onBack) {
    const entry = { layer: true, onBack, closed: false, pushed: false, opts: {} };
    track(entry);
    return entry;
  }
  // the last layer closed (also by the back button): the app's "press back again to exit" guard comes back (app.js)
  // (only with CloseWatcher: without it, layers have their own history entries above the guard, which stays)
  const guardBack = () => { if (CW) setTimeout(() => { if (!sheets.length && root.App && root.App.back) root.App.back.ensure(); }, 0); };
  function closeLayer(entry) {
    if (!entry || entry.closed) return;
    entry.closed = true;
    unwatch(entry);
    const wasPushed = entry.pushed;
    const top = committed().length;
    const i = sheets.indexOf(entry);
    if (i >= 0) sheets.splice(i, 1);
    guardBack();
    if (!wasPushed) return;
    const cur = pendingDepth === null ? top : pendingDepth;
    if (cur > 0) navigateBack(1, cur - 1);
  }
  function removeSheet(entry) {
    if (entry.closed) return;
    unwatch(entry);
    if (entry.offLive) { entry.offLive(); entry.offLive = null; }
    if (entry.layer) {
      entry.closed = true;
      const i = sheets.indexOf(entry);
      if (i >= 0) sheets.splice(i, 1);
      if (entry.onBack) entry.onBack();
      guardBack();
      return;
    }
    entry.closed = true;
    modalClose(entry.modal);
    entry.bd.classList.remove('show');
    entry.sh.classList.remove('show');
    setTimeout(() => { entry.bd.remove(); entry.sh.remove(); }, 300);
    const i = sheets.indexOf(entry);
    if (i >= 0) sheets.splice(i, 1);
    if (entry.opts.onClose) entry.opts.onClose();
    guardBack();
  }
  function closeTop() {
    const top = sheets[sheets.length - 1];
    if (!top) return;
    if (!top.pushed) { removeSheet(top); return; } // not in history yet
    const cur = pendingDepth === null ? committed().length : pendingDepth;
    if (cur <= 0) return;
    // closing: taps on it are ignored from now (the back step lands a moment later); should it not land, the sheet
    // takes taps again after a second
    if (!top.layer) { top.leaving = true; setTimeout(() => { if (!top.closed) top.leaving = false; }, 1000); }
    navigateBack(1, cur - 1); // popstate closes it
  }
  function closeAll() {
    sheets.filter((s) => !s.pushed).reverse().forEach(removeSheet); // top first
    const cur = pendingDepth === null ? committed().length : pendingDepth;
    if (cur > 0) navigateBack(cur, 0);
  }
  window.addEventListener('popstate', () => {
    // one event can stand for several steps (closeAll, or a fast double back)
    const depth = (history.state && history.state.sheet) || 0;
    committed().slice(depth).reverse().forEach(removeSheet);
    if (pendingDepth !== null && depth <= pendingDepth) settlePending();
  });

  /* ---------------- dialogs ---------------- */
  function dialog(opts) {
    return new Promise((resolve) => {
      const el = document.createElement('div');
      el.className = 'dialog';
      // named by its title; a question to answer is an alertdialog, a form (fields to fill) is a dialog
      const did = 'dl-t-' + (++sheetSeq);
      el.innerHTML = `<div class="backdrop" style="z-index:-1"></div><div class="box" role="alertdialog" aria-modal="true" aria-labelledby="${did}"><h3 id="${did}">${esc(opts.title || '')}</h3><div>${opts.html || esc(opts.text || '')}</div><div class="actions">${(opts.buttons || []).map((b, i) => `<button class="btn ${b.cls || 'text'}" data-i="${i}">${esc(b.label)}</button>`).join('')}</div></div>`;
      const box = el.querySelector('.box');
      if (box.querySelector('input, textarea, select')) box.setAttribute('role', 'dialog');
      document.body.appendChild(el);
      const modal = modalOpen([el], box.querySelector('input, textarea') ? null : box);
      void el.offsetWidth; // fade the dimming in (not at once)
      el.querySelector('.backdrop').classList.add('show');
      // closing fades the dimming and the box away; removing them at once made the whole screen flash bright,
      // right as the sheet under it started to close and the screen behind redrew (a delete looked like a blink).
      // The answer is given at once - only the picture lingers for a moment, and it takes no taps.
      const leave = () => {
        if (el.classList.contains('out')) return;
        modalClose(modal);
        el.classList.add('out');
        setTimeout(() => el.remove(), 190);
      };
      const layer = pushLayer(() => { leave(); resolve(null); });
      const done = (v) => { leave(); closeLayer(layer); resolve(v); };
      el._resolve = done; // tests close it this way
      el.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => {
        const btn = opts.buttons[+b.dataset.i];
        const v = btn.value !== undefined ? btn.value : +b.dataset.i;
        const input = el.querySelector('input,textarea,select');
        // value 'form': every named field, as an object ({ pct: '200', reason: '' })
        if (btn.value === 'form') { const o = {}; el.querySelectorAll('[name]').forEach((x) => { o[x.name] = x.value; }); done(o); return; }
        done(btn.value === 'input' ? (input ? input.value : null) : v);
      }));
      el.querySelector('.backdrop').onclick = () => done(null);
      const inp = el.querySelector('input,textarea');
      if (inp) setTimeout(() => inp.focus(), 50);
    });
  }
  function confirm(title, text, okLabel, danger) {
    return dialog({ title, text, buttons: [{ label: 'ביטול', value: false }, { label: okLabel || 'אישור', value: true, cls: danger ? 'danger' : '' }] });
  }
  function promptText(title, label, value, opts) {
    opts = opts || {};
    const field = opts.multiline
      ? `<textarea class="input" rows="4">${esc(value || '')}</textarea>`
      : `<input class="input ${opts.ltr ? 'ltr' : ''}" type="${opts.type || 'text'}" ${opts.inputmode ? `inputmode="${opts.inputmode}"` : ''} value="${esc(value || '')}">`;
    return dialog({ title, html: `<label class="field"><span class="lbl">${esc(label || '')}</span>${field}</label>`, buttons: [{ label: 'ביטול', value: null }, { label: opts.ok || 'שמור', value: 'input', cls: '' }] });
  }

  /* ---------------- swipe helper ---------------- */
  /** el's listener for type, in place of the one bound before (a screen drawn again keeps its elements, and binding
   * once more on every draw would run it twice). */
  function on(el, type, fn, opts) {
    const k = '__on_' + type;
    if (el[k]) el.removeEventListener(type, el[k], opts);
    el[k] = fn;
    el.addEventListener(type, fn, opts);
  }
  function onSwipe(el, fn) {
    let x0 = null, y0 = null, t0 = 0;
    on(el, 'touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); }, { passive: true });
    on(el, 'touchend', (e) => {
      if (x0 == null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      // told as in a right-to-left screen ('right' = forward, toward the next page): turned around in a left-to-right one
      const fwd = document.documentElement.dir === 'ltr' ? dx < 0 : dx > 0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - t0 < 700) fn(fwd ? 'right' : 'left');
      x0 = null;
    });
  }

  /* ---------------- misc ---------------- */
  function vibrate(ms) {
    const fx = root.Store && root.Store.S.settings && root.Store.S.settings.fx;
    if (fx && fx.haptic === false) return;
    try { if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(ms || 12); } catch (e) { /* ignore */ }
  }
  function download(filename, content, type) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: type || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
  /** An image made from the demo's invented numbers says so on itself: a band across its top, kept wherever the picture
   *  goes (a share card "Shaati found me ₪X" from the demo must never pass for a real payslip). A picture that could not
   *  be marked is not shared. */
  const DEMO_MARK = 'מצב הדגמה: נתונים לדוגמה';
  const isDemo = () => !!(root.Store && root.Store.S.settings && root.Store.S.settings.demo);
  async function demoMarked(blob) {
    let img = null, url = '';
    try {
      if (root.createImageBitmap) img = await createImageBitmap(blob);
      else {
        url = URL.createObjectURL(blob);
        img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
      }
      const W = img.width, H = img.height;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      const bh = Math.max(44, Math.round(Math.min(W, H) * 0.085));
      g.fillStyle = 'rgba(15, 23, 42, .86)'; g.fillRect(0, 0, W, bh);
      g.fillStyle = '#fde68a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = U.RTL ? 'rtl' : 'ltr';
      let px = Math.round(bh * 0.46);
      const font = () => `600 ${px}px Fredoka, Rubik, "Segoe UI", Arial, sans-serif`;
      g.font = font();
      while (px > 12 && g.measureText(DEMO_MARK).width > W * 0.92) { px -= 2; g.font = font(); }
      g.fillText(DEMO_MARK, W / 2, bh / 2);
      const out = await new Promise((r) => c.toBlob(r, 'image/png'));
      return out;
    } catch (e) { return null; } finally { if (url) URL.revokeObjectURL(url); if (img && img.close) img.close(); }
  }
  async function shareFile(filename, blob, title, text) {
    if (isDemo() && blob && /^image\//.test(blob.type || '')) {
      blob = await demoMarked(blob);
      if (!blob) { toast('לא הצלחנו ליצור תמונה'); return false; }
      filename = 'demo-' + String(filename).replace(/\.[a-z0-9]+$/i, '') + '.png';
      if (text) text = DEMO_MARK + '. ' + text;
    }
    try {
      const file = new File([blob], filename, { type: blob.type });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share(Object.assign({ files: [file], title: title || filename }, text ? { text } : {}));
        return true;
      }
    } catch (e) { if (e && e.name === 'AbortError') return true; }
    download(filename, blob);
    return false;
  }
  /** A file the person asked for (a CSV export): in the installed app the phone's share sheet (Drive, Sheets, WhatsApp,
   *  e-mail), as an app hands a file on; Chrome's download notice is the browser's. In a browser tab, a download as before.
   *  True when the share sheet took it (or the person closed it): the caller's "saved in downloads" note is not shown. */
  async function saveFile(filename, content, type) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: type || 'text/plain;charset=utf-8' });
    if (document.documentElement.classList.contains('app-shell')) return shareFile(filename, blob);
    root.UI.download(filename, blob); // through UI, so one stub or wrapper sees every file
    return false;
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { /* ignore */ }
      ta.remove(); return ok;
    }
  }
  /** Copy, then say so; when the phone refuses (no clipboard permission, an old WebView) the text opens in a box,
   *  selected, to copy by hand. A "copied" note after a copy that failed left the person pasting nothing. */
  async function copied(t, okText) {
    if (await copyText(t)) { toast(okText || 'הועתק'); return true; }
    dialog({ title: 'הטלפון לא נתן להעתיק', html: `<p class="small muted">סמנו את הטקסט ובחרו "העתקה".</p><textarea class="input" readonly rows="4" dir="auto" data-copy-by-hand>${esc(t)}</textarea>`, buttons: [{ label: 'סגירה', value: true }] });
    setTimeout(() => { const ta = document.querySelector('[data-copy-by-hand]'); if (ta) { ta.focus(); ta.select(); } }, 60);
    return false;
  }
  /** The phone's share sheet, or a copy when there is none or it fails for any reason but the person closing it.
   *  opts: { title, url, okText }. A failed share used to end in silence. */
  async function shareText(text, opts) {
    const o = opts || {};
    try {
      if (navigator.share) { await navigator.share(Object.assign({ text }, o.title ? { title: o.title } : {}, o.url ? { url: o.url } : {})); return true; }
    } catch (e) { if (e && e.name === 'AbortError') return true; }
    return copied(o.url ? text + ' ' + o.url : text, o.okText);
  }
  /** Read numeric input value ('' -> null). */
  function numIn(el) {
    if (!el) return null;
    const v = String(el.value).trim().replace(',', '.');
    if (v === '') return null;
    const n = parseFloat(v);
    return isNaN(n) ? null : n;
  }
  function timeAgo(ms) {
    const d = (Date.now() - ms) / 60000;
    if (d < 1) return 'עכשיו';
    if (d < 60) return `לפני ${Math.round(d)} דק׳`;
    if (d < 60 * 24) return `לפני ${Math.round(d / 60)} שע׳`;
    const days = Math.round(d / 1440);
    if (days === 1) return 'אתמול';
    if (days < 30) return `לפני ${days} ימים`;
    return U.fmtDate(U.epochKey(ms));
  }

  /** A shimmering placeholder while something loads (rows of lines, or cards). */
  function skeleton(n, kind) {
    return `<div class="skel-wrap" aria-busy="true" aria-label="טוען">${Array.from({ length: n || 3 }, (_, i) => kind === 'card' ? '<div class="skel skel-card"></div>' : `<div class="skel-row"><span class="skel skel-dot"></span><span class="skel-lines"><span class="skel skel-line" style="width:${70 - (i % 3) * 12}%"></span><span class="skel skel-line short"></span></span></div>`).join('')}</div>`;
  }
  /** Wrong or missing input: a message plus a shake and a short buzz. */
  function invalid(text) { toast(text); if (root.Fx) root.Fx.nope(); }
  /** An icon in a soft coloured tile (violet, mint, amber, sky, pink, orange, white). */
  const tile = (name, tint, cls) => `<span class="itile t-${tint || 'violet'} ${cls || ''}" aria-hidden="true">${icon(name)}</span>`;
  /*
   * The on-screen keyboard. On Android the page stays its full height under the keyboard, so a sheet's bottom (its
   * "send" or "save" button) and the first steps' "next" were hidden behind it while typing. --kb is the keyboard's
   * height (what of the page lies under it) and --vvh the visible height; html.kb-open moves those bottoms above
   * the keyboard (styles-v3.css). Updated once a frame while the keyboard slides.
   */
  (function keyboard() {
    const vv = root.visualViewport;
    if (!vv) return;
    const de = document.documentElement;
    let raf = 0, last = '';
    const fit = () => {
      raf = 0;
      const kb = Math.max(0, Math.round(root.innerHeight - vv.height - vv.offsetTop));
      const open = kb > 80;
      const key = kb + '|' + Math.round(vv.height);
      if (key === last) return;
      last = key;
      de.style.setProperty('--kb', (open ? kb : 0) + 'px');
      de.style.setProperty('--vvh', Math.round(vv.height) + 'px');
      if (open !== de.classList.contains('kb-open')) de.classList.toggle('kb-open', open);
    };
    const later = () => { if (!raf) raf = requestAnimationFrame(fit); };
    vv.addEventListener('resize', later);
    vv.addEventListener('scroll', later);
    fit();
  })();

  root.UI = { on, syncInert, pushLayer, closeLayer, tile, skeleton, invalid, icon, esc, money, numv, delta, roleDot, roleLead, roleMini, rolePhoto, ink, emptyState, toast, toastMs, openSheet, closeTop, closeAll, dialog, confirm, promptText, onSwipe, vibrate, download, saveFile, shareFile, copyText, copied, shareText, numIn, timeAgo, sheets };
})(typeof window !== 'undefined' ? window : globalThis);
