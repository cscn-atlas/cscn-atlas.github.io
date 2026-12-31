# CSCN Atlas

[Explore in English](https://cscn-atlas.github.io/) · [切换至中文](https://cscn-atlas.github.io/cn/) · [Download analysis tables](results/README.md)

The atlas shows coauthorship and citation roles in a revision of the Cross-Statistics Citation Network, CSCN V2. It was frozen on 29 December 2026 with 30,045 author records. Both languages share English author names and stable identifiers within this release. Search by name or ID. All interaction runs in the browser.

## Explore

* [Play the shared contacts](https://cscn-atlas.github.io/#shared?r=Z&author=3b874bf799595487&peer=8aabdcd10b3a49f8&play=1) of Wenbin Lu and Hongtu Zhu. They have no common coauthor among the 400 selected authors, seven with all authors and the same limit of four per team, and nine with all team sizes. Select a shared contact to inspect both teams.
* Select a community to see its two hubs, title coverage and the titles supporting its label. An available DOI opens in a new tab.
* Select an author and choose **Compare team sizes**. Change the limits on the present teams with the fitted positions and communities held fixed.
* Citation ribbons connect the same people in their cited and citing roles. Choose a ribbon and use **2 × 2 only** to see who remains active in both roles. Compare [computational biology](https://cscn-atlas.github.io/#citations?r=U&flow=5-5) and [econometrics](https://cscn-atlas.github.io/#citations?r=U&flow=7-7).
* The **Cited** and **Citing** views give every community its own row. The horizontal position is the first fitted coordinate, because the second coordinate is within 0.05 of zero for 99% of the authors in either role.

## Data and fits

The coauthorship hypergraph has 25,718 distinct teams of two to ten authors. For citations we keep the full linked team of the cited paper, remove shared authors from the citing team, require one to five authors per side and count each ordered pair of teams once. This leaves 173,360 pairs.

Coauthorship follows an inner-product model with a degree parameter and a two-dimensional position for each author. SCALE maximizes its likelihood over all possible teams. Citations follow a tensor model with one two-dimensional position per role and no degree parameters. For this model SCALE sums a known part over all possible hyperedges and samples only the difference (difference sampling). Both fits use ridge penalties, and the atlas shows the best of three starts. The positions describe this corpus.

Communities come from repeated runs of the [Leiden algorithm](https://doi.org/10.1038/s41598-019-41695-z) on the present hyperedges, weighted by the fitted interaction. The atlas shows the 13 coauthorship and nine citation communities with at least 2.5% of the active vertices. The [about page](https://cscn-atlas.github.io/#about) describes the procedure and its stability. The citation communities reflect the citations more than the tensor model.

## Shared contacts

A contact of an author is a coauthor, a citing author or a cited author, depending on the role. The [shared contacts page](https://cscn-atlas.github.io/#shared) considers selected authors who have a contact within the selection, and counts the pairs with a contact in common in three steps. The first uses only teams within the selection, with at most four authors per team or two per side of a citation. The second adds the teams of all 30,045 authors under the same limits. The third adds larger teams. The [bars](https://cscn-atlas.github.io/#shared?r=Z&section=sources) give the share of pairs at each step and role. The counts describe the data and use no fitted model.

## Held-out comparison

The [held-out section](https://cscn-atlas.github.io/#about?section=validation) compares SCALE with order-by-order sampling, uniform sampling and a model without positions, and compares SCALE fits to three training sets. Each of five splits holds out a random tenth of the possible hyperedges. The relative loss is the held-out negative log likelihood as a percentage of its value under one constant probability per order. For citations, SCALE and uniform sampling tie. [One file](docs/assets/validation-data.js) supplies the values in both languages. These fits are separate from those behind the maps.

## Community labels

For each author we omit each paper in turn and record the smallest number of distinct contacts left. The two authors with the largest numbers in a community and role are its hubs. Ties are resolved by distinct contacts on all papers, then present hyperedges, then identifier.

Each role uses the same [36 subject vocabularies](tools/vocabularies.json). We exclude papers by either hub and compare the share of authors with a matching title inside and outside the community. The share inside must be at least five percentage points larger and at least 1.4 times as large. Each hub must have two or more matching titles covering at least 10% of their titles in that role. Scores multiply the excess, the base-two logarithm of the ratio and the geometric mean of the two hub shares. When several communities in one role share their first choice, we reserve every first choice and visit these communities in numerical order. Each takes the highest-ranked unused alternative that meets the same thresholds, and keeps its first choice if none is available. For example, [Z3](https://cscn-atlas.github.io/#map?group=3) and [Z4](https://cscn-atlas.github.io/#map?group=4) both rank biostatistics first, and take longitudinal data with measurement error and causal inference. No subject qualifies in [U8](https://cscn-atlas.github.io/#citations?r=U&view=space&group=8), which is called mixed themes. A label describes a pattern in the titles, and individual authors may work in several areas.

Run `python3 tools/themes.py` to check all 1,116 scores, the bilingual labels and the threshold variants from the published counts. The [selection code](tools/themes.py) implements the tie and normalization rules. The [sensitivity table](results/theme-sensitivity.csv) records five omissions per community with the partition and hubs fixed.

## Attribution and deployment

Derived from the [original CSCN tables](https://github.com/zgj19stat/FOLD/tree/2c71e264ca75b8ed959039b5f687b05bf357871c/data) by Guojun Zhu, Haofei Wang and Mingyang Ren, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The revised analysis updates authorship and paper links. Some bylines are incomplete and names may remain ambiguous.

GitHub Pages serves the self-contained `docs` directory from the main branch. The source text and derived result tables are public. A separate analysis workspace holds the fits and the prepared inputs. With `RECORDS` set to its folder of result tables and `HYPERGRAPHS` to the folder of the two hypergraphs, run the following commands from this repository with NumPy, SciPy, pandas, Node, Playwright and Chromium installed.

```sh
python3 tools/build_data.py "$RECORDS" --hypergraphs "$HYPERGRAPHS"
python3 tools/pages.py
python3 tools/tables.py
python3 tools/portable.py CSCN-Atlas.html
node tools/check.cjs CSCN-Atlas.html
```

The first command rebuilds the page data and `results/` and stops if a fit is missing. The third refreshes the checksums after an edit of the pages.
