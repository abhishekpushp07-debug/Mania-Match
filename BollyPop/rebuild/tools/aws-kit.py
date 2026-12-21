"""Assemble just the public game, Lambda sources and deployment tools."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED
import os
import shutil
import subprocess

root = Path(__file__).resolve().parents[1]
output = root/'.local'/'BollyPop-AWS.zip'
output.parent.mkdir(exist_ok=True)
with TemporaryDirectory() as scratch:
    stage = Path(scratch)/'BollyPop-AWS'
    stage.mkdir()
    for name in ['template.yaml', 'deploy.sh', 'verify.py', 'AWS.md']:
        shutil.copyfile(root/'server'/name, stage/name)
    for source in (root/'public').rglob('*'):
        if source.is_file() and not source.is_symlink() and source.suffix in {
            '.css','.html','.js','.mjs','.webmanifest','.svg','.png','.webp','.woff2','.txt'
        }:
            target = stage/source.relative_to(root)
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(source,target)
    for folder, modules in {
        'server': 'lambda dynamo results cloud-arena arena-store duel',
        'public': 'match-bank match-engine round-replay colour-v1 colour-v2 round-clock deals',
        'legacy': 'engine levels bollywood cricket history',
    }.items():
        target = stage/'lambda'/folder
        target.mkdir(parents=True)
        for name in modules.split():
            shutil.copyfile(root/folder/(name+'.mjs'),target/(name+'.mjs'))
    marker = 'https://bollypop-deployment.invalid'
    subprocess.run(['node', 'tools/export.mjs','--template'], cwd=root, check=True,
                   env=dict(os.environ, BOLLYPOP_LIVE_ORIGIN=marker))
    template = (root/'.local'/'portable.template').read_bytes()
    if template.count(marker.encode()) != 1:
        raise ValueError('Missing deployment placeholder')
    (stage/'portable.template').write_bytes(template)
    subprocess.run(['node','--input-type=module','-e',"await import('./server/lambda.mjs')"],
                   cwd=stage/'lambda',check=True)
    with ZipFile(output,'w',ZIP_DEFLATED) as package:
        for item in sorted(stage.rglob('*')):
            if item.is_file():
                package.write(item,item.relative_to(stage.parent))
print(output)
