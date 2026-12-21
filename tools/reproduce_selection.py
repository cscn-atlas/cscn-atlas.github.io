"""Reconstruct both rosters from public incidence data and the large fits.

Run from any directory with Python 3.9+, NumPy and SciPy. No fitting or
network access. The small-network results are opened only for verification.
"""
import base64
import csv
import json
from collections import Counter, defaultdict
from math import sqrt
from pathlib import Path

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp

ROOT = Path(__file__).resolve().parents[1]


def read_graph():
    text = (ROOT / 'docs/assets/teams.js').read_text(encoding='utf8').strip()
    prefix = 'window.LINKS='
    assert text.startswith(prefix) and text.endswith(';')
    _, teams, citations = json.loads(text[len(prefix):-1])
    with (ROOT / 'results/authors.csv').open(encoding='utf8', newline='') as f:
        people = list(csv.DictReader(f))
    ids = [r['author_id'] for r in people]
    assert ids == sorted(set(ids))
    n = len(ids)
    directed = []
    for a, b, size, payload in citations:
        if max(a, b) <= 2:
            x = np.frombuffer(base64.b64decode(payload), dtype='<u2')
            x = x.reshape(size, a + b).astype(int)
            x[:, a:] += n
            directed.extend(x.tolist())
    return people, [e for e in teams if len(e) <= 3], directed


def sectors(people, roles):
    q = 8 if roles == 'Z' else 4
    bins = []
    for r in roles:
        x, y = [[float(p[r + '_' + k] or 0) for p in people] for k in 'xy']
        angle = np.arctan2(y, x) % (2 * np.pi)
        bins.append(np.floor(angle * q / (2 * np.pi)).astype(int) % q)
    return np.array(bins)


def initial(eligible, weights, bins):
    if len(bins) == 1:
        return {int(i) for k in range(8)
                for i in sorted(eligible[bins[0, eligible] == k],
                                key=lambda i: (-weights[i], i))[:50]}
    # The entire secondary cost is less than 1/2, so it only breaks ties.
    count = 256
    cost = -weights[eligible] + eligible / (2 * count * len(weights))
    rows = [(b[eligible] == j).astype(float) for b in bins for j in range(4)]
    constraints = [LinearConstraint(np.vstack(rows), 32, np.inf),
                   LinearConstraint(np.ones((1, len(eligible))), count, count)]
    solution = milp(cost, integrality=1, bounds=Bounds(0, 1),
                    constraints=constraints, options={'mip_rel_gap': 0})
    assert solution.success and solution.mip_gap == 0
    return set(map(int, eligible[solution.x > .5]))


def exchange(chosen, edges, weights, tags, eligible, directed):
    """Score changes directly from the complete edges lost and gained."""
    n = len(tags)
    incident = defaultdict(list)
    for edge in edges:
        for slot in edge:
            incident[slot % n].append(edge)

    def change(edges_to_change, sign):
        # Re-evaluate each affected author once, including both of their roles.
        dd, db = Counter(), Counter()
        for e in edges_to_change:
            dd.update(e)
            if len(e) == 2:
                db.update(e)
        if not directed:
            return sum(int(deg[t] + sign * v > 0) - int(deg[t] > 0)
                       for t, v in dd.items())
        delta = 0.
        for t, v in dd.items():
            d, b = deg[t], dyads[t]
            d1, b1 = d + sign * v, b + sign * db[t]
            delta += int(d1 > 0) - int(d > 0) + sqrt(d1) - sqrt(d)
            delta += 2 * (sqrt(b1) - sqrt(b))
        for i in {t % n for t in dd}:
            d = deg[i] + deg[i+n]
            delta += 3 * (int(d + sign * (dd[i] + dd[i+n]) > 0) - int(d > 0))
        return delta

    def apply(edges_to_change, increment):
        for edge in edges_to_change:
            for t in edge:
                deg[t] += increment
                if len(edge) == 2:
                    dyads[t] += increment

    swaps = 0
    while True:
        complete = [e for e in edges if all(t % n in chosen for t in e)]
        deg, dyads = Counter(), Counter()
        apply(complete, 1)
        loss_sets = defaultdict(list)
        for e in complete:
            for t in e:
                loss_sets[t % n].append(e)
        # A candidate without any new complete edge cannot increase the score.
        pool = defaultdict(dict)
        for j in sorted(eligible - chosen):
            gain_sets = [e for e in incident[j] if all(t % n in chosen or t % n == j for t in e)]
            if gain_sets:
                pool[tags[j]][j] = gain_sets
        best, tie, move = 0., -np.inf, None
        for i in sorted(chosen):
            lost = loss_sets[i]
            delta = change(lost, -1)
            apply(lost, -1)
            for j, extra in pool[tags[i]].items():
                gained = [e for e in extra if i not in e and i+n not in e]
                gain = delta + change(gained, 1)
                difference = weights[j] - weights[i]
                if gain > 1e-8 and (gain > best + 1e-8 or
                        (abs(gain - best) <= 1e-8 and difference > tie)):
                    best, tie, move = gain, difference, (i, j)
            apply(lost, 1)
        if move is None:
            return sorted(chosen), swaps, deg, len(complete)
        chosen.remove(move[0])
        chosen.add(move[1])
        swaps += 1


def select(people, edges, roles):
    n = len(people)
    bins = sectors(people, roles)
    support = np.bincount([t for e in edges for t in e], minlength=n*len(roles))
    support = support.reshape(len(roles), n)
    weights = support.sum(axis=0)
    eligible = np.flatnonzero((support > 0).all(axis=0))
    chosen = initial(eligible, weights, bins)
    tags = list(zip(*bins))
    ix, steps, degrees, count = exchange(chosen, edges, weights, tags,
                                         set(map(int, eligible)), roles == 'UV')
    print(roles, 'swaps', steps, 'complete selection edges', count,
          'sectors', [np.bincount(b[ix]).tolist() for b in bins], flush=True)
    return {r: [(people[i]['author_id'], int(bins[j, i]) + 1, degrees[i+j*n])
                for i in ix] for j, r in enumerate(roles)}


def main():
    people, teams, citations = read_graph()
    computed = select(people, teams, 'Z')
    computed.update(select(people, citations, 'UV'))
    with (ROOT / 'results/balanced-positions.csv').open(encoding='utf8', newline='') as f:
        table = list(csv.DictReader(f))
    for r, entries in computed.items():
        expected = [(p['author_id'], int(p['sector']), int(p['small_incidence']))
                    for p in table if p['role'] == r]
        # The coauthor Full fit adds four-person teams after selection.
        if r == 'Z':
            assert [e[:2] for e in entries] == [e[:2] for e in expected]
            assert all(0 < e[2] <= t[2] for e, t in zip(entries, expected))
        else:
            assert entries == expected
    print('Verified all author IDs, sectors and citation role degrees.')


if __name__ == '__main__':
    main()
