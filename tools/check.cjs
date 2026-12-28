/* Usage: node tools/check.cjs. Requires Playwright and a Chrome installation. */
const {chromium}=require('playwright'),http=require('node:http'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../docs'),prefix='/cscn-atlas/';
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 if(!pathname.startsWith(prefix)){res.writeHead(404);res.end();return}
 let file=path.resolve(root,decodeURIComponent(pathname.slice(prefix.length))+(pathname.endsWith('/')?'index.html':''));
 if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'.js':'text/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml'})[path.extname(file)]+'; charset=utf-8');
 fs.createReadStream(file).pipe(res)
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const start='http://127.0.0.1:'+server.address().port+prefix;
 const b=await chromium.launch({channel:'chrome',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}}),errors=[];
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',res=>{if(res.status()>=400||!res.url().startsWith(start))errors.push([res.url(),res.status()])});
 const text=async sel=>p.locator(sel).first().textContent();
 const click=async sel=>p.locator(sel).first().click();
 const wait=async sel=>p.waitForSelector(sel,{state:'visible'});
 const nav=async name=>{await click('nav a[href="#'+name+'"]');await wait('body.'+name)};
 await p.goto(start);await wait('#teamN');
 assert.equal(await p.locator('html').getAttribute('lang'),'en');
 assert.equal(await text('#rail .stat strong'),'23,684');
 assert.equal(await p.evaluate(()=>window.CSCN.version),'2.0.0');
 assert.equal(await p.evaluate(()=>window.CSCN.display_name),'CSCN V2');
 assert.equal(await p.evaluate(()=>window.CSCN.frozen_on),'2026-12-27');
 assert.equal(await p.evaluate(()=>P.length),27331);
 assert.equal(await p.evaluate(()=>P.filter(v=>/[\u3400-\u9fff]/.test(v[0])).length),0);
 async function namesOnly(){
   await click('#openSearch');
   await p.fill('#query',String.fromCharCode(0x5f20,0x5b87,0x8c26));
   assert.equal(await p.locator('#hits [data-person]').count(),0);
   for(const q of ['Yuqian Zhang','Zhang Yuqian','zhangyuqian']){
     await p.fill('#query',q);
     assert.match(await p.locator('#hits [data-person]').first().textContent(),/Yuqian Zhang/);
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
 assert.equal(await p.evaluate(()=>P.filter(t=>t[1].startsWith('v3_')).length),787);
 assert.equal(await p.evaluate(()=>P.filter(person=>person[2]).length),53);
 assert.equal(await p.evaluate(()=>new Set(P.map(person=>person[1])).size),27331);
 for(const [r,n] of [10,8,8].entries()){
   for(const col of [0,7]){
     const labels=await p.evaluate(([r,col])=>window.CSCN.groups[r].slice(1).map(v=>v[col].trim().toLowerCase()),[r,col]);
     assert.equal(new Set(labels).size,n);
   }
 }
 for(const [g,name] of [[6,'Bayesian modeling'],[7,'Bayesian nonparametrics'],[8,'Spatial data & forecasting']]){
   assert.equal(await text('.groupRow[data-k="'+g+'"] .groupName'),name);
 }
 await click('.groupRow[data-k="6"]');await wait('.relatedField a');
 assert.equal(await text('#rail h2'),'Bayesian modeling');
 assert.equal(await p.locator('.evidence details li').count(),22);
 await click('.relatedField a');await wait('.relatedField a[href="#map?group=6"]');
 assert.equal(await text('#rail h2'),'Bayesian nonparametrics');
 assert.equal(await p.locator('.evidence details li').count(),39);
 await click('#return');await wait('.groupList');
 await p.locator('#teamN').press('Home');
 assert.equal(await text('#rail .stat strong'),'10,543');
 assert.equal(await text('#rail .stat+.stat strong'),'10,210');
 assert.equal(await text('.groupRow[data-k="3"] small'),'1,162');
 await click('#replay');await p.waitForFunction(()=>document.getElementById('teamN').value==='3');await click('#replay');
 await p.locator('#teamN').press('Home');
 await click('#in');await p.waitForFunction(()=>document.querySelector('#reset').textContent==='132%');
 const hash=new URL(p.url()).hash;
 await click('#lang');await wait('#teamN');
 await namesOnly();
 assert.equal(new URL(p.url()).hash,hash);assert.equal(await text('#rail h1'),'合作网络');assert.equal(await text('#reset'),'132%');
 assert.equal(await text('.groupRow[data-k="6"] .groupName'),'贝叶斯建模');
 assert.equal(await text('.groupRow[data-k="7"] .groupName'),'贝叶斯非参数方法');
 await click('#fit');await p.locator('#teamN').press('End');
 await click('.groupRow[data-k="1"]');await wait('.evidence');
 await click('.evidence > summary');await click('.evidence details > summary');
 assert.equal(await p.locator('.evidence details').first().locator('li').count(),38);
 await click('#return');await wait('#tour');
 await click('#tour');await click('#next');await click('#prev');await click('#jump');await wait('#paired0');
 assert.equal(await text('#main h2'),'Peter Hall');
 assert.equal(await text('#sum0'),'41');assert.equal(await text('#sum1'),'95');
 await click('#lang');await wait('#paired1');
 await click('.controlRow .chips a:nth-child(2)');await p.waitForFunction(()=>document.querySelector('#main h2')?.textContent==='Aviv Regev');
 assert.equal(await text('#sum0'),'6');assert.equal(await text('#sum1'),'131');
 await p.locator('[data-limit=n]').press('End');assert.equal(await text('#sum0'),'131');
 await click('.controlRow .chips a:nth-child(4)');await wait('[data-limit=a]');
 assert.equal(await text('#sum0'),'696');assert.equal(await text('#sum1'),'2,571');
 await p.locator('[data-limit=a]').press('End');assert.equal(await text('#sum0'),'1,249');
 await click('#lang');await wait('[data-limit=a]');assert.equal(await text('#sum0'),'1,249');
 await click('#lang');await wait('[data-limit=a]');
 const grid=await p.evaluate(()=>{
   const h=links(P.findIndex(t=>t[0]==='Trevor Hastie'),1),z=links(P.findIndex(t=>t[0]==='Hui Zou'),1);
   return caps.every(([a,b,t,u])=>t===contacts(h,a,b).tally.size&&u===contacts(z,a,b).tally.size)
 });
 assert(grid);
 await nav('citations');await wait('[data-flow]');
 assert.equal(await p.locator('path[data-flow]').count(),await p.evaluate(()=>flows.flat().filter(Boolean).length));
 await click('[data-diag="5"]');await wait('#subsetSize');
 assert.equal(await text('#subsetSize'),'323 / 1,039');
 assert.match(await text('.route+p'),/1,217.*U5.*85.4%.*V5/);
 assert.deepEqual(await p.locator('.route .groupCode').allTextContents(),['U5','V5']);
 await click('[data-subset="1"]');assert.equal(await p.evaluate(()=>window.flowMembers.length),323);
 await click('#lang');await wait('#subsetSize');assert.equal(await p.evaluate(()=>window.flowMembers.length),323);
 await click('#lang');await wait('#subsetSize');await click('[data-subset="0"]');
 assert.equal(await p.evaluate(()=>window.flowMembers.length),1039);
 await click('[data-diag="7"]');await p.waitForFunction(()=>document.getElementById('subsetSize')?.textContent==='681 / 902');
 await click('[data-diag="1"]');await p.waitForFunction(()=>document.getElementById('subsetSize')?.textContent==='735 / 1,502');
 assert.equal(await text('#rail h2'),await p.evaluate(()=>fmt(flows[0][0])+' authors'));
 await click('#morePeople');assert.equal(await p.locator('#memberList .person').count(),60);
 await click('#memberList .person');await wait('#plot canvas');await wait('.coords');
 await click('[data-mode="2"]');await wait('#plot canvas');
 await nav('map');await wait('#teamN');
 for(const [q,display] of [['T. Tony Cai','T. Tony Cai'],['Tianxi Cai','Tianxi Cai'],['author_madstat_5141','T. Tony Cai'],['author_622846d4b7720dcf','Tianxi Cai'],['Michael I. Jordan','Michael I. Jordan'],['Yuqian Zhang','Yuqian Zhang'],['author_v3_2ed0810b643c984e','Yuqian Zhang']]){
   await click('#openSearch');await p.fill('#query',q);await p.press('#query','Enter');
   await p.waitForFunction(t=>document.querySelector('#rail h2')?.textContent===t,display)
 }
 assert.equal(await text('#rail .stat+.stat strong'),'2');
 await click('.roleSwitch [data-side="1"]');await wait('body.citations');assert.equal(await text('#rail .stat strong'),'5');
 assert.equal(await text('#rail .stat+.stat strong'),'12');
 await click('#return');await wait('.groupList');await click('.groupRow[data-k="4"]');await wait('#return');
 await wait('.evidence');
 await click('.evidence > summary');await click('.evidence details > summary');
 assert(await p.locator('.evidence details').first().locator('li').count()>=2);
 await nav('local');await wait('#localPerson');
 assert(await p.evaluate(()=>Object.values(window.CSCN.local).every(t=>Math.abs(t.people.reduce((s,row)=>s+row.full[1].filter(v=>row.large[1].includes(v)).length,0)/t.people.length-t.avg)<1e-10)));
 assert.equal(await p.locator('.localDot').count(),800);
 assert((await text('.localPage')).includes('25 / 399 ≈ 0.06'));
 assert.equal(await p.locator('.localPlot').count(),2);
 assert.deepEqual(await p.locator('#bridgeSteps b').allTextContents(),['2','9','17']);
 assert.deepEqual(await p.locator('.sourceNum b').allTextContents(),['86.3%','13.7%','60.1%','39.9%','61.5%','38.5%']);
 assert.deepEqual(await p.locator('.sourceRow small').allTextContents(),['445 new pairs','499 new pairs','301 new pairs']);
 assert.equal(await p.locator('.sourceRow.current').getAttribute('data-role'),'Z');
 await click('#sourcePlay');
 await p.waitForFunction(()=>document.querySelector('#sources').dataset.step==='0');
 assert.equal(await p.locator('#bridgeSteps [aria-pressed=true]').getAttribute('data-stage'),'0');
 await p.waitForFunction(()=>document.querySelector('#sources').dataset.step==='1');
 await click('#sourcePlay');
 assert.equal(await p.locator('#bridgeSteps [aria-pressed=true]').getAttribute('data-stage'),'1');
 await click('.sourceSteps [data-step="2"]');
 assert.equal(await p.locator('#bridgeSteps [aria-pressed=true]').getAttribute('data-stage'),'2');
 // Reconstruct each of the 4,355 ordered neighbor pairs from the team files.
 const contactAudit=await p.evaluate(()=>{
   return ['Z','U','V'].map((label,r)=>{
     const {people,missing}=window.CSCN.local[label];
     const roster=new Set([...people.map(t=>t.i),...missing]);
     const index=new Map(people.map(t=>[t.i,contactStages(t.i,r,roster)]));
     let count=0,focal=0,indirect=0;
     for(const t of people){
       let changed=false;
       t.large[1].forEach((v,j)=>{
         const shared=sharedContacts(index.get(t.i),index.get(v),roster,t.trace[j]);
         if(shared.length&&!shared.some(a=>a.start===0)){
           changed=true;count++;
           if(shared.some(a=>a.outside))indirect++;
         }
       });
       if(changed)focal++;
     }
     return [label,people.length*5,count,focal,indirect];
   });
 });
 assert.deepEqual(contactAudit,[['Z',2000,445,249,285],['U',1180,499,194,476],['V',1175,301,144,250]]);
 await click('#hiddenCase');
 await p.waitForFunction(()=>document.querySelector('#bridgeSteps button')?.getAttribute('aria-pressed')==='true');
 await click('#bridgePlay');
 assert.deepEqual(await p.locator('#bridgeSteps b').allTextContents(),['0','7','8']);
 await click('#bridgeSteps [data-stage="1"]');
 assert.equal(await p.locator('.bridgePoint').count(),7);
 assert.equal(await p.locator('#sources').getAttribute('data-step'),'1');
 await p.fill('#bridgeFind','Gaorong Li');await click('#bridgeNames button');
 await click('#witness summary');
 assert.match(await text('#witness>div'),/Heng Peng/);
 await click('#bridgeSteps [data-stage="2"]');
 await p.fill('#bridgeFind','Zhou Yu');
 await click('#bridgeNames button');
 assert.match(await text('#witness>div'),/Zhou Yu/);
 assert.equal(await p.locator('.bridgePoint').count(),8);
 await click('#searchLocal');await p.fill('#query','Raymond J. Carroll');await p.press('#query','Enter');
 await p.waitForFunction(()=>document.querySelector('.localResult')?.textContent.includes('Raymond J. Carroll'));
 assert.equal(await p.locator('#localControl').count(),0);
 assert.match(await text('.localLead'),/1,061,406,500/);
 await click('#localContext');await click('#lang');await wait('#localContext');assert(!(await p.locator('#localContext').isChecked()));
 await click('#lang');await wait('#localPerson');
 await click('.localPicker a:nth-child(2)');await p.waitForFunction(()=>document.querySelectorAll('.localDot').length===472);
 assert((await text('.localPage')).includes('25 / 235 ≈ 0.11'));
 assert.deepEqual(await p.locator('#bridgeSteps b').allTextContents(),['32','216','1,043']);
 await click('.localPicker a:nth-child(3)');await p.waitForFunction(()=>document.querySelectorAll('.localDot').length===470);
 assert((await text('.localPage')).includes('25 / 234 ≈ 0.11'));
 assert.deepEqual(await p.locator('#bridgeSteps b').allTextContents(),['4','30','258']);
 await click('.localPeer');await wait('#localPerson');
 assert(await p.evaluate(()=>location.hash.includes('author=')));
 await nav('findings');await wait('#order');
 await click('[data-set=a][data-value="2"]');await click('[data-set=b][data-value="2"]');
 assert.match(await text('.finding:nth-of-type(2)'),/Zou leads by 351/);
 await click('[data-set=a][data-value="5"]');assert.match(await text('.finding:nth-of-type(2)'),/Hastie leads by 30/);
 assert.equal(await p.locator('.finding:nth-of-type(3) a.tour').count(),3);
 assert(await p.evaluate(()=>!('checks' in window.CSCN)));
 await click('#lang');await wait('#order');
 await nav('about');await wait('.aboutBody');
 await click('.jumpVal');await wait('#validation');
 await p.waitForFunction(()=>location.hash==='#about?section=validation');
 for(let i=0;i<2;i++){
   assert.equal(await p.locator('.boundRow').count(),5);
   assert.match(await text('.boundResult'),/6\.48[\s\S]*28\.67/);
   for(const sel of ['#lossDetails','#recoveryDetails']){
     if(!await p.locator(sel).evaluate(el=>el.open))await click(sel+' summary');
   }
   assert.deepEqual(await p.locator('#lossDetails tbody tr:first-child td').allTextContents(),['5,295,417','0.039','186,975','6.48','28.67']);
   assert.equal(await p.locator('#recoveryDetails .valWide tbody tr').count(),5);
   assert.deepEqual(await p.locator('#recoveryDetails .valWide tbody tr').last().locator('td').allTextContents(),['7.86','8.07','10.58','63.69','52.91','52.55']);
   assert.match(await text('#recoveryDetails'),/97\.2%[\s\S]*55\.29%[\s\S]*55\.40%/);
   assert.match(await text('.aboutBody'),/CSCN V2[\s\S]*27,331[\s\S]*26,344/);
   await click('#lang');await wait('.aboutBody');
 }
 console.log('Interactions and paired URL state passed.');
 for(let [width,height] of [[360,740],[390,844],[820,1050],[1280,800]]){
  await p.setViewportSize({width,height});
  for(const page of ['map','citations','local','compare','findings','about']){
   await nav(page);await p.waitForTimeout(50);
   if(page==='about')await p.evaluate(()=>document.querySelectorAll('#validation details').forEach(d=>d.open=true));
   if(page==='about'&&width<610){
     assert.equal(await p.locator('.valCompact:visible').count(),2);
     assert.equal(await p.locator('.lossMobile>div').count(),5);
     assert(await p.evaluate(()=>[...document.querySelectorAll('.valCompact,.lossMobile')].every(x=>x.scrollWidth<=x.clientWidth+1)));
   }
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page+' overflows '+width);
   if(page==='map'){
    const bounds=await p.evaluate(()=>[...document.querySelectorAll('.mapTop > *')].map(el=>el.getBoundingClientRect().toJSON()));
    for(let i=0;i<3;i++)for(let j=0;j<i;j++){
     let x=bounds[i],y=bounds[j];assert(x.left>=y.right-1||x.right<=y.left+1||x.top>=y.bottom-1||x.bottom<=y.top+1,'toolbar overlap '+width)
    }
    await click('#lang');await wait('#teamN');
   }
  }
 }
 assert.deepEqual(errors,[]);
 if(process.argv[2]){
  const file=await b.newPage({viewport:{width:1280,height:800}});file.setDefaultTimeout(4000);
  file.on('pageerror',e=>errors.push(e.message));
  file.on('request',q=>{if(!q.url().startsWith('file://')&&!q.url().startsWith('data:'))errors.push(q.url().slice(0,80))});
  await file.goto(require('url').pathToFileURL(path.resolve(process.argv[2])).href+'#compare?r=U&author=6ca423f5d0019ea0');
  await file.waitForSelector('#paired0');assert.equal(await file.locator('#sum1').textContent(),'1,436');
  await file.click('#lang');await file.waitForSelector('#paired0');
  assert.equal(await file.locator('html').getAttribute('lang'),'zh-CN');assert.equal(await file.locator('h2').first().textContent(),'Michael I. Jordan');
  await file.click('.brand');await file.waitForSelector('#teamN');
  assert.equal(await file.locator('#rail h1').textContent(),'合作网络');
  await file.click('#lang');await file.waitForSelector('#teamN');
  assert.equal(await file.locator('#rail h1').textContent(),'Coauthorship');
  assert.deepEqual(errors,[]);console.log('Offline file round trip passed.');
 }
 console.log('Subpath assets, English/Chinese, desktop/mobile, no external requests or JS errors. PASS');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
