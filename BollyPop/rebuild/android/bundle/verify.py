"""Assemble a base module and verify the release bundle and its test APK."""

import argparse
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

PACKAGE = "com.abhishekpushp.maniamatch"
ACTIVITY = "in.maniamatch.playtest.MainActivity"
ANDROID = "{http://schemas.android.com/apk/res/android}"
ASSET = "assets/Mania-Match.html"


def check(condition, message):
    if not condition:
        raise ValueError(message)


def make_module(linked, dex, output):
    with zipfile.ZipFile(linked) as resources, zipfile.ZipFile(output, "w") as module:
        for entry in sorted(resources.infolist(), key=lambda item: item.filename):
            if entry.is_dir():
                continue
            name = entry.filename
            if name == "AndroidManifest.xml":
                name = f"manifest/{name}"
            entry_info = zipfile.ZipInfo(name)
            entry_info.compress_type = entry.compress_type
            module.writestr(entry_info, resources.read(entry))
        dex_files = sorted(dex.glob("classes*.dex"))
        check(bool(dex_files), "D8 did not produce classes.dex")
        for file in dex_files:
            entry_info = zipfile.ZipInfo(f"dex/{file.name}")
            entry_info.compress_type = zipfile.ZIP_DEFLATED
            module.writestr(entry_info, file.read_bytes())


def verify_zip(path, html, asset, dex, required):
    with zipfile.ZipFile(path) as archive:
        names = archive.namelist()
        check(len(names) == len(set(names)), "Archive contains duplicate entries")
        check(set(required).issubset(names), "Required resources or manifest are missing")
        check(archive.testzip() is None, "Archive has an entry with a bad checksum")
        check(archive.read(asset) == html.read_bytes(), "Embedded game differs from the HTML export")
        code = archive.read(dex)
        check(bool(re.match(rb"dex\n[0-9]{3}\x00", code)), "Invalid classes.dex header")
        descriptor = f"L{ACTIVITY.replace('.', '/')};".encode("ascii")
        check(descriptor in code, "Launcher activity descriptor is missing from classes.dex")
        return names


def verify_bundle(bundle, html, manifest):
    names = verify_zip(bundle, html, f"base/{ASSET}", "base/dex/classes.dex", (
        "BundleConfig.pb", "base/manifest/AndroidManifest.xml", "base/resources.pb",
    ))
    check(not any(name.upper().startswith("META-INF/") for name in names),
          "Expected an unsigned release bundle with no META-INF signature entries")

    root = ET.parse(manifest).getroot()
    check(root.get("package") == PACKAGE, "Incorrect release application ID")
    check(root.get(ANDROID + "versionCode") == "14", "Incorrect release version code")
    check(root.get(ANDROID + "versionName") == "0.13.0", "Incorrect release version name")
    sdk = root.find("uses-sdk")
    check(sdk is not None and sdk.get(ANDROID + "minSdkVersion") == "26" and
          sdk.get(ANDROID + "targetSdkVersion") == "36", "Incorrect SDK range")
    check(not any(child.tag.startswith("uses-permission") for child in root),
          "Unexpected Android permissions")

    app = root.find("application")
    check(app is not None and app.get(ANDROID + "label") == "BollyPop", "Incorrect app title")
    check(app.get(ANDROID + "debuggable") in (None, "false"), "Release app is debuggable")
    activity = app.find("activity")
    check(activity is not None and activity.get(ANDROID + "name") == ACTIVITY and
          activity.get(ANDROID + "exported") == "true", "Incorrect launcher activity")
    check(any(intent.find(f"action[@{ANDROID}name='android.intent.action.MAIN']") is not None and
              intent.find(f"category[@{ANDROID}name='android.intent.category.LAUNCHER']") is not None
              for intent in activity.findall("intent-filter")), "Launcher intent filter is missing")
    print(f"Verified unsigned {PACKAGE} 0.13.0 (14), min SDK 26, target SDK 36, identical offline HTML.")


def verify_apk(apk, html, badging):
    verify_zip(apk, html, ASSET, "classes.dex", ("AndroidManifest.xml", "resources.arsc"))
    lines = badging.read_text(encoding="utf-8").splitlines()
    expected = (
        f"package: name='{PACKAGE}' versionCode='14' versionName='0.13.0'",
        f"launchable-activity: name='{ACTIVITY}'",
        "application-label:'BollyPop'",
        "targetSdkVersion:'36'",
    )
    for prefix in expected:
        check(any(line.startswith(prefix) for line in lines), f"APK badging is missing {prefix}")
    check(any(line in ("minSdkVersion:'26'", "sdkVersion:'26'") for line in lines),
          "APK badging is missing min SDK 26")
    check(not any(line.startswith("uses-permission") for line in lines), "Unexpected APK permissions")
    print("Verified the universal test APK manifest, resources, launcher, and offline HTML.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=("module", "bundle", "apk"))
    parser.add_argument("paths", type=Path, nargs=3)
    args = parser.parse_args()
    commands = {"module": make_module, "bundle": verify_bundle, "apk": verify_apk}
    try:
        commands[args.mode](*args.paths)
    except (OSError, ValueError, KeyError, ET.ParseError, zipfile.BadZipFile) as error:
        parser.exit(1, f"Bundle check failed: {error}\n")


if __name__ == "__main__":
    main()
