"""Exercise the glass theme on a small screen, a tall phone, and desktop."""
import os
import shutil

from browser import game_server, start, sync_playwright


def theme(page):
    scheme = page.evaluate("""() => {
        const css = selector => getComputedStyle(document.querySelector(selector));
        return {
            chrome: document.querySelector('meta[name="theme-color"]').content,
            surface: css('body').backgroundColor,
            counter: css('[data-match-score]').color,
            board: css('.match-board').backgroundImage,
            width: document.documentElement.scrollWidth,
            fits: document.documentElement.scrollWidth <= innerWidth,
            tiles: document.querySelectorAll('.match-cell').length,
        };
    }""")
    assert scheme['chrome'] == '#ffdaea', scheme
    assert scheme['surface'] == 'rgb(255, 218, 234)', scheme
    assert scheme['counter'] == 'rgb(160, 22, 91)', scheme
    assert 'gradient' in scheme['board'] and 'ocean.webp' not in scheme['board']
    assert scheme['fits'] and scheme['tiles'] == 25
    surface = page.locator('.current-atmosphere')
    assert surface.get_attribute('aria-hidden') == 'true'
    assert surface.evaluate("(node) => getComputedStyle(node).pointerEvents") == 'none'
    assert surface.locator('.dew').count() >= 5
    animations = '(el) => el.getAnimations({subtree:true}).length'
    assert surface.evaluate(animations) == 0
    page.emulate_media(reduced_motion='no-preference')
    assert surface.evaluate(animations) > 0
    page.emulate_media(reduced_motion='reduce')
    assert surface.evaluate(animations) == 0


def check():
    errors = []
    with game_server() as (url, _), sync_playwright() as pw:
        path = os.getenv('BROWSER_PATH') or shutil.which('chromium') or shutil.which('google-chrome')
        browser = pw.chromium.launch(executable_path=path)
        for width, height in [(320, 568), (390, 844), (1366, 768)]:
            page = start(browser, url, width, height, errors)
            theme(page)
            page.context.close()
            print(f'{width}x{height} glass theme, 25 cells, reduced and full motion passed')
        browser.close()
    assert not errors, errors


if __name__ == '__main__':
    check()
