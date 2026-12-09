"""Paired local study. Save real drafts for blind grading, never run model-authored code."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
CASES = json.loads((Path(__file__).with_name("crew-eval-cases.json")).read_text())
API = "http://127.0.0.1:11434/api/"


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT).decode("utf-8", "replace")


def digest(text):
    return hashlib.sha256(text.encode()).hexdigest()


def save(path, data):
    with path.open("x", encoding="utf-8") as handle:
        json.dump(data, handle, indent=2, ensure_ascii=False)


def request(route, payload=None):
    data = json.dumps(payload).encode() if payload is not None else None
    with urllib.request.urlopen(urllib.request.Request(API + route, data=data,
                                headers={"Content-Type": "application/json"}), timeout=240) as response:
        return json.load(response)


def local_model_identity(model):
    catalog = {item["name"]:item["digest"] for item in request("tags")["models"]}
    if model not in catalog:
        raise ValueError("Choose a downloaded local model")
    info = request("show",{"model":model})
    if info.get("remote_host") or info.get("remote_model") or info.get("details",{}).get("format") != "gguf":
        raise ValueError("Model weights could not be verified as local GGUF")
    return catalog[model]


def packet(kind, ref, brief):
    base = git("rev-parse", ref + "^").strip()
    # Only pre-change source bytes; diff coordinates select the bounded reading packet.
    files = git("diff", "--name-only", "--diff-filter=M", base, ref, "--", "src", "desktop").splitlines()
    chunks = []
    for name in files:
        if not name.endswith((".cjs", ".ts", ".tsx", ".css")) or "smoke" in name:
            continue
        diff = git("diff", "--unified=0", base, ref, "--", name)
        anchors = re.findall(r"^@@ -(\d+)", diff, re.M)
        if not anchors:
            continue
        lines = git("show", base + ":" + name).splitlines()
        for anchor in anchors[:3]:
            start = max(0, int(anchor)-3)
            chunks.append(name + "\n" + "\n".join(lines[start:start+5])[:1500])
        if len(chunks) >= 6:
            break
    if not chunks:
        raise ValueError("No pre-change evidence for " + ref)
    prompt = ("Sunny HQ " + kind + " assignment. " + brief + "\n"
              "Return a concrete change with exact file names and edits, or a sourced answer for research. "
              "Identify an observable check. You have only the pre-change excerpts below.\n" +
              "\n\n".join(chunks)[:8500])
    return base, prompt


def generate(model, prompt, budget):
    start = time.monotonic()
    result = request("generate", {"model":model, "prompt":prompt, "stream":False,
                     "options":{"temperature":0, "seed":42, "num_ctx":8192, "num_predict":budget}})
    if not result.get("done") or not result.get("response","").strip():
        raise RuntimeError("Provider returned no completed answer")
    return dict(text=result["response"], elapsedSeconds=round(time.monotonic()-start,3),
                inputTokens=result.get("prompt_eval_count"), outputTokens=result.get("eval_count"),
                stopReason=result.get("done_reason"), budget=budget)


def stage(path, model, prompt, budget):
    if path.exists():
        saved = json.loads(path.read_text(encoding="utf-8"))
        if saved["budget"] != budget or not saved["text"]:
            raise ValueError("Invalid saved stage")
        return saved
    result = generate(model,prompt,budget)
    save(path,result)
    return result


def run(output, model, calibration, resume=False, tokens=512):
    if not 128 <= tokens <= 4096 or tokens % 2:
        raise ValueError('Use an even per-arm output budget from 128 through 4096')
    selected = [item for item in CASES if (item[0]=="calibration")==calibration]
    identity = local_model_identity(model)
    # Freeze every packet before the first answer is observed.
    cases = [(kind, ref, *packet(kind,ref,brief)) for kind,ref,brief in selected]
    output.mkdir(parents=True, exist_ok=resume)
    protocol = dict(model=model,modelDigest=identity,perArmOutputLimit=tokens,
         contextLimit=8192,provider="loopback Ollama",paidApiCostUsd=0,electricityCostUsd=None,
         grading="Blind human grading of proposals. Acceptance, applied results and full crew routing unmeasured.",
         cases=[dict(kind=k,ref=r,base=b,inputHash=digest(p)) for k,r,b,p in cases])
    record = output/"protocol.json"
    if resume:
        if json.loads(record.read_text(encoding="utf-8")) != protocol:
            raise ValueError("Model, budget or source differs from the saved study")
    else:
        save(record, protocol)
    for ordinal,(kind,ref,base,prompt) in enumerate(cases):
        folder = output / (kind+"-"+ref)
        folder.mkdir(exist_ok=resume)
        brief = folder/"brief.txt"
        if brief.exists():
            if brief.read_text(encoding="utf-8") != prompt:
                raise ValueError("Saved brief changed")
        else:
            brief.write_text(prompt,encoding="utf-8")
        # Alternate run order. The independent reviewer gets a fresh request with the first draft.
        arms = ["direct","reviewed"] if ordinal%2==0 else ["reviewed","direct"]
        for arm in arms:
            draft = folder/(arm+"-draft.json")
            first = stage(draft, model, prompt, tokens if arm=="direct" else tokens//2)
            final = first
            if arm=="reviewed":
                final = stage(folder/"reviewer.json",model,prompt+"\nIndependently inspect this draft. Return the complete corrected answer.\n"
                              +first["text"],tokens//2)
            label = digest(base+arm)[:12]
            target = folder/(label+".answer.json")
            answer = dict(id=label,answer=final["text"],sha256=digest(final["text"]))
            if target.exists():
                if json.loads(target.read_text(encoding="utf-8")) != answer:
                    raise ValueError("Saved answer changed")
            else:
                save(target,answer)
        print(kind,ref,"paired",flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output",type=Path)
    parser.add_argument("--model",default="qwen2.5-coder:14b")
    parser.add_argument("--calibration",action="store_true")
    parser.add_argument("--resume",action="store_true",help="continue the same frozen study")
    parser.add_argument("--tokens",type=int,default=512,help="total output-token budget per arm")
    args=parser.parse_args()
    run(args.output,args.model,args.calibration,args.resume,args.tokens)
