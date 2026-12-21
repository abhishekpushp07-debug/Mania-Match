"""Measure the blocking part of the same Monsoon with full motion on a single host."""
from pathlib import Path
import statistics
import os
import json
import shutil
from playwright.sync_api import sync_playwright

CURRENT = Path(__file__).resolve().parents[1]/'.local/Mania-Match.html'
SAMPLE = """async () => {
    const q = s => document.querySelector(s);
    const click = s => q(s).click();
    q('#splash')?.click();
    await document.fonts.ready;
    click('[data-match-restart]');
    const wait = () => new Promise(resolve => {
      const board = q('.match-board');
      const observer = new MutationObserver(() => {
        if (!board.hasAttribute('aria-busy')) {
          observer.disconnect();
          resolve(performance.now());
        }
      });
      observer.observe(board, {attributeFilter:['aria-busy']});
    });
    for (const [a,b] of [[2,1],[3,8]]) {
      click('[data-index="'+a+'"]');
      click('[data-index="'+b+'"]');
      await wait();
    }
    if (q('[data-match-power]').dataset.power !== 'monsoon') throw Error('Missing power');
    const start = performance.now();
    click('[data-match-power]');
    const ms = await wait() - start;
    return {ms:Math.round(ms), score:q('[data-match-score]').innerText,
      labels:[...document.querySelectorAll('.match-cell')].map(c=>c.title).filter(Boolean)};
}"""


def measure(browser, path):
    p = browser.new_page(viewport={'width':390,'height':844}, has_touch=True, is_mobile=True)
    p.route('https://offline.invalid/', lambda r:r.fulfill(body=path.read_bytes(),content_type='text/html'))
    p.goto('https://offline.invalid/')
    attempts = [p.evaluate(SAMPLE) for _ in range(5)]
    p.close()
    durations = [s.pop('ms') for s in attempts]
    assert all(s == attempts[0] for s in attempts)
    return {**attempts[0], 'samplesMs':durations, 'medianMs':statistics.median(durations)}


if __name__ == '__main__':
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=shutil.which('chromium'))
        result = {}
        if os.getenv('BASELINE'):
            result['baseline'] = measure(b, Path(os.environ['BASELINE']))
        result['current'] = measure(b, CURRENT)
        for row in result.values():
            assert row['score'] == result['current']['score'] and row['labels'] == result['current']['labels']
        print(json.dumps(result,indent=2))
        b.close()
