"""End-to-end CLI checks using temporary synthetic data only."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

CLI = Path(__file__).with_name("pockets.py").resolve()
HEADER = "ID,Step,Work,Gate,Alias\n"
ROWS = '150,25,"demo, two",Ready,b\n1,2,"demo\none",ready,a\n2,1,x,Blocked,c\n2,2,y,Done,d\n'
COLUMNS = "--phase ID --pocket Step --task Work --status Gate".split()
REVIEW = "--reviewer Tester --check Passed --artifact app --evidence proof".split()


class PocketsTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.csv = self.root / "source.csv"
        self.csv.write_text(HEADER + ROWS, encoding="utf-8-sig")
        (self.root / "app").write_text("fixture")
        (self.root / "proof").write_text("test log")

    def cli(self, command="audit", *args, ok=True, columns=COLUMNS):
        result = subprocess.run([sys.executable, CLI, command, self.csv.name, *columns, *args],
                                capture_output=True, cwd=self.root, text=True)
        self.assertEqual(result.returncode, 0 if ok else 2, result.stderr or result.stdout)
        if ok:
            return json.loads(result.stdout)
        self.assertFalse(result.stdout)

    def test_queue_and_reaudit(self):
        result = self.cli("list")
        self.assertEqual([t["task"] for t in result["queue"]], ["demo\none", "demo, two"])
        self.assertEqual(result["skipped"], 2)
        self.assertEqual(result["unmapped"], 3746)
        self.assertEqual(result["remaining"], 2000)
        self.cli("record", "1", "2", *REVIEW)
        self.assertEqual(self.cli()["receipts_checked"], 1)
        self.assertEqual(self.cli()["remaining"], 1999)
        self.assertEqual(self.cli("list")["queue"][0]["phase"], 150)
        self.cli("record", "1", "2", *REVIEW, ok=False)
        self.cli("record", "150", "25", *REVIEW, ok=False)

    def test_malformed_source(self):
        for row in ("01,002,z,Ready,e", "0,1,z,Ready,e", "151,1,z,Ready,e",
                    "1,26,z,Ready,e", "1,3,,Ready,e", "1,3,z", '1,3,"unclosed'):
            self.csv.write_text(HEADER + ROWS + row)
            self.cli(ok=False)
        self.csv.write_text(HEADER.replace("Alias", "ID") + ROWS)
        self.cli(ok=False)

    def test_gates_and_files(self):
        self.cli("record", "2", "1", *REVIEW, ok=False)
        self.cli("list", "--ready", "blocked", ok=False)
        self.cli("record", "1", "2", *REVIEW, "--artifact", "proof", ok=False)
        self.cli("record", "1", "2", *REVIEW, "--artifact", self.csv.name, ok=False)
        self.cli("record", "1", "2", *REVIEW, "--evidence", "missing", ok=False)
        self.assertEqual(self.cli()["receipts_checked"], 0)

    def test_source_and_file_drift(self):
        self.cli("record", "1", "2", *REVIEW)
        self.cli(ok=False, columns=[c if c != "Work" else "Alias" for c in COLUMNS])
        for file in (self.csv, self.root / "app", self.root / "proof"):
            original = file.read_bytes()
            file.write_bytes(original + b"\n")
            self.cli(ok=False)
            file.write_bytes(original)

    def test_tampered_receipt_even_after_renaming(self):
        self.cli("record", "1", "2", *REVIEW)
        path, = (self.root / ".pocket-receipts").iterdir()
        data = path.read_bytes().replace(b"demo", b"fake")
        path.write_bytes(data)
        self.cli(ok=False)
        path.rename(path.with_name(hashlib.sha256(data).hexdigest() + ".json"))
        self.cli(ok=False)
