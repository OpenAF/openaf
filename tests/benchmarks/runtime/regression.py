"""Summarize six actual suite files. Never infer success from the launcher exit code."""
from collections import Counter
import json
from pathlib import Path
import sys

root = Path(__file__).parent
files = sys.argv[1:]
if len(files) != 6:
    raise SystemExit("Supply baseline and five sequential result files")
commits = ["2ab2cb82", "f860ca15", "b2162e8f", "74bcbe12", "5e3f4c06", "75f7d0d4"]
runs = []
ids = set()
for sha, file in zip(commits, files):
    data = json.loads(Path(file).read_text())
    assert data["complete"] is True and not data["infrastructureErrors"]
    assert data["runId"] not in ids
    ids.add(data["runId"])
    counts = Counter(r["status"] for r in data["records"])
    assert data["count"] == len(data["records"]) > 0
    assert data["pass"] == counts["PASS"]
    assert data["skip"] == counts["SKIP"] + counts["TODO"]
    assert data["fail"] == data["count"] - data["pass"] - data["skip"]
    names = Counter(r["name"] for r in data["records"])
    if runs:
        assert baseline == names
    else:
        baseline = names
    stats = {k:data[k] for k in ["runId","complete","count","pass","fail","skip","asserts","exitCode"]}
    stats["sha"] = sha
    stats["failures"] = [
        {"name":r["name"],"status":r["status"],"messages":[e["message"] for e in r["errors"]]}
        for r in data["records"] if r["status"] not in ("PASS","SKIP","TODO")
    ]
    runs.append(stats)
(root / "regression.json").write_text(json.dumps(runs, indent=2)+"\n")
