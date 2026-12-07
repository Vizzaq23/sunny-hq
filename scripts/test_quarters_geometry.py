"""Check recorded Sunny quarters geometry. Pass the package fixture's world-progress.json."""
import argparse
import json
import math
from pathlib import Path


def edges(record):
    rect = record["rect"]
    x, y, width, height = (rect[k] for k in ("x", "y", "width", "height"))
    if not all(map(math.isfinite, (x, y, width, height))) or min(width, height) <= 0:
        raise ValueError("missing or invalid label dimensions")
    return x, y, x + width, y + height


def overlap(a, b):
    width = max(0, min(a[2], b[2]) - max(a[0], b[0]))
    height = max(0, min(a[3], b[3]) - max(a[1], b[1]))
    return width * height


def verify(path):
    states = ("idle", "working", "waiting", "unknown", "failed", "ready", "accepted", "reduced-motion")
    required = {f"{state}-quarters-{size}" for state in states for size in ("full", "compact")}
    observed = set()
    failures = []
    for sample in json.loads(path.read_text(encoding="utf-8"))["samples"]:
        tag = sample["tag"]
        if tag not in required:
            continue
        if tag in observed:
            failures.append(f"{tag}: duplicate observation")
        observed.add(tag)
        captain = edges(sample["roomCaptainLabel"])
        actors = sample["roomActorLabels"]
        if len(actors) != 3:
            failures.append(f"{tag}: expected three crew labels, found {len(actors)}")
        for index, actor in enumerate(actors):
            area = overlap(captain, edges(actor))
            if area:
                failures.append(f"{tag}: crew label {index + 1} overlaps captain by {area:.3f} CSS px²")
    for tag in sorted(required - observed):
        failures.append(f"{tag}: missing observation")
    return len(observed), failures


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("receipt", type=Path)
    args = parser.parse_args()
    try:
        count, failures = verify(args.receipt)
    except (OSError, ValueError, KeyError, TypeError) as error:
        parser.exit(1, f"Invalid geometry receipt: {error}\n")
    for message in failures:
        print(message)
    print(f"{count}/16 state and size combinations recorded; {len(failures)} failures")
    raise SystemExit(bool(failures))

