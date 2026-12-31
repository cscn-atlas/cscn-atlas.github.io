"""Published tables of the atlas. Called by build_data.py."""
import hashlib
from pathlib import Path

import pandas as pd

from themes import VOCAB, verify

HOME = Path(__file__).resolve().parents[1]
RELEASE = HOME/"results"
LOSS = ["coauthor-loss", "citation-loss", "nested", "small", "timing", "fits"]


def checksums():
    for folder, files in ((RELEASE, sorted(RELEASE.glob("*.csv"))), (HOME/"docs", sorted(p for p in (HOME/"docs").rglob("*") if p.is_file() and p.name != "SHA256SUMS"))):
        (folder/"SHA256SUMS").write_text("".join(f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(folder).as_posix()}\n" for p in files), encoding="ascii")


def export(records, read, registry, frames, group, merged, counts, selected, ids, complete):
    out = {}; people = registry[["author_id", "display", "R", "h", "appendix"]].copy(); chinese = lambda key: VOCAB[key]["zh"] if isinstance(key, str) and key else "混合主题"
    label = merged["theme-summary"].set_index("group")
    for r in "ZUV":
        d = frames[r]; active = d[r+"_hyperedges"] > 0; shown = d[r+"_shown"].astype(str).eq("True")
        for k in ["hyperedges", "papers", "x", "y", "group", "shown"]:
            people[f"{r}_{k}"] = d[f"{r}_{k}"]
        people[r+"_topic"] = [label.topic[f"{r}{g}"] if s else "" for g, s in zip(group[r], shown)]
        for k in ["contacts", "robust_contacts", "contacts_small"]:
            people[f"{r}_{k}"] = d[f"{r}_{k}"]
        people[r+"_percentile"] = d[r+"_contacts"][active].rank(method="max", pct=True).round(6)
        people[r+"_hub"] = d[r+"_hub"]
    people["Z_map_x"], people["Z_map_y"] = frames["Z"].Z_map_x, frames["Z"].Z_map_y
    out["authors"] = people; out["hubs"] = merged["hubs"]
    out["topics"] = merged["topics"].assign(topic=[label.topic[f"{r}{g}"] for r, g in zip(merged["topics"].role, merged["topics"].group)], chinese=[chinese(label.key[f"{r}{g}"]) for r, g in zip(merged["topics"].role, merged["topics"].group)])
    summary = merged["theme-summary"].copy(); summary.insert(summary.columns.get_loc("topic")+1, "chinese", [chinese(k) for k in summary.key]); out |= {"theme-summary": summary, "theme-scores": merged["theme-scores"], "theme-sensitivity": merged["theme-sensitivity"]}
    out["communities"] = pd.concat([read("communities-C"), read("communities-D")], ignore_index=True)
    for k in "CD":
        out[f"communities-{k}-ari"] = read(f"communities-{k}-ari").rename(columns={"Unnamed: 0": "partition"})
    out["shared"] = read("shared"); out["selected"] = pd.DataFrame([dict(network=net, author_id=ids[i], display=registry.display[i], **{f"{r}_active": i in set(selected[r]["active"]) for r in roles}) for net, roles in (("C", "Z"), ("D", "UV")) for i in selected[roles[0]]["selected"]])
    out |= counts
    if complete:
        out |= {k: read(k) for k in LOSS}
    RELEASE.mkdir(exist_ok=True)
    for old in RELEASE.glob("*.csv"):
        if old.stem not in out:
            old.unlink()
    for name, d in out.items():
        d.to_csv(RELEASE/f"{name}.csv", index=False, lineterminator="\n")
    verify(RELEASE); checksums()


if __name__ == "__main__":
    checksums()
