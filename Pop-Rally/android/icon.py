"""Render an original launcher icon using the in-game tennis kitten."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width': 384, 'height': 384})
    page.set_content('<body style="margin:0"><canvas width="384" height="384"></canvas></body>')
    page.add_script_tag(content=(root.parent/'cast.mjs').read_text().replace('export ', '') + """
const ctx = document.querySelector('canvas').getContext('2d');
let bg=ctx.createLinearGradient(0,0,0,384);
bg.addColorStop(0,'#fffab1');bg.addColorStop(.42,'#ffca24');bg.addColorStop(1,'#fa6123');
ctx.fillStyle=bg;ctx.fillRect(0,0,384,384);
ctx.strokeStyle='#fff9';ctx.lineWidth=11;ctx.strokeRect(13,13,358,358);
drawPal(ctx,{id:20,tier:0,x:192,y:211,r:144,angle:-.17,kind:'ball'},0,'idle');
""")
    page.screenshot(path=root/'res/drawable-nodpi/pop_rally.png')
    browser.close()
