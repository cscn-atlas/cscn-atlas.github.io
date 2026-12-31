'use strict';
const spots=[null,[765,165,128,1.08,-.25],[928,455,119,1.06,.55],[405,562,100,1.12,.18],[690,570,97,1.10,-.30],[208,425,95,1.07,.45],[515,110,82,1.13,.20],[308,112,80,1.12,-.22],[545,286,79,1.10,.35],[716,378,74,1.06,-.45],[547,441,63,1.10,.50],[385,386,63,1.12,-.35],[388,246,59,1.13,.30],[214,238,59,1.08,-.40]];
if(spots.length!==G[0].length)throw Error('Incomplete community layout');
const coord=Array(P.length),adj=P.map(()=>new Map()),teamSizes=new Uint16Array(P.length);
for(const team of teams)for(const i of team){teamSizes[i]|=1<<team.length;for(const j of team)if(i!==j)adj[i].set(j,(adj[i].get(j)||0)+1)}
const cutoff=i=>31-Math.clz32(teamSizes[i]&-teamSizes[i]);
const minTeam=new Map();
for(const team of teams)for(const i of team)for(const j of team)if(j>i&&!minTeam.has(i*P.length+j))minTeam.set(i*P.length+j,team.length);
const inclusion=Array.from({length:orders.length+2},(_,m)=>{
 const counts=Array(G[0].length).fill(0);
 for(const [i] of layout)if(cutoff(i)<=m)counts[info(i,0)[2]]++;
 return counts
});
const local=Array.from({length:G[0].length},()=>[]),joins=Array.from({length:G[0].length**2},()=>[]);
for(const [i,x,y] of layout){
 const k=info(i,0)[2],[cx,cy,R,ex,tilt]=spots[k],angle=Math.atan2(y,x),t=Math.hypot(x,y);
 const u=angle+.2*Math.sin(3*t+k),d=R*(t**1.22)*(.98+.17*Math.sin(3*u+k)+.05*Math.cos(5*u-k));
 const bx=d*ex*Math.cos(u),by=d/ex*Math.sin(u);
 coord[i]=[cx+bx*Math.cos(tilt)-by*Math.sin(tilt),cy+bx*Math.sin(tilt)+by*Math.cos(tilt)];
}
for(const [i] of layout)for(const j of adj[i].keys()){
 if(i>=j||!coord[j])continue;
 const a=info(i,0)[2],b=info(j,0)[2];if(a===b)local[a].push([i,j,minTeam.get(i*P.length+j)]);else joins[Math.min(a,b)*G[0].length+Math.max(a,b)].push([...(a<b?[i,j]:[j,i]),minTeam.get(i*P.length+j)])
}
const hex=(s,a)=>s+Math.round(Math.max(0,Math.min(1,a))*255).toString(16).padStart(2,'0');
function resetSelection(){go(view.page,{...(view.r?{r:'ZUV'[view.r]}:{}),...(view.space?{view:'space'}:{}),...(view.hide?{labels:'off'}:{})})}
function groupSelect(r,k){go(view.page,{group:k,...(r?{r:'ZUV'[r]}:{}),...(view.space?{view:'space'}:{}),...(view.hide?{labels:'off'}:{})})}
function measure(a,b){return '<div class="stat"><strong>'+a+'</strong><small>'+b+'</small></div>'}
function groupCode(r,k){
 return '<b class="groupCode" style="color:'+cols(r,k)+'">'+'ZUV'[r]+k+'</b>'
}
function relatedFields(r,k){
 const entry=window.CSCN.refinements?.['ZUV'[r]+k];if(!entry)return '';
 const [en,cn,others,changed]=entry,links=others.map(j=>{
  const url=addr(view.page,{group:j,...(r?{r:'ZUV'[r]}:{}),...(view.space?{view:'space'}:{})});
  return '<a href="'+url+'">'+'ZUV'[r]+j+' · '+topic(r,j)+'</a>'
 }).join(L(', ','、'));
 if(!changed)return '<p class="relatedField">'+L('This community and '+links+' ranked '+en.toLowerCase()+' first. No unused alternative qualified, so this community keeps that label.', '本社区与 '+links+' 的首选方向均为'+cn+'。没有合格且未占用的备选，本社区保留首选方向。')+'</p>';
 return '<p class="relatedField">'+L('The top choice here was '+en.toLowerCase()+', also the top choice for '+links+'. The displayed label is the highest-ranked unused alternative that meets the coverage requirements.', '本社区与 '+links+' 的首选方向均为'+cn+'。这里显示的是未占用的备选中得分最高且满足全部覆盖要求的方向。')+'</p>'
}
function groupRow(r,k,number){
 return '<button class="groupRow" data-k="'+k+'" data-r="'+r+'" style="--hue:'+cols(r,k)+'">'+groupCode(r,k)+'<span class="groupName">'+topic(r,k)+'</span><small>'+fmt(number)+'</small></button>'
}
function titleEvidence(hubs,lists){
 if(!lists||!lists.some(v=>v.length))return '';
 return '<details class="evidence"><summary>'+L('View matching titles','查看命中的论文标题')+'</summary>'+
 lists.map((docs,j)=>'<details><summary>'+nameOf(hubs[j])+' · '+docs.length+'</summary><ol>'+
 docs.map(([title,hit,doi])=>'<li>'+(doi&&/^10[.][0-9]+[/]/.test(doi)?'<a target="_blank" rel="noopener noreferrer" href="https://doi.org/'+esc(encodeURI(doi).replaceAll('#','%23').replaceAll('?','%3F'))+'">'+esc(title)+' ↗</a>':esc(title))+'<small>'+esc(hit.replaceAll(' | ',' · '))+'</small></li>').join('')+'</ol></details>').join('')+'</details>'
}
// Subset a fixed 5-by-5 band without changing the fitted communities.
let smallBoth;
function smallRolePairs(){
 if(!smallBoth){
   const status=new Uint8Array(P.length);
   for(const [a,b,v] of layers())if(a<=2&&b<=2)
     for(let i=0;i<v.length;i++)status[v[i]]|=(i%(a+b)<a?1:2);
   smallBoth=status;
 }
 return smallBoth;
}
function sharedLink(r,id){
 const opt={r:'ZUV'[r]};if(id!=null)opt.author=P[id][1];
 return '<a class="tour" href="'+addr('shared',opt)+'">'+ic('network',16)+L('Shared contacts','共同联系人')+ic('arrow',16)+'</a>'
}
// Most citation positions lie close to one axis, so the citation views give each community a row.
const spread=i=>((Math.imul(i+1,2654435761)>>>0)/4294967296-.5)*.8;
const rowOf=(i,r)=>Math.min(info(i,r)[2],G[r].length)-1;
function rail(){
 const {r,k,id,flow,space}=view,flowMap=r&&!space,group=G[r][k];
 let str='';
 if(id==null&&!k&&!flow){
 let total=G[r].slice(1).reduce((n,g)=>n+g[1],0);
 str='<div class="kicker"><span class="spark"></span>CSCN V2 &nbsp; · &nbsp; 2005 <span class="dash"></span> 2024</div><h1>'+(!r?L('Coauthorship','合作网络'):!space?L('Citation roles','引用角色'):r===1?L('Cited authors','被引作者'):L('Citing authors','施引作者'))+'</h1>'+
 '<div class="metrics">'+measure(fmt(!r?full[0].length:flowMap?P.filter(a=>a[4]||a[5]).length:full[r].length),L('Active authors','活跃作者'))+measure(fmt(r?173360:teams.length),r?L('Hyperedges','超边'):L('Distinct teams','合作团队'))+'</div>';
 str+='<a class="tour" href="'+exampleLink(r)+'">'+ic('play',16)+L('Shared contacts as the network grows','播放网络扩展与共同联系人')+ic('arrow',16)+'</a>';
 if(flowMap)str+='<div class="seg roleSwitch">'+[1,2].map(j=>'<button data-rr="'+j+'" class="'+(r===j?'chosen':'')+'">'+role(j)+'</button>').join('')+'</div>';
 str+='<div class="between tablehead"><span>'+L('Community','社区主题')+'</span><span>'+L('Authors','作者数')+'</span></div><div class="groupList">'+G[r].slice(1).map((g,i)=>groupRow(r,i+1,g[1])).join('')+'</div>';
 str+='<p class="note">'+(space?(r?L('Rows are communities, and the horizontal position is the first fitted coordinate. The second coordinate is within 0.05 of zero for '+pc(1-window.CSCN.second[r-1])+' of the authors. Heights within a row carry no information.','每行一个社区，横坐标为第一拟合坐标。'+pc(1-window.CSCN.second[r-1])+' 的作者第二坐标与零相差不到 0.05。行内的高低没有含义。'):L('Gray points belong to smaller communities.','灰点属于其余小社区。')):flowMap?L('The list counts all members. The bands count only authors shown on both sides. Select a band to see their names.','列表统计每个社区的全部成员，色带只统计在两侧都展示的作者。点击色带查看姓名。'):L('Showing '+fmt(total)+' authors in the '+(G[0].length-1)+' largest communities.','展示 '+(G[0].length-1)+' 个主要社区中的 '+fmt(total)+' 位作者。'))+'</p>';
 str+='<button id="tour" class="tour">'+ic('play',14)+L('Take a guided tour','跟随导览')+ic('arrow',17)+'</button>';
 }else{
 str='<button class="back" id="return">'+ic('back',16)+L('All communities','全部社区')+'</button>';
 if(flow){
  let [u,v]=flow,items=full[1].filter(i=>info(i,1)[2]===u&&info(i,2)?.[2]===v);
  items.sort((a,b)=>info(b,1)[4]+info(b,2)[4]-info(a,1)[4]-info(a,2)[4]);
  const bothRoles=flows[u-1].reduce((a,b)=>a+b,0);
  const active=smallRolePairs(),subset=items.filter(i=>active[i]===3);
  const comparison='<div class="cutoff"><div class="between"><b>'+L('Active in both roles','两侧均活跃')+'</b><span id="subsetSize">'+fmt(subset.length)+' / '+fmt(items.length)+'</span></div>'+
  '<p>'+L('With at most two authors per side, ','两端最多各两人时，这批作者中的 ')+pc(subset.length/items.length)+L(' of these authors remain active in both roles. The communities stay fixed.',' 仍在两侧都活跃。社区保持不变。')+'</p>'+
  '<div class="seg">'+[false,true].map(flag=>'<button data-subset="'+Number(flag)+'" aria-pressed="'+(view.extra===flag)+'" class="'+(view.extra===flag?'chosen':'')+'">'+(flag?L('2 × 2 only','仅看 2 × 2'):L('All 5 × 5','全部 5 × 5'))+'</button>').join('')+'</div></div>';
  str+='<div class="kicker">'+L('Role overlap','角色交集')+'</div><h2>'+fmt(items.length)+L(' authors',' 位作者')+'</h2><div class="route">'+groupCode(1,u)+' '+topic(1,u)+'<br>'+groupCode(2,v)+' '+topic(2,v)+'</div><p>'+L('Of the '+fmt(bothRoles)+' authors in U'+u+' shown on both sides, '+pc(items.length/bothRoles)+' belong to V'+v+' when citing.', '在两侧都展示的 '+fmt(bothRoles)+' 位 U'+u+' 作者中，'+pc(items.length/bothRoles)+' 在施引时属于 V'+v+'。')+'</p>'+comparison+'<div class="tablehead">'+L('By total contacts at 5 × 5','按 5 × 5 两侧联系人数之和排序')+'</div><div id="memberList"></div>';
  window.flowMembers=view.extra?subset:items;
 }else if(id!=null){
  const a=info(id,r),g=a?.[2],has=!!a;
  const inMap=has&&(!r?!!coord[id]:G[r][g]);
  str+='<div class="kicker">'+role(r)+' · '+L('Author','作者')+'</div><h2>'+nameOf(id)+'</h2><div class="identity">#'+esc(P[id][1].slice(-8))+'</div>';
  if(has){
   str+=G[r][g]?groupRow(r,g,G[r][g][1]):'<p>'+topic(r,g)+'</p>';
   str+='<div class="metrics">'+measure(fmt(a[3]),r?L('Hyperedges','超边'):L('Teams','团队'))+measure(fmt(a[4]),roleN(r))+'</div>';
   if(!inMap&&!space)str+='<p>'+L('This author belongs to a smaller community. Switch to latent space to see the position.','该作者所在的小社区仅在潜在空间展示。')+'</p>';
   str+='<div class="coords"><span>'+L('Latent position','潜在坐标')+'</span><code>'+a[0].toFixed(2)+', '+a[1].toFixed(2)+'</code></div>';
  }else str+='<p>'+L('No recorded hyperedges in this role.','当前角色下没有超边记录。')+'</p>';
  str+='<div class="seg roleSwitch">'+[0,1,2].map(j=>'<button data-side="'+j+'" '+(!info(id,j)?'disabled':'')+' class="'+(r===j?'chosen':'')+'">'+role(j)+'</button>').join('')+'</div>';
  if(window.CSCN.shared['ZUV'[r]].active.includes(id))str+=sharedLink(r,id);
  if(has)str+='<a class="tour" href="'+addr('compare',{author:P[id][1],r:'ZUV'[r]})+'">'+L('Compare team sizes','对比团队规模')+ic('arrow',17)+'</a>';
  if(has){
   let list;
   if(!r)list=[...adj[id]].sort((a,b)=>b[1]-a[1]||info(b[0],0)[4]-info(a[0],0)[4]).slice(0,8).map(([j,n])=>personLink(j,0,n+L(n===1?' team':' teams',' 个团队')));
   else{
    const side=3-r,tally=contacts(links(id,r),5,5).tally;
    list=[...tally].sort((a,b)=>b[1]-a[1]||info(b[0],side)[4]-info(a[0],side)[4]||a[0]-b[0]).slice(0,8).map(([j,n])=>personLink(j,side,n+L(n===1?' hyperedge':' hyperedges',' 条超边')));
   }
   str+='<div class="tablehead">'+[L('Frequent coauthors','常合作的作者'),L('Cited most often by','引用次数最多的作者'),L('Cites most often','最常引用的作者')][r]+'</div>'+list.join('');
  }
 }else if(group){
  const [title,n,missing,limited,hubs,field,total,chinese,evidence,examples,reach]=group;
  const [inside,eligible,outside,other]=evidence;
  str+='<div class="kicker">'+dot(r,k)+' '+('ZUV'[r])+k+' · '+role(r)+'</div><h2>'+topic(r,k)+'</h2><div class="metrics">'+measure(fmt(n),L('Members','成员'))+measure(pc(n/full[r].length),L('Of active authors','占活跃作者'))+'</div>'+
  (field?'<div class="tablehead">'+L('Title coverage without hub papers','排除枢纽署名的论文后的标题覆盖率')+'</div>'+
  '<p>'+L('Among authors with at least one remaining paper, <b>'+pc(inside/eligible)+'</b> in this community ('+fmt(inside)+' of '+fmt(eligible)+') used terms from this subject in a title, compared with <b>'+pc(outside/other)+'</b> elsewhere.', '在仍有论文的作者中，社区内 <b>'+pc(inside/eligible)+'</b>（'+fmt(inside)+' / '+fmt(eligible)+'）的标题含该方向的词，社区外为 <b>'+pc(outside/other)+'</b>。')+'</p>'+
  '<div class="tablehead">'+L('Hubs · matching titles / total','枢纽作者 · 命中标题数 / 总篇数')+'</div>':
  '<p>'+L('None of the 36 subject vocabularies met the coverage requirements in this community.','36 个方向的词表在本社区均未满足覆盖要求。')+'</p><div class="tablehead">'+L('Hubs','枢纽作者')+'</div>')+
  hubs.map((i,j)=>personLink(i,r,field?evidence[4+2*j]+' / '+evidence[5+2*j]:fmt(info(i,r)[4])+' '+roleN(r).toLowerCase())).join('')+
  '<p class="note">'+L('Hubs are the two members who keep the most distinct contacts after removal of any one paper. They keep at least <b>'+fmt(reach[0])+'</b> and <b>'+fmt(reach[1])+'</b> contacts.','枢纽是移除任意一篇论文后保留联系人最多的两位成员，分别至少保留 <b>'+fmt(reach[0])+'</b> 和 <b>'+fmt(reach[1])+'</b> 位联系人。')+'</p>'+
  titleEvidence(hubs,examples)+relatedFields(r,k)+sharedLink(r)+
  '<div class="tablehead">'+L('Without larger teams','如果没有较大的团队')+'</div><h2 class="figure" style="color:'+cols(r,k)+'">'+pc(missing/n)+'</h2><p>'+L('of these authors have no '+(r?'citation with at most two authors per side.':'two-author team.'),'的成员没有'+(r?'两侧均不超过两人的引用记录。':'两人合作记录。'))+'</p>'+
  '<p>'+L('Members keep '+pc(limited/total)+' of their combined contacts at that limit. Each contact is counted once per member.', '这个人数上限下，成员合计保留 '+pc(limited/total)+' 的联系。每位成员的联系人分别去重。')+'</p>';
  if(r&&flowMap){
    str+='<button class="tour" data-latent="'+r+'">'+L('See latent positions','查看潜在位置')+ic('arrow',16)+'</button><div class="tablehead">'+L('Shared with the '+(r===1?'citing':'cited')+' side',r===1?'对应施引端':'对应被引端')+'</div>';
    for(let j=1;j<=flowN;j++){
     const u=r===1?k:j,v=r===1?j:k;if(!flows[u-1][v-1])continue;
     str+='<a class="groupRow" href="'+addr('citations',{r:'ZUV'[r],flow:u+'-'+v})+'">'+groupCode(3-r,j)+'<span class="groupName">'+topic(3-r,j)+'</span><small>'+fmt(flows[u-1][v-1])+'</small></a>'
    }
  }
 }
 }
 $('rail').innerHTML=str;
 if(flow){
  $$('[data-subset]').forEach(el=>el.onclick=()=>{
    view.extra=el.dataset.subset==='1';syncUrl();rail();
    document.querySelector('[data-subset="'+el.dataset.subset+'"]').focus({preventScroll:true});
  });
  if(!window.flowMembers.length)$('memberList').textContent=L('Nobody in this band remains active in both roles.','此色带中没有作者在此限制下仍活跃于两侧。');
  let per=0;
  function more(){const a=window.flowMembers;const sl=a.slice(per,per+30);per+=30;
   $('morePeople')?.remove();$('memberList').insertAdjacentHTML('beforeend',sl.map(i=>personLink(i,r,fmt(info(i,1)[4]+info(i,2)[4]))).join('')+(per<a.length?'<button id="morePeople" class="tour">'+L('Show more','显示更多')+'</button>':''));if($('morePeople'))$('morePeople').onclick=more}
  more()
 }
 if($('return'))$('return').onclick=resetSelection;
 if($('tour'))$('tour').onclick=guide;
 $$('button.groupRow').forEach(b=>{
   b.onclick=()=>groupSelect(+b.dataset.r,+b.dataset.k);
   if(!k&&id==null&&matchMedia('(hover:hover)').matches){b.onmouseenter=()=>drawCurrent?.(+b.dataset.k);b.onmouseleave=()=>drawCurrent?.(0)}
 });
 $$('[data-side]').forEach(b=>b.onclick=()=>selectAuthor(id,+b.dataset.side));
 $$('[data-rr]').forEach(b=>b.onclick=()=>go('citations',{r:'ZUV'[+b.dataset.rr]}));
 $$('[data-latent]').forEach(b=>b.onclick=()=>go('citations',{r:'ZUV'[r],group:k,view:'space'}))
}
function atlas(){
 const {r,space,id,k}=view,isFlow=!!r&&!space;
 const modes=r?[[0,'flow',L('Role flows','角色流向')],[1,'scatter',L('Cited','被引空间')],[2,'scatter',L('Citing','施引空间')]]:[[0,'network',L('Network','关系图')],[1,'scatter',L('Latent space','潜在空间')]];
 $('main').innerHTML='<section class="atlas"><aside id="rail"></aside><section id="stage"><div id="plot"></div>'+
 '<div class="mapTop"><div class="seg mapModes">'+modes.map(([j,icn,t])=>'<button data-mode="'+j+'" class="'+(j===(space?r||1:0)?'chosen':'')+'">'+ic(icn,17)+t+'</button>').join('')+'</div>'+(!r&&!space&&id==null&&!k?'<div class="teamCaps"><button id="replay" title="'+L('Play team sizes','逐阶播放')+'" aria-label="'+L('Play team sizes','逐阶播放')+'">'+ic('play',14)+'</button><label for="teamN">'+L('Team size','团队规模')+' <b id="teamVal"></b></label><input id="teamN" type="range" min="2" max="10" step="1" value="'+view.n+'"></div>':'')+'<div class="actions">'+
 (!isFlow?btn('label','labels',L('Show or hide names','显示或隐藏姓名'),view.hide?'':'lit'):'')+
 btn('link','share',L('Copy view link','复制视图链接'))+btn('expand','wide',L('Expand map','展开图谱'))+'</div></div>'+
 '<div class="mapFoot"><div id="hint">'+ic(isFlow?'flow':'mouse',16)+(isFlow?L('Select a band to inspect the authors','点击色带查看作者'):(matchMedia('(pointer:coarse)').matches||innerWidth<801?L('Pinch to zoom · Tap an author','双指缩放 · 点选作者'):L('Scroll to zoom · Drag to pan · Select an author','滚轮缩放 · 拖动平移 · 点击作者')))+'</div>'+
 (!isFlow?'<div class="actions zoom">'+btn('minus','out',L('Zoom out','缩小'))+'<button id="reset" aria-label="'+L('Reset zoom','重置缩放')+'">100%</button>'+btn('plus','in',L('Zoom in','放大'))+btn('reset','fit',L('Recenter','还原'))+'</div>':'')+'</div></section></section>';
 rail();
 if(isFlow)flowCanvas();else scatter();
 $('share').onclick=share;
 $('wide').onclick=()=>document.body.classList.toggle('wide');
 $$('[data-mode]').forEach(b=>b.onclick=()=>{
  let j=+b.dataset.mode,rr=r?(j||r):0,grp=(rr===r?k:0);
  let opts={...(rr?{r:'ZUV'[rr]}:{}),...(j?{view:'space'}:{}),...(id!=null?{author:P[id][1]}:{}),...(grp?{group:grp}:{}),...(view.hide?{labels:'off'}:{})};
  go(view.page,opts)
 })
}

function showTip(e,html){
 const t=$('tip');if(!html){t.hidden=true;return}t.innerHTML=html;t.hidden=false;
 t.style.left=Math.max(6,Math.min(e.clientX+14,innerWidth-t.offsetWidth-9))+'px';t.style.top=Math.max(6,Math.min(e.clientY+15,innerHeight-t.offsetHeight-10))+'px'
}
function scatter(){
 const {r,space,id}=view,host=$('plot'),canvas=document.createElement('canvas');
 canvas.setAttribute('aria-label',L('Author map. Use the author search to select a point by name.','作者地图，可用作者搜索按姓名选点。'));
 host.append(canvas);
 const ctx=canvas.getContext('2d'),ids=space?full[r]:layout.map(a=>a[0]),hubs=G[r].slice(1).flatMap(g=>g[4]);
 const kOf=i=>info(i,r)?.[2],strip=space&&r>0,rows=G[r].length;
 const frame=space?Math.ceil(2*Math.max(...ids.flatMap(i=>[Math.abs(info(i,r)[0]),strip?0:Math.abs(info(i,r)[1])])))/2+.15:0;
 let allPos=space&&!strip?P.map(a=>a[3+r]):coord,step1=1,rowH=1,inset=0,rise=0;
 const nodeScale=ids.map(i=>Math.sqrt(info(i,r)[4]));
 let W,H,b,originX,originY,inspect,drag,points=[],pads=[],hover=0,booking,disposed=false,skip=false,box;
 function request(){if(!booking&&!disposed)booking=requestAnimationFrame(paint)}
 function resolve(){
   W=host.clientWidth;H=host.clientHeight;if(W<1||H<1)return;
   const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(W*d);canvas.height=Math.round(H*d);ctx.setTransform(d,0,0,d,0,0);
   b=space?Math.min(W-40,H-116)/(frame*2):Math.min((W-4)/1070,(H-92)/685);
   b=Math.max(.05,b);
   if(strip){
    // Rows from top to bottom, with room for the row names on wide screens.
    b=1;rise=W<660?-3:-13;inset=W<660?0:14;step1=(W-(W<660?34:70)-inset)/(2*frame);rowH=(H-(W<660?178:192))/rows;allPos=[];
    for(const i of ids)allPos[i]=[inset+info(i,r)[0]*step1,((rows-1)/2-rowOf(i,r)-spread(i))*rowH-rise];
   }
   request()
 }
 const color=i=>cols(r,kOf(i));
 function paint(){
  booking=null;if(!W||!H||disposed)return;
  ctx.clearRect(0,0,W,H);
  const cap=$('teamN')?view.n:10;
  const z=view.z,scale=b*z,k=hover||view.k,mark=id!=null&&allPos[id]&&info(id,r);
  originX=W*(.5+view.dx);originY=H*(.50+view.dy);
  const xy=(v)=>space?[originX+v[0]*scale,originY-v[1]*scale]:[originX+(v[0]-528)*scale,originY+(v[1]-350)*scale];
  const centers=spots.map(c=>c&&xy(c)),pts=[];
  for(let i of ids)pts[i]=xy(allPos[i]);
  const a=ctx;
  const near=mark?new Set(strip?ids.filter(i=>rowOf(i,r)===rowOf(id,r)):adj[id].keys()):null;
  const ok=i=>mark?(near.has(i)||i===id):!k||k===kOf(i);
  if(strip){
    a.lineWidth=.8;a.font=(W<660?10.5:12)+'px system-ui';a.textBaseline='alphabetic';
    const at=j=>originY-(((rows-1)/2-j)*rowH-rise)*scale,line=x=>originX+(inset+x*step1)*scale,unit=view.z>2.5?.5:1;
    for(let j=0;j<rows;j++){const y=at(j);a.fillStyle=j%2?'#0f1c3055':'#14253c66';a.fillRect(0,y-rowH*scale/2,W,rowH*scale)}
    a.fillStyle='#8595ad';
    for(let x=-Math.floor(frame/unit)*unit;x<=frame;x+=unit){
      a.strokeStyle=x?'#8ab3cd24':'#a0c0d970';a.beginPath();a.moveTo(line(x),at(0)-rowH*scale/2);a.lineTo(line(x),at(rows-1)+rowH*scale/2);a.stroke();
      a.fillText(x,line(x)-4,Math.min(H-52,at(rows-1)+rowH*scale/2+15))
    }
  }else if(space){
    a.strokeStyle='#8ab3cd31';a.fillStyle='#8595ad';a.lineWidth=.8;a.font='11px system-ui';a.setLineDash([3,5]);
    const step=view.z>4?.5:view.z>1.5?1:2;
    for(let m=-Math.floor(frame/step)*step;m<=frame;m+=step){
      let x=originX+m*scale,y=originY-m*scale;
      a.beginPath();a.moveTo(x,70);a.lineTo(x,H-54);a.moveTo(9,y);a.lineTo(W-9,y);a.stroke();
      if(m!==0){a.fillText(m,x+4,Math.max(76,Math.min(H-68,originY+15)));a.fillText(m,Math.max(4,Math.min(W-30,originX+5)),y-4)}
    }
    a.setLineDash([]);a.strokeStyle='#a0c0d970';a.beginPath();a.moveTo(originX,60);a.lineTo(originX,H-56);a.moveTo(8,originY);a.lineTo(W-6,originY);a.stroke()
  }else{
    for(let j=1;j<G[0].length;j++){
     const [x,y]=centers[j],rad=spots[j][2]*scale*1.6,g=a.createRadialGradient(x,y,0,x,y,rad);
     g.addColorStop(0,hex(cols(0,j),k&&k!==j?.028:.155));g.addColorStop(1,hex(cols(0,j),0));a.fillStyle=g;a.fillRect(x-rad,y-rad,2*rad,2*rad)
    }
    a.globalCompositeOperation='lighter';
    for(let p=0;p<joins.length;p++){
     if(!joins[p].length)continue;
     let j=Math.floor(p/G[0].length),l=p%G[0].length,one=centers[j],two=centers[l];
     const grad=a.createLinearGradient(...one,...two);
     const op=mark?.015:k&&k!==j&&k!==l?.009:k?.15:.078;
     grad.addColorStop(0,hex(cols(0,j),op));grad.addColorStop(.5,hex('#899bad',op*.6));grad.addColorStop(1,hex(cols(0,l),op));
     a.lineWidth=Math.min(1,.49*Math.sqrt(z)*Math.min(1,b*1.52));a.strokeStyle=grad;
     for(let [i,o,m] of joins[p]){if(m>cap)continue;
       let [x1,y1]=pts[i],[x2,y2]=pts[o];
       if(Math.max(x1,x2)<-W*.3||Math.min(x1,x2)>W*1.3)continue;
       let bend=(.12+Math.sin(i+o)*.042)*((j+l)%2?1:-1),cx=(one[0]+two[0])/2+(one[1]-two[1])*bend,cy=(one[1]+two[1])/2+(two[0]-one[0])*bend;
       a.beginPath();a.moveTo(x1,y1);a.bezierCurveTo(x1*.42+cx*.58,y1*.42+cy*.58,x2*.42+cx*.58,y2*.42+cy*.58,x2,y2);a.stroke()
     }
    }
    for(let j=1;j<G[0].length;j++){
     a.strokeStyle=hex(cols(0,j),mark||k&&k!==j?.015:.145);
     a.lineWidth=Math.min(1.6,.53*Math.sqrt(z)*Math.min(1,b*1.65));
     for(const [i,o,m] of local[j]){if(m>cap)continue;
      let [x1,y1]=pts[i],[x2,y2]=pts[o];
      if(Math.max(x1,x2)<0||Math.min(x1,x2)>W||Math.min(y1,y2)>H||Math.max(y1,y2)<0)continue;
      a.beginPath();a.moveTo(x1,y1);a.lineTo(x2,y2);a.stroke()
     }
    }
  }
  a.globalCompositeOperation='source-over';
  if(mark&&!space){const [x,y]=pts[id];a.lineWidth=1.3;for(const j of near){if(!pts[j])continue;a.strokeStyle=hex(color(j),.66);a.beginPath();a.moveTo(x,y);a.lineTo(...pts[j]);a.stroke()}}
  const dotSize=Math.min(3.9,Math.pow(z,.58))*(strip?(W<660?.62:.86):space?Math.min(1.0,Math.max(.56,b/56)):Math.max(.7,Math.min(1.14,b)));
  points=[];pads=[];
  for(let j=0;j<ids.length;j++){
   const i=ids[j],[x,y]=pts[i];if(cutoff(i)>cap&&!space)continue;if(x<0||y<0||x>W||y>H)continue;
   const on=ok(i),rad=(.53+(space?.105:.19)*nodeScale[j]+.33*(.5+.5*Math.sin(i*1234)))*dotSize;
   if(on)points.push([x,y,i]);
   a.fillStyle=color(i);a.globalAlpha=on?(mark&&!strip?1:space?(k||mark?.79:.52):.84):.115;
   const rr=mark&&on&&!strip?Math.max(rad,3.25):rad;
   if(rr<1.02)a.fillRect(x-rr,y-rr,rr*2,rr*2);
   else{a.beginPath();a.arc(x,y,rr,0,Math.PI*2);a.fill()}
  }
  a.globalAlpha=1;
  if(strip){
    a.font='600 '+(W<660?10.5:12)+'px -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
    for(let j=0;j<rows;j++){
      const c=j+1<rows?j+1:rows,y=originY-(((rows-1)/2-j)*rowH-rise)*scale-rowH*scale/2+(W<660?12:16),name=c<rows?('UV'[r-1]+c+(W<660?'':'  '+(zh?G[r][c][7]:G[r][c][0]))):L('Other','其他');
      a.lineWidth=4;a.strokeStyle='#0b1524d9';a.strokeText(name,9,y);a.fillStyle=cols(r,c);a.fillText(name,9,y)
    }
  }
  function beacon(i){
    let [x,y]=pts[i],c=color(i);
    a.beginPath();a.arc(x,y,9.5,0,7);a.fillStyle=hex(c,.22);a.fill();
    a.beginPath();a.arc(x,y,5.9,0,7);a.strokeStyle=c;a.lineWidth=1.4;a.stroke();
    a.fillStyle='#07101c';a.fill();a.beginPath();a.arc(x,y,3.45,0,7);a.fillStyle=mark&&i===id?'white':c;a.fill()
  }
  const angles=[0,-.46,.55,2.41,.74,2.63,-.44,2.79,-.66,.23,.95,2.41,-.82,2.62];
  function label(i,ang,focus=false){
   if(!pts[i])return;
   let [x,y]=pts[i];if(x<0||x>W||y<10||y>H-12)return;
   const t=P[i][0].split(' [')[0];
   a.font=(focus?'600 ':'500 ')+(W<660?10.5:12.5)+'px -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
   let w=a.measureText(t).width+20,h=W<660?22:26,sz=W<660?25:35;
   for(let off of [0,.65,-.65,1.3,-1.3,2.4,-2.4,3.14]){
    const v=ang+off,cx=x+Math.cos(v)*sz,cy=y+Math.sin(v)*sz,l=Math.max(5,Math.min(W-w-6,cx-(Math.cos(v)<0?w:0))),u=cy-h/2;
    if(!focus && ((x>l-6 && x<l+w+6 && y>u-6 && y<u+h+6) ||
       (k && G[r][k][4].some(j=>pts[j] && pts[j][0]>l-7 && pts[j][0]<l+w+7 && pts[j][1]>u-7 && pts[j][1]<u+h+7))))continue;
    if(!focus&&(u<(W<620?99:55)||u+h>H-48||pads.some(q=>l<q.x+q.w+4&&l+w+4>q.x&&u<q.y+q.h+5&&u+h+5>q.y)))continue;
    pads.push({x:l,y:u,w,h,i});
    a.beginPath();a.strokeStyle=hex(color(i),.87);a.lineWidth=1;a.moveTo(x,y);a.lineTo(Math.cos(v)<0?l+w:l,cy);a.stroke();
    a.beginPath();a.roundRect(l,u,w,h,6);a.fillStyle='#08111fe8';a.fill();a.strokeStyle=hex(color(i),focus?.85:.44);a.lineWidth=.85;a.stroke();
    a.fillStyle='#f4f8ff';a.textBaseline='middle';a.fillText(t,l+10,cy+.5);a.textBaseline='alphabetic';beacon(i);return
   }
  }
  if(mark){beacon(id);if(!view.hide)label(id,-.8,true);
    if(!view.hide&&z>1.65&&!strip)[...near].sort((i,j)=>info(j,r)[4]-info(i,r)[4]).slice(0,10).forEach((i,a)=>label(i,a*2.31))
  }else{
    for(let j=1;j<G[r].length;j++){
     if(k&&j!==k)continue;
     const [h,q]=G[r][j][4];if(!space&&cutoff(h)>cap)continue;beacon(h);
     if(!view.hide&&(W>530||!strip&&j<5||z>1.35||k))label(h,strip?-.35:angles[j]);
     if((z>1.47||k)&&(space||cutoff(q)<=cap)){beacon(q);if(!view.hide)label(q,strip?2.8:angles[j]+Math.PI)}
    }
  }
  $('reset').textContent=Math.round(z*100)+'%';
 }
 function change(f,x=W/2,y=H/2){
   const z=Math.max(.55,Math.min(15,view.z*f)),m=z/view.z;
   view.dx=(view.dx+.5-x/W)*m+x/W-.5;view.dy=(view.dy+.5-y/H)*m+y/H-.5;view.z=z;request();syncUrl()
 }
 function point(e){
  const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
  for(const q of pads)if(x>q.x&&x<q.x+q.w&&y>q.y&&y<q.y+q.h)return q.i;
  let near=null,d=e.pointerType==='touch'?240:78;
  for(const [a,b,i] of points){let v=(a-x)**2+(b-y)**2;if(v<d){d=v;near=i}}
  return near
 }
 const touches=new Map();let pinch;
 canvas.onpointerdown=e=>{
  showTip(e);canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);
  drag=[e.clientX,e.clientY,view.dx,view.dy];skip=false;canvas.style.cursor='grabbing';
  if(touches.size===2){const [p,q]=[...touches.values()];pinch=Math.hypot(p[0]-q[0],p[1]-q[1]);skip=true}
 };
 canvas.onpointermove=e=>{
  if(drag&&touches.has(e.pointerId)){
    touches.set(e.pointerId,[e.clientX,e.clientY]);
    if(touches.size===2){const [p,q]=[...touches.values()],d=Math.hypot(p[0]-q[0],p[1]-q[1]),bb=canvas.getBoundingClientRect();if(pinch>0)change(d/pinch,(p[0]+q[0])/2-bb.left,(p[1]+q[1])/2-bb.top);pinch=d;skip=true;return}
    if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])>4)skip=true;
    if(skip){view.dx=drag[2]+(e.clientX-drag[0])/W;view.dy=drag[3]+(e.clientY-drag[1])/H;request()}return
  }
  const i=point(e);canvas.style.cursor=i==null?'grab':'pointer';
  const d=info(i,r);showTip(e,i==null?'':'<b>'+nameOf(i)+'</b><span>'+dot(r,d[2])+topic(r,d[2])+'</span><span>'+fmt(d[4])+' '+roleN(r)+'</span>')
 };
 canvas.onpointerup=e=>{const click=drag&&!skip;touches.delete(e.pointerId);drag=null;canvas.style.cursor='grab';if(click){const i=point(e);if(i!=null){showTip(e);view.id=i;view.k=0;if(!space&&view.n<10){view.n=10;toast(L('Author profiles use the full network','作者详情展示完整网络'))}syncUrl(false);return}if(id!=null||view.k){resetSelection();return}}syncUrl()};
 canvas.onpointercancel=e=>{drag=null;touches.clear()};canvas.onpointerleave=()=>showTip();
 canvas.addEventListener('wheel',e=>{e.preventDefault();showTip();box=canvas.getBoundingClientRect();change(Math.exp(-e.deltaY*.0026),e.clientX-box.left,e.clientY-box.top)},{passive:false});
 $('in').onclick=()=>change(1.32);$('out').onclick=()=>change(.76);
 $('fit').onclick=$('reset').onclick=()=>{view.dx=view.dy=0;view.z=1;request();syncUrl()};
 $('labels').onclick=()=>{view.hide=!view.hide;$('labels').classList.toggle('lit',!view.hide);request();syncUrl()};
 drawCurrent=j=>{hover=j;request()};
 let timeline;
 function refreshCap(){
   const cap=view.n,q=inclusion[cap],tot=q.reduce((x,y)=>x+y,0),w=orders[cap-2];
   $('teamN').value=cap;$('teamVal').textContent=cap===2?'2':'2–'+cap;
   const sums=$$('#rail .stat strong');sums[0].textContent=fmt(w[2]);sums[1].textContent=fmt(orders.slice(0,cap-1).reduce((s,v)=>s+v[1],0));
   $$('#rail .groupRow small').forEach((el,i)=>el.textContent=fmt(q[i+1]));
   document.querySelector('#rail .note').textContent=L('Showing '+fmt(tot)+' active authors in the '+(G[0].length-1)+' largest communities, which stay fixed.','展示固定的 '+(G[0].length-1)+' 个主要社区中的 '+fmt(tot)+' 位活跃作者。');
   syncUrl();request()
 }
 function stop(){clearInterval(timeline);timeline=0;if($('replay'))$('replay').innerHTML=ic('play',14)}
 if($('teamN')){
   refreshCap();
   $('teamN').oninput=e=>{stop();view.n=+e.target.value;refreshCap()};
   $('replay').onclick=()=>{if(timeline){stop();return}
    view.n=2;refreshCap();$('replay').innerHTML='<span>Ⅱ</span>';
    timeline=setInterval(()=>{view.n++;refreshCap();if(view.n===10)stop()},930)
   }
 }
 const observer=new ResizeObserver(resolve);observer.observe(host);resolve();
 dispose=()=>{stop();disposed=true;observer.disconnect();cancelAnimationFrame(booking)}
}

function flowCanvas(){
 const wrap=$('plot'), r=view.r;
 const both=flows.reduce((s,row)=>s+row.reduce((a,b)=>a+b,0),0);
 const denom=[0,flows.map(row=>row.reduce((a,b)=>a+b,0)),flows.map((_,i)=>flows.reduce((s,row)=>s+row[i],0))];
 function build(){
  const W=wrap.clientWidth,H=wrap.clientHeight;if(!W||!H)return;
  const compact=W<790,sm=W<520,fs=sm?10:compact?11.5:Math.min(13,W*.0146), margin=sm?50:compact?62:Math.min(242,W*.28);
  const x=margin,y=W-margin,bend=(y-x)*.455,pad=sm?90:113,step=(H-pad-(sm?38:70))/flowN;
  const cy=k=>pad+(k+.5)*step,unit=.79*step/Math.max(...denom[1],...denom[2]);
  const top=(j,i)=>cy(i)-denom[j][i]*unit/2;
  let svg='<svg role="group" aria-label="'+L('Authors by citation role','双侧作者流向')+'" viewBox="0 0 '+W+' '+H+'" xmlns="http://www.w3.org/2000/svg">';
  for(let j=1;j<3;j++){
    let side=j===1;
    svg+='<text class="svgHeader" x="'+(side?x-11:y+11)+'" y="'+(pad-15)+'" text-anchor="'+(side?'end':'start')+'" font-size="'+fs+'">'+role(j)+'</text>'
  }
  svg+='<text class="svgHeader" x="'+W/2+'" y="'+(pad-15)+'" text-anchor="middle" font-size="'+fs+'">'+fmt(both)+L(' authors in both roles',' 位双侧作者')+'</text>';
  let diag='',off='',nodes='',labels='';
  for(let i=0;i<flowN;i++){
   for(let j=0;j<flowN;j++){
    if(!flows[i][j])continue;
    const h=flows[i][j]*unit,ya=top(1,i)+flows[i].slice(0,j).reduce((a,b)=>a+b,0)*unit,yb=top(2,j)+flows.slice(0,i).reduce((a,b)=>a+b[j],0)*unit;
    const path='M'+x+','+ya+' C'+(x+bend)+','+ya+' '+(y-bend)+','+yb+' '+y+','+yb;
    const line='<path tabindex="0" role="button" aria-label="'+topic(1,i+1)+' → '+topic(2,j+1)+' · '+flows[i][j]+'" data-flow="'+(i+1)+'-'+(j+1)+'" d="'+path+' v'+h+' C'+(y-bend)+','+(yb+h)+' '+(x+bend)+','+(ya+h)+' '+x+','+(ya+h)+'Z" fill="'+cols(1,i+1)+'" opacity="'+(i===j?.56:.28)+'"/>';
    if(i===j){
      diag+=line;
      const ymid=(ya+yb+h)*.5;
      labels+='<g data-diag="'+(i+1)+'" transform="translate('+(W/2)+' '+ymid+')"><rect x="-23" y="-10" width="46" height="20" rx="6" fill="#081421" stroke="'+cols(1,i+1)+'" stroke-opacity=".55"/><text text-anchor="middle" font-size="11.5" font-weight="500" y="4" fill="#f2f6ff">'+fmt(flows[i][i])+'</text></g>'
    }else off+=line
   }
   for(let j=1;j<=2;j++){
    let left=j===1,num=denom[j][i],X=left?x:y,g=i+1,c=cols(j,g),tx=X+(left?-17:17),u='ZUV'[j]+g;
    const abbreviated=compact||topic(j,g).length*fs*.56+25>margin;
    nodes+='<g class="node" data-side="'+j+'" data-gr="'+g+'" tabindex="0" role="button" aria-label="'+role(j)+' '+topic(j,g)+'" fill="'+c+'"><rect rx="2" x="'+(left?X-7:X)+'" y="'+top(j,i)+'" width="7" height="'+num*unit+'"/><text x="'+tx+'" y="'+(cy(i)-2)+'" font-size="'+fs+'" font-weight="600" text-anchor="'+(left?'end':'start')+'">'+(abbreviated?u:topic(j,g))+'</text><text x="'+tx+'" y="'+(cy(i)+fs+2)+'" font-size="'+(sm?8.8:fs-1)+'" fill="#b1c0d6" text-anchor="'+(left?'end':'start')+'">'+(abbreviated?'':u+' · ')+fmt(num)+'</text></g>';
   }
  }
  wrap.innerHTML=svg+diag+off+labels+nodes+'</svg>';
  const q=$$('#plot [data-flow]');
  function light(s=0,k=0,pair=null){
    for(const el of q){
     const [u,v]=el.dataset.flow.split('-').map(Number);
     const match=pair?pair[0]===u&&pair[1]===v:s===1?k===u:k===v;
     el.style.opacity=s||pair?(match?.90:.05):u===v?.59:.33
    }
  }
  const au=view.id!=null?info(view.id,1)?.[2]:null,av=view.id!=null?info(view.id,2)?.[2]:null;
  const restore=()=>light(view.k?r:0,view.k,view.flow||(au&&av&&au<=flowN&&av<=flowN?[au,av]:null));
  drawCurrent=k=>k?light(r,k):restore();restore();
  for(const el of q){
   const [u,v]=el.dataset.flow.split('-').map(Number);
   el.onpointerenter=()=>light(0,0,[u,v]);
   el.onpointermove=e=>showTip(e,'<b>'+topic(1,u)+' → '+topic(2,v)+'</b><span>'+fmt(flows[u-1][v-1])+L(' authors',' 位作者')+' · '+pc(flows[u-1][v-1]/denom[1][u-1])+'</span>');
   el.onpointerleave=()=>{showTip();restore()};
   el.onclick=()=>go('citations',{r:'ZUV'[r],flow:u+'-'+v});el.onkeydown=e=>{if(e.key==='Enter')el.onclick()}
  }
  $$('#plot [data-diag]').forEach(el=>{
    const i=+el.dataset.diag;
    el.onclick=()=>go('citations',{r:'ZUV'[r],flow:i+'-'+i});
    el.onpointerenter=()=>light(0,0,[i,i]);el.onpointerleave=()=>{showTip();restore()};
    el.onpointermove=e=>showTip(e,'<b>'+topic(1,i)+' → '+topic(2,i)+'</b><span>'+fmt(flows[i-1][i-1])+L(' authors',' 位作者')+' · '+pc(flows[i-1][i-1]/denom[1][i-1])+'</span>');
  });
  $$('#plot .node').forEach(el=>{
   const s=+el.dataset.side,k=+el.dataset.gr;
   el.onpointerenter=()=>light(s,k);el.onpointermove=e=>showTip(e,'<b>'+topic(s,k)+'</b><span>'+nameOf(G[s][k][4][0])+' · '+nameOf(G[s][k][4][1])+'</span>');
   el.onpointerleave=()=>{showTip();restore()};
   el.onclick=()=>groupSelect(s,k);el.onkeydown=e=>{if(e.key==='Enter')el.onclick()}
  })
 }
 const ob=new ResizeObserver(build);ob.observe(wrap);build();dispose=()=>ob.disconnect()
}
