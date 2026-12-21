"""Check Politics against the printed CSV and the page 1140 table."""
import csv
from collections import Counter
from pathlib import Path
import unittest

import politics

BANK = Path(__file__).resolve().parents[2] / "data/printed_records.csv"


class TestPolitics(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with BANK.open(encoding="utf8", newline="") as stream:
            cls.rows = list(csv.DictReader(stream))
        cls.bank = list(politics.expand(cls.rows))
        cls.pairs = {(r, c, a) for r, c, a, _, _ in cls.bank}

    def test_page_1140_examples(self):
        pairs = [
            ("Swaraj is my birthright and I shall have it", "Tilak"),
            ("Father of the Nation", "Gandhi"),
            ("Hind Swaraj", "Gandhi"),
            ("Brahmo Samaj", "Ram Mohan Roy"),
            ("Revolt of 1857 begins", "1857"),
            ("Revolt of 1857 begins", "Mangal Pandey"),
            ("Revolt of 1857 begins", "Meerut"),
            ("Nehru", "Uttar Pradesh"),
            ("Nehru", "Prime Ministers of India"),
            ("1st Prime Minister", "Nehru"),
            ("INC", "Hand"),
            ("Article 14", "Equality before law"),
        ]
        for i, (clue, answer) in enumerate(pairs, 1):
            self.assertIn((f"P{i}", clue, answer), self.pairs)

    def test_field_handling(self):
        checks = [
            ("P7", "Gaya", "Bihar"),
            ("P7", "Tura", "Meghalaya"),
            ("P7", "Guwahati", "Assam"),
            ("P4", "BJP", "Atal"),
            ("P4", "BJP", "Advani"),
            ("P11", "CPI(M)", "Hammer, sickle and star"),
            ("P5", "BJP is founded", "1980"),
            ("P8", "Ajit Singh, uncle of Bhagat Singh", "Punjab"),
            ("P7", "Kheda", "Gujarat"),
            ("P7", "Kheda (Lok Sabha seat)", "Gujarat"),
            ("P7", "Chauri Chaura", "Gorakhpur"),
            ("P5", "Nehru becomes Prime Minister", "1947"),
            ("P5", "Nehru receives the Bharat Ratna", "1955"),
            ("P7", "Birthplace of Nehru", "Allahabad"),
            ("P7", "Memorial of Nehru", "Shanti Van"),
            ("P7", "Seat of Nehru", "Phulpur"),
        ]
        for pair in checks:
            self.assertIn(pair, self.pairs)

    def test_all_printed_rows_accounted_for(self):
        candidates = Counter()
        source_rows = [row for row in self.rows if row["mode"] == "Politics and History"]
        self.assertEqual(len(source_rows), 3396)
        for row in source_rows:
            raw = politics._matches(row, int(row["section_index"]))
            entries = [p for p in raw if p[2] != "-"]
            self.assertTrue(entries, row)
            for rel, clue, answer in entries:
                self.assertTrue(answer in row["printed_record"] or answer in row["section"], row)
                candidates[rel, clue, answer] += 1
        self.assertEqual(set(candidates), self.pairs)
        self.assertEqual(sum(candidates.values()), 5433)
        repeated = Counter()
        for (rel, clue, answer), count in candidates.items():
            if count > 1:
                repeated[rel] += count - 1
        self.assertEqual(repeated, {"P5": 11, "P7": 1, "P9": 63, "P10": 27})

    def test_source_coverage_and_deduplication(self):
        ids = {id(row) for row in self.rows if int(row["section_index"]) >= 45}
        for _, c, a, difficulty, row in self.bank:
            self.assertIn(id(row), ids)
            self.assertTrue(0 <= difficulty <= 5)
            self.assertNotEqual(c, a)
            for s in (c, a):
                self.assertTrue(s and s != "-" and s == s.strip())
        self.assertEqual({int(r["section_index"]) for *_, r in self.bank}, set(range(45, 129)))
        self.assertEqual(len(self.bank), len(self.pairs))
        expected = [135,143,265,148,778,328,956,647,1431,194,47,259]
        self.assertEqual(Counter(r for r, *_ in self.bank),
                         {f"P{i}": n for i,n in enumerate(expected, 1)})


if __name__ == "__main__":
    unittest.main()
