"""Test the expanded Bollywood bank against examples from the build book."""

import csv
import unittest
from collections import Counter
from pathlib import Path

import bollywood


class BollywoodBankTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = Path(__file__).resolve().parents[2] / "data/printed_records.csv"
        with path.open(encoding="utf-8", newline="") as source:
            cls.rows = list(csv.DictReader(source))
        cls.matches = list(bollywood.expand(cls.rows))
        cls.by_pair = {match[:3]: match for match in cls.matches}

    def test_book_counts_and_source_references(self):
        expected = (3159, 714, 635, 714, 1866, 3050, 1695, 79, 79, 295, 295)
        self.assertEqual(Counter(match[0] for match in self.matches),
                         {f"B{i}": count for i, count in enumerate(expected, 1)})
        self.assertEqual(len(self.matches), len(self.by_pair))
        self.assertEqual(len({id(match[4]) for match in self.matches}), 1088)

    def test_appendix_examples_and_printed_song_credits(self):
        expected = [
            ("B1", "Kaho Naa Pyaar Hai", "Hrithik"),
            ("B2", "Kaho Naa Pyaar Hai", "Rakesh Roshan"),
            ("B3", "Kaho Naa Pyaar Hai", "Rajesh Roshan"),
            ("B4", "Kaho Naa Pyaar Hai", "2000"),
            ("B5", "Humko Humise Chura Lo", "Mohabbatein"),
            ("B6", "Kaho Naa Pyaar Hai", "Udit"),
            ("B7", "Kaho Naa Pyaar Hai", "Rajesh Roshan"),
            ("B8", "Ek baar jo maine commitment kar di", "Wanted"),
            ("B9", "Ek baar jo maine commitment kar di", "Salman"),
            ("B10", "Rauf Lala", "Agneepath (2010s)"),
            ("B11", "Rauf Lala", "Rishi"),
        ]
        for pair in expected:
            self.assertIn(pair, self.by_pair)
        source_row = self.by_pair[("B1", "Darr", "SRK")][4]
        self.assertEqual(source_row["row_in_section"], "283")
        self.assertIn(("B6", "Tu Mere Samne Main Tere Samne", "Lata"), self.by_pair)
        self.assertIn(("B6", "Tu Mere Samne Main Tere Samne", "Udit"), self.by_pair)
        self.assertNotIn(("B7", "Bole Chudiyan", "Jatin-Lalit"), self.by_pair)

    def test_remakes_use_consistent_decade_qualifiers(self):
        for pair in [
            ("B1", "Devdas (1950s)", "Dilip"),
            ("B1", "Devdas (2000s)", "SRK"),
            ("B4", "Devdas (2000s)", "2002"),
            ("B5", "Dola Re Dola", "Devdas (2000s)"),
            ("B8", "Kaun kambakht bardasht karne ko peeta hai", "Devdas (2000s)"),
            ("B8", "Don ko pakadna mushkil hi nahin, namumkin hai", "Don (1970s)"),
            ("B10", "Baburao Ganpatrao Apte", "Hera Pheri (2000s)"),
        ]:
            self.assertIn(pair, self.by_pair)

    def test_identical_source_row_contributes_each_match_once(self):
        source_row = self.by_pair[("B1", "Darr", "SRK")][4]
        matches = list(bollywood.expand([source_row, dict(source_row)]))
        self.assertEqual(len(matches), sum(match[4] is source_row for match in self.matches))
        self.assertTrue(all(match[4] is source_row for match in matches))


if __name__ == "__main__":
    unittest.main()
