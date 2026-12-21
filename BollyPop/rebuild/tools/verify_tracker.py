"""Check the local Build Book transcript and evidence integrity, without granting credit."""
import csv
import hashlib
import io
import re
from collections import Counter
from datetime import date
from pathlib import Path

DOCS = Path(__file__).resolve().parents[2] / 'docs'
PLAN_HASH = 'd50ddbdb6d6c93b77f2bec79351bab4fa428dc3ba5d91d4ea7c9ddd114c66503'
PLAN = 'id phase pocket title kind do files check done_when page'.split()
VERIFIED = 'Verified locally'


def require(condition, where):
    if not condition:
        raise ValueError(f'Tracker check failed at {where}')


def verify_report(row, previous, docs):
    name = row['id']
    path = docs / 'proof' / f'{name}.md'
    require(row['proof_link'] == f'proof/{name}.md', name)
    require(path.resolve().parent == docs / 'proof' and path.is_file(), name)
    report = path.read_text(encoding='utf-8')
    require(report.startswith(f'# {name} ') and row['date'] in report, name)
    require(date.fromisoformat(row['date']).isoformat() == row['date'], name)
    if row['kind'] == 'Prove':
        require(previous and previous['status'] == VERIFIED, name)
        target = docs / previous['proof_link']
        digest = hashlib.sha256(target.read_bytes()).hexdigest()
        require(f']({target.name})' in report and digest in report, name)
    for link in re.findall(r'\]\(([^)]+)\)', report):
        if '://' not in link:
            target = (path.parent / link.split('#')[0]).resolve()
            require(target.is_relative_to(docs.parent) and target.exists(), f'{name} link {link}')


def review(docs=DOCS):
    with (docs / 'tracker.csv').open(encoding='utf-8', newline='') as stream:
        reader = csv.DictReader(stream)
        require(reader.fieldnames == PLAN + ['status', 'proof_link', 'date'], 'columns')
        rows = list(reader)
    require(len(rows) == 3750, 'row count')
    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=PLAN, lineterminator='\n', extrasaction='ignore')
    writer.writeheader()
    writer.writerows(rows)
    require(hashlib.sha256(output.getvalue().encode()).hexdigest() == PLAN_HASH, 'Build Book transcription')
    for i, row in enumerate(rows):
        name = row['id']
        require(None not in row and name == f'P{i // 25 + 1:03d}.{i % 25 + 1:02d}', name)
        if row['status'] == VERIFIED:
            verify_report(row, rows[i - 1] if i else None, docs)
        else:
            require(row['status'] in ('Unreviewed', 'Blocked'), name)
            require(row['proof_link'] == row['date'] == '', name)
    return Counter(row['status'] for row in rows)


if __name__ == '__main__':
    result = review()
    print(f'Build Book 3750 rows intact, {result[VERIFIED]} locally reviewed proof links, '
          f'{result["Blocked"]} blocked, {result["Unreviewed"]} unreviewed')
