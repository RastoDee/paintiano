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
        registerPlugin(PfMidiInPlugin.class);   // a MIDI keyboard for the Mic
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
        // a link that came from WhatsApp (Android tells the app who opened it): Spolu's "Send back" then goes straight to WhatsApp (12 Dec 2026)
        String src = null;
        try { Uri r = getReferrer(); String h = r == null ? null : r.getHost();
              if ("com.whatsapp".equals(h)) src = "wa"; else if ("com.whatsapp.w4b".equals(h)) src = "wab"; } catch (Exception ignored) { }
        final String url = bridge.getLocalUrl() + "/?" + q + (src != null ? "&pfsrc=" + src : "");
        bridge.getWebView().post(() -> bridge.getWebView().loadUrl(url));
    }
}
