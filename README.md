# CSCN Atlas

[Explore in English](https://cscn-atlas.github.io/) · [切换至中文](https://cscn-atlas.github.io/cn/) · [Download analysis tables](results/README.md)

The atlas shows coauthorship and citation roles in a revision of the Cross-Statistics Citation Network, CSCN V2. Release 2.0.0 was frozen on 27 December 2026 with 27,331 author records. Both languages share English author names and stable identifiers within this release. Search by name or ID. All interaction runs in the browser.

## Explore

* [Play the expansion from a local network](https://cscn-atlas.github.io/#local?r=Z&author=42aa83635bf4e035&peer=f154cdbcf03c19ba&play=1). Lixing Zhu and Heng Lian share no collaborator in the selection. Keep the four-person limit and expand to the registry to see how Gaorong Li and six other authors connect them. At five, an eighth collaborator appears. Zhou Yu wrote with Zhu in a [team of three](https://doi.org/10.1016/j.jmva.2012.02.004) and with Lian in a [team of five](https://doi.org/10.1016/j.jmva.2018.11.005). Search for a common contact, inspect both team records, or choose another neighbor. The three steps change which observed teams are visible. The fitted positions remain fixed.

* The **[Local fits](https://cscn-atlas.github.io/#local)** view compares the same authors from a large SCALE fit and a small exhaustive likelihood fit. Select an author to follow their five nearest neighbors. The selections cover all sectors and include 400 coauthors and 256 citation authors. Toggle the backdrop to locate the selected authors in the larger population.
* Select a community to see its two hubs, title coverage and the titles and terms supporting its label. An available DOI opens in a new tab.
* Select an author and choose **Compare team sizes**. Change the limits on observed teams with the fitted positions and groups held fixed.
* Citation ribbons connect the same people in their cited and citing roles. Choose a ribbon and use **2 × 2 only** to see who remains active in both roles. Compare [computational biology](https://cscn-atlas.github.io/#citations?r=U&flow=5-5) and [econometrics and time series](https://cscn-atlas.github.io/#citations?r=U&flow=7-7).
* The coauthorship graph counts distinct teams of two through ten. For citations keep the full linked team of the cited paper, remove shared authors from the citing team, require one to five per side and collapse repeated ordered pairs.
* SCALE estimates use two latent coordinates with ridge regularization. Both full-network fits and their Uniform comparisons reached the projected gradient tolerance of 0.000003. Most variation in the citation positions lies along a single direction. These are descriptive analyses of this corpus.

## Connections and held-out validation

The [sources of new connections](https://cscn-atlas.github.io/#local?r=Z&section=sources) follow the same five-neighbor lists as the individual examples. Replay the expansion or select a step. The first colored segment counts ordered pairs that gain a first shared contact when all authors enter at the local limits. The second counts those that need larger teams. Both percentages use the number of newly connected pairs in that role.

The [validation section](https://cscn-atlas.github.io/#about?section=validation) presents the coauthorship loss bounds and missing-author comparisons from Supplement D.7. [The display values](docs/assets/validation-data.js) are shared by both languages. The loss ratios compare Uniform with SCALE on held-out teams. They describe a separate set of fits from the maps.

## Community labels

Each role uses the same [34 subject vocabularies](tools/vocabularies.json). Exclude papers by either hub to measure title coverage inside and outside the group. Require at least five percentage points of excess coverage and an inside share at least 1.4 times the outside share. Each hub must have two or more matching titles covering at least 10% of their titles in that role. Scores multiply the excess, the base-two logarithm of the coverage ratio and the geometric mean of the two hub shares. When several groups in the same role share their top choice, we reserve every top choice and visit the tied groups in group number order. Each takes the highest ranked unused alternative that meets the same thresholds, keeping its top choice if none is available. For example, [Z6](https://cscn-atlas.github.io/#map?group=6) retains Bayesian modeling and [Z7](https://cscn-atlas.github.io/#map?group=7) takes Bayesian nonparametrics. A label describes a pattern in the titles, and individual authors may work in several areas.

Run `python3 tools/themes.py` to check all 884 scores, bilingual labels and threshold variants from the published counts. The [selection code](tools/themes.py) implements the tie and normalization rules. The [sensitivity table](results/theme-sensitivity.csv) records five omissions per group with the partition and hubs fixed.

## Attribution and deployment

Derived from the [original CSCN tables](https://github.com/zgj19stat/FOLD/tree/2c71e264ca75b8ed959039b5f687b05bf357871c/data) by Guojun Zhu, Haofei Wang and Mingyang Ren, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The revised analysis updates authorship and paper links. Some bylines are incomplete and names may remain ambiguous.

GitHub Pages serves the self-contained `docs` directory from the main branch. The source text and derived result tables are public. The separate analysis workspace holds the raw optimization checkpoints and prepared inputs. Given that workspace, run the following commands from this repository with NumPy, Node, Playwright and Chrome installed.

```sh
python3 tools/build_data.py "$ANALYSIS"
python3 tools/tables.py "$ANALYSIS"
python3 tools/pages.py
python3 tools/portable.py CSCN-Atlas.html
node tools/check.cjs CSCN-Atlas.html
```
