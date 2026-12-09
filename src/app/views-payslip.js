/* ============================================================
 * views-payslip.js — payslip upload, text extraction (pdf.js /
 * Hebrew OCR with tesseract.js), verification, analysis, archive,
 * open-gap tracking and the optional Claude analysis.
 *
 * Without an API key everything runs on the phone. With a key, only
 * redacted text the user reviewed and approved is sent.
 * ============================================================ */
(function (root) {
  'use strict';
  const { U, Engine, Payslip, Store, UI, App, Charts } = root;
  const S = Store.S;
  const { icon, esc, money } = UI;

  const LIBS = {
    pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
    pdfWorker: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
    tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
    anthropic: 'https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@0.128.0/+esm',
  };
  // every library script the app adds from a CDN, with its fingerprint (subresource integrity): the browser runs the file
  // only when it is byte for byte the one checked here, so a hacked CDN cannot swap it (security audit 13 Nov 2026; the
  // hashes match the ones cdnjs and jsDelivr publish). A script not listed is refused. Not covered, because the browser
  // gives them no integrity check: what the libraries load themselves (the pdf.js worker, tesseract's worker, core and
  // language data through importScripts) and module imports (the Anthropic SDK, Firebase). Covering those means hosting
  // them in docs/ and pointing workerSrc / workerPath / corePath there.
  // A new version of one: its sha384 (curl -fsSL <url> | openssl dgst -sha384 -binary | openssl base64 -A) goes here.
  const SRI = {
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js': 'sha384-/1qUCSGwTur9vjf/z9lmu/eCUYbpOTgSjmpbMQZ1/CtX2v/WcAIKqRv+U1DUCG6e',
    'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js': 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F',
    'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js': 'sha384-EnyY0/GSHQGSxSgMwaIPzSESbqoOLSexfnSMN2AP+39Ckmn92stwABZynq1JyzdT',
    'https://cdn.jsdelivr.net/npm/nsfwjs@4.4.0/dist/browser/nsfwjs.min.js': 'sha384-AgEYUP1dk2mGxhfUGZ4muudxnzuhFD4HFvGAOgeRu1a/78Ls+Jmx/TWEF4qU3aOF',
  };
  App.SRI = SRI;
  const loaded = {};
  function loadScript(src) {
    if (loaded[src]) return loaded[src];
    if (!SRI[src]) return Promise.reject(root.U.oops('לא ניתן לטעון רכיב'));
    loaded[src] = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.async = true; s.crossOrigin = 'anonymous'; s.integrity = SRI[src];
      s.onload = res; s.onerror = () => { delete loaded[src]; rej(root.U.oops('לא ניתן לטעון רכיב (נדרש אינטרנט בשימוש הראשון)')); };
      document.head.appendChild(s);
    });
    return loaded[src];
  }
  const DISCLAIMER = `<div class="disclaimer">${icon('info', 's')}<div>הניתוח הוא כלי עזר בלבד ואינו ייעוץ משפטי או חשבונאי. חישובים שתלויים בהסכם קיבוצי, בחוזה או בוותק מסומנים ברמת ביטחון נמוכה. במקרה של ספק, פנה למשאבי אנוש, לרו״ח, לארגון העובדים או לאתר "כל זכות".</div></div>`;

  /* ---------------- extraction ---------------- */
  async function extractPdf(file, progress, opts) {
    await loadScript(LIBS.pdf);
    const pdfjs = root.pdfjsLib;
    pdfjs.GlobalWorkerOptions.workerSrc = LIBS.pdfWorker;
    // isEvalSupported: false: a crafted PDF's font cannot run code (CVE-2024-4367 in pdf.js before 4.2.67; the page's
    // policy already forbids eval, this keeps it closed without leaning on that)
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    let lines = [];
    for (let p = 1; p <= Math.min(doc.numPages, 8); p++) { // the same 8 pages as App.readDocWords (the import reads both)
      progress(`קורא עמוד ${p} מתוך ${doc.numPages}…`);
      const page = await doc.getPage(p);
      const tc = await page.getTextContent();
      lines = lines.concat(Payslip.linesFromPdfItems(tc.items));
    }
    const text = lines.join('\n');
    if (text.replace(/\s/g, '').length > 80) return { text, source: 'pdf' };
    if (opts && opts.noOcr) return { text, source: 'scan' }; // the caller reads the picture its own way
    // scanned PDF → render & OCR
    progress('ה-\u2060PDF סרוק: מריץ זיהוי טקסט…');
    const page = await doc.getPage(1);
    const vp = page.getViewport({ scale: 2.5 });
    const canvas = document.createElement('canvas');
    canvas.width = vp.width; canvas.height = vp.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    return { text: await ocr(canvas, progress), source: 'ocr' };
  }
  async function ocr(image, progress) {
    await loadScript(LIBS.tesseract);
    progress('מכין את מנוע הקריאה…');
    const worker = await root.Tesseract.createWorker('heb+eng', 1, {
      logger: (m) => { if (m.status === 'recognizing text') progress(`מזהה טקסט… ${Math.round(m.progress * 100)}%`); },
    });
    try {
      const { data } = await worker.recognize(image);
      return data.text;
    } finally { await worker.terminate(); }
  }
  async function extract(file, progress, opts) {
    if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) return extractPdf(file, progress, opts);
    return { text: await ocr(file, progress), source: 'ocr' };
  }
  // the hours-report import reads PDFs and pictures the same way (import.js)
  App.readDocText = extract;
  App.loadLib = loadScript;

  /* ---------------- a payslip's lines from where its words sit ----------------
   * A payslip is a dense table, often two tables side by side. Read as one block of text (Tesseract's own line
   * order) a photo gave the name of one cell the amount of the next, and a misread digit looked as real as a right
   * one: of 96 test pictures, 114 values on the check screen were wrong (readers campaign, 17 Nov 2026). Now the
   * picture is read by DocRead (two readings with boxes), its words are put into rows by where they sit, each row is
   * cut into its cells, and what the reader is not sure of is left for the person to fill in (SlipRead.review). */
  const SlipRead = (function () {
    const R = {};
    const HEBW = /[א-ת]/;
    const DATE = /^\d{1,2}[/.]\d{1,2}[/.]\d{2,4}$|^\d{1,2}[/.]\d{4}$/;
    const UNIT = /^(?:ש"ח|ש״ח|שח|שנים|שנה|חודשים|ימים|יום|ליום|שעות|שעה|לשעה|ש'|אחוז|אחוזים)$/;
    // the shekel sign and the direction marks a PDF or a reader puts around a number (built from their codes: the
    // source holds no literal direction mark)
    const ch = (c) => String.fromCharCode(c);
    const MARKS = new RegExp('[' + ch(0x20aa) + ch(0x200e) + ch(0x200f) + ch(0x202a) + '-' + ch(0x202e) + ch(0x2066) + '-' + ch(0x2069) + ']', 'g');
    /** A word as the number it prints ("₪6,937.29" → "6,937.29", "418.00-", "125%"), or '' when it is not a number. */
    function numTok(t) {
      const s = String(t).replace(MARKS, '').replace(/^[|[\](){}'"`:;!_~=<>*+]+/, '').replace(/[|[\](){}'"`:;!_~=<>*+.,]+$/, '');
      return /^-?\d[\d,]*(?:\.\d+)?-?%?$/.test(s) && !/,(?!\d{3}(?:\D|$))/.test(s) ? s : '';
    }
    const kindOf = (t) => (DATE.test(t) ? 'D' : numTok(t) ? 'N' : HEBW.test(t) ? 'H' : 'X');
    const shape = (s) => (/^-?\d{1,3}(?:,\d{3})*\.\d{2}-?$/.test(s) ? 3 : /\.\d/.test(s) ? 2 : 1);
    const overlap = (a, b) => {
      const ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
      return ix * iy / Math.max(1, Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0)));
    };
    /**
     * The two readings of a picture (DocRead.words: `he` the Hebrew model, `dg` the digits reading) → one list of
     * words. Hebrew words come from the Hebrew reading. A number both readings agree on is sure (`both`); one they
     * read differently keeps the better-shaped (an amount with agorot over a bare number), then the surer one, and
     * remembers the other (`doubt`); one only the digits reading saw is marked `one`.
     */
    R.words = function (he, dg) {
      const out = [];
      for (const w of he || []) {
        const k = kindOf(w.text);
        // letters that are not Hebrew where a payslip has Hebrew: a word the reader could not read, kept as a mark
        // (a line with one is not sure of its name); a speck or a piece of a table border is dropped
        if (k === 'X' && !(/[A-Za-z]{2}/.test(w.text) && w.x1 - w.x0 >= (w.y1 - w.y0) * 1.2)) continue;
        out.push({ text: k === 'N' ? numTok(w.text) : w.text.replace(MARKS, ''), x0: w.x0, y0: w.y0, x1: w.x1, y1: w.y1, conf: w.conf, k });
      }
      for (const d of dg || []) {
        const k = kindOf(d.text);
        if (k !== 'N' && k !== 'D') continue;
        const text = k === 'N' ? numTok(d.text) : d.text;
        const near = out.filter((h) => overlap(h, d) > 0.3);
        if (!near.length) { if (d.conf >= 40) out.push({ text, x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, conf: d.conf, k, one: true }); continue; }
        if (near.some((h) => h.k === 'H' && h.conf >= 60)) continue; // a Hebrew word the digits reading took for a number
        const nums = near.filter((h) => h.k === 'N' || h.k === 'D');
        if (nums.length > 1) continue;
        if (!nums.length) {
          // the Hebrew reading saw unsure letters where the digits reading sees a whole amount
          if (d.conf >= 60 && (k === 'D' || shape(text) >= 2)) { for (const h of near) out.splice(out.indexOf(h), 1); out.push({ text, x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, conf: d.conf, k, one: true }); }
          continue;
        }
        const h = nums[0];
        if (h.text === text) { h.both = true; continue; }
        const dWins = k === h.k ? (shape(text) - shape(h.text) || d.conf - h.conf) > 0 : k === 'D';
        const other = dWins ? h.text : text;
        if (dWins) Object.assign(h, { text, k, conf: d.conf, x0: d.x0, y0: d.y0, x1: d.x1, y1: d.y1, dg: true });
        h.doubt = other;
      }
      return out;
    };
    /** Words → rows (top to bottom), each right to left. A tilted photo: the tilt is measured and taken out first. */
    R.rows = function (words, flat) {
      if (!words.length) return [];
      const hs = words.map((w) => w.y1 - w.y0).sort((a, b) => a - b);
      const h = hs[hs.length >> 1] || 20;
      const cx = (w) => (w.x0 + w.x1) / 2, cy = (w) => (w.y0 + w.y1) / 2;
      const slopes = [];
      for (const a of words) {
        let best = null;
        for (const b of words) {
          if (b === a) continue;
          const dx = cx(b) - cx(a);
          if (dx <= h * 1.5 || dx > h * 30) continue;
          const dy = cy(b) - cy(a);
          if (Math.abs(dy) > Math.max(h * 0.7, dx * 0.2)) continue;
          if (!best || dx < best.dx) best = { dx, dy };
        }
        if (best) slopes.push(best.dy / best.dx);
      }
      slopes.sort((a, b) => a - b);
      const sl = !flat && slopes.length >= 5 ? slopes[slopes.length >> 1] : 0;
      const yy = (w) => cy(w) - sl * cx(w);
      const rows = [];
      for (const w of words.slice().sort((a, b) => b.x1 - a.x1)) {
        let best = null;
        for (const r of rows) {
          const last = r.words[r.words.length - 1];
          const d = Math.abs(yy(w) - yy(last));
          const tol = 0.5 * Math.min(Math.max(w.y1 - w.y0, last.y1 - last.y0), 1.6 * h);
          if (d < tol && (!best || d < best.d)) best = { d, r };
        }
        if (best) best.r.words.push(w); else rows.push({ words: [w] });
      }
      for (const r of rows) r.y = r.words.reduce((s, w) => s + yy(w), 0) / r.words.length;
      rows.sort((a, b) => a.y - b.y);
      return rows.map((r) => r.words.sort((a, b) => b.x1 - a.x1));
    };
    const isNum = (w) => w.k === 'N' && !/%$/.test(w.text);
    const isCode = (w) => w.k === 'N' && /^\d{2,6}$/.test(w.text);
    const isPct = (w) => w.k === 'N' && /%$/.test(w.text);
    const hasDec = (w) => w.k === 'N' && /\.\d/.test(w.text);
    // the columns of a balance line (previous, credited, used, left): words that are no line of their own
    // (letters only: a photo reads "זיכוי" as 'זיכו"')
    const BAL_WORD = /^(?:יתרה|יתרת|קודמת|זיכוי|זיכו|זכאות|ניצול|נוצל|ניצל|צבירה|נצבר|נצברו|מימוש|פתיחה|סגירה)$/;
    const BAL_COL = { test: (t) => BAL_WORD.test(String(t).replace(/[^א-ת]/g, '')) };
    /** Does this label name a payslip line on its own (asked of the parser itself)? */
    const named = (label) => { try { return !!Payslip.matchField(label); } catch (e) { return false; } };
    /**
     * A row that holds several cells (two tables side by side, or a strip of "name value name value") → one line
     * per name with its own numbers. Read as one line, a row gave the first table's amount to the second table's
     * name: "שכר יסוד 168.00 42.00 7,056.00 מס הכנסה 418.00" was income tax of 7,056. A new cell starts where a
     * Hebrew name follows a number; a short whole number right before the name is that line's code. On a page
     * whose numbers come before their names (numsFirst) the cut is the mirror of it.
     */
    R.cells = function (row, numsFirst) {
      const src = numsFirst ? row.slice().reverse() : row;
      const rowH = heightOf(row);
      const segs = [];
      let cur = [], seenN = false, seenDec = false;
      for (let i = 0; i < src.length; i++) {
        const w = src[i];
        if (w.k === 'H' && seenN && (i === 0 || src[i - 1].k !== 'H')) {
          // the name that starts here: a unit after a number ("168.00 שעות") is not one; after a whole number only a
          // name the reader knows starts a cell ("סעיף 14 מעסיק" stays one name)
          let j = i;
          while (j < src.length && src[j].k === 'H') j++;
          const run = src.slice(i, j);
          const label = (numsFirst ? run.slice().reverse() : run).map((x) => x.text).join(' ');
          // (nothing but a code before it is that name's own code, read first on a page that prints numbers first)
          // A line of information (a balance) keeps its own columns, unless what follows names a line of its own:
          // "חופשה: יתרה קודמת 1.75 זיכוי 1.00 ניצול 0.00 יתרה 2.75" cut into four, the first piece gave the PREVIOUS
          // balance as the balance (round 3, the parser's never-seen agency family: 1,196 balances wrong)
          const subColumn = run.every((x) => BAL_COL.test(x.text)) && !named(label);
          // A column of words inside the line (the department or the site: "90 שעות רגילות 64.95 40.22 א מזנון
          // 2,612.29"): the hours and the rate before it multiply out to the amount after it. Cut there, the line
          // lost its amount to the department and every hours line was asked for (the owner's Malam payslip, 9 Dec)
          const inner = !named(label) && innerColumn(cur, src[j]);
          if (!(run.length === 1 && UNIT.test(run[0].text)) && (seenDec || named(label)) && !cur.every(isCode) && !subColumn && !inner) {
            const code = [];
            // a code, or a percentage that is part of the name ("שעות נוספות 125%"), right before the name goes with it
            while (cur.length > 1 && (isCode(cur[cur.length - 1]) || isPct(cur[cur.length - 1])) && cur.slice(0, -1).some(hasDec)) code.unshift(cur.pop());
            segs.push(cur); cur = code; seenN = false; seenDec = false;
          }
        }
        // A side panel's "name: value" whose row sits a little off the table's row beside it ("ותק לשכר: 0.97", the
        // years, with the section's total 364.26 far to its left): a number far from a "name: value" cell is not that
        // name's. Read as one line it was a seniority supplement of 364.26 (the owner's Malam payslip, 9 Dec)
        if (isNum(w) && cur.length && labelValue(cur) && farFrom(cur[cur.length - 1], w, rowH)) { segs.push(cur); cur = []; seenN = false; seenDec = false; }
        cur.push(w);
        if (isNum(w)) { seenN = true; if (hasDec(w)) seenDec = true; }
      }
      if (cur.length) segs.push(cur);
      return numsFirst ? segs.map((x) => order(x.reverse())).reverse() : segs.map(codeLast);
    };
    const valOf = (w) => { const m = Payslip.numbersIn(w.text)[0]; return m ? Math.abs(m.v) : 0; };
    /**
     * Do two numbers of the cell so far multiply out to `next` (hours x rate = the amount after a column of words),
     * while the cell has no amount of its own yet (no number in it is two others multiplied)? Each factor printed
     * to two places may be half an agora off, so the product may be off by half a percent of their sum.
     */
    function innerColumn(cell, next) {
      if (!next || !isNum(next)) return false;
      const ns = cell.filter(isNum).map(valOf).filter((x) => x > 0), amt = valOf(next);
      if (ns.length < 2 || !(amt > 0)) return false;
      const fits = (a, b, c) => Math.abs(a * b - c) <= 0.005 * (a + b) + 0.02;
      for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) for (let k = 0; k < ns.length; k++) if (k !== i && k !== j && fits(ns[i], ns[j], ns[k])) return false;
      for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) if (fits(ns[i], ns[j], amt)) return true;
      return false;
    }
    /** The row's usual word height (0 when its words have no boxes: lines of text). */
    function heightOf(row) {
      const hs = row.map((w) => (w.y1 || 0) - (w.y0 || 0)).filter((x) => x > 0).sort((a, b) => a - b);
      return hs[hs.length >> 1] || 0;
    }
    /** A cell that holds a "name:" label with a number after it ("ותק לשכר: 0.97"). */
    function labelValue(cell) {
      let c = -1;
      cell.forEach((w, i) => { if (w.k === 'H' && /:$/.test(w.text)) c = i; });
      return c >= 0 && cell.slice(c + 1).some(isNum);
    }
    /** Are two words of a row more than six word heights apart, side to side? (never for words without boxes) */
    function farFrom(a, b, h) {
      if (!h || ![a.x0, a.x1, b.x0, b.x1].every(Number.isFinite)) return false;
      return Math.max(a.x0 - b.x1, b.x0 - a.x1) > 6 * h;
    }
    /**
     * A line code printed after the amount ("704 | נסיעות | 82.60" read right to left: "נסיעות 82.60 704"): a short
     * whole number at the end of a cell, right after an amount with agorot, is the code, and goes before the name where
     * the parser takes a code ("704 נסיעות 82.60"). Left at the end it was the amount: travel 704 for 82.60 (round 3,
     * the parser's never-seen agency family).
     */
    function codeLast(seg) {
      const n = seg.length;
      if (n < 3 || !isCode(seg[n - 1]) || !hasDec(seg[n - 2]) || !seg.some((w) => w.k === 'H')) return seg;
      // (a whole-shekel amount that two numbers before it multiply out to is the amount: "168.25 35.4 5956")
      const v = (w) => { const m = Payslip.numbersIn(w.text)[0]; return m ? Math.abs(m.v) : 0; };
      const last = v(seg[n - 1]), nums = seg.slice(0, n - 1).filter(isNum).map(v);
      for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) if (Math.abs(nums[i] * nums[j] - last) <= Math.max(1, last * 0.005)) return seg;
      return [seg[n - 1]].concat(seg.slice(0, n - 1));
    }
    /**
     * A cell of a page that prints the numbers first ("5,840.00 36.50 160.00 שכר יסוד 110": amount, rate, hours,
     * name, code) in the order the parser reads a line: code, name, then the numbers from the name outwards
     * ("110 שכר יסוד 160.00 36.50 5,840.00"). As printed, the code at the end was taken for the amount: income tax
     * 510 for 212.00.
     */
    function order(seg) {
      const n = seg.findIndex((w) => w.k === 'H');
      if (n <= 0) return seg;
      let e = n;
      while (e < seg.length && (seg[e].k === 'H' || seg[e].k === 'X' || isPct(seg[e]))) e++;
      const after = seg.slice(e), codes = after.filter(isCode);
      if (codes.length !== after.length) return seg; // numbers on both sides: left as printed
      return codes.concat(seg.slice(n, e), seg.slice(0, n).reverse());
    }
    // which way a row prints: the name first (right) and its numbers after it ('name'), or the numbers first ('num'),
    // or it does not say (''). A line code at the row's end ("... שכר יסוד 110") or start ("0001 שכר יסוד ...") is
    // passed over: it hid the way the row prints
    const rowWay = (r) => {
      if (r.length < 2) return '';
      let i = 0, j = r.length - 1;
      if (isCode(r[0]) && r[1].k === 'H') i = 1;
      if (isCode(r[j]) && r[j - 1].k === 'H') j--;
      const a = r[i], b = r[j];
      return a.k === 'H' && hasDec(b) ? 'name' : hasDec(a) && b.k === 'H' ? 'num' : '';
    };
    // the page's way, for the rows that do not say. One page can print both ways (a payments table with the amount
    // on the right over a summary with the names on the right): each row that says goes its own way
    const numbersFirst = (rows) => {
      let nameFirst = 0, numFirst = 0;
      for (const r of rows) { const w = rowWay(r); if (w === 'name') nameFirst++; else if (w === 'num') numFirst++; }
      return numFirst >= 3 && numFirst > nameFirst * 2;
    };
    const wayOf = (r, page) => { const w = rowWay(r); return w ? w === 'num' : page; };
    /** Rows of words → the payslip's lines, as text and as words (review asks a line which numbers were unsure). */
    R.lines = function (rows) {
      const hs = [].concat(...rows).map((w) => (w.y1 || 0) - (w.y0 || 0)).filter((x) => x > 0).sort((a, b) => a - b);
      const h = hs[hs.length >> 1] || 0;
      const numsFirst = numbersFirst(rows);
      const out = [];
      const push = (ws) => { if (ws.length) out.push({ text: ws.map((w) => w.text).join(' '), words: ws }); };
      let head = null; // a row of column names waiting for its row of values
      for (const row of rows) {
        const nums = row.filter(isNum);
        if (!nums.length && row.filter((w) => w.k === 'H').length >= 2) { head = h ? row : null; push(row); continue; }
        // values under a row of column names: each takes the name above it, by its place in the row; the names are
        // cut where the row of names has its widest gaps, and only when those gaps stand out
        let paired = null;
        if (head && nums.length) {
          const anchors = [];
          for (const w of row) {
            const last = anchors[anchors.length - 1];
            if (w.k === 'H' || w.k === 'X') { if (last && last.label) last.ws.push(w); else anchors.push({ label: true, ws: [w] }); } else anchors.push({ ws: [w] });
          }
          const k = anchors.length;
          // (a row whose name stands outside the columns, under no column name of its own, is a named row of a table:
          // "חופשה 2.33 1.17 3.00 0.49" under "י.פתיחה זיכוי ניצול הפרשים י.סגירה". Paired one by one, its name took
          // the first column and every number the column next to its own, the vacation balance was lost and "הפרשים
          // 3.00" became wage differences (the owner's Malam payslip, 9 Dec). The parser reads such a row as it is. A
          // fund's name under the table's "name" column is paired as before)
          const under = (a) => head.some((hw) => a.ws.some((x) => Math.min(x.x1, hw.x1) > Math.max(x.x0, hw.x0)));
          const rowName = anchors[0].label && !under(anchors[0]);
          if (k >= 2 && k <= head.length && !rowName) {
            const gaps = [];
            for (let i = 1; i < head.length; i++) gaps.push({ i, g: head[i - 1].x0 - head[i].x1 });
            const cut = gaps.slice().sort((a, b) => b.g - a.g).slice(0, k - 1);
            const inner = gaps.filter((g) => !cut.includes(g));
            const minCut = cut.length ? Math.min(...cut.map((g) => g.g)) : Infinity, maxIn = inner.length ? Math.max(...inner.map((g) => g.g)) : 0;
            if (minCut > Math.max(maxIn * 1.4, h * 0.5)) {
              const at = new Set(cut.map((g) => g.i));
              const cells = [[]];
              head.forEach((w, i) => { if (at.has(i)) cells.push([]); cells[cells.length - 1].push(w); });
              const pairs = anchors.map((a, i) => ({ a, label: cells[i].map((w) => w.text).join(' '), cell: cells[i] })).filter((p) => !p.a.label && p.a.ws[0].k === 'N');
              if (pairs.some((p) => named(p.label))) paired = pairs;
            }
          }
        }
        if (paired) { for (const p of paired) push(p.cell.map((w) => Object.assign({}, w)).concat(p.a.ws)); continue; }
        if (nums.length && !row.some((w) => w.k === 'H')) { push(row); continue; } // numbers alone: the names row stays for the next one
        head = null;
        for (const seg of R.cells(row, wayOf(row, numsFirst))) push(seg);
      }
      return out;
    };
    /** A PDF's own words with their boxes (Timesheet.wordsFromPdfItems) → lines, as a picture's: every word sure. */
    R.pdfLines = function (ws) {
      const words = R.words((ws || []).map((w) => Object.assign({ conf: 100 }, w)), []);
      for (const w of words) w.both = true;
      return R.lines(R.rows(words, true)); // a PDF page is never tilted: small offsets between its pieces (a form field a little higher) read as a tilt and moved values a row
    };
    /** Text lines (a PDF's own text) cut into cells the same way. */
    R.textLines = function (lines) {
      const rows = lines.map((l) => String(l).split(/\s+/).filter(Boolean).map((t) => ({ text: t, k: kindOf(t) === 'N' && numTok(t) !== t ? 'X' : kindOf(t) })));
      const numsFirst = numbersFirst(rows);
      const out = [];
      for (const r of rows) for (const seg of R.cells(r, wayOf(r, numsFirst))) out.push(seg.map((w) => w.text).join(' '));
      return out;
    };
    /**
     * What the reader is not sure of is not shown as a value: the line stays on the check screen asking to be filled
     * in, with the text it was read from. Sure are the amounts the payslip's own arithmetic confirms: the payment
     * lines add up to the gross, the deductions to their total, gross less deductions is the net, hours × rate is the
     * line's amount. Of the rest:
     *  - from a picture (source 'ocr') a payment, a deduction or a total is emptied: one misread digit gives another
     *    amount that looks just as real, and nothing on the page says so. The employer's lines and the information
     *    (days, balances, credit points) stay only when both readings of the picture read the same number surely,
     *    and when what they can be checked against agrees (an employer's part is a few percent of the gross, the
     *    work days fit the work hours);
     *  - from any source a value that cannot be is emptied: a deduction above all the deductions or the gross, a
     *    payment above the gross, hours × rate that is not the line's amount, a year's total below this month's,
     *    45 credit points (a mother of three small children has 16), 45 work days, 18 work hours over 18 days;
     *  - a line with a word that was not read may be another line than the one it was taken for: it goes to the lines
     *    to name, with its amount.
     * An answer of the optional AI (source 'ai') passes the same checks of what cannot be.
     * Returns { key: why } for what was emptied ('sum', 'read', 'name', 'range').
     */
    R.review = function (parsed, lines, source) {
      const F = parsed.fields, unsure = {};
      parsed.other = parsed.other || [];
      const ocr = source === 'ocr';
      const num = (k) => (F[k] && F[k].value != null ? +F[k].value : null);
      const keys = (kind) => Payslip.FIELDS.filter((f) => f.kind === kind && num(f.key) != null).map((f) => f.key);
      const sum = (ks) => ks.reduce((a, k) => a + num(k), 0);
      const same = (a, b) => Math.abs(a - b) <= 0.05;
      // a field knows the line it came from by its text, as the parser kept it (direction marks and spaces aside)
      // The parser keeps a line as IT read it (Payslip.normalize: quotes, "סה'יכ" as סה"כ, a table border dropped), and
      // may keep a part of a row or a row with the next one's numbers: both sides are normalized the same way, and a
      // part or a longer line finds its row by containment (round 2: found by the exact text only, such a field had no
      // words and from a photo it was emptied though read right)
      const tkey = (t) => {
        let s = String(t).replace(MARKS, '');
        try { if (Payslip.normalize) s = Payslip.normalize(s); } catch (e) { /* as it is */ }
        return s.replace(/\s+/g, ' ').trim();
      };
      const keyed = (lines || []).map((l) => ({ k: tkey(l.text), l }));
      const byText = new Map(keyed.map((x) => [x.k, x.l]));
      const lineOf = (t) => {
        const k = tkey(t);
        if (byText.has(k)) return byText.get(k);
        if (k.length < 6) return null;
        const part = keyed.filter((x) => x.k.length >= 6 && x.k.includes(k)).sort((a, b) => a.k.length - b.k.length)[0];
        if (part) return part.l;
        const head = keyed.filter((x) => x.k.length >= 6 && k.startsWith(x.k)).sort((a, b) => b.k.length - a.k.length)[0];
        return head ? head.l : null;
      };
      const wordsOf = (v) => [].concat(...String(v.line || '').split(' | ').map(lineOf).filter(Boolean).map((l) => l.words || []));
      // a line whose name has a word the reader could not read may be another line, and so may a line with no name
      // at all ("150% 10 52.50 525.00": overtime or Shabbat?): no amount is shown for it; the row is asked for, with
      // the line it was read from. (Moved to the unnamed lines, as in round 2, the check then read it as a line the
      // payslip does not have and reported its pay as missing.)
      for (const k of Object.keys(F)) {
        const v = F[k];
        if (source === 'ai' || !Payslip.FIELD[k] || (HEBW.test(String(v.line || '')) && !wordsOf(v).some((w) => w.k === 'X'))) continue;
        F[k] = { value: null, qty: null, line: v.line, asked: true, why: 'name' };
        unsure[k] = 'name';
      }
      // A line the parser left unnamed because a word on it was not read ("שעות naw 150% 12.00 51.48 617.76", שבת
      // misread): when it names a line once that word is set aside, it is asked for under that name. Left among the
      // unnamed lines only, the check took its pay as not paid ("שעות שלא שולמו" 527 too much, round 4's parser).
      // So is a line the parser dropped altogether because none of its name was read ("nivw naw 150% iis 12.00 51.48
      // 617.76"): a line read with an amount and unread words that no field and no unnamed line took.
      if (source !== 'ai') {
        const askFrom = (ws, line) => {
          if (!ws.some((w) => w.k === 'X')) return;
          let f = null;
          try { f = Payslip.matchField(ws.filter((w) => w.k !== 'X').map((w) => w.text).join(' ')); } catch (e) { f = null; }
          // (no name at all, "Nive nag 50% 12.00 51.48 617.76": numbers that multiply out, hours × rate = pay, say an
          // hour line was there; asked as one, so the check takes its hours as unknown, never as unpaid)
          if (!f) {
            const ns = ws.filter((w) => w.k === 'N' && hasDec(w)).map((w) => { const m = Payslip.numbersIn(w.text)[0]; return m ? Math.abs(m.v) : 0; });
            let proven = false;
            for (let a = 0; a < ns.length && !proven; a++) for (let b = a + 1; b < ns.length && !proven; b++) for (let c = 0; c < ns.length; c++) if (c !== a && c !== b && ns[a] > 0 && ns[b] > 0 && Math.abs(ns[a] * ns[b] - ns[c]) <= Math.max(0.02, ns[c] * 0.002)) { proven = true; break; }
            const free = ['rest150', 'ot150', 'ot125'].find((k) => !F[k]);
            if (proven && free) f = Payslip.FIELD[free];
          }
          if (f && !F[f.key]) { F[f.key] = { value: null, qty: null, line, asked: true, why: 'name' }; unsure[f.key] = 'name'; }
        };
        for (const o of parsed.other) askFrom(wordsOf({ line: o.line }), o.line);
        const taken = [].concat(...Object.values(F).map((v) => String(v.line || '').split(' | ')), parsed.other.map((o) => String(o.line))).map(tkey);
        for (const l of lines || []) {
          const k = tkey(l.text);
          if (!(l.words || []).some(hasDec) || taken.some((t) => t && (t === k || t.includes(k) || k.includes(t)))) continue;
          askFrom(l.words || [], l.text);
        }
      }
      const g = num('gross'), n = num('net'), td = num('totalDeductions');
      const pays = keys('pay'), deds = keys('ded');
      const ok = new Set();
      const c1 = g != null && pays.length && same(sum(pays), g);
      const c2 = td != null && deds.length && same(sum(deds), td);
      const c3 = g != null && n != null && td != null && same(g - td, n);
      const c3b = g != null && n != null && td == null && deds.length && same(g - sum(deds), n);
      if (c1) ['gross'].concat(pays).forEach((k) => ok.add(k));
      if (c2) ['totalDeductions'].concat(deds).forEach((k) => ok.add(k));
      if (c3) ['gross', 'net', 'totalDeductions'].forEach((k) => ok.add(k));
      if (c3b) ['gross', 'net'].concat(deds).forEach((k) => ok.add(k));
      // hours × rate printed on one line: the amount it gives confirms the line, another amount says it was misread
      // (a line put together from several lines is confirmed by none of them, and given away by any)
      const tokOf = (v, x) => wordsOf(v).find((w) => { if (w.k !== 'N') return false; const m = Payslip.numbersIn(w.text)[0]; return m && Math.abs(Math.abs(m.v) - Math.abs(x)) < 0.005; });
      // From a picture the amount and the rate must have been read with their agorot: a lost decimal point can multiply
      // out by chance ("10.00 45.63 456.30" read "10.00 4563 456.30" gave 10 × 456.30 = 4,563 as the overtime pay)
      const dec = (v, x) => { const w = tokOf(v, x); return !!w && /\.\d/.test(w.text); };
      const prod = (v) => (v.qty != null && v.rate != null && v.value != null ? Math.abs(v.qty * v.rate - v.value) <= Math.max(0.02, Math.abs(v.value) * 0.002) && (!ocr || (dec(v, v.value) && dec(v, v.rate))) : null);
      for (const k of Object.keys(F)) if (prod(F[k]) === true && !String(F[k].line).includes(' | ')) ok.add(k);
      // The same proof when the parser did not say which number is the hours (it leaves the hours out without a
      // column heading to tell): two other numbers on the amount's own line that multiply to it confirm the amount,
      // and the hours stay the parser's call. (With the parser of round 2 "10.00 45.63 456.30" came without hours
      // and rate, and a right amount from a photo was left to fill in.)
      const pairProof = (v) => {
        if (v.value == null || v.qty != null || String(v.line).includes(' | ')) return false;
        const ws = wordsOf(v).filter((w) => w.k === 'N' && !/%$/.test(w.text));
        const own = tokOf(v, v.value);
        if (!own || (ocr && !/\.\d/.test(own.text))) return false;
        // the parser's own two numbers, in no order (`factors`, round 3): their product is the amount
        if (Array.isArray(v.factors) && v.factors.length === 2 && v.factors.every((x) => +x > 0) && Math.abs(v.factors[0] * v.factors[1] - v.value) <= Math.max(0.02, Math.abs(v.value) * 0.002)) return true;
        // (from a picture the amount and at least one of the two with agorot: a whole number of hours is common, and a
        // lost decimal point does not multiply out to an amount read with its agorot)
        const ns = ws.filter((w) => w !== own).map((w) => { const m = Payslip.numbersIn(w.text)[0]; return m ? { v: Math.abs(m.v), d: /\.\d/.test(w.text) } : null; }).filter((x) => x && x.v > 0);
        for (let i = 0; i < ns.length; i++) for (let j = i + 1; j < ns.length; j++) if ((!ocr || ns[i].d || ns[j].d) && Math.abs(ns[i].v * ns[j].v - v.value) <= Math.max(0.02, Math.abs(v.value) * 0.002)) return true;
        return false;
      };
      for (const k of Object.keys(F)) if (Payslip.FIELD[k] && Payslip.FIELD[k].hours && pairProof(F[k])) ok.add(k);
      // read the same by both readings (or by the one that saw it), surely
      const firm = (w) => !!w && w.doubt == null && !w.one && w.conf >= 90;
      // the work days and the work hours check each other: 4 to 13 hours a day on average (as read, before review)
      const days0 = num('workDays'), hours0 = num('workHours');
      const tax0 = num('incomeTax');
      // the year's gross so far holds this month's: below any amount of the month it lost a digit
      const most = Math.max(0, ...Payslip.FIELDS.filter((x) => x.kind === 'pay' || x.kind === 'total').map((x) => num(x.key) || 0));
      const paySum0 = sum(pays);
      const tg0 = num('taxableGross'), yg0 = num('ytdGross');
      const dayFit = days0 != null && hours0 != null && days0 > 0 && hours0 / days0 >= 2 && hours0 / days0 <= 14;
      for (const k of Object.keys(F)) {
        const v = F[k], f = Payslip.FIELD[k];
        if (!f) continue;
        const p0 = prod(v), money = f.kind === 'pay' || f.kind === 'ded' || f.kind === 'total';
        let why = '';
        if (v.value == null) why = '';
        else if (p0 === false && !ok.has(k)) why = 'sum';
        else if (!ok.has(k)) {
          if (f.kind === 'ded' && ((td != null && v.value > td + 2) || (g != null && v.value >= g))) why = 'sum';
          else if (f.kind === 'pay' && g != null && v.value > g + 2) why = 'sum';
          else if (k === 'creditPoints' && !(v.value >= 0 && v.value <= 30)) why = 'range';
          // a balance whose number follows "קודמת" is the previous balance (a balance line cut after it, round 3)
          else if ((k === 'vacationBalance' || k === 'sickBalance') && /קודמ[תה]\s*[\d.,]+\s*$/.test(String(v.line || '').replace(MARKS, '').split(' | ').pop())) why = 'name';
          else if (k === 'workDays' && !(v.value >= 0 && v.value <= 31)) why = 'range';
          else if (k === 'workHours' && !(v.value >= 0 && v.value <= 400)) why = 'range';
          else if ((k === 'workDays' || k === 'workHours') && days0 != null && hours0 != null && !dayFit) why = 'range';
          else if ((k === 'vacationBalance' || k === 'sickBalance') && !(v.value > -100 && v.value <= 400)) why = 'range';
          else if (k === 'ytdGross' && v.value < most - 2) why = 'range';
          // the year's gross that IS this month's gross (outside January) is the month's line taken for the year's; a
          // taxable gross far above every amount of the month is the year's (round 3: a page read upside down puts the
          // year's heading after its lines)
          else if (k === 'ytdGross' && !/-01$/.test(String(parsed.period || '')) && (g != null ? Math.abs(v.value - g) <= 1 : Math.abs(v.value - most) <= 1 || (pays.length > 1 && Math.abs(v.value - paySum0) <= 1))) why = 'range';
          else if (k === 'taxableGross' && most > 0 && v.value > most * 1.6 + 500) why = 'range';
          // the month's taxable gross far above the year's gross: one is the other's (both)
          else if ((k === 'taxableGross' || k === 'ytdGross') && tg0 != null && yg0 != null && tg0 > yg0 * 1.6 + 500) why = 'range';
          else if (k === 'ytdTax' && tax0 != null && v.value < tax0 - 2) why = 'range';
          else if (ocr && money) why = 'sum';
          else if (ocr && f.kind === 'emp' && !(g != null && v.value >= g * 0.015 && v.value <= g * 0.09)) why = 'range';
          else if (ocr) {
            const w = tokOf(v, v.value);
            const whole = k === 'workDays' || (k === 'workHours' && dayFit);
            if (!firm(w) || (!whole && !/[.]\d/.test(w.text)) || (k === 'workDays' && !dayFit)) why = 'read';
          }
        }
        // emptied, it stays as a line the reader saw and asks for: { value: null, asked: true } (the shape agreed with
        // the parser, round 3), never dropped as if the payslip did not have it
        if (why) { unsure[k] = why; v.value = null; v.asked = true; v.why = why; }
        // the hours of a line: sure when hours × rate is the line's amount; with no rate printed, when the amount is
        // sure and over the hours gives an hourly rate there can be (15 to 500), and the hours were read surely. The
        // rate of a line ("43.75") taken for its hours (5) gave 43.75 hours of overtime
        if (v.qty != null) {
          const perHour = v.rate == null && v.value != null && v.qty > 0 ? v.value / v.qty : null;
          const sure = (p0 === true && v.value != null) || (perHour != null && perHour >= 15 && perHour <= 500 && (!ocr || firm(tokOf(v, v.qty))));
          // (hours × rate is the amount both ways round: on an hour line, hours whose rate is under any wage, 15 ₪, are
          // the rate taken for the hours: "שעות שבת 7.25 60.00 435.00" as 60 hours at 7.25, a "low Shabbat rate" of
          // 3,165 ₪ owed; round 3, the parser's never-seen upside-down page)
          const swapped = f.hours && v.rate != null && !(+v.rate >= 15);
          if (!(v.qty > 0 && v.qty <= 400) || !sure || swapped) { unsure[k + '.qty'] = 'read'; v.qty = null; }
        }
        if (v.rate != null && (v.value == null || v.qty == null)) delete v.rate;
        // a line the parser itself asks for (it found the line, not its amount) is asked for here too
        if (v.value == null && !v.asked) { v.asked = true; v.why = v.why || 'read'; }
      }
      // The hours of an hour line, when another hour line has its hours: the check adds them up, and a line without
      // its hours (unsure, or left out by the parser) made the sum short and said "שעות שלא שולמו" for its whole
      // amount (round 3: Shabbat 240 read right, its 4 hours unsure, "240 owed"). Asked for: { asked: true, why: 'qty' }
      // with the amount kept; the person types the hours from the payslip (or removes the line).
      // So is a line whose two numbers the parser could not order (`factors`): its hours are on the payslip, and with
      // amounts only the check judged the overtime by its pay ("שעות נוספות חסרות 21.09" on a right payslip, round 3)
      const hourKeys = Payslip.FIELDS.filter((f) => f.hours && F[f.key]).map((f) => f.key);
      // (a payslip that prints its work hours prints its lines' hours too: with all of them left out, round 4's parser)
      const withHours = hourKeys.some((k) => F[k].qty != null) || hours0 > 0;
      for (const k of hourKeys) if (F[k].value != null && F[k].qty == null && !F[k].asked && (withHours || Array.isArray(F[k].factors))) { F[k].asked = true; F[k].why = 'qty'; unsure[k + '.qty'] = unsure[k + '.qty'] || 'missing'; }
      return unsure;
    };
    return R;
  }());
  App.SlipRead = SlipRead;
  /** A picture of a payslip (a photo, a screenshot, a scanned page) → its lines (SlipRead). */
  async function slipLinesOf(image, progress, signal) {
    if (!root.DocRead) {
      // without the table reader: Tesseract's own text, line by line, with nothing marked sure
      const text = await ocr(image, progress);
      return text.split('\n').map((t) => ({ text: t.trim(), words: [] })).filter((l) => l.text);
    }
    const readOf = async (img) => {
      // the table's ruled lines taken out first: a digit touching a cell's border was lost with it
      // signal: the person left the screen, the reading stops (a DocRead that knows it ends its workers)
      const got = await root.DocRead.words(img, progress, { lines: true, signal });
      const cv = got.canvas || {};
      return { lines: SlipRead.lines(SlipRead.rows(SlipRead.words(got.he, got.dg))), heb: got.he.filter((w) => /[א-ת]{2}/.test(w.text) && w.conf >= 70).length, wide: cv.width > cv.height * 1.1 };
    };
    let best = await readOf(image);
    // a page photographed sideways (no orientation in the file) reads as nothing: a picture wider than it is tall is
    // turned and read again (a payslip is a standing page; a tall picture that read nothing is not read three times)
    if (best.heb < 12 && best.wide) {
      for (const deg of [90, 270]) {
        if (signal && signal.aborted) break;
        const r = await readOf(await turned(image, deg));
        if (r.heb >= 12 && r.heb > best.heb * 2) { best = r; break; }
      }
    }
    return best.lines;
  }
  /** A picture turned by 90 or 270 degrees, on a canvas no longer than the reader uses (2600px). */
  async function turned(image, deg) {
    const src = image instanceof HTMLCanvasElement ? image : await createImageBitmap(image, { imageOrientation: 'from-image' });
    const s = Math.min(1, 2600 / Math.max(src.width, src.height));
    const w = Math.round(src.width * s), h = Math.round(src.height * s);
    const c = document.createElement('canvas');
    c.width = h; c.height = w;
    const g = c.getContext('2d');
    g.translate(h / 2, w / 2);
    g.rotate((deg * Math.PI) / 180);
    g.drawImage(src, -w / 2, -h / 2, w, h);
    if (src.close) src.close();
    return c;
  }
  /**
   * A PDF page's text items, with the value of every filled form field as one more item at the field's place.
   * pdf.js gives form fields only through the annotations: a payslip whose amounts are form fields showed its names
   * and the hours column but no amount, and the hours became the base pay (intake W2, 17 Nov 2026).
   */
  async function pageItems(page) {
    const tc = await page.getTextContent();
    let an = [];
    try { an = await page.getAnnotations({ intent: 'display' }); } catch (e) { /* none */ }
    const form = (an || []).filter((a) => a && a.subtype === 'Widget' && !a.hidden && typeof a.fieldValue === 'string' && a.fieldValue.trim() && Array.isArray(a.rect))
      .map((a) => {
        // as wide as its text, where the field puts it (left, centre, right): as wide as the field's box, the value
        // touched the next column and was glued to it ("6,200.0038.75", no amount read)
        const str = a.fieldValue.trim(), h = a.rect[3] - a.rect[1], size = h * 0.6, box = a.rect[2] - a.rect[0] - 4;
        const w = Math.max(1, Math.min(box, str.length * size * 0.55));
        const x = a.textAlignment === 2 ? a.rect[2] - 2 - w : a.textAlignment === 1 ? a.rect[0] + (a.rect[2] - a.rect[0] - w) / 2 : a.rect[0] + 2;
        return { str, dir: 'ltr', transform: [size, 0, 0, size, x, a.rect[1] + h * 0.25], width: w, height: size };
      });
    return tc.items.concat(form);
  }
  App.pdfPageItems = pageItems;
  /**
   * A PDF page drawn as a picture for the reader: 2.5 times its size, but never above 12 million pixels (an odd page
   * size at 2.5 passed the canvas limit of a phone's browser, and its memory).
   */
  async function pagePicture(page) {
    const v1 = page.getViewport({ scale: 1 });
    const scale = Math.min(2.5, Math.sqrt(12e6 / Math.max(1, v1.width * v1.height)));
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    return { canvas, scale };
  }
  /**
   * A payslip's pages joined: readPage(p) → the lines of page p (1..n). Every page is read up to where the next payslip,
   * of another month, begins (more: the file holds more than one); a page with next to no text is left out. Both kinds
   * of PDF go through here: a scanned one stopped at the first page that held a payslip, and the second page's lines
   * (pension, the net...) were "not found" on a correct payslip (1.46 review). → { lines, more, first }, first: the
   * first page's lines (shown when nothing held a payslip).
   */
  async function slipPages(n, readPage, signal) {
    const holdsSlip = (text) => { const p = Payslip.parseText(text).fields; return !!(p.gross || p.net || p.base || p.totalDeductions); };
    let all = [], period = null, more = false, first = null;
    for (let p = 1; p <= n; p++) {
      if (signal && signal.aborted) break;
      const lines = (await readPage(p)) || [];
      if (!first) first = lines;
      const t = lines.map((l) => l.text).join('\n');
      if (t.replace(/\s/g, '').length <= 80) continue;
      const per = Payslip.detectPeriod(t);
      // the next month's payslip: not read, and the check says the file holds more than one (more)
      if (all.length && period && per && per !== period && holdsSlip(t)) { more = true; break; }
      if (!period && holdsSlip(t)) period = per;
      all = all.concat(lines);
    }
    return { lines: all, more, first: first || [] };
  }
  App.slipPages = slipPages; // (tests)
  /**
   * A payslip file → { text, lines, source }. A PDF: the text of its pages (pdf.js), cut into cells; a PDF with no
   * text (scanned): each page read as a picture. A PDF of several payslips (a year's file) is read up to where the next
   * payslip, of another month, begins: added together, two months gave double amounts (slipPages).
   */
  async function extractSlip(file, progress, signal) {
    if (root.DocRead) await root.DocRead.check(file); // an empty file, a cloud file not on the phone yet: said as such
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    if (!isPdf) { const lines = await slipLinesOf(file, progress, signal); return { lines, text: lines.map((l) => l.text).join('\n'), source: 'ocr' }; }
    await loadScript(LIBS.pdf);
    const pdfjs = root.pdfjsLib;
    pdfjs.GlobalWorkerOptions.workerSrc = LIBS.pdfWorker;
    const doc = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
    const pages = Math.min(doc.numPages, 4);
    const txt = await slipPages(pages, async (p) => {
      progress(`קורא עמוד ${p} מתוך ${doc.numPages}…`);
      const items = await pageItems(await doc.getPage(p));
      // the words with their boxes, through the same rows and cells as a picture: a row of column names over a row of
      // numbers is paired by where the columns are (by the text alone "שעות עבודה" took the work days, 18)
      return root.Timesheet && root.Timesheet.wordsFromPdfItems ? SlipRead.pdfLines(root.Timesheet.wordsFromPdfItems(items, (p - 1) * 5000))
        : SlipRead.textLines(Payslip.linesFromPdfItems(items)).map((t) => ({ text: t, words: [] }));
    });
    if (txt.lines.length) return { lines: txt.lines, text: txt.lines.map((l) => l.text).join('\n'), source: 'pdf', more: txt.more };
    // scanned: each page as a picture, all of them joined as the text pages are
    progress('ה-⁠PDF סרוק: מריץ זיהוי טקסט…');
    const ocr = await slipPages(pages, async (p) => {
      const { canvas } = await pagePicture(await doc.getPage(p));
      const lines = await slipLinesOf(canvas, progress, signal);
      canvas.width = canvas.height = 0; // the page's pixels let go at once (a phone's memory)
      return lines;
    }, signal);
    const lines = ocr.lines.length ? ocr.lines : ocr.first;
    return { lines, text: lines.map((l) => l.text).join('\n'), source: 'ocr', more: ocr.more };
  }
  /**
   * A picture or a PDF → its words, each with its box ({ text, x0, y0, x1, y1 }, y down), for reading a table
   * (a work schedule): a picture through the same Hebrew OCR, a PDF from its own text (an OCR of the first page
   * when it is scanned).
   */
  App.readDocWords = async function (file, progress, opts) {
    opts = opts || {};
    if (root.DocRead) await root.DocRead.check(file);
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    if (isPdf) {
      await loadScript(LIBS.pdf);
      const pdfjs = root.pdfjsLib;
      pdfjs.GlobalWorkerOptions.workerSrc = LIBS.pdfWorker;
      const doc = await pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false }).promise;
      // every page up to 8 (a month's report can run to a second page), each below the one before; letters drawn one
      // by one or spread out are put back into words (Timesheet.wordsFromPdfItems). Was: 4 pages of text, and only
      // the FIRST page of a scanned report, shown as if it were the whole report (intake D2: 2 of 8 shifts)
      const pagesRead = Math.min(doc.numPages, 8);
      const pageWords = [];
      for (let p = 1; p <= pagesRead; p++) pageWords.push(root.Timesheet.wordsFromPdfItems(await pageItems(await doc.getPage(p)), (p - 1) * 5000));
      const meta = { pages: doc.numPages, pagesRead };
      // a PDF with text keeps its text pages (a thin page, a cover or an empty last page, is not read as a picture)
      if (pageWords.some((ws) => ws.length > 6)) {
        const words = [].concat(...pageWords.filter((ws) => ws.length > 6));
        return Object.assign({ words, text: words.map((w) => w.text).join(' '), source: 'pdf' }, meta);
      }
      // scanned: every page read as a picture, its words brought back to the page's own size and place
      progress('ה-⁠PDF סרוק: מריץ זיהוי טקסט…');
      let words = [], text = [];
      for (let p = 1; p <= pagesRead; p++) {
        if (opts.signal && opts.signal.aborted) break;
        const { canvas, scale } = await pagePicture(await doc.getPage(p));
        const got = await ocrWords(canvas, progress, opts);
        const k = (got.width ? canvas.width / got.width : 1) / scale;
        canvas.width = canvas.height = 0;
        words = words.concat(got.words.map((w) => Object.assign({}, w, { x0: w.x0 * k, x1: w.x1 * k, y0: w.y0 * k + (p - 1) * 5000, y1: w.y1 * k + (p - 1) * 5000 })));
        text.push(got.text);
      }
      return Object.assign({ words, text: text.join(' '), source: 'ocr' }, meta);
    }
    return Object.assign(await ocrWords(file, progress, opts), { source: 'ocr' });
  };
  async function ocrPass(image, lang, progress, label) {
    const worker = await root.Tesseract.createWorker(lang, 1, {
      logger: (m) => { if (m.status === 'recognizing text') progress(`${label}… ${Math.round(m.progress * 100)}%`); },
    });
    try {
      const { data } = await worker.recognize(image);
      let ws = data.words;
      if (!ws && data.blocks) ws = data.blocks.flatMap((b) => (b.paragraphs || []).flatMap((p) => (p.lines || []).flatMap((l) => l.words || [])));
      const words = (ws || []).filter((w) => w && w.text && w.text.trim() && (w.confidence == null || w.confidence > 20))
        .map((w) => ({ text: w.text.trim(), x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1 }));
      return { words, text: data.text || '' };
    } finally { await worker.terminate(); }
  }
  // hours like 08:00-16:00 (or 8-16) in a word
  const TIMEY = /\d{1,2}(?::\d{2})?\s*[-–—]\s*\d{1,2}(?::\d{2})?|\d{1,2}:\d{2}/;
  /**
   * The words of a picture. The Hebrew model sometimes misreads hours that sit next to Hebrew ("08:00-16:00"
   * came out "60 ה"), so a second pass reads the picture with the English model only, which reads digits well:
   * hours it finds where the first pass has no hours take the place of what the first pass read there.
   */
  async function ocrWords(image, progress, opts) {
    // the picture made easy to read first (app/docread.js: light evened out, two readings); width: the size it was
    // read at, so a caller can bring the boxes back to its own size
    if (root.DocRead) { const got = await root.DocRead.words(image, progress, opts || {}); return { words: got.words, text: got.he.map((w) => w.text).join(' '), width: got.canvas ? got.canvas.width : 0 }; }
    await loadScript(LIBS.tesseract);
    progress('מכין את מנוע הקריאה…');
    const he = await ocrPass(image, 'heb+eng', progress, 'מזהה טקסט');
    let en;
    try { en = await ocrPass(image, 'eng', progress, 'בודק את השעות'); } catch (e) { return he; }
    const overlap = (a, b) => {
      const ix = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)), iy = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
      return ix * iy / Math.max(1, Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0)));
    };
    let words = he.words.slice();
    for (const w of en.words) {
      if (!TIMEY.test(w.text)) continue;
      const near = words.filter((h) => overlap(h, w) > 0.3);
      if (near.some((h) => TIMEY.test(h.text))) continue;
      words = words.filter((h) => !near.includes(h)).concat([w]);
    }
    return { words, text: he.text };
  }

  /* ---------------- flow: upload → extract → verify ---------------- */
  App.actions['payslip-new'] = () => {
    if (UI.sheets.length) UI.closeAll();
    UI.openSheet({
      title: 'ניתוח תלוש שכר',
      body: `<div class="small muted" style="margin-bottom:12px">מעלים את התלוש (PDF או צילום). הקריאה מתבצעת בטלפון: התלוש לא נשלח לשום מקום.</div>
        <label class="btn big" style="margin-bottom:10px">${icon('upload')} בחר קובץ PDF או תמונה<input type="file" accept="application/pdf,image/*" id="ps-file" class="sr"></label>
        <label class="btn tonal block" style="margin-bottom:10px">${icon('camera')} צלם את התלוש<input type="file" accept="image/*" capture="environment" id="ps-cam" class="sr"></label>
        <button class="btn outlined block" data-manual>${icon('edit')} הזנה ידנית (בלי קובץ)</button>
        <div class="tiny muted" style="margin-top:12px">טיפ: PDF מקורי מדויק יותר מצילום. בצילום: תאורה טובה, ישר מלמעלה, כל התלוש בפריים.</div>${DISCLAIMER}`,
      onMount: (el) => {
        const go = async (file) => {
          if (!file) return;
          UI.closeTop();
          setTimeout(() => startExtraction(file), 320);
        };
        el.querySelector('#ps-file').onchange = (e) => go(e.target.files[0]);
        el.querySelector('#ps-cam').onchange = (e) => go(e.target.files[0]);
        el.querySelector('[data-manual]').onclick = () => { UI.closeTop(); setTimeout(() => verifySheet({ fields: {}, other: [], period: defaultPeriod(), text: '', source: 'manual' }), 320); };
      },
    });
  };
  /** A payslip file that came from elsewhere (shared to the app): straight to reading it. */
  App.payslipFromFile = (file) => { if (UI.sheets.length) UI.closeAll(); startExtraction(file); };
  function defaultPeriod() {
    const emp = S.employers[0];
    return U.addMonthKey(Engine.periodOf(U.todayKey(), emp).key, -1);
  }
  // Every way a payslip comes in passes startExtraction: the file picker, the camera, and a file shared from another
  // app (App.payslipFromFile). A payslip is a PDF or a photo of up to 25MB, as the other imports: the picker's
  // accept= is only a hint, and a shared file can be of any kind and size (security audit, 13 Nov 2026).
  const PAYSLIP_MAX = 25 * 1024 * 1024;
  function payslipFileProblem(file) {
    if (!file) return 'לא נבחר קובץ';
    const type = String(file.type || '').toLowerCase();
    const name = String(file.name || '').toLowerCase();
    const ok = type === 'application/pdf' || type.startsWith('image/') || (!type && /\.(pdf|jpe?g|png|webp|heic|heif|gif|bmp)$/.test(name));
    if (!ok) return 'אפשר לקרוא תלוש רק מקובץ PDF או מתמונה';
    if (!(file.size <= PAYSLIP_MAX)) return 'הקובץ גדול מדי (עד 25MB)';
    return '';
  }
  App.payslipFileProblem = payslipFileProblem;
  async function startExtraction(file) {
    const bad = payslipFileProblem(file);
    if (bad) { UI.invalid(bad); return; }
    let statusEl = null, gone = false;
    const stop = typeof AbortController === 'function' ? new AbortController() : null;
    UI.openSheet({
      title: 'קורא את התלוש…',
      body: `<div class="empty"><div class="art">${icon('receipt')}</div><h3 id="ps-status">מתחיל…</h3><div class="small">${esc(file.name)}</div></div>`,
      onMount: (el) => { statusEl = el.querySelector('#ps-status'); statusEl.setAttribute('role', 'status'); },
      // closed while reading: the reading is let go (and stopped). When it ended it closed whatever sheet was on top
      // then (another payslip being read, a setting) and opened its check over it
      onClose: () => { gone = true; if (stop) stop.abort(); },
    });
    // the stage is said by a screen reader, the percent that follows it is only seen ("קורא את המילים… 37%" was
    // announced at every percent)
    const progress = (t) => {
      if (!statusEl || gone) return;
      const m = /^(.*?)(\s*\d+%)$/.exec(String(t));
      if (!m) { statusEl.textContent = t; return; }
      statusEl.innerHTML = `${esc(m[1])}<span aria-hidden="true">${esc(m[2])}</span>`;
    };
    try {
      const { text, lines, source, more } = await extractSlip(file, progress, stop && stop.signal);
      if (gone) return;
      const parsed = Payslip.parseText(text);
      SlipRead.review(parsed, lines, source);
      UI.closeTop();
      // a month the file does not say is left for the person to choose ("continue" asks for it): last month put in
      // its place looked read, and the check then compared the payslip with another month's shifts
      // and a month that cannot be a payslip's (after this month: "02/2078" from a blurred "04/2026") is not one read
      const period = parsed.period && parsed.period >= '2000-01' && parsed.period <= U.todayKey().slice(0, 7) ? parsed.period : '';
      // the file itself waits in the draft: it is stored only with a saved payslip (saveSlip). Stored before reading,
      // every file read stayed on the phone and in backups, after a failed read, a closed check, a deleted payslip
      // monthAsk: a line under the month box says the file did not give it (only "continue" said so before).
      // more: the file holds another payslip after the first, in its text (the parser's secondSlip) or on a PDF page of
      // another month, and only the first was read
      setTimeout(() => verifySheet({ fields: parsed.fields, other: parsed.other, period, monthAsk: !period, more: !!(parsed.secondSlip || more), text, source, file, fileName: file.name }), 320);
    } catch (e) {
      console.error(e);
      if (gone) return;
      // back to the start, where a manual entry and another file wait, with what went wrong: the reading sheet said
      // "you can enter it by hand" and offered only "close" (intake S3)
      UI.closeTop();
      setTimeout(() => { App.actions['payslip-new'](); UI.toast((root.DocRead && root.DocRead.trouble(e)) || (root.U.ours(e) ? e.message : 'הקריאה נכשלה. אפשר להזין ידנית.')); }, 320);
    }
  }

  /* ---------------- verification ----------------
   * One calm screen instead of a wall of inputs: a summary on top (month, gross → deductions →
   * net, and whether the numbers add up), then every line the reader found as a short row
   * (name · amount). Tapping a row opens it for correction; lines it couldn't place, the raw text
   * and the AI option wait folded at the bottom. */
  const GROUPS = [['pay', 'תשלומים', 'wallet', 'mint', true], ['ded', 'ניכויים', 'minus', 'orange', true], ['emp', 'הפרשות המעסיק', 'shield', 'sky', true], ['total', 'סיכומים', 'receipt', 'violet', false], ['info', 'מידע נוסף', 'info', 'sky', false]];
  const SOURCE = { pdf: ['file', 'נקרא מ-\u2060PDF'], ocr: ['camera', 'נקרא מצילום'], ai: ['sparkle', 'נותח בעזרת AI'], manual: ['edit', 'הזנה ידנית'] };
  const ESSENTIAL = ['gross', 'net', 'base', 'workHours'];
  function verifySheet(draft) {
    const d = { period: draft.period, fields: Store.clone(draft.fields) || {}, other: (draft.other || []).map((o) => Object.assign({ guess: o.guess || 'ignore' }, o)), text: draft.text || '', source: draft.source, file: draft.file, fileId: draft.fileId, fileName: draft.fileName, id: draft.id, notes: draft.notes || '', monthAsk: !!draft.monthAsk && !draft.period, more: !!draft.more };
    let sheetEl = null;
    const val = (k) => (d.fields[k] && d.fields[k].value != null && d.fields[k].value !== '' ? +d.fields[k].value : null);
    const shown = (f) => {
      const v = val(f.key);
      return v == null ? '<span class="vf-need">להשלים</span>' : f.kind === 'info' ? esc(U.num(v, 2)) : money(v);
    };
    const subOf = (f) => {
      const v = d.fields[f.key] || {};
      if (!f.hours || !v.qty) return '';
      return `${U.num(v.qty, 2)} ש׳${val(f.key) ? ' · ' + money(val(f.key) / v.qty) + ' לשעה' : ''}`;
    };
    // An hour line read from the file with its amount and no hours (the parser leaves the base's hours out when nothing
    // on the payslip proves which number they are): the row says so, so the person can type them and the check can
    // compare the hours. Drawn with the row only (typing in it leaves it in place: no jump above the input).
    const noHours = (f) => { const v = d.fields[f.key]; return !!(f.hours && v && v.line && val(f.key) != null && !(+v.qty > 0)); };
    const rowHtml = (f) => {
      const v = d.fields[f.key] || {};
      const src = v.line && v.line !== 'AI' ? `<div class="vf-src">${icon('file', 's')}<span>${esc(v.line)}</span></div>` : v.line === 'AI' ? `<div class="vf-src">${icon('sparkle', 's')}<span>זוהה ע״י AI</span></div>` : '';
      return `<div class="vf-row${val(f.key) == null ? ' need' : ''}" data-row="${f.key}">
        <button class="vf-line" data-open="${f.key}" aria-expanded="false"><span class="vf-l"><span>${esc(f.label)}</span><small data-sub>${subOf(f)}</small></span><span class="vf-v" data-shown>${shown(f)}</span><span class="vf-pen">${icon('edit', 's')}</span></button>
        ${noHours(f) ? `<div class="vf-hint" id="vf-hint-${f.key}">${icon('clock', 's')}<span>לא זיהינו בוודאות כמה שעות רשומות בשורה הזאת. אפשר להקליד אותן מהתלוש.</span></div>` : ''}
        <div class="vf-edit">${src}
          <div class="vf-inputs">
            ${f.hours ? `<label class="field"><span class="lbl">שעות</span><input class="input" type="number" step="any" inputmode="decimal" data-q="${f.key}" value="${v.qty != null ? esc(String(v.qty)) : ''}"${noHours(f) ? ` aria-describedby="vf-hint-${f.key}"` : ''}></label>` : ''}
            <label class="field"><span class="lbl">${f.kind === 'info' ? 'ערך' : 'סכום בשקלים'}</span><input class="input" type="number" step="any" inputmode="decimal" data-v="${f.key}" value="${v.value != null ? esc(String(v.value)) : ''}"></label>
          </div>
          <div class="vf-acts"><button class="btn text sm" data-rm="${f.key}">${icon('trash', 's')} הסרה</button><button class="btn tonal sm" data-close-row>${icon('check', 's')} סיום</button></div>
        </div></div>`;
    };
    function top() {
      const g = val('gross'), n = val('net');
      const dedLines = Payslip.FIELDS.filter((f) => f.kind === 'ded' && val(f.key) != null).reduce((s, f) => s + val(f.key), 0);
      const ded = val('totalDeductions') != null ? val('totalDeductions') : dedLines || (g != null && n != null ? g - n : null);
      const pays = Payslip.FIELDS.filter((f) => f.kind === 'pay' && val(f.key) != null).reduce((s, f) => s + val(f.key), 0);
      // each check is markup the app writes itself (fixed text and money(), which is already markup): escaped again,
      // the warnings showed <span class="money"> as text (6 Nov 2026)
      const checks = [];
      if (g == null) checks.push(['need', 'חסר ברוטו: הוסיפו אותו כדי שנוכל לבדוק']);
      if (n == null) checks.push(['need', 'חסר נטו לתשלום']);
      if (g != null && pays > 0) checks.push(Math.abs(pays - g) <= 2 ? ['ok', 'שורות התשלום מסתכמות לברוטו'] : ['warn', `שורות התשלום מסתכמות ל-⁠${money(pays)}, והברוטו ${money(g)}. אולי חסרה או מיותרת שורה`]);
      if (g != null && n != null && val('totalDeductions') != null) checks.push(Math.abs(g - val('totalDeductions') - n) <= 2 ? ['ok', 'ברוטו פחות ניכויים שווה לנטו'] : ['warn', `ברוטו פחות ניכויים יוצא ${money(g - val('totalDeductions'))}, והנטו ${money(n)}`]);
      const cell = (label, v, cls) => `<div class="vf-cell ${cls || ''}"><small>${label}</small><b>${v == null ? '—' : money(v, 0)}</b></div>`;
      return `<div class="vf-flow">${cell('ברוטו', g)}<span class="vf-op">−</span>${cell('ניכויים', ded)}<span class="vf-op">=</span>${cell('נטו', n, 'net')}</div>
        ${checks.length ? `<div class="vf-checks">${checks.map(([s, t]) => `<div class="vf-chk ${s}">${icon(s === 'ok' ? 'okc' : 'alert', 's')}<span>${t}</span></div>`).join('')}</div>` : ''}`;
    }
    function groupHead(kind) {
      const g = GROUPS.find((x) => x[0] === kind);
      const fs = Payslip.FIELDS.filter((f) => f.kind === kind && d.fields[f.key]);
      const sum = g[4] ? fs.reduce((s, f) => s + (val(f.key) || 0), 0) : null;
      return `${UI.tile(g[2], g[3])}<b>${g[1]}</b><span class="vf-gs">${fs.length} ${fs.length === 1 ? 'שורה' : 'שורות'}${sum ? ' · ' + money(sum, 0) : ''}</span>`;
    }
    function body() {
      const present = Payslip.FIELDS.filter((f) => d.fields[f.key]);
      const src = SOURCE[d.source] || SOURCE.manual;
      const empty = !present.length;
      return `<div class="vf-head">
          <label class="field vf-month"><span class="lbl">חודש התלוש</span><input class="input" type="month" id="vf-period" value="${d.period || ''}" min="2000-01" max="${U.todayKey().slice(0, 7)}"${d.monthAsk ? ' aria-describedby="vf-month-note"' : ''}></label>
          <span class="vf-badge">${icon(src[0], 's')}${src[1]}</span>
        </div>
        ${d.monthAsk ? `<div class="vf-tip need" id="vf-month-note">${icon('calendar', 's')}<span>לא מצאנו בתלוש את החודש. בחרו אותו כאן.</span></div>` : ''}
        <div class="card vf-top" data-top>${top()}</div>
        ${d.more ? `<div class="vf-tip">${icon('file', 's')}<span>בקובץ יש יותר מתלוש אחד. קראנו את הראשון, ואת השאר אפשר להעלות בנפרד.</span></div>` : ''}
        ${d.source === 'ocr' ? `<div class="vf-tip">${icon('eye', 's')}<span>זיהוי מצילום עלול לטעות בספרות. כדאי להשוות כל שורה לתלוש.</span></div>` : ''}
        ${d.notes ? `<div class="vf-tip">${icon('sparkle', 's')}<span>${esc(d.notes)}</span></div>` : ''}
        ${empty ? `<div class="card vf-start"><b>אילו שורות יש בתלוש?</b><div class="small muted">מספיק להתחיל בעיקר: ברוטו, נטו ושעות.</div>
          <div class="chips">${ESSENTIAL.map((k) => `<button class="chip" data-add="${k}">${icon('plus', 's')} ${esc(Payslip.FIELD[k].label)}</button>`).join('')}</div></div>` : ''}
        ${GROUPS.map(([kind, , , , open]) => {
          const fs = present.filter((f) => f.kind === kind);
          if (!fs.length) return '';
          return `<details class="vf-group" data-g="${kind}" ${open || fs.some((f) => val(f.key) == null) ? 'open' : ''}><summary>${groupHead(kind)}<span class="vf-chev">${icon('left', 's')}</span></summary><div class="vf-rows">${fs.map(rowHtml).join('')}</div></details>`;
        }).join('')}
        <button class="btn outlined block vf-add" data-addmenu>${icon('plus')} הוספת שורה מהתלוש</button>
        ${d.other.length ? `<details class="vf-group vf-other"><summary>${UI.tile('help', 'amber')}<b>שורות שלא זוהו</b><span class="vf-gs">${d.other.length}</span><span class="vf-chev">${icon('left', 's')}</span></summary>
          <div class="small muted" style="margin:0 4px 10px">אם אחת מהן חשובה, בחרו מה היא. השאר יישארו בצד.</div>
          ${d.other.map((o, i) => `<div class="vf-o"><div class="vf-o-line">${esc(o.line)}</div>
            <div class="vf-o-in"><select class="input" data-og="${i}" aria-label="מה השורה הזאת">${[['ignore', 'להתעלם'], ['otherDed', 'ניכוי אחר'], ['otherPay', 'תשלום אחר'], ...Payslip.FIELDS.map((f) => [f.key, f.label])].map(([k, l]) => `<option value="${k}" ${o.guess === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
            <input class="input" type="number" step="any" inputmode="decimal" data-ov="${i}" value="${esc(String(o.value))}" aria-label="סכום"></div></div>`).join('')}</details>` : ''}
        ${d.text ? `<details class="vf-group vf-more"><summary>${UI.tile('file', 'violet')}<b>הטקסט שזוהה וניתוח חכם</b><span class="vf-chev">${icon('left', 's')}</span></summary>
          <div class="code">${esc(d.text)}</div>
          <button class="btn outlined block" data-ai style="margin-top:10px">${icon('sparkle')} ניתוח חכם עם Claude ${S.settings.ai.apiKey ? '' : '(דורש מפתח API)'}</button>
          <div class="tiny muted" style="margin:6px 4px 4px">לא חובה. לפני שליחה יוסתרו ת״ז, פרטי בנק וכתובת, ותראו בדיוק מה נשלח.</div></details>` : ''}`;
    }
    function readInputs() {
      const el = sheetEl;
      d.period = el.querySelector('#vf-period').value || d.period;
      // the amounts and hours as they were, to tell a box the person changed
      const was = {};
      for (const k of Object.keys(d.fields)) was[k] = { v: d.fields[k] && d.fields[k].value, q: d.fields[k] && d.fields[k].qty };
      el.querySelectorAll('[data-v]').forEach((i) => { const k = i.dataset.v; d.fields[k] = d.fields[k] || {}; d.fields[k].value = UI.numIn(i); });
      el.querySelectorAll('[data-q]').forEach((i) => {
        const k = i.dataset.q, f = d.fields[k] = d.fields[k] || {};
        f.qty = UI.numIn(i);
        if (f.qty && f.value) f.rate = f.value / f.qty;
        // the hours or the amount emptied: the rate worked out from them is gone too (it stayed, and the check took
        // that old rate as the payslip's); a rate the payslip printed, on a line whose boxes were not touched, stays
        else if (f.rate != null && was[k] && (was[k].q !== f.qty || was[k].v !== f.value)) delete f.rate;
      });
      el.querySelectorAll('[data-og]').forEach((s) => { d.other[+s.dataset.og].guess = s.value; });
      el.querySelectorAll('[data-ov]').forEach((i) => { d.other[+i.dataset.ov].value = UI.numIn(i) || 0; });
    }
    function redraw(openKey) {
      const b = sheetEl.querySelector('.sh-body');
      root.Dom.redraw(b, body());
      if (openKey) openRow(openKey, true);
    }
    /* typing updates the row, its group and the summary right away (no redraw, so the keyboard stays) */
    function live(key) {
      readInputs();
      const f = Payslip.FIELD[key];
      const row = sheetEl.querySelector(`[data-row="${key}"]`);
      if (f && row) {
        row.querySelector('[data-shown]').innerHTML = shown(f);
        // the hours line under the name appears (or goes) when the row closes: shown while typing the hours, it pushed
        // the box being typed in down a line (19 Nov 2026, frame check at 360px)
        const sub = row.querySelector('[data-sub]'), next = subOf(f);
        if (!sub.innerHTML === !next) { sub.innerHTML = next; delete sub.dataset.later; } else sub.dataset.later = '1';
        row.classList.toggle('need', val(key) == null);
        const gs = sheetEl.querySelector(`.vf-group[data-g="${f.kind}"] > summary`);
        if (gs) gs.innerHTML = groupHead(f.kind) + `<span class="vf-chev">${icon('left', 's')}</span>`;
      }
      sheetEl.querySelector('[data-top]').innerHTML = top();
    }
    // a row that closes shows its hours line as typed (live() kept it for this moment, when the row changes height anyway),
    // and the hint that asked for the hours goes once they are there
    function settleSub(r) {
      const sub = r.querySelector('[data-sub]'), f = Payslip.FIELD[r.dataset.row];
      if (!f) return;
      if (sub && sub.dataset.later) { sub.innerHTML = subOf(f); delete sub.dataset.later; }
      const hint = r.querySelector('.vf-hint');
      if (hint && !noHours(f)) { const q = r.querySelector('[data-q]'); if (q) q.removeAttribute('aria-describedby'); hint.remove(); }
    }
    function openRow(key, focus) {
      sheetEl.querySelectorAll('.vf-row.open').forEach((r) => { if (r.dataset.row !== key) { r.classList.remove('open'); r.querySelector('[data-open]').setAttribute('aria-expanded', 'false'); settleSub(r); } });
      const row = sheetEl.querySelector(`[data-row="${key}"]`);
      if (!row) return;
      const was = row.classList.contains('open');
      row.classList.toggle('open', !was);
      if (was) settleSub(row);
      row.querySelector('[data-open]').setAttribute('aria-expanded', String(!was));
      if (!was) {
        const g = row.closest('details');
        if (g) g.open = true;
        if (focus) setTimeout(() => { const i = row.querySelector('[data-v]'); if (i) { i.focus(); row.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }, 60);
      }
    }
    function addMenu() {
      const missing = Payslip.FIELDS.filter((f) => !d.fields[f.key]);
      UI.openSheet({
        title: 'איזו שורה להוסיף?',
        body: GROUPS.map(([kind, label]) => { const fs = missing.filter((f) => f.kind === kind); return fs.length ? `<div class="section-title">${label}</div><div class="chips wrap">${fs.map((f) => `<button class="chip" data-pick="${f.key}">${esc(f.label)}</button>`).join('')}</div>` : ''; }).join(''),
        onMount: (el) => el.addEventListener('click', (e) => {
          const b = e.target.closest('[data-pick]');
          if (!b) return;
          UI.closeTop();
          addField(b.dataset.pick);
        }),
      });
    }
    function addField(key) {
      readInputs();
      if (!d.fields[key]) d.fields[key] = { value: null };
      redraw();
      setTimeout(() => openRow(key, true), 340);
    }
    UI.openSheet({
      title: 'אימות נתוני התלוש', full: true, cls: 'vf-sheet', body: body(),
      foot: `<button class="btn" data-go>${icon('check')} המשך לבדיקה</button>`,
      onMount: (el) => {
        sheetEl = el;
        // opened from a reason in the check ("the reader misread a number"): that line opens, or the unplaced lines
        if (draft.openKey != null) {
          setTimeout(() => {
            if (draft.openKey && d.fields[draft.openKey]) openRow(draft.openKey, true);
            else { const o = el.querySelector('.vf-other'); if (o) { o.open = true; o.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
          }, 380);
        }
        el.addEventListener('input', (e) => { const k = e.target.dataset.v || e.target.dataset.q; if (k) live(k); });
        el.addEventListener('change', (e) => { if (e.target.id === 'vf-period') d.period = e.target.value || d.period; });
        el.addEventListener('click', async (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.open) openRow(b.dataset.open, true);
          else if (b.hasAttribute('data-close-row')) { const r = b.closest('.vf-row'); if (r) openRow(r.dataset.row); }
          else if (b.dataset.rm) { readInputs(); delete d.fields[b.dataset.rm]; redraw(); }
          else if (b.dataset.add) addField(b.dataset.add);
          else if (b.hasAttribute('data-addmenu')) { readInputs(); addMenu(); }
          else if (b.hasAttribute('data-ai')) { readInputs(); App.aiAnalyze(d.text, (res) => { SlipRead.review(res, [], 'ai'); for (const [k, v] of Object.entries(res.fields)) if (v.value != null || !d.fields[k]) d.fields[k] = v; d.other = res.other.length ? res.other : d.other; if (res.period) { d.period = res.period; d.monthAsk = false; } d.notes = res.notes; d.source = 'ai'; redraw(); }); }
          else if (b.hasAttribute('data-go')) {
            readInputs();
            if (!/^\d{4}-\d{2}$/.test(d.period || '')) { UI.invalid('בחרו את חודש התלוש'); const m = el.querySelector('#vf-period'); if (m) m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
            // A line the reader saw but was not sure of ({ value: null, asked: true }) is typed in from the payslip or
            // removed ("not on my slip") before the check runs. Dropped here as before, the check read it as a line
            // the payslip does not have, and a correct payslip "owed" its travel and pension (round 3, review t13).
            // The first one opens with its input and the line it was read from; a named line does not fill it (one of
            // two base lines named as the base was shown as the whole base).
            // (an hour line asked for its hours stays open until its hours are typed)
            const lacks = (k) => { const v = d.fields[k]; return !!v && v.asked && (v.value == null || (v.why === 'qty' && !(v.qty > 0))); };
            // the first as the screen shows them: payments, deductions, the employer's, totals, information
            const open = [].concat(...GROUPS.map((g) => Payslip.FIELDS.filter((f) => f.kind === g[0]).map((f) => f.key))).find(lacks);
            // With a check that reads an asked line as "not read, check it on the payslip" (Payslip.ASKED_SAFE, agreed with
            // the parser session, round 3) the asked lines go on to it as they are, and a line the person names may fill
            // one. With a check that does not, they stop here: whichever is merged first, no asked line becomes "owed".
            const passAsked = Payslip.ASKED_SAFE === true;
            if (open && !passAsked) {
              if (root.Fx && root.Fx.nope) root.Fx.nope();
              const r = el.querySelector(`[data-row="${open}"]`);
              if (r && !r.classList.contains('open')) openRow(open, true);
              const i = r && (d.fields[open].value != null ? r.querySelector('[data-q]') : r.querySelector('[data-v]'));
              if (i) setTimeout(() => { i.focus(); r.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 80);
              return;
            }
            for (const k of Object.keys(d.fields)) if (!lacks(k)) { delete d.fields[k].asked; delete d.fields[k].why; }
            // mapped unknown lines
            Payslip.addNamedLines(d.fields, d.other);
            // a row the person added and left empty goes; an asked line stays as asked (it reaches here only with ASKED_SAFE)
            for (const k of Object.keys(d.fields)) if (d.fields[k].value == null && d.fields[k].qty == null && !d.fields[k].asked) delete d.fields[k];
            if (!Object.keys(d.fields).length) { UI.invalid('הוסיפו לפחות שורה אחת מהתלוש'); return; }
            UI.closeTop();
            setTimeout(() => analysisSheet({ id: d.id || 'ps_' + U.uid(), period: d.period, fields: d.fields, other: d.other, text: d.text, source: d.source, file: d.file, fileId: d.fileId, fileName: d.fileName, more: d.more, isNew: !d.id, edited: !!d.id }), 320);
          }
        });
      },
    });
  }
  App.payslipVerify = verifySheet; // tests open it with a ready draft

  /* ---------------- analysis ---------------- */
  // the check reads a payslip and compares it with the shifts the person entered: a gap it finds is a possible gap to
  // look into, never a verdict on the employer (an advisory review, 14 Nov 2026: the words carry trust and legal risk)
  const STATUS = { ok: ['okc', 'תקין'], warn: ['alert', 'כדאי לבדוק'], bad: ['xc', 'ייתכן שיש פער'] };
  // the calm note on every result: an estimate, not legal advice, and where to ask (sources the rights guide links)
  const RESULT_NOTE = `<div class="small muted ps-note" id="ps-note" style="margin:0 4px 12px">${icon('info', 's')} זו הערכה לפי מה שהאפליקציה קראה מהתלוש ולפי המשמרות שהזנת, ולא ייעוץ משפטי. לשאלות על הזכויות שלך: <a href="https://www.kolzchut.org.il/he/" target="_blank" rel="noopener">כל זכות</a> או <a href="https://www.gov.il/he/departments/labor" target="_blank" rel="noopener">משרד העבודה</a>.</div>`;
  // the invite a good result can share: a link to the app and nothing from the payslip (no amount, no month, no name)
  const INVITE_URL = 'https://leelor123.github.io/shifts/';
  const INVITE_TEXT = 'שעתי משווה את תלוש השכר למשמרות שרשמת ומראה אם יש פער שכדאי לבדוק. אפשר לנסות:';
  const CONF = { high: 'ביטחון גבוה', medium: 'ביטחון בינוני', low: 'ביטחון נמוך' };
  function prevSlipOf(period, id) {
    return S.payslips.filter((p) => Payslip.hasPeriod(p) && p.period < period && p.id !== id).sort((a, b) => U.byPeriodDesc(a, b))[0];
  }
  /* ---------------- before writing to the employer ----------------
   * When money looks missing, the likely innocent reasons come first (Payslip.checkGap), each checked on the
   * person's own data, with what it explains and a way to fix it; then the gap that is left. The letter and the
   * report stay where they were, never hidden: the letter asks only for what is left. */
  const FOUND_TAG = { yes: ['okc', 'נמצא בנתונים שלך'], maybe: ['help', 'אולי'], no: ['check', 'לא נמצא'] };
  function fixHtml(r) {
    const chips = r.shifts && r.shifts.length ? `<div class="gc-chips">${r.shifts.slice(0, 6).map((id) => { const x = App.result(id); return x ? `<button class="chip" data-act="shift-open" data-id="${esc(id)}">${U.fmtDate(x.dateKey, 'short')} · ${U.hm(x.paidMin)}</button>` : ''; }).join('')}</div>` : '';
    const f = r.fix;
    const btn = !f ? '' : f.kind === 'set' ? `<button class="btn text sm" data-gc-set="${esc(f.k)}" data-f="${esc(f.f || '')}">${icon('settings', 's')} לבדוק בהגדרות</button>`
      : f.kind === 'verify' ? `<button class="btn text sm" data-gc-verify="${esc(f.key || '')}">${icon('edit', 's')} לתקן את נתוני התלוש</button>` : '';
    return chips + (btn ? `<div class="gc-fix">${btn}</div>` : '');
  }
  function checkHtml(c) {
    if (!c || !c.items.length) return '';
    const reason = (r) => `<div class="gc-r ${r.found}">
        <div class="gc-rh"><span class="gc-tag ${r.found}">${icon(FOUND_TAG[r.found][0], 's')}${FOUND_TAG[r.found][1]}</span>${r.amount >= 0.5 ? `<span class="gc-amt">${r.found === 'yes' ? 'מסביר' : 'עד'} ${money(r.amount)}</span>` : ''}</div>
        <b class="gc-rt">${esc(r.title)}</b>
        <div class="gc-t">${esc(r.text)}</div>
        ${r.line ? `<div class="vf-src gc-line">${icon('file', 's')}<span>${esc(r.line)}</span></div>` : ''}
        ${fixHtml(r)}</div>`;
    return `<div class="section-title" id="ps-check-t">${icon('search', 's')} לפני שכותבים למעסיק</div>
      <div class="card gc" id="ps-check">
        <div class="small gc-intro">לפער יכולה להיות סיבה תמימה. בדקנו את הסיבות האפשריות מול הנתונים שלך, מהסבירה ביותר.</div>
        ${c.items.map((it) => {
          const shown = it.reasons.filter((r) => r.found !== 'no');
          const no = it.reasons.filter((r) => r.found === 'no');
          return `<div class="gc-f${it.left < 1 ? ' expl' : ''}" data-key="gc-${esc(it.id)}">
            <div class="gc-fh"><span class="fi">${icon(it.left < 1 ? 'alert' : 'xc', 's')}</span><b>${esc(it.area)} · ${esc(it.title)}</b><span class="amt">${money(it.amount)}</span></div>
            ${shown.map(reason).join('')}
            ${no.length ? `<div class="gc-no">${icon('check', 's')}<span>בדקנו ולא מצאנו: ${no.map((r) => esc(r.title)).join(' · ')}</span></div>` : ''}
          </div>`;
        }).join('')}
        <div class="gc-left${c.all ? ' all' : ''}"><small>הפער שנשאר אחרי הבדיקות</small><b>${money(c.left)}</b></div>
        <div class="small gc-sum">${c.all ? 'הסיבות שמצאנו מסבירות את כל הפער, כך שכנראה הכול בסדר. כדאי לבדוק אותן, ואם משהו עדיין לא מסתדר, המכתב מחכה למטה.'
          : c.explained >= 1 ? 'אם בדקת ועדיין חסר, המכתב למטה מבקש רק את הפער שנשאר.' : 'לא מצאנו סיבה תמימה שמסבירה את הפער. המכתב למטה מוכן.'}</div>
        ${c.all ? `${c.nextSlip ? `<button class="btn block" data-gc-remind>${icon('bell', 's')} תזכיר לי לבדוק בתלוש הבא</button>` : ''}
          <button class="btn text sm block gc-letter-anyway" data-go-letter>${icon('send', 's')} להמשיך למכתב בכל זאת</button>`
          : `<button class="btn block" data-go-letter>${icon('send', 's')} בדקתי, להמשיך למכתב</button>`}
      </div>`;
  }
  /* ---------------- the payslip against the app's own calculation ----------------
   * Payslip.reconcile: each line's part of the gap between the payslip and the app, adding up to the whole gap, with
   * what no line explains on a line of its own. A line whose cause the data shows says it and offers the fix; one
   * whose cause is not known asks the question that would settle it. Payslip.settingsCheck: the settings the payslip
   * says otherwise, each with "update to the payslip" when the payslip is the better source. */
  function reconcileOf(slip, a, c) {
    try { return Payslip.reconcile(slip, App.model, a, c); } catch (e) { console.warn('reconcile', e); return null; }
  }
  // a gap amount as words: "₪X less on the payslip" / "₪X more on the payslip"
  const gapWord = (d) => (d < 0 ? 'פחות בתלוש' : 'יותר בתלוש');
  function rcFixes(fixes, rc) {
    const out = [];
    for (const f of fixes || []) {
      if (f.kind === 'sc') {
        const s = rc.settings.find((x) => x.id === f.id);
        if (s && s.apply) out.push(`<button class="btn tonal sm" data-rc-apply="${esc(s.id)}">${icon('check', 's')} לעדכן לפי התלוש</button>`);
        if (s && s.set) out.push(`<button class="btn text sm" data-gc-set="${esc(s.set.k)}" data-f="${esc(s.set.f || '')}">${icon('settings', 's')} לבדוק בהגדרות</button>`);
      } else if (f.kind === 'set') out.push(`<button class="btn text sm" data-gc-set="${esc(f.k)}" data-f="${esc(f.f || '')}">${icon('settings', 's')} לבדוק בהגדרות</button>`);
      else if (f.kind === 'verify') out.push(`<button class="btn text sm" data-gc-verify="${esc(f.key || '')}">${icon('edit', 's')} לתקן את נתוני התלוש</button>`);
      else if (f.kind === 'shift') out.push(`<button class="btn text sm" data-act="shift-new">${icon('plus', 's')} להוסיף משמרת</button>`);
      else if (f.kind === 'entry') out.push(`<button class="btn text sm" data-rc-entry="${esc(f.entry)}" data-date="${esc(f.date || '')}">${icon('plus', 's')} ${f.entry === 'vacation' ? 'לרשום יום חופשה' : f.entry === 'sick' ? 'לרשום יום מחלה' : f.entry === 'deduction' ? 'לרשום ניכוי' : 'לרשום בונוס'}</button>`);
      else if (f.kind === 'label') out.push(`<button class="btn text sm" data-rc-label>${icon('edit', 's')} לסמן את השורות</button>`);
      else if (f.kind === 'shifts') out.push(`<span class="gc-chips">${f.ids.slice(0, 6).map((id) => { const x = App.result(id); return x ? `<button class="chip" data-act="shift-open" data-id="${esc(id)}">${U.fmtDate(x.dateKey, 'short')} · ${U.hm(x.paidMin)}</button>` : ''; }).join('')}</span>`);
    }
    // the same button twice (two reasons pointing at one setting) is drawn once
    const seen = new Set();
    const uniq = out.filter((h) => (seen.has(h) ? false : seen.add(h)));
    return uniq.length ? `<div class="sc-acts">${uniq.join('')}</div>` : '';
  }
  function rcRow(it, rc, side) {
    const ask = it.state === 'ask';
    const vals = it.id === 'rate' ? `<span>שעתי: <b>${money(it.app)}</b></span><span>בתלוש: <b>${money(it.slip)}</b></span>`
      : it.hours && it.hours.slip != null ? `<span>שעתי: <b>${U.hours(it.hours.app)} ש׳</b></span><span>בתלוש: <b>${U.hours(it.hours.slip)} ש׳</b></span>`
        : it.id === 'unexplained' || it.id === 'gross' ? '' : `<span>שעתי: <b>${money(it.app)}</b></span><span>בתלוש: <b>${money(it.slip)}</b></span>`;
    const parts = it.parts ? `<ul class="rc-parts">${it.parts.map((p) => `<li class="${p.known ? '' : 'unk'}"><span>${esc(p.label || 'לא מוסבר')}</span><span>${money(Math.abs(p.amount))} ${p.amount < 0 ? (side === 'net' ? 'פחות בנטו' : gapWord(p.amount)) : (side === 'net' ? 'יותר בנטו' : gapWord(p.amount))}</span></li>`).join('')}</ul>` : '';
    const word = side === 'net' ? (it.diff < 0 ? 'פחות בנטו' : 'יותר בנטו') : gapWord(it.diff);
    return `<details class="rc-row ${it.state} ${it.id === 'unexplained' ? 'unexplained' : ''}" data-key="rc-${side}-${esc(it.id)}"${ask ? ' open' : ''}>
      <summary><span class="rc-tag">${icon(ask ? 'help' : 'okc', 's')}</span><span class="rc-l">${esc(it.label)}<small>${ask ? 'צריך תשובה' : 'הסיבה ידועה'}</small></span><span class="rc-d">${money(Math.abs(it.diff))}<small>${word}</small></span></summary>
      <div class="rc-in">${vals ? `<div class="rc-vals">${vals}</div>` : ''}<div>${esc(it.text)}</div>${parts}
        ${it.ask ? `<div class="rc-ask">${icon('help', 's')}<span>${esc(it.ask)}</span></div>` : ''}${rcFixes(it.fixes, rc)}</div></details>`;
  }
  function rcSide(sd, rc, side) {
    const shown = sd.items.filter((x) => x.state !== 'match' && !(side === 'net' && x.id === 'gross' && Math.abs(x.diff) < 0.5));
    const same = sd.items.filter((x) => x.state === 'match' && x.id !== 'rate' && x.id !== 'gross');
    return `${shown.map((x) => rcRow(x, rc, side)).join('')}
      ${same.length ? `<div class="rc-match">${icon('okc', 's')}<span>תואם לחישוב: ${same.map((x) => esc(x.label)).join(' · ')}</span></div>` : ''}`;
  }
  function reconcileHtml(rc) {
    if (!rc) return '';
    const g = rc.gross, n = rc.net;
    const zero = Math.abs(g.total) < 1 && (!n || Math.abs(n.total) < 1);
    const cell = (label, v, cls) => `<div class="${cls || ''}"><small>${label}</small><b>${money(v, 0)}</b></div>`;
    const sum = zero ? 'התלוש והחישוב של שעתי זהים.'
      : rc.exact ? 'לכל הפער יש סיבה ידועה, בשורות למטה. איפה שיש תיקון, אפשר לעדכן בלחיצה.'
        : rc.asks === 1 ? `נשארה שאלה אחת. התשובה תסביר עד ${U.money(rc.open)} מהפער, ואז החישוב יתאים לתלוש.`
          : `נשארו ${rc.asks} שאלות. התשובות יסבירו עד ${U.money(rc.open)} מהפער, ואז החישוב יתאים לתלוש.`;
    return `<div class="section-title" id="ps-rc-t">${icon('calc', 's')} התלוש מול החישוב של שעתי</div>
      <div class="card rc" id="ps-rc">
        <div class="rc-side" style="margin-top:0">ברוטו</div>
        <div class="rc-top">${cell('שעתי', g.app)}${cell('בתלוש', g.slip)}<div class="gap${Math.abs(g.total) < 1 ? ' zero' : ''}"><small>${Math.abs(g.total) < 1 ? 'הפרש' : gapWord(g.total)}</small><b>${money(Math.abs(g.total), 0)}</b></div></div>
        ${g.override ? `<div class="rc-ov">${icon('hand', 's')} ${esc(g.override)}</div>` : ''}
        ${rcSide(g, rc, 'gross')}
        ${n ? `<div class="rc-side">נטו</div>
          <div class="rc-top">${cell('שעתי', n.app)}${cell('בתלוש', n.slip)}<div class="gap${Math.abs(n.total) < 1 ? ' zero' : ''}"><small>${Math.abs(n.total) < 1 ? 'הפרש' : (n.total < 0 ? 'פחות בנטו' : 'יותר בנטו')}</small><b>${money(Math.abs(n.total), 0)}</b></div></div>
          ${rcSide(n, rc, 'net')}` : ''}
        <div class="small rc-sum">${sum}</div>
      </div>`;
  }
  function settingsHtml(rc) {
    if (!rc || !rc.settings.length) return '';
    return `<div class="section-title">${icon('settings', 's')} ההגדרות שלך מול התלוש</div>
      <div class="card" id="ps-sc">${rc.settings.map((s) => `<div class="sc-row" data-key="sc-${esc(s.id)}"><b>${esc(s.label)}</b>
        <div class="sc-vals"><span class="${s.recommend === 'slip' ? 'slip' : ''}">בתלוש<b>${esc(s.slip)}</b></span><span>בהגדרות<b>${esc(s.app)}</b></span></div>
        <div class="small">${esc(s.text)}</div>
        <div class="sc-acts">${s.apply ? `<button class="btn ${s.recommend === 'slip' ? '' : 'tonal'} sm" data-rc-apply="${esc(s.id)}">${icon('check', 's')} ${s.recommend === 'slip' ? 'לעדכן לפי התלוש' : 'התלוש נכון, לעדכן'}</button>` : ''}${s.set ? `<button class="btn text sm" data-gc-set="${esc(s.set.k)}" data-f="${esc(s.set.f || '')}">${icon('settings', 's')} לבדוק בהגדרות</button>` : ''}</div></div>`).join('')}</div>`;
  }
  function leaveHtml(deltas) {
    if (!deltas.length) return '';
    return `<div class="section-title">${icon('beach', 's')} ימי חופשה ומחלה מאז התלוש הקודם</div>
      <div class="card">${deltas.map((d) => `<div class="lv-row"><span class="lv-l"><b>${esc(d.label)}: ${esc(U.num(d.now, 2))}</b><small>${esc(d.text)}</small></span>
        <span class="lv-d ${d.delta > 0.005 ? 'up' : d.delta < -0.005 ? 'down' : ''}" dir="ltr">${d.delta > 0.005 ? '+' : d.delta < -0.005 ? '−' : ''}${esc(U.num(Math.abs(d.delta), 2))}</span></div>`).join('')}</div>`;
  }
  /** A fix from the check: the payslip's value written to the settings, the workplace or the job (with undo). */
  async function applyFix(fx) {
    if (!fx) return;
    if (fx.kind === 'settings') {
      const path = fx.path.split('.');
      await Store.setSettings((s) => { let o = s; for (const k of path.slice(0, -1)) o = o[k] = o[k] || {}; o[path[path.length - 1]] = Store.clone(fx.value); }, 'עדכון לפי התלוש');
      UI.toast('עודכן לפי התלוש', { label: 'ביטול', fn: App.undo }, { ok: true });
    } else if (fx.kind === 'employer') {
      // the workplace the check ran on (the model's primary one)
      const pid = App.model && App.model.ctx.primaryEmployer ? App.model.ctx.primaryEmployer().id : null;
      const emp = S.employers.find((e) => e.id === pid) || S.employers[0];
      if (emp) await App.saveOps([{ store: 'employers', put: Object.assign({}, emp, fx.patch) }], 'עדכון לפי התלוש', 'עודכן לפי התלוש');
    } else if (fx.kind === 'role') {
      const role = S.roles.find((r) => r.id === fx.id);
      if (role) await App.saveOps([{ store: 'roles', put: Object.assign({}, role, { rates: (role.rates || []).filter((r) => r.from !== fx.from).concat([{ from: fx.from, rate: fx.rate }]) }) }], 'עדכון לפי התלוש', 'התעריף עודכן');
    }
  }
  function analysisHtml(slip, a, c) {
    // a finding a reason in the person's data explains in full is shown as explained (amber), not as missing money,
    // and the counts and the total on top follow it
    const explainedBy = (f) => { const it = c && c.items.find((x) => x.id === f.id); return it && it.left < 1 ? it.by : ''; };
    const statusOf = (f) => (f.status === 'bad' && explainedBy(f) ? 'warn' : f.status);
    const counts = { ok: 0, warn: 0, bad: 0 };
    a.findings.forEach((f) => counts[statusOf(f)]++);
    const prev = prevSlipOf(slip.period, slip.id);
    const wf = Payslip.waterfall(slip.fields);
    // the only comparison with another payslip: the leave balances, up or down since the one before
    const lines = Payslip.explainLines(slip.fields, prev && prev.fields);
    const deltas = Payslip.compareSlips(prev && prev.fields, slip.fields, a);
    const rc = reconcileOf(slip, a, c);
    const rcShown = a.noShifts ? null : rc;
    const msg = Payslip.employerMessage(a, { name: S.settings.userName || '', check: c });
    const left = c && c.items.length ? c.left : a.totalMissing;
    const order = { bad: 0, warn: 1, ok: 2 };
    const good = a.totalMissing <= 0 ? counts.bad === 0 : left < 1;
    // no shift logged in the period: the hours could not be compared, said calmly with a way to add them
    const noShiftsHtml = a.noShifts ? `<div class="card tonal ps-noshifts" id="ps-noshifts"><b>${icon('calendar', 's')} עוד אין משמרות בחודש הזה</b><div class="small">בדקנו את מה שאפשר לבדוק מהתלוש לבד, כמו שכר מינימום, פנסיה, מס וביטוח לאומי. כדי להשוות גם את השעות, אפשר לרשום את המשמרות של החודש או לייבא סידור עבודה.</div>
      <div class="btn-row" style="margin-top:8px"><button class="btn tonal sm" data-act="shift-new">${icon('plus', 's')} רישום משמרת</button><button class="btn text sm" data-act="import-schedule">${icon('table', 's')} ייבוא סידור עבודה</button></div></div>` : '';
    const hero = a.noShifts ? noShiftsHtml : a.totalMissing <= 0 ? (counts.bad === 0 ? `<div class="card tonal"><b>${icon('okc', 's')} לא מצאנו פערים</b><div class="small">התלוש תואם למשמרות שרשמת${counts.warn ? ', עם כמה נקודות לבדיקה' : ''}.</div></div>` : '')
      : left < 1 ? `<div class="card tonal"><b>${icon('okc', 's')} כנראה הכול בסדר</b><div class="small">ההפרש של ${money(a.totalMissing)} שנמצא בתלוש מוסבר כולו בסיבות שמצאנו בנתונים שלך.</div></div>`
        : `<div class="card tonal"><div class="small">ייתכן שיש פער. כדאי לבדוק</div><div class="hero-num">${money(left)}</div><div class="tiny">${left < a.totalMissing - 0.5 ? `מתוך ${money(a.totalMissing)} שנמצאו, ${money(a.totalMissing - left)} מוסברים בסיבות שמצאנו.` : `סכום הממצאים שמסומנים בסימן ${icon('xc', 's')} בפירוט למטה.`}</div></div>`;
    return `
      ${carryHtml(slip)}
      <div class="status-summary"><div class="ok">${icon('okc', 's')} ${counts.ok}<div class="tiny">תקין</div></div><div class="warn">${icon('alert', 's')} ${counts.warn}<div class="tiny">לבדוק</div></div><div class="bad">${icon('xc', 's')} ${counts.bad}<div class="tiny">פער אפשרי</div></div></div>
      ${hero}
      ${RESULT_NOTE}
      ${good ? inviteHtml() : ''}
      ${reconcileHtml(rcShown)}
      ${settingsHtml(rc)}
      ${leaveHtml(deltas)}
      ${checkHtml(c)}
      ${a.overridesInPeriod ? `<div class="banner warn">${icon('hand')}<div>${a.overridesInPeriod} משמרות בתקופה כוללות עקיפה ידנית. ממצאים שנובעים מהן מסומנים.</div></div>` : ''}
      <div class="small muted" style="margin:0 4px 10px">תקופה: \u2066${U.fmtDate(a.expected.P.from)}\u2060–\u2060${U.fmtDate(a.expected.P.to)}\u2069 · ${a.expected.shifts.length} משמרות · ${U.hours(a.expected.t.hours)} ש׳</div>
      ${a.findings.slice().sort((x, y) => order[statusOf(x)] - order[statusOf(y)]).map((f) => { const by = f.status === 'bad' ? explainedBy(f) : ''; const st = statusOf(f); return `<div class="finding ${st}">
        <div class="ft"><span class="fi">${icon(STATUS[st][0], 's')}</span><span>${esc(f.area)} · ${esc(f.title)}</span>${!by && f.amount > 0 && f.status !== 'ok' ? `<span class="amt">${U.money(f.amount)}</span>` : ''}</div>
        ${by ? `<div class="gc-expl">מוסבר: ${esc(by)} · ${money(f.amount)}</div>` : ''}
        <div class="fd">${esc(f.detail)}</div>
        ${f.fromOverride ? `<div class="fd" style="color:var(--override)">${icon('hand', 's')} ${esc(f.fromOverride)}</div>` : ''}
        ${f.note ? `<div class="fd small">${icon('info', 's')} ${esc(f.note)}</div>` : ''}
        ${f.shifts && f.shifts.length ? `<div style="margin-top:6px">${f.shifts.slice(0, 6).map((id) => { const r = App.result(id); return r ? `<button class="chip" data-act="shift-open" data-id="${id}">${U.fmtDate(r.dateKey, 'short')} · ${U.hm(r.paidMin)}</button>` : ''; }).join(' ')}</div>` : ''}
        <div class="fb">על מה זה מבוסס: ${esc(f.basis)} · <span class="conf ${f.confidence}">${CONF[f.confidence]}</span></div></div>`; }).join('')}
      ${msg ? `<div class="section-title" id="ps-letter">${icon('send', 's')} מה לעשות</div><div class="card"><div class="small" style="margin-bottom:8px">הודעה מוכנה למעסיק / משאבי אנוש (אפשר לערוך):</div><textarea class="input" id="ps-msg" rows="10" aria-label="הודעה למעסיק">${esc(msg)}</textarea>
        <div class="btn-row" style="margin-top:8px"><button class="btn tonal" data-copy-msg>${icon('copy')} העתק</button><button class="btn tonal" data-share-msg>${icon('share')} שתף</button></div>
        <button class="btn text sm gc-report" data-gc-report>${icon('file', 's')} דוח ומכתב לבירור מול המעסיק</button>
        ${left >= 1 ? `<button class="btn tonal sm found-share" data-act="found-share" data-amount="${Math.round(left)}" data-k="found">${icon('share', 's')} שתף: שעתי מצאה לי ${money(left, 0)}</button>` : ''}</div>` : ''}
      ${left >= 1 && root.Plus && root.Plus.reportCard ? root.Plus.reportCard('payslip', 'data-ps-full') : ''}
      ${wf ? `<div class="section-title">${icon('chart', 's')} מברוטו לנטו</div><div class="card">${Charts.waterfall(wf, { fmt: (v) => U.money(v), axisFmt: (v) => '₪' + (v >= 1000 ? (v / 1000).toFixed(1).replace('.0', '') + 'K' : Math.round(v)) })}
        <div class="tiny muted">כחול = ברוטו, אדום = ניכויים, ירוק = נטו. לחיצה על עמודה מציגה פרטים.</div></div>` : ''}
      ${translatorHtml(slip, lines)}
      ${wrongHtml()}
      ${DISCLAIMER}`;
  }
  /** "The reading is wrong": fix the read values in place, or tell the team (nothing from the payslip goes with it). */
  function wrongHtml() {
    return `<div class="section-title" id="ps-wrong-t">${icon('help', 's')} משהו נקרא לא נכון?</div>
      <div class="card ps-wrong" id="ps-wrong"><div class="small">אפשר לתקן כל שורה במקום, והבדיקה תרוץ שוב על המספרים הנכונים.</div>
        <div class="btn-row" style="margin-top:8px"><button class="btn tonal sm" data-edit>${icon('edit', 's')} תיקון מה שנקרא</button><button class="btn text sm" data-ps-feedback>${icon('mail', 's')} לספר לנו מה השתבש</button></div>
        <div class="tiny muted" style="margin-top:6px">בפנייה לא יצורפו התלוש או הסכומים שלך. את הטקסט אפשר לקרוא ולערוך לפני השליחה.</div></div>`;
  }
  /** On a result with no gap: an invite to the app to share (a link and a sentence, nothing from the payslip). */
  function inviteHtml() {
    return `<div class="card ps-invite" id="ps-invite"><div class="small">מכירים עוד אנשים שעובדים במשמרות? אפשר לשלוח להם את שעתי.</div>
      <button class="btn tonal sm" data-ps-invite style="margin-top:8px">${icon('share', 's')} שליחת קישור לאפליקציה</button>
      <div class="tiny muted" style="margin-top:6px">נשלחים רק משפט וקישור לאפליקציה, בלי סכומים ובלי פרטים מהתלוש.</div></div>`;
  }
  /** The feedback request's first words: how the payslip was read, nothing else (the person adds what went wrong). */
  const feedbackText = (source) => `הקריאה של התלוש לא הייתה נכונה (${(SOURCE[source] || SOURCE.manual)[1]}). מה נקרא לא נכון: `;
  function gapCheck(slip, a) {
    try { return Payslip.checkGap(a, slip, App.model); } catch (e) { console.warn('gap check', e); return null; }
  }

  /* ---------------- the line-by-line translator ----------------
   * Every line the check knows: its name in the app's language, the Hebrew term as payslips print it (outside
   * Hebrew), what it is in one plain sentence, the amount, and whether it is money to you, a deduction or the
   * employer's money. Lines the reader could not name follow, with their original text and a button to name them.
   * Outside Hebrew a switch adds the Hebrew sentence to each line, to show the employer. */
  const HE_UI = U.LANG === 'he';
  const HE_KEY = 'shaati.payslipHe';
  let heOn = false;
  try { heOn = localStorage.getItem(HE_KEY) === '1'; } catch (e) { /* private window: off */ }
  const heBdi = (t, cls) => `<bdi class="${cls}" lang="he" dir="rtl">${esc(t)}</bdi>`;
  function translatorHtml(slip, lines) {
    const unknown = Payslip.unknownLines(slip.other, slip.fields);
    if (!lines.length && !unknown.length) return '';
    // the order a worker reads the money in: pay, deductions, employer, totals (net last), then information. A line
    // the person named "other payment" / "other deduction" closes its group; one not named yet follows the totals.
    const rank = (k) => { const i = Payslip.READ_ORDER.indexOf(k); return i < 0 ? 999 : i; };
    const known = lines.slice().sort((x, y) => rank(x.key) - rank(y.key));
    const ordered = [];
    for (const kind of ['pay', 'ded', 'emp', 'total']) {
      ordered.push(...known.filter((l) => l.kind === kind));
      ordered.push(...unknown.filter((u) => u.kind === kind));
    }
    ordered.push(...unknown.filter((u) => !u.kind), ...known.filter((l) => !['pay', 'ded', 'emp', 'total'].includes(l.kind)));
    const amount = (l) => (l.kind === 'info' ? esc(U.num(l.value, 2)) : U.money(l.value));
    const row = (l) => `<details class="collapse ps-tr-row${l.key === 'net' ? ' ps-tr-net' : ''}" data-k="${l.key}"><summary><span class="ps-tr-h"><span class="ps-tr-l">${esc(l.label)}${l.change ? ' <span class="tag warn">שינוי</span>' : ''}</span>${HE_UI ? '' : heBdi(l.heTerm, 'ps-tr-he')}<span class="ps-k k-${l.kind}">${esc(l.kindLabel)}</span></span><span class="money">${amount(l)}</span></summary>
      <div class="in small"><div class="ps-tr-m">${esc(l.meaning)}</div>${HE_UI ? '' : `<div class="ps-tr-mhe" lang="he" dir="rtl">${esc(l.meaningHe)}</div>`}
        ${l.printed ? `<div class="ps-tr-p">בתלוש שלך כתוב: ${heBdi(l.printed, 'ps-tr-pt')}</div>` : ''}
        <div class="ps-tr-x">${esc(l.explain)}${l.qty ? `<br>כמות: ${U.num(l.qty, 2)}` : ''}</div>${l.change ? `<div class="ps-tr-c"><b>${esc(l.change)}</b></div>` : ''}</div></details>`;
    const unk = (u) => `<div class="ps-tr-row ps-tr-unk"><div class="ps-tr-uh"><span class="ps-tr-h"><span class="ps-tr-l">${u.guess === 'otherPay' ? 'תשלום אחר' : u.guess === 'otherDed' ? 'ניכוי אחר' : 'שורה שלא זיהינו'}</span>${u.kind ? `<span class="ps-k k-${u.kind}">${esc(u.kindLabel)}</span>` : ''}</span><span class="money">${U.money(Math.abs(u.value))}</span></div>
      ${heBdi(u.line, 'ps-tr-orig')}
      <button class="btn tonal sm" data-ps-label="${u.index}">${icon('edit', 's')} ${u.guess ? 'לשנות' : 'מה זה? לסמן'}</button></div>`;
    return `<div class="section-title">${icon('info', 's')} הסבר לכל שורה</div>
      <div class="small muted ps-tr-intro">מה כל שורה בתלוש אומרת ומה היא עושה לכסף שלך. לחצו על שורה לפרטים.</div>
      ${HE_UI ? '' : `<div class="card ps-tr-sw"><label class="switch-row"><span class="body"><span class="t">הצג גם בעברית</span><span class="s">המשפט בעברית ליד כל שורה, כדי להראות למעסיק</span></span><input type="checkbox" class="switch" data-ps-he ${heOn ? 'checked' : ''}></label></div>`}
      <div class="list ps-tr${heOn ? ' he-on' : ''}" data-ps-tr>${ordered.map((x) => (x.index != null ? unk(x) : row(x))).join('')}</div>`;
  }
  /** Name an unrecognised line: a sheet with the line's text and every kind of line the slip does not have yet. */
  function labelSheet(slip, index, onPick) {
    const o = (slip.other || [])[index];
    if (!o) return;
    const missing = Payslip.FIELDS.filter((f) => !slip.fields[f.key]);
    const chip = (key, label) => `<button class="chip ps-lb" data-pick="${key}"><span>${esc(label)}</span>${HE_UI || !Payslip.HE_TERM[key] ? '' : heBdi(Payslip.HE_TERM[key], 'ps-lb-he')}</button>`;
    UI.openSheet({
      title: 'מה השורה הזאת?',
      body: `<div class="card ps-lb-line">${heBdi(o.line, 'ps-tr-orig')}<span class="money">${U.money(Math.abs(+o.value || 0))}</span></div>
        <div class="small muted" style="margin:0 4px 10px">בחרו מה כתוב בשורה. אם לא בטוחים, אפשר לבחור תשלום אחר או ניכוי אחר.</div>
        <div class="chips wrap">${chip('otherPay', 'תשלום אחר')}${chip('otherDed', 'ניכוי אחר')}</div>
        ${GROUPS.map(([kind, label]) => { const fs = missing.filter((f) => f.kind === kind); return fs.length ? `<div class="section-title">${label}</div><div class="chips wrap">${fs.map((f) => chip(f.key, f.label)).join('')}</div>` : ''; }).join('')}`,
      onMount: (el) => el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-pick]');
        if (!b) return;
        UI.closeTop();
        onPick(b.dataset.pick);
      }),
    });
  }
  function analysisSheet(slip) {
    if (!Payslip.hasPeriod(slip)) { verifySheet(Object.assign({}, slip, { id: slip.isNew ? null : slip.id, monthAsk: true })); return; }
    let a = Payslip.analyze(slip, App.model);
    let c = gapCheck(slip, a);
    let off = null, msgEdited = false;
    UI.openSheet({
      title: 'ניתוח תלוש · ' + U.fmtMonth(slip.period), full: true,
      body: analysisHtml(slip, a, c),
      // a reason's fix changes a setting or a shift in a sheet above this one: the check runs again on the new
      // numbers and only what changed is drawn again (a letter the person edited keeps its text)
      onClose: () => { if (off) off(); },
      foot: slip.isNew ? `<button class="btn tonal" data-edit>${icon('edit')} תקן נתונים</button><button class="btn" data-save>${icon('check')} שמור בארכיון</button>`
        : `<button class="btn danger" data-del style="flex:0 0 auto" aria-label="מחיקת התלוש">${icon('trash')}</button><button class="btn tonal" data-edit>${icon('edit')} תקן נתונים</button>${slip.fileId ? `<button class="btn tonal" data-file style="flex:0 0 auto" aria-label="הקובץ המקורי של התלוש">${icon('file')}</button>` : ''}`,
      onMount: (el) => {
        el.addEventListener('input', (e) => { if (e.target.id === 'ps-msg') msgEdited = true; });
        // the check runs again on the current numbers and only what changed is drawn again (an edited letter keeps its text)
        const redraw = () => {
          const body = el.querySelector('.sh-body');
          if (!body || !el.isConnected) return;
          a = Payslip.analyze(slip, App.model);
          c = gapCheck(slip, a);
          const ta = el.querySelector('#ps-msg');
          const typed = msgEdited && ta ? ta.value : null;
          root.Dom.redraw(body, analysisHtml(slip, a, c));
          const ta2 = el.querySelector('#ps-msg');
          if (ta2) ta2.value = typed != null ? typed : ta2.textContent;
        };
        off = Store.on((ev) => { if (ev && ev.type === 'active') return; redraw(); });
        // a payslip from the archive, corrected and checked again, is saved right away: the footer of an archived
        // slip has no save button, and the corrections were lost when the sheet closed (user report, Nov 2026)
        if (slip.edited && !slip.isNew) { delete slip.edited; saveSlip(slip, a, c, 'השינויים בתלוש נשמרו').catch((e) => console.warn('payslip save', e)); }
        // "show in Hebrew too": a class on the list, no redraw (remembered on this phone)
        el.addEventListener('change', (e) => {
          if (!e.target.matches('[data-ps-he]')) return;
          heOn = e.target.checked;
          try { localStorage.setItem(HE_KEY, heOn ? '1' : '0'); } catch (err) { /* private window */ }
          const list = el.querySelector('[data-ps-tr]');
          if (list) list.classList.toggle('he-on', heOn);
        });
        el.addEventListener('click', async (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.hasAttribute('data-gc-remind')) {
            // the payslip is kept with these findings as "check on the next payslip": the payday reminder brings the
            // next payslip, and its check asks about them (carryHtml)
            const t = `נזכיר לך: ביום התשלום הבא תופיע תזכורת להעלות את התלוש של ${U.fmtMonth(U.addMonthKey(slip.period, 1))}, ובבדיקה שלו נשאל אם זה שולם.`;
            if (slip.isNew) { UI.closeTop(); await saveSlip(slip, a, c, t); } else await saveSlip(slip, a, c, t);
            return;
          }
          // the payslip's value taken into the settings: the check runs again on it (Store.on → redraw)
          if (b.dataset.rcApply) {
            const rc = reconcileOf(slip, a, c);
            const s = rc && rc.settings.find((x) => x.id === b.dataset.rcApply);
            if (s) await applyFix(s.apply);
            return;
          }
          if (b.dataset.rcEntry) {
            const k = b.dataset.rcEntry;
            const opts = k === 'vacation' || k === 'sick' ? { kind: k } : { kind: 'adjustment', type: k === 'deduction' ? 'deduction' : 'bonus' };
            App.sheetsApi.entryEditor(null, Object.assign(opts, { date: b.dataset.date || undefined }));
            return;
          }
          if (b.hasAttribute('data-rc-label')) { const t = el.querySelector('[data-ps-tr]'); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
          if (b.hasAttribute('data-go-letter')) { const t = el.querySelector('#ps-letter'); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
          if (b.dataset.gcSet) { App.sheetsApi.settingsSection(b.dataset.gcSet, b.dataset.f || ''); return; }
          if (b.hasAttribute('data-gc-verify')) { const key = b.dataset.gcVerify; UI.closeTop(); setTimeout(() => verifySheet(Object.assign({}, slip, { id: slip.isNew ? null : slip.id, openKey: key })), 320); return; }
          if (b.hasAttribute('data-ps-full')) {
            // the detailed report reads the archive: an unsaved payslip goes in first
            if (slip.isNew) { UI.closeTop(); await saveSlip(slip, a, c); setTimeout(() => App.actions['slip-report'](), 360); } else App.actions['slip-report']();
            return;
          }
          if (b.hasAttribute('data-gc-report')) {
            // an unsaved payslip goes into the archive first, so the report has it
            if (slip.isNew) { UI.closeTop(); await saveSlip(slip, a, c); setTimeout(() => App.claimReport(), 360); } else App.actions['claim-report']();
            return;
          }
          if (b.dataset.psLabel != null) {
            const index = +b.dataset.psLabel;
            labelSheet(slip, index, async (key) => {
              // the named line joins the check: analyze and the gap check run again, then only what changed is drawn
              slip = Payslip.labelOther(slip, index, key);
              redraw();
              if (!slip.isNew) await saveSlip(slip, a, c); // a slip from the archive keeps the name it was given
            });
            return;
          }
          // feedback through the help centre's request form: it opens with how the payslip was read, in a box the
          // person sees and edits before sending; the payslip, its amounts and its text never go with it
          if (b.hasAttribute('data-ps-feedback')) { if (root.Support) root.Support.newTicket('payslip', feedbackText(slip.source)); else if (App.actions.support) App.actions.support(); return; }
          if (b.hasAttribute('data-ps-invite')) { await UI.shareText(INVITE_TEXT, { title: 'Shaati', url: INVITE_URL, okText: 'הקישור הועתק. אפשר להדביק בוואטסאפ' }); return; }
          if (b.hasAttribute('data-copy-msg')) { await UI.copied(el.querySelector('#ps-msg').value, 'ההודעה הועתקה'); }
          if (b.hasAttribute('data-share-msg')) { const t = el.querySelector('#ps-msg').value; await UI.shareText(t, { okText: 'הועתק' }); }
          if (b.hasAttribute('data-edit')) { UI.closeTop(); setTimeout(() => verifySheet(Object.assign({}, slip, { id: slip.isNew ? null : slip.id })), 320); }
          if (b.hasAttribute('data-file')) {
            const f = await Store.getFile(slip.fileId);
            // only a PDF or a picture is opened, in a window with no way back into the app (never an HTML or SVG of the app's origin)
            const ft = f && f.blob && /^(application\/pdf|image\/(png|jpeg|webp|gif|heic|heif))$/.test(f.blob.type) ? f.blob.type : '';
            // the installed app: a picture opens over the app, a PDF goes to the phone's share sheet (a PDF viewer,
            // Drive); a blob: address opened as a window there is Chrome's, with an address bar
            if (ft && document.documentElement.classList.contains('app-shell')) {
              if (ft === 'application/pdf') await UI.shareFile(f.name || 'payslip.pdf', f.blob, slip.period || '');
              else { const u = URL.createObjectURL(f.blob); await UI.dialog({ title: 'התלוש ששמרת', html: `<img class="ps-file-img" src="${u}" alt="">`, buttons: [{ label: 'סגירה', value: true }] }); URL.revokeObjectURL(u); }
            } else if (ft) window.open(URL.createObjectURL(new Blob([f.blob], { type: ft })), '_blank', 'noopener'); else UI.toast('הקובץ לא נמצא');
          }
          if (b.hasAttribute('data-del')) {
            if (!(await UI.confirm('למחוק את התלוש מהארכיון?', '', 'מחק', true))) return;
            UI.closeTop();
            const ops = [{ store: 'payslips', del: slip.id }, ...S.gaps.filter((g) => g.payslipId === slip.id).map((g) => ({ store: 'gaps', del: g.id }))];
            await App.saveOps(ops, 'מחיקת תלוש', 'התלוש נמחק');
          }
          if (b.hasAttribute('data-save')) { UI.closeTop(); await saveSlip(slip, a, c); }
        });
      },
    });
  }
  async function saveSlip(slip, a, c, toastText) {
    const itemOf = (f) => (c ? c.items.find((x) => x.id === f.id) : null);
    const counts = { ok: 0, warn: 0, bad: 0 };
    // a finding the innocent reasons explain in full counts as "to check", as on the screen
    a.findings.forEach((f) => { const it = itemOf(f); counts[f.status === 'bad' && it && it.left < 1 ? 'warn' : f.status]++; });
    // the file read is stored here, with the payslip it belongs to, once (intake P1)
    if (slip.file && !slip.fileId) {
      const id = 'file_' + U.uid();
      try { await Store.putFile(id, slip.file, slip.file.name, slip.file.type); slip.fileId = id; } catch (e) { console.warn('payslip file', e); }
      delete slip.file;
    }
    const rec = {
      id: slip.id, period: slip.period, employerId: S.employers[0].id, fields: slip.fields, other: slip.other,
      text: slip.text, source: slip.source, fileId: slip.fileId || null, fileName: slip.fileName || '',
      summary: { counts, totalMissing: a.totalMissing, left: c ? Math.round(c.left * 100) / 100 : a.totalMissing, gross: slip.fields.gross ? slip.fields.gross.value : null, net: slip.fields.net ? slip.fields.net.value : null },
    };
    const ops = [{ store: 'payslips', put: rec }];
    // open gaps from this slip (replace previous gaps of the same slip)
    S.gaps.filter((g) => g.payslipId === slip.id && g.status === 'open').forEach((g) => ops.push({ store: 'gaps', del: g.id }));
    const next = U.addMonthKey(slip.period, 1);
    for (const f of a.findings.filter((x) => x.status === 'bad' && x.amount > 0)) {
      const it = itemOf(f);
      const gap = { id: slip.id + '_' + f.area, payslipId: slip.id, period: slip.period, area: f.area, title: f.title, amount: Math.round(f.amount * 100) / 100, status: 'open' };
      // the same finding saved again keeps "a tip was offered for it" (gap-set offers it once per finding)
      if ((S.gaps.find((x) => x.id === gap.id) || {}).tipAsked) gap.tipAsked = true;
      // explained in full: kept as "maybe", and when the next payslip may pay it, that payslip's check asks about it
      if (it && it.left < 1) Object.assign(gap, it.nextSlip ? { status: 'maybe', checkIn: next, note: `לבדוק בתלוש של ${U.fmtMonth(next)}: ${it.by}` } : { status: 'maybe', note: `ייתכן שמוסבר: ${it.by}` });
      else if (it && it.explained >= 1) gap.amount = Math.round(it.left * 100) / 100;
      ops.push({ store: 'gaps', put: gap });
    }
    // did this slip pay back earlier gaps? (a "differences" line close to an open gap)
    const diff = slip.fields.diff ? Math.abs(+slip.fields.diff.value) : 0;
    if (diff > 0) {
      const open = S.gaps.filter((g) => g.status === 'open' && g.period < slip.period);
      const total = open.reduce((s, g) => s + g.amount, 0);
      for (const g of open) {
        if (Math.abs(g.amount - diff) <= g.amount * 0.2 || (open.length > 1 && Math.abs(total - diff) <= total * 0.2)) ops.push({ store: 'gaps', put: Object.assign({}, g, { status: 'maybe', note: `בתלוש ${U.fmtMonth(slip.period)} יש שורת הפרשים של ${U.money(diff)}` }) });
      }
    }
    // a gap this save puts back is not deleted first: deleted and written again, the same gap went up as a new version
    // (and as a tombstone before it) on every save of the same payslip; put as it was, Store.apply writes nothing
    const reput = new Set(ops.filter((o) => o.store === 'gaps' && o.put).map((o) => o.put.id));
    const final = ops.filter((o) => !(o.store === 'gaps' && o.del && reput.has(o.del)));
    // changes vs the previous slip show in the slip's own check, not as notifications (few notifications)
    await App.saveOps(final, 'שמירת תלוש', toastText || 'התלוש נשמר בארכיון');
    // counted (yes/no) for the admin dashboard: how many saved checks find a gap at all
    if (counts.bad > 0 && a.totalMissing > 0 && !S.meta.gapFound) Store.setMeta({ gapFound: true }).catch(() => {});
    // a new payslip that matched, or in which the check found money owed: a good moment to ask for a rating (review.js)
    if (slip.isNew && App.reviewMoment) App.reviewMoment(counts.bad > 0 && a.totalMissing > 0 ? 'payslip-owed' : !counts.bad && !counts.warn && counts.ok > 0 ? 'payslip-match' : null);
  }
  /** Last month's findings that this payslip may pay (saved with "remind me to check on the next payslip"). */
  function carryHtml(slip) {
    const gs = S.gaps.filter((g) => g.status === 'maybe' && g.checkIn === slip.period && g.payslipId !== slip.id);
    if (!gs.length) return '';
    return `<div class="card gc gc-carry"><div class="gc-fh"><span class="fi">${icon('bell', 's')}</span><b>מהתלוש הקודם: לבדוק כאן</b></div>
      ${gs.map((g) => `<div class="gc-r"><b class="gc-rt">${esc(g.title)} · ${U.fmtMonth(g.period)}</b><div class="gc-t">ההפרש הוסבר אז במשמרות שאולי ישולמו בתלוש הזה (${money(g.amount)}). אם הן מופיעות בו, הכול בסדר.</div>
        <div class="gc-fix"><button class="btn text sm" data-act="gap-set" data-id="${esc(g.id)}" data-s="resolved">${icon('check', 's')} שולם בתלוש הזה</button><button class="btn text sm" data-act="gap-set" data-id="${esc(g.id)}" data-s="open">${icon('xc', 's')} לא שולם</button></div></div>`).join('')}</div>`;
  }
  App.sheetsApi.payslip = (id) => {
    const p = S.payslips.find((x) => x.id === id);
    if (!p) return;
    // a payslip kept without its month (a damaged record): its check needs one, so its screen asks for it first
    if (!Payslip.hasPeriod(p)) { verifySheet(Object.assign({}, p, { monthAsk: true })); return; }
    analysisSheet(Object.assign({}, p, { isNew: false }));
  };
  App.actions['payslip-open'] = (el) => App.sheetsApi.payslip(el.dataset.id);
  App.actions['gap-set'] = async (el) => {
    const g = S.gaps.find((x) => x.id === el.dataset.id);
    if (!g) return;
    // a thank-you tip is offered once per finding, ever (kept on the finding, so marking it again, or another phone
    // of the account, offers nothing); never before the money came back
    const back = el.dataset.s === 'resolved' && g.amount > 0;
    const tip = back && !g.tipAsked && root.Plus && root.Plus.tipCard ? root.Plus.tipCard() : '';
    await App.saveOps([{ store: 'gaps', put: Object.assign({}, g, { status: el.dataset.s }, tip ? { tipAsked: true } : {}) }], 'עדכון פער', el.dataset.s === 'resolved' ? 'סומן כהוחזר' : 'עודכן');
    // the money came back thanks to the check: the best moment there is — celebrated, and shareable
    if (back) {
      if (root.Fx) root.Fx.celebrate('money');
      // every finding marked as paid back, this one once: S.gaps may already hold it as resolved after the save
      // (it was counted twice: "₪480 in total" for one finding of ₪240)
      const total = S.gaps.filter((x) => x.status === 'resolved' && x.id !== g.id).reduce((sum, x) => sum + x.amount, 0) + g.amount;
      UI.openSheet({ title: 'הפער נסגר 🎉', body: `${App.mascotSays ? App.mascotSays('party', `סימנת שהמעסיק השלים ${U.money(g.amount, 0)} מהפער שמצאת. כל הכבוד שבדקת!`, { size: 72 }) : ''}
        ${total > g.amount ? `<div class="small muted" style="margin:6px 0 12px">בסך הכול סימנת ${U.money(total, 0)} שהמעסיק השלים אחרי בדיקה בשעתי.</div>` : ''}
        <button class="btn big block" data-act="found-share" data-amount="${Math.round(g.amount)}" data-k="back">${icon('share')} לשתף ולעזור לחברים לבדוק</button>
        ${tip}`,
        // a thank-you tip, once, when tips can be given here (plus.js)
        onMount: (el) => el.addEventListener('click', (e) => { if (root.Plus && root.Plus.tipClick) root.Plus.tipClick(e); }) });
      if (App.reviewMoment) App.reviewMoment('money-back'); // once that screen is closed (review.js)
    }
  };
  /** A picture to share: "Shaati found me ₪X" (the slip's check) or "I got back ₪X" — no employer, no name. */
  App.actions['found-share'] = async (el) => {
    const amount = +el.dataset.amount || 0, back = el.dataset.k === 'back';
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      const W = 1080, H = 1350;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      const grd = g.createLinearGradient(0, 0, W, H);
      grd.addColorStop(0, back ? '#047857' : '#5b21b6'); grd.addColorStop(0.55, back ? '#059669' : '#7c3aed'); grd.addColorStop(1, back ? '#0d9488' : '#db2777');
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,.08)';
      g.beginPath(); g.arc(W * 0.85, H * 0.12, 260, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(W * 0.1, H * 0.9, 320, 0, Math.PI * 2); g.fill();
      g.direction = U.RTL ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.fillStyle = '#fff';
      const F = (w, px) => `${w} ${px}px Fredoka, Rubik, "Segoe UI", Arial, sans-serif`;
      g.font = '150px "Segoe UI Emoji", "Noto Color Emoji", sans-serif'; g.fillText(back ? '🎉' : '🔍', W / 2, 300);
      g.font = F(600, 64); g.fillText(back ? 'קיבלתי בחזרה' : 'שעתי מצאה לי', W / 2, 460);
      g.font = F(700, 210); g.fillText(U.money(amount, 0), W / 2, 700);
      g.font = F(600, 58); g.globalAlpha = 0.92; g.fillText(back ? 'שהגיעו לי מהעבודה' : 'שכדאי לבדוק בתלוש', W / 2, 800); g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,.16)';
      const rw = 900, rh = 120, rx = (W - rw) / 2, ry = 930;
      g.beginPath(); if (g.roundRect) g.roundRect(rx, ry, rw, rh, 60); else g.rect(rx, ry, rw, rh); g.fill();
      g.fillStyle = '#fff'; g.font = F(600, 50); g.fillText('גם לכם מגיע לבדוק 👇', W / 2, ry + 78);
      g.font = F(700, 64); g.fillText('shaati.web.app', W / 2, 1170);
      g.font = F(600, 44); g.globalAlpha = 0.8; g.fillText('Shaati · שעתי', W / 2, H - 70); g.globalAlpha = 1;
      const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
      if (!blob) throw new Error('no image');
      await UI.shareFile(back ? 'shaati-back.png' : 'shaati-found.png', blob, back ? 'קיבלתי בחזרה כסף שהגיע לי' : 'שעתי מצאה לי פער אפשרי בתלוש', `${back ? 'קיבלתי בחזרה' : 'שעתי מצאה לי'} ${U.money(amount, 0)} ${back ? 'שהגיעו לי מהעבודה' : 'שכדאי לבדוק בתלוש'}. גם לכם כדאי לבדוק: https://shaati.web.app`);
    } catch (e) { console.warn('found image', e); UI.toast('לא הצלחנו ליצור תמונה'); }
  };

  /* ---------------- payslips tab (in reports) ---------------- */
  App.payslipsTab = function () {
    // (a payslip or a finding without a month sorts last; the trend has only months)
    const slips = S.payslips.slice().sort((a, b) => U.byPeriodDesc(a, b));
    const gaps = S.gaps.filter((g) => g.status !== 'resolved').sort((a, b) => U.byPeriodDesc(a, b));
    const trend = slips.filter((p) => Payslip.hasPeriod(p)).slice(0, 12).reverse();
    return `<button class="btn big" data-act="payslip-new" style="margin-bottom:12px">${icon('upload')} העלה תלוש לניתוח</button>
      <button class="btn tonal block" data-act="tax-refund" style="margin-bottom:12px">${icon('calc', 's')} בדיקת החזר מס (עד 6 שנים אחורה)</button>
      ${gaps.length ? `<div class="section-title">${icon('alert', 's')} פערים פתוחים<span class="spacer"></span><span class="small">${U.money(gaps.filter((g) => g.status === 'open').reduce((s, g) => s + g.amount, 0), 0)}</span></div>
        <div class="list">${gaps.map((g) => `<div class="item" style="cursor:default"><span class="lead" style="background:${g.status === 'maybe' ? 'var(--warn-bg)' : 'var(--bad-bg)'};color:${g.status === 'maybe' ? 'var(--warn)' : 'var(--bad)'}">${icon(g.status === 'maybe' ? 'refresh' : 'xc')}</span>
          <span class="body"><span class="t">${esc(g.title)} · ${U.fmtMonth(g.period)}</span><span class="s">${g.status === 'maybe' ? esc(g.note || 'ייתכן שהוחזר') : 'עוד לא הוחזר'}</span></span>
          <span class="trail"><span class="a">${money(g.amount, 0)}</span><br><button class="btn text sm" data-act="gap-set" data-id="${esc(g.id)}" data-s="resolved">הוחזר ✓</button></span></div>`).join('')}</div>
        <button class="btn tonal block" data-act="claim-report" style="margin-top:8px">${icon('file', 's')} דוח ומכתב לבירור מול המעסיק</button>` : ''}
      ${trend.length >= 2 ? `<div class="section-title">${icon('chart', 's')} מגמות</div><div class="card">${Charts.stacked(trend.map((p) => U.MONTHS_SHORT[+p.period.slice(5) - 1]), [
        { name: 'נטו', color: '#1baf7a', values: trend.map((p) => (p.fields.net ? +p.fields.net.value : 0)) },
        { name: 'ניכויים', color: '#e34948', values: trend.map((p) => (p.fields.gross && p.fields.net ? Math.max(0, p.fields.gross.value - p.fields.net.value) : 0)) },
      ], { label: 'נטו וניכויים לפי חודש', fmt: (v) => U.money(v, 0) })}
        <div class="tiny muted">גובה העמודה = ברוטו. ${trend.length} תלושים אחרונים.</div></div>` : ''}
      ${App.payslipPlusCard ? App.payslipPlusCard() : ''}
      <div class="section-title">${icon('receipt', 's')} ארכיון תלושים</div>
      ${slips.length ? `<div class="list">${slips.map((p) => { const c = (p.summary && p.summary.counts) || {}; return `<button class="item" data-act="payslip-open" data-id="${esc(p.id)}"><span class="lead" style="background:var(--surface-3)">${icon('receipt')}</span>
        <span class="body"><span class="t">${p.period ? U.fmtMonth(p.period) : '—'}</span><span class="s">${c.bad ? `<span class="ps-c bad">${icon('xc', 's')} ${+c.bad}</span> ` : ''}${c.warn ? `<span class="ps-c warn">${icon('alert', 's')} ${+c.warn}</span> ` : ''}${c.ok ? `<span class="ps-c ok">${icon('okc', 's')} ${+c.ok}</span>` : ''}${p.source === 'ai' ? ' · AI' : ''}</span></span>
        <span class="trail"><span class="a">${p.fields.net ? money(p.fields.net.value, 0) : '—'}</span><br><span class="tiny muted">נטו</span></span></button>`; }).join('')}</div>`
        : UI.emptyState('receipt', 'עוד אין תלושים', 'אפשר להעלות תלוש ולבדוק שקיבלת את כל מה שמגיע לך: שעות, שבתות, נסיעות, פנסיה ועוד.')}
      ${DISCLAIMER}`;
  };

  /* ---------------- optional AI (Claude) ---------------- */
  App.aiAnalyze = function (text, onResult) {
    const key = S.settings.ai.apiKey;
    if (!key) {
      UI.confirm('ניתוח חכם דורש מפתח API', 'אפשר להזין מפתח של Claude בהגדרות › עוזר AI ואודות › מפתח AI. בלי מפתח, הניתוח המקומי ממשיך לעבוד כרגיל.', 'להגדרות').then((ok) => { if (ok) { UI.closeAll(); setTimeout(() => App.sheetsApi.settingsSection('ai'), 400); } });
      return;
    }
    const red = Payslip.redact(text);
    UI.openSheet({
      title: 'לפני שליחה ל-\u2060Claude', full: true,
      body: `<div class="banner warn">${icon('shield')}<div>זה <b>בדיוק</b> הטקסט שיישלח (${red.count} פרטים אישיים הוסתרו אוטומטית). כדאי לבדוק ולערוך. אפשר למחוק גם שם או כל פרט אחר. הקובץ עצמו לא נשלח.</div></div>
        <textarea class="input" id="ai-text" rows="16" style="font-family:ui-monospace,monospace;font-size:.8rem">${esc(red.text)}</textarea>
        <div class="small muted" style="margin-top:8px">יישלח אל Anthropic (מודל ${esc(S.settings.ai.model)}) עם המפתח שלך. השימוש מחויב בחשבון ה-\u2060API שלך.</div>`,
      foot: `<button class="btn tonal" data-cancel>ביטול</button><button class="btn" data-send>${icon('send')} אני מאשר, שלח</button>`,
      onMount: (el) => {
        el.querySelector('[data-cancel]').onclick = () => UI.closeTop();
        el.querySelector('[data-send]').onclick = async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true; btn.textContent = 'שולח…';
          try {
            const json = await callClaude(el.querySelector('#ai-text').value);
            const res = Payslip.fromAi(json);
            UI.closeTop();
            onResult(res);
            UI.toast(`Claude זיהה ${Object.keys(res.fields).length} שדות. בדוק לפני ניתוח`);
          } catch (err) {
            console.error(err);
            btn.disabled = false; btn.textContent = 'נסה שוב';
            UI.dialog({ title: 'הניתוח החכם נכשל', text: root.U.ours(err) ? err.message : 'לא הצלחנו לקרוא את התשובה של Claude. נסו שוב, או הזינו את התלוש ידנית.', buttons: [{ label: 'סגור', value: true }] });
          }
        };
      },
    });
  };
  const callClaude = (text) => claudeJson(Payslip.aiPrompt(), text, Payslip.aiSchema());
  /** One request to Claude with the person's own key, answered as JSON in the schema given (content: text, or
   * blocks such as an image). Used by the payslip check and the schedule reader. */
  App.claudeJson = (system, content, schema) => claudeJson(system, content, schema);
  async function claudeJson(system, content, schema) {
    if (!navigator.onLine) throw root.U.oops('אין חיבור לאינטרנט');
    if (!S.settings.ai.apiKey) throw root.U.oops('צריך מפתח API של Claude (הגדרות › עוזר AI ואודות › מפתח AI)');
    const mod = await import(/* webpackIgnore: true */ LIBS.anthropic);
    const Anthropic = mod.default || mod.Anthropic;
    const client = new Anthropic({ apiKey: S.settings.ai.apiKey, dangerouslyAllowBrowser: true });
    const model = S.settings.ai.model || 'claude-opus-5-5';
    const params = {
      model,
      max_tokens: 16000,
      system,
      messages: [{ role: 'user', content }],
      output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
    };
    let res;
    try {
      if (model.startsWith('claude-haiku')) res = await client.messages.create(params); // no server-side fallback for Haiku
      else res = await client.beta.messages.create(Object.assign({ betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' }, params));
    } catch (err) {
      if (err instanceof Anthropic.AuthenticationError) throw root.U.oops('מפתח ה-\u2060API לא תקין (401). בדוק אותו בהגדרות.');
      if (err instanceof Anthropic.PermissionDeniedError) throw root.U.oops('למפתח אין הרשאה למודל הזה (403).');
      if (err instanceof Anthropic.NotFoundError) throw root.U.oops('המודל לא נמצא (404). אפשר לבחור מודל אחר בהגדרות.');
      if (err instanceof Anthropic.RateLimitError) throw root.U.oops('יותר מדי בקשות (429). אפשר לנסות שוב בעוד דקה.');
      if (err instanceof Anthropic.APIConnectionError) throw root.U.oops('בעיית תקשורת עם השרת. כדאי לבדוק את החיבור.');
      if (err instanceof Anthropic.APIError) throw root.U.oops('השירות של Claude לא הצליח לענות כרגע. נסו שוב בעוד רגע, או הזינו את התלוש ידנית.');
      throw err;
    }
    if (res.stop_reason === 'refusal') throw root.U.oops('הבקשה נדחתה על ידי המודל' + (res.stop_details && res.stop_details.explanation ? ': ' + res.stop_details.explanation : '.'));
    if (res.stop_reason === 'max_tokens') throw root.U.oops('התשובה נקטעה. נסה לקצר את הטקסט.');
    const block = res.content.find((b) => b.type === 'text');
    if (!block) throw root.U.oops('לא התקבלה תשובה');
    return JSON.parse(block.text);
  }
})(typeof window !== 'undefined' ? window : globalThis);
