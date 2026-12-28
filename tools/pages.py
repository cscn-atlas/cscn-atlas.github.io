from pathlib import Path
root=Path(__file__).resolve().parents[1]/'docs'
for cn in [False,True]:
    prefix='../' if cn else ''
    lang='zh-CN' if cn else 'en'
    title='CSCN 图谱 · 统计学合作与引用网络' if cn else 'CSCN Atlas · Coauthorship and citation networks'
    detail='探索 CSCN V2 收录的 27,331 条作者记录及其合作、引用关系与潜在位置。' if cn else 'Explore research teams, citation roles and the fitted positions of authors in the Cross-Statistics Citation Network (CSCN V2), with 27,331 records.'
    page=f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#080e19">
<meta name="description" content="{detail}">
<title>{title}</title>
<link rel="icon" href="{prefix}assets/mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="{prefix}assets/atlas.css">
</head>
<body>
<header id="top"></header><main id="main"></main>
<div id="tip" hidden></div><div id="toast" role="status" hidden></div>
<dialog id="search"></dialog><dialog id="guide"></dialog>
<noscript>{'浏览此交互图谱需要启用 JavaScript。' if cn else 'Please enable JavaScript to explore the atlas.'}</noscript>
<script defer src="{prefix}assets/atlas-data.js"></script>
<script defer src="{prefix}assets/teams.js"></script>
<script defer src="{prefix}assets/app.js"></script>
<script defer src="{prefix}assets/map.js"></script>
<script defer src="{prefix}assets/validation-data.js"></script>
<script defer src="{prefix}assets/evidence.js"></script>
<script defer src="{prefix}assets/pages.js"></script>
</body></html>
"""
    (root/('cn/' if cn else '')/'index.html').write_text(page)
