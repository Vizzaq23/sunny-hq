"""Black-box checks for Sunny's local archive. Run with Python 3 and Node 24."""
import hashlib
import json
from pathlib import Path
import subprocess
import unittest

ROOT = Path(__file__).resolve().parents[1]
# Only the store is a test double. Node calls the same archive admission,
# restore and read methods used by the desktop Hub. Python owns the oracle.
DRIVER = """
const {LocalWorkHistory}=require('./desktop/local-work-history.cjs');
const input=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
let saved;
const hub={state:{localCrew:input.crew}, assertOpenForEffect(){}, markDirty(){},
  changed(){},project(id){if(!['studio','second'].includes(id))throw Error('Unknown project');},
  persist(){saved=JSON.stringify({crew:this.state.localCrew,archive:history.data});}};
const history=new LocalWorkHistory(hub,input.archive);
(async()=>{
  await history.makeRoom(input.request);
  const disk=JSON.parse(saved);
  const reopened=new LocalWorkHistory(hub,disk.archive);
  const id=disk.archive.entries.at(-1).id;
  const record=reopened.read({projectId:'studio',id});
  let denied=false;
  try{reopened.read({projectId:'second',id});}catch{denied=true;}
  console.log(JSON.stringify({disk,record,denied}));
})().catch(e=>{console.error(e.message);process.exitCode=1;});
"""


def execution(n):
    return dict(id=f"local-execution:{n}", projectId="studio", root=str(ROOT),
                crewId="franky", status="checked", files=[], edits=[], createdAt=n,
                check=dict(exitCode=0, output=f"original check {n}"))


def pipeline(n):
    return dict(schemaVersion=1, id=f"local-pipeline:{n}", projectId="studio",
                root=str(ROOT), objective=f"Saved task {n}", paths=["a.cjs"],
                newPaths=[], testPaths=[], stage="failed", revision=1, repairs=0,
                events=[], executions=[], createdAt=n)


def checksum(group):
    return hashlib.sha256(json.dumps(group, separators=(",", ":"),
                                    ensure_ascii=False).encode()).hexdigest()


class ArchiveTests(unittest.TestCase):
    def run_service(self, **payload):
        result = subprocess.run(["node", "-e", DRIVER], cwd=ROOT,
                                input=json.dumps(payload), capture_output=True,
                                encoding="utf-8", timeout=30)
        self.assertEqual(result.returncode, 0, result.stderr)
        return json.loads(result.stdout)

    def test_original_evidence_and_project_survive_reopen(self):
        rows = [execution(i) for i in range(20)]
        rows[0]["status"] = "unknown"
        out = self.run_service(crew=dict(execution=rows, pipelines=[]),
                               request=dict(executions=1))
        entry, = out["disk"]["archive"]["entries"]
        self.assertEqual(entry["group"]["executions"], [rows[1]])
        self.assertEqual(entry["sha256"], checksum(entry["group"]))
        self.assertEqual(out["disk"]["crew"]["execution"], [rows[0], *rows[2:]])
        self.assertEqual(out["record"]["executions"][0]["check"], rows[1]["check"])
        self.assertTrue(out["record"]["readOnly"])
        self.assertTrue(out["denied"])

    def test_last_archive_slot_relieves_pipeline_capacity(self):
        entries = []
        for n in range(1023):
            row = execution(n + 100)
            group = dict(pipeline=None, executions=[row])
            entries.append(dict(id=row["id"], projectId="studio", archivedAt=n,
                                sha256=checksum(group), group=group))
        standalone = execution(0)
        pipelines = [pipeline(i + 1) for i in range(20)]
        out = self.run_service(crew=dict(execution=[standalone], pipelines=pipelines),
                               archive=dict(version=1, revision=1, entries=entries),
                               request=dict(pipelines=1))
        self.assertEqual(out["disk"]["crew"]["execution"], [standalone])
        self.assertEqual(out["disk"]["crew"]["pipelines"], pipelines[1:])
        saved = out["disk"]["archive"]["entries"]
        self.assertEqual(saved[:-1], entries)
        self.assertEqual(saved[-1]["group"]["pipeline"], pipelines[0])


if __name__ == "__main__":
    unittest.main(verbosity=2)
