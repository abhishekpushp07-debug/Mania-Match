"""Render the reusable asset library from the same Canvas and Web Audio code as the game."""
import base64,hashlib,json,shutil,subprocess,wave,re,html
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
out=root.parent/'Pop-Rally-v5-Assets'
def location(name):
    path=out/name
    path.parent.mkdir(parents=True,exist_ok=True)
    return path
def write(name,data,sample_rate=None):
    buf=base64.b64decode(data)
    if sample_rate:
        assert any(buf)
        with wave.open(str(location(name)),'wb') as dest:
            dest.setparams((1,2,sample_rate,0,'NONE','NONE'))
            dest.writeframes(buf)
    else:
        location(name).write_bytes(buf)
bundle=subprocess.check_output([str(root/'node_modules/.bin/esbuild'),'assets.mjs','--bundle','--format=iife'],cwd=root,text=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    page=browser.new_page()
    page.expose_function('writeAsset',write)
    font=base64.b64encode((root/'fredoka.woff2').read_bytes()).decode()
    page.set_content('<style>@font-face{font-family:Fredoka;font-weight:300 700;src:url(data:font/woff2;base64,'+font+')}</style><b style="font-family:Fredoka">ABC</b>')
    page.add_script_tag(content=bundle)
    palette=page.evaluate('exportPack()')
    browser.close()
for f,to in [('originals/title.png','brand/title-original.png'),('originals/sky.png','scenery/sky-original.png'),('title.webp','brand/title.webp'),('sky.webp','scenery/sky.webp'),('fredoka.woff2','font/fredoka.woff2'),('OFL.txt','font/OFL.txt'),('android/res/drawable-nodpi/pop_rally.png','brand/launcher.png')]:
    shutil.copyfile(root/f,location(to))
source=(root/'index.html').read_text()
gradients=''.join(re.findall(r'<linearGradient .*?</linearGradient>',source))
for name,view,content in re.findall(r'<symbol id="([^"]+)" viewBox="([^"]+)">(.*?)</symbol>',source):
    location('icons/'+name+'.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}" color="#51257c"><defs>{gradients}</defs>{content}</svg>')
location('palette.json').write_text(json.dumps(palette,indent=2))
location('README.md').write_text("""# Pop Rally asset library

Open index.html after extracting the entire folder. All links are local. The original AI-generated title and sky are in brand and scenery alongside their packaged WebP files. The game uses the included Fredoka font under the SIL Open Font License in font/OFL.txt.

The characters, baskets, items, interface pieces and effects are rendered with the game's own drawing routines. The transparent 384 px characters have five facial poses. For the 1600 px animation sheets, read four columns by four rows left to right, top to bottom at 24 frames per second. Each frame is 400 px square. Use the sky overlays above the original sky, with the level colour washes defined in style.css.

The WAV files include the original music loop and individual cues rendered with Web Audio. Effects in the running game change pitch with the score and combo. The kit gives one representative sound per cue. For exact dynamic animation, particles and audio use the runtime modules in the source archive. Run python3 export-assets.py from the source directory to render the library again.
""")
files=[]
for directory in ['brand','baskets','items','characters','scenery','sheets','effects','interface','icons','audio','font']:
    files+=list(sorted((out/directory).iterdir()))
manifest=[{'path':str(f.relative_to(out)),'size':f.stat().st_size,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()} for f in files]
location('manifest.json').write_text(json.dumps(manifest,indent=2))
body=['''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pop Rally • Asset library</title>
<style>@font-face{font-family:Fredoka;src:url(font/fredoka.woff2);font-weight:300 700}*{box-sizing:border-box}body{background:#fffaed;color:#382957;font:500 17px Fredoka,system-ui;margin:0}header{background:linear-gradient(#23499155,#462d9fcc),url(scenery/sky.webp) 50% 65%/cover;text-align:center;padding:22px;color:white}header img{width:min(60%,230px)}h1{margin:0}main{max-width:1160px;margin:auto;padding:16px}input{display:block;padding:12px 18px;border:2px solid #825bcb;border-radius:30px;font:inherit;width:min(96%,420px);margin:16px auto}section{display:grid;gap:15px;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr))}article{background:white;border-radius:16px;padding:10px;box-shadow:0 4px #ebe3fd;text-align:center}article img{display:block;object-fit:contain;width:100%;height:144px;background:linear-gradient(#edfcff,#e5e4fb);border-radius:10px;margin-bottom:7px}article a{color:#492780;text-decoration:none;overflow-wrap:anywhere}audio{width:100%}h2{text-transform:capitalize;margin-top:26px}section.audio{grid-template-columns:repeat(auto-fit,minmax(min(262px,100%),1fr))}[hidden]{display:none}</style>
<header><img src="brand/title.webp" alt="Pop Rally"><h1>Asset library</h1><p>Choose a file to open it, or play a sound below.</p><input type="search" placeholder="Search by name, colour or type" aria-label="Filter assets"></header><main>''']
for section in dict.fromkeys(f.parent.name for f in files):
    body.append(f'<div><h2>{section}</h2><section class="{section}">')
    for f in files:
        if f.parent.name!=section:continue
        path=html.escape(str(f.relative_to(out)))
        media=f'<img loading="lazy" alt="" src="{path}">' if f.suffix in ['.png','.webp','.svg'] else ''
        preview=f'<audio controls preload="none" src="{path}"></audio>' if f.suffix=='.wav' else ''
        body.append(f'<article data-key="{path}">{preview}<a href="{path}">{media}{f.name}</a></article>')
    body.append('</section></div>')
body.append("""</main><script>document.querySelector('input').oninput=e=>{for(const a of document.querySelectorAll('article'))a.hidden=!a.dataset.key.toLowerCase().includes(e.target.value.trim().toLowerCase());for(const d of document.querySelectorAll('main>div'))d.hidden=!d.querySelector('article:not([hidden])')}</script></html>""")
location('index.html').write_text(''.join(body))
print(len(files),'media and font files exported')
