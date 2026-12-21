"""The release worksheet only covers captions a player can see in the current build."""
import csv
import io
from pathlib import Path
import subprocess
import unittest

BASE = Path(__file__).resolve().parents[1]


class CatalogueTest(unittest.TestCase):
    def test_distinct_captions(self):
        raw = subprocess.check_output(['node', 'tools/catalogue.mjs'], cwd=BASE, text=True)
        rows = list(csv.DictReader(io.StringIO(raw)))
        self.assertEqual(len(rows), 1125)
        self.assertEqual(len({(r['topic'], r['trivia']) for r in rows}), len(rows))
        for r in rows:
            self.assertIn(r['topic'], ['bollywood', 'politics', 'cricket'])
            self.assertTrue(r['clue'] and r['answer'] and r['trivia'])
            self.assertTrue(1 <= int(r['first_level']) <= 1000)
            self.assertGreaterEqual(int(r['appearances']), 1)
            self.assertRegex(r['book_references'], r'^p[1-9]\d* section [1-9]\d* row [1-9]\d*')
            self.assertEqual([r['source_1'], r['source_2'], r['reviewer']], ['', '', ''])
            self.assertEqual(r['status'], 'Pending')
            self.assertFalse(any(v.startswith(('=', '+', '-', '@')) for v in r.values()))
