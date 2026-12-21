"""Boundary tests against the same game files used by the web app and portable build."""
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import shutil
import subprocess

from playwright.sync_api import sync_playwright, expect
from browser import game_server

ROOT = Path(__file__).resolve().parents[1]
KEY = 'mania-match:match:v5:bollywood:1'
PLAN = """
import {createMatch, hintMatch, playMatch} from './public/match-engine.mjs';
import {getGroups} from './public/match-bank.mjs';
let g=createMatch(getGroups('bollywood',1),1,1),moves=[];
while(g.status==='playing' && moves.length<100){
  const {a,b}=hintMatch(g);
  moves.push([a,b]);
  g=playMatch(g,{a,b}).state;
}
if(g.status!=='won')throw Error('Unsolved first board');
console.log(JSON.stringify(moves));
"""

def check(browser, url, shots, portable=None):
    errors = []
    def launch(w=390, h=844):
        page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<600,
                              has_touch=True,reduced_motion='reduce')
        page.set_default_timeout(4500)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('websocket',lambda socket:errors.append('Unexpected socket ' + socket.url))
        if portable is not None:
            def serve(route):
                if route.request.url == url:
                    return route.fulfill(content_type='text/html',body=portable)
                errors.append('Unexpected request ' + route.request.url)
                route.abort()
            page.route('**/*',serve)
        page.clock.install(time=datetime(2026, 1, 1, tzinfo=timezone.utc))
        page.clock.pause_at(datetime(2026, 1, 1, 0, 1, tzinfo=timezone.utc))
        page.goto(url)
        page.locator('#splash').evaluate('(button)=>button.click()')
        page.evaluate('document.fonts.ready')
        return page
    def click(selector):
        p.locator(selector).evaluate('(button)=>button.click()')
    def shot(name):
        if shots:
            p.screenshot(path=Path(shots)/(name+'.png'))
    def face(label, phase):
        expect(p.locator('[data-clock-seconds]')).to_have_text(label,timeout=1000)
        expect(p.locator('.round-clock')).to_have_attribute('data-phase',phase,timeout=1000)
    def heading(word):
        expect(p.locator('.match-result-title')).to_have_text(word,timeout=1200)
    def saved():
        return p.evaluate('(key)=>JSON.parse(localStorage.getItem(key))',KEY)
    moves=json.loads(subprocess.check_output(['node','--input-type=module','-e',PLAN],cwd=ROOT))
    for w,h in [(320,568),(390,844),(1366,768)]:
        p=launch(w,h)
        rects=p.locator('.match-heading > div').evaluate_all('els=>els.map(e=>e.getBoundingClientRect())')
        assert len(rects)==4 and all(a['right']<=b['left']+.1 for a,b in zip(rects,rects[1:]))
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        shot(f'board-{w}')
        p.close()
    p=launch()
    p.clock.fast_forward(150_000)
    face('20s','main')
    click('[data-match-hint]')
    p.clock.fast_forward(6_000)
    face('14s','main')
    for trigger,close in [('.pause','[data-resume]'),('[data-help]','[data-guide-close]'),('.match-facts','[data-facts-close]'),
                          ('#journey','[data-journey-close]')]:
        click(trigger)
        assert p.locator('dialog[open]').count()==1
        p.clock.fast_forward(110_000)
        click(close)
        face('14s','main')
    p.evaluate("window.dispatchEvent(new Event('pagehide'))")
    p.clock.fast_forward(150_000)
    p.evaluate("window.dispatchEvent(new Event('pageshow'))")
    face('14s','main')
    p.clock.fast_forward(4_000)
    click('[data-match-topic=cricket]')
    face('20s','main')
    p.clock.fast_forward(95_000)
    click('[data-match-topic=bollywood]')
    face('10s','main')
    p.clock.fast_forward(4_999)
    face('6s','main')
    p.clock.fast_forward(1)
    face('5s','urgent')
    shot('urgent')
    p.reload()
    click('#splash')
    face('5s','urgent')
    p.clock.fast_forward(5_001)
    heading('Time’s up!')
    face('0s','expired')
    assert p.locator('[data-match-next]').is_hidden()
    assert p.locator('[data-match-replay]').inner_text()=='Restart'
    assert p.locator('[data-match-hint]').is_disabled()
    assert saved()['moves']==[]
    shot('timeout')
    p.reload()
    click('#splash')
    heading('Time’s up!')
    click('[data-match-replay]')
    face('20s','main')
    assert saved()['elapsedMs'] is None
    print('Idle, hint start, panels, page hide, per-topic saves, reload, final warning, timeout and replay passed.',flush=True)

    # Exercise a real last move against a known, almost complete board.
    for ms,grade in [(11_999,'Brilliant!'),(12_000,'Very good!'),(14_999,'Very good!'),
                     (15_000,'Good!'),(17_999,'Good!'),(18_000,'Okay!'),(20_000,'Okay!')]:
        prior={'version':5,'seed':1,'moves':moves[:-1]}
        p.evaluate('([k,s])=>localStorage.setItem(k,JSON.stringify(s))',[KEY,prior])
        p.reload()
        click('#splash')
        a,b=moves[-1]
        click(f'.match-cell[data-index="{a}"]')
        p.clock.fast_forward(ms)
        click(f'.match-cell[data-index="{b}"]')
        p.clock.fast_forward(5000)
        heading(grade)
        assert p.locator('.match-result-stars svg:not(.is-empty)').count()==3
        assert saved()['elapsedMs']==ms,(ms,saved())
        assert p.locator('[data-match-next]').is_visible()
        assert p.locator('[data-match-replay]').is_hidden()
        assert p.locator('[data-match-restart]').is_hidden()
        assert p.locator('.match-result-actions button:visible').count()==1
        shot('win-'+str(ms))
        p.reload()
        click('#splash')
        heading(grade)
    # A slower replay on the same day keeps the best and cannot farm a second clear.
    click('#journey')
    expect(p.locator('[data-journey-daily]')).to_have_text('Daily goal · 1/3 boards')
    expect(p.locator('[data-journey-streak]')).to_contain_text('Level 1 best 11.9s')
    click('[data-journey-close]')
    p.evaluate('([k,s])=>localStorage.setItem(k,JSON.stringify(s))',[KEY,{'version':5,'seed':1,'moves':moves}])
    p.reload()
    click('#splash')
    heading('Level cleared')
    assert not errors,errors
    print('Timed last moves passed at 11.999, 12, 14.999, 15, 17.999, 18 and 20 seconds. Old wins retained.',flush=True)
    p.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=shutil.which('chromium'))
        with game_server() as (url, _):
            check(b,url,os.getenv('CAPTURES'))
        if os.getenv('PORTABLE'):
            check(b,'https://offline.invalid/',None,(ROOT/'.local'/'Mania-Match.html').read_bytes())
        b.close()
