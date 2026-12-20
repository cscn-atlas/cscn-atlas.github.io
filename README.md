# CSCN Atlas

[Explore in English](https://cscn-atlas.github.io/) · [中文图谱](https://cscn-atlas.github.io/cn/)

Explore the Cross-Statistics Citation Network in English or Chinese. The atlas links coauthorship teams, directed citation roles and two-dimensional SCALE estimates for a registry of 27,663 authors. It runs entirely in the browser with no service credentials, tracking scripts or external runtime assets.

## Open the site

Open [docs/index.html](docs/index.html) in a browser for English or [docs/cn/index.html](docs/cn/index.html) for Chinese. The language link preserves the selected author, view, filters and map camera. For a local server, run `python3 -m http.server 8181 --bind 127.0.0.1 --directory docs` and visit [localhost](http://127.0.0.1:8181/). Run `python3 tools/portable.py CSCN-Atlas.html` to generate a standalone bilingual HTML file.

The site uses only relative assets. For GitHub Pages, use [Deploy from a branch](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) with branch `main` and folder `/docs`. The same static directory works at a project subpath or at a domain root.

## Explore

* **Coauthorship** starts with the eleven largest groups. Press play beside the team-size slider to reveal teams of size two through nine. The layout and full-network community assignments stay fixed. Select an author to see their contacts across the full network. Switch to latent space to see every active author.
* **Citations** shows the same authors in two roles. The ribbon width counts authors. Select the badge on a ribbon or browse all combinations from either group panel. Cited and citing coordinates have separate views.
* **Compare** follows a fixed 233-person roster. Select a researcher to compare the small fit and the corresponding subset of the full fit. Ranks and neighbors are computed over common active authors. An optional overlay includes roster members missing from the restricted fit.
* **Findings** explores sensitivity to team size and reports member recovery for one paired holdout. Both fits used SCALE. These comparisons do not establish superiority over other sampling designs.
* **Community details** compare the shares of authors with matching titles inside and outside a group after excluding all papers by its two hubs. For each hub, the counts use their own titles in the displayed role. For labels that combine areas, a match on either vocabulary counts once.
* **About** explains the underlying data, interaction weights, community labels and limitations.

## Data and scope

[CSCN](https://github.com/zgj19stat/FOLD/tree/2c71e264ca75b8ed959039b5f687b05bf357871c/data) was released by Guojun Zhu, Haofei Wang and Mingyang Ren under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). This atlas derives complete team sets, fitted coordinates, descriptive groups and comparison statistics. Source identifiers are retained. Display labels and rankings describe the corpus and should not be read as judgments of individual researchers.

The hosted files contain data needed for the interactive analysis. They omit private workspace paths, manuscripts, authentication material and optimization checkpoints. The two Javascript data bundles are readable by anyone who has the website. They are frozen exports, with no server-side inference.

## Development

The published directory is self-contained. To rebuild the HTML shells use `python3 tools/pages.py`. The optional `tools/build_data.py` takes the SCALE v3 result tables directory (including `theme-summary.csv`) and the complete prepared coauthorship NPZ as positional arguments. It requires NumPy. These analysis inputs are separate from the site. The script checks all team-incidence counts and shared roster sizes before writing the display bundles.

With Playwright and Chrome installed, run `node tools/check.cjs` to serve a temporary project subpath on loopback and test navigation, linked views, bilingual deep links and small screens. No account or remote API is required.
