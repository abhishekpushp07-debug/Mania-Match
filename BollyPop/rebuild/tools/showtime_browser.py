"""Check contact previews and solo play with old invitation URLs."""
from datetime import datetime, timezone
from pathlib import Path
import os
import shutil
from browser import game_server, sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
KEY = 'mania-match:match:v5:bollywood:1'


def check(browser, url, portable=False):
    errors = []
    p = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True,
                         reduced_motion='reduce')
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.set_default_timeout(4000)
    if portable:
        def route(r):
            if r.request.url == url:
                return r.fulfill(content_type='text/html', body=(ROOT/'.local/Mania-Match.html').read_bytes())
            errors.append(r.request.url)
            r.abort()
        p.route('**/*', route)
    p.clock.install(time=datetime(2026, 1, 1, tzinfo=timezone.utc))
    p.clock.pause_at(datetime(2026, 1, 1, 0, 1, tzinfo=timezone.utc))
    p.add_init_script("localStorage.setItem('bp-live-url','https://old.invalid/')")
    p.goto(url+'#friends/ABCD2345')
    def click(q):
        p.locator(q).evaluate('e=>e.click()')
    def move(i):
        click(f'[data-index="{i}"]')
    def shot(name):
        if os.getenv('CAPTURES'):
            p.screenshot(path=Path(os.environ['CAPTURES'])/(name+'.png'))
    click('#splash')
    p.evaluate('document.fonts.ready')
    click('.pause')
    expect(p.locator('[data-music]')).to_have_attribute('aria-checked', 'true')
    click('[data-music]')
    expect(p.locator('[data-music]')).to_have_attribute('aria-checked', 'false')
    shot('pause')
    click('[data-resume]')
    move(7)
    expect(p.locator('[data-index="6"]')).to_have_attribute('data-landing', 'join')
    shot('join')
    move(2)
    expect(p.locator('[data-index="1"]')).to_have_attribute('data-landing', 'blast')
    move(1)
    move(3)
    expect(p.locator('[data-index="8"]')).to_have_attribute('data-landing', 'blast')
    shot('blast')
    move(8)
    expect(p.locator('[data-match-power]')).to_be_visible()
    saved = p.evaluate('(k)=>localStorage.getItem(k)', KEY)
    initial = p.locator('.match-grid').inner_text()
    expect(p.locator('.versus, .arena-dialog, .duel-strip, #friend-code, [data-op=local], input[type=url]')).to_have_count(0)
    expect(p.locator('.game-privacy')).not_to_contain_text('friend')
    shot('offline')
    click('.pause')
    p.clock.fast_forward(30000)
    click('[data-resume]')
    assert p.evaluate('(k)=>localStorage.getItem(k)', KEY) == saved
    assert p.locator('.match-grid').inner_text() == initial
    expect(p.locator('[data-match-power]')).to_be_visible()
    assert not errors, errors
    print('Contact previews, old invite ignored and solo restoration passed.',flush=True)
    p.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=shutil.which('chromium'))
        with game_server() as (url, _):
            check(b, url)
        if os.getenv('PORTABLE'):
            check(b, 'https://offline.invalid/', True)
        b.close()
