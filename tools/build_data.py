"""Build the public atlas from frozen CSCN tables, with no raw manuscript content."""
import argparse, csv, json, itertools
from pathlib import Path
from collections import Counter
import numpy as np
p=argparse.ArgumentParser()
p.add_argument('results',type=Path)
p.add_argument('graph',type=Path)
a=p.parse_args()
out=Path(__file__).resolve().parents[1]/'docs/assets'
def read(key):
    with open(a.results/(key+'.csv'),encoding='utf8') as f:
        return list(csv.DictReader(f))
def js(file,name,data):
    encoded=json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(',',':')).replace('<',r'\u003c')
    (out/(file+'.js')).write_text('window.'+name+'='+encoded+';\n', encoding='utf8')
authors=read('authors')
idx={t['author_id']:i for i,t in enumerate(authors)}
roster={t['author_id'] for t in read('roster-roles')}
assert len(idx)==len(authors)==27663 and len(roster)==233
roles='ZUV'
def position(t,r):
    if not int(t[r+'_support']):return None
    return [round(float(t[r+'_x']),6),round(float(t[r+'_y']),6),int(t[r+'_group'][1:]),int(t[r+'_support']),int(t[r+'_distinct_peers'])]
people=[[t['display'],t['author_id'][7:],int(t['author_id'] in roster),*[position(t,r) for r in roles]] for t in authors]
assert all(t['author_id'].startswith('author_') for t in authors)
assert [sum(bool(p[j]) for p in people) for j in range(3,6)]==[23708,17456,16508]
small=[{} for _ in roles]
for v in read('zoom'):
    s=small[roles.index(v['role'])]
    s[idx[v['author_id']]]=[float(v['small_x']),float(v['small_y']),int(v['small_support']),
       int(v['small_rank']),int(v['large_rank']),*[ [idx[i] for i in v[k+'_neighbors'].split()] for k in ['small','large']]]
assert list(map(len,small))==[186,146,159]
groups=[[None] for _ in roles]
hub=read('hubs')
labels={r['group']:r for r in read('theme-summary')}
assert len(labels)==29
# Keep the source identifiers separate when a displayed name varies across bylines.
people[idx['author_cfe30f63afb15d36']][0]='T. Cai [15d36]'
for t in read('topics'):
    r=roles.index(t['role'])
    assert len(groups[r])==int(t['group'])
    leaders=[idx[h['author_id']] for h in hub if h['role']==t['role'] and h['group']==t['group']]
    assert len(leaders)==2
    details=labels[t['role']+t['group']]
    assert details['topic']==t['topic']
    evidence=[int(details[i]) for i in ['in_hits','in_total','out_hits','out_total','h1','total1','h2','total2']]
    groups[r].append([t['topic'],int(t['members']),int(t['absent_cap2']),int(t['roster']),leaders,t['phrase'],int(t['users']),details['chinese'],evidence])
flows=[[int(v[str(i)]) for i in range(1,10)] for v in read('roles')]
assert sum(map(sum,flows))==13064
layout=[[idx[v['author_id']],round(float(v['x']),5),round(float(v['y']),5)] for v in read('layout')]
assert len(layout)==18278
graph=np.load(a.graph,allow_pickle=False)
assert list(graph['authors'])==list(idx)
teams=[e for k in range(2,10) for e in graph[str(k)].tolist()]
assert len(teams)==23848
freq=Counter(itertools.chain.from_iterable(teams))
assert all(freq[i]==(v[3][3] if v[3] else 0) for i,v in enumerate(people))
checks=[[float(d[k]) for k in ['small','large','small_matched','large_matched','small_support','large_support']]+[int(d['queries'])] for d in read('C-validation')+read('D-validation') if d['selection']=='all' and d['role']!='both']
data=dict(people=people,small=small,groups=groups,flows=flows,checks=checks,
     caps=[[int(v[k]) for k in ['cited_cap','citing_cap','Hastie','Zou']] for v in read('caps')],
     orders=[[int(v[k]) for k in ['order','edges','authors_up_to_m','largest']] for v in read('orders')])
js('atlas-data','CSCN',data)
js('teams','LINKS',[layout,teams])
print('Author IDs, team incidences, roster, paired positions and group totals verified.')
