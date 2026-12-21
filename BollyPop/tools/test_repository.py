"""Local repository checks. Use a disposable index for denial tests."""
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Repository(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.repo = Path(scratch.name)

    def assert_blocked(self, expected, size=0):
        shutil.copytree(ROOT / '.husky', self.repo / '.husky')
        (self.repo / 'tools').mkdir()
        shutil.copy2(ROOT / 'tools/check_staged.py', self.repo / 'tools')
        self.git('init', '-q')
        self.git('config', 'core.hooksPath', '.husky')
        sample = self.repo / 'sample'
        if size:
            with sample.open('wb') as stream:
                stream.truncate(size)
        else:
            sample.write_text('API_KEY=' + 'FAKE' * 8)
        self.git('add', '--', 'sample')
        sample.write_text('innocent unstaged change')
        commit = self.git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid',
                          'commit', '-qm', 'probe', check=False)
        self.assertNotEqual(commit.returncode, 0)
        self.assertIn(expected, commit.stderr)
        self.assertNotIn('FAKE' * 8, commit.stderr)
        self.assertNotEqual(self.git('rev-parse', '--verify', 'HEAD', check=False).returncode, 0)

    def git(self, *args, check=True):
        return subprocess.run(['git', *args], cwd=self.repo, text=True,
                              capture_output=True, check=check)

    def test_staged_secret_hidden_by_clean_worktree(self):
        self.assert_blocked('possible secret')

    def test_fifty_megabyte_blob(self):
        self.assert_blocked('large asset', 50_000_000)

    def test_duplicate_folder_roles(self):
        roles = {'app': 'frontend', 'cloud': 'backend', 'data': 'datasets',
                 'tools': 'scripts', 'android': 'mobile', 'core': 'engine', 'docs': 'documentation'}
        def duplicates(root):
            return [name for name, alias in roles.items()
                    if (root / name).is_dir() and (root / alias).is_dir()]
        self.assertEqual(duplicates(ROOT), [])
        for name in ['app', 'frontend']:
            (self.repo / name).mkdir()
        self.assertEqual(duplicates(self.repo), ['app'])

    def test_ci_scans_already_committed_files(self):
        self.git('init', '-q')
        self.git('config', 'user.email', 'local@example.invalid')
        self.git('config', 'user.name', 'Isolated test')
        (self.repo / 'dummy.txt').write_text('API_KEY=' + 'FAKE' * 8)
        self.git('add', 'dummy.txt')
        self.git('commit', '-qm', 'Create inert CI fixture')
        scan = subprocess.run(
            ['python3', str(ROOT / 'tools/check_staged.py'), '--all'],
            cwd=self.repo, text=True, capture_output=True)
        self.assertNotEqual(scan.returncode, 0)
        self.assertIn('possible secret', scan.stderr)
        self.assertNotIn('FAKE', scan.stderr)
