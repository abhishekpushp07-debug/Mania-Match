import csv
import unittest
from collections import Counter
from pathlib import Path

from cricket import expand


SOURCE = Path(__file__).resolve().parents[2] / 'data/printed_records.csv'


class PrintedCricketBankTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with SOURCE.open(encoding='utf-8', newline='') as stream:
            rows = list(csv.DictReader(stream))
        cls.matches = list(expand(rows))
        cls.sources = {(rel, clue, answer): row for rel, clue, answer, _, row in cls.matches}
        cls.original_ids = {id(row) for row in rows}

    def test_printed_totals_and_original_provenance(self):
        totals = [557, 1359, 1543, 72, 169, 79, 410, 121, 265, 54, 66, 477]
        self.assertEqual(Counter(rel for rel, *_ in self.matches), {
            f'C{index}': total for index, total in enumerate(totals, start=1)
        })
        self.assertEqual(len(self.sources), len(self.matches))
        for _, clue, answer, difficulty, row in self.matches:
            self.assertIn(id(row), self.original_ids)
            self.assertNotIn(clue, ('', '-'))
            self.assertNotIn(answer, ('', '-'))
            self.assertLessEqual(0, difficulty)
            self.assertLessEqual(difficulty, 5)

    def test_examples_preserve_source_wording(self):
        for rel, clue, answer, section in [
            ('C1', 'Virat', 'Delhi', 8),
            ('C2', 'Virat', 'Batter', 8),
            ('C3', 'Rohit', 'Deccan Chargers', 8),
            ('C4', 'King Kohli', 'Virat', 8),
            ('C5', '100 international hundreds', 'Sachin', 24),
            ('C6', 'NatWest final 2002: 87 not out in the chase', 'Kaif', 26),
            ('C7', "Virat's India debut", '2008', 30),
            ('C8', "India's first Test match", "Lord's", 20),
            ('C9', 'IPL 2008 champions', 'RR', 12),
            ('C10', 'Wankhede Stadium', 'Mumbai', 22),
            ('C11', 'Jersey 10', 'Sachin', 27),
            ('C12', 'CSK', 'Chennai Super Kings', 23),
        ]:
            self.assertEqual(self.sources[rel, clue, answer]['section_index'], str(section))

    def test_reverse_squad_membership_and_wpl(self):
        self.assertEqual(self.sources['C3', 'Kapil', "India's 1983 World Cup squad"]['section_index'], '31')
        self.assertIn(('C3', 'Harmanpreet', 'MI Women'), self.sources)

    def test_duplicate_bowling_style_keeps_first_source(self):
        self.assertEqual(self.sources['C2', 'Aaron', 'RF']['section_index'], '30')
        self.assertIn(('C2', 'Aaron', 'RHB'), self.sources)

    def test_world_tournament_metadata_has_distinct_clues(self):
        self.assertIn(('C9', 'World Cup 1975 runner-up', 'Australia'), self.sources)
        self.assertIn(('C12', 'World Cup 1975 host', 'England'), self.sources)
        self.assertIn(('C12', "World Cup 1975: India's finish", 'Group stage'), self.sources)


if __name__ == '__main__':
    unittest.main()
