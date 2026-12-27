package app.paintiano;

import android.content.ClipData;
import android.content.Context;
import android.content.Intent;
import android.content.pm.LabeledIntent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.install.model.UpdateAvailability;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.model.AppUpdateType;
import java.io.File;
import java.io.FileOutputStream;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

// The system share sheet for the web app's files (a video, a Story picture, audio, a score), with "Save to gallery" as its first
// entry, as the iPhone's sheet has Save Video / Save Image. The file comes over the bridge in base64 pieces (open → chunk … → share)
// and is kept in the app's cache (cache/pfshare), which only this app and the target it is shared with can read.
@CapacitorPlugin(name = "PfNative")
public class PfNativePlugin extends Plugin {
    private final Map<String, File> files = new HashMap<>();

    static final Map<String, String> SAVE_TOKENS = new HashMap<>();   // PfSaveActivity saves only what this sheet offered

    private static String clean(String n) {
        String s = n == null ? "" : n.replaceAll("[^\\p{L}\\p{N}._ -]", "_").trim();
        if (s.isEmpty() || s.startsWith(".")) s = "paintiano" + s;
        return s.length() > 80 ? s.substring(s.length() - 80) : s;
    }

    // Android's Back with nothing left to go back to in the app (the quiet first screen): the app goes to the background, as Back does
    @PluginMethod
    public void leave(PluginCall call) {
        getActivity().runOnUiThread(() -> getActivity().moveTaskToBack(true));
        call.resolve();
    }

    // The screen does not go dark while the Mic listens (who plays does not touch the phone)
    @PluginMethod
    public void awake(PluginCall call) {
        final boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
        call.resolve();
    }

    // Text straight to one app (Spolu's "Send back" to WhatsApp, when the link came from there): its own chat list, no app picker.
    // Not installed any more: rejected, and the web app opens the share sheet instead
    @PluginMethod
    public void shareTo(PluginCall call) {
        String pkg = call.getString("pkg", ""), text = call.getString("text", "");
        if (!"com.whatsapp".equals(pkg) && !"com.whatsapp.w4b".equals(pkg)) { call.reject("pkg"); return; }
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("text/plain"); send.putExtra(Intent.EXTRA_TEXT, text); send.setPackage(pkg);
        send.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        try { getActivity().startActivity(send); call.resolve(); }
        catch (Exception e) { call.reject("no app: " + e.getMessage()); }
    }

    @PluginMethod
    public void open(PluginCall call) {
        File dir = new File(getContext().getCacheDir(), "pfshare");
        if (!dir.exists()) dir.mkdirs();
        File[] old = dir.listFiles();
        if (old != null) for (File o : old) if (System.currentTimeMillis() - o.lastModified() > 3600_000L) o.delete();
        File f = new File(dir, clean(call.getString("name", "paintiano.bin")));
        if (f.exists()) f.delete();
        String id = UUID.randomUUID().toString();
        files.put(id, f);
        JSObject r = new JSObject(); r.put("id", id); call.resolve(r);
    }

    @PluginMethod
    public void chunk(PluginCall call) {
        File f = files.get(call.getString("id", ""));
        if (f == null) { call.reject("no file"); return; }
        try (FileOutputStream o = new FileOutputStream(f, true)) {
            o.write(Base64.decode(call.getString("b64", ""), Base64.DEFAULT));
            call.resolve();
        } catch (Exception e) { call.reject("write: " + e.getMessage()); }
    }

    @PluginMethod
    public void share(PluginCall call) {
        Context ctx = getContext();
        String id = call.getString("id", null), mime = call.getString("mime", "application/octet-stream"), text = call.getString("text", null);
        File f = id == null ? null : files.remove(id);
        Intent send = new Intent(Intent.ACTION_SEND);
        Uri uri = null;
        if (f != null && f.exists()) {
            uri = FileProvider.getUriForFile(ctx, ctx.getPackageName() + ".fileprovider", f);
            send.setType(mime);
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.setClipData(ClipData.newRawUri("", uri));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        } else send.setType("text/plain");
        if (text != null && !text.isEmpty()) send.putExtra(Intent.EXTRA_TEXT, text);
        Intent chooser = Intent.createChooser(send, null);
        String saveLabel = call.getString("saveLabel", null);
        if (f != null && saveLabel != null && android.os.Build.VERSION.SDK_INT >= 29) {
            String tok = UUID.randomUUID().toString();
            SAVE_TOKENS.put(tok, f.getAbsolutePath());
            Intent save = new Intent(ctx, PfSaveActivity.class);
            save.putExtra("tok", tok); save.putExtra("mime", mime); save.putExtra("saved", call.getString("savedMsg", "✓"));
            chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[] { new LabeledIntent(save, ctx.getPackageName(), saveLabel, R.mipmap.ic_launcher) });
        }
        chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try { getActivity().startActivity(chooser); call.resolve(); } catch (Exception e) { call.reject("share: " + e.getMessage()); }
    }

    // Is a newer build of the app on Google Play for this phone? Play's own in-app update check: by build number (versionCode),
    // and only once the release has really reached this phone, so a new build of the same version is found too.
    @PluginMethod
    public void updateInfo(PluginCall call) {
        try {
            AppUpdateManagerFactory.create(getContext()).getAppUpdateInfo()
                .addOnSuccessListener(info -> {
                    JSObject r = new JSObject();
                    r.put("available", info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE);
                    r.put("vc", info.availableVersionCode());
                    try { r.put("own", (int) androidx.core.content.pm.PackageInfoCompat.getLongVersionCode(getContext().getPackageManager().getPackageInfo(getContext().getPackageName(), 0))); } catch (Exception e) { r.put("own", 0); }
                    call.resolve(r);
                })
                .addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage())));
        } catch (Exception e) { call.reject(String.valueOf(e.getMessage())); }
    }

    // The ↻ "New version" tapped: Google Play's own full-screen update (immediate), after which the app starts again by itself.
    // started=false when Play cannot do it here (then the web opens the store page instead).
    @PluginMethod
    public void startUpdate(PluginCall call) {
        try {
            com.google.android.play.core.appupdate.AppUpdateManager m = AppUpdateManagerFactory.create(getContext());
            m.getAppUpdateInfo()
                .addOnSuccessListener(info -> {
                    int a = info.updateAvailability();
                    boolean ok = (a == UpdateAvailability.UPDATE_AVAILABLE || a == UpdateAvailability.DEVELOPER_TRIGGERED_UPDATE_IN_PROGRESS)
                        && info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE);
                    JSObject r = new JSObject();
                    if (!ok || getActivity() == null) { r.put("started", false); call.resolve(r); return; }
                    try {
                        m.startUpdateFlow(info, getActivity(), AppUpdateOptions.defaultOptions(AppUpdateType.IMMEDIATE));
                        r.put("started", true);
                    } catch (Exception e) { r.put("started", false); }
                    call.resolve(r);
                })
                .addOnFailureListener(e -> { JSObject r = new JSObject(); r.put("started", false); call.resolve(r); });
        } catch (Exception e) { JSObject r = new JSObject(); r.put("started", false); call.resolve(r); }
    }
}
