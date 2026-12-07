"""Prepare the historical bug as a standalone Sunny project with no solution history."""
import argparse
import json
from pathlib import Path
import subprocess
import zipfile
import tempfile
from test_project_switch_history import ROOT, FIX, TEST, NAME, git


def prepare(output):
    output.mkdir(parents=True, exist_ok=False)
    source = git("rev-parse", FIX + "^").decode().strip()
    with tempfile.TemporaryDirectory() as tmp:
        archive_path = Path(tmp) / "seed.zip"
        subprocess.run(["git","archive","--format=zip","--output",str(archive_path),source],cwd=ROOT,check=True)
        with zipfile.ZipFile(archive_path) as archive:
            archive.extractall(output)
    oracle = output / TEST
    oracle.parent.mkdir(exist_ok=True)
    oracle.write_bytes(git("show", FIX + ":" + TEST))
    package = output / "package.json"
    settings = json.loads(package.read_text(encoding="utf-8"))
    settings["scripts"]["test:project-switch"] = 'node --test --test-name-pattern="' + NAME + '" ' + TEST
    package.write_text(json.dumps(settings, indent=2)+"\n", encoding="utf-8")
    brief = {"title":"Keep Studio and Launch drafts separate",
             "objective":"In the workbench, switch from Studio to Launch, send the Launch draft and return to the new task. Preserve both projects’ ownership through delayed snapshots and restart.",
             "acceptanceCriteria":["The unsent Studio draft survives switching and sending in Launch.",
                                   "The returned task opens in Launch before the next snapshot.",
                                   "Restart reopens the reviewed project and task. Show the independent check and both attempt identities."],
             "completionBoundary":"review"}
    (output/"mission-brief.json").write_text(json.dumps(brief, indent=2)+"\n", encoding="utf-8")
    for args in (["init","-b","main"], ["add","--","."],
                 ["-c","user.name=Sunny Fixture","-c","user.email=fixture@invalid.example",
                  "-c","commit.gpgsign=false","commit","-qm","Seed isolated workbench regression"]):
        subprocess.run(["git",*args],cwd=output,check=True,stdout=subprocess.DEVNULL)
    print(json.dumps(dict(path=str(output.resolve()),source=source,
         seedCommit=subprocess.check_output(["git","rev-parse","HEAD"],cwd=output,text=True).strip(),
         liveMissionStarted=False)))


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("output",type=Path)
    prepare(parser.parse_args().output)
