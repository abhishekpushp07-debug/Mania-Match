"""Verify the esbuild export in Chromium. Run after tools/export.mjs."""
from math import dist
import os
from pathlib import Path
import re
import shutil

from playwright.sync_api import Error, expect, sync_playwright

from interactions import board_palette, center, settled, touch_round


EXPORT = Path(__file__).resolve().parents[1] / ".local" / "Mania-Match.html"
HTTP_URL = "http://127.0.0.1:43199/Mania-Match.html"
AUDIT = """() => {
    const audit = window.__portableAudit = { fetches: 0, queueWrites: 0, blocked: [] };
    const fetch = window.fetch;
    window.fetch = function (...args) {
        audit.fetches++;
        return Reflect.apply(fetch, this, args);
    };
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
        if (String(key).startsWith('mania-match.pending-result.')) audit.queueWrites++;
        return Reflect.apply(setItem, this, [key, value]);
    };
    document.addEventListener('securitypolicyviolation', event => {
        audit.blocked.push(event.effectiveDirective);
    });
}"""


def mouse_match(page):
    cells = page.locator(".match-grid .match-cell")
    score = page.locator("[data-match-score]")
    source, destination = cells.nth(2), cells.nth(1)
    expect(cells.nth(0)).to_contain_text("Lagaan")
    expect(source).to_contain_text("Aamir Khan")
    expect(destination).to_have_attribute('data-kind', 'empty')
    palette = board_palette(page)
    assert palette['Lagaan'] == palette['Aamir Khan'] != palette['Darr']
    start, end = center(source), center(destination)
    halfway = tuple((a + b) / 2 for a, b in zip(start, end))

    def follow_preview(point):
        page.wait_for_function("""([x, y]) => {
            const rect = document.querySelector('.match-ghost .match-piece')?.getBoundingClientRect();
            return rect && Math.hypot(rect.x + rect.width / 2 - x, rect.y + rect.height / 2 - y) < 5;
        }""", arg=point)

    page.mouse.move(*start)
    page.mouse.down()
    page.mouse.move(*halfway, steps=4)
    ghost = page.locator(".match-ghost")
    preview = ghost.locator(".match-piece")
    expect(preview).to_be_visible()
    follow_preview(halfway)
    first_position = center(preview)
    page.mouse.move(*end, steps=4)
    expect(destination).to_have_class(re.compile(r"\bis-preview\b"))
    follow_preview(end)
    assert dist(first_position, center(preview)) > 10
    expect(score).to_have_text("0")
    page.mouse.up()
    expect(ghost).to_have_count(0)
    expect(score).to_have_text("10")
    settled(page)

    expect(page.locator('[data-match-remaining]')).to_have_text('18')
    # The slot below the opening pair can move into the new gap.
    moved = cells.nth(5).get_attribute('title')
    assert moved and not cells.first.get_attribute('title')
    cells.nth(5).drag_to(cells.first)
    expect(cells.first).to_have_attribute('title', moved)
    expect(page.locator('[data-match-remaining]')).to_have_text('18')
    assert all(palette[name] == style for name, style in board_palette(page).items())


def check_surface(browser, url, document, *, phone):
    local_file = url.startswith("file:")
    context = browser.new_context(
        viewport={"width": 390, "height": 844} if phone else {"width": 1366, "height": 900},
        is_mobile=phone, has_touch=phone, reduced_motion="reduce", service_workers="block",
    )
    requests, unexpected, errors = [], [], []
    navigation = ("GET", "document", url)
    served = False

    def details(request):
        return request.method, request.resource_type, request.url

    def route_request(route):
        nonlocal served
        request = details(route.request)
        if request != navigation or served:
            unexpected.append(request)
            route.abort()
            return
        served = True
        if local_file:
            route.continue_()
        else:
            route.fulfill(status=200, content_type="text/html; charset=utf-8", body=document)

    try:
        context.route("**/*", route_request)
        context.on("request", lambda request: requests.append(details(request)))
        context.add_init_script(f"({AUDIT})();")
        page = context.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(6000)
        try:
            response = page.goto(url, wait_until="load")
        except Error as error:
            if not local_file or "net::ERR_BLOCKED_BY_ADMINISTRATOR" not in str(error):
                raise
            print("Chromium blocked file navigation by administrator policy. Skipped file://.")
            return
        assert page.url == url, page.url
        if not local_file:
            assert response is not None and response.body() == document

        expect(page.locator(".match-grid > button")).to_have_count(25)
        page.locator("[data-help]").click()
        page.locator(".game-privacy summary").click()
        expect(page.locator(".game-privacy p").nth(1)).to_be_visible()
        expect(page.locator(".game-privacy")).to_contain_text("offline edition never sends")
        expect(page.locator(".versus, .arena-dialog, .duel-strip, #friend-code")).to_have_count(0)
        page.locator("[data-guide-close]").click()
        expect(page.locator(".match-cell").last).to_be_in_viewport()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        if phone:
            touch_round(page)
            # The submitter can wait up to a second before its first attempt.
            page.wait_for_timeout(1100)
        else:
            mouse_match(page)

        audit = page.evaluate("""() => ({ ...window.__portableAudit,
            pending: Object.keys(localStorage).filter(key => key.startsWith('mania-match.pending-result.')),
        })""")
        assert audit == {"fetches": 0, "queueWrites": 0, "blocked": [], "pending": []}, audit
        assert not errors, errors
        assert not unexpected, unexpected
        assert requests == [navigation] or (local_file and not requests), requests
        surface = "file://" if local_file else "isolated HTTP"
        gameplay = "touch moves, trivia, and victory with no score upload" if phone else "live mouse drag and move to a gap"
        print(f"{surface} passed {gameplay}.")
    finally:
        context.close()


def check():
    document = EXPORT.read_bytes()
    with sync_playwright() as pw:
        executable = os.getenv("BROWSER_PATH") or shutil.which("chromium") or shutil.which("google-chrome")
        browser = pw.chromium.launch(executable_path=executable)
        try:
            check_surface(browser, HTTP_URL, document, phone=False)
            check_surface(browser, HTTP_URL, document, phone=True)
            check_surface(browser, EXPORT.as_uri(), document, phone=True)
        finally:
            browser.close()


if __name__ == "__main__":
    check()
