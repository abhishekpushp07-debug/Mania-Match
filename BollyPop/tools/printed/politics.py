"""Expand the Politics and History draft from the printed section index (p. 75).

The key is the relation and both printed card texts, not a resolved person ID.
Distinct published spellings and abbreviations survive, e.g. the Haryana first
in sections 61 and 128. Page 1140 counts agree when all of section 101 is P10
(Congress firsts), including eight place/session answers. Membership lists
are read from each member to the group. The second half of page 1140 gives
examples, but no individual difficulty scores, clue templates or source IDs.
"""

# Each of these sections consists of simple clue/answer pairs, even when
# their printed separator is a pipe instead of an arrow.
_PAIRS = {
    "P1": (45, 46, 102),
    "P2": (47, 48, 103),
    "P3": (49, 50, 51, 104),
    "P5": (105, 106, 107, 108),
    "P6": (77,),
    "P7": (57, 110, 111, 112),
    "P10": (60, 61, 101, 128),
    "P12": (70, 71, 72, 73, 74),
}
_SINGLE = {section: code for code, sections in _PAIRS.items() for section in sections}

# Distinguish the Gujarat constituencies from locations in section 112.
# Two other seats share a name with a leader or a monument in the bank.
_SEAT_CONTEXT = {"Bardoli", "Kheda", "Chidambaram", "Fatehpur Sikri"}
# These rulers are namesakes of modern politicians. Section 99 explicitly
# distinguishes Jaswant Singh of Marwar and Mir Qasim of Bengal.
_RULER_NAMESAKES = {"Jaswant Singh", "Mir Qasim"}


def _people(section, person, fields):
    if section == 56:
        kingdom, year = fields
        clue = f"{person} ({year})" if person in _RULER_NAMESAKES else person
        yield "P8", clue, kingdom
        yield "P5", f"Rule of {person} ({kingdom})", year
    elif 64 <= section <= 68:
        _, state, party = fields  # Full name is a lookup, not a second match.
        yield "P8", person, state
        yield "P9", person, party
    elif section == 69:
        birthplace, memorial, seat = fields
        yield "P7", f"Birthplace of {person}", birthplace
        yield "P7", f"Memorial of {person}", memorial
        yield "P7", f"Seat of {person}", seat
    elif section == 76:
        # The table itself says Year three times. The heading gives the order.
        pm, president, award = fields
        yield "P5", f"{person} becomes Prime Minister", pm
        yield "P5", f"{person} becomes President", president
        yield "P5", f"{person} receives the Bharat Ratna", award


def _locations(section, heading, key, fields):
    if section == 75:
        capital, year = fields
        yield "P7", f"Capital of {key}", capital
        yield "P5", f"{key} is formed", year
    elif 78 <= section <= 96:
        if section == 96:
            state, = fields
        else:
            state = heading.removeprefix("Lok Sabha seats of ")
            # Section 92's umbrella heading covers Assam and the north-east,
            # but the 14 printed seats here are the Assam constituencies.
            if section == 92:
                state = "Assam"
        clue = f"{key} (Lok Sabha seat)" if key in _SEAT_CONTEXT else key
        yield "P7", clue, state
    elif section == 97:
        count, = fields
        yield "P12", f"Rajya Sabha seats of {key}", count
    else:
        # The multi-state sections have explicit states, the rest use headings.
        state = fields[0] if fields else heading.removeprefix("Freedom fighters of ")
        yield "P8", key, state


def _events(section, key, fields):
    if 52 <= section <= 55:
        year, leaders, place = fields
        yield "P5", key, year
        for person in leaders.split(", "):
            yield "P6", key, person
        yield "P7", key, place
    elif section in (62, 63):
        if section == 62:
            symbol, founders, year = fields
            yield "P11", key, symbol
        else:
            founders, year = fields
        for founder in founders.split(", "):
            yield "P4", key, founder
        # This matches the printed event template in sections 54 and 55.
        yield "P5", f"{key} is founded", year
    elif section == 100:
        place, president = fields
        yield "P7", f"Congress session of {key}", place
        yield "P6", f"Congress session of {key}", president
    elif section == 109:
        year, pm = fields
        yield "P5", key, year
        yield "P6", key, pm


def _matches(row, section):
    separator = " → " if row["printed_format"] == "arrow" else " | "
    key, *fields = row["printed_record"].split(separator)
    if section in _SINGLE:
        answer, = fields
        yield _SINGLE[section], key, answer
    elif section in (58, 59, 98, 99):
        members, = fields
        for person in members.split(", "):
            yield "P9", person, key
    elif section in (56, 69, 76) or 64 <= section <= 68:
        yield from _people(section, key, fields)
    elif section == 75 or 78 <= section <= 97 or 113 <= section <= 127:
        yield from _locations(section, row["section"], key, fields)
    elif 52 <= section <= 55 or section in (62, 63, 100, 109):
        yield from _events(section, key, fields)
    else:
        raise ValueError(f"Unknown Politics section {section}")


def _difficulty(section, row):
    """Estimate from heading, second sets and printed order, not a book rating."""
    if section in (45, 47, 52, 58, 64):
        base = 0
    elif section in (49, 51, 55, 60, 62, 69, 70, 74, 75, 77):
        base = 1
    elif section in (53, 63, 71, 73, 97, 98) or section >= 99:
        base = 3
    else:
        base = 2
    return base + min(2, (int(row["row_in_section"]) - 1) / 40)


def expand(rows):
    """Emit each printed relation once, attaching the first occurrence as source.

    The complete bank has 11 repeated founding dates, one repeated place
    (Chauri Chaura), 63 repeated memberships and 27 repeated firsts.
    """
    seen = set()
    for row in rows:
        if row["mode"] != "Politics and History":
            continue
        section = int(row["section_index"])
        score = _difficulty(section, row)
        for code, clue, answer in _matches(row, section):
            if answer == "-":
                continue
            match = code, clue, answer
            if match not in seen:
                seen.add(match)
                yield code, clue, answer, score, row
