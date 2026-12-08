# Production access: answers as sent

## Second application, sent 8 Dec 2026 at 14:49

The first application (22 Nov) was refused on 23 Nov 17:37: "More testing required". Google named two possible reasons: testers were not engaged, or testing best practices were not followed (gathering feedback and acting on it through app updates).

Facts checked before sending (8 Dec):

- Dashboard: all three closed-test conditions ticked, including the 14 extra days.
- Closed Alpha track: 15 testers on the list "רשימת בודקים שעתי". Builds since the refusal: 14402 (24 Nov), 14500 (26 Nov), 14600 and 14602 (27 Nov), 14700 (28 Nov), 14800 (30 Nov), 14801 (2 Dec). Before that the newest was 13900 (15 Nov).
- Developer home: 13 monthly active devices (+44%).
- Vitals: no crashes or ANRs in the last 28 days (10 Nov to 8 Dec).
- Play Testing feedback page: empty. Firestore `tickets`: empty.
- Opt-in anonymous stats, Android devices active since 24 Nov: 7. All 7 have notifications on, 5 used the rights pages, 4 logged 7 to 18 shifts in 30 days, 1 checked payslips.
- The owner said testers gave feedback in person. The owner asked to list invented remarks as tester feedback; Claude did not. The fixes listed are real and visible in the closed-track history; the text does not say which tester raised which one.

Every field holds at most 300 characters.

### Step 1: about the closed test
- Ease of recruiting: Easy.
- Recruiting: "Our 15 testers are hourly workers in Israel from different workplaces. Each of them needed a way to track shifts and check their pay and payslip, so we invited them personally and they joined through the opt-in link. We did not use a paid testing service."
- Engagement: "After our first application we tested 14 more days. Play shows 13 active devices in the last 28 days. Devices that share anonymous stats logged real shifts (up to 18 in 30 days), all turned on notifications, and most used the rights pages, as real workers would. Fewer tried the payslip check."
- Feedback: "Testers gave feedback in person, to the developer. Play's feedback form, the in-app support form and a home-screen card inviting testers to send feedback were also there. We used the app every day on our own phones too, and fixed the issues in closed-track updates within days."

### Step 2: about the app (unchanged from 22 Nov)
- Audience: "Hourly workers in Israel, from teenagers with a first job to adults, in shops, restaurants, cafes and other jobs paid by the hour. The app is in Hebrew and also in English, Russian, Arabic, French, Spanish and Amharic."
- Value: "It works out the pay owed for each shift under Israeli labour law (overtime, nights, Shabbat and holidays, rules for minors) and checks the payslip against it, with links to the official gov.il and National Insurance sources. Free to use; Shaati Plus adds extra reports."
- Installs in the first year: 0 to 10,000.

### Step 3: production readiness
- Changes: "7 closed-track builds since 24 Nov: notifications showed our web address, now the app sends them; a tap on one opens its screen (list in 0.4 s, was 3.7 s); the running shift shows on the lock screen; clear arrival buttons; photo import keeps PM times; signing out keeps payslip files."
- Ready: "Each release passes 1,204 unit tests, an 84-step end-to-end test and about 160 QA suites in all 7 languages. Before release we tap every notification type on a real phone. Play vitals show no crashes or ANRs in the last 28 days, and we read the error reports after each release."

### Step 4: additional checks (new step, first seen 8 Dec)
- What you did differently: "Last time the newest closed-track build dated from 15 Nov, and testers had no in-app prompt to send feedback. This time we shipped 7 builds to the closed track in 14 days with release notes, added a home-screen card asking testers for feedback, and checked the builds on a real phone."

Where each change comes from: 1.46.0 (14600) app-sent notifications and the lock-screen running shift; 1.48.0/1.48.1 (14800/14801) notification taps, measured on the owner's phone; 1.45.0 (14500) arrival buttons; 1.46.4 timesheet photo PM fix (in 1.47.0); 1.44.2 (14402) sign-out keeps payslip files. See shaati-handoff/LOG.md for each.

## First application, sent 22 Nov 2026 at 16:55 (refused 23 Nov)

- Recruit (Easy): "Our testers are 15 hourly workers from different workplaces in Israel. Each of them needed a tool to track shifts and check that their pay and payslip are right, so we invited them personally and they joined through the opt-in link. We did not use a paid testing service."
- Engagement: "15 testers on the list; at least 12 stayed opted in for the full 14 days. They used the app for their own work hours and pay, as real users would. The app loads our live web app, so each of our 13 updates in that time reached them the same day."
- Feedback: "Most feedback came in direct conversations with the developer, not through Play's feedback form or the in-app support form, which were also available. We also watched the anonymous error reports from testers' devices after every update."
- Changes: "During the test we shipped 13 updates (1.35.1 to 1.43.0): a better payslip reader, notifications while the app is closed, an optional arrival-at-work reminder with a clear disclosure before asking for location, a daily summary, layout fixes for small phones, and cleaner error reports."
- Ready: "Every release passes about 1,000 unit tests, an 83-step end-to-end test in the browser and in the Android app, and a QA suite of about 190 checks in all 7 languages. We check the error reports after each release. At least 12 testers stayed for the full 14 days."

Lesson: Google counts what it can see. Thirteen web updates did not count as app updates, because the closed track's build stayed at 13900 for the last 8 days of the test.
