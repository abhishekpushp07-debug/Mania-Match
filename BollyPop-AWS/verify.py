"""Smoke test the HTTPS release and build a copy with one-tap access to its lobby."""
import http.cookiejar
import json
from pathlib import Path
import re
import sys
import time
import urllib.request


def connect(site, root=Path('.')):
    if not re.fullmatch(r'https://[a-z0-9-]+\.cloudfront\.net', site):
        raise ValueError('Expected the CloudFront origin of this deployment')
    template = (root/'portable.template').read_bytes()
    marker = b'https://bollypop-deployment.invalid'
    if template.count(marker) != 1:
        raise ValueError('Unexpected portable build')
    (root/'BollyPop-connected.html').write_bytes(template.replace(marker, site.encode()))


def verify(site):
    client = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    def fetch(path, op=None):
        request = urllib.request.Request(site+path)
        if op:
            request.add_header('Content-Type', 'application/json')
            request.data = json.dumps({'op': op}).encode()
        with client.open(request, timeout=10) as response:
            return response.read()
    for i in range(12):
        try:
            if b'BollyPop' in fetch('/') and json.loads(fetch('/health')).get('ok'):
                break
        except OSError:
            if i == 11:
                raise
        time.sleep(5)
    else:
        raise RuntimeError('The game page or health check failed')
    code = json.loads(fetch('/api/arena', 'join'))['me']
    if not re.fullmatch('[A-Z2-9]{8}', code) or json.loads(fetch('/api/arena', 'poll'))['me'] != code:
        raise RuntimeError('Lobby session did not persist')


if __name__ == '__main__':
    origin = sys.argv[1]
    verify(origin)
    connect(origin)
    print('Game and lobby verified. Share', origin + '/#friends')
    print('Optional downloadable copy at', Path('BollyPop-connected.html').resolve())
