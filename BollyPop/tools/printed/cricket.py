"""Expand the printed Cricket draft from Build Book pages 33–49.

The appendix gives relation directions and examples. Its totals reconcile when
teams and squads both feed C3, awards, tournament captains and runners-up
feed C9, and only populated fields contribute a pair. C5 also covers printed
player identifications in the roles, families and trademarks section.

Fields are preserved as printed. Only the IPL and WPL team lists, nickname
lists and squad membership lists are separated at commas. Context comes from
printed column headings where a row gives several answers for one topic.
Difficulty is a rough estimate based on section subject and source order.
"""


# Section index maps to the names of fields following player, full name,
# state team and role. The WPL teams use the same relation as IPL teams.
PLAYER_FIELDS = {
    8: ('teams', 'nicknames'),
    9: ('teams', 'nicknames'),
    10: ('nicknames',),
    11: ('teams', 'nicknames'),
    36: ('teams', 'batting hand'),
    42: ('batting hand',),
}

PAIR_SECTIONS = {
    12: 'C9',  # IPL champions
    13: 'C9',  # IPL runners-up
    14: 'C9',  # World Cup winners, 50 overs
    15: 'C9',  # T20 World Cup winners
    16: 'C9',  # Champions Trophy, WTC, Asia Cup and other winners
    17: 'C9',  # Ranji Trophy champions
    18: 'C9',  # IPL season awards
    19: 'C9',  # India's World Cup captains
    21: 'C7',  # More years to remember
    22: 'C10',  # Grounds and cities
    24: 'C5',  # Famous feats
    25: 'C5',  # Tournament heroes
    26: 'C6',  # Match moments and heroes
    27: 'C11',  # Numbers that mean one player
    28: 'C12',  # Trophies
    29: 'C12',  # Books, films and words
    33: 'C5',  # Off-field roles, families, trademarks and records
    34: 'C9',  # Other domestic champions
    35: 'C12',  # Cricket words and numbers
    37: 'C5',  # Domestic feats
    39: 'C9',  # Test series winners
    40: 'C7',  # Retirements and new captains
    41: 'C12',  # IPL cities, owners and related facts
    44: 'C2',  # Domestic bowling styles
}

SECTION_DIFFICULTY = {
    8: 1, 9: 1.5, 10: 2.5, 11: 2, 12: 1.5, 13: 2, 14: 2, 15: 2,
    16: 2.5, 17: 4, 18: 2.5, 19: 3, 20: 2, 21: 3, 22: 2.5, 23: 1.5,
    24: 2, 25: 3, 26: 3, 27: 2, 28: 2, 29: 2.5, 30: 3.5, 31: 3.5,
    32: 3.5, 33: 3, 34: 4, 35: 2.5, 36: 4.5, 37: 4, 38: 4,
    39: 4, 40: 3.5, 41: 3, 42: 4, 43: 3.5, 44: 4.5,
}


def _player_pairs(section, fields):
    player, _, state, role, *details = fields
    yield 'C1', player, state
    yield 'C2', player, role
    for name, value in zip(PLAYER_FIELDS[section], details, strict=True):
        if name == 'teams':
            for team in value.split(', '):
                yield 'C3', player, team
        elif name == 'nicknames':
            for nickname in value.split(', '):
                yield 'C4', nickname, player
        else:
            yield 'C2', player, value


def _field_pairs(section, fields):
    if section in PLAYER_FIELDS:
        yield from _player_pairs(section, fields)
    elif section in (20, 43):
        event, year, venue = fields
        yield 'C7', event, year
        yield 'C8', event, venue
    elif section == 23:
        team, full_name, ground = fields
        yield 'C12', team, full_name
        yield 'C12', f"{team}'s home ground", ground
    elif section == 30:
        player, hand, style, debut, town = fields
        yield 'C2', player, hand
        yield 'C2', player, style
        yield 'C7', f"{player}'s India debut", debut
        yield 'C12', f"{player}'s home town", town
    elif section in (31, 38):
        squad, members = fields
        for member in members.split(', '):
            yield 'C3', member, squad
    elif section == 32:
        tournament, host, runner_up, india_finish = fields
        yield 'C9', f'{tournament} runner-up', runner_up
        yield 'C12', f'{tournament} host', host
        yield 'C12', f"{tournament}: India's finish", india_finish
    else:
        clue, answer = fields
        yield PAIR_SECTIONS[section], clue, answer


def expand(rows):
    """Yield (relation, clue, answer, difficulty, original CSV row) records."""
    seen = set()
    for row in rows:
        if row['mode'] != 'Cricket':
            continue
        section = int(row['section_index'])
        separator = {'pipe': ' | ', 'arrow': ' → '}[row['printed_format']]
        fields = row['printed_record'].split(separator)
        difficulty = SECTION_DIFFICULTY[section]
        if section in (8, 9, 12, 24, 27) and int(row['row_in_section']) <= 10:
            difficulty -= 0.5
        for relation, clue, answer in _field_pairs(section, fields):
            if clue == '-' or answer == '-':
                continue
            key = (relation, clue.casefold(), answer.casefold())
            # Ten bowling-style pairs reappear in section 44. Keep the earlier source.
            if key in seen:
                continue
            seen.add(key)
            yield relation, clue, answer, difficulty, row
