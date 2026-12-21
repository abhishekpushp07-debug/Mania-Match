"""Exercise the real game against an isolated server in a clean browser profile."""
from contextlib import contextmanager, closing
import json
import os
from pathlib import Path
import shutil
import sqlite3
import subprocess
import tempfile

from playwright.sync_api import expect, sync_playwright
from interactions import (
    apply_hint, board_palette, card, other_topics, quick_flick, settled, start_board,
    tap_move, text_board, touch_round,
)


STARTER_SAVE = 'mania-match:match:v5:bollywood:1'
LEGACY_SAVE = 'mania-match:match:v1:bollywood:1'
LEGACY_ROUND = '{"version":2,"seed":6,"moves":[[2,1]]}'


@contextmanager
def game_server():
    with tempfile.TemporaryDirectory() as work:
        env = dict(os.environ, PORT="0", HOST="127.0.0.1",
                   RESULTS_DB_PATH=str(Path(work) / "browser.sqlite"))
        proc = subprocess.Popen(["node", "server.mjs"], cwd=Path(__file__).resolve().parents[1],
                                stdout=subprocess.PIPE, text=True, env=env)
        try:
            line = proc.stdout.readline().strip()
            assert line.startswith("BollyPop listening on http://127.0.0.1:"), line
            with closing(sqlite3.connect(env["RESULTS_DB_PATH"])) as db:
                yield line.split()[-1], db
        finally:
            proc.terminate()
            proc.wait(timeout=10)


def start(browser, url, width, height, errors, *, starter_seed=None, legacy=False):
    mobile = width < 600
    context = browser.new_context(viewport={"width": width, "height": height},
                                  is_mobile=mobile, has_touch=mobile, reduced_motion="reduce")
    page = context.new_page()
    page.set_default_timeout(8000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    if starter_seed is not None:
        page.add_init_script(f"localStorage.setItem('{STARTER_SAVE}', "
                             f"JSON.stringify({{version: 5, seed: {starter_seed}, moves: []}}));")
    if legacy:
        page.add_init_script(f"localStorage.setItem('{LEGACY_SAVE}', '{LEGACY_ROUND}');"
                             "localStorage.setItem('mania-match:match:v1', "
                             "'{\"topic\":\"bollywood\",\"stars\":{\"bollywood\":{\"1\":3}},"
                             "\"best\":{\"bollywood\":400}}');")
    page.goto(url)
    start_board(page)
    if os.getenv("CAPTURES"):
        page.screenshot(path=f"{os.environ['CAPTURES']}/match-{width}.png", full_page=True)
    return page


def saved_moves(page):
    return page.evaluate('(key) => JSON.parse(localStorage.getItem(key)).moves', STARTER_SAVE)


def desktop(page):
    sound = page.locator('#sound-toggle')
    expect(sound).to_have_attribute('aria-pressed', 'true')
    sound.click()
    expect(sound).to_have_attribute('aria-pressed', 'false')
    cells = page.locator('.match-grid .match-cell')
    palette = board_palette(page)
    initial = text_board(page)
    assert initial[3] == 'Darr' and not initial[4]
    cells.nth(2).drag_to(cells.nth(3))
    cells.nth(2).drag_to(cells.nth(4))
    assert text_board(page) == initial and not saved_moves(page)
    expect(page.locator('[data-match-moves]')).to_have_text('20')

    assert not initial[4] and not initial[9] and initial[14] and initial[19]
    cells.nth(14).drag_to(cells.nth(4))
    settled(page)
    expect(cells.nth(4)).to_have_attribute('title', initial[14])
    assert saved_moves(page) == [[14, 4]]
    cells.nth(4).drag_to(cells.nth(24))
    settled(page)
    assert text_board(page) == initial
    assert saved_moves(page) == [[14, 4], [4, 14]]

    aamir = card(page, 'Aamir Khan')
    aamir.press('Enter')
    expect(aamir).to_have_attribute('aria-pressed', 'true')
    page.keyboard.press('ArrowLeft')
    expect(cells.nth(1)).to_be_focused()
    page.keyboard.press('Enter')
    settled(page)
    expect(page.locator('[data-match-score]')).to_have_text('10')
    assert saved_moves(page)[-1] == [2, 1]
    assert all(palette[name] == style for name, style in board_palette(page).items())
    expect(cells.nth(3)).to_have_attribute('title', 'Darr')
    cells.nth(3).drag_to(cells.nth(8))
    settled(page)
    expect(page.locator('[data-match-remaining]')).to_have_text('12')
    expect(page.locator('[data-match-power]')).to_have_attribute('data-power', 'monsoon')
    before = text_board(page)
    page.locator('.match-grid .match-cell[title]').first.press('Shift+ArrowUp')
    settled(page)
    assert text_board(page) != before
    page.locator('[data-match-restart]').click()
    relief(page)


def relief(page):
    cells = page.locator('.match-grid .match-cell')
    meter = page.locator('[data-match-moves]')
    lives = page.locator('.match-hearts')
    expect(meter).to_have_text('20')
    palette = board_palette(page)
    names = text_board(page)
    assert names[3] == 'Darr' and not names[4]
    a, b = 3, 4
    for _ in range(19):
        cells.nth(a).click()
        cells.nth(b).click()
        settled(page)
        a, b = b, a
    expected = names.copy()
    expected[a], expected[b] = names[b], names[a]
    assert text_board(page) == expected
    expect(meter).to_have_text('1')
    expect(lives).to_have_attribute('aria-label', '5 of 5 lives')
    expect(page.locator('[data-match-remaining]')).to_have_text('20')
    cells.nth(a).click()
    cells.nth(b).click()
    settled(page)
    expect(page.locator(".match-hearts")).to_have_attribute("aria-label", "4 of 5 lives")
    expect(page.locator('.match-reader-title')).to_have_text('Life lost')
    expect(page.locator('.match-reader-text')).to_have_text('5 tiles cleared · no points.')
    expect(page.locator('[data-match-remaining]')).to_have_text('15')
    expect(meter).to_have_text('20')
    expect(page.locator("[data-match-score]")).to_have_text("0")
    assert all(palette[name] == style for name, style in board_palette(page).items())


def open_level(page, level):
    page.locator('#journey').click()
    page.locator('[data-journey-chapter]').select_option(str((level - 1) // 10))
    page.locator(f'[data-journey-level="{level}"]').click()
    expect(page.locator('[data-match-level]')).to_have_text(f'Level {level:,}')


def legacy_progress(page):
    assert page.evaluate('(key) => localStorage.getItem(key)', LEGACY_SAVE) == LEGACY_ROUND
    assert page.evaluate('(key) => JSON.parse(localStorage.getItem(key)).version', STARTER_SAVE) == 5
    assert not saved_moves(page)
    expect(page.locator('[data-match-score]')).to_have_text('0')
    expect(page.locator('[data-match-best]')).to_have_text('400')
    page.locator('#journey').click()
    expect(page.locator('[data-journey-level="1"]')).to_have_attribute('data-stars', '3')
    page.locator('[data-journey-close]').click()


def mobile(page, db):
    quick_flick(page)
    score = touch_round(page, resume_offline=True)
    queued = '() => Object.keys(localStorage).filter(k => k.startsWith("mania-match.pending-result.v1:")).length'
    assert page.evaluate(queued) == 1
    page.reload()
    expect(page.locator(".match-result")).to_be_visible()
    expect(page.locator('.match-result-stars')).to_have_attribute('aria-label', '3 of 3 stars')
    expect(page.locator('[data-match-score]')).to_have_text(f'{score:,}')
    assert page.evaluate(queued) == 1
    with page.expect_response("**/api/results", timeout=18_000) as posted:
        page.context.set_offline(False)
    assert posted.value.ok, posted.value.status
    rows = db.execute("SELECT score, stars FROM results WHERE mode='match:bollywood' AND number=1").fetchall()
    assert rows == [(score, 3)], rows
    page.wait_for_function(f"() => ({queued})() === 0")
    page.locator('#journey').tap()
    expect(page.locator('dialog[open]')).to_be_visible()
    expect(page.locator('[data-journey-level="1"]')).to_have_attribute('data-stars', '3')
    page.locator('[data-journey-next]').tap()
    expect(page.locator('[data-journey-level="11"]')).to_be_visible()
    page.locator('[data-journey-chapter]').select_option('99')
    page.locator('[data-journey-level="1000"]').tap()
    expect(page.locator('[data-match-level]')).to_have_text('Level 1,000')
    page.locator('#journey').tap()
    page.locator('[data-journey-chapter]').select_option('0')
    page.locator('[data-journey-level="1"]').tap()
    expect(page.locator('.match-result')).to_be_visible()
    other_topics(page)


def tier_changes(page):
    for level, minimum in [(20, 2), (21, 3), (50, 3), (51, 4), (200, 4), (201, 5), (1000, 5)]:
        open_level(page, level)
        badge = page.locator('[data-match-minimum]')
        if minimum == 2:
            expect(badge).to_be_hidden()
        else:
            expect(badge).to_be_visible()
            expect(badge).to_have_text(f'{minimum}+')
        labels = page.locator('.match-grid .match-piece').evaluate_all("""pieces =>
          pieces.map(p => p.dataset.tint)""")
        assert len(labels) >= 19 and min(labels.count(key) for key in labels) >= minimum
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.locator('[data-help]').tap()
        expect(page.locator('[data-group-rule]')).to_contain_text(f'at least {minimum} labels')
        expect(page.locator('.game-privacy')).to_contain_text('results service')
        page.locator('[data-guide-close]').tap()


def long_win(page, db):
    # Pending V6 results still use their original content bank after updating to V7.
    game = json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import {longWin} from './long-win.mjs'; console.log(JSON.stringify(longWin()));",
    ], cwd=Path(__file__).parent, text=True))
    assert len(game['moves']) == 280
    page.wait_for_function("() => !!navigator.serviceWorker.controller")
    page.context.set_offline(True)
    page.evaluate("""async game => {
      const {submitResult} = await import('/submit.mjs');
      submitResult({...game, player:JSON.parse(localStorage.getItem('mania-match-v1')).player});
    }""", game)
    queued = """() => Object.keys(localStorage).filter(key =>
      key.startsWith("mania-match.pending-result.v1:")).map(key =>
        JSON.parse(JSON.parse(localStorage.getItem(key)).body).moves.length)"""
    assert page.evaluate(queued) == [280], "The long win must be queued offline"
    page.reload()
    start_board(page)
    assert page.evaluate(queued) == [280]
    with page.expect_response("**/api/results", timeout=18_000) as response:
        page.context.set_offline(False)
    assert response.value.ok, response.value.status
    page.wait_for_function(f"() => ({queued})().length === 0")
    rows = db.execute("SELECT score, stars FROM results WHERE mode='match:politics' AND number=65").fetchall()
    assert rows == [(1490, 3)], rows
    print("Archived 280-move win survived offline reload and synced 1,490 points and three stars once.")


def small_screen(page):
    page.locator('[data-match-topic="politics"]').tap()
    open_level(page, 1000)
    expect(page.locator('.match-cell').last).to_be_in_viewport()
    expect(page.locator('[data-match-slide], [data-match-step], #match-level-input')).to_have_count(0)
    palette = board_palette(page)
    before = text_board(page)
    apply_hint(page)
    assert text_board(page) != before
    assert all(palette[name] == style for name, style in board_palette(page).items())
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


def full_motion(page):
    """A tap while the board moves must follow the tile, not its old slot."""
    tap_move(page, 2, 1)
    page.emulate_media(reduced_motion="no-preference")
    selection = page.evaluate("""() => {
      const grid = [...document.querySelectorAll('.match-grid .match-cell')];
      const fx = document.querySelector('.match-fx');
      const requestFrame = window.requestAnimationFrame;
      let effectStart;
      // Let the particle effect draw, then hold its tail midstream while
      // the independent DOM animations and buffered input settle.
      window.requestAnimationFrame = callback => {
        effectStart ??= performance.now();
        return requestFrame.call(window, now => callback(Math.min(now, effectStart + 165)));
      };
      window.restoreFrameClock = () => { window.requestAnimationFrame = requestFrame; };
      window.impacts = [];
      window.addEventListener('arcade-sound', e => {
        if (e.detail.type) window.impacts.push(e.detail.type);
      });
      window.activity = {burst: false, tail: false};
      const board = document.querySelector('.match-board');
      new MutationObserver(() => {
        if (fx.querySelector('canvas')) {
          window.activity.burst = true;
          if (!board.hasAttribute('aria-busy')) window.activity.tail = true;
        }
      }).observe(board, {childList:true,subtree:true,attributes:true,attributeFilter:['aria-busy']});
      const survivor = grid.find(cell => cell.title && cell.dataset.tint !== grid[3].dataset.tint);
      const selection = survivor.title;
      grid[3].click();
      grid[8].click();
      survivor.click();
      return selection;
    }""")
    settled(page)
    expect(page.locator('.match-cell.is-selected')).to_have_attribute('title', selection)
    expect(page.locator('[data-match-remaining]')).to_have_text('12')
    assert page.evaluate("activity.burst && activity.tail")
    assert page.evaluate("""() => {
      const canvas = document.querySelector('.match-burst');
      return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
        .some((component, index) => index % 4 === 3 && component > 0);
    }""")
    impacts = page.evaluate('impacts')
    assert len(impacts) == 2 and impacts[-1] == 'blast', impacts
    page.evaluate('restoreFrameClock()')
    expect(page.locator('.match-fx > *')).to_have_count(0)
    # Interrupt a slide, then slide a fresh board while the previous
    # animation's completion callbacks unwind. Only the new round survives.
    page.evaluate("""() => {
      const slide = direction => document.querySelector('.match-cell[title]')
        .dispatchEvent(new KeyboardEvent('keydown', {key: direction, shiftKey: true, bubbles: true}));
      slide('ArrowUp');
      document.querySelector('[data-match-restart]').click();
      slide('ArrowLeft');
    }""")
    settled(page)
    expect(page.locator('.match-fx > *')).to_have_count(0)
    expect(page.locator('.match-ghost')).to_have_count(0)
    # A fresh slide may connect another colour as it compresses the rows.
    assert page.evaluate("""async key => {
      const { replayRound } = await import('/round-replay.mjs');
      const { getGroups } = await import('/match-bank.mjs');
      const save = JSON.parse(localStorage.getItem(key));
      const { state } = replayRound(getGroups('bollywood',1), 1, save);
      return save.moves.length === 1 && save.moves[0] === 'left' &&
        +document.querySelector('[data-match-remaining]').innerText === state.remaining &&
        +document.querySelector('[data-match-score]').innerText.replaceAll(',', '') === state.score &&
        state.cells.every((t,i) => (t?.text ?? '') === document.querySelectorAll('.match-grid .match-cell')[i].title);
    }""", STARTER_SAVE)


def falling_tile(page, title):
    """Hold a visible piece below its original cell long enough to aim real input."""
    return page.wait_for_function("""title => {
      const cells = [...document.querySelectorAll('.match-grid .match-cell')];
      const cell = cells.find(candidate => candidate.title === title);
      const piece = cell?.firstElementChild;
      const downward = animation => {
        const frames = animation.effect.getKeyframes();
        const finish = frames.at(-1).transform;
        return finish && new DOMMatrix(finish).m42 > 0;
      };
      if (!piece?.getAnimations().some(downward)) return null;
      const falls = cell.parentElement.getAnimations({subtree: true}).filter(downward);
      for (const fall of falls) {
        fall.pause();
        fall.currentTime = fall.effect.getTiming().duration * .72;
      }
      window.resumeFalls = () => falls.forEach(fall => fall.play());
      const rect = piece.getBoundingClientRect();
      const y = rect.y + rect.height / 2;
      if (y <= cell.getBoundingClientRect().bottom) throw new Error('Expected the moving tile outside its starting slot');
      return { x: rect.x + rect.width / 2, y,
               pitch: cells[1].getBoundingClientRect().x - cells[0].getBoundingClientRect().x };
    }""", arg=title).json_value()


def start_fall(page):
    page.emulate_media(reduced_motion='no-preference')
    cells = page.locator('.match-grid .match-cell')
    cells.nth(7).tap()
    cells.nth(6).tap()
    return falling_tile(page, 'Aamir Khan')


def live_touch(page):
    aamir = start_fall(page)
    page.touchscreen.tap(aamir['x'], aamir['y'])
    page.evaluate('resumeFalls()')
    settled(page)
    selected = card(page, 'Aamir Khan')
    expect(selected).to_have_attribute('aria-pressed', 'true')
    expect(selected).to_have_attribute('data-index', '12')
    expect(selected).to_be_focused()
    page.keyboard.press('ArrowRight')
    expect(card(page, 'Darr')).to_be_focused()

    page.reload()
    aamir = start_fall(page)
    page.touchscreen.tap(aamir['x'], aamir['y'])
    page.keyboard.press('Escape')
    page.evaluate('resumeFalls()')
    settled(page)
    expect(page.locator('.match-cell.is-selected')).to_have_count(0)


def start_cascade(page):
    page.emulate_media(reduced_motion='reduce')
    tap_move(page, 7, 6)
    expect(card(page, 'SRK').locator('.match-piece')).to_have_attribute('data-packed', '5')
    tap_move(page, 12, 7)
    tap_move(page, 17, 12)
    power = page.locator('[data-match-power]')
    expect(power).to_have_attribute('data-power', 'monsoon')
    page.emulate_media(reduced_motion='no-preference')
    power.tap()
    return falling_tile(page, 'Lata Mangeshkar')


def live_cascade(page):
    expected = [[7, 6], [12, 7], [17, 12], 'power']
    lata = start_cascade(page)
    x, y, pitch = lata['x'], lata['y'], lata['pitch']
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x - .12 * pitch, y + .42 * pitch, steps=3)
    page.mouse.move(x + .16 * pitch, y - .88 * pitch, steps=3)
    page.mouse.up()
    page.evaluate('resumeFalls()')
    settled(page)
    moves = saved_moves(page)
    assert moves == [*expected, [15, 10]], moves
    expect(card(page, 'Lata Mangeshkar')).to_have_attribute('data-index', '10')

    page.reload()
    lata = start_cascade(page)
    x, y, pitch = lata['x'], lata['y'], lata['pitch']
    session = page.context.new_cdp_session(page)
    try:
        session.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        session.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y - pitch}]})
        session.send('Input.dispatchTouchEvent', {'type': 'touchCancel', 'touchPoints': []})
    finally:
        session.detach()
    page.evaluate('resumeFalls()')
    settled(page)
    assert saved_moves(page) == expected
    expect(page.locator('.match-cell.is-selected, .match-ghost, .match-cell.is-dragging')).to_have_count(0)

    page.reload()
    lata = start_cascade(page)
    page.touchscreen.tap(lata['x'], lata['y'])
    open_level(page, 2)
    settled(page)
    expect(page.locator('[data-match-level]')).to_have_text('Level 2')
    expect(page.locator('[data-match-score]')).to_have_text('0')
    expect(page.locator('[data-match-remaining]')).to_have_text(str(sum(map(bool, text_board(page)))))
    expect(page.locator('.match-cell.is-selected, .match-ghost, .match-cell.is-dragging, .match-fx > *')).to_have_count(0)
    open_level(page, 1)
    expect(page.locator('[data-match-remaining]')).to_have_text('7')
    expect(page.locator('.match-cell.is-selected')).to_have_count(0)
    assert saved_moves(page) == expected


def check():
    errors = []
    with game_server() as (url, db), sync_playwright() as pw:
        chromium = os.getenv("BROWSER_PATH") or shutil.which("chromium") or shutil.which("google-chrome")
        browser = pw.chromium.launch(executable_path=chromium)
        # This starter includes a two-cell lane for the blocked-drop check.
        page = start(browser, url, 1366, 768, errors, starter_seed=6)
        desktop(page)
        page.context.close()
        page = start(browser, url, 390, 844, errors)
        mobile(page, db)
        page.context.close()
        page = start(browser, url, 390, 844, errors)
        long_win(page, db)
        page.context.close()
        page = start(browser, url, 320, 568, errors)
        small_screen(page)
        tier_changes(page)
        page.context.close()
        page = start(browser, url, 390, 844, errors, legacy=True)
        legacy_progress(page)
        page.context.close()
        page = start(browser, url, 390, 844, errors, starter_seed=6)
        full_motion(page)
        page.context.close()
        page = start(browser, url, 390, 844, errors, starter_seed=6)
        live_touch(page)
        page.context.close()
        page = start(browser, url, 390, 844, errors, starter_seed=6)
        live_cascade(page)
        browser.close()
    assert not errors, errors
    print("Chromium passed. Blocked swaps, slides, stacks, live cascades, trivia, legacy progress, level 1000, and offline score replay.")


if __name__ == "__main__":
    check()
