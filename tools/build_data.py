"""Rebuild the display bundles and the published tables from the records of the analysis.

    python3 tools/build_data.py RECORDS [--hypergraphs DIR] [--partial]

RECORDS holds the CSV records of the CSCN analysis, and DIR (by default RECORDS) holds hypergraph-C.npz and hypergraph-D.npz.
The command writes docs/assets/{atlas-data,teams,validation-data}.js, results/*.csv and both SHA256SUMS files. The held-out
comparison needs all five splits of every method and stops if a fit is missing. With --partial it leaves out the unfinished
methods and marks the bundle as incomplete, and tools/check.cjs then fails."""
import argparse
import base64
import json
import re
from collections import Counter
from pathlib import Path

import numpy as np
import pandas as pd
import scipy.sparse as sp

import tables
from themes import VOCAB, match, select

HOME = Path(__file__).resolve().parents[1]
ASSETS = HOME/"docs/assets"
SPLITS = [4101, 4103, 4104, 4105, 4106]
METHODS = [("scale", None), ("orderwise", 4), ("orderwise", 16), ("orderwise", 64), ("uniform", 4), ("uniform", 16), ("degree", None)]
ACTIVE, TEAMS, CITATIONS = (26298, 17839, 19165), 25718, 173360


def bundle(file, name, data):
    text = json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(",", ":")).replace("<", r"\u003c")
    (ASSETS/f"{file}.js").write_text(f"window.{name}={text};\n", encoding="utf8")


def reader(folder):
    return lambda name: pd.read_csv(folder/f"{name}.csv", keep_default_na=False, na_values=[""])


def hypergraphs(folder):
    """Hyperedges by size, in the rows of the registry. Citing authors keep their own numbering, so every row is an author."""
    with np.load(folder/"hypergraph-C.npz", allow_pickle=False) as f:
        ids = f["authors"].tolist(); teams = {k: f[str(k)] for k in range(2, 11)}
    with np.load(folder/"hypergraph-D.npz", allow_pickle=False) as f:
        n = len(ids)
        if f["authors"].tolist() != ids:
            raise ValueError("registries differ")
        cites = {(a, b): f[f"{a}_{b}"] for a in range(1, 6) for b in range(1, 6)}
    if any(E[:, :a].max() >= n or E[:, a:].min() < n for (a, _), E in cites.items()):
        raise ValueError("roles are mixed")
    cites = {k: E % n for k, E in cites.items()}
    if sum(map(len, teams.values())) != TEAMS or sum(map(len, cites.values())) != CITATIONS:
        raise ValueError("hyperedge counts differ")
    return ids, teams, cites


def contacts(n, teams=None, cites=None):
    """0/1 matrix of distinct contacts: coauthors, or citing authors (columns) of each cited author (rows)."""
    if teams is not None:
        pairs = [E[:, [i, j]] for E in teams for i in range(E.shape[1]) for j in range(E.shape[1]) if i != j]
    else:
        pairs = [E[:, [i, a+j]] for a, E in cites for i in range(a) for j in range(E.shape[1]-a)]
    P = np.concatenate(pairs); A = sp.csr_matrix((np.ones(len(P), np.int32), (P[:, 0], P[:, 1])), (n, n)); A.data[:] = 1
    return A


def busiest(count, active, size):
    """Authors with the largest counts, ties by identifier (the registry is sorted by identifier)."""
    return np.sort(np.lexsort((np.arange(len(count)), -np.where(active, count, 0)))[:size])


def shared(ids, teams, cites, table):
    """The selected authors of each role, the shares of their pairs with a shared contact and one example per role."""
    n = len(ids); out = {}; low = [E for k, E in teams.items() if k <= 4]; small = [(a, E) for (a, b), E in cites.items() if max(a, b) <= 2]; everything = [(a, E) for (a, _), E in cites.items()]
    count = sum(np.bincount(E.ravel(), minlength=n) for E in low); roster = {"Z": busiest(count, count > 0, 400)}
    side = [sum(np.bincount(E[:, part].ravel(), minlength=n) for a, E in small for part in [slice(0, a) if s == 0 else slice(a, None)]) for s in (0, 1)]
    roster["U"] = roster["V"] = busiest(side[0]+side[1], (side[0] > 0) & (side[1] > 0), 256)
    for role in "ZUV":
        chosen = np.zeros(n, bool); chosen[roster[role]] = True; within = lambda E: E[chosen[E].all(axis=1)]
        if role == "Z":
            steps = [contacts(n, [within(E) for E in low]), contacts(n, low), contacts(n, list(teams.values()))]
        else:
            steps = [contacts(n, cites=c) for c in ([(a, within(E)) for a, E in small], small, everything)]
            steps = [A.T.tocsr() if role == "V" else A for A in steps]
        active = roster[role][steps[0][roster[role]].getnnz(axis=1) > 0]; i, j = np.triu_indices(len(active), 1)
        both = [np.asarray((A[active]@A[active].T).todense())[i, j] for A in steps]; has = [int((v > 0).sum()) for v in both]
        row = table[table.role == role].iloc[0]; new = int(((both[0] == 0) & (both[2] > 0)).sum()); early = int(((both[0] == 0) & (both[1] > 0)).sum())
        if [len(roster[role]), len(active), len(i), *has, new, early] != [int(row[k]) for k in ("authors", "active", "pairs", "small", "all_authors", "all_orders", "new", "from_authors")]:
            raise ValueError(f"shared contacts of {role} differ from the record")
        # Example: no shared contact in the small network, more after both steps, and never on a common team.
        ok = (both[0] == 0) & (both[1] > 0) & (both[2] > both[1])
        if role == "Z":
            ok &= np.asarray(steps[2][active][:, active].todense())[i, j] == 0
        at = np.lexsort((j, i, -both[2], -both[1], ~ok))[0]
        out[role] = dict(selected=roster[role].tolist(), active=active.tolist(), pairs=len(i), steps=has, new=new, early=early, example=[int(active[i[at]]), int(active[j[at]])], counts=[int(v[at]) for v in both])
    return out


def orders(n, teams):
    rows, low = [], []
    for k, E in teams.items():
        low.append(E); A = contacts(n, low); parts = sp.csgraph.connected_components(A, directed=False)[1]; size = np.bincount(parts)
        rows.append(dict(order=k, edges=len(E), authors_up_to_m=int((A.getnnz(axis=1) > 0).sum()), largest=int(size.max()), contact_pairs=A.nnz//2))
    return pd.DataFrame(rows)


def caps(n, cites, hastie, zou):
    rows = []
    for a in range(1, 6):
        for b in range(1, 6):
            part = [(k, E) for (k, l), E in cites.items() if k <= a and l <= b]; A = contacts(n, cites=part); cited = A.getnnz(axis=1)
            rows.append(dict(cited_cap=a, citing_cap=b, edges=sum(len(E) for _, E in part), U=int((cited > 0).sum()), V=int((A.getnnz(axis=0) > 0).sum()), pairs=A.nnz, Hastie=int(cited[hastie]), Zou=int(cited[zou])))
    return pd.DataFrame(rows)


def agreement(read, sensitivity):
    """Adjusted Rand indices between repeated partitions, and how often the labels stay the same."""
    out = {}; upper = lambda M: M.to_numpy()[np.triu_indices(len(M), 1)]
    for net in "CD":
        a = read(f"communities-{net}-ari").set_index("Unnamed: 0"); fit = [k for k in a if not k.startswith("flat")]; flat = [k for k in a if k.startswith("flat")]; inside = upper(a.loc[fit, fit]); runs = read(f"communities-{net}")
        out[net] = dict(lo=round(float(inside.min()), 2), hi=round(float(inside.max()), 2), single=round(float(runs[runs.weights != "flat"].single_run_ari.mean()), 2), flat=round(float(a.loc[flat, fit].to_numpy().mean()), 2))
        if net == "D":
            same = 100*runs.same/runs.both; out["same"] = [int(round(v)) for v in (same[runs.weights == "flat"].mean(), same[runs.weights != "flat"].min(), same[runs.weights != "flat"].max())]
    d = sensitivity.fillna(""); d = d[d.standard != ""]; changed = d[[c for c in d if c not in ("group", "standard", "retained") and not c.startswith("omit_")]].ne(d.standard, axis=0).any(axis=1)
    return out | dict(labels=[int(d.retained.sum()), 5*len(d)], moved=d.group[changed].tolist(), omitted=d.group[d.retained < 5].tolist())


def validation(read, partial):
    """Relative losses in percent of the loss under one probability per order, and fitting times."""
    relative = lambda d, k="loss": round(float(100*d[k].sum()/d.constant.sum()), 2)
    pick = lambda d, m, g: d[(d.method == m) & (True if g is None else d.gamma.eq(g))]
    co, ci, nest = read("coauthor-loss"), read("citation-loss"), read("nested"); missing = []
    try:
        clock, small = read("timing"), read("small")
    except FileNotFoundError as e:
        missing.append(Path(e.filename).name); clock = small = pd.DataFrame(columns=["network", "data", "method", "gamma", "start", "seconds"])
    whole = lambda d, name: sorted(set(d.split)) == SPLITS or missing.append(name)
    seconds = lambda net, m, g: pick(clock[(clock.network == net) & (clock.data.astype(str) != "full")], m, g).seconds
    minutes = {}
    for net in "CD":
        t = clock[(clock.network == net) & (clock.data.astype(str) == "full") & (clock.method == "scale")]
        if sorted(t.start.astype(int)) == [0, 1, 2]:
            minutes[net] = round(float(t.seconds[t.start.astype(int) == 0].iloc[0])/60, 1)
        else:
            missing.append(f"times {net} full")
    coauthor = []
    for m, g in METHODS:
        d = pick(co, m, g)
        if whole(d, f"coauthor {m} {g or ''}".strip()) is not True:
            continue
        t = seconds("C", m, g); timed = m == "degree" or len(t) == 5 or missing.append(f"time {m} {g or ''}".strip()) is not None
        coauthor.append(dict(method=m, gamma=g, mean=relative(d), splits=[relative(d[d.split == s]) for s in SPLITS], orders=[relative(d[d.order.isin(k)]) for k in ([2], [3], [4], range(5, 11))],
                             seconds=round(float(t.mean()), 1) if timed and m != "degree" else None))
    citation = [dict(method=m, mean=relative(d), splits=[relative(d[d.split == s]) for s in SPLITS]) for m in ("scale", "uniform") for d in [pick(ci, m, None)] if whole(d, f"citation {m}") is True]
    c, d = nest[nest.network == "C"], nest[nest.network == "D"]; training = None
    if whole(c, "nested C") is True and whole(d, "nested D") is True:
        inside, every = c[c.target == "small"], c[(c.target == "all") & (c.order.astype(int) == 2)]
        training = dict(test=int(round(inside.groupby("split").test.sum().mean())), small=[dict(mean=relative(inside, k), splits=[relative(inside[inside.split == s], k) for s in SPLITS]) for k in ("small", "authors", "orders")],
                        pairs=[relative(every, k) for k in ("pairs", "authors", "orders")], citation=[relative(d, k) for k in ("small", "authors", "orders")])
    full = {net: sorted(small[(small.network == net) & (small.method == "Full")].start.astype(int)) for net in "CD"} if len(small) else {}
    if any(len(v) != 3 for v in full.values()) or not full:
        missing.append("small")
    if missing and not partial:
        raise SystemExit("Unfinished records: "+", ".join(missing)+". Use --partial to leave them out.")
    first = pick(co, "scale", None)
    held = [int(first[first.split == s].test.sum()) for s in SPLITS]
    print("Held-out comparison", "complete." if not missing else "INCOMPLETE, without: "+", ".join(missing)+".")
    return dict(complete=not missing, held=[min(held), max(held)], constant=int(round(first.constant.sum()/5)), coauthor=coauthor, citation=citation, training=training, minutes=minutes)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument("records", type=Path); p.add_argument("--hypergraphs", type=Path); p.add_argument("--partial", action="store_true"); arg = p.parse_args()
    read = reader(arg.records); check = validation(read, arg.partial); ids, teams, cites = hypergraphs(arg.hypergraphs or arg.records); n = len(ids); index = {a: i for i, a in enumerate(ids)}
    registry, C, D = read("registry"), read("C-authors"), read("D-authors")
    if n != 30045 or any(d.author_id.tolist() != ids for d in (registry, C, D)) or not all(a.startswith("author_") for a in ids) or registry.display.str.contains("[\u4e00-\u9fff]").any():
        raise ValueError("unexpected registry")
    frames = {"Z": C, "U": D, "V": D}; merged = {k: pd.concat([read(f"C-{k}"), read(f"D-{k}")], ignore_index=True) for k in ("hubs", "topics", "theme-summary", "theme-titles", "theme-scores", "theme-sensitivity")}
    # Counts of the records against the hypergraphs.
    A, B = contacts(n, list(teams.values())), contacts(n, cites=[(a, E) for (a, _), E in cites.items()]); full = dict(Z=A.getnnz(axis=1), U=B.getnnz(axis=1), V=B.getnnz(axis=0))
    visits = dict(Z=sum(np.bincount(E.ravel(), minlength=n) for E in teams.values()), U=sum(np.bincount(E[:, :a].ravel(), minlength=n) for (a, _), E in cites.items()), V=sum(np.bincount(E[:, a:].ravel(), minlength=n) for (a, _), E in cites.items()))
    for r, total in zip("ZUV", ACTIVE):
        d = frames[r]; np.testing.assert_array_equal(d[r+"_contacts"], full[r]); np.testing.assert_array_equal(d[r+"_hyperedges"], visits[r])
        if (d[r+"_hyperedges"] > 0).sum() != total or (registry[r+"_hyperedges"] != d[r+"_hyperedges"]).any():
            raise ValueError(f"active authors of {r} differ")
    group = {r: np.array([int(g[1:]) if isinstance(g, str) else 0 for g in frames[r][r+"_group"]]) for r in "ZUV"}
    def place(r, i):
        d = frames[r]
        return [round(float(d[r+"_x"][i]), 5), round(float(d[r+"_y"][i]), 5), int(group[r][i]), int(d[r+"_hyperedges"][i]), int(d[r+"_contacts"][i])] if d[r+"_hyperedges"][i] else None
    appendix = registry.appendix.astype(str).eq("True"); people = [[registry.display[i], ids[i][7:], int(appendix[i]), *[place(r, i) for r in "ZUV"]] for i in range(n)]
    if appendix.sum() != 59:
        raise ValueError("list of authors with high citation counts differs")
    labels = merged["theme-summary"].set_index("group"); titles = merged["theme-titles"]; titles["matches"] = titles.matches.fillna("")
    for t in titles.itertuples():
        key = labels.key[t.group]
        if (" | ".join(match(t.title, key)) if isinstance(key, str) else "") != t.matches:
            raise ValueError(f"title match differs: {t.title}")
    # Communities whose first choice of a subject is also the first choice of another community in the same role.
    refinements = {}
    for r in "ZUV":
        options = {g: d.to_dict("records") for g, d in merged["theme-scores"].groupby("group") if g[0] == r}; first = select(options, refine=False)
        for g, key in first.items():
            others = [int(x[1:]) for x in options if x != g and first[x] == key]
            if key and others:
                refinements[g] = [VOCAB[key]["en"], VOCAB[key]["zh"], sorted(others), key != labels.key[g]]
    groups = []
    for r in "ZUV":
        d, part = frames[r], [None]; top = merged["topics"][merged["topics"].role == r].sort_values("group")
        if top.group.tolist() != list(range(1, len(top)+1)):
            raise ValueError("communities are not numbered in order")
        for t in top.itertuples():
            g = f"{r}{t.group}"; inside = group[r] == t.group; few = d[r+"_contacts_small"][inside]; row = labels.loc[g]; key = row.key if isinstance(row.key, str) else ""
            hubs = [index[a] for a in merged["hubs"][(merged["hubs"].role == r) & (merged["hubs"].group == t.group)].sort_values("rank").author_id]
            if inside.sum() != t.members or (few == 0).sum() != t.only_larger or row.members != t.members or len(hubs) != 2 or row.topic != (VOCAB[key]["en"] if key else "Mixed themes"):
                raise ValueError(f"record of {g} differs")
            support = []
            for k, h in enumerate(hubs, 1):
                own = titles[(titles.group == g) & (titles.hub == k)]
                if set(own.author_id) != {ids[h]} or len(own) != row[f"total{k}"] or (own.matches != "").sum() != row[f"h{k}"]:
                    raise ValueError(f"titles of {g} differ")
                support.append([[v.title, v.matches, v.doi if isinstance(v.doi, str) else ""] for v in sorted((v for v in own.itertuples() if v.matches), key=lambda v: (-len(v.matches.split(" | ")), v.title.casefold(), v.paper))])
            part.append([row.topic, int(t.members), int(t.only_larger), int(few.sum()), hubs, key, int(d[r+"_contacts"][inside].sum()), VOCAB[key]["zh"] if key else "混合主题",
                         [int(row[k]) for k in ("in_hits", "in_total", "out_hits", "out_total", "h1", "total1", "h2", "total2")], support, [int(d[r+"_robust_contacts"][h]) for h in hubs]])
        groups.append(part)
    q = len(groups[1])-1
    if len(groups[2])-1 != q:
        raise ValueError("the citation roles show different communities")
    bands, bands22 = (Counter(zip(group["U"][keep].tolist(), group["V"][keep].tolist())) for keep in (np.ones(n, bool), ((D.U_contacts_small > 0) & (D.V_contacts_small > 0)).to_numpy()))
    square = lambda c: [[c[u, v] for v in range(1, q+1)] for u in range(1, q+1)]
    coverage = pd.DataFrame([dict(cited=f"U{u}", citing=f"V{v}", both55=int(m.sum()), both22=int((m & (D.U_contacts_small > 0) & (D.V_contacts_small > 0)).sum()), cited22=int((m & (D.U_contacts_small > 0)).sum()), citing22=int((m & (D.V_contacts_small > 0)).sum()))
                             for u in range(1, q+1) for v in range(1, q+1) for m in [(group["U"] == u) & (group["V"] == v)]])
    shown = C.Z_shown.astype(str).eq("True").to_numpy(); layout = [[int(i), round(float(C.Z_map_x[i]), 5), round(float(C.Z_map_y[i]), 5)] for i in np.flatnonzero(shown)]
    if C.Z_map_x[shown].isna().any() or shown.sum() != sum(g[1] for g in groups[0][1:]):
        raise ValueError("map positions are incomplete")
    name = {re.sub(r" \[.*", "", v): i for i, v in reversed(list(enumerate(registry.display)))}; by_order, by_cap = orders(n, teams), caps(n, cites, name["Trevor Hastie"], name["Hui Zou"]); selected = shared(ids, teams, cites, read("shared"))
    flat = [abs(D[r+"_y"][D[r+"_hyperedges"] > 0]) for r in "UV"]
    bundle("atlas-data", "CSCN", dict(display_name="CSCN V2", version="V2", frozen_on="2026-12-29", people=people, groups=groups, flows=square(bands), flows22=square(bands22), refinements=refinements,
                                      caps=by_cap[["cited_cap", "citing_cap", "Hastie", "Zou"]].values.tolist(), orders=by_order[["order", "edges", "authors_up_to_m", "largest"]].values.tolist(), shared=selected, second=[round(float((v > .05).mean()), 4) for v in flat], agreement=agreement(read, merged["theme-sensitivity"])))
    bundle("teams", "LINKS", [layout, [e for E in teams.values() for e in E.tolist()], [[a, b, len(E), base64.b64encode(E.astype("<u2").tobytes()).decode("ascii")] for (a, b), E in cites.items()]])
    bundle("validation-data", "CSCNValidation", check)
    tables.export(arg.records, read, registry, frames, group, merged, dict(coverage=coverage, orders=by_order, caps=by_cap), selected, ids, complete=check["complete"])
    print({r: (selected[r]["steps"], [registry.display[i] for i in selected[r]["example"]], selected[r]["counts"]) for r in "ZUV"})
    print("Second citation coordinate beyond 0.05 from zero:", [f"{100*(v > .05).mean():.2f}%" for v in flat])
    print("Rebuilt the display bundles, the published tables and both checksum files.")


if __name__ == "__main__":
    main()
