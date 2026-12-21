"""Input and assertions shared by live web, single-file and packaged tests."""
from math import dist
import re
from playwright.sync_api import expect


def center(locator):
    bounds = locator.bounding_box()
    assert bounds is not None
    return (bounds["x"] + bounds["width"] / 2, bounds["y"] + bounds["height"] / 2)


def drag_touch(page, origin, destination, *, cancel=False, inspect=False):
    start = center(origin)
    end = center(destination)
    session = page.context.new_cdp_session(page)

    def touch(event, f=None):
        points = []
        if f is not None:
            x, y = (a + f * (b - a) for a, b in zip(start, end))
            points.append({"x": x, "y": y, "id": 1})
        session.send("Input.dispatchTouchEvent", {"type": event, "touchPoints": points})

    try:
        touch("touchStart", 0)
        for step in range(1, 7):
            touch("touchMove", step / 6)
            page.wait_for_timeout(24)
            if inspect and step == 3:
                ghost = page.locator(".match-ghost")
                expect(ghost).to_be_visible()
                halfway = center(ghost)
        if inspect:
            expect(destination).to_have_class(re.compile(r'\bis-preview\b'))
            assert dist(center(ghost), halfway) > 8
        touch("touchCancel" if cancel else "touchEnd")
        expect(page.locator(".match-ghost")).to_have_count(0)
        settled(page)
    finally:
        session.detach()


def settled(page):
    expect(page.locator('.match-board[aria-busy="true"]')).to_have_count(0)


def text_board(page):
    names = page.locator(".match-grid .match-cell").evaluate_all("cells => cells.map(el => el.title)")
    labels = [text for text in names if text]
    assert all(not label.isdecimal() for label in labels), labels
    assert len(names) == 25 and len(labels) == len(set(labels)), names
    return names


def board_palette(page):
    """Read the rendered colour and glyph of each tile and verify their group mapping."""
    entries = page.locator('.match-grid .match-cell[title]').evaluate_all("""cells => cells.map(cell => {
        const piece = cell.querySelector('.match-piece');
        const glyph = piece.querySelector('.match-tile-icon .match-glyph');
        const bounds = glyph?.getBoundingClientRect();
        return [cell.title, piece.dataset.tint,
                getComputedStyle(piece).getPropertyValue('--drop-color').trim(),
                bounds?.width && bounds?.height ? glyph.textContent.trim() : null];
    })""")
    by_group = {}
    by_name = {}
    for name, tone, colour, glyph in entries:
        assert tone is not None and colour and glyph, (name, tone, colour, glyph)
        assert by_group.setdefault(tone, (colour, glyph)) == (colour, glyph), (name, tone)
        by_name[name] = (tone, colour, glyph)
    assert len({colour for colour, _ in by_group.values()}) == len(by_group), by_group
    assert len({glyph for _, glyph in by_group.values()}) == len(by_group), by_group
    return by_name


def card(page, label):
    return page.locator(f'.match-grid .match-cell[title="{label}"]')


def tap_move(page, a, b):
    cells = page.locator('.match-grid .match-cell')
    cells.nth(a).tap()
    cells.nth(b).tap()
    settled(page)


def route(a, b):
    if a // 5 == b // 5 and a != b:
        step = 1
    elif a % 5 == b % 5 and a != b:
        step = 5
    else:
        raise AssertionError(f'Expected a straight route from {a} to {b}')
    step = step if b > a else -step
    return list(range(a + step, b + step, step))


def apply_hint(page):
    page.locator('[data-match-hint]').tap()
    hints = page.locator('.match-cell.is-hinted')
    expect(hints).to_have_count(2)
    a, b = [int(hints.and_(page.locator(f'[data-route="{end}"]')).get_attribute('data-index'))
            for end in ('start', 'end')]
    names = text_board(page)
    path = route(a, b)
    assert names[a] and not any(names[i] for i in path), (a, b, names)
    if len(path) == 1:
        tap_move(page, a, b)
    else:
        cells = page.locator('.match-grid .match-cell')
        drag_touch(page, cells.nth(a), cells.nth(b))
    return a, b


def start_board(page):
    if page.locator('#splash').count():
        page.evaluate("document.querySelector('#splash')?.click()")
    expect(page.locator(".match-grid > button")).to_have_count(25)
    expect(page.locator(".match-cell").last).to_be_in_viewport()
    expect(page.locator("[data-match-hint]")).to_be_visible()
    expect(page.locator("[data-match-topic]")).to_have_count(3)
    expect(page.locator("#match-title")).to_have_text("Bollywood")
    expect(page.locator("[data-play]")).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    names = text_board(page)
    assert 0 < sum(map(bool, names)) < 25
    expect(page.locator('[data-match-remaining]')).to_have_text(str(sum(map(bool, names))))


def touch_round(page, *, resume_offline=False):
    """Clear the two tutorial groups through their gaps, then finish with hints."""
    start_board(page)
    # Include animation-time messages, even those gone by the end of the move.
    page.evaluate("""() => {
      window.moveMessages = [];
      const observe = new MutationObserver(records => {
        for (const {addedNodes} of records)
          for (const node of addedNodes) window.moveMessages.push(node.textContent);
      });
      for (const el of document.querySelectorAll('.match-reader, [data-match-announcement]'))
        observe.observe(el, {subtree:true, childList:true});
    }""")
    cells = page.locator('.match-grid .match-cell')
    lives = page.locator(".match-hearts")
    meter = page.locator('[data-match-moves]')
    score = page.locator("[data-match-score]")
    remaining = page.locator("[data-match-remaining]")
    power = page.locator('[data-match-power]')
    expect(lives).to_have_attribute("aria-label", "5 of 5 lives")
    expect(meter).to_have_text('20')

    original = text_board(page)
    palette = board_palette(page)
    films = ["Darr", "Swades", "DDLJ", "Chak De! India", "My Name Is Khan"]
    assert all(palette[film] == palette["SRK"] for film in films)
    assert palette["Lagaan"] == palette["Aamir Khan"] != palette["Darr"]
    expect(cells.nth(0)).to_have_attribute('title', 'Lagaan')
    expect(cells.nth(2)).to_have_attribute('title', 'Aamir Khan')
    assert not original[1] and not original[8] and original[3] == 'Darr'
    tap_move(page, 0, 2)
    assert text_board(page) == original
    tap_move(page, 2, 3)
    assert text_board(page) == original
    expect(meter).to_have_text('20')
    drag_touch(page, cells.nth(2), cells.nth(1), cancel=True, inspect=True)
    assert text_board(page) == original
    drag_touch(page, cells.nth(2), cells.nth(1), inspect=True)
    expect(score).to_have_text("10")
    expect(remaining).to_have_text("18")
    expect(meter).to_have_text('20')
    assert not {"Lagaan", "Aamir Khan"}.intersection(text_board(page))

    opened = text_board(page)
    expect(page.locator('#trivia')).not_to_be_visible()
    expect(page.locator('[data-round-fact]')).not_to_be_visible()
    assert not any('starred in' in text for text in page.evaluate("moveMessages"))
    if resume_offline:
        page.wait_for_function("() => !!navigator.serviceWorker.controller")
        page.context.set_offline(True)
        page.reload()
        expect(score).to_have_text('10')
        expect(meter).to_have_text('20')
        assert text_board(page) == opened
    page.locator('.match-facts').tap()
    trivia = page.locator('dialog#trivia[open]')
    expect(trivia).to_be_visible()
    expect(trivia.locator('li')).to_have_count(1)
    expect(trivia.locator('li').first).to_contain_text('Lagaan')
    expect(trivia.locator('li').first).to_contain_text('Aamir Khan')
    page.keyboard.press('Escape')
    expect(trivia).to_have_count(0)

    assert apply_hint(page) == (3, 8)
    assert not set(films + ["SRK"]).intersection(text_board(page))
    expect(page.locator('#trivia')).not_to_be_visible()
    expect(page.locator('.match-reader')).not_to_contain_text('starred in')
    expect(remaining).to_have_text("12")
    expect(power).to_have_attribute("data-power", "monsoon")
    page.locator('.match-facts').tap()
    expect(trivia.locator('li')).to_have_count(6)
    expect(trivia).to_contain_text("Shah Rukh Khan starred in Darr (1993).")
    trivia.locator('[data-facts-close]').tap()
    expect(trivia).to_have_count(0)
    before_power = int(remaining.inner_text())
    expect(power).to_be_enabled()
    power.tap()
    settled(page)
    expect(power).to_be_disabled()
    assert int(remaining.inner_text()) <= before_power - 6
    assert all(palette[name] == style for name, style in board_palette(page).items())
    for _ in range(100):
        if page.locator(".match-result").is_visible():
            break
        apply_hint(page)
    expect(page.locator(".match-result-title")).to_have_text("Brilliant!")
    expect(page.locator(".match-result-stars")).to_have_attribute("aria-label", "3 of 3 stars")
    expect(lives).to_have_attribute("aria-label", "5 of 5 lives")
    expect(remaining).to_have_text("0")
    expect(page.locator('[data-round-fact]')).to_be_visible()
    expect(page.locator('[data-round-fact]')).to_contain_text('Shah Rukh Khan starred in Darr (1993).')
    page.locator('[data-round-trivia]').tap()
    expect(trivia.locator('li')).to_have_count(13)
    for film in ['Darr (1993)', 'Swades', 'Dilwale Dulhania Le Jayenge', 'Chak De! India', 'My Name Is Khan']:
        expect(trivia.locator('li').filter(has_text=film)).to_have_count(1)
    trivia.locator('[data-facts-close]').tap()
    expect(trivia).to_have_count(0)
    expect(page.locator(".match-result-title")).to_have_text("Brilliant!")
    return int(score.inner_text().replace(",", ""))


def other_topics(page):
    for topic, clue, answer in [
        ("cricket", "Hitman", "Rohit Sharma"),
        ("politics", "Lotus", "BJP"),
    ]:
        page.locator(f'[data-match-topic="{topic}"]').tap()
        expect(page.locator("#match-title")).to_have_text(topic.title())
        before = sum(map(bool, text_board(page)))
        palette = board_palette(page)
        assert palette[clue] == palette[answer]
        assert apply_hint(page) == (2, 1)
        expect(page.locator("[data-match-remaining]")).to_have_text(str(before - 2))
        expect(page.locator("[data-match-score]")).to_have_text("10")
        expect(page.locator(".match-hearts")).to_have_attribute("aria-label", "5 of 5 lives")
        assert not {clue, answer}.intersection(text_board(page))
        assert all(palette[name] == style for name, style in board_palette(page).items())
    page.locator('[data-match-topic="bollywood"]').tap()
    expect(page.locator(".match-result")).to_be_visible()
    page.locator("[data-match-next]").tap()
    expect(page.locator("[data-match-level]")).to_have_text("Level 2")
    expect(page.locator(".match-cell.is-selected")).to_have_count(0)
    assert 0 < sum(map(bool, text_board(page))) < 25


def quick_flick(page):
    """A touch flick from a gap moves the board instead of picking up a tile."""
    original = text_board(page)
    palette = board_palette(page)
    tile = page.locator(".match-cell").nth
    assert not original[1]
    start = center(tile(1))
    end = center(tile(3))
    session = page.context.new_cdp_session(page)
    try:
        for event, coords in [("touchStart", start), ("touchMove", end), ("touchEnd", None)]:
            touches = [] if not coords else [{"x": coords[0], "y": coords[1], "id": 1}]
            session.send("Input.dispatchTouchEvent", {"type": event, "touchPoints": touches})
        settled(page)
    finally:
        session.detach()
    assert text_board(page) != original
    assert all(palette[name] == style for name, style in board_palette(page).items())
    expect(page.locator(".match-hearts")).to_have_attribute("aria-label", "5 of 5 lives")
    page.locator("[data-match-restart]").tap()
    expect(page.locator("[data-match-score]")).to_have_text("0")
    expect(page.locator("[data-match-remaining]")).to_have_text('20')
    assert sum(map(bool, text_board(page))) == 20
