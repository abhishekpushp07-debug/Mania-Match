"""Measure continuous touch tracking in the self-contained offline game."""
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import expect, sync_playwright
from interactions import center, settled

ROOT = Path(__file__).resolve().parents[1]
URL = 'https://offline.invalid/'
FRAME = 'new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))'


def check(browser):
    page = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def serve(route):
        if route.request.url == URL:
            return route.fulfill(content_type='text/html', body=(ROOT/'.local/Mania-Match.html').read_bytes())
        errors.append(route.request.url)
        route.abort()

    page.route('**/*', serve)
    page.goto(URL)
    page.evaluate("document.querySelector('#splash')?.click()")
    page.evaluate('document.fonts.ready')
    page.wait_for_timeout(550)
    out = os.getenv('CAPTURES')
    cells = page.locator('.match-cell')
    board = page.locator('.match-board').bounding_box()
    assert abs(board['width'] - 360) < 1, board
    client = page.context.new_cdp_session(page)

    def touch(kind, point=None):
        points = [] if point is None else [{'x': point[0], 'y': point[1]}]
        client.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': points})
        page.evaluate(FRAME)

    def trace(index, target, sequence, cancel=False):
        x, y = center(cells.nth(index))
        ex, ey = center(cells.nth(target))
        axis = 0 if abs(ex-x) > abs(ey-y) else 1
        pitch = (ex-x, ey-y)[axis]
        touch('touchStart', (x, y))
        for step in sequence:
            point = x + step * (ex - x), y + step * (ey - y)
            touch('touchMove', point)
            position = center(page.locator('.match-ghost'))[axis]
            if step < 0 or step > 2:
                edge = (x,y)[axis] + pitch * (0 if step < 0 else 2)
                assert abs(position-edge) < abs(pitch)*.11, (step, position, edge)
            else:
                assert abs(position-point[axis]) < .25, (step, position, point)
            if step == .62:
                expect(page.locator('.match-ghost.is-contact')).to_have_count(1)
                expect(page.locator('.match-grid.picking')).to_have_count(0)
                if out:
                    page.screenshot(path=Path(out) / f'drag-{index}.png')
        touch('touchCancel' if cancel else 'touchEnd')
        settled(page)
        expect(page.locator('.match-ghost,.match-cell.is-dragging')).to_have_count(0)

    # Pull into a blocker, reverse through two gaps, then release short.
    for cancel in (True, False):
        trace(14, 9, [-.7, .1, .29, .321, .9, 1.1, 1.49, 1.51, 1.9, 2, 2.6, .26], cancel)
        page.wait_for_timeout(160)
        expect(cells.nth(14)).to_have_attribute('title', 'Amitabh Bachchan')
        expect(page.locator('[data-match-moves]')).to_have_text('20')
    for index, target, score in [(2,1,'10'), (3,8,'260')]:
        trace(index, target, [.06,.12,.16,.23,.29,.32,.35,.48,.62,.74,.9])
        expect(page.locator('[data-match-score]')).to_have_text(score)
    client.detach()
    # Monsoon is a long chain. Its first pull must use the full 86 ms.
    duration = page.evaluate("""() => {
        document.querySelector('[data-match-power]').click();
        return [...document.getAnimations()].filter(a =>
            a.effect.target?.matches('.match-piece') && !a.effect.pseudoElement &&
            a.effect.getKeyframes().some(frame => frame.transform?.includes('translate3d')))
            .map(a => a.effect.getTiming().duration);
    }""")
    assert duration and all(ms == 86 for ms in duration), duration
    settled(page)
    expect(page.locator('[data-match-score]')).to_have_text('690')
    expect(page.locator('[data-match-remaining]')).to_have_text('5')
    assert not errors, errors
    print('Dew touch passed. Both tile shapes followed the finger within 0.25 CSS px at sampled positions.')
    print('Reversal, blocked travel, short release, cancellation and the full Monsoon pull passed. Final score 690.')
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('BROWSER_PATH') or which('chromium'))
        check(browser)
        browser.close()
