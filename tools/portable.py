"""Make an offline HTML copy. Reads only the static website."""
from pathlib import Path
from base64 import b64encode
import argparse
import re
p=argparse.ArgumentParser()
p.add_argument('output',type=Path)
args=p.parse_args()
site=Path(__file__).resolve().parents[1]/'docs'
s=(site/'index.html').read_text(encoding='utf8')
s=s.replace('<html lang="en">','<html lang="en" data-standalone>')
s=s.replace('href="assets/mark.svg"', 'href="data:image/svg+xml;base64,'+b64encode((site/'assets/mark.svg').read_bytes()).decode('ascii')+'"')
s=s.replace('<link rel="stylesheet" href="assets/atlas.css">','<style>'+(site/'assets/atlas.css').read_text(encoding='utf8')+'</style>')
def inline(m):
    code=(site/m[1]).read_text(encoding='utf8')
    assert '</script' not in code.lower()
    return '<script>'+code+'</script>'
s=re.sub(r'<script defer src="(assets/[-a-z]+\.js)"></script>',inline,s)
assert 'src="assets/' not in s
args.output.write_text(s,encoding='utf8')
