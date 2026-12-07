"""Exercise the pairing contract without provider access."""
import collections
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import compare_crew as study
from score_crew_eval import summarize


class Comparison(unittest.TestCase):
    def test_remote_model_is_rejected_before_generation(self):
        replies=[{"models":[{"name":"test","digest":"id"}]},{"remote_host":"remote","details":{"format":"gguf"}}]
        with patch.object(study,"request",side_effect=replies), self.assertRaisesRegex(ValueError,"GGUF"):
            study.local_model_identity("test")

    def test_frozen_mix(self):
        self.assertEqual(collections.Counter(k for k,_,_ in study.CASES),
                         dict(calibration=1,bug=10,feature=8,research=6,ui=6))
        self.assertEqual(len({ref for _,ref,_ in study.CASES}),31)

    def test_resume_preserves_draft_and_grading_binds_bytes(self):
        responses=[]
        def generate(model,prompt,budget):
            result=dict(text="candidate "+str(len(responses)),elapsedSeconds=1.5,
                        budget=budget,inputTokens=9,outputTokens=6,stopReason="stop")
            responses.append(result)
            if len(responses)==3:
                raise RuntimeError("reviewer disconnected")
            return result
        with tempfile.TemporaryDirectory() as temp, patch.object(study,"packet",return_value=("base","job")), \
             patch.object(study,"local_model_identity",return_value="model-id"), \
             patch.object(study,"generate",side_effect=generate):
            folder=Path(temp)/"results"
            with self.assertRaisesRegex(RuntimeError,"reviewer disconnected"):
                study.run(folder,"local",True)
            self.assertEqual(summarize(folder)["completedPairs"],0)
            study.run(folder,"local",True,True)
            study.run(folder,"local",True,True)
            self.assertEqual(len(responses),4)
            report=summarize(folder)
            self.assertEqual(report["completedPairs"],1)
            self.assertEqual(report["observedUsage"]["reviewed"]["outputTokens"],12)
            self.assertIsNone(report["acceptedMissionOutcomes"])
            case=next(p for p in folder.iterdir() if p.is_dir())
            answers=sorted(case.glob("*.answer.json"))
            grades=[]
            for path in answers:
                a=json.loads(path.read_text())
                grades.append(dict(case=case.name,id=a["id"],sha256=a["sha256"],correct=True,
                                   complete=False,verifiable=True,evidence="fixture source"))
            self.assertEqual(summarize(folder,grades)["proposalWins"]["tie"],1)
            grades[0]["sha256"]="wrong"
            with self.assertRaises(ValueError):
                summarize(folder,grades)
            answers[0].write_text(answers[0].read_text().replace("candidate","modified"))
            with self.assertRaisesRegex(ValueError,"Changed answer"):
                summarize(folder)


if __name__=="__main__":
    unittest.main()
