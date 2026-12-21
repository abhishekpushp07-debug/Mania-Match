"""Test the deployment kit's connected portable copy without using an AWS account."""
import importlib.util
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from browser import game_server, sync_playwright, expect

root = Path(__file__).resolve().parents[1]
site = 'https://bollypop-local-test.cloudfront.net'

with TemporaryDirectory() as tmp, game_server() as (url,_), sync_playwright() as pw:
    with ZipFile(root/'.local/BollyPop-AWS.zip') as package:
        package.extractall(tmp)
    kit = Path(tmp)/'BollyPop-AWS'
    spec = importlib.util.spec_from_file_location('verify', kit/'verify.py')
    verify = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(verify)
    verify.verify(url.rstrip('/'))
    verify.connect(site, kit)
    html = (kit/'BollyPop-connected.html').read_bytes()
    assert b'bollypop-deployment.invalid' not in html
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    p = browser.new_page(viewport={'width':360,'height':640},has_touch=True,is_mobile=True,
                         reduced_motion='reduce',service_workers='block')
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    # Route the configured origin to the real local game for this test only.
    def route(r):
        if r.request.url == 'https://portable.invalid/':
            return r.fulfill(content_type='text/html',body=html)
        if r.request.url.startswith(site+'/'):
            return r.fulfill(response=r.fetch(url=url.rstrip('/')+r.request.url[len(site):]))
        errors.append(r.request.url)
        r.abort()
    p.route('**/*',route)
    p.goto('https://portable.invalid/')
    p.locator('#splash').evaluate('s=>s.click()')
    p.evaluate("localStorage.setItem('bp-live-url','https://stale.invalid/')")
    p.locator('.versus').tap()
    expect(p).to_have_url(site+'/#friends')
    expect(p.locator('#my-code')).to_be_visible()
    expect(p.locator('#friend-code')).to_be_visible()
    expect(p.locator('.arena-dialog input')).to_have_count(1)
    expect(p.locator('[data-op=local], input[type=url]')).to_have_count(0)
    assert not errors, errors
    browser.close()
    print('The paired copy ignored an old URL and reached the lobby in one tap.')
