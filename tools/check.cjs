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
 p.setDefaultTimeout(4200);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',res=>{if(res.status()>=400||!res.url().startsWith(start))errors.push([res.url(),res.status()])});
 const text=async sel=>p.locator(sel).first().textContent();
 const click=async sel=>p.locator(sel).first().click();
 const wait=async sel=>p.waitForSelector(sel,{state:'visible'});
 const nav=async name=>{await click('nav a[href="#'+name+'"]');await wait('body.'+name)};
 await p.goto(start);await wait('#teamN');
 assert.equal(await p.locator('html').getAttribute('lang'),'en');
 assert.equal(await text('#rail .stat strong'),'23,708');
 await p.locator('#teamN').press('Home');
 assert.equal(await text('#rail .stat strong'),'10,794');
 assert.equal(await text('#rail .stat+.stat strong'),'10,439');
 assert.equal(await text('.groupRow[data-k="3"] small'),'631');
 await click('#replay');await p.waitForFunction(()=>document.getElementById('teamN').value==='3');await click('#replay');
 await p.locator('#teamN').press('Home');
 await click('#in');await p.waitForFunction(()=>document.querySelector('#reset').textContent==='132%');
 const hash=new URL(p.url()).hash;
 await click('#lang');await wait('#teamN');
 assert.equal(new URL(p.url()).hash,hash);assert.equal(await text('#rail h1'),'合作网络');assert.equal(await text('#reset'),'132%');
 await click('#fit');await p.locator('#teamN').press('End');
 await click('#tour');await click('#next');await click('#prev');await click('#jump');await wait('#paired0');
 assert.equal(await text('#main h2'),'Michael I. Jordan');
 assert.equal(await text('.compareHead .stat strong'),'4 → 90');
 await click('#lang');await wait('#paired1');
 assert.equal(await text('.compareHead .stat:nth-child(2) strong'),'114 → 28');
 await click('.controlRow .chips a:nth-child(3)');await p.waitForFunction(()=>document.querySelector('#main h2')?.textContent==='Alkes L. Price');
 assert.equal(await text('.compareHead .stat strong'),'0 → 112');
 await nav('citations');await wait('[data-flow]');
 assert.equal(await p.locator('path[data-flow]').count(),81);
 await click('[data-diag="4"]');await wait('#memberList');
 assert.equal(await text('#rail h2'),'1,173 authors');
 await click('#morePeople');assert.equal(await p.locator('#memberList .person').count(),60);
 await click('#memberList .person');await wait('#plot canvas');await wait('.coords');
 await click('[data-mode="2"]');await wait('#plot canvas');
 await nav('map');await wait('#teamN');await click('#openSearch');await p.fill('#query','Michael I. Jordan');await p.press('#query','Enter');
 await wait('#rail h2');assert.equal(await text('#rail h2'),'Michael I. Jordan');assert.equal(await text('#rail .stat+.stat strong'),'133');
 await click('.roleSwitch [data-side="1"]');await wait('body.citations');assert.equal(await text('#rail .stat strong'),'994');
 await click('#return');await wait('.groupList');await click('.groupRow[data-k="4"]');await wait('#return');assert.match(await text('#rail'),/0 \/ 24/);
 await nav('findings');await wait('#order');
 await click('[data-set=a][data-value="2"]');await click('[data-set=b][data-value="2"]');
 assert.match(await text('.finding:nth-of-type(2)'),/Zou leads by 397/);
 await click('[data-set=a][data-value="5"]');assert.match(await text('.finding:nth-of-type(2)'),/Hastie leads by 17/);
 await click('#active');assert.match(await text('tbody'),/61.1%/);
 await click('#lang');await wait('#active');assert.equal(await p.locator('#active').isChecked(),true);assert.match(await text('tbody'),/61.1%/);
 await nav('about');await wait('.aboutBody');
 console.log('Interactions and paired URL state passed.');
 for(let [width,height] of [[360,740],[390,844],[820,1050],[1280,800]]){
  await p.setViewportSize({width,height});
  for(const page of ['map','citations','compare','findings','about']){
   await nav(page);await p.waitForTimeout(50);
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
  await file.waitForSelector('#paired0');assert.equal(await file.locator('.compareHead .stat strong').first().textContent(),'2 → 994');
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
