package io.github.leelor123.shifts;

import android.app.Activity;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;

import androidx.browser.customtabs.CustomTabsCallback;
import androidx.browser.customtabs.CustomTabsClient;
import androidx.browser.customtabs.CustomTabsService;
import androidx.browser.customtabs.CustomTabsServiceConnection;
import androidx.browser.customtabs.CustomTabsSession;

/**
 * The message channel between the open page and this app (src/app/widgets.js): the widgets' numbers and the running
 * shift come through it, and the starts and ends tapped on a widget, the notifications' list, sign-in, a notification's
 * target, the rating ask and the workplace status.
 *
 * The page's tab lives in Chrome, and this app talks to it only through a Chrome session whose callback lives in this
 * app's process. Android ends that process whenever it likes: the opening screen (LauncherActivity) finishes right
 * after Chrome opens, so nothing of the app is on screen. With the process gone, Chrome kept the page's end of the
 * channel, the page kept sending, and nothing arrived (the user, 11 Dec 2026: a shift started or ended in the app did
 * not show on the widget). Coming back from the recent apps, or from the icon, opens no opening screen, so nothing
 * asked for a channel again.
 *
 * Chrome keeps a session that has an id for the app to come back to (ClientManager.cleanupSession: "Leave session
 * parameters, so client might update callback later"). The opening screen keeps the id here (adopt); whatever wakes
 * the app later (a widget, the tile, an alarm, the page's own wake when its numbers go unanswered: WakeActivity) attaches
 * to the same session again (CustomTabsClient.newSession with the id: "creates a new session or updates a callback
 * for the existing session") and asks for a new channel; the page takes the new port and sends its numbers.
 *
 * Every snapshot the page sends is answered with "shaati:got": a page that hears nothing knows the link is gone
 * (src/app/widgets.js). Guards: tests/widget-link.test.js.
 */
final class WidgetLink {
    static final Uri ORIGIN = Uri.parse("https://leelor123.github.io");
    /** The suggestion at work (WorkGeo): the build without it (tools/android.js, SHAATI_GEOFENCE=0) sets this false. */
    static final boolean GEO = true;
    private static final String TAG = "ShaatiWidgets";
    private static final String PREFS = "shaati.link", BROWSER = "browser", ID = "session";
    private static final Handler MAIN = new Handler(Looper.getMainLooper());

    /** The session of the launcher that opened the app in this process (it keeps it in its own field). */
    interface Source { CustomTabsSession get(); }

    private static volatile Source sLauncher;
    private static volatile CustomTabsSession sOwn; // attached again by this process
    private static CustomTabsServiceConnection sConn; // (main thread only, as the two below)
    private static boolean sAttaching;
    private static boolean sRequested;
    private static volatile boolean sChannelUp;

    private WidgetLink() {}

    /** The launcher opened the app: its session is the one, and its browser and id are kept for a later process. */
    static void adopt(Context c, String browser, int id, Source launcher) {
        SharedPreferences.Editor e = c.getApplicationContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        if (browser != null) e.putString(BROWSER, browser).putInt(ID, id);
        else e.remove(BROWSER).remove(ID); // (no Chrome: its session is the browser helper's own, unknown here)
        e.apply();
        sLauncher = launcher;
        drop(c);
    }

    /** The session that reaches the page now: the launcher's, else the one attached again; null when there is none. */
    static CustomTabsSession session() {
        Source l = sLauncher;
        CustomTabsSession s = l == null ? null : l.get();
        return s != null ? s : sOwn;
    }

    /** Sends a message to the page; true when Chrome took it. */
    static boolean post(String message) {
        CustomTabsSession s = session();
        try {
            return s != null && s.postMessage(message, null) == CustomTabsService.RESULT_SUCCESS;
        } catch (RuntimeException e) {
            return false;
        }
    }

    /**
     * Something of the app ran. A process with no session to the page (Android ended the one that opened the app)
     * attaches to the page's session again; a process the launcher opened the app in never does (its session is the
     * page's). force (the page itself asked, WakeActivity): a new channel also when this process has a session.
     */
    static void wake(Context c, final boolean force) {
        final Context app = c.getApplicationContext();
        MAIN.post(() -> {
            if (sLauncher != null || sOwn != null || sAttaching) {
                if (force && session() != null) { sRequested = false; request(0); }
                return;
            }
            attach(app);
        });
    }

    private static void attach(final Context app) {
        SharedPreferences p = app.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        final String browser = p.getString(BROWSER, null);
        if (browser == null || !p.contains(ID)) return; // never opened since this version: the next opening sets it
        final int id = p.getInt(ID, 0);
        CustomTabsServiceConnection conn = new CustomTabsServiceConnection() {
            @Override
            public void onCustomTabsServiceConnected(ComponentName name, CustomTabsClient client) {
                if (sConn != this) return; // the launcher opened the app meanwhile: its session is the one
                sAttaching = false;
                try {
                    client.warmup(0); // (Chrome opens no channel before some app warmed it up)
                    sOwn = client.newSession(callback(app, null, null), id);
                } catch (RuntimeException e) {
                    sOwn = null;
                }
                Log.i(TAG, "attached again: " + (sOwn != null));
                if (sOwn != null) { sRequested = false; request(0); }
            }

            @Override
            public void onServiceDisconnected(ComponentName name) {
                // Chrome itself ended, and the page with it: the next opening starts all over
                if (sConn != this) return;
                sOwn = null;
                sChannelUp = false;
            }
        };
        boolean bound;
        try {
            bound = CustomTabsClient.bindCustomTabsService(app, browser, conn);
        } catch (RuntimeException e) {
            bound = false;
        }
        Log.i(TAG, "attach to " + browser + ": " + bound);
        if (!bound) return;
        sConn = conn;
        sAttaching = true;
    }

    private static void drop(Context c) {
        CustomTabsServiceConnection conn = sConn;
        sConn = null;
        sOwn = null;
        sAttaching = false;
        if (conn == null) return;
        try {
            c.getApplicationContext().unbindService(conn);
        } catch (RuntimeException e) {
            // never bound: nothing to undo
        }
    }

    /** Asks Chrome for the channel (main thread); Chrome may still be warming up, so a refusal is tried again a few times. */
    private static void request(final int attempt) {
        if (sRequested) return;
        CustomTabsSession s = session();
        boolean ok = false;
        try {
            ok = s != null && s.requestPostMessageChannel(ORIGIN, ORIGIN, new Bundle());
        } catch (RuntimeException e) {
            ok = false;
        }
        sRequested = ok;
        Log.i(TAG, "channel request " + attempt + ": session " + (s != null) + ", accepted " + ok);
        if (!ok && s != null && attempt < 4) MAIN.postDelayed(() -> request(attempt + 1), 1500);
    }

    /** The starts and ends tapped on a widget, to the page (which saves them as shifts); nothing when there are none. */
    static void sendTaps(Context c) {
        String taps = WidgetData.tapsMessage(c.getApplicationContext());
        if (taps == null) return;
        Log.i(TAG, "taps sent: " + post(taps));
    }

    /**
     * The session's callback, for the launcher (inner: the browser helper's own, passed on unchanged; activity: the
     * launcher, for Google Play's rating window) and for a process that attached again (both null).
     */
    static CustomTabsCallback callback(final Context app, final CustomTabsCallback inner, final Activity activity) {
        return new CustomTabsCallback() {
            @Override
            public void onNavigationEvent(int navigationEvent, Bundle extras) {
                if (inner != null) inner.onNavigationEvent(navigationEvent, extras);
                // every page that finishes loading gets its own channel: Chrome ends a channel when the page changes
                // (the first open moves to the chosen language's page right after loading), and the page can't ask
                if (navigationEvent == NAVIGATION_FINISHED) MAIN.post(() -> { sChannelUp = false; sRequested = false; request(0); });
                // back to the front with no channel (asked for while the app was out of sight, and refused): ask now
                if (navigationEvent == TAB_SHOWN && !sChannelUp) MAIN.post(() -> { sRequested = false; request(0); });
            }

            @Override
            public void extraCallback(String callbackName, Bundle args) {
                if (inner != null) inner.extraCallback(callbackName, args);
            }

            @Override
            public Bundle extraCallbackWithResult(String callbackName, Bundle args) {
                return inner != null ? inner.extraCallbackWithResult(callbackName, args) : null;
            }

            @Override
            public void onRelationshipValidationResult(int relation, Uri origin, boolean result, Bundle extras) {
                if (inner != null) inner.onRelationshipValidationResult(relation, origin, result, extras);
            }

            @Override
            public void onMessageChannelReady(Bundle extras) {
                if (inner != null) inner.onMessageChannelReady(extras);
                sChannelUp = true;
                CustomTabsSession s = session();
                int sent = s == null ? -1 : s.postMessage("shaati:widgets", null);
                Log.i(TAG, "channel ready; hello sent: " + sent);
                if (s == null) return;
                // Google sign-in in Android's own account picker (SignInActivity): said right after the widgets' hello,
                // so a page that hears another hello first knows it is in an app without it (src/app/native-signin.js)
                s.postMessage("shaati:signin", null);
                // this app answers every snapshot ("shaati:got"), and the page can wake it when none comes (WakeActivity)
                s.postMessage("shaati:ack", null);
                // What goes to the page later (sign-in, a notification's target, the workplace status) goes over the
                // session that reaches the page then, never through the launcher: it finishes itself right after Chrome
                // opens (seen on the phone, 30 Nov 2026: a guard on its end turned every tap on a notification into a new
                // start and a page that loads again). A message the page no longer takes comes back refused, and then
                // the caller does what it did before.
                SignInActivity.sink = (m) -> MAIN.post(() -> post(m));
                // a tap on a notification (or a widget) while the page is open: its target goes to the page here, and the
                // page opens it without loading again (NoteOpen; src/app/widgets.js, App.openTarget). Not taken (the
                // channel gone, the page loading again): NoteOpen opens the app at that address, as before
                NoteOpen.sink = (url) -> post("shaati:open " + url);
                // this app shows the notifications itself, at their time, also while closed (NoteCenter): the page
                // sends it the list of the coming days and the ones of now (src/app/phone-notes.js)
                s.postMessage("shaati:notes", null);
                // and the running shift as its own live notification (RunningNote, from 1.46): the page sends its words
                // with the widgets' snapshot; an app before it never says this, and the page keeps the browser's one
                s.postMessage("shaati:run", null);
                // this app can ask for Google Play's In-App Review (PlayReview): the page asks right after a good moment
                s.postMessage("shaati:review", null);
                if (GEO) {
                    // this app can suggest a shift at the workplace (WorkGeo): the page offers it in Settings
                    s.postMessage("shaati:geo", null);
                    // and its later answers: Google Play services may refuse the circle after the status went out
                    // (Location Accuracy off), and the page shows it as needing attention, not as on
                    WorkGeo.sink = (st) -> MAIN.post(() -> post(st));
                }
                sendTaps(app);
            }

            @Override
            public void onPostMessage(String message, Bundle extras) {
                if (inner != null) inner.onPostMessage(message, extras);
                // back to the front, the page asks for the starts and ends tapped on a widget meanwhile
                if ("ask".equals(message)) { sendTaps(app); return; }
                // the page back to the front checks the link before a tap needs it (src/app/widgets.js)
                if ("shaati:ping".equals(message)) { post("shaati:got"); return; }
                if (NoteCenter.isNotes(message)) { NoteCenter.receive(app, message); return; }
                // Google's review window (src/app/review.js), started on the main thread from the launcher; a process
                // that attached again has none to show it over, and the page shows its own card
                if ("shaati:review".equals(message)) { MAIN.post(() -> PlayReview.ask(activity, session())); return; }
                // Google sign-in: the page's ask, the one nonce SignInActivity may go on with
                if (SignInActivity.isSignIn(message)) { SignInActivity.expect(message); return; }
                // the suggestion at work: the page asks for its status or turns it off; the answer never holds the spot
                if (WorkGeo.isGeo(message)) {
                    String geo = WorkGeo.receive(app, message);
                    if (geo != null) post(geo);
                    return;
                }
                Log.i(TAG, "numbers received (" + (message == null ? 0 : message.length()) + " chars)");
                WidgetData.save(app, message);
                post("shaati:got");
            }
        };
    }
}
