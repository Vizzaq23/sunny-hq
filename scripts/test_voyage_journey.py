"""Verify the sealed results after a contained journey-cue run and restart."""
import argparse
import hashlib
import json
import os
from pathlib import Path
from uuid import UUID


def require(condition, message):
    if not condition:
        raise ValueError(message)


def read_json(path):
    return json.loads(path.read_bytes())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify(root):
    root = root.resolve(strict=True)
    if os.name == "nt" and not str(root).startswith("\\\\?\\"):
        root = Path("\\\\?\\" + str(root))
    evidence = root / "evidence"
    supervisor = read_json(evidence / "supervisor-result.json")
    require(supervisor.get("scenario") == "journey-cue" and supervisor["accepted"] is True
            and supervisor["cleanup"] == "observed", "Missing successful contained journey")
    first, second = [read_json(evidence / f"phase-{n}.json") for n in (1, 2)]
    reopened = second["journey"]
    journey = first["journey"]
    require(first["pid"] != second["pid"] and reopened["zeroReplay"] is True
            and reopened["reopened"] is True and reopened["identity"] == journey["identity"],
            "Restart changed the accepted journey or replayed work")
    history = journey["history"]
    require(len(history) == 2, "Expected an initial result and one revision")
    identity = journey["identity"]
    reviews = {review["id"]: review for review in identity["reviews"]}
    hashes = []
    for attempt in history:
        result = attempt["result"]
        expected = result["ref"]["sha256"]
        workspace = root / "profile" / "execution-workspaces" / str(UUID(result["workspaceId"]))
        copies = [path for path in (workspace / ".sunny-results").glob("*/manifest.json")
                  if digest(path) == expected]
        require(len(copies) == 1, "Expected one sealed manifest matching the selected result")
        path = copies[0]
        manifest = read_json(path)
        require(manifest["attemptId"] == result["attemptId"] == attempt["epochId"],
                "Sealed result belongs to a different attempt")
        assets = {asset["path"]: asset["sha256"] for asset in manifest["artifacts"]}
        require(len(assets) == len(manifest["artifacts"]) == 2, "Unexpected fixture assets")
        for name in ("index.html", "fixture.js"):
            asset = path.parent / "assets" / name
            require(digest(asset) == assets[asset.relative_to(workspace).as_posix()],
                    f"{name} differs from the reviewed bytes")
        require(len(set(attempt["reviewIds"])) == 2, "Missing independent review records")
        for review_id in attempt["reviewIds"]:
            review = reviews[review_id]
            binding = review["reviewBinding"]
            require(review["decision"] == "approve" and binding["attemptId"] == attempt["epochId"]
                    and binding["resultId"] == result["id"] and binding["resultSha256"] == expected,
                    "Review does not bind to these bytes")
        hashes.append(expected)
    original, revision = history
    feedback = [op for op in identity["feedbackOperations"] if op["debit"]]
    require(len(feedback) == 1 and feedback[0]["resultSha256"] == hashes[0]
            and feedback[0]["priorEpochId"] == original["epochId"]
            and feedback[0]["newEpochId"] == revision["epochId"], "Feedback link changed")
    accepted = identity["acceptance"]
    require(hashes[0] != hashes[1] and accepted["attemptId"] == revision["epochId"]
            and accepted["resultId"] == revision["result"]["id"]
            and accepted["resultSha256"] == hashes[1], "Acceptance selected the wrong revision")
    return hashes


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("fixture_root", type=Path, help="Directory containing evidence and profile")
    for sha256 in verify(parser.parse_args().fixture_root):
        print(f"Verified sealed result {sha256}")
