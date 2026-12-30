package app.paintmatcher;

import android.graphics.Color;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(ThemePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Until the page is there, show the background of the window behind it, which has the right theme.
<<<<<<< HEAD
        getBridge().getWebView().setBackgroundColor(Color.TRANSPARENT);
=======
        // Without a working WebView there is no bridge, and Capacitor shows a message instead.
        if (getBridge() != null) getBridge().getWebView().setBackgroundColor(Color.TRANSPARENT);
>>>>>>> fix/theme-review
    }
}
