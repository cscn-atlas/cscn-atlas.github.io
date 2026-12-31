"""Labels of the communities and the title words behind them, with the standard library.

`vocabularies.json` defines topics of statistics by title words. `communities.json` gives each community, in the
order of its number, one or two topics that are more common there than in any other community of the role.
"""
from pathlib import Path
import csv
import json
import re
import unicodedata

HERE = Path(__file__).resolve().parent
VOCAB = json.loads((HERE / "vocabularies.json").read_text(encoding="utf8"))
COMMUNITIES = json.loads((HERE / "communities.json").read_text(encoding="utf8"))
PATTERNS = {k: re.compile(r"\b(?:" + v["pattern"] + r")\b") for k, v in VOCAB.items()}
SHARE = 0.25  # of the titles of a hub


def topics(role, group):
    return COMMUNITIES[role][int(group) - 1]


def name(keys, language="en"):
    if language == "zh":
        return "与".join(VOCAB[k]["zh"] for k in keys)
    first, *rest = (VOCAB[k]["en"] for k in keys)
    return " & ".join([first] + [v[0].lower() + v[1:] for v in rest])


def match(title, keys):
    """The distinct words of the title that belong to one of the topics."""
    text = " ".join(re.findall("[a-z0-9]+", unicodedata.normalize("NFKC", title).lower()))
    return sorted({m.group() for k in keys for m in PATTERNS[k].finditer(text)})


def verify(folder):
    """Check the labels in both languages, the shares and the hubs against the published counts."""
    def read(table):
        with (folder / (table + ".csv")).open(encoding="utf8", newline="") as f:
            return list(csv.DictReader(f))
    summary = {r["group"]: r for r in read("theme-summary")}
    assert set(summary) == {f"{r}{i}" for r, v in COMMUNITIES.items() for i in range(1, len(v) + 1)}
    scores = read("theme-scores")
    share = {(v["group"], v["key"]): int(v["hits"]) / int(v["members"]) for v in scores}
    chosen = {(v["group"], v["key"]) for v in scores if int(v["selected"])}
    assert len(scores) == len(share) == len(summary) * len(VOCAB)
    for g, row in summary.items():
        keys = topics(g[0], g[1:])
        assert (row["key"], row["topic"], row["chinese"]) == ("+".join(keys), name(keys), name(keys, "zh")), g
        assert {k for h, k in chosen if h == g} == set(keys), g
        for k in keys:
            assert all(share[g, k] > share[h, k] for h in summary if h[0] == g[0] and h != g), (g, k)
        assert all(int(row["h" + i]) >= SHARE * int(row["total" + i]) for i in "12"), g
    for role in COMMUNITIES:
        for column in ("topic", "chinese"):
            assert len({summary[g][column] for g in summary if g[0] == role}) == len(COMMUNITIES[role])
    print(f"Verified {len(scores)} shares and {len(summary)} bilingual labels from {len(VOCAB)} topics.")


if __name__ == "__main__":
    verify(HERE.parent / "results")
