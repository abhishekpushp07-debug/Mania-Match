"""Reject private keys, token assignments and release binaries in the Git index."""
import os
from pathlib import PurePosixPath
import re
import subprocess
import sys

SECRET = re.compile(
    rb"-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----"
    rb"|(?:AKIA|ASIA)[A-Z0-9]{16}\b"
    rb"|(?:gh[pousr]_|github_pat_)[a-zA-Z0-9_]{30,}"
    rb"|(?i:(?:api[_-]?key|access[_-]?token|secret[_-]?key|password|token)"
    rb"""["']?\s*[:=]\s*["']?[a-z0-9+/_=.\-]{16,})"""
)
PRIVATE = {".keystore", ".jks", ".p12", ".pfx", ".key", ".pem"}


def git(*args):
    return subprocess.check_output(["git", *args])


def problem(name):
    path = PurePosixPath(name)
    if path.suffix.lower() in PRIVATE or path.name in {"id_rsa", "id_ed25519"}:
        return "signing or private key file"
    if path.name == ".env" or path.name.startswith(".env.") and path.name != ".env.example":
        return "private settings file"
    staged = ":" + name
    if int(git("cat-file", "-s", staged)) >= 50_000_000:
        return "large asset, store separately"
    if SECRET.search(git("cat-file", "blob", staged)):
        return "possible secret"
    return None


def main():
    if sys.argv[1:] == ["--all"]:
        staged = git("ls-files", "-z")
    elif len(sys.argv) == 1:
        staged = git("diff", "--cached", "--name-only", "--diff-filter=ACMRT", "-z")
    else:
        return "Usage: python3 tools/check_staged.py [--all]"
    failures = []
    for value in staged.split(b"\0"):
        if value and (reason := problem(os.fsdecode(value))):
            failures.append(f"Commit refused ({reason}) in {os.fsdecode(value)!r}")
    return "\n".join(failures) or None


if __name__ == "__main__":
    sys.exit(main())
