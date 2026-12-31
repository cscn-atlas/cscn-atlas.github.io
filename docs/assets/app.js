'use strict';
const standalone=document.documentElement.hasAttribute('data-standalone');
if(standalone)document.documentElement.lang=new URLSearchParams(location.search).get('lang')==='zh'?'zh-CN':'en';
const zh=document.documentElement.lang==='zh-CN', L=(en,cn)=>zh?cn:en, $=id=>document.getElementById(id), $$=sel=>[...document.querySelectorAll(sel)];
const {people:P,groups:G,flows,orders,caps}=window.CSCN, [layout,teams,encodedCitations]=window.LINKS;
const byId=new Map(P.map((a,i)=>[a[1],i])),full=[0,1,2].map(r=>P.flatMap((a,i)=>a[3+r]?[i]:[]));
const flowN=flows.length;
const norm=x=>x.normalize("NFKD").replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[.·-]/g,' ').replace(/\s+/g,' ').trim();
const authorSpellings=P.map(([s])=>{
 // Bracketed ID suffixes distinguish records but are not part of a name.
 const words=norm(s.replace(/\s+\[[a-z0-9_]+\]$/i,'')).split(' ');
 return [words.join(''),words.at(-1)+words.slice(0,-1).join('')];
});
function matchesAuthor(i,q){
 if(/[\u3400-\u9fff]/.test(q))return false;
 const asID=q.replace(/^author_/,'');
 return keys[i].includes(q)||authorSpellings[i].includes(q.replace(/[ ,]/g,''))||!!asID&&P[i][1].includes(asID);
}
const keys=P.map(a=>norm(a[0])), fmt=x=>x.toLocaleString('en-US'), pc=(x,d=1)=>(100*x).toFixed(d)+'%';
const esc=s=>String(s).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const info=(i,r)=>P[i]?.[3+r], nameOf=i=>esc(P[i][0]), role=r=>L(['Coauthorship','Cited','Citing'][r],['合作','被引','施引'][r]);
const roleN=r=>L(['Coauthors','Citing authors','Authors cited'][r],['合作者','引用该作者的人','被该作者引用的人'][r]);
const palette=[['#8294ad','#8c9fff','#46e1d4','#ff9283','#cd8cff','#89db99','#ffc566','#52baf7','#fa94c6','#e7d573','#c3f25c','#bcde84','#f588a7','#a3b8ff'],
['#8294ad','#72b8ff','#ff8eaa','#ffcb73','#49dec6','#abd77a','#b293ff','#56d1ff','#ff9360','#ed95d8','#c596ff','#f29a65','#8ed1ae','#a4acff','#cad876','#f0799f']];
const cols=(r,k)=>(G[r][k]&&palette[+!!r][k])||palette[0][0];
const topic=(r,k)=>!k?L('No record','无记录'):G[r][k]?L(G[r][k][0],G[r][k][7]):L('Smaller communities','其余小社区');
const dot=(r,k)=>'<span class="dot" style="--c:'+cols(r,k)+'"></span>';
const paths={
 pause:'<path d="M8 4v16M16 4v16" stroke-width="4"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
 globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 network:'<path d="m6 8 6-4 7 6-5 9-9-3 1-8 8 11-2-15-7 12 14-6-13-2"/><g fill="currentColor"><circle cx="6" cy="8" r="1.8"/><circle cx="12" cy="4" r="1.7"/><circle cx="19" cy="10" r="2"/><circle cx="14" cy="19" r="2"/><circle cx="5" cy="16" r="1.5"/></g>',
 scatter:'<g fill="currentColor" stroke="none"><circle cx="7" cy="5" r="2"/><circle cx="4" cy="14" r="1.5"/><circle cx="12" cy="11" r="2.4"/><circle cx="17" cy="17" r="2"/><circle cx="19" cy="5" r="1.6"/><circle cx="9" cy="19" r="1.6"/></g>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>',back:'<path d="M19 12H5m6 6-6-6 6-6"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',reset:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
 label:'<path d="M3 5h11l7 7-7 7H3Z"/><circle cx="8" cy="12" r="1.7"/>',
 expand:'<path d="M4 9V4h5M15 4h5v5M4 15v5h5M15 20h5v-5"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',next:'<path d="m9 6 6 6-6 6"/>',
 help:'<circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.7 2.7 0 1 1 4 2.4c-1.3.7-1.4 1-1.4 2.4m0 2.5v.2"/>',
 link:'<path d="m9 15 6-6m-5 0 4-4a4 4 0 1 1 5 5l-4 4m-1 1-4 4a4 4 0 1 1-5-5l4-4"/>',
 download:'<path d="M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5"/>',play:'<path d="m7 4 12 8-12 8Z" fill="currentColor"/>',
 flow:'<path d="M3 4v6c8 0 10 10 18 10v-6C13 14 11 4 3 4Zm0 15c8 0 10-14 18-14M3 15c8 0 10-14 18-14"/>',
 external:'<path d="M6 18 18 6M7 6h11v11"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
 group:'<circle cx="9" cy="7" r="3.2"/><path d="M2 19c0-7 14-7 14 0M16 4a3.3 3.3 0 0 1 0 6.4m1 3q5 1 5 5"/>',
 menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',sort:'<path d="m7 10 5 5 5-5"/>',
 mouse:'<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 6v3"/>'
};
const ic=(k,size=18)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
const btn=(k,id,title,c='')=>'<button class="icon '+c+'" id="'+id+'" title="'+title+'" aria-label="'+title+'">'+ic(k)+'</button>';
const nav=[['map',L('Coauthorship','合作网络')],['citations',L('Citations','引用网络')],['shared',L('Shared contacts','共同联系人')],['compare',L('Team size','团队规模')],['findings',L('Findings','研究发现')],['about',L('About','关于')]];
const featured=['Peter Hall','Aviv Regev','Michael I. Jordan','Trevor Hastie','Hui Zou','Tianxi Cai','T. Tony Cai'].map(n=>P.findIndex(a=>a[0]===n)).filter(i=>i>=0);
let view={},dispose=()=>{},timerToast,drawCurrent=null;
const addr=(page,opts={})=>'#'+page+(Object.keys(opts).length?'?'+new URLSearchParams(opts):'');
const languageHref=()=> (standalone?(zh?'?lang=en':'?lang=zh'):(zh?'../index.html':'cn/index.html'))+(location.hash||'#map');
function syncUrl(replace=true){
 const opt={}; if(view.page==='citations'||view.page==='compare'||view.page==='shared')opt.r='ZUV'[view.r];
 if(view.page==='shared'&&view.partner!=null)opt.peer=P[view.partner][1];
 if(view.space)opt.view='space';if(view.id!=null)opt.author=P[view.id][1];
 if(view.k)opt.group=view.k;if(view.flow)opt.flow=view.flow.join('-');
 if(view.hide)opt.labels='off';if(view.extra)opt.more=1;
 if(view.z!==1||view.dx||view.dy)opt.camera=[view.z,view.dx,view.dy].map(x=>+x.toFixed(4)).join(',');
 const compare=view.page==='compare';if(view.n!==(compare?2:10))opt.n=view.n;if(view.a!==(compare?2:5))opt.a=view.a;if(view.b!==(compare?2:5))opt.b=view.b;
 const hash=addr(view.page,opt);
 if(replace){try{history.replaceState(null,'',hash)}catch(e){location.hash=hash}}else location.hash=hash;
 if($('lang'))$('lang').href=languageHref();
}
function fromUrl(){
 let [page,raw]=location.hash.slice(1).split('?'),q=new URLSearchParams(raw);
 if(page==='local')page='shared';
 if(!nav.some(a=>a[0]===page))page='map';
 const r=page==='map'?0:page==='citations'?(q.get('r')==='V'?2:1):(page==='compare'||page==='shared')?Math.max(0,['Z','U','V'].indexOf(q.get('r'))):0;
 let id=byId.get(q.get('author')),k=+q.get('group')||0,[z,dx,dy]=(q.get('camera')||'').split(',').map(Number);
 if(page==='compare'&&id==null)id=featured[r?3:0];
 const maximum=(key,lo,hi)=>Math.min(hi,Math.max(lo,Math.round(+q.get(key)||(page==='compare'?2:hi))));
 let flow=page==='citations'&&q.get('view')!=='space'&&/^\d+-\d+$/.test(q.get('flow'))?q.get('flow').split('-').map(Number):null;
 if(flow&&(!flows[flow[0]-1]?.[flow[1]-1]))flow=null;
 return {page,r,play:q.get('play')==='1',partner:byId.get(q.get('peer')),k:G[r][k]?k:0,id,flow,space:q.get('view')==='space',hide:q.get('labels')==='off',extra:q.has('more'),
 z:Number.isFinite(z)&&z>=.55&&z<=15?z:1,dx:Math.abs(dx)<20?dx:0,dy:Math.abs(dy)<20?dy:0,n:maximum('n',2,10),a:maximum('a',1,5),b:maximum('b',1,5)};
}
function renderHeader(){
 $('top').innerHTML='<a class="brand" title="'+L('Cross-Statistics Citation Network','跨统计学引用网络')+'" href="#map"><img src="'+(standalone?document.querySelector('link[rel=icon]').href:(zh?'../':'')+'assets/mark.svg')+'" alt="" width="37" height="37"><span>CSCN <em>Atlas</em></span></a><nav>'+nav.map(([k,v])=>'<a href="#'+k+'" '+(view.page===k?'aria-current="page"':'')+'>'+v+'</a>').join('')+'</nav><div class="utilities"><button id="openSearch" aria-label="'+L('Search authors','搜索作者')+'">'+ic('search',17)+'<span>'+L('Find an author','搜索作者')+'</span><kbd>⌘ K</kbd></button><a id="lang" hreflang="'+(zh?'en':'zh-CN')+'" href="'+languageHref()+'">'+ic('globe',17)+(zh?'EN':'中文')+'</a></div>';
 $('openSearch').onclick=search;
 if(!/Mac|iPhone|iPad/.test(navigator.platform))document.querySelector('#openSearch kbd').textContent='Ctrl K';
}
function toast(txt){$('toast').textContent=txt;$('toast').hidden=false;clearTimeout(timerToast);timerToast=setTimeout(()=>$('toast').hidden=true,2600)}
async function share(){
 syncUrl();try{await navigator.clipboard.writeText(location.href);toast(L('View link copied','已复制当前视图链接'))}
 catch{prompt(L('Copy this view link','复制当前视图链接'),location.href)}
}
function personLink(i,r=0,sub='',extra=''){
 let k=info(i,r)?.[2],v=info(i,r);
 return '<button class="person '+extra+'" data-person="'+i+'" data-role="'+r+'">'+dot(r,k)+'<span>'+nameOf(i)+'</span><small>'+esc(sub||(v?topic(r,k):L('No record','无记录')))+'</small>'+ic('next',14)+'</button>'
}
function selectAuthor(i,r=view.r){
 if(i==null||!P[i])return;
 if(view.page==='compare'){
  if(!info(i,r)){const j=[0,1,2].find(j=>info(i,j));if(j!=null)r=j}
  go('compare',{r:'ZUV'[r],author:P[i][1],n:view.n,a:view.a,b:view.b});return
 }
 if(!info(i,r)){const other=[0,1,2].find(j=>info(i,j));if(other!=null)r=other}
 const stay=view.page===(r?'citations':'map');
 const space=(r!==0||!info(i,r)||info(i,r)[2]>=G[0].length||(stay&&view.space));
 go(r?'citations':'map',{author:P[i][1],...(r?{r:'ZUV'[r]}:{}),...(space?{view:'space'}:{}),...(view.hide?{labels:'off'}:{})})
}
function go(page,opts){const target=addr(page,opts);if(target===location.hash)render();else location.hash=target}
function search(selectedOnly=false){
 const restricted=selectedOnly===true&&view.page==='shared';
 const roster=restricted?window.CSCN.shared['ZUV'[view.r]].active:null;
 const dlg=$('search');if(dlg.open)return;
 dlg.innerHTML='<div class="query">'+ic('search',22)+'<input id="query" autocomplete="off" placeholder="'+L('English name, pinyin or ID','输入英文姓名、拼音或编号')+'" aria-label="'+L('Author search','查找作者')+'">'+btn('close','xsearch',L('Close','关闭'))+'</div><div class="searchGroup" id="hits"></div>';
 const input=$('query');let at=-1;
 if(restricted){
   input.placeholder=L('Name, pinyin or ID · '+roster.length+' authors','英文名、拼音或编号 · '+roster.length+' 人');
   $('hits').onclick=e=>{const row=e.target.closest('[data-person]');if(!row)return;
     e.stopPropagation();dlg.close();view.partner=null;
     go('shared',{r:'ZUV'[view.r],author:P[+row.dataset.person][1]})
   };
 }
 function fill(){
  const q=norm(input.value);let items=q?(roster||P.map((a,i)=>i)).filter(i=>matchesAuthor(i,q)):(roster||featured);
  const compact=q.replace(/[ ,]/g,'');
  if(q)items.sort((a,b)=>(keys[b]===q)-(keys[a]===q)||authorSpellings[b].includes(compact)-authorSpellings[a].includes(compact)||keys[b].startsWith(q)-keys[a].startsWith(q)||P[b][2]-P[a][2]||(info(b,view.r)?.[4]||0)-(info(a,view.r)?.[4]||0));
  at=-1;
  $('hits').innerHTML='<div class="eyebrow">'+(q?fmt(items.length)+L(' matches',' 个结果'):restricted?role(view.r)+' · '+roster.length:L('Featured authors','推荐作者'))+'</div>'+items.slice(0,35).map(i=>personLink(i,view.r,info(i,view.r)?topic(view.r,info(i,view.r)[2]):'#'+P[i][1].slice(-8))).join('')+(q&&!items.length?'<p>'+L('Try an English name, pinyin or author ID.','请使用英文姓名、拼音或作者编号。')+'</p>':'');
 }
 fill();input.oninput=fill;input.onkeydown=e=>{
  const rows=$$('#hits button');if(!rows.length)return;
  if(e.key==='Enter'){e.preventDefault();rows[Math.max(0,at)].click()}
  if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+rows.length)%rows.length;rows.forEach((r,j)=>r.classList.toggle('active',j===at));rows[at].scrollIntoView({block:'nearest'})}
 };
 dlg.showModal();$('xsearch').onclick=()=>dlg.close();input.focus()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-person]');
 if(b){if($('search').open)$('search').close();selectAuthor(+b.dataset.person,+b.dataset.role)}
 if(e.target.tagName==='DIALOG'){let v=e.target.getBoundingClientRect();if(e.clientX<v.left||e.clientX>v.right||e.clientY<v.top||e.clientY>v.bottom)e.target.close()}
 if(e.target.closest('[data-share]'))share();
});
document.addEventListener('keydown',e=>{
 if(e.key.toLowerCase()==='k'&&(e.metaKey||e.ctrlKey)){e.preventDefault();if(!$('guide').open)search()}
 if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&view.page.match(/map|citations/)){
 if(document.body.classList.contains('wide')){document.body.classList.remove('wide');return}
 if(view.id!=null||view.k||view.flow)resetSelection()}
});
function render(){
 dispose();dispose=()=>{};drawCurrent=null;view=fromUrl();$('tip').hidden=true;
 document.body.className=view.page;document.title=nav.find(a=>a[0]===view.page)[1]+' · CSCN Atlas';
 renderHeader();
 $('main').innerHTML='';window.scrollTo(0,0);
 if(view.page==='map'||view.page==='citations'){
  atlas();
  if((view.id!=null||view.k||view.flow)&&innerWidth<801)requestAnimationFrame(()=>window.scrollTo(0,Math.max(0,($('rail')?.offsetTop||0)-innerHeight*.38)));
 }
 else if(view.page==='shared')sharedPage();
 else if(view.page==='compare')compare();
 else if(view.page==='findings')findings();
 else about();
}
window.addEventListener('hashchange',render);
