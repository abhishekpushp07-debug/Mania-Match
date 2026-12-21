import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class BankTest(unittest.TestCase):
    def test_rebuilds_both_files_from_printed_rows(self):
        with tempfile.TemporaryDirectory() as output:
            run = subprocess.run(
                [sys.executable, str(ROOT / 'tools/bank.py'), '--output', output],
                cwd=output, capture_output=True, text=True, timeout=150)
            self.assertEqual(run.returncode, 0, run.stderr)
            for summary in ['Bollywood 12581', 'Cricket 5172', 'Politics 5331', 'Total 23084']:
                self.assertIn(summary, run.stdout.splitlines())
            for name in ('matches.json', 'levels.json'):
                rebuilt = (Path(output) / name).read_bytes()
                self.assertTrue(rebuilt == (ROOT / 'data' / name).read_bytes(), name)


if __name__ == '__main__':
    unittest.main()
