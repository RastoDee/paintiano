package app.paintiano;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(PfSharePlugin.class);   // the share sheet and "Save to gallery" (the WebView has no navigator.share)
        super.onCreate(savedInstanceState);
    }
}
