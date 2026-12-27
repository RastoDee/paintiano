package app.paintiano;

import android.content.Context;
import android.content.pm.PackageManager;
import android.media.midi.MidiDevice;
import android.media.midi.MidiDeviceInfo;
import android.media.midi.MidiManager;
import android.media.midi.MidiOutputPort;
import android.media.midi.MidiReceiver;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;

// The keys of a MIDI keyboard (a digital piano by USB) for the page's Mic, as PfMidiIn on the iPhone.
// start(): the page gets window.__pfMidi([bytes…]) as they are played, and window.__pfMidi([]) when an instrument is unplugged. stop().
@CapacitorPlugin(name = "PfMidiIn")
public class PfMidiInPlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Map<Integer, MidiDevice> open = new HashMap<>();   // on the main thread only
    private MidiManager midi;
    private boolean on = false;

    private final MidiManager.DeviceCallback changes = new MidiManager.DeviceCallback() {
        @Override
        public void onDeviceAdded(MidiDeviceInfo info) { link(info); }

        @Override
        public void onDeviceRemoved(MidiDeviceInfo info) {
            MidiDevice d = open.remove(info.getId());
            if (d == null) return;
            close(d);
            tell("");
        }
    };

    @PluginMethod
    public void start(PluginCall call) {
        main.post(() -> {
            if (!on && getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_MIDI)) {
                midi = (MidiManager) getContext().getSystemService(Context.MIDI_SERVICE);
                if (midi != null) {
                    on = true;
                    midi.registerDeviceCallback(changes, main);
                    for (MidiDeviceInfo i : midi.getDevices()) link(i);
                }
            }
            call.resolve();
        });
    }

    @PluginMethod
    public void stop(PluginCall call) {
        main.post(() -> { letGo(); call.resolve(); });
    }

    @Override
    protected void handleOnDestroy() { letGo(); }

    private void letGo() {
        if (!on) return;
        on = false;
        midi.unregisterDeviceCallback(changes);
        for (MidiDevice d : open.values()) close(d);
        open.clear();
    }

    private static void close(MidiDevice d) { try { d.close(); } catch (IOException ignored) { } }

    private void link(MidiDeviceInfo info) {
        if (!on || info.getOutputPortCount() == 0 || open.containsKey(info.getId())) return;
        midi.openDevice(info, d -> {
            if (d == null) return;
            if (!on || open.containsKey(info.getId())) { close(d); return; }
            open.put(info.getId(), d);
            for (int p = 0; p < info.getOutputPortCount(); p++) {
                MidiOutputPort out = d.openOutputPort(p);
                if (out == null) continue;
                out.connect(new MidiReceiver() {
                    @Override
                    public void onSend(byte[] msg, int offset, int count, long timestamp) {
                        StringBuilder b = new StringBuilder();
                        boolean more = false;   // more than the clock
                        for (int i = 0; i < count; i++) {
                            int v = msg[offset + i] & 0xFF;
                            if (v < 0xF8) more = true;
                            if (i > 0) b.append(',');
                            b.append(v);
                        }
                        if (more) main.post(() -> tell(b.toString()));
                    }
                });
            }
        }, main);
    }

    private void tell(String bytes) {
        if (on && bridge != null) bridge.getWebView().evaluateJavascript("window.__pfMidi&&window.__pfMidi([" + bytes + "])", null);
    }
}
