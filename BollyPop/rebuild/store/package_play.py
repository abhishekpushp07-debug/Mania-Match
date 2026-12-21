"""Collect the reviewed Google Play assets after signing and capturing screenshots."""
import argparse
from hashlib import sha256
from pathlib import Path
import re
import ssl
import struct
import subprocess
from zipfile import ZipFile, ZIP_DEFLATED

STORE = Path(__file__).resolve().parent
ROOT = STORE.parent
MEDIA = ROOT / '.local/store-media'
SCREENS = ['bollywood-1', 'first-blast', 'cricket-51', 'politics-205',
           'bollywood-33', 'trivia', 'level-clear', 'map']


def image(path, width, height):
    data = path.read_bytes()
    if (data[:8] != b'\x89PNG\r\n\x1a\n' or struct.unpack('>II', data[16:24]) != (width, height)
            or len(data) >= 8_000_000):
        raise ValueError(f'Check PNG size or format for {path.name}')
    return data


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('release', type=Path, help='Directory containing the signed bundle, public certificate and trivia worksheet')
    parser.add_argument('--version', default='14')
    args = parser.parse_args()
    name = 'BollyPop-v' + args.version
    signed = args.release / (name + '-upload.aab')
    cert = args.release / (name + '-upload-cert.pem')
    review = args.release / (name + '-trivia-review.csv')
    with ZipFile(signed) as z:
        if z.testzip() or z.read('base/assets/Mania-Match.html') != (ROOT/'.local/Mania-Match.html').read_bytes():
            raise ValueError('Signed bundle must embed the current export')
    # The kit contains the public X.509 certificate only.
    pem = cert.read_text()
    if not re.fullmatch(r'-----BEGIN CERTIFICATE-----[A-Za-z0-9/+=\s]+-----END CERTIFICATE-----\s*', pem):
        raise ValueError('Expected a single public certificate')
    fingerprint = sha256(ssl.PEM_cert_to_DER_cert(pem)).hexdigest().upper()
    checklist = (STORE/'PLAY-CONSOLE.md').read_text()
    if ':'.join(re.findall('..', fingerprint)) not in checklist or signed.name not in checklist:
        raise ValueError('Review certificate or signed bundle name in PLAY-CONSOLE.md')
    entries = {signed.name: signed.read_bytes(), 'verification/'+cert.name: cert.read_bytes(),
               'review/'+review.name: review.read_bytes(), 'PLAY-CONSOLE.md': checklist.encode()}
    for file in ['LISTING.md', 'RELEASE.md', 'privacy-draft.html', 'support-draft.html']:
        entries[file] = (STORE/file).read_bytes()
    listing = (STORE/'LISTING.md').read_text()
    for key, path, limit in [
        ('Name', 'title.txt', 30),
        ('Play short description', 'short_description.txt', 80),
        ('Full description', 'full_description.txt', 4000),
        ('Test release notes', 'changelogs/15.txt', 500),
    ]:
        text = listing.split('## ' + key + '\n', 1)[1].split('\n## ', 1)[0].strip()
        if not 0 < len(text) <= limit:
            raise ValueError(f'Check length of {key}')
        entries['en-US/'+path] = (text+'\n').encode()
    icon = ROOT/'public/icons/icon-512.png'
    image(icon, 512, 512)
    # Preserve the design and add a fully opaque alpha channel for a 32-bit PNG.
    png = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(icon), '-pix_fmt', 'rgba',
                                   '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'])
    if png[24:26] != bytes([8, 6]) or len(png) > 1_048_576:
        raise ValueError('Check 32-bit store icon')
    entries['en-US/images/icon.png'] = png
    entries['en-US/images/featureGraphic.png'] = image(MEDIA/'feature-1024x500.png', 1024, 500)
    for i, scene in enumerate(SCREENS, 1):
        entries[f'en-US/images/phoneScreenshots/{i:02d}-{scene}.png'] = image(MEDIA/f'360-{scene}.png', 1080, 1920)
    entries['SHA256SUMS'] = ''.join(f'{sha256(data).hexdigest()}  {file}\n' for file,data in sorted(entries.items())).encode()
    dest = args.release / (name+'-Store-Kit.zip')
    with ZipFile(dest, 'w', ZIP_DEFLATED) as z:
        for file, data in entries.items():
            z.writestr(file, data)
    with ZipFile(dest) as z:
        if z.testzip() or z.read(signed.name) != signed.read_bytes():
            raise ValueError('Check final archive')
    print(f'{dest.name} contains {len(SCREENS)} phone screenshots and one signed AAB.')


if __name__ == '__main__':
    main()
