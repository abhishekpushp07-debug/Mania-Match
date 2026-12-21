"""Build the 3,000 offline Build Book levels from a recovered match bank."""

import json
import random
from collections import Counter, defaultdict


FRESH = {'B': 10, 'C': 5, 'P': 5}
LEVELS = 1000
MAXPAIRS, MAXGROUP = 22, 6
MODE_NO = {'B': 0, 'C': 1, 'P': 2}
REVIEW_GAPS = (1, 2, 4, 8, 16, 32, 64, 128, 256, 512)


def cap(number):
    for maximum, count in ((60, 1), (200, 2), (450, 3), (750, 4)):
        if number <= maximum:
            return count
    return 5


def target_tiles(number):
    if number <= 300:
        return 25
    return 27 if number <= 600 else 30


class BankTruth:
    def __init__(self, matches):
        self.edges = set()
        self.neighbors = defaultdict(set)
        for match in matches:
            child, parent = match['c'], match['p']
            self.edges.add((child, parent))
            self.neighbors[child].add(parent)
            self.neighbors[parent].add(child)
        self.labels = {key: key.split(':', 1)[1].lower() for key in self.neighbors}


class Level:
    def __init__(self, number, truth):
        self.number = number
        self.truth = truth
        self.rel_cap = cap(number)
        self.pairs = []
        self.parent = {}
        self.kids = Counter()
        self.keys = set()
        self.labels = set()
        self.rels = set()
        self.chains = 0
        self.neighbors = set()

    def depth_ok(self, child, parent):
        up, key = 0, parent
        while key in self.parent:
            key = self.parent[key]
            up += 1
            if key == child:
                return False
        down = 0
        if self.kids[child]:
            down = 1
            if any(self.kids[key] for key, owner in self.parent.items() if owner == child):
                down = 2
        return up + 1 + down <= 2

    def conflicts(self, key, partner):
        if key in self.keys:
            return False
        if self.truth.labels[key] in self.labels:
            return True
        if key not in self.neighbors:
            return False
        return bool((self.truth.neighbors[key] & self.keys) - {partner})

    def can_add(self, match):
        child, parent = match['c'], match['p']
        if child in self.parent or child == parent or len(self.pairs) >= MAXPAIRS:
            return False
        if match['rel'] not in self.rels and len(self.rels) >= self.rel_cap:
            return False
        if self.kids[parent] >= MAXGROUP:
            return False
        chain = self.kids[child] or parent in self.parent
        if chain and (self.number <= 150 or self.chains >= 3 or not self.depth_ok(child, parent)):
            return False
        if self.truth.labels[child] == self.truth.labels[parent]:
            return False
        if (child not in self.keys or parent not in self.keys) and (parent, child) in self.truth.edges:
            return False
        return not (self.conflicts(child, parent) or self.conflicts(parent, child))

    def add(self, match, index):
        child, parent = match['c'], match['p']
        if self.kids[child] or parent in self.parent:
            self.chains += 1
        self.pairs.append(index)
        self.parent[child] = parent
        self.kids[parent] += 1
        for key in (child, parent):
            if key not in self.keys:
                self.keys.add(key)
                self.labels.add(self.truth.labels[key])
                self.neighbors.update(self.truth.neighbors[key])
        self.rels.add(match['rel'])


def fresh_pick(level, matches, ordered, used, position):
    rank, window = 0, 80
    while position < len(ordered):
        best, best_score = None, float('-inf')
        while position < len(ordered) and rank < window:
            index = ordered[position]
            position += 1
            if index in used:
                continue
            score = -rank * 0.03
            rank += 1
            match = matches[index]
            if not level.can_add(match):
                continue
            siblings = level.kids[match['p']]
            if siblings:
                score += 2 if siblings < 4 else 0.5
            if level.number > 60 and match['rel'] not in level.rels:
                score += 1
            if score > best_score:
                best, best_score = index, score
        if best is not None:
            return best
        # A failed window has no eligible matches, so widening can resume at its end.
        window *= 2
    return None


class Reviews:
    def __init__(self, matches):
        self.matches = matches
        self.count = Counter()
        self.by_parent = defaultdict(list)
        self.by_child = defaultdict(list)
        self.by_level = {}
        self.pool = []

    def candidates(self, level, rng):
        candidates = set()
        for parent in level.kids:
            candidates.update(self.by_parent[parent][-30:])
        for gap in REVIEW_GAPS:
            if level.number > gap:
                candidates.update(self.by_level[level.number - gap])
        candidates.update(rng.sample(self.pool, min(150, len(self.pool))))
        if level.number > 150:
            for key in sorted(level.keys):
                candidates.update(self.by_child[key][-8:])
                candidates.update(self.by_parent[key][-8:])
        # Candidate order controls how the seeded review draws are assigned.
        return sorted(candidates)

    def pick(self, level, rng):
        best, best_score = None, float('-inf')
        for index in self.candidates(level, rng):
            match = self.matches[index]
            if not level.can_add(match):
                continue
            score = -0.8 * self.count[index] + rng.random() * 0.3
            if 0 < level.kids[match['p']] < 4:
                score += 3
            if level.number > 150 and (level.kids[match['c']] or match['p'] in level.parent) and level.chains < 2:
                score += 2
            if match['rel'] not in level.rels:
                score += 1.2
            if score > best_score:
                best, best_score = index, score
        return best

    def record(self, number, fresh):
        for index in fresh:
            match = self.matches[index]
            self.by_parent[match['p']].append(index)
            self.by_child[match['c']].append(index)
            self.pool.append(index)
        self.by_level[number] = fresh


def add_reviews(level, reviews, rng):
    while len(level.keys) < target_tiles(level.number) and len(level.pairs) < MAXPAIRS and reviews.pool:
        index = reviews.pick(level, rng)
        if index is None:
            break
        level.add(reviews.matches[index], index)
        reviews.count[index] += 1


def deal_mode(mode, matches, truth):
    ordered = sorted((i for i, match in enumerate(matches) if match['mode'] == mode),
                     key=lambda i: (matches[i]['d'], i))
    used = set()
    start = 0
    reviews = Reviews(matches)
    levels, ids = [], {}
    for number in range(1, LEVELS + 1):
        level = Level(number, truth)
        fresh = []
        for _ in range(FRESH[mode]):
            while start < len(ordered) and ordered[start] in used:
                start += 1
            index = fresh_pick(level, matches, ordered, used, start)
            if index is None:
                raise SystemExit(f'{mode} level {number}: only {len(fresh)} new matches fit')
            level.add(matches[index], index)
            used.add(index)
            fresh.append(index)
            ids[index] = (f'{mode}-{len(used):05d}', number)
        rng = random.Random(MODE_NO[mode] * 100000 + number)
        add_reviews(level, reviews, rng)
        reviews.record(number, fresh)
        levels.append(export_level(mode, level, matches, ids))
    spare = (index for index in ordered if index not in used)
    for serial, index in enumerate(spare, len(ids) + 1):
        ids[index] = (f'{mode}-{serial:05d}', 0)
    return levels, ids


def export_level(mode, level, matches, ids):
    fresh = FRESH[mode]
    difficulty = sum(matches[index]['d'] for index in level.pairs[:fresh]) / fresh
    return {
        'id': MODE_NO[mode] * 1000 + level.number, 'mode': mode, 'n': level.number,
        'rel': '+'.join(sorted(level.rels)), 'cols': 5, 'rows': 5, 'moves': 0, 'strikes': 5,
        'pairs': [[matches[index]['c'], matches[index]['p']] for index in level.pairs],
        'fresh': fresh, 'chains': level.chains, 'tiles': len(level.keys),
        'd': round(difficulty, 2), 'ids': [ids[index][0] for index in level.pairs],
    }


def build(matches):
    """Return (final_matches, levels) in reference order without changing the bank."""
    truth = BankTruth(matches)
    levels, ids = [], {}
    for mode in FRESH:
        dealt, assignments = deal_mode(mode, matches, truth)
        ids.update(assignments)
        levels.extend(dealt)
    final_matches = []
    for index, match in enumerate(matches):
        match_id, number = ids[index]
        final_matches.append({'id': match_id, 'mode': match['mode'], 'rel': match['rel'],
                              'c': match['c'], 'p': match['p'], 'd': match['d'],
                              'src': match['src'], 'level': number})
    final_matches.sort(key=lambda match: match['id'])
    return final_matches, levels


def write_documents(folder, matches, levels):
    folder.mkdir(parents=True, exist_ok=True)
    for name, records in (('matches.json', matches), ('levels.json', levels)):
        rows = (json.dumps(item, ensure_ascii=False, separators=(',', ':')) for item in records)
        (folder / name).write_text('[\n' + ',\n'.join(rows) + '\n]\n', encoding='utf-8')
