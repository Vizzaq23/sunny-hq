"""Replay one independently written regression on both historical source trees."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
FIX = "1dccd00"
TEST = "tests/workbench-handoff.test.cjs"
NAME = "new task in project B uses B draft"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def main(output):
    output.mkdir(parents=True, exist_ok=False)
    oracle = git("show", f"{FIX}:{TEST}")
    env = dict(os.environ, NODE_PATH=str(ROOT / "node_modules"))
    records = []
    for rev in (FIX + "^", FIX):
        sha = git("rev-parse", rev).decode().strip()
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            archive = git("archive", "--format=zip", sha, "src", "desktop")
            with zipfile.ZipFile(io.BytesIO(archive)) as files:
                files.extractall(root)
            test = root / TEST
            test.parent.mkdir()
            test.write_bytes(oracle)
            run = subprocess.run(["node", "--test", "--test-reporter=tap",
                                  "--test-name-pattern=" + NAME, TEST],
                                 cwd=root, env=env, capture_output=True, timeout=90)
            log = (run.stdout + run.stderr).decode("utf-8", "replace")
            (output / (sha + ".tap")).write_text(log, encoding="utf-8")
            records.append(dict(commit=sha, exit=run.returncode))
            if rev.endswith("^"):
                assert run.returncode == 1 and "actual: 'Draft A'" in log and "expected: 'Draft B'" in log and NAME in log, log
            else:
                assert run.returncode == 0 and "# pass 1" in log and NAME in log, log
    receipt = dict(oracleSha256=hashlib.sha256(oracle).hexdigest(), checks=records,
                   liveMission=False, captainAcceptance=False)
    (output / "result.json").write_text(json.dumps(receipt, indent=2))
    print(json.dumps(receipt))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path, help="new receipt directory")
    main(parser.parse_args().output)
