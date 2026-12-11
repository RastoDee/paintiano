package app.paintiano;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private boolean pfRestored = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        pfRestored = savedInstanceState != null;   // brought back by the system: the link was opened already
        registerPlugin(PfNativePlugin.class);   // the share sheet with "Save to gallery" (the WebView has no navigator.share), and leave()
        super.onCreate(savedInstanceState);
        // Back goes one step back inside the app (the web app hears 'pfback'); only from its first screen it leaves (PfNative.leave)
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (bridge != null) bridge.triggerWindowJSEvent("pfback");
                else moveTaskToBack(true);
            }
        });
    }

    // A paintiano.app/play link (a painting, a Spolu invitation) opens the same address in the app: the page reads it from the query.
    // BridgeActivity calls this with the starting intent too (in load()), so a cold start by a link lands on it as well.
    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (pfRestored) { pfRestored = false; return; }
        pfOpen(intent);
    }

    private void pfOpen(Intent intent) {
        if (bridge == null || intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) return;
        Uri u = intent.getData();
        if (u == null || !"paintiano.app".equalsIgnoreCase(u.getHost()) || u.getPath() == null || !u.getPath().startsWith("/play")) return;
        String q = u.getEncodedQuery();
        if (q == null || q.isEmpty()) return;
        final String url = bridge.getLocalUrl() + "/?" + q;
        bridge.getWebView().post(() -> bridge.getWebView().loadUrl(url));
    }
}
