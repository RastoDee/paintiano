package app.paintiano;

import android.app.Activity;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.widget.Toast;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.io.OutputStream;

// "Save to gallery" in the share sheet (PfNativePlugin): the file goes to Pictures / Movies / Music / Download, each in a Paintiano
// folder, through MediaStore (Android 10 and later: no permission needed). No screen of its own: a short note and back to the app.
public class PfSaveActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        String tok = getIntent().getStringExtra("tok"), mime = getIntent().getStringExtra("mime"), saved = getIntent().getStringExtra("saved");
        String path = tok == null ? null : PfNativePlugin.SAVE_TOKENS.get(tok);
        boolean ok = false;
        if (path != null && mime != null && android.os.Build.VERSION.SDK_INT >= 29) {
            File f = new File(path);
            try {
                Uri coll; String rel;
                if (mime.startsWith("image/")) { coll = MediaStore.Images.Media.EXTERNAL_CONTENT_URI; rel = Environment.DIRECTORY_PICTURES; }
                else if (mime.startsWith("video/")) { coll = MediaStore.Video.Media.EXTERNAL_CONTENT_URI; rel = Environment.DIRECTORY_MOVIES; }
                else if (mime.startsWith("audio/")) { coll = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI; rel = Environment.DIRECTORY_MUSIC; }
                else { coll = MediaStore.Downloads.EXTERNAL_CONTENT_URI; rel = Environment.DIRECTORY_DOWNLOADS; }
                ContentResolver cr = getContentResolver();
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, f.getName());
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, rel + "/Paintiano");
                v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                Uri out = cr.insert(coll, v);
                if (out != null) {
                    try (InputStream in = new FileInputStream(f); OutputStream os = cr.openOutputStream(out)) {
                        byte[] buf = new byte[65536]; int n; while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
                    }
                    v.clear(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); cr.update(out, v, null, null);
                    ok = true;
                }
            } catch (Exception e) { ok = false; }
        }
        Toast.makeText(getApplicationContext(), ok ? (saved == null ? "✓" : saved) : "✕", Toast.LENGTH_SHORT).show();
        finish();
    }
}
