"""Check the released finale via the same controls as a player."""
import json, os, shutil, subprocess
from pathlib import Path
from browser import game_server,open_level,sync_playwright,expect

ROOT=Path(__file__).resolve().parents[1]
PLAN="""
import { createMatch, playMatch, hintMatch } from './public/match-engine.mjs';
import { deals } from './public/deals.mjs';
import { getGroups } from './public/match-bank.mjs';
const moves=[];
let g=createMatch(getGroups('bollywood',1000),deals.bollywood[999][0],1000,true);
while(g.status==='playing') {
 const move=g.power ? {power:true} : hintMatch(g);
 moves.push(move);
 g=playMatch(g,move).state;
}
console.log(JSON.stringify(moves));
"""

def check():
    with game_server() as (url,_),sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
        p=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
        errors=[]
        p.on('pageerror',lambda err:errors.append(str(err)))
        p.set_default_timeout(4000)
        p.goto(url)
        open_level(p,1000)
        assert p.locator('[data-match-moves]').inner_text()=='4'
        moves=json.loads(subprocess.check_output(['node','--input-type=module','-e',PLAN],cwd=ROOT))
        for move in moves:
            if 'power' in move:
                p.locator('[data-match-power]').tap()
            else:
                for key in ['a','b']:
                    p.locator('.match-cell').nth(move[key]).tap()
        expect(p.locator('[data-match-next]')).to_be_hidden()
        expect(p.locator('[data-match-replay]')).to_be_visible()
        expect(p.locator('[data-ticket]')).to_have_text('Gold ticket won!')
        expect(p.locator('.match-result-actions button:visible')).to_have_count(1)
        if os.getenv('CAPTURES'):
            p.screenshot(path=Path(os.environ['CAPTURES'])/'finale.png')
        p.reload()
        p.locator('#journey').tap()
        expect(p.locator('[data-journey-level="1000"]')).to_have_attribute('data-ticket-won','true')
        p.locator('[data-journey-close]').tap()
        p.locator('[data-match-replay]').tap()
        expect(p.locator('[data-clock-seconds]')).to_have_text('20s')
        assert not errors, errors
        print('Level 1000 cleared, ticket earned, saved on the map and only Restart available.',flush=True)
        browser.close()
if __name__=='__main__':
    check()
