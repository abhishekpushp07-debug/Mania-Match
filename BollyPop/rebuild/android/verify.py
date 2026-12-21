"""Check the offline playtest APK contents. Verify its signature separately with apksig."""

import argparse
import re
import struct
import subprocess
import zipfile
from pathlib import Path

PACKAGE = "in.maniamatch.playtest"
GAME = "assets/Mania-Match.html"
REQUIRED = {GAME, "AndroidManifest.xml", "classes.dex", "resources.arsc"}
OPTIONAL = re.compile(r"res/[\w-]+/[\w.-]+\.(?:png|xml)|META-INF/(?:MANIFEST\.MF|[\w-]+\.(?:SF|RSA|DSA|EC))")


def check_archive(apk, html):
    with zipfile.ZipFile(apk) as archive:
        entries = archive.namelist()
        names = set(entries)
        if len(names) != len(entries):
            raise ValueError("Duplicate APK entries")
        if missing := REQUIRED - names:
            raise ValueError(f"Missing APK entries {sorted(missing)}")
        for name in names - REQUIRED:
            if not OPTIONAL.fullmatch(name):
                raise ValueError(f"Unexpected APK entry {name!r}")
        if bad := archive.testzip():
            raise ValueError(f"Corrupt APK entry {bad!r}")

        resources = archive.getinfo("resources.arsc")
        # Padding is stored in the ZIP local header, not necessarily in the central directory.
        with apk.open("rb") as stream:
            stream.seek(resources.header_offset + 26)
            name_size, extra_size = struct.unpack("<HH", stream.read(4))
        offset = resources.header_offset + 30 + name_size + extra_size
        if resources.compress_type != zipfile.ZIP_STORED or offset % 4:
            raise ValueError("resources.arsc must be uncompressed and aligned to four bytes")

        with archive.open("classes.dex") as dex:
            if not re.fullmatch(rb"dex\n[0-9]{3}\x00", dex.read(8)):
                raise ValueError("Invalid classes.dex header")
        game = html.read_bytes()
        if not game or archive.getinfo(GAME).file_size != len(game) or archive.read(GAME) != game:
            raise ValueError("Embedded game differs from the standalone HTML")
        if re.search(rb"""<script\b[^>]*\b(?:src\s*=|type\s*=\s*['"]?module\b)|\.mjs\b""", game, re.I):
            raise ValueError("Expected one offline HTML file without external or module scripts")


def check_manifest(apk, aapt2):
    result = subprocess.run([aapt2, "dump", "badging", apk.resolve()],
                            capture_output=True, text=True, timeout=30)
    if result.returncode:
        raise ValueError(f"aapt2 failed ({result.returncode}) {result.stderr.strip()}")
    checks = (
        (r"^package: name='([^']+)'", PACKAGE),
        (r"^launchable-activity: name='([^']+)'", PACKAGE + ".MainActivity"),
        (r"^(?:minSdkVersion|sdkVersion):'([^']+)'$", "26"),
        (r"^targetSdkVersion:'([^']+)'$", "35"),
    )
    for pattern, expected in checks:
        if re.findall(pattern, result.stdout, re.MULTILINE) != [expected]:
            raise ValueError(f"Expected exactly one {expected!r} in APK badging")
    for line in result.stdout.splitlines():
        if "permission" in line.partition(":")[0].lower():
            raise ValueError(f"Offline APK must have no permissions, found {line.strip()}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", type=Path)
    parser.add_argument("html", type=Path)
    parser.add_argument("aapt2")
    args = parser.parse_args()
    try:
        check_archive(args.apk, args.html)
        check_manifest(args.apk, args.aapt2)
    except (OSError, ValueError, RuntimeError, struct.error, zipfile.BadZipFile, subprocess.TimeoutExpired) as exc:
        parser.exit(1, f"APK verification failed: {exc}\n")
    print(f"Verified {PACKAGE} (min 26, target 35), no permissions, aligned resources, identical offline game.")


if __name__ == "__main__":
    main()
