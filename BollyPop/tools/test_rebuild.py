import csv
import json
from pathlib import Path
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]


class RebuildTest(unittest.TestCase):
    def test_source_edit_reaches_both_checked_files(self):
        with tempfile.TemporaryDirectory() as temp:
            sandbox = Path(temp)
            inputs = sandbox / 'source.csv'
            output = sandbox / 'unpublished draft'
            with (ROOT / 'data/printed_records.csv').open(encoding='utf-8', newline='') as stream:
                rows = list(csv.DictReader(stream))
            selected = next(r for r in rows if r['section_index'] == '5' and r['row_in_section'] == '3')
            selected['printed_record'] = selected['printed_record'].replace('Awaara', 'Awaara probe', 1)
            with inputs.open('w', encoding='utf-8', newline='') as stream:
                writer = csv.DictWriter(stream, fieldnames=rows[0].keys())
                writer.writeheader()
                writer.writerows(rows)
            args = ['bash', str(ROOT / 'tools/rebuild.sh'), str(inputs), str(output)]
            run = subprocess.run(args, cwd=temp, text=True, capture_output=True, timeout=150)
            self.assertEqual(run.returncode, 0, run.stderr)
            self.assertIn('23084 matches 3000 levels 0 problems', run.stdout)
            matches = (output / 'matches.json').read_bytes()
            levels = (output / 'levels.json').read_bytes()
            self.assertEqual(json.loads(matches)[0]['c'], 'm:Awaara probe')
            self.assertEqual(json.loads(levels)[0]['pairs'][0][0], 'm:Awaara probe')
            inputs.write_text('mode,section\n', encoding='utf-8')
            failed = subprocess.run(args, cwd=temp, capture_output=True, timeout=150)
            self.assertNotEqual(failed.returncode, 0)
            self.assertEqual(matches, (output / 'matches.json').read_bytes())
            self.assertEqual(levels, (output / 'levels.json').read_bytes())


if __name__ == '__main__':
    unittest.main()
