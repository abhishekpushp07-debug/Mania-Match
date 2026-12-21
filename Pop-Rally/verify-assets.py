"""Check the asset library offline with decoded images, hashes and WAV samples."""
from pathlib import Path
from array import array
from playwright.sync_api import sync_playwright
import json,shutil,hashlib,wave,sys
root=Path(__file__).resolve().parent.parent/'Pop-Rally-v5-Assets'
files=json.loads((root/'manifest.json').read_text())
assert len({f['path'] for f in files})==len(files)
for f in files:
    data=(root/f['path']).read_bytes()
    assert f['sha256']==hashlib.sha256(data).hexdigest() and len(data)==f['size']
print('All',len(files),'media and font files match their sizes and digests.')
audio=list((root/'audio').glob('*.wav'))
assert len(audio)==17
for f in audio:
    with wave.open(str(f),'rb') as w:
        assert w.getsampwidth()==2 and w.getnchannels()==1
        signal=array('h',w.readframes(w.getnframes()))
        assert max(signal)-min(signal)>300,f.name
        assert max(map(abs,signal))<32767,f.name
print('Music and 16 cues contain non-silent, unclipped mono PCM.')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    p=browser.new_page(viewport={'width':900,'height':880})
    url='https://pop-rally.invalid/'
    def local(route):
        path=route.request.url.removeprefix(url) or 'index.html'
        file=(root/path).resolve()
        if not file.is_relative_to(root) or not file.is_file():return route.abort()
        return route.fulfill(path=file)
    p.route('**/*',local)
    p.goto(url)
    p.evaluate('''Promise.all(Array.from(document.images, im=>{im.loading="eager";return im.decode()}))''')
    assert p.locator('article img').count()==len(files)-len(audio)-2
    assert p.locator('article').count()==len(files) and p.locator('audio').count()==17
    print('Every visual decodes in the offline gallery and every asset has a link.')
    if len(sys.argv)>1:p.screenshot(path=sys.argv[1])
    p.locator('input').fill('WORRY')
    assert p.locator('article:visible').count()==14
    assert p.locator('div:visible').count()==1
    p.locator('input').fill('Audio/')
    assert p.locator('article:visible').count()==17
    print('Case-insensitive search finds all 14 worry poses and all 17 sounds.')
    sizes=p.evaluate("""()=>Array.from(document.querySelectorAll('article img'),i=>[i.getAttribute('src'),i.naturalWidth,i.naturalHeight])""")
    def check(group,w,h,count):
        entries=[(a,b) for n,a,b in sizes if n.startswith(group+'/')]
        assert entries==[(w,h)]*count
    check('characters',384,384,70)
    check('sheets',1600,1600,12)
    check('baskets',342,228,6)
    print('70 character poses, 12 animation sheets and six baskets match their declared dimensions.')
    browser.close()
