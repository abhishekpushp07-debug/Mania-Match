package in.maniamatch.playtest;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import android.net.Uri;
import android.view.ViewGroup;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.TextView;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.Map;
import org.junit.After;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.shadow.api.Shadow;
import org.robolectric.shadows.ShadowWebView;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = {26, 35})
public class MainActivityTest {
    private static final String ORIGIN = "https://mania-match.invalid/";
    private ActivityController<MainActivity> activity;
    private ViewGroup content;
    private WebView game;
    private ShadowWebView shadow;

    @Before
    public void launch() {
        activity = Robolectric.buildActivity(MainActivity.class).setup();
        ViewGroup root = activity.get().findViewById(android.R.id.content);
        content = (ViewGroup) root.getChildAt(0);
        assertEquals(1, content.getChildCount());
        assertTrue("Expected the game instead of the error view", content.getChildAt(0) instanceof WebView);
        game = (WebView) content.getChildAt(0);
        shadow = Shadow.extract(game);
    }

    @Test
    public void matchesTheOfflineGameSurfaceAndUsesReadableSystemBars() {
        android.content.res.TypedArray bars = activity.get().obtainStyledAttributes(
                new int[]{android.R.attr.statusBarColor, android.R.attr.navigationBarColor});
        try {
            assertEquals(0xffffdaea, bars.getColor(0, 0));
            int navigation = android.os.Build.VERSION.SDK_INT >= 27 ? 0xffffdaea : 0xff561d47;
            assertEquals(navigation, bars.getColor(1, 0));
            assertEquals(0xffffdaea, ((android.graphics.drawable.ColorDrawable)
                    content.getBackground()).getColor());
        } finally {
            bars.recycle();
        }
    }

    @After
    public void close() {
        if (activity != null) activity.close();
    }

    @Test
    public void loadsPackagedDocumentWithOfflineSettings() throws IOException {
        ShadowWebView.LoadDataWithBaseURL page = shadow.getLastLoadDataWithBaseURL();
        assertNotNull(page);
        assertEquals(ORIGIN, page.baseUrl);
        assertEquals("text/html", page.mimeType);
        assertEquals("UTF-8", page.encoding);
        try (InputStream asset = activity.get().getAssets().open("Mania-Match.html")) {
            assertEquals(new String(asset.readAllBytes(), StandardCharsets.UTF_8), page.data);
        }
        WebSettings settings = game.getSettings();
        assertTrue(settings.getJavaScriptEnabled());
        assertTrue(settings.getDomStorageEnabled());
        assertTrue(settings.getBlockNetworkLoads());
        assertFalse(settings.getAllowFileAccess());
        assertFalse(settings.getAllowContentAccess());
        assertFalse(settings.getJavaScriptCanOpenWindowsAutomatically());
        assertFalse(settings.supportMultipleWindows());
        assertEquals(WebSettings.MIXED_CONTENT_NEVER_ALLOW, settings.getMixedContentMode());
    }

    @Test
    public void blocksExternalNavigationAndSubresources() {
        WebViewClient client = shadow.getWebViewClient();
        assertNotNull(client);
        assertNull(client.shouldInterceptRequest(game, request(ORIGIN, true)));
        assertNull(client.shouldInterceptRequest(game, request("data:text/plain,inline", false)));
        for (String url : new String[] {"https://example.invalid/", "file:///example", "content://example/item"}) {
            assertTrue(url, client.shouldOverrideUrlLoading(game, request(url, true)));
            WebResourceResponse blocked = client.shouldInterceptRequest(game, request(url, false));
            assertNotNull(url, blocked);
            assertEquals(url, 403, blocked.getStatusCode());
        }
        assertEquals(403, client.shouldInterceptRequest(game, request(ORIGIN, false)).getStatusCode());
    }

    @Test
    public void pausesAndDisposesTheWebViewWithTheActivity() {
        assertTrue(shadow.wasOnResumeCalled());
        activity.pause();
        assertTrue(shadow.wasOnPauseCalled());
        assertFalse(shadow.wasDestroyCalled());
        activity.stop().destroy();
        assertTrue(shadow.wasDestroyCalled());
        assertNull(game.getParent());
    }

    @Test
    public void rendererExitReplacesTheGameWithAnErrorMessage() {
        assertTrue(shadow.getWebViewClient().onRenderProcessGone(game, null));
        assertTrue(shadow.wasDestroyCalled());
        assertNull(game.getParent());
        assertEquals(1, content.getChildCount());
        assertTrue(content.getChildAt(0) instanceof TextView);
        assertTrue(((TextView) content.getChildAt(0)).getText().toString().contains("Reopen BollyPop"));
    }

    @Test
    public void onlyAnExplicitFriendsLinkCanOpenTheBrowser() {
        String link = "https://example.invalid/#friends";
        WebViewClient client = shadow.getWebViewClient();
        assertTrue(client.shouldOverrideUrlLoading(game, request(link, true)));
        assertTrue(client.shouldOverrideUrlLoading(game, request("file:///x#friends", true, true)));
        assertNull(org.robolectric.Shadows.shadowOf(activity.get()).getNextStartedActivity());
        assertTrue(client.shouldOverrideUrlLoading(game, request(link, true, true)));
        android.content.Intent intent = org.robolectric.Shadows.shadowOf(activity.get()).getNextStartedActivity();
        assertEquals(android.content.Intent.ACTION_VIEW, intent.getAction());
        assertEquals(link, intent.getDataString());
    }

    private static WebResourceRequest request(String url, boolean mainFrame) {
        return request(url, mainFrame, false);
    }

    private static WebResourceRequest request(String url, boolean mainFrame, boolean gesture) {
        return new WebResourceRequest() {
            @Override public Uri getUrl() { return Uri.parse(url); }
            @Override public boolean isForMainFrame() { return mainFrame; }
            @Override public boolean isRedirect() { return false; }
            @Override public boolean hasGesture() { return gesture; }
            @Override public String getMethod() { return "GET"; }
            @Override public Map<String, String> getRequestHeaders() { return Collections.emptyMap(); }
        };
    }
}
