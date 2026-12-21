"""Play both games against the actual offline build. No application test hooks."""
import json
from pathlib import Path
import shutil
import subprocess
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
URL = 'https://pop-rally.invalid/'
HTML = (ROOT.parent/'Pop-Rally-v5.html').read_text()
CLOCK = """
let callbacks=[],ms=0;
window.requestAnimationFrame=f=>callbacks.push(f);
window.advance=(delta)=>{
  const until=ms+delta;
  while(ms<until){
    ms=Math.min(ms+40,until);
    const pending=callbacks;callbacks=[];
    pending.forEach(f=>f(ms));
  }
};
Object.defineProperty(performance,'now',{value:()=>ms});
"""
PLAN = """
import {play} from './demo.mjs';
import {createRush} from './rush.mjs';
function targets(level) {
  const g=createRush(level,1);
  return [...g.items,...g.pending].sort((a,b)=>a.arrival-b.arrival)
    .filter(b=>!b.danger).slice(0,g.goal).map(b=>[Math.ceil(b.arrival*1000)+10,b.landing]);
}
const hazards=[4,11].map(level=>{
  const g=createRush(level,1);
  return [...g.items,...g.pending].sort((a,b)=>a.arrival-b.arrival)
    .slice(0,18).map(b=>[Math.ceil(b.arrival*1000),b.landing]);
});
console.log(JSON.stringify({hazards,moves:play(1).moves,targets:targets(1),rush:targets(100),merge:play(100).moves}));
"""
def plan():
    return json.loads(subprocess.check_output(['node','--input-type=module','-e',PLAN],cwd=ROOT))

def run(browser):
    errors, outside = [], []
    def launch(w,h,controlled=True):
        p=browser.new_page(viewport={'width':w,'height':h},has_touch=True,
                           is_mobile=w<600,reduced_motion='reduce' if controlled else 'no-preference')
        p.set_default_timeout(4800)
        p.on('pageerror', lambda exc: errors.append(str(exc)))
        def reply(route):
            if route.request.url==URL:
                return route.fulfill(body=HTML,content_type='text/html')
            outside.append(route.request.url)
            route.abort()
        p.route('**/*',reply)
        if controlled:
            p.add_init_script(CLOCK+'Math.random=()=>1/4294967296;')
        p.goto(URL)
        p.evaluate('document.fonts.ready')
        if controlled:
            p.evaluate('advance(40)')
        assert p.evaluate('document.documentElement.scrollHeight<=innerHeight && document.documentElement.scrollWidth<=innerWidth')
        return p
    def point(x,y):
        return (box['x']+x*box['width']/420,box['y']+y*box['height']/800)
    def advance(ms):
        p.evaluate('ms=>advance(ms)',ms)
    def tap(selector):
        p.locator(selector).tap()
    def action(s):
        tap('[data-run="'+s+'"]')
    def value(s):
        return p.locator(s).inner_text()
    def shoot(i,x):
        p.mouse.move(*point([133,287][i],185))
        p.mouse.down()
        p.mouse.move(*point(x,480))
        p.mouse.up()
        advance(1600)
    def score():
        return int(value('#score strong').replace(',',''))
    def home():
        tap('#pauseGame')
        action('home')
    data=plan()
    p=launch(390,844)
    box=p.locator('#field').bounding_box()
    assert p.locator('#modes .big').first.get_attribute('id')=='rush'
    assert value('#rush small')=='Level 1 / 100'
    tap('#guide')
    assert value('#heading')=='How to play'
    action('close')
    tap('[data-pref=note]:visible')
    tap('#merge')
    shoot(0,50)
    assert score()==50
    tap('#back')
    assert score()==0 and value('#back small')=='2'
    for i,x in data['moves']:
        shoot(i,x)
    advance(2000)
    assert value('#heading')=='Level clear!', (value('#task'),score())
    assert score()==210
    assert value(".unlocked")=="Level 2 unlocked!"
    assert p.locator('.gift').is_visible()
    action('wardrobe')
    assert p.locator('[data-skin]').count()==6
    assert p.locator('[data-skin="2"]').is_disabled()
    tap('[data-skin="1"]')
    assert p.locator('[data-skin="1"]').get_attribute('aria-pressed')=='true'
    action('close')
    assert value('#heading')=='Level clear!'
    action('map')
    assert p.locator('[data-stage="2"]').is_enabled()
    assert p.locator('[data-stage="3"]').is_disabled()
    tap('[data-tab=rush]')
    assert p.locator('[data-stage="2"]').is_disabled()
    tap('#closePanel')
    assert value('#heading')=='Level clear!'
    action('next')
    assert value('#level')=='Lv. 2'
    home()
    p.reload()
    assert value('#total')=='3'
    tap('#collection')
    assert p.locator('[data-skin="1"]').get_attribute('aria-pressed')=='true'
    action('close')
    assert p.locator('[data-pref=note]:visible').get_attribute('aria-pressed')=='true'
    print('Merge: first double, undo, drag replay, 210 pts, results, next, save and music persisted.',flush=True)
    tap('#rush')
    assert p.locator('#resource svg').count()==5
    assert p.locator('#resource').get_attribute('aria-label')=='5 lives'
    advance(3900)
    assert score()==0
    elapsed=0
    for i,(time,x) in enumerate(data['targets']):
        if not (i>6 and time-data['targets'][6][0]<4000):
            p.touchscreen.tap(*point(x,510))
        advance(time-elapsed)
        elapsed=time
        assert str(i+1)+' / ' in value('#task'),(i,value('#task'))
        if i==3:
            assert '3.2s' in value('#boost')
            tap('#pauseGame')
            before=score()
            advance(4000)
            assert score()==before
            action('resume')
            advance(1200)
            assert score()==before
        if i==6:
            assert 'Auto catch' in value('#boost') and '4.0s' in value('#boost')
            tap('#pauseGame')
            held=value('#boost')
            advance(12500)
            action('resume')
            assert held==value('#boost')
            p.touchscreen.tap(*point(55,510))
    assert p.locator('#resource svg.lost').count()==0
    advance(1500)
    assert value('#heading')=='Level clear!'
    action('home')
    p.reload()
    assert value('#total')=='6'
    tap('#collection')
    assert p.locator('[data-skin="2"]').is_enabled()
    action('close')
    print('Basket unlock, equip from result, persistence and stars shared by both modes passed.',flush=True)
    assert value('#rush small')==value('#merge small')=='Level 2 / 100'
    print('Rush: 25 catches, magnet, hands-off auto-catch, pause, resume and six stars.',flush=True)
    p.close()
    p=launch(320,568)
    tap('#map')
    assert p.locator('[data-tab=rush]').get_attribute('aria-pressed')=='true'
    assert p.locator('[data-stage]').count()==100
    assert p.locator('[data-stage]:disabled').count()==99
    assert p.locator('[data-stage="1"]').is_enabled()
    assert p.locator('[data-stage="100"]').is_disabled()
    p.locator('[data-stage="100"]').evaluate('b=>{b.disabled=false;b.click();b.disabled=true}')
    assert value('#heading')=='Levels' and p.locator('#sheet').is_visible()
    channel=p.context.new_cdp_session(p)
    road=p.locator('.road').bounding_box()
    x,y=road['x']+road['width']/2,road['y']+road['height']*.86
    for step in range(11):
        channel.send('Input.dispatchTouchEvent',{'type':'touchStart' if not step else 'touchMove',
          'touchPoints':[{'id':0,'x':x,'y':y-step*15}]})
    channel.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    p.wait_for_timeout(200)
    assert p.locator('.road').evaluate('e=>e.scrollTop')>60
    action('play')
    assert value('#level')=='Lv. 1'
    p.keyboard.down('ArrowLeft')
    advance(55000)
    p.keyboard.up('ArrowLeft')
    assert value('#heading')=='Try again'
    assert p.locator('#resource svg.lost').count()==5
    assert not p.locator('[data-run=next]').count()
    assert not p.locator('.unlocked').count()
    action('map')
    assert p.locator('[data-stage="2"]').is_disabled()
    tap('#closePanel')
    action('retry')
    assert score()==0 and value('#level')=='Lv. 1'
    home()
    tap('#map')
    for tab in ['rush','merge']:
        tap('[data-tab='+tab+']')
        assert p.locator('[data-stage]').count()==100
        assert p.locator('[data-stage]:disabled').count()==99
    tap('#closePanel')
    tap('#merge')
    p.keyboard.press('Space')
    advance(1600)
    assert score()==50
    p.keyboard.press('u')
    assert score()==0
    p.keyboard.press('Escape')
    assert value('#heading')=='Time out'
    p.close()
    p=launch(360,740)
    p.evaluate("""() => {
        const rush=[{stars:1,score:250},{stars:2,score:510}];
        localStorage.setItem('pop-rally:v4',JSON.stringify({rush,skin:5,sound:false}));
        localStorage.setItem('pop-rally:v5','invalid');
    }""")
    p.reload()
    assert value('#total')=='3' and value('#rush small')=='Level 3 / 100'
    tap('#collection')
    assert p.locator('[data-skin="5"]').is_disabled()
    assert p.locator('[data-skin="0"]').get_attribute('aria-pressed')=='true'
    p.close()
    print('V4 import, invalid new save fallback and locked skin handling passed.',flush=True)
    p=launch(1280,720)
    p.evaluate('''localStorage.setItem('pop-rally:v2',JSON.stringify({
     rush:Array(12).fill({score:2320,stars:3}),merge:[{score:30,stars:1}],note:true,sound:false
    }))''')
    p.reload()
    assert value('#total')=='37'
    assert value('#rush small')=='Level 13 / 100'
    assert value('#merge small')=='Level 2 / 100'
    p.keyboard.press('Enter')
    assert value('#level')=='Lv. 13'
    assert p.locator('#field').get_attribute('data-mode')=='rush'
    home()
    tap('#map')
    tap('[data-tab=merge]')
    tap('[data-stage="1"]')
    box=p.locator('#field').bounding_box()
    shoot(0,50)
    assert score()==50
    p.close()
    print('Small screen, level select, keyboard, loss, retry, desktop drag passed.',flush=True)
    p=launch(390,844)
    p.evaluate("""() => {
        const rush=Array(99).fill(null);
        rush[98]={score:680,stars:2};
        localStorage.setItem('pop-rally:v3',JSON.stringify({rush}));
    }""")
    p.reload()
    assert value('#total')=='2' and value('#rush small')=='Level 1 / 100'
    tap('#map')
    assert p.locator('[data-stage="100"]').is_disabled()
    p.close()
    print('Touch scroll, loss locks, contiguous unlocks, separate modes and v2/v3 saves passed.',flush=True)
    for level,seq in zip([4,11],data['hazards']):
        p=launch(390,844)
        p.emulate_media(reduced_motion='no-preference')
        p.evaluate("n=>localStorage.setItem('pop-rally:v3',JSON.stringify({rush:Array(n-1).fill({stars:2,score:600})}))",level)
        p.reload()
        box=p.locator('#field').bounding_box()
        tap('#rush')
        assert value('#level')=='Lv. '+str(level)
        last=0
        for j,(time,x) in enumerate(seq):
            p.touchscreen.tap(*point(x,500))
            advance(time-last)
            last=time
            if j==4 and level==11:
                assert p.locator('#guard').is_visible() and '4.0s' in value('#boost')
            if j==5 or j==16:
                assert p.locator('#guard').is_hidden()
                assert 'Auto catch' not in value('#boost')
                assert p.locator('#resource').get_attribute('aria-label')==('4 lives' if level==4 else '5 lives')
                assert p.locator('#announce').text_content()==('Bomb! −1' if level==4 else 'Shield broke!')
            if j==6:
                assert '6 / ' in value('#task')
                if level==4:break
            if j==11:
                assert 'Auto catch' in value('#boost') and '4.0s' in value('#boost')
            if j==17:
                assert '16 / ' in value('#task')
        p.close()
    print('Animated bomb breaks the basket, shield and lightning each block once, following catch works.',flush=True)
    p=launch(420,800)
    p.evaluate("""() => {
        const wins=Array(99).fill({stars:1,score:660});
        localStorage.setItem('pop-rally:v5',JSON.stringify({rush:wins,merge:wins}));
    }""")
    p.reload()
    advance(40)
    box=p.locator('#field').bounding_box()
    for mode in ['rush','merge']:
        tap('#map')
        tap('[data-tab='+mode+']')
        assert p.locator('[data-stage="100"]').is_enabled()
        tap('[data-stage="100"]')
        if mode=='rush':
            last=0
            for time,x in data[mode]:
                p.touchscreen.tap(*point(x,530))
                advance(time-last)
                last=time
            assert p.locator('#resource svg.lost').count()==0
        else:
            for i,x in data[mode]:
                shoot(i,x)
        advance(2500)
        assert value('#heading')=='Champion!',(mode,value('#heading'),value('#task'),score())
        assert not p.locator('[data-run=next]').count()
        assert not p.locator('.unlocked').count()
        action('home')
        assert p.evaluate("mode=>JSON.parse(localStorage['pop-rally:v5'])[mode][99].stars",mode)>0
        print(mode, 'level 100 cleared through the UI. Champion, saved stars and no level 101.',flush=True)
    p.close()
    p=launch(390,844,False)
    box=p.locator('#field').bounding_box()
    channel=p.context.new_cdp_session(p)
    def touch(kind,x=0,y=0):
        a,b=point(x,y)
        pts=[] if kind=='End' else [{'id':0,'x':a,'y':b}]
        channel.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':pts})
    tap('#merge')
    touch('Start',133,185)
    for i in range(1,11):
        touch('Move',133-i*8.3,185+i*34)
    touch('End')
    p.wait_for_function("document.querySelector('#score strong').textContent==='50'")
    home()
    tap('#rush')
    touch('Start',210,560)
    for n,x in enumerate([210,94,287,157]):
        touch('Move',x,580)
        p.wait_for_function("n=>document.querySelector('#task').textContent.includes(n+' / ')",arg=n+1)
    touch('End')
    assert p.locator('#resource').get_attribute('aria-label')=='5 lives'
    assert 's' in value('#boost') and 'Perfect' not in value('#boost')
    p.close()
    assert not errors, errors
    assert not outside, outside
    print('Real-time Chromium touch: chain plus 4 centre catches. No script errors or network requests.',flush=True)

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=shutil.which('chromium'))
        run(b)
        b.close()

