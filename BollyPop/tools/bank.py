"""Recover the offline draft from the printed tables using the guide's dealer."""
import argparse
from collections import Counter
import csv
from pathlib import Path

import levels
from printed import bollywood, cricket, politics

ROOT = Path(__file__).resolve().parents[1]
# Tag words in the recovered drawing guide, in the order of the appendix.
TAGS = {
    'B': 'ma md mc my gm gs gc qm qa rm ra'.split(),
    'C': 'pt po pi np fp ep ey ev ew vk up xz'.split(),
    'P': 'ql nl bl hl ey el xk lt lj fl jz xz'.split(),
}
TOTALS = {'B': 12581, 'C': 5172, 'P': 5331}


def load(source=ROOT / 'data/printed_records.csv'):
    with source.open(encoding='utf-8', newline='') as stream:
        records = list(csv.DictReader(stream))
    matches = []
    seen = set()
    for importer in (bollywood, cricket, politics):
        for rel, clue, answer, difficulty, row in importer.expand(records):
            mode = rel[0]
            child, parent = TAGS[mode][int(rel[1:]) - 1]
            c, p = f'{child}:{clue}', f'{parent}:{answer}'
            src = 'book:{pdf_page_start}:{section_index}:{row_in_section}'.format_map(row)
            if (c, p) in seen:
                raise ValueError(f'Duplicate typed pair at {src}')
            seen.add((c, p))
            matches.append(dict(mode=mode, rel=rel, c=c, p=p, d=round(difficulty, 3), src=src))
    totals = Counter(m['mode'] for m in matches)
    if totals != TOTALS:
        raise ValueError(f'Draft differs from page 2. Found {dict(totals)}')
    return {'matches': matches, 'counts': totals}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=ROOT / 'data/printed_records.csv')
    parser.add_argument('--output', type=Path, default=ROOT / 'data')
    args = parser.parse_args()
    data = load(args.source)
    matches, boards = levels.build(data['matches'])
    levels.write_documents(args.output, matches, boards)
    counts = data['counts']
    for mode, name in zip('BCP', ('Bollywood', 'Cricket', 'Politics'), strict=True):
        print(name, counts[mode])
    print('Total', len(matches))
    print('Guide levels', len(boards))


if __name__ == '__main__':
    main()
