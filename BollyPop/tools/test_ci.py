"""Offline checks for integration gates. Requires PyYAML for the workflow reader."""
from pathlib import Path
import os
import shutil
import subprocess
import tempfile
import unittest

import yaml


ROOT = Path(__file__).resolve().parents[1]
FLOW = yaml.load((ROOT / '.github/workflows/ci.yml').read_text(), Loader=yaml.BaseLoader)
JOB = FLOW['jobs']['verify']
STEPS = JOB['steps']


def isolated(case):
    temp = tempfile.TemporaryDirectory()
    case.addCleanup(temp.cleanup)
    work = Path(temp.name)
    for name in ['core', 'app', 'cloud']:
        shutil.copytree(ROOT / name, work / name, ignore=shutil.ignore_patterns('node_modules'))
    shutil.copy(ROOT / 'package.json', work)
    (work / 'data').mkdir()
    shutil.copy(ROOT / 'data/matches.json', work / 'data')
    return work


def run_core(work):
    command = next(step['run'] for step in STEPS
                   if step.get('name') == 'Run core tests with coverage')
    if command != 'npm test -w core':
        raise ValueError('Unexpected coverage command')
    return subprocess.run(command.split(), cwd=work, text=True, timeout=20, capture_output=True,
                          env=dict(os.environ, CI='true', npm_config_offline='true'))


class Workflow(unittest.TestCase):
    def test_no_fork_or_path_filter_skips_coverage(self):
        self.assertEqual(FLOW['on'], {'push': '', 'pull_request': ''})
        self.assertEqual(FLOW['permissions'], {'contents': 'read'})
        for item in [JOB, *STEPS]:
            self.assertNotIn('if', item)
            self.assertNotIn('continue-on-error', item)
        self.assertFalse(any('secrets.' in str(step) for step in STEPS))

    def test_previous_success_does_not_hide_broken_data(self):
        self.assertFalse(any('cache' in str(step.get('uses', '')) for step in STEPS))
        work = isolated(self)
        green = run_core(work)
        self.assertEqual(green.returncode, 0, green.stderr)
        (work / 'data/matches.json').write_text('[]')
        red = run_core(work)
        self.assertNotEqual(red.returncode, 0)
        self.assertIn('23,084 printed pairs', red.stdout)

    def test_first_failure_of_a_flaky_check_is_visible(self):
        work = isolated(self)
        (work / 'core/test/unstable.test.ts').write_text("""
import {test} from 'node:test';
import {existsSync,writeFileSync} from 'node:fs';
test('fails on the first run',()=>{
  if(!existsSync('ran')){
    writeFileSync('ran','1');
    throw new Error('deliberate flaky fixture');
  }
});
""")
        failed = run_core(work)
        self.assertNotEqual(failed.returncode, 0)
        self.assertIn('deliberate flaky fixture', failed.stdout)
        rerun = run_core(work)
        self.assertEqual(rerun.returncode, 0, rerun.stderr)


if __name__ == '__main__':
    unittest.main()
