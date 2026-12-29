package app.paintmatcher;

import android.app.UiModeManager;
import android.os.Build;
import androidx.appcompat.app.AppCompatDelegate;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Gives the app the theme chosen on the settings page (see src/lib/native.js). */
@CapacitorPlugin(name = "Theme")
public class ThemePlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        String theme = call.getString("theme", "system");
        getActivity().runOnUiThread(() -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                // Android remembers this one, and uses it for the screen shown while the app opens.
                getContext().getSystemService(UiModeManager.class).setApplicationNightMode(switch (theme) {
                    case "light" -> UiModeManager.MODE_NIGHT_NO;
                    case "dark" -> UiModeManager.MODE_NIGHT_YES;
                    default -> UiModeManager.MODE_NIGHT_AUTO;
                });
            } else {
                AppCompatDelegate.setDefaultNightMode(switch (theme) {
                    case "light" -> AppCompatDelegate.MODE_NIGHT_NO;
                    case "dark" -> AppCompatDelegate.MODE_NIGHT_YES;
                    default -> AppCompatDelegate.MODE_NIGHT_FOLLOW_SYSTEM;
                });
            }
            call.resolve();
        });
    }
}
