"""Reproduce role-specific title labels and threshold checks with the standard library."""
from pathlib import Path
import csv
import json
import math
import re
import unicodedata
from collections import Counter

HERE = Path(__file__).resolve().parent
VOCAB = json.loads((HERE / "vocabularies.json").read_text(encoding="utf8"))
PATTERNS = {k: re.compile(r"\b(?:" + v["pattern"] + r")\b") for k, v in VOCAB.items()}
SETTINGS = {
    "standard": {}, "share_05": {"share": .05}, "share_15": {"share": .15},
    "gap_03": {"gap": .03}, "gap_10": {"gap": .10}, "lift_12": {"lift": 1.2},
    "lift_20": {"lift": 2.0}, "min_3": {"minimum": 3},
}

def match(title, key):
    text = " ".join(re.findall("[a-z0-9]+", unicodedata.normalize("NFKC", title).lower()))
    if key == 'bayesBio':
        # Show the actual keywords, omitting intervening title words.
        a, b = match(title, 'bayes'), match(title, 'health')
        return sorted(set(a + b)) if a and b else []
    return sorted({m.group() for m in PATTERNS[key].finditer(text)})

def score(row):
    p = row["in_hits"] / row["in_total"]
    q = row["out_hits"] / row["out_total"]
    ratio = p / q if q else p * (row["out_total"] + 1)
    support = math.sqrt(row["h1"] / row["total1"] * row["h2"] / row["total2"])
    value = (p - q) * math.log2(ratio) * support if ratio > 1 else 0.
    return dict(difference=p - q, lift=ratio, score=value)

def select(groups, gap=.05, share=.10, minimum=2, lift=1.4, refine=True):
    """Apply the same decision to one entire role, including each sensitivity run."""
    def eligible(v):
        return (v["difference"] >= gap and v["lift"] >= lift and
                all(v[f"h{i}"] >= max(minimum, share * v[f"total{i}"]) for i in (1, 2)))
    ranked = {g: [v["key"] for v in sorted(rows, key=lambda x: (-x["score"], x["key"]))
                  if eligible(v)] for g, rows in groups.items()}
    first = {g: keys[0] if keys else "" for g, keys in ranked.items()}
    if not refine:
        return first
    counts = Counter(first.values())
    result = first.copy()
    # When two first choices coincide, try the best qualifying alternative
    # for each group. Reserve all original first choices, visit larger groups first.
    used = set(first.values())
    for g in sorted(first, key=lambda k: int(k[1:])):
        if first[g] and counts[first[g]] > 1:
            alternative = next((k for k in ranked[g] if k not in used), None)
            if alternative:
                result[g] = alternative
                used.add(alternative)
    return result

def verify(folder, *, bilingual=True):
    def read(name):
        with (folder / (name + ".csv")).open(encoding="utf8", newline="") as f:
            return list(csv.DictReader(f))
    assert match("Clinical trials with Bayesian priors", "bayesBio")
    assert match("Bayesian models for cancer", "bayesBio")
    assert not match("Bayesian models for surveys", "bayesBio")
    assert not match("Clinical trials", "bayesBio")
    assert match("Small-area estimation", "population")
    assert not match("Gene–environment interactions", "spLong")
    assert not match("False discovery rates", "rates")
    assert match("False discovery rates", "tests")
    assert match("Rates of convergence", "rates")
    summary = {r["group"]: r for r in read("theme-summary")}
    tests = {r["group"]: r for r in read("theme-sensitivity")}
    scores = read("theme-scores")
    assert summary.keys() == tests.keys() and len(scores) == len(summary) * len(VOCAB)
    sizes = [sum(name.startswith(r) for name in summary) for r in "ZUV"]
    assert min(sizes) >= 1 and sizes[1] == sizes[2]
    for role, n in zip("ZUV", sizes):
        groups = {f"{role}{i}": [] for i in range(1, n+1)}
        for v in scores:
            if not v["group"].startswith(role):
                continue
            for name in ("in_hits", "in_total", "out_hits", "out_total", "h1", "total1", "h2", "total2"):
                v[name] = int(v[name])
            for name, value in score(v).items():
                assert math.isclose(float(v[name]), value, abs_tol=1e-12)
                v[name] = value
            groups[v["group"]].append(v)
        for mode, options in SETTINGS.items():
            labels = select(groups, **options)
            for g, k in labels.items():
                assert tests[g][mode] == k, (mode, g, k)
                if mode != "standard":
                    continue
                assert k and {r["key"] for r in groups[g]} == set(VOCAB)
                assert [r["key"] for r in groups[g] if int(r["selected"])] == [k]
                row = summary[g]
                assert (row["key"],row["topic"]) == (k,VOCAB[k]["en"])
                if bilingual or "chinese" in row:
                    assert row["chinese"] == VOCAB[k]["zh"]
                selected = next(x for x in groups[g] if x["key"] == k)
                for name, count in selected.items():
                    if isinstance(count,int):
                        assert int(row[name]) == count
                assert int(tests[g]["retained"]) == sum(tests[g][f"omit_{j}"] == k for j in range(1,6))
        for col in (("topic","chinese") if bilingual else ("topic",)):
            assert len({" ".join(summary[g][col].split()).casefold() for g in groups}) == n, (role, col)
    language = "bilingual" if bilingual else "English"
    print(f"Verified {len(scores)} scores, {len(summary)} {language} labels and {len(SETTINGS)-1} threshold checks.")

if __name__ == "__main__":
    verify(HERE.parent / "results")
