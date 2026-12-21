"""Offline, fail-closed tracker and evidence audit. See EVIDENCE.md."""
import argparse
import csv
import hashlib
import io
import json
import re
from pathlib import Path

FIELDS = ("phase", "pocket", "task", "status")
PHASES, POCKETS, GOAL = 150, 25, 2000


def digest(data):
    return hashlib.sha256(data).hexdigest()


def number(value, maximum):
    if not re.fullmatch(r"[0-9]+", value.strip()) or not 1 <= int(value) <= maximum:
        raise ValueError(f"Expected an integer from 1 to {maximum}, got {value!r}")
    return int(value)


def tracker(args):
    raw = args.csv.read_bytes()
    reader = csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline=""), strict=True)
    header = next(reader, [])
    columns = {field: getattr(args, field) for field in FIELDS}
    if len(set(columns.values())) != len(FIELDS) or not set(columns.values()) <= set(header):
        raise ValueError("Specify four distinct, existing CSV column names")
    if len(set(header)) != len(header) or any(not name.strip() for name in header):
        raise ValueError("Blank or duplicate CSV column names")
    tasks = {}
    for row in reader:
        if not row:
            continue
        if len(row) != len(header):
            raise ValueError(f"Wrong column count at line {reader.line_num}")
        values = dict(zip(header, row))
        phase, pocket, task, status = (values[columns[key]] for key in FIELDS)
        key = number(phase, PHASES), number(pocket, POCKETS)
        if key in tasks or not task.strip():
            raise ValueError(f"Duplicate identity or empty task at line {reader.line_num}")
        tasks[key] = {"phase": key[0], "pocket": key[1], "task": task, "status": status}
    if not tasks:
        raise ValueError("Tracker contains no tasks")
    return {"csv_sha256": digest(raw), "columns": columns}, tasks


def file_ref(name, args):
    if not isinstance(name, str) or not name.strip():
        raise ValueError("Expected a file name")
    path = Path(name).resolve(strict=True)
    relative = path.relative_to(Path.cwd())
    if not path.is_file() or path.samefile(args.csv) or path.is_relative_to(args.receipts.resolve()):
        raise ValueError(f"Expected an independent local file: {name}")
    data = path.read_bytes()
    if not data.strip():
        raise ValueError(f"Empty file: {name}")
    return {"path": str(relative), "sha256": digest(data)}


def receipt(args, source, ready, key, reviewer, check, artifact, evidence):
    if key not in ready:
        raise ValueError(f"Unknown or ineligible pocket {key}")
    if not all(isinstance(s, str) and s.strip() for s in (reviewer, check)):
        raise ValueError("Reviewer and check result are required")
    code, proof = file_ref(artifact, args), file_ref(evidence, args)
    if code["sha256"] == proof["sha256"]:
        raise ValueError("Evidence must differ from implementation")
    return dict(source, **ready[key], reviewer=reviewer, check=check, artifact=code, evidence=proof)


def encode(record):
    return (json.dumps(record, sort_keys=True, indent=2) + "\n").encode()


def audit(args):
    source, tasks = tracker(args)
    allowed = {s.strip().casefold() for s in args.ready or ["ready"]}
    if any(not s or re.search(r"\bblocked\b", s) for s in allowed):
        raise ValueError("Empty or blocked statuses cannot be marked ready")
    ready = {k: t for k, t in tasks.items() if t["status"].strip().casefold() in allowed}
    checked, proofs = set(), set()

    def accept(key, record):
        proof = record["evidence"]["sha256"]
        if key in checked or proof in proofs:
            raise ValueError(f"Duplicate receipt or reused evidence at {key}")
        checked.add(key)
        proofs.add(proof)

    directory = args.receipts
    if directory.exists():
        for path in sorted(directory.iterdir()):
            if path.is_symlink() or not path.is_file():
                raise ValueError(f"Unexpected receipt entry: {path}")
            data = path.read_bytes()
            if path.name != digest(data) + ".json":
                raise ValueError(f"Unexpected or altered receipt: {path}")
            r = json.loads(data)
            key = r["phase"], r["pocket"]
            expected = receipt(args, source, ready, key, r["reviewer"], r["check"],
                               r["artifact"]["path"], r["evidence"]["path"])
            if data != encode(expected):
                raise ValueError(f"Source, mapping, task or evidence mismatch: {path}")
            accept(key, expected)

    if args.command == "record":
        key = args.id_phase, args.id_pocket
        record = receipt(args, source, ready, key, args.reviewer, args.check,
                         args.artifact, args.evidence)
        accept(key, record)
        data = encode(record)
        directory.mkdir(parents=True, exist_ok=True)
        with (directory / (digest(data) + ".json")).open("xb") as target:
            target.write(data)

    result = dict(source, mapped=len(tasks), unmapped=PHASES * POCKETS - len(tasks),
                  skipped=len(tasks) - len(ready), pending=len(ready) - len(checked),
                  receipts_checked=len(checked), goal=GOAL, remaining=max(0, GOAL - len(checked)))
    if args.command == "list":
        result["queue"] = [ready[k] for k in sorted(ready.keys() - checked)]
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    for command in ("audit", "list", "record"):
        sub = commands.add_parser(command)
        sub.add_argument("csv", type=Path)
        for field in FIELDS:
            sub.add_argument("--" + field, required=True, metavar="COLUMN")
        sub.add_argument("--ready", action="append", metavar="STATUS")
        sub.add_argument("--receipts", type=Path, default=Path(".pocket-receipts"))
        if command == "record":
            sub.add_argument("id_phase", type=int)
            sub.add_argument("id_pocket", type=int)
            for field in ("reviewer", "check", "artifact", "evidence"):
                sub.add_argument("--" + field, required=True)
    try:
        print(json.dumps(audit(parser.parse_args()), indent=2))
    except (OSError, csv.Error, ValueError, KeyError, TypeError, RecursionError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
