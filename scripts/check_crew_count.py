"""Grade the council's answer to a scoped counting exercise independently of its reviewers.

Read a JSON case with project, rows (triples of project, ID, status) and answer from stdin.
Return 0 for a matching count and ID set, 1 for a mismatch and 2 for malformed evidence.
Only the answer above Sunny's supplied-facts section is eligible for grading.
"""
import json
import re
import sys


def grade(case):
    project, rows, answer = case["project"], case["rows"], case["answer"]
    if not isinstance(project, str) or not isinstance(rows, list) or not isinstance(answer, str):
        raise ValueError("Expected a project, source rows and answer text")
    if any(not isinstance(row, list) or len(row) != 3 or
           any(not isinstance(value, str) for value in row) for row in rows):
        raise ValueError("Each row must contain a project, item ID and status")
    expected = sorted({item for owner, item, status in rows if owner == project and status == "unread"})
    head = answer.partition("Supplied facts (quoted):")[0].replace("**", "")
    count = re.findall(r"(?im)^\s*(?:(?:project\s+)?([A-Z0-9_-]+)\s+)?count\s*[:=]\s*(\d+)\b", head)
    listed = re.findall(r"(?im)(?:^|,\s*)qualifying IDs\s*[:=]\s*([^\n]+)", head)
    if len(count) != 1 or len(listed) != 1:
        return {"passed": False, "expected": expected, "reason": "A single explicit count and ID list are required"}
    # These exercises use alphanumeric/hyphenated IDs. Ignore presentation quotes and brackets.
    tokens = re.findall(r"[A-Za-z0-9_-]+", listed[0].strip())
    actual = sorted(tokens)
    owner, number = count[0]
    scope_matches = not owner or owner == project
    passed = scope_matches and int(number) == len(expected) and actual == expected
    return {"passed": passed, "expected": expected, "reported": actual, "reported_count": int(number)}


if __name__ == "__main__":
    try:
        result = grade(json.load(sys.stdin))
    except (KeyError, ValueError, TypeError) as error:
        print(json.dumps({"error": str(error)}))
        sys.exit(2)
    print(json.dumps(result))
    sys.exit(0 if result["passed"] else 1)
