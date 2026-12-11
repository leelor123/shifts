package io.github.leelor123.shifts;

import android.app.Activity;
import android.os.Bundle;

/**
 * The page's own wake (src/app/widgets.js): its numbers went unanswered right after a tap of the user's (Android had
 * ended this app's process, and the message channel with it), so it opens shaati-link://wake. Chrome opens an app's
 * screen only from a tap, as for sign-in (SignInActivity). This screen never shows (Theme.NoDisplay, closed in
 * onCreate, in the app's own task over the page): starting it starts the app's process, which attaches to the page's
 * session again and asks for a new channel (WidgetLink.wake). Nothing comes in with it, so any page or app that opens
 * it gets only that.
 */
public class WakeActivity extends Activity {
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WidgetLink.wake(this, true);
        finish();
        overridePendingTransition(0, 0);
    }
}
