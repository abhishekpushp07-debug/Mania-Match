"""Exercise real networking between isolated players without a fake opponent."""
import shutil
import re
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from browser import game_server

def arena(browser,url):
    errors=[]
    def player():
        p=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,reduced_motion='reduce')
        p.set_default_timeout(7000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.goto(url)
        p.locator('.versus').tap()
        expect(p.locator('#my-code')).to_have_text(re.compile('.... ....'))
        expect(p.locator('[data-op=local], input[type=url]')).to_have_count(0)
        expect(p.locator('.arena-dialog input')).to_have_count(1)
        return p
    def act(p,op):
        p.locator(f'button[data-op="{op}"]:visible').first.tap()
    def shot(p,name):
        if os.getenv('CAPTURES'):
            p.screenshot(path=Path(os.environ['CAPTURES'])/(name+'.png'))
    def identity(p):
        return p.locator('#my-code').inner_text().replace(' ','')
    def check_pair(a,b):
        for p in [a,b]:
            expect(p.locator('.duel-strip')).to_be_visible()
            expect(p.locator('.versus')).to_be_hidden()
            expect(p.locator('.match-facts')).to_be_hidden()
        assert a.locator('.match-grid').inner_text()==b.locator('.match-grid').inner_text()
        shot(a,'countdown')
        for p in [a,b]:expect(p.locator('.race-countdown')).to_be_hidden()
    a,b=player(),player()
    mine,theirs=identity(a),identity(b)
    a.locator('#friend-code').fill(theirs.lower())
    a.locator('.add-friend button').tap()
    for p in [a,b]:expect(p.locator('.friend')).to_have_count(1)
    print('One code added both friends without approval.',flush=True)
    shot(a,'list')
    act(a,'invite')
    act(b,'accept')
    check_pair(a,b)
    for i in [2,1]:a.locator('.match-cell').nth(i).tap()
    expect(b.locator('.duel-strip b')).to_have_text('Rival 10')
    expect(b.locator('.race-meter span')).to_have_text('10 points behind')
    shot(b,'race')
    # One player reloads and returns to the same live match.
    a.reload()
    a.locator('.versus').tap()
    expect(a.locator('.duel-strip')).to_be_visible()
    expect(a.locator('[data-match-score]')).to_have_text('10')
    # Watch the visible score during a real blast, before and after server replies.
    a.emulate_media(reduced_motion='no-preference')
    a.evaluate(r"""() => {
        window.disagreements=[];
        const q=s=>document.querySelector(s);
        const check=()=>{
            if(!document.body.classList.contains('duelling'))return;
            const rival=q('.duel-strip b').textContent.trim().match(/^Rival\s+(\d+)$/);
            if(!rival)return;
            const diff=Number(q('[data-match-score]').textContent.replaceAll(',',''))-Number(rival[1]);
            const caption=q('.race-meter span').textContent;
            const expected=diff===0?'Points tied':Math.abs(diff)+(diff>0?' points ahead':' points behind');
            if(caption!==expected)disagreements.push({diff,caption});
        };
        new MutationObserver(check).observe(q('.match-shell'),{subtree:true,childList:true,characterData:true});
    }""")
    for i in [3,8]:a.locator('.match-cell').nth(i).tap()
    expect(a.locator('.match-board')).not_to_have_attribute('aria-busy','true')
    a.emulate_media(reduced_motion='reduce')
    assert a.evaluate('disagreements') == []
    for i in range(18):
        if a.locator('.arena-dialog').is_visible() or a.locator('.match-grid .match-piece').count()==0:break
        if a.locator('[data-match-power]').is_visible():
            a.locator('[data-match-power]').tap()
        else:
            move=a.evaluate("""async()=> {
              const {getGroups}=await import('./match-bank.mjs');
              const {replayRound}=await import('./round-replay.mjs');
              const {hintMatch}=await import('./match-engine.mjs');
              const d=await (await fetch('/api/arena',{method:'POST',headers:{'content-type':'application/json'},body:'{"op":"poll"}'})).json();
              if(d.room.reason)return null;
              const {state}=replayRound(getGroups('bollywood',1),1,{version:5,seed:1,moves:d.room.moves});
              return hintMatch(state);
            }""")
            if not move:break
            for key in ['a','b']:a.locator('.match-cell').nth(move[key]).tap()
        a.wait_for_timeout(100)
    expect(a.locator('.arena-dialog h2')).to_have_text('You win!')
    expect(b.locator('.arena-dialog h2')).to_have_text('Rival wins')
    shot(a,'winner')
    act(a,'rematch')
    expect(b.locator('[data-op=rematch]')).to_have_text('Accept rematch')
    act(b,'rematch')
    check_pair(a,b)
    for p in (a,b):
        expect(p.locator('[data-match-score]')).to_have_text('0')
        expect(p.locator('[data-match-level]')).to_have_text('Level 1')
    act(b,'leave')
    expect(a.locator('.arena-dialog h2')).to_have_text('You win!')
    print('One-tap mutual rematch started with fresh scores on the same deal.',flush=True)
    act(a,'done');act(b,'done')
    expect(a.locator('#my-code')).to_be_visible()
    assert identity(a)==mine
    act(a,'close')
    expect(a.locator('[data-match-score]')).to_have_text('0')
    print('Same live board, move sync, reload, server finish, result and solo isolation passed.',flush=True)
    c=player()
    act(c,'random')
    act(b,'random')
    check_pair(c,b)
    act(c,'leave')
    expect(b.locator('.arena-dialog h2')).to_have_text('You win!')
    act(b,'done');act(c,'done')
    expect(c.locator('.friend')).to_have_count(1)
    expect(b.locator('.friend')).to_have_count(2)
    act(c,'manage');act(c,'block')
    expect(c.locator('.friend .pink')).to_have_count(0)
    expect(b.locator('.friend')).to_have_count(1)
    act(c,'unblock')
    expect(c.locator('.blocked')).to_be_empty()
    act(c,'random');act(c,'cancel')
    expect(c.locator('[data-op=random]')).to_be_visible()
    print('Random opponent, forfeit, automatic friendship, blocking and cancellation passed.',flush=True)
    for p in [a,b,c]:p.close()
    assert not errors,errors

if __name__=='__main__':
    with game_server() as (url,_),sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=shutil.which('chromium'))
        arena(b,url)
        b.close()
