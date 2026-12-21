package in.maniamatch.playtest;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.widget.Toast;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;

public final class MainActivity extends Activity {
    private static final String GAME_ASSET = "Mania-Match.html";
    private static final String GAME_ORIGIN = "https://mania-match.invalid/";
    private static final int BACKGROUND_COLOR = 0xffffdaea;

    private FrameLayout content;
    private WebView gameView;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        content = new FrameLayout(this);
        content.setBackgroundColor(BACKGROUND_COLOR);
        configureInsets(getWindow());
        setContentView(content);
        content.requestApplyInsets();
        loadGame();
    }

    private void configureInsets(Window window) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            window.setDecorFitsSystemWindows(false);
            window.setStatusBarColor(Color.TRANSPARENT);
            window.setNavigationBarColor(Color.TRANSPARENT);
            window.setNavigationBarContrastEnforced(false);
            content.setOnApplyWindowInsetsListener((view, insets) -> {
                Insets safe = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
    }

    private void loadGame() {
        final String html;
        try (InputStream input = getAssets().open(GAME_ASSET);
                ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            for (int read; (read = input.read(buffer)) != -1;) {
                output.write(buffer, 0, read);
            }
            html = new String(output.toByteArray(), StandardCharsets.UTF_8);
        } catch (IOException unavailable) {
            showUnavailable();
            return;
        }

        gameView = new WebView(this);
        gameView.setBackgroundColor(BACKGROUND_COLOR);
        gameView.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        WebSettings settings = gameView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setBlockNetworkLoads(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        gameView.setWebViewClient(new OfflineGameClient());
        content.addView(gameView, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        gameView.loadDataWithBaseURL(GAME_ORIGIN, html, "text/html", "UTF-8", null);
    }

    private void showUnavailable() {
        TextView error = new TextView(this);
        error.setText("The game couldn’t load. Reopen BollyPop to try again.");
        error.setTextColor(0xff561d47);
        error.setTextSize(16);
        error.setGravity(Gravity.CENTER);
        int space = (int) (24 * getResources().getDisplayMetrics().density);
        error.setPadding(space, space, space, space);
        content.addView(error, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (gameView != null) gameView.onResume();
    }

    @Override
    protected void onPause() {
        if (gameView != null) gameView.onPause();
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        removeGameView();
        super.onDestroy();
    }

    private void removeGameView() {
        if (gameView == null) return;
        content.removeView(gameView);
        gameView.destroy();
        gameView = null;
    }

    private final class OfflineGameClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            // A game link opens in the user's browser, never inside the offline WebView.
            Uri target = request.getUrl();
            String scheme = target.getScheme();
            if (request.isForMainFrame() && request.hasGesture() && !request.isRedirect()
                    && target.getHost() != null && target.getUserInfo() == null
                    && ("https".equals(scheme) || "http".equals(scheme))
                    && "/".equals(target.getPath()) && target.getQuery() == null
                    && "friends".equals(target.getFragment())) {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, target).addCategory(Intent.CATEGORY_BROWSABLE));
                } catch (ActivityNotFoundException exception) {
                    Toast.makeText(MainActivity.this, "Open the game link in a browser.", Toast.LENGTH_LONG).show();
                }
            }
            return true;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            if ("data".equals(url.getScheme())
                    || (request.isForMainFrame() && GAME_ORIGIN.equals(url.toString()))) {
                return null;
            }
            return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden",
                    Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view == gameView) {
                removeGameView();
                showUnavailable();
            }
            return true;
        }
    }
}
