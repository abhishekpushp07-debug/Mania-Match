"""Check the opening board and all catalogue labels in emulated Chromium viewports."""
import shutil
from browser import game_server, sync_playwright

SIZES = [(320,568),(360,640),(375,667),(375,705),(375,710),(390,740),(390,780),
         (390,790),(390,844),(412,915),(430,840),(430,932),(540,780),(768,1024),
         (820,1180),(1366,768),(844,390)]

# Widths measured in the original phone release before the lobby redesign.
BOARD_MIN = {320:248,360:331,375:345,390:360,412:382,430:400}

MEASURE = r"""async () => {
  const {getGroups} = await import('./match-bank.mjs');
  const labels = new Set();
  for (const topic of ['bollywood','cricket','politics']) {
    for (let level = 1; level <= 1000; level++) {
      for (const family of getGroups(topic, level)) {
        for (const text of [family.answer,...family.clues]) labels.add(text);
      }
    }
  }
  const grid = document.querySelector('.match-grid');
  const pieces = Array.from(grid.querySelectorAll('.match-piece'));
  const original = grid.innerHTML;
  const cropped = [], list = [...labels];
  for (let j = 0; j < list.length; j += pieces.length) {
    pieces.forEach((p,i) => {
      const text = list[j+i] || '';
      const label = p.querySelector('.match-tile-label');
      label.textContent = text;
      label.dataset.longWord = String(/[^\s-]{8,}/u.test(text) || text.length > 15);
      label.dataset.extraLongWord = String(/[^\s-]{12,}/u.test(text) || text.length > 24);
    });
    for (const p of pieces) {
      const label = p.querySelector('.match-tile-label');
      if (!label.textContent) continue;
      const lineHeight = parseFloat(getComputedStyle(label).lineHeight);
      if (label.scrollHeight > Math.ceil(3*lineHeight)+1 || label.scrollWidth > label.clientWidth+1)
        cropped.push(label.textContent);
    }
  }
  grid.innerHTML = original;
  return {labels:labels.size, cropped:cropped.length, examples:cropped.slice(0,5)};
}"""

with game_server() as (url, _), sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which('chromium'))
    p = b.new_page(has_touch=True, is_mobile=True, reduced_motion='reduce')
    p.goto(url)
    p.evaluate("document.querySelector('#splash').click()")
    p.evaluate('document.fonts.ready')
    for width, height in SIZES:
        p.set_viewport_size({'width':width,'height':height})
        checks = p.evaluate("""() => {
          const rect=s=>document.querySelector(s).getBoundingClientRect();
          return [document.documentElement.scrollWidth<=innerWidth,
            !document.querySelector('.versus, .arena-dialog'), rect('.match-toolbar').bottom<=innerHeight, rect('.match-board').bottom<=innerHeight,
            rect('.match-cell').width>=40, rect('.match-cell').height>=40];
        }""")
        assert all(checks), (width,height,checks)
        board = p.locator('.match-board').bounding_box()
        assert board['width'] >= BOARD_MIN.get(width, 0), (width,height,board)
    print(len(SIZES),'opening viewports with full solo board and controls visible. Minimum 40px per cell.')
    for w,h in [SIZES[0],SIZES[1],(390,844),(1366,768)]:
        p.set_viewport_size({'width':w,'height':h})
        metrics=p.evaluate(MEASURE)
        print(w,metrics,flush=True)
        assert metrics['cropped'] <= metrics['labels'] * .02
    b.close()
