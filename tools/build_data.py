"""Bundle verified CSCN V2 results as fully local bilingual display files."""
import argparse, base64, csv, json
from pathlib import Path
from collections import Counter
import numpy as np
from themes import verify, match, VOCAB, select

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('analysis',type=Path,help='SCALE output with prepared and results subdirectories')
args=parser.parse_args()
root=args.analysis
out=Path(__file__).resolve().parents[1]/'docs/assets'
def read(key):
    with ((root/'results')/(key+'.csv')).open(encoding='utf8',newline='') as f:
        return list(csv.DictReader(f))
def js(file,name,data):
    encoded=json.dumps(data,ensure_ascii=False,allow_nan=False,separators=(',',':')).replace('<',r'\u003c')
    (out/(file+'.js')).write_text('window.'+name+'='+encoded+';\n',encoding='utf8')
for k in 'CD':
    timing=read(k+'-timing')
    assert {row['method'] for row in timing}=={'scale','uniform'}
    assert all(float(row['pg'])<=3e-6 and abs(float(row['pg'])-float(row['replayed_pg']))<1e-10 for row in timing)
authors=read('authors')
idx={t['author_id']:i for i,t in enumerate(authors)}
n=len(idx)
assert n==len(authors)==30045 and all(k.startswith('author_') for k in idx)
def position(t,r):
    if not int(t[r+'_support']):return None
    return [round(float(t[r+'_x']),6),round(float(t[r+'_y']),6),int(t[r+'_group'][1:]),
            int(t[r+'_support']),int(t[r+'_distinct_peers'])]
people=[[t['display'],t['author_id'][7:],int(t['appendix']=='True'),*[position(t,r) for r in 'ZUV']] for t in authors]
assert [sum(bool(p[j]) for p in people) for j in range(3,6)]==[26298,17839,19165]
assert sum(p[2] for p in people)==59
groups=[[None] for r in 'ZUV']
hub=read('hubs')
labels={r['group']:r for r in read('theme-summary')}
verify(root/'results', bilingual=False)
titles=read('theme-titles')
for row in titles:
    assert ' | '.join(match(row['title'],labels[row['group']]['key'])) == row['matches']
# Explain repeated first choices in both directions.
refinements={}
candidates=read('theme-scores')
for role in 'ZUV':
    options={g:[] for g in labels if g.startswith(role)}
    for row in candidates:
        if row['group'] in options:
            numeric={k:float(row[k]) for k in ('h1','h2','total1','total2','score','lift','difference')}
            options[row['group']].append(dict(numeric,key=row['key']))
    broad=select(options,refine=False)
    for g,key in broad.items():
        others=[int(x[1:]) for x,k in broad.items() if k==key and x!=g]
        if others:
            refinements[g]=[VOCAB[key]['en'],VOCAB[key]['zh'],others,key!=labels[g]['key']]
for t in read('topics'):
    r='ZUV'.index(t['role'])
    assert len(groups[r])==int(t['group'])
    leaders=[idx[h['author_id']] for h in hub if h['role']==t['role'] and h['group']==t['group']]
    assert len(leaders)==2
    detail=labels[t['role']+t['group']]
    assert detail['topic']==t['topic']
    evidence=[int(detail[i]) for i in ['in_hits','in_total','out_hits','out_total','h1','total1','h2','total2']]
    assert sum(bool(p[3+r]) and p[3+r][2]==int(t['group']) for p in people)==int(t['members'])
    support=[]
    for j,i in enumerate(leaders,1):
        hits=[v for v in titles if v['group']==detail['group'] and int(v['hub'])==j]
        assert len(hits)==evidence[5+(j-1)*2] and all(idx[v['author_id']]==i for v in hits)
        docs=sorted([v for v in hits if v['matches']],key=lambda d:(-len(d['matches'].split(' | ')),d['title'].casefold(),d['paper']))
        assert len(docs)==evidence[4+(j-1)*2]
        support.append([[v['title'],v['matches'],v['doi']] for v in docs])
    groups[r].append([t['topic'],int(t['members']),int(t['absent_cap2']),int(t['peers_cap2']),leaders,
                      detail['key'],int(t['peers']),VOCAB[detail['key']]['zh'],evidence,support,
                      [int(authors[i][t['role']+'_robust_peers']) for i in leaders]])
assert len(groups[0])==13 and len(groups[1])==len(groups[2])
q=len(groups[1])-1
flows=[[int(v[str(i)]) for i in range(1,q+1)] for v in read('roles')]
both=Counter((p[4][2],p[5][2]) for p in people if p[4] and p[5])
assert flows==[[both[i,j] for j in range(1,q+1)] for i in range(1,q+1)]
layout=[[idx[v['author_id']],round(float(v['x']),5),round(float(v['y']),5)] for v in read('layout')]
assert len(layout)==len(set(t[0] for t in layout))==22020
with np.load(root/'prepared/C.npz',allow_pickle=False) as g:
    assert g['authors'].tolist()==list(idx)
    teams=[e for k in range(2,11) for e in g[str(k)].tolist()]
assert len(teams)==25718
freq=Counter(i for team in teams for i in team)
assert all(freq[i]==(p[3][3] if p[3] else 0) for i,p in enumerate(people))
directed=[]
visits=np.zeros(2*n,int)
with np.load(root/'prepared/D.npz',allow_pickle=False) as g:
    assert g['authors'].tolist()==list(idx)
    for a in range(1,6):
        for b in range(1,6):
            e=g[f'{a}_{b}']
            assert e.shape[1]==a+b and e[:,:a].max()<n<=e[:,a:].min()
            visits+=np.bincount(e.ravel(),minlength=2*n)
            payload=(e%n).astype('<u2').tobytes()
            directed.append([a,b,len(e),base64.b64encode(payload).decode('ascii')])
assert sum(v[2] for v in directed)==173360
for j,v in enumerate(visits):
    p=people[j%n][4+j//n]
    assert v==(p[3] if p else 0)
data=dict(display_name='CSCN V2',version='2.0.0',frozen_on='2026-12-29',people=people,groups=groups,flows=flows,refinements=refinements,
     caps=[[int(v[k]) for k in ['cited_cap','citing_cap','Hastie','Zou']] for v in read('caps')],
     orders=[[int(v[k]) for k in ['order','edges','authors_up_to_m','largest']] for v in read('orders')])
local={}
positions=read('balanced-positions')
fits=read('balanced-fits')
assert len(fits)==2 and all(y['method']=='Full' and float(y['replayed_pg'])<=3e-6 for y in fits)
for t in read('balanced-summary'):
    label=t['role']
    r='ZUV'.index(label)
    cap=int(t['max_team'])
    subset=[p for p in positions if p['role']==label]
    times=sorted(float(y['seconds']) for y in fits if int(y['max_team'])==cap)
    assert len(times)==1 and cap==(2 if r else 4)
    assert len(subset)==int(t['n'])==(256 if r else 400)
    sectors=Counter(int(p['sector']) for p in subset)
    assert (len(sectors)==4 and min(sectors.values())>=32) if r else sorted(sectors.values())==[50]*8
    in_both={idx[p['author_id']] for p in subset if int(p['small_incidence'])}
    assert len(in_both)==int(t['common'])
    selected={idx[p['author_id']] for p in subset}
    peers={i:set() for i in selected}
    if not r:
        for team in teams:
            for i in selected.intersection(team):peers[i].update(set(team)-{i})
    else:
        for a,b,size,enc in directed:
            arr=np.frombuffer(base64.b64decode(enc),dtype='<u2').reshape((size,a+b))
            for edge in arr.tolist():
                focal,other=(edge[:a],edge[a:]) if r==1 else (edge[a:],edge[:a])
                for i in selected.intersection(focal):peers[i].update(other)
    evidence={}
    for e in read('outside'):
        if e['role']!=label:continue
        i=idx[e['author_id']]
        j=idx[e['neighbor_id']]
        q=[int(e[x]) for x in ('small_shared','low_shared','large_shared','outside_shared')]
        assert q[0]<=q[1]<=q[2] and q[3]<=q[2]
        evidence[i,j]=q
    assert len(evidence)==len(in_both)*5
    persons=[]
    missing=[]
    for p in subset:
        i=idx[p['author_id']]
        if i not in in_both:
            assert not p['full_x'] and not p['full_nn']
            missing.append(i)
            continue
        row=dict(i=i,h=int(float(p['example_rank']))<=2,rank=int(float(p['example_rank'])),counts=[int(p[n+'_incidence']) for n in ['small','low','large']])
        assert row['counts'][2]==people[i][3+r][3]
        for m in ['full','large']:
            xy=[float(p[m+'_'+c]) for c in ['x','y']]
            nn=[idx[a] for a in p[m+'_nn'].split('|')]
            assert len(set(nn))==5 and i not in nn and set(nn)<=in_both
            if m=='large':assert [round(a,6) for a in xy]==people[i][3+r][:2]
            outside=[len((peers[i]&peers[v])-selected) for v in nn]
            assert sum(outside)==int(float(p[m+'_shared_outside']))
            row[m]=[xy,nn,outside]
        row['trace']=[evidence[i,j] for j in row['large'][1]]
        assert [a[3] for a in row['trace']]==row['large'][2]
        persons.append(row)
    result=dict(n=int(t['n']),people=persons,missing=missing,cap=cap,seconds=times[0],edges=[int(t[c]) for c in ['internal','incident','higher_incident']],
                      possible=int(t['possible']),avg=float(t['full_large_nn5']))
    # The coauthor example uses the paper's indirect tie rule. For each citation
    # role, show the newly linked pair with the most outside contacts at low orders.
    new=[v for v in read('outside') if v['role']==label and int(v['small_shared'])==0 and int(v['large_shared'])>0]
    choices=new if r else [v for v in new if idx[v['neighbor_id']] not in peers[idx[v['author_id']]]]
    pick=min(choices,key=lambda v:(-int(v['low_outside']),int(v['peer_rank']),int(v['neighbor_rank'])))
    result.update(gain=len(new),affected=len(set(v['author_id'] for v in new)),example=[idx[pick['author_id']],idx[pick['neighbor_id']]],
                  scale=next(float(t['seconds']) for t in read(('D' if r else 'C')+'-timing') if t['method']=='scale'))
    assert sum(len(v['trace']) for v in persons)==5*len(in_both)
    local[label]=result
assert set(local)==set('ZUV')
assert {p['author_id'] for p in positions if p['role']=='U'}=={p['author_id'] for p in positions if p['role']=='V'}
data['local']=local
js('atlas-data','CSCN',data)
js('teams','LINKS',[layout,teams,directed])
print('Verified displays, author IDs, group totals, role overlap, team and citation membership counts.')
