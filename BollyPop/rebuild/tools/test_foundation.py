"""Phase 1 checks on the written decisions and their boundaries."""
import csv
import re
from pathlib import Path
import unittest

DOCS = Path(__file__).resolve().parents[2] / 'docs'


class Foundation(unittest.TestCase):
    def test_rule_has_a_measurable_boundary(self):
        # Replacing the evidence requirement with "check thoroughly" must fail.
        line = (DOCS / 'constitution.md').read_text().split('6. ')[1].splitlines()[0]
        rule = re.compile(r'two sources.*data/verify\.csv.*before releasing')
        self.assertRegex(line, rule)
        self.assertNotRegex(line.replace('two sources', 'thoroughly'), rule)

    def test_decision_cannot_disappear(self):
        lines = (DOCS / 'decisions.md').read_text().splitlines()
        expected = ['No Unity', 'TypeScript and Canvas', 'Offline first', 'AWS', 'Indians only', 'song titles']
        def missing(records):
            dated = [item for item in records if re.match(r'^\d{4}-\d\d-\d\d — ', item)]
            return [term for term in expected if not any(term in item for item in dated)]
        self.assertEqual(missing(lines), [])
        self.assertEqual(missing([item for item in lines if 'AWS' not in item]), ['AWS'])

    def test_recommendation_is_not_owner_approval(self):
        note = (DOCS / 'open-questions.md').read_text()
        self.assertIn('ads be enabled at launch? Recommend', note)
        with (DOCS / 'tracker.csv').open(newline='') as stream:
            status = {r['id']: r for r in csv.DictReader(stream)}
        for name in ('P001.19', 'P001.20', 'P001.24', 'P001.25'):
            row = status[name]
            if row['status'] == 'Verified locally':
                evidence = (DOCS / row['proof_link']).read_text()
                self.assertRegex(evidence, r'Owner reply.*\d{4}-\d\d-\d\d')
            else:
                self.assertFalse(row['proof_link'])
                self.assertFalse(row['date'])
