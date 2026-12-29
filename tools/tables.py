"""Export derived tables only. Run after building the display bundles."""
import csv
import hashlib
import json
from pathlib import Path
import shutil
import sys
from themes import verify, VOCAB
root=Path(sys.argv[1])
src=root/'results'
release=Path(__file__).resolve().parents[1]/'results'
release.mkdir(exist_ok=True)
def read(name):
    with (src/(name+'.csv')).open(newline='',encoding='utf8') as f:
        return list(csv.DictReader(f))
def copy(path,out):
    assert path.is_file()
    shutil.copyfile(path,release/out)
people=read('authors')
assert len(people)==len({p['author_id'] for p in people})==30045
assert all(not any('\u4e00'<=c<='\u9fff' for c in p['display']) for p in people)
keys=['author_id','display','R','h','appendix']+[r+'_'+col for r in 'ZUV' for col in
     ['support','papers','x','y','uniform_x','uniform_y','group','shown','topic','distinct_peers','robust_peers','peers_cap2','percentile','hub']]
with (release/'authors.csv').open('w',encoding='utf8',newline='') as f:
    wr=csv.DictWriter(f,keys,lineterminator='\n',extrasaction='ignore')
    wr.writeheader()
    for p in people:
        for r in 'ZUV':
            if not int(p[r+'_support']):
                assert not p[r+'_group']
                for col in ['x','y','uniform_x','uniform_y']:
                    p[r+'_'+col]=''
        wr.writerow(p)
def export(name,rows,keys):
    assert rows and keys
    with (release/(name+'.csv')).open('w',encoding='utf8',newline='') as f:
        wr=csv.DictWriter(f,keys,lineterminator='\n',extrasaction='ignore')
        wr.writeheader()
        wr.writerows(rows)
direct=['topics','hubs','outside','coverage','orders','caps','theme-summary','theme-sensitivity','theme-scores',
        'stability','D-thinning','C-sampling','D-sampling']
for name in direct:
    if name == 'theme-summary':
        records = read(name)
        fields = [field for field in records[0] if field != 'chinese']
        fields.insert(fields.index('topic')+1,'chinese')
        for record in records:
            record['chinese'] = VOCAB[record['key']]['zh']
        export(name, records, fields)
    else:
        copy(src/(name+'.csv'),name+'.csv')
local=['balanced-positions','balanced-summary','balanced-fits']
export(local[0],read(local[0]),'role author_id display sector large_group large_peers example_rank small_incidence low_incidence large_incidence large_x large_y full_x full_y large_nn full_nn full_large_shared full_direct large_direct full_shared_outside large_shared_outside'.split())
export(local[1],read(local[1]),'network max_team role n common internal incident higher_incident possible full_large_nn5 none distance_spearman mean_full_external mean_large_external full_minor_share full_start_spearman'.split())
selected=read(local[2])
assert sorted((t['network'],int(t['max_team']),int(t['n'])) for t in selected)==[('C',4,400),('D',2,256)]
export(local[2],selected,'network max_team method start n positive possible iterations seconds loss replayed_pg'.split())
tables=[]
for k in 'CD':
    timing=k+'-timing'
    detail=k+'-positions'
    tables+=[timing,detail]
    export(timing,read(timing),'graph method positive possible retained preparation pilots sampling steps final_fit seconds pg loss alternative replayed_pg position_bounds'.split())
    rows=[row for row in read(detail) if row['point']=='final']
    export(detail,rows,[v for v in rows[0] if not v.startswith('displacement')])
expected={n+'.csv' for n in ['authors']+direct+local+tables}
assert {p.name for p in release.glob('*.csv')}==expected
both=[t for t in people if t['U_shown']=='True' and t['V_shown']=='True']
assert sum(int(v['both55']) for v in read('coverage'))==len(both)
assert sum(int(v['both22']) for v in read('coverage'))==sum(min(int(t[k+'_peers_cap2']) for k in 'UV')>0 for t in both)
assert len(read('topics'))==len(read('theme-summary')) and len(read('hubs'))==2*len(read('topics'))
verify(release)
(release/'SHA256SUMS').write_text(''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.name+'\n'
    for p in sorted(release.glob('*.csv'))),encoding='ascii')
