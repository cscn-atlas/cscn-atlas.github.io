/* Usage: node tools/check.cjs [CSCN-Atlas.html]. Requires Playwright and Chromium. */
const {chromium}=require('playwright'),http=require('node:http'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs'),results=path.resolve(__dirname,'../results'),prefix='/cscn-atlas/';
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(!pathname.startsWith(prefix)){res.writeHead(404);res.end();return}
 let file=path.resolve(root,decodeURIComponent(pathname.slice(prefix.length))+(pathname.endsWith('/')?'index.html':''));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml'})[path.extname(file)]+'; charset=utf-8');
 fs.createReadStream(file).pipe(res)
});
const table=name=>{
 const [head,...rows]=fs.readFileSync(path.join(results,name),'utf8').trim().split('\n').map(line=>line.split(','));
 return rows.map(row=>Object.fromEntries(head.map((key,i)=>[key,row[i]])));
};
// Relative loss of each split, recomputed from the published losses.
function relative(rows,column){
 const sums=new Map();
 for(const t of rows){const s=sums.get(t.split)||[0,0];s[0]+=+t[column];s[1]+=+t.constant;sums.set(t.split,s)}
 return [...sums].sort((a,b)=>a[0]-b[0]).map(([,[a,b]])=>100*a/b);
}
const near=(a,b,tol=.011)=>{assert.equal(a.length,b.length);a.forEach((v,i)=>assert(Math.abs(v-b[i])<tol,v+' differs from '+b[i]))};
const pooled=(rows,column)=>100*rows.reduce((s,t)=>s+ +t[column],0)/rows.reduce((s,t)=>s+ +t.constant,0);

(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const start='http://127.0.0.1:'+server.address().port+prefix;
 const b=await chromium.launch();
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',res=>{if(res.status()>=400||!res.url().startsWith(start))errors.push([res.url(),res.status()])});
 const text=async sel=>p.locator(sel).first().textContent();
 const click=async sel=>p.locator(sel).first().click();
 const wait=async sel=>p.waitForSelector(sel,{state:'visible'});
 const nav=async name=>{await click('nav a[href="#'+name+'"]');await wait('body.'+name)};

 // Registry, communities and author names.
 await p.goto(start);await wait('#teamN');
 assert.equal(await p.locator('html').getAttribute('lang'),'en');
 assert.equal(await text('#rail .stat strong'),'26,298');
 assert.deepEqual(await p.evaluate(()=>[CSCN.version,CSCN.display_name,CSCN.frozen_on]),['V2','CSCN V2','2026-12-29']);
 assert.equal(await p.evaluate(()=>P.length),30045);
 assert.equal(await p.evaluate(()=>new Set(P.map(t=>t[1])).size),30045);
 assert.equal(await p.evaluate(()=>P.filter(t=>/[\u3400-\u9fff]/.test(t[0])).length),0);
 assert.equal(await p.evaluate(()=>P.filter(t=>t[1].startsWith('v3_')).length),787);
 assert.equal(await p.evaluate(()=>P.filter(t=>t[2]).length),59);
 async function namesOnly(){
   await click('#openSearch');
   await p.fill('#query',String.fromCharCode(0x5f20,0x5b87,0x8c26));
   assert.equal(await p.locator('#hits [data-person]').count(),0);
   for(const q of ['Yuqian Zhang','Zhang Yuqian','zhangyuqian']){
     await p.fill('#query',q);
     assert.match(await text('#hits [data-person]'),/Yuqian Zhang/);
   }
   for(const q of ['Ji Zhu','Zhu Ji','zhuji']){
     await p.fill('#query',q);
     const names=await p.locator('#hits [data-person] span').allTextContents();
     assert.deepEqual(names.filter(x=>x.startsWith('Ji Zhu [')).sort(),['Ji Zhu [46099]','Ji Zhu [7c47c]']);
   }
   await p.fill('#query','author_004cee2a57e7c47c');
   assert.match(await text('#hits [data-person]'),/^Ji Zhu \[7c47c\]/);
   await click('#xsearch');
 }
 await namesOnly();
 for(const [r,n] of [10,12,12].entries())for(const col of [0,7]){
   const labels=await p.evaluate(([r,col])=>CSCN.groups[r].slice(1).map(v=>v[col].trim().toLowerCase()),[r,col]);
   assert.equal(labels.length,n);assert.equal(new Set(labels).size,n);
 }
 assert(await p.evaluate(()=>G.every((groups,r)=>groups.slice(1).every(g=>
    g[4].length===2&&g[10].length===2&&g[10][0]>=g[10][1]&&g[10].every((v,i)=>v>0&&v<=info(g[4][i],r)[4])))));
 // Community sizes and active authors agree with the fitted positions and the published author table.
 assert.deepEqual(await p.evaluate(()=>G.map((groups,r)=>groups.slice(1).every((g,k)=>P.filter(t=>t[3+r]&&t[3+r][2]===k+1).length===g[1]))),[true,true,true]);
 assert.deepEqual(await p.evaluate(()=>[0,1,2].map(r=>P.filter(t=>t[3+r]).length)),[26298,17839,19165]);
 assert(await p.evaluate(()=>coord.filter(Boolean).length===22291&&coord.every(a=>!a||a.every(Number.isFinite))));
 assert.equal(await p.locator('.groupRow').count(),10);

 // Community panels.
 for(const [g,name] of [[3,'Nonparametric estimation & robust statistics'],[6,'Causal inference & clinical trials'],[10,'Experimental design']])
   assert.equal(await text('.groupRow[data-k="'+g+'"] .groupName'),name);
 for(const [g,name,titles] of [[3,'Nonparametric estimation & robust statistics',22],[6,'Causal inference & clinical trials',81]]){
   await click('.groupRow[data-k="'+g+'"]');await wait('.evidence');
   assert.equal(await text('#rail h2'),name);
   assert.equal(await p.locator('.evidence details li').count(),titles);
   await click('#return');await wait('.groupList');
 }

 // Team size slider, zoom and language with the same view state.
 await p.locator('#teamN').press('Home');
 assert.equal(await text('#rail .stat strong'),'10,991');
 assert.equal(await text('#rail .stat+.stat strong'),'10,234');
 assert.equal(await text('.groupRow[data-k="10"] small'),'129');
 await click('#replay');await p.waitForFunction(()=>document.getElementById('teamN').value==='3');await click('#replay');
 await p.locator('#teamN').press('Home');
 await click('#in');await p.waitForFunction(()=>document.querySelector('#reset').textContent==='132%');
 const hash=new URL(p.url()).hash;
 await click('#lang');await wait('#teamN');
 await namesOnly();
 assert.equal(new URL(p.url()).hash,hash);assert.equal(await text('#rail h1'),'合作网络');assert.equal(await text('#reset'),'132%');
 for(const [g,name] of [[3,'非参数估计与稳健统计'],[6,'因果推断与临床试验'],[10,'试验设计']])
   assert.equal(await text('.groupRow[data-k="'+g+'"] .groupName'),name);
 await click('#fit');await p.locator('#teamN').press('End');
 await click('.groupRow[data-k="1"]');await wait('.evidence');
 await click('.evidence > summary');await click('.evidence details > summary');
 assert.equal(await p.locator('.evidence details').first().locator('li').count(),65);
 await click('#return');await wait('#tour');
 await click('#tour');await click('#next');await click('#prev');await click('#jump');await wait('#paired0');

 // Team size page.
 assert.equal(await text('#main h2'),'Peter Hall');
 assert.equal(await text('#sum0'),'39');assert.equal(await text('#sum1'),'98');
 await click('#lang');await wait('#paired1');
 await click('.controlRow .chips a:nth-child(2)');await p.waitForFunction(()=>document.querySelector('#main h2')?.textContent==='Aviv Regev');
 assert.equal(await text('#sum0'),'6');assert.equal(await text('#sum1'),'131');
 await p.locator('[data-limit=n]').press('End');assert.equal(await text('#sum0'),'131');
 await click('.controlRow .chips a:nth-child(4)');await wait('[data-limit=a]');
 assert.equal(await text('#sum0'),'683');assert.equal(await text('#sum1'),'2,760');
 await p.locator('[data-limit=a]').press('End');assert.equal(await text('#sum0'),'1,235');
 await click('#lang');await wait('[data-limit=a]');assert.equal(await text('#sum0'),'1,235');
 await click('#lang');await wait('[data-limit=a]');
 assert(await p.evaluate(()=>{
   const h=links(P.findIndex(t=>t[0]==='Trevor Hastie'),1),z=links(P.findIndex(t=>t[0]==='Hui Zou'),1);
   return caps.every(([a,b,t,u])=>t===contacts(h,a,b).tally.size&&u===contacts(z,a,b).tally.size)
 }));

 // Citation roles.
 await nav('citations');await wait('[data-flow]');
 assert.equal(await text('#rail .stat strong'),'22,863');
 assert.deepEqual(await p.evaluate(()=>[flows.flat().reduce((s,v)=>s+v,0),flows.reduce((s,row,i)=>s+row[i],0)]),[13854,9826]);
 assert.equal(await p.locator('path[data-flow]').count(),await p.evaluate(()=>flows.flat().filter(Boolean).length));
 await click('[data-diag="5"]');await wait('#subsetSize');
 assert.equal(await text('#subsetSize'),'326 / 1,126');
 assert.match(await text('.route+p'),/1,312.*U5.*85\.8%.*V5/);
 assert.deepEqual(await p.locator('.route .groupCode').allTextContents(),['U5','V5']);
 await click('[data-subset="1"]');assert.equal(await p.evaluate(()=>window.flowMembers.length),326);
 await click('#lang');await wait('#subsetSize');assert.equal(await p.evaluate(()=>window.flowMembers.length),326);
 await click('#lang');await wait('#subsetSize');await click('[data-subset="0"]');
 assert.equal(await p.evaluate(()=>window.flowMembers.length),1126);
 await click('[data-diag="7"]');await p.waitForFunction(()=>document.getElementById('subsetSize')?.textContent==='646 / 872');
 await click('[data-diag="1"]');await p.waitForFunction(()=>document.getElementById('subsetSize')?.textContent==='886 / 1,772');
 assert.equal(await text('#rail h2'),'1,772 authors');
 await click('#morePeople');assert.equal(await p.locator('#memberList .person').count(),60);
 await click('#memberList .person');await wait('#plot canvas');await wait('.coords');
 await click('[data-mode="2"]');await wait('#plot canvas');
 // The citation positions use both coordinates, and the fields follow the same order around the origin in both roles.
 await click('#return');await wait('.groupList');
 const order=await p.evaluate(()=>[1,2].map(r=>{
   const mid=v=>{v.sort((a,b)=>a-b);return (v[(v.length-1)>>1]+v[v.length>>1])/2};
   const turn=G[r].map((g,k)=>{const own=P.map(t=>t[3+r]).filter(t=>k&&t&&t[2]===k&&t[3]>=20);return k&&Math.atan2(mid(own.map(t=>t[1])),mid(own.map(t=>t[0])))});
   const full=2*Math.PI;return turn.map((a,k)=>[(a-turn[1]+2*full)%full,k]).slice(1).sort((a,b)=>a[0]-b[0]).map(v=>v[1])
 }));
 assert.deepEqual(order[0],order[1]);assert.equal(order[0].length,12);
 for(const r of [1,2]){await click('[data-mode="'+r+'"]');await wait('.groupList');await wait('#plot canvas');assert.match(await text('#rail .note'),/at least 20 citations/)}
 await click('[data-mode="1"]');await click('.groupRow[data-k="8"]');await wait('#return');
 assert.equal(await text('#rail h2'),'Survey sampling & ecology');assert.equal(await p.locator('.evidence').count(),1);

 // Search by name and identifier, also across roles.
 await nav('map');await wait('#teamN');
 for(const [q,display] of [['T. Tony Cai','T. Tony Cai'],['Tianxi Cai','Tianxi Cai'],['author_madstat_5141','T. Tony Cai'],['author_622846d4b7720dcf','Tianxi Cai'],['Michael I. Jordan','Michael I. Jordan'],['Baihua He','Baihua He'],['Xiaonan Hu','Xiaonan Hu'],['Sheng Fu','Sheng Fu'],['Yu Gu','Yu Gu'],['Yuqian Zhang','Yuqian Zhang'],['author_v3_2ed0810b643c984e','Yuqian Zhang']]){
   await click('#openSearch');await p.fill('#query',q);await p.press('#query','Enter');
   await p.waitForFunction(t=>document.querySelector('#rail h2')?.textContent===t,display)
 }
 assert.equal(await text('#rail .stat+.stat strong'),'2');
 await click('.roleSwitch [data-side="1"]');await wait('body.citations');assert.equal(await text('#rail .stat strong'),'5');
 assert.equal(await text('#rail .stat+.stat strong'),'13');
 await click('#return');await wait('.groupList');await click('.groupRow[data-k="4"]');await wait('.evidence');
 await click('.evidence > summary');await click('.evidence details > summary');
 assert(await p.locator('.evidence details').first().locator('li').count()>=2);

 // Shared contacts: recount every pair from the team data, then follow the playback.
 await nav('shared');await wait('#sharedPerson');
 const shared=Object.fromEntries(table('shared.csv').map(t=>[t.role,t]));
 const recount=await p.evaluate(()=>['Z','U','V'].map((key,r)=>{
   const active=CSCN.shared[key].active,index=stagesOf(r),steps=[0,0,0];let pairs=0;
   active.forEach((i,m)=>{for(const j of active.slice(0,m)){pairs++;sharedCounts(index.get(i),index.get(j)).forEach((n,s)=>{steps[s]+=n>0})}});
   return [key,active.length,pairs,...steps];
 }));
 assert.deepEqual(recount,[['Z',339,57291,2951,11126,12851],['U',222,24531,8003,21685,24421],['V',220,24090,11092,20865,23773]]);
 for(const [key,...n] of recount)assert.deepEqual(n,['active','pairs','small','all_authors','all_orders'].map(c=>+shared[key][c]));
 assert.deepEqual(await p.locator('.sourceNum b').allTextContents(),['5.2%','19.4%','22.4%','32.6%','88.4%','99.6%','46.0%','86.6%','98.7%']);
 assert.deepEqual(await p.locator('.sourceRow small').allTextContents(),['57,291 pairs','24,531 pairs','24,090 pairs']);
 assert.match(await text('#sourceNote'),/17\.4%.*16\.7%.*22\.9%/);
 assert.equal(await p.locator('.sourceRow.current').getAttribute('data-role'),'Z');
 assert.equal(await p.locator('#sharedPerson option').count(),339);assert.equal(await p.locator('#bridgePeer option').count(),338);
 const steps=()=>p.locator('#bridgeSteps b').allTextContents(),pressed=()=>p.locator('#bridgeSteps [aria-pressed=true]').getAttribute('data-stage');
 assert.deepEqual(await steps(),['0','7','9']);
 assert.equal(await p.locator('.bridgePoint').count(),9);
 await click('#bridgeSteps [data-stage="0"]');assert.equal(await p.locator('.bridgePoint').count(),0);
 assert.equal(await p.locator('#sources').getAttribute('data-step'),'0');
 await click('#bridgeSteps [data-stage="1"]');assert.equal(await p.locator('.bridgePoint').count(),7);
 await click('.sourceSteps [data-step="2"]');assert.equal(await pressed(),'2');
 await p.locator('#bridgeNames button').first().click();await click('#witness summary');
 assert.match(await text('#witness>div'),/Wenbin Lu[\s\S]*Hongtu Zhu/);
 await click('#sourcePlay');await p.waitForFunction(()=>document.querySelector('#sources').dataset.step==='0');
 assert.equal(await pressed(),'0');
 await p.waitForFunction(()=>document.querySelector('#sources').dataset.step==='1');await click('#sourcePlay');
 assert.equal(await pressed(),'1');
 for(const [j,names,counts,n] of [[2,/Hui Zou[\s\S]*Jianhua Z\. Huang/,['0','70','598'],222],[3,/Liangjun Su[\s\S]*Zhijie Xiao/,['0','32','78'],220]]){
   await click('.sharedPicker a:nth-child(1)');await p.waitForFunction(()=>document.querySelectorAll('#sharedPerson option').length===339);
   await click('.sharedPicker a:nth-child('+j+')');await p.waitForFunction(n=>document.querySelectorAll('#sharedPerson option').length===n,n);
   assert.deepEqual(await steps(),counts);assert.match(await text('#connections'),names);
   await click('#lang');await wait('#sharedPerson');assert.deepEqual(await steps(),counts);await click('#lang');await wait('#sharedPerson');
 }
 await click('.sharedPicker a:nth-child(1)');await p.waitForFunction(()=>document.querySelectorAll('#sharedPerson option').length===339);
 await click('#searchShared');await p.fill('#query','Raymond J. Carroll');await p.press('#query','Enter');
 await p.waitForFunction(()=>document.querySelector('.endpoints')?.textContent.includes('Raymond J. Carroll'));
 assert(await p.evaluate(()=>location.hash.includes('author=')));
 await click('#bridgePlay');await p.waitForFunction(()=>document.querySelector('#bridgeSteps button')?.getAttribute('aria-pressed')==='true');await click('#bridgePlay');
 await p.goto(start+'#local?r=U');await p.reload();await wait('body.shared');assert.equal(await text('.sharedPicker .chosen'),'Cited');

 // Findings.
 await nav('findings');await wait('#order');
 await click('[data-set=a][data-value="2"]');await click('[data-set=b][data-value="2"]');
 assert.match(await text('.finding:nth-of-type(2)'),/Zou leads by 350/);
 await click('[data-set=a][data-value="5"]');assert.match(await text('.finding:nth-of-type(2)'),/Hastie leads by 22/);
 await click('[data-set=b][data-value="5"]');assert.match(await text('.finding:nth-of-type(2)'),/Hastie leads by 69/);
 assert.match(await text('.finding:nth-of-type(1)'),/15,307[\s\S]*40%[\s\S]*nonparametric[\s\S]*77%[\s\S]*genomics/);
 assert.match(await text('.finding:nth-of-type(3)'),/Wenbin Lu[\s\S]*Hongtu Zhu[\s\S]*7 coauthors[\s\S]*to 9\./);
 assert.equal(await p.locator('.finding:nth-of-type(3) a.tour').count(),3);
 await click('#lang');await wait('#order');

 // Held-out comparison, against the published losses.
 await nav('about');await wait('.aboutBody');
 await click('.jumpVal');await wait('#validation');
 await p.waitForFunction(()=>location.hash==='#about?section=validation');
 const held=await p.evaluate(()=>window.CSCNValidation);
 for(let i=0;i<2;i++){
   assert.equal(await p.locator('.lossPanel').first().locator('.lossRow:not(.lossAxis)').count(),held.coauthor.length);
   if(!await p.locator('#lossDetails').evaluate(el=>el.open))await click('#lossDetails summary');
   assert.equal(await p.locator('#lossDetails tbody tr').count(),held.coauthor.length);
   assert.deepEqual(await p.locator('#lossDetails tbody tr').first().locator('td').allTextContents(),[...held.coauthor[0].splits,...held.coauthor[0].orders].map(v=>v.toFixed(1)));
   assert.match(await text('.aboutBody'),/CSCN V2[\s\S]*30,045[\s\S]*26,344/);
   await click('#lang');await wait('.aboutBody');
 }
 if(held.complete){
   const loss=table('coauthor-loss.csv'),cited=table('citation-loss.csv'),small=table('small.csv').length;
   assert.deepEqual(held.coauthor.map(t=>[t.method,t.gamma]),[['scale',null],['orderwise',4],['orderwise',16],['orderwise',64],['uniform',4],['uniform',16],['degree',null]]);
   assert(small>0);
   for(const t of held.coauthor){
     const rows=loss.filter(v=>v.method===t.method&&(t.gamma===null||+v.gamma===t.gamma)),value=relative(rows,'loss');
     assert.equal(value.length,5);near(t.splits,value);near([t.mean],[pooled(rows,'loss')]);
   }
   const best=(v,w)=>v.splits.every((x,i)=>x<w.splits[i]);
   assert(held.coauthor.slice(1).every(t=>best(held.coauthor[0],t)));assert(best(held.citation[0],held.citation[1]));
   for(const t of held.citation){const value=relative(cited.filter(v=>v.method===t.method),'loss');assert.equal(value.length,5);near(t.splits,value)}
   const nested=table('nested.csv').filter(t=>t.network==='C'&&t.target==='small');
   assert.equal(held.training.small.length,3);
   held.training.small.forEach((t,i)=>{const k=['small','authors','orders'][i];near(t.splits,relative(nested,k));near([t.mean],[pooled(nested,k)])});
 }
 console.log('Interactions, recounted shared contacts and paired URL state passed.');

 // Layout on phones, tablets and laptops, in both languages.
 for(const [width,height] of [[360,740],[390,844],[820,1050],[1280,800]]){
  await p.setViewportSize({width,height});
  for(const page of ['map','citations','shared','compare','findings','about'])for(let i=0;i<2;i++){
   await nav(page);await p.waitForTimeout(50);
   if(page==='about')await p.evaluate(()=>document.querySelectorAll('#validation details').forEach(d=>d.open=true));
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page+' overflows '+width);
   assert(await p.evaluate(()=>{const n=document.querySelector('nav');return n.scrollWidth<=n.clientWidth+1}),'navigation is cut at '+width);
   assert(!/[!\uff01]/.test(await p.evaluate(()=>document.body.innerText)),'exclamation mark on '+page);
   if(page==='about')assert(await p.evaluate(()=>[...document.querySelectorAll('.lossRow:not(.lossAxis)')].every(row=>{
     const [a,b,c]=[...row.children].map(el=>el.getBoundingClientRect());return a.right<=b.left+1&&b.right<=c.left+1})),'loss chart overlap '+width);
   if(page==='map'){
    const bounds=await p.evaluate(()=>[...document.querySelectorAll('.mapTop > *')].map(el=>el.getBoundingClientRect().toJSON()));
    for(let i=0;i<3;i++)for(let j=0;j<i;j++){
     const x=bounds[i],y=bounds[j];assert(x.left>=y.right-1||x.right<=y.left+1||x.top>=y.bottom-1||x.bottom<=y.top+1,'toolbar overlap '+width)
    }
   }
   await click('#lang');await wait('body.'+page);
  }
 }
 assert.deepEqual(errors,[]);
 if(process.argv[2]){
  const file=await b.newPage({viewport:{width:1280,height:800}});file.setDefaultTimeout(4000);
  file.on('pageerror',e=>errors.push(e.message));
  file.on('request',q=>{if(!q.url().startsWith('file://')&&!q.url().startsWith('data:'))errors.push(q.url().slice(0,80))});
  await file.goto(require('url').pathToFileURL(path.resolve(process.argv[2])).href+'#compare?r=U&author=6ca423f5d0019ea0');
  await file.waitForSelector('#paired0');assert.equal(await file.locator('#sum1').textContent(),'1,524');
  await file.click('#lang');await file.waitForSelector('#paired0');
  assert.equal(await file.locator('html').getAttribute('lang'),'zh-CN');assert.equal(await file.locator('h2').first().textContent(),'Michael I. Jordan');
  await file.click('.brand');await file.waitForSelector('#teamN');
  assert.equal(await file.locator('#rail h1').textContent(),'合作网络');
  await file.click('#lang');await file.waitForSelector('#teamN');
  assert.equal(await file.locator('#rail h1').textContent(),'Coauthorship');
  assert.deepEqual(errors,[]);console.log('Offline file round trip passed.');
 }
 console.log('Subpath assets, English/Chinese, desktop/mobile, no external requests or JS errors. PASS');
 if(!held.complete){console.error('The held-out comparison is unfinished: rebuild with every fit record before publishing.');process.exitCode=2}
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
