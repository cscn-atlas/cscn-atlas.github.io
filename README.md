# CSCN Atlas

[Explore in English](https://cscn-atlas.github.io/) · [切换至中文](https://cscn-atlas.github.io/cn/) · [Download analysis tables](results/README.md)

The atlas shows coauthorship and citation roles in a revision of the Cross-Statistics Citation Network, CSCN V2. It was frozen on 29 December 2026 with 30,045 author records. Both languages share English author names and stable identifiers within this release. Search by name or ID. All interaction runs in the browser.

## Explore

* [Play the shared contacts](https://cscn-atlas.github.io/#shared?r=Z&author=3b874bf799595487&peer=8aabdcd10b3a49f8&play=1) of Wenbin Lu and Hongtu Zhu. They have no common coauthor among the 400 selected authors, seven with all authors and the same limit of four per team, and nine with all team sizes. Select a shared contact to inspect both teams.
* Select a community to see its two hubs, title coverage and the titles supporting its label. An available DOI opens in a new tab.
* Select an author and choose **Compare team sizes**. Change the limits on the present teams with the fitted positions and communities held fixed.
* Citation ribbons connect the same people in their cited and citing roles. Choose a ribbon and use **2 × 2 only** to see who remains active in both roles. Compare [genomics](https://cscn-atlas.github.io/#citations?r=U&flow=5-5) and [econometrics and time series](https://cscn-atlas.github.io/#citations?r=U&flow=7-7).
* The [cited](https://cscn-atlas.github.io/#citations?r=U&view=space) and [citing](https://cscn-atlas.github.io/#citations?r=V&view=space) views show the fitted positions of all active authors. The fields of statistics surround the origin in the same order in both roles. Codes mark the communities, and a click on a code selects the community.

## Data and fits

The coauthorship hypergraph has 25,718 distinct teams of two to ten authors. For citations we keep the full linked team of the cited paper, remove shared authors from the citing team, require one to five authors per side and count each ordered pair of teams once. This leaves 173,360 pairs.

Coauthorship follows an inner-product model with a degree parameter and a two-dimensional position for each author. SCALE maximizes its likelihood over all possible teams. Citations follow a tensor model with a degree parameter and a two-dimensional position for each author and role. The odds of a citation are a sum over 12 directions in the plane of products with one positive coordinate per author, so SCALE maximizes this likelihood over all possible citations without draws as well. Both fits use ridge penalties, and the atlas shows the best of three starts. The positions describe this corpus.

Communities come from repeated runs of the [Leiden algorithm](https://doi.org/10.1038/s41598-019-41695-z) on the present hyperedges, weighted by the fitted interaction. The atlas shows the ten coauthorship and 12 citation communities with at least 1% of the active vertices. The [about page](https://cscn-atlas.github.io/#about) describes the procedure and its stability. The citation communities reflect the citations more than the tensor model.

## Shared contacts

A contact of an author is a coauthor, a citing author or a cited author, depending on the role. The [shared contacts page](https://cscn-atlas.github.io/#shared) considers selected authors who have a contact within the selection, and counts the pairs with a contact in common in three steps. The first uses only teams within the selection, with at most four authors per team or two per side of a citation. The second adds the teams of all 30,045 authors under the same limits. The third adds larger teams. The [bars](https://cscn-atlas.github.io/#shared?r=Z&section=sources) give the share of pairs at each step and role. The counts describe the data and use no fitted model.

## Held-out comparison

The [held-out section](https://cscn-atlas.github.io/#about?section=validation) compares SCALE with order-by-order sampling, uniform sampling and a model without positions, and compares SCALE fits to three training sets. Each of five splits holds out a random tenth of the possible hyperedges. The relative loss is the held-out negative log likelihood as a percentage of its value under one constant probability per order. SCALE has the smallest loss in every split for both networks. [One file](docs/assets/validation-data.js) supplies the values in both languages. These fits are separate from those behind the maps.

## Community labels

Labels come from paper titles, which the fits do not use. The [vocabularies](tools/vocabularies.json) define 27 topics in statistics by title words, and an author counts for a topic if one of the author's titles contains such a word. The [label of a community](tools/communities.json) names one or two topics, each more common there than in any other community of the role. A label describes a pattern in the titles, and individual authors may work in several areas.

The hubs follow from the labels. For each author we omit each paper in turn and record the smallest number of distinct contacts left. The hubs of a community are the two authors with the largest numbers among the members with words of the label in at least a quarter of their titles. Ties are resolved by distinct contacts on all papers, then present hyperedges, then identifier.

Run `python3 tools/themes.py` to check the bilingual labels against the [published counts](results/theme-scores.csv).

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
