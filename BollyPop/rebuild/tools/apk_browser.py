"""Exercise the APK's embedded web game in Chromium at the WebView storage origin."""

import os
import shutil
from pathlib import Path
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright
from interactions import other_topics, touch_round

ROOT = Path(__file__).resolve().parents[1]
APK = ROOT / ".local" / "Mania-Match-playtest.apk"
GAME_URL = "https://mania-match.invalid/"


def check():
    with ZipFile(APK) as archive:
        html = archive.read("assets/Mania-Match.html")

    unexpected_requests = []
    page_errors = []
    served = []

    def route_request(route):
        request = route.request
        if (
            request.url == GAME_URL
            and request.method == "GET"
            and request.is_navigation_request()
            and request.frame.parent_frame is None
        ):
            served.append(request.url)
            route.fulfill(body=html, content_type="text/html; charset=utf-8")
        else:
            unexpected_requests.append(f"{request.method} {request.url}")
            route.abort()

    with sync_playwright() as playwright:
        executable = os.getenv("BROWSER_PATH") or shutil.which("chromium") or shutil.which("google-chrome")
        browser = playwright.chromium.launch(executable_path=executable)
        context = browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=2,
            is_mobile=True,
            has_touch=True,
            reduced_motion="reduce",
            service_workers="block",
        )
        context.route("**/*", route_request)
        context.on("page", lambda page: page.on("pageerror", lambda error: page_errors.append(str(error))))
        context.add_init_script("""
            window.blockedRequests = [];
            document.addEventListener('securitypolicyviolation', event => {
                window.blockedRequests.push(event.violatedDirective + ': ' + event.blockedURI);
            });
        """)

        page = context.new_page()
        page.goto(GAME_URL)
        expect(page.locator(".match-grid > button")).to_have_count(25)
        assert page.evaluate("location.origin") == GAME_URL.rstrip("/")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        touch_round(page)
        other_topics(page)
        expect(page.locator('#sound-toggle')).to_have_attribute('aria-pressed', 'true')
        page.locator("#sound-toggle").tap()
        expect(page.locator("#sound-toggle")).to_have_attribute("aria-pressed", "false")
        blocked_requests = page.evaluate("window.blockedRequests")
        page.close()

        restored = context.new_page()
        restored.goto(GAME_URL)
        expect(restored.locator("#match-title")).to_have_text("Bollywood")
        expect(restored.locator("[data-match-level]")).to_have_text("Level 2")
        expect(restored.locator("#sound-toggle")).to_have_attribute("aria-pressed", "false")
        restored.locator('#journey').tap()
        restored.locator('[data-journey-level="1"]').tap()
        expect(restored.locator(".match-result-stars")).to_have_attribute("aria-label", "3 of 3 stars")
        expect(restored.locator(".match-result")).to_be_visible()
        restored.locator('[data-round-trivia]').tap()
        trivia = restored.locator('dialog#trivia[open]')
        expect(trivia.locator('li')).to_have_count(13)
        expect(trivia).to_contain_text('Chak De! India')
        assert not restored.evaluate("Object.keys(localStorage).some(k=>k.startsWith('mania-match.pending-result.'))")
        blocked_requests.extend(restored.evaluate("window.blockedRequests"))
        context.close()
        browser.close()

    assert served == [GAME_URL, GAME_URL], served
    assert not unexpected_requests, unexpected_requests
    assert not blocked_requests, blocked_requests
    assert not page_errors, page_errors
    print("APK asset passed in Chromium. Moves into gaps, blasts, saved trivia, full victory, all topics and zero external requests.")


if __name__ == "__main__":
    check()
