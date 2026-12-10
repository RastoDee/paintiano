package app.paintiano;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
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
}
