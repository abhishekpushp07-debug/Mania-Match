"""Refresh the plan's documentation index after saving evidence."""
import csv
from pathlib import Path

docs = Path(__file__).resolve().parents[1] / 'docs'
descriptions = {
    'README.md': 'Browse these project notes and evidence.',
    'constitution.md': 'Check the eight development rules.',
    'decisions.md': 'Read the six original technology and content choices.',
    'glossary.md': 'Look up terms in the original Build Book.',
    'open-questions.md': 'Separate recommendations from owner decisions.',
    'risks.md': 'Review risks and mitigations before release.',
    'summary.md': 'Read the original rules before applying the later colour changes.',
    'tracker.csv': 'Audit original task descriptions, local checks and blockers.',
    'versions.md': 'Reproduce the local environment.',
    'handoff/TEMPLATE.md': 'Start the next phase handoff.',
    'proof/README.md': 'Check what counts as evidence.',
}
with (docs / 'tracker.csv').open(newline='') as stream:
    rows = {row['id']: row for row in csv.DictReader(stream)}


def describe(name):
    if name in descriptions:
        return descriptions[name]
    if name.startswith("handoff/"):
        return f"Resume phase {Path(name).stem[1:]} and inspect outstanding checks."
    if name.startswith('proof/') and Path(name).stem in rows:
        row = rows[Path(name).stem]
        return f"{row['title']} · {row['kind'].lower()} evidence."
    return 'Review saved output for ' + Path(name).stem + '.'


lines = ['# Project notes', '', 'The [game](../README.md) follows the updated colour rules.', '']
for folder, label in [('', 'Plan'), ('handoff', 'Handoffs'), ('proof', 'Evidence')]:
    lines.extend(['## ' + label, ''])
    for path in sorted((docs / folder).glob('**/*' if folder else '*')):
        if path.is_file():
            name = path.relative_to(docs).as_posix()
            lines.append(f'- [{name}]({name}) — {describe(name)}')
    lines.append('')
(docs / 'README.md').write_text('\n'.join(lines))
