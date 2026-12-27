"""Generate Markdown tables and standalone SVG panels from captured JSON."""
import json
from pathlib import Path
from statistics import median
from html import escape

root = Path(__file__).parent
samples = json.loads((root / "samples.json").read_text())
tables = []
panels = []


def row(label, base, candidate, field, lower=True, **filters):
    def value(key):
        data = [s[field] for s in samples[key] if all(s.get(k) == v for k, v in filters.items())]
        return median(data) if len(data) >= 2 else None

    a, b = value(base), value(candidate)
    if a is None or b is None:
        return
    change = (b / a - 1) * 100 if a else None
    verdict = "lower" if b < a else "higher" if b > a else "unchanged"
    if a and b != a:
        verdict += " (favorable)" if (b < a) == lower else " (unfavorable)"
    pct = f"{change:+.2f}%" if change is not None else "N/A"
    tables.append(f"| {label} | {a:,.2f} | {b:,.2f} | {pct} | {verdict} |")
    panels.append((label, a, b))


def section(title):
    tables.extend(["", "## " + title, "", "| Metric | Baseline | Improved | Delta % | Verdict |",
                   "|---|---:|---:|---:|---|"])


section("Parallel mapping at 100K")
for kind in ("cpu", "io", "uneven"):
    for field, label in [("rate", "items/s"), ("bytes", "allocated bytes"), ("peak", "peak heap bytes"), ("gc", "collections")]:
        row(kind + " " + label, "p0", "p1", field, field != "rate", n=100000, kind=kind)

section("Channel delivery at 10K")
for mode, key in [("Default", "c2"), ("Configured", "cb2")]:
    for kind in ("fast", "slow", "fail"):
        for field in ("rate", "p95", "peakPending"):
            row(f"{mode} {kind} {field}", "c1", key, field, field != "rate", kind=kind, n=10000)

section("AI loopback requests")
for workers in (1, 4, 8, 32):
    for field in ("connections", "rate", "p50", "p95", "p99"):
        row(f"{workers} workers {field}", "a2", "a3b", field, field != "rate", workers=workers)

section("Two local oPack archives")
for mode in ("cold", "warm", "offline"):
    samples[mode] = [s for s in samples["k4"] if s["mode"] == mode]
    row(mode + " ms", "k3", mode, "ms")

section("Independent jobs")
for n in (10, 100, 1000):
    row(f"{n} jobs ms", "j4", "j5b", "ms", n=n)
    recover = [s for s in samples["j5b"] if s["n"] == n]
    for field in ("recoveryMs", "size", "reused"):
        tables.append(f'| {n} jobs {field} | N/A | {median(s[field] for s in recover):,.2f} | N/A | New capability |')

section("Large configured channel runs")
for kind in ("fast", "slow", "fail"):
    for n in (100000,1000000):
        group = [s for s in samples["cb5"] if s["n"] == n and s["kind"] == kind]
        if len(group) < 2:
            continue
        for field in ("rate","p95","peakPending","peak"):
            tables.append(f'| {kind} {n} {field} | N/A | {median(s[field] for s in group):,.2f} | N/A | No matched baseline |')

section("Initial repeat before the missing-record fix")
for kind in ("cpu", "io", "uneven"):
    row(kind + " 10K items/s", "fp0", "fp5", "rate", False, kind=kind, n=10000)
for key in ("rate","peak"):
    row("Default fast subscriber 1K " + key, "fc0", "fc5", key, key != "rate", kind="fast", n=1000)
    row("AI pooled sequential " + key, "fa0", "fa5", key, key != "rate", workers=1)
    row("AI default sequential " + key, "fa0", "falegacy", key, key != "rate", workers=1)
row("Default 100 jobs ms", "j4", "fjlegacy", "ms", n=100)
if samples.get("fk5"):
    samples["offline5"] = [s for s in samples["fk5"] if s["mode"] == "offline"]
    row("Local archives offline ms", "fk0", "offline5", "ms")

# Keep the initial phase comparisons and chart only the matched final repeat.
panels.clear()
section("Matched repeat from upstream to final")
for field in ("rate", "bytes", "peak", "gc"):
    row("cpu " + {"rate":"items/s","bytes":"allocated bytes"}.get(field,field),
        "parallel-original","parallel-candidate",field,field != "rate",kind="cpu",n=100000)
for field in ("rate","p95","peakPending","peak"):
    row("Default fast " + field,"channel-original","channel-candidate",field,field != "rate",kind="fast",n=10000)
for workers in (1,4,8,32):
    for field in ("connections","rate","p50","p95","p99","peak"):
        row(f"{workers} workers {field}","ai-original","ai-candidate",field,field != "rate",workers=workers)
for mode in ("cold","warm","offline"):
    samples[mode] = [s for s in samples["pack-candidate"] if s["mode"] == mode]
    row(mode + " ms","pack-original",mode,"ms")
for n in (10,100,1000):
    row(f"{n} jobs ms","jobs-original","jobs-candidate","ms",n=n)
    recover = [s for s in samples["jobs-candidate"] if s["n"] == n]
    for field in ("recoveryMs", "size", "reused"):
        tables.append(f'| {n} jobs {field} | N/A | {median(s[field] for s in recover):,.2f} | N/A | New capability |')

section("Alternating order with new options disabled")
for kind in ("fast","slow","fail"):
    row("1K " + kind + " ms", "short-channel-original","short-channel-candidate","ms",kind=kind)
row("Local archive ms","short-pack-original","short-pack-candidate","ms")

section("Five warmups and ten measured 1K batches")
for kind in ("fast","slow","fail"):
    row(kind + " ms","5-warm-channel-original","5-warm-channel-candidate","ms",kind=kind)
for group, left, right in [("7","original","candidate"),("8","candidate","original")]:
    for field in ("ms","bytes"):
        row("Discarded direct call " + group + " fast " + field,group+"-warm-channel-"+left,
            group+"-warm-channel-"+right,field,kind="fast")

(root / "tables.md").write_text("# Median observations\n\nRates are per second. Percentiles use milliseconds. See [method and limitations](README.md).\n" + "\n".join(tables) + "\n")

# Independent scales preserve the units of each observation.
selected = [p for p in panels if p[0] in ("cpu items/s", "cpu allocated bytes", "Default fast p95",
            "Default fast peakPending", "1 workers connections", "1 workers rate", "offline ms", "1000 jobs ms")]
svg = ['<svg xmlns="http://www.w3.org/2000/svg" width="900" height="780" viewBox="0 0 900 780">',
       '<rect width="900" height="780" fill="#fafbff"/><g font-family="Helvetica,Arial,sans-serif" fill="#192743">',
       '<text x="30" y="40" font-weight="bold" font-size="24">OpenAF  /  ARM64 · JDK 27</text>',
       '<text x="30" y="69" font-size="16">Medians · independent scales · concurrent system load</text>',
       '<text x="570" y="40" fill="#64748b">■ Baseline</text><text x="700" y="40" fill="#00776f">■ Candidate</text>']
for i, (label, a, b) in enumerate(selected):
    x, y = 30 + 440 * (i % 2), 115 + 130 * (i // 2)
    label = label.replace("cpu ", "100K CPU  ·  ").replace("Default fast ", "10K channel  ·  ").replace("1 workers ", "AI sequential  ·  ").replace("offline ms", "oPack  ·  offline ms").replace("p95","p95 ms")
    svg.append(f'<text x="{x}" y="{y}" font-weight="bold" font-size="16">{escape(label)}</text>')
    for j, v in enumerate([a,b]):
        color = ["#64748b","#00776f"][j]
        top = y + 15 + j * 29
        svg.append(f'<rect x="{x}" y="{top}" width="{260*v/max(a,b):.2f}" height="18" rx="3" fill="{color}"/>')
        svg.append(f'<text x="{x+270}" y="{top+14}" font-size="14">{v:,.2f}</text>')
svg.append('<text x="30" y="642" font-size="17" font-weight="bold">Durable workflow  ·  1,000 jobs, four workers</text>')
jobs = [s for s in samples["jobs-candidate"] if s["n"] == 1000]
cold, resume = [median(s[key] for s in jobs) for key in ("ms", "recoveryMs")]
for i, (caption, value) in enumerate([("New run", cold), ("Resume", resume)]):
    y = 663 + i * 30
    svg.append(f'<text x="30" y="{y+14}" font-size="15">{caption}</text>')
    svg.append(f'<rect x="115" y="{y}" width="{500*value/cold}" height="18" fill="#00776f"/>')
    svg.append(f'<text x="630" y="{y+14}" font-size="15">{value:,.1f} ms</text>')
svg.append('<text x="30" y="746" font-size="15">All 1,000 completions reused. No repeated callbacks in the measured resumes.</text>')
svg.append('</g></svg>')
(root / "medians.svg").write_text("\n".join(svg))
