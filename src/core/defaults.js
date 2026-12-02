/* ============================================================
 * defaults.js — default settings. Every value here is editable
 * in the app's settings screen. Values that come from Israeli law
 * or tax tables are marked with the year they reflect; update them
 * in settings when they change.
 * ============================================================ */
(function (root) {
  'use strict';

  const ROLE_COLORS = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948'];

  function defaultEmployer(id) {
    return {
      id: id || 'emp1',
      name: 'המעסיק שלי',
      // --- pay period ---
      periodStartDay: 1, // 1 = calendar month; otherwise the period runs from this day to (day-1) of next month
      payDay: 9, // day of the following month (by law: up to the 9th)
      // --- travel ---
      travelPerDay: 16, // what most hourly workers get per day (the legal maximum is higher, ~22.6)
      travelMonthlyCap: 0, // 0 = no cap
      // --- overtime ---
      otMode: 'daily', // daily = all shifts that start on the same date share the day's counter
      otLaw: true, // ON by default since the review of 2026-11-16 (the user: "Yes, turn it on"); by the law: 8.6 h a day in a five-day week, 8 in a six-day week (Friday 7), 7 in a night shift; 42 a week
      otThreshold: 8, // hours/day at 100% when otLaw is off (set by hand)
      otTier1Hours: 2, // first OT hours at tier 1
      otTier1Pct: 125,
      otTier2Pct: 150,
      nightShiftShortDay: false, // when otLaw is off: a night shift (>=2h between 22-06) -> a shorter day (by the law it is)
      nightShiftThreshold: 7,
      // --- rest days (Shabbat / holidays) ---
      restPct: 150,
      restOt1Pct: 175,
      restOt2Pct: 200,
      // --- night premium ---
      nightEnabled: false,
      nightFrom: '22:00',
      nightTo: '06:00',
      nightType: 'pct', // 'pct' of hourly rate | 'fixed' ₪ per hour
      nightValue: 0,
      // --- eve-of-Shabbat/holiday premium ---
      evePct: 0,
      // --- seniority ---
      seniorityEnabled: false,
      seniorityType: 'pctPerYear', // 'pctPerYear' | 'fixedPerHour'
      seniorityValue: 0,
      seniorityCapPct: 0, // 0 = no cap
      seniorityAfterMonths: 12,
      // --- rounding ---
      roundingMode: 'none', // 'none' | 'nearest' | 'up' | 'down'
      roundingUnit: 15, // minutes
      // --- minimum per shift ---
      minShiftHours: 0, // 0 = disabled
      // --- breaks --- (0 = the law's break: 45 minutes in a day of 6 hours or more, added on its own when a
      // shift's break is left empty; paid unless switched off, in the job or in the shift). A new user's first
      // workplace takes the setup question's answer instead (views-onboarding.js: "not sure" = unpaid); this default
      // stays true so a workplace saved before the question keeps what it computed.
      defaultBreakMin: 0,
      defaultBreakPaid: true,
    };
  }

  function defaultRoles(empId) {
    const today = new Date();
    const from = '2000-01-01';
    return [
      { id: 'r_sadran', name: 'סדרן', color: ROLE_COLORS[0], employerId: empId || 'emp1', rates: [{ from, rate: 40 }], archived: false },
      { id: 'r_miznon', name: 'מזנון', color: ROLE_COLORS[1], employerId: empId || 'emp1', rates: [{ from, rate: 38 }], archived: false },
      { id: 'r_achmash', name: 'אחמ״ש', color: ROLE_COLORS[2], employerId: empId || 'emp1', rates: [{ from, rate: 48 }], archived: false },
    ];
  }

  function defaultSettings() {
    return {
      // --- personal / employment ---
      startDate: null, // employment start (YYYY-MM-DD)
      birthDate: null, // optional: birthday greeting; under 18 = no social security / health tax / pension, income tax by the brackets (16-17: one more credit point)
      userName: '', // optional: signature for messages to the employer
      // --- Shabbat & holidays window ---
      rest: {
        mode: 'city',
        // i18n-keep a city's name is its key in the localities list
        city: 'תל אביב-יפו',
        lat: 32.08, lon: 34.78, candleMin: null,
        exitMode: 'tzeit', tzeitDeg: 8.5, exitMinutes: 40,
        startOffsetMin: 0, endOffsetMin: 0,
        fixedStart: '16:00', fixedEnd: '20:00',
        shabbat: true,
        holidays: { rh1: true, rh2: true, yk: true, sukkot: true, shmini: true, pesach1: true, pesach7: true, shavuot: true, atzmaut: true },
        eveFriday: false, eveHoliday: false, eveFrom: '14:00',
      },
      // --- net estimate: 2026's numbers; the engine follows each tax year (Engine.TAX_YEARS) unless these are changed ---
      tax: {
        creditPoints: 2.25,
        creditPointValue: 242,
        brackets: [ // monthly
          [7010, 10], [10060, 14], [19000, 20], [25100, 31], [46690, 35], [60130, 47], [Infinity, 50],
        ],
        blReducedThreshold: null, // null = by law for the period's year (Engine.BL_YEARS); a number overrides it
        blReducedPct: 1.04, healthReducedPct: 3.23,
        blFullPct: 7, healthFullPct: 5.17,
        blCeiling: null, // null = by law (Engine.BL_YEARS)
        pensionCreditPct: 35, pensionCreditCap: 9700,
      },
      pension: {
        enabled: true,
        employeePct: 6, employerPct: 6.5, severancePct: 6,
        startAfterMonths: 6,
        base: 'base', // 'base' = hours × rate (no OT/rest premiums) | 'all' = all wages except travel
      },
      hishtalmut: { enabled: false, employeePct: 2.5, employerPct: 7.5, startAfterMonths: 0 },
      // --- leave ---
      leave: {
        workWeek: 5, // 5 or 6: the statutory vacation table, and the day's overtime start when the employer's otLaw is on (8.6 / 8); the setup question sets it
        vacationOpening: 0, sickOpening: 0,
        vacationOpeningDate: null,
        fullTimeHours: 182, // monthly hours treated as 100% job
        dayValueMode: 'auto', // 'auto' | 'hours' | 'fixed'
        dayHours: 8, dayFixed: 0,
        sickPct: [0, 50, 50, 100], // day1, day2, day3, day4+
        sickPerMonth: 1.5,
        recuperationRate: null, // ₪ per day; null = by law, private sector (Engine.RECUP_YEARS)
        recuperationMonth: 7, // month the employer pays (0 = paid monthly)
      },
      minWageHourly: null, // null = by law, from the date and age (Engine.legalMinWage); a number overrides it
      shareStats: false, // anonymous usage statistics (stats.js); off deletes this device's record
      statsAsked: false, // the person answered the question (home card or Settings); nothing is sent before a yes
      gender: '', // '' | 'm' | 'f': the mandatory-pension age, and a woman's credit point in the tax refund
      // the tax refund (views-taxrefund.js): service { kind: 'army'|'national', months, end: 'YYYY-MM' }, a first degree
      // { year, studyYears }, and Form 106 numbers by year { gross, tax, pension }
      taxProfile: { service: {}, degree: {}, y106: {} },
      // --- goals ---
      goal: { amount: 0, type: 'gross' },
      saving: { name: '', price: 0, from: '' }, // something to save up for: what, how much, counting the net earned since when
      // --- calendar ---
      weekStart: 0,
      // --- notifications / insights ---
      alerts: {
        minWeeksData: 4,
        deviationPct: 20,
        compareWeeks: 4, compareMonths: 3,
        types: {
          hours: true, shifts: true, roles: true, rest: true, overtime: true, hourly: true, shiftLength: true, pattern: true,
          long: true, rest8: true, streak: true, weekHours: true,
          projection: true, goal: true, record: true, goalShifts: true, payslipGap: true, travel: true,
          timer: true, plannedPast: true, idle: true, suspicious: true, payslipDue: true, backup: true, upcoming: true, weekly: true, confirmDone: true,
          recuperation: true, birthday: true, minwage: true, youth: true,
          away: true, // "forgot to log a shift?" after some days without opening the app (app/phone-notes.js)
          daily: true, // one useful message a day, on the days nothing else comes (core/noteplan.js daily)
        },
        longShiftHours: 12, minRestHours: 8, streakDays: 6, weekHoursMax: 50,
        awayDays: 3, timerHours: 12, idleDays: 7, suspiciousHours: 20, backupDays: 30, upcomingMin: 60,
        weeklyDay: 6, weeklyHour: 21,
        dailyHour: 19, // the daily message's hour (the morning before a rest day, the evening after one)
        remindPlanned: false, // a reminder before a planned shift: off unless switched on (few notifications)
        runNote: false, // a notification that stays while a shift runs, with an end button (app/run-note.js): off unless switched on
        // the reminders around a planned shift, all the user's to choose: minutes before (any number of them), the
        // evening before at a set hour, a question after it ends (did you work it? so the pay comes in), and how
        // the notification behaves (stays until closed, silent)
        reminders: { before: [60], eveOn: false, eve: '20:00', confirmAfter: 30, sticky: false, silent: false },
        push: true,
      },
      // --- appearance ---
      theme: 'system', accent: 'midnight', fontScale: 1, font: 'rubik', skin: '', plusKey: '', refCode: '', wpShare: {},
      withTravel: true, // the amount next to a shift includes its travel pay (a switch over the shift lists)
      hideMoney: false, // privacy: amounts blurred on screen (the eye on the pay card shows them)
      holidayLooks: true, // the holiday looks (holiday.js): a drawing, a greeting and a sticker on holidays, grey on memorial days
      quickActions: false, // the quick actions on the opening (views-quick.js): off, the app opens on the home screen (the user, 11 Nov 2026)
      lb: { on: false, n: '', e: '', bg: '' }, // the games' champions table: joined, nickname, emoji, background (Plus)
      fx: { effects: true, sound: true, haptic: true, music: true }, // tap pulse / confetti, click sounds, vibration, music in the games
      // --- security ---
      lock: { enabled: false, hash: null, salt: null, timeoutMin: 1 },
      // --- AI ---
      ai: { apiKey: '', model: 'claude-opus-5-5' },
      // --- backup ---
      backup: { autoEvery: 'weekly', lastBackup: null, lastAuto: null },
      onboarded: false,
      demo: false,
    };
  }

  /* Every yearly legal number (brackets, point, travel cap, minimum wage, National Insurance, recuperation) lives in
   * Engine.LAW_YEARS; tests/law.test.js guards it. */
  root.Defaults = { ROLE_COLORS, defaultEmployer, defaultRoles, defaultSettings };
})(typeof window !== 'undefined' ? window : globalThis);
