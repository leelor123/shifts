package io.github.leelor123.shifts;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;

/**
 * Where a tap on one of Shaati's notifications (or a widget, the tile) goes first: its target is an address of the app
 * (?action=arrive, ?action=note&…, ?action=running…; NoteCenter.open, ShaatiWidget.open).
 *
 * The app open behind it (its page alive, its message channel up): the address goes to the page over the channel
 * (LauncherActivity hands it on as "shaati:open <address>", src/app/widgets.js → App.openTarget) and this closes at
 * once, so the app that was there comes back as it was and opens the target itself. Starting the launcher instead made
 * Chrome load the page again with the address: the opening show again, a second open of the app.
 *
 * The app closed (or its page gone): the launcher opens the app at that address, as before (app.js reads it at once).
 *
 * See-through (SignInTheme), not kept (noHistory), not open to other apps (exported false): it never shows a frame of
 * its own. Guard: tests/note-targets.test.js.
 */
public class NoteOpen extends Activity {
    /** The open page (LauncherActivity, while its channel is up): true when the page took the address. */
    interface Sink { boolean open(String url); }

    static volatile Sink sink;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        Uri u = getIntent() == null ? null : getIntent().getData();
        Sink s = sink;
        // over the app's own task (the page under it): hand the address over and step aside
        boolean handed = false;
        if (u != null && s != null && !isTaskRoot()) {
            try {
                handed = s.open(u.toString());
            } catch (RuntimeException e) {
                handed = false;
            }
        }
        if (!handed) {
            Intent i = new Intent(Intent.ACTION_VIEW, u, this, LauncherActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(i);
        }
        finish();
        overridePendingTransition(0, 0);
    }
}
