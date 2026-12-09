"""Summarize observed proposal pairs. Optional blind grades must bind to the answer hashes."""
import argparse
import json
import re
from pathlib import Path
from compare_crew import digest, git


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def summarize(folder, grades=None, check_paths=False):
    protocol = read(folder/"protocol.json")
    grades = [] if grades is None else grades
    by_answer = {(item["case"],item["id"],item["sha256"]): item for item in grades}
    if len(by_answer) != len(grades):
        raise ValueError("Duplicate blind grade")
    used = set()
    rows = []
    totals = {arm:dict(inputTokens=0,outputTokens=0,seconds=0.0,truncatedFinals=0)
              for arm in ["direct","reviewed"]}
    wins = dict(direct=0,reviewed=0,tie=0)
    citations = {arm:0 for arm in totals}
    for case in protocol["cases"]:
        path = folder/(case["kind"]+"-"+case["ref"])
        if not path.is_dir():
            continue
        if digest((path/"brief.txt").read_text(encoding="utf-8")) != case["inputHash"]:
            raise ValueError("Changed task input: "+path.name)
        row = dict(case=path.name)
        if not all((path/(digest(case["base"]+arm)[:12]+".answer.json")).is_file()
                   for arm in totals):
            continue
        reference_paths = set(git("diff","--name-only",case["base"],case["ref"],"--","src","desktop").splitlines()) if check_paths else set()
        for arm, total in totals.items():
            stages = [read(path/(arm+"-draft.json"))]
            if arm == "reviewed":
                stages.append(read(path/"reviewer.json"))
            answer = read(path/(digest(case["base"]+arm)[:12]+".answer.json"))
            if digest(answer["answer"]) != answer["sha256"] or answer["answer"] != stages[-1]["text"]:
                raise ValueError("Changed answer: "+path.name)
            if sum(s["budget"] for s in stages) != protocol["perArmOutputLimit"]:
                raise ValueError("Unmatched output budget")
            for s in stages:
                for key in ("inputTokens","outputTokens"):
                    if type(s[key]) is not int or s[key]<0:
                        raise ValueError("Missing provider usage")
                    total[key] += s[key]
                total["seconds"] += s["elapsedSeconds"]
            total["truncatedFinals"] += stages[-1]["stopReason"] == "length"
            if check_paths:
                mentioned = set(re.findall(r"(?:src|desktop)/[\w./-]+\.(?:tsx?|cjs|css|json)\b",answer["answer"]))
                citations[arm] += bool(mentioned & reference_paths)
            grade_key = (path.name,answer["id"],answer["sha256"])
            grade = by_answer.get(grade_key)
            if grade is not None:
                if not isinstance(grade.get("evidence"),str) or not grade["evidence"].strip():
                    raise ValueError("An independent evidence note is required")
                score = [grade.get(k) for k in ("correct","complete","verifiable")]
                if any(type(i) is not bool for i in score):
                    raise ValueError("Missing criterion")
                used.add(grade_key)
                row[arm]=sum(score)
        if all(arm in row for arm in totals):
            wins["tie" if row["direct"]==row["reviewed"] else max(totals,key=row.get)] += 1
        rows.append(row)
    for total in totals.values():
        total["seconds"] = round(total["seconds"],3)
    if used != set(by_answer):
        raise ValueError("Grade does not identify a completed answer")
    return dict(frozen=len(protocol["cases"]),completedPairs=len(rows),gradedPairs=sum(wins.values()),
                proposalWins=wins,observedUsage=totals,paidApiCostUsd=protocol["paidApiCostUsd"],
                citedHistoricalChangePath=citations if check_paths else None,
                humanInterventionsDuringGeneration=0,acceptedMissionOutcomes=None,rows=rows)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("folder",type=Path)
    parser.add_argument("--grades",type=Path)
    parser.add_argument("--check-paths",action="store_true",help="count exact historical changed paths named in each answer")
    args=parser.parse_args()
    print(json.dumps(summarize(args.folder,read(args.grades) if args.grades else None,args.check_paths),indent=2))
