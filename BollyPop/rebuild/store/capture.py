"""Capture the packaged game with Chromium for Android listing previews."""
from pathlib import Path
from shutil import which
import os
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
out = ROOT / '.local/store-media'
out.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('BROWSER_PATH') or which('chromium'))
    context = browser.new_context(viewport={'width':360,'height':640},device_scale_factor=3,
                                  has_touch=True,is_mobile=True,reduced_motion='reduce')
    page = context.new_page()
    html = (ROOT / '.local/Mania-Match.html').read_text()
    page.route('**/*',lambda route:route.fulfill(status=200,body=html,content_type='text/html'))
    page.goto('https://offline.invalid/')
    for topic,level in [('bollywood',1),('bollywood',33),('cricket',51),('politics',205)]:
        page.evaluate("""([topic,level])=>{
          localStorage.clear();
          localStorage.setItem('mania-match:match:v1',JSON.stringify({topic,levels:{[topic]:level}}))
        }""",[topic,level])
        page.reload()
        page.evaluate("document.querySelector('#splash')?.click()")
        expect(page.locator('[data-match-level]')).to_have_text(f'Level {level}')
        expect(page.locator('.match-grid button')).to_have_count(25)
        page.evaluate('document.fonts.ready')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        page.screenshot(path=out/f'360-{topic}-{level}.png')
        page.screenshot(path=out/f'proof-{topic}-{level}.png',scale='css')
        if level==1:
            page.locator('.match-board').screenshot(path=out/'board.png')
            def capture(name):
                page.screenshot(path=out/f'360-{name}.png')
                page.screenshot(path=out/f'proof-{name}.png',scale='css')

            # Walk the tutorial using the same controls as a player.
            def tap(selector):
                page.locator(selector).evaluate('e=>e.click()')

            for index in [2,1,3]:
                tap(f'.match-cell[data-index="{index}"]')
            expect(page.locator('.match-cell[data-index="8"]')).to_have_attribute('data-landing','blast')
            capture('first-blast')
            tap('.match-cell[data-index="8"]')
            expect(page.locator('[data-match-power]')).to_have_attribute('data-power','monsoon')
            tap('.match-facts')
            expect(page.locator('dialog#trivia[open] li')).to_have_count(6)
            capture('trivia')
            tap('[data-facts-close]')
            tap('[data-match-power]')
            for _ in range(16):
                if page.locator('[data-match-next]').is_visible():
                    break
                tap('[data-match-hint]')
                route = [page.locator(f'.match-cell[data-route="{place}"]').get_attribute('data-index')
                         for place in ('start', 'end')]
                for index in route:
                    tap(f'.match-cell[data-index="{index}"]')
            expect(page.locator('[data-match-next]')).to_be_visible()
            capture('level-clear')
            tap('#journey')
            expect(page.locator('[data-journey-level="1"]')).to_be_visible()
            capture('map')
    page.reload()
    page.screenshot(path=out/'splash.png',scale='css')
    graphic = browser.new_page(viewport={'width':1024,'height':500})
    for asset in ['store/feature.html', 'public/banner.webp']:
        graphic.route('https://art.invalid/' + asset, lambda route, request, path=ROOT / asset: route.fulfill(path=path))
    graphic.goto('https://art.invalid/store/feature.html')
    assert graphic.evaluate('document.images.length === 1 && [...document.images].every(i=>i.naturalWidth>0)')
    graphic.screenshot(path=out/'feature-1024x500.png')
    browser.close()
