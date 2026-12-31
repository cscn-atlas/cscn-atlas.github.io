'use strict';
// Shared contacts of the selected authors, replayed from the public team data, and the held-out comparison.
const stepColor=['#ffb581','#6ee6d1','#aaa6ff'];
const teamCap=r=>r?'2\u00a0×\u00a02':'2–4',fullCap=r=>r?'5\u00a0×\u00a05':'2–10';
const contactName=r=>L(['coauthor','citing author','cited author'][r],['合作者','施引作者','被引作者'][r]);
const sharedName=r=>L(['Common coauthors','Authors who cite both','Authors cited by both'][r],['共同合作者','引用过两人的作者','两人都引用过的作者'][r]);

// Earliest step at which each contact of each selected author appears: 0 inside the selection,
// 1 with all authors at the same limits, 2 with larger teams.
const contactIndex=[];
function stagesOf(r){
 if(contactIndex[r])return contactIndex[r];
 const part=window.CSCN.shared['ZUV'[r]],roster=new Set(part.selected),maps=new Map(part.active.map(i=>[i,new Map()]));
 const visit=(team,large,own,other)=>{
   if(!own.some(i=>maps.has(i)))return;
   const stage=large?2:team.every(i=>roster.has(i))?0:1;
   for(const i of own){
     const m=maps.get(i);if(!m)continue;
     for(const j of other)if(j!==i&&!(m.get(j)<=stage))m.set(j,stage);
   }
 };
 if(!r)for(const team of teams)visit(team,team.length>4,team,team);
 else for(const [a,b,flat] of layers())for(let i=0;i<flat.length;i+=a+b){
   const team=[...flat.subarray(i,i+a+b)],cited=team.slice(0,a),citing=team.slice(a);
   visit(team,a>2||b>2,r===1?cited:citing,r===1?citing:cited);
 }
 return contactIndex[r]=maps;
}
function sharedCounts(first,second){
 const n=[0,0,0];if(second.size<first.size)[first,second]=[second,first];
 for(const [i,s] of first){const t=second.get(i);if(t!=null)n[Math.max(s,t)]++}
 return [n[0],n[0]+n[1],n[0]+n[1]+n[2]];
}
// One recorded team per contact, from the earliest step.
function contactStages(id,r,roster){
 const best=new Map();
 function visit(team,a,b,start,end){
   const large=r?(a>2||b>2):a>4;
   const stage=large?2:team.every(i=>roster.has(i))?0:1;
   for(let j=start;j<end;j++){
     const x=team[j],cur=best.get(x);
     if(x===id||cur&&cur.stage<=stage)continue;
     best.set(x,{stage,a,b,team});
   }
 }
 if(!r){
   for(const team of teams)if(team.includes(id))visit(team,team.length,0,0,team.length);
 }else for(const [a,b,flat] of layers()){
   const m=a+b;
   for(let i=0;i<flat.length;i+=m)for(let j=r===1?0:a;j<(r===1?a:m);j++)if(flat[i+j]===id){
     visit(flat.subarray(i,i+m),a,b,r===1?a:0,r===1?m:a);break;
   }
 }
 return best;
}
function exampleLink(r){
 const [author,peer]=window.CSCN.shared['ZUV'[r]].example.map(i=>P[i][1]);
 return addr('shared',{r:'ZUV'[r],author,peer,play:1});
}

function sourceChart(active){
 const rows=['Z','U','V'].map((key,r)=>{
   const {pairs,steps}=window.CSCN.shared[key],share=steps.map(n=>n/pairs);
   return '<div class="sourceRow'+(active===r?' current':'')+'" data-role="'+key+'"><div class="sourceLabel"><strong>'+role(r)+'</strong><small>'+fmt(pairs)+L(' pairs',' 对作者')+'</small></div>'+
     '<div class="sourceTrack" aria-hidden="true">'+share.map((v,j)=>'<i style="left:'+pc(j?share[j-1]:0,4)+';width:'+pc(v-(j?share[j-1]:0),4)+';--c:'+stepColor[j]+'"></i>').join('')+'</div>'+
     share.map((v,j)=>'<div class="sourceNum" style="--c:'+stepColor[j]+'"><b>'+pc(v)+'</b> <span>'+fmt(steps[j])+'</span></div>').join('')+'</div>';
 });
 const steps=[L('Small network','小网络'),L('All authors','全库作者'),L('All team sizes','全部团队规模')],larger=['Z','U','V'].map(k=>pc(1-window.CSCN.shared[k].early/window.CSCN.shared[k].new));
 return '<section id="sources" class="sources" data-step="2"><div class="between"><h2>'+L('How many pairs share a contact?','多少对作者有共同联系人？')+'</h2><button id="sourcePlay" class="secondary"></button></div>'+
  '<p>'+L('Each bar covers all pairs of the selected authors who have a contact in the small network. The first step uses the teams within the selection, the second adds all 30,045 authors with the same limits, and the third adds larger teams.','每根横条覆盖入选且在小网络中有联系人的作者的全部两两配对。第一步只用名单内的团队，第二步在相同人数上限下加入全库 30,045 位作者，第三步加入更大的团队。')+'</p>'+
  '<div class="sourceSteps">'+steps.map((v,i)=>'<button type="button" data-step="'+i+'" aria-pressed="false"><i style="background:'+stepColor[i]+'"></i>'+v+'</button>').join('')+'</div>'+
  '<div class="sourceHead" aria-hidden="true"><span>'+L('Role','角色')+'</span><span>'+L('Share of pairs with a shared contact','有共同联系人的配对占比')+'</span>'+steps.map((v,i)=>'<span style="color:'+stepColor[i]+'">'+v+'</span>').join('')+'</div>'+rows.join('')+
  '<p id="sourceNote">'+L('In all three roles, more authors revealed most of the new links. Larger teams were needed for '+larger[0]+' of the new links in coauthorship, '+larger[1]+' in the cited role and '+larger[2]+' in the citing role. This split depends on adding the authors first. The counts describe the data and use no fitted model.','三种角色下，新增联系大多来自更多的作者。需要更大团队的新增联系在合作网络中占 '+larger[0]+'，被引侧占 '+larger[1]+'，施引侧占 '+larger[2]+'。这一拆分取决于先增加作者的顺序。以上计数只描述数据，不涉及拟合的模型。')+'</p></section>';
}

function sharedPage(){
 dispose();
 const r=view.r,part=window.CSCN.shared['ZUV'[r]],index=stagesOf(r),active=part.active;
 const focus=index.has(view.id)?view.id:part.example[0],roster=new Set(part.selected);
 const peers=active.filter(i=>i!==focus).map(i=>[i,sharedCounts(index.get(focus),index.get(i))]).sort((a,b)=>b[1][2]-a[1][2]||b[1][1]-a[1][1]||a[0]-b[0]);
 const table=new Map(peers),ranked=peers.filter(([,n])=>!n[0]&&n[2]);
 let partner=table.has(view.partner)?view.partner:focus===part.example[0]?part.example[1]:(ranked[0]||peers[0])[0];
 view.id=focus;view.partner=partner;
 const link=(j,id)=>addr('shared',{r:'ZUV'[j],...(id!=null&&window.CSCN.shared['ZUV'[j]].active.includes(id)?{author:P[id][1]}:{})});
 const names=[...active].sort((a,b)=>P[a][0].localeCompare(P[b][0],'en')).map(i=>'<option value="'+i+'" '+(i===focus?'selected':'')+'>'+nameOf(i)+'</option>').join('');
 const direction=['A — B — C','A → B ← C','A ← B → C'][r];
 const meaning=L(['B coauthored with A and C.','B cited A and C.','A and C both cited B.'][r],['B 分别与 A 和 C 合作过。','B 引用过 A 和 C。','A 和 C 都引用过 B。'][r]);
 const stageNames=[L('Small network','小网络')+' · '+teamCap(r),L('All authors','全库作者')+' · '+teamCap(r),L('All team sizes','全部团队规模')+' · '+fullCap(r)];
 $('main').innerHTML='<div class="content sharedPage"><div class="topline"><div><div class="eyebrow">CSCN V2 · '+L('Shared contacts','共同联系人')+'</div><h1>'+L('What can a larger network reveal?','扩大网络后能看到什么？')+'</h1></div>'+shareButton()+'</div>'+
 '<div class="sharedPicker"><div class="seg">'+[0,1,2].map(j=>'<a class="'+(j===r?'chosen':'')+'" href="'+link(j,j&&r?focus:null)+'">'+role(j)+'</a>').join('')+'</div><select id="sharedPerson" aria-label="'+L('First author','第一位作者')+'">'+names+'</select><button id="searchShared">'+ic('search',16)+L('Find author','查找作者')+'</button></div>'+
 '<p class="sharedLead">'+(r?L('The selection contains the 256 authors with the most citations with at most two authors per side, among authors with such citations in both roles. Inside this small network, '+active.length+' of them have '+(r===1?'a citing author':'a cited author')+'.','名单包含 256 位作者：在两侧各至多两人的引用中，两种角色均有记录且引用次数最多。在这个小网络内，其中 '+active.length+' 位有'+contactName(r)+'。'):
    L('The selection contains the 400 authors with the most distinct teams of two to four. Inside this small network, '+active.length+' of them have a coauthor.','名单包含不同的二至四人团队数最多的 400 位作者。在这个小网络内，其中 '+active.length+' 位有合作者。'))+'</p>'+
 '<section id="connections"><div class="between connectionHeading"><div><div class="eyebrow">'+sharedName(r)+'</div><h2>'+L('Who connects these two authors?','谁把这两位作者联系起来？')+'</h2></div><button id="bridgePlay" class="primary"></button></div>'+
 '<div class="endpoints"><span><em>A</em>'+nameOf(focus)+'</span><span class="connectionDir">'+direction+'</span><label><em>C</em><select aria-label="'+L('Second author','第二位作者')+'" id="bridgePeer">'+peers.map(([i,n])=>'<option value="'+i+'" '+(i===partner?'selected':'')+'>'+nameOf(i)+' · '+n.map(fmt).join(' → ')+'</option>').join('')+'</select></label></div>'+
 '<div class="bridgeGrid"><div class="constellation"><div class="between"><span>'+meaning+'</span><span id="bridgeTotal" aria-live="polite"></span></div><div id="bridgeDiagram"></div><div id="bridgeLegend"></div></div>'+
 '<div class="connectionList"><label>'+ic('search',17)+'<input type="search" id="bridgeFind" autocomplete="off" aria-label="'+L('Search shared contacts','搜索共同联系人')+'" placeholder="'+L('Find B by name or ID','按英文名、拼音或编号查找 B')+'"></label><div id="bridgeNames"></div></div></div>'+
 '<div id="bridgeSteps"></div><p id="bridgeReadout"></p><details id="witness"><summary></summary><div></div></details>'+
 '<p class="bridgeHelp">'+L('The list for C gives the number of shared contacts at the three steps. Each dot is one shared contact, colored by the first step at which both links are present.','C 的列表给出三个步骤下的共同联系人数。每个点表示一位共同联系人，颜色对应两条联系首次同时出现的步骤。')+'</p></section>'+
 sourceChart(r)+footer()+'</div>';
 const host=$('connections'),first=contactStages(focus,r,roster),motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const play=$('bridgePlay'),steps=$('bridgeSteps'),list=$('bridgeNames'),find=$('bridgeFind'),detail=$('witness'),box=$('sources');
 let timer,stage=2,selected=null,all=[],query='';
 const playLabel=html=>{play.innerHTML=html;$('sourcePlay').innerHTML=html};
 const stop=()=>{clearTimeout(timer);timer=null;playLabel(ic('play',17)+(stage===2?L('Play from the start','从头播放'):L('Continue','继续播放')))};
 const dotColor=i=>'<i style="background:'+stepColor[i]+'"></i>';
 function witness(t){
   detail.hidden=!t;if(!t)return;
   const namesOf=x=>x.map(i=>'<span class="'+(i===t.id?'middleName':i===focus||i===partner?'endName':'')+'">'+nameOf(i)+'</span>').join(' · ');
   const team=e=>{const people=Array.from(e.team);return r?namesOf(people.slice(0,e.a))+' <strong>→</strong> '+namesOf(people.slice(e.a)):namesOf(people)};
   detail.querySelector('summary').innerHTML=L('Show the teams for ','查看团队记录 · ')+nameOf(t.id);
   detail.querySelector('div').innerHTML='<div>A · B &nbsp; '+team(t.left)+'</div><div>C · B &nbsp; '+team(t.right)+'</div><p>'+L('One team record per link, from the earliest step. ','每条联系展示一条最早步骤中的团队记录。')+(r?L('Arrows point from the cited team to the citing team.','箭头从被引团队指向施引团队。'):'')+'</p>';
 }
 function diagram(t){
   const visible=all.filter(x=>x.start<=stage),w=600,h=240;
   // Points keep their places on the lattice during the playback.
   const rows=Math.max(1,Math.ceil(Math.sqrt(all.length*.84))),columns=Math.ceil(all.length/rows),pitch=Math.min(19,190/rows,250/Math.max(1,columns));
   let lines='',dots='',mark=null;
   visible.forEach((a,j)=>{
     const row=j%rows,col=Math.floor(j/rows),k=Math.min(rows,all.length-col*rows),x=300+(col-(columns-1)/2)*pitch,y=120+(row-(k-1)/2)*pitch;
     const live=a===t,c=stepColor[a.start],rad=live?Math.max(4,pitch*.38):Math.min(6,pitch*.31);
     if(!live&&visible.length<=70)lines+='<path d="M56 120 Q150 '+y+' '+x+' '+y+' T544 120" fill="none" stroke="'+c+'" opacity=".12"/>';
     dots+='<circle class="bridgePoint" data-mid="'+a.id+'" style="--delay:'+Math.min(j*13,350)+'ms" cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="'+c+'" '+(live?'stroke="#fff" stroke-width="2"':'')+'><title>'+nameOf(a.id)+'</title></circle>';
     if(live)mark=[x,y,c];
   });
   let highlight='';
   if(mark){
     const [x,y,c]=mark,arrow=r?' marker-end="url(#tipArrow)"':'';
     for(const end of [56,544]){
       const sign=end<300?1:-1,from=end+20*sign,to=x-10*sign,path=r===2?'M'+to+' '+y+' L'+from+' 120':'M'+from+' 120 L'+to+' '+y;
       highlight+='<path d="'+path+'" stroke="#f4fbff" stroke-width="1.7"'+arrow+'/><path class="movingLink" d="'+path+'" stroke="'+c+'" stroke-width="3"/>';
     }
   }
   const node=(x,s)=>'<circle cx="'+x+'" cy="120" r="19" fill="#1f3853" stroke="#b2e5ff"/><text x="'+x+'" y="126" fill="white" font-size="18" text-anchor="middle">'+s+'</text>';
   const blank='<text x="300" y="125" font-size="17" fill="#96abc4" text-anchor="middle">'+L('No shared contact at this step','这一步还没有共同联系人')+'</text>';
   $('bridgeDiagram').innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+direction+'"><defs><marker id="tipArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="white"/></marker></defs>'+lines+highlight+node(56,'A')+node(544,'C')+(visible.length?dots:blank)+'</svg>'+
     '<div class="bridgeIdentity">'+(t?'<span style="color:'+stepColor[t.start]+'">B &nbsp; '+nameOf(t.id)+'</span><small>'+(t.outside?L('Outside the selection','名单外'):L('In the selection','名单内'))+'</small>':'&nbsp;')+'</div>';
   $('bridgeTotal').textContent=fmt(visible.length)+' / '+fmt(all.length);
   $('bridgeLegend').innerHTML=[L('Small network','小网络'),L('All authors','全库作者'),L('All team sizes','全部团队规模')].map((s,j)=>'<span style="color:'+stepColor[j]+'">'+dotColor(j)+s+'</span>').join('');
   witness(t);
 }
 function show(restart){
   const eligible=all.filter(x=>x.start<=stage&&(!query||matchesAuthor(x.id,query)));
   if(restart||!eligible.includes(selected))selected=eligible.find(x=>x.start===stage)||eligible.find(x=>x.start===1)||eligible[0];
   list.innerHTML=eligible.map(t=>'<button data-mid="'+t.id+'" aria-pressed="'+(t===selected)+'">'+dotColor(t.start)+nameOf(t.id)+'</button>').join('')||'<span>'+L('No matching contacts at this step.','这一步没有匹配的联系人。')+'</span>';
   list.scrollTop=0;
   const hit=list.querySelector('[aria-pressed=true]');if(hit)list.scrollTop=hit.offsetTop-40;
   diagram(selected);
 }
 function update(s){
   stage=s;box.dataset.step=s;
   for(const b of box.querySelectorAll('button[data-step]'))b.setAttribute('aria-pressed',+b.dataset.step===s);
   const n=table.get(partner),gain=n[s]-(s?n[s-1]:0),outside=all.filter(t=>t.start===s&&t.outside).length;
   steps.innerHTML=stageNames.map((label,j)=>'<button style="--accent:'+stepColor[j]+'" data-stage="'+j+'" aria-pressed="'+(j===s)+'"><b>'+fmt(n[j])+'</b><span>'+label+'</span></button>').join('');
   $('bridgeReadout').textContent=!s?L('Only teams whose members all belong to the selection count.','只计算全部成员都在名单内的团队。'):
     !gain?L('This step adds no shared contact.','这一步没有新增共同联系人。'):
     (s===1?L('The teams of all 30,045 authors with the same limits reveal ','在相同人数上限下加入全库 30,045 位作者的团队，新增 '):L('Larger teams reveal ','加入更大的团队，新增 '))+
     L(fmt(gain)+' more shared '+(gain===1?'contact':'contacts')+', '+fmt(outside)+' of them outside the selection.',fmt(gain)+' 位共同联系人，其中 '+fmt(outside)+' 位在名单之外。');
   show(true);
 }
 function load(){
   query=find.value='';
   const second=contactStages(partner,r,roster),expected=table.get(partner);
   all=[...first].flatMap(([id,left])=>{const right=second.get(id);return right?[{id,left,right,start:Math.max(left.stage,right.stage),outside:!roster.has(id)}]:[]})
     .sort((u,v)=>u.start-v.start||Number(v.outside)-Number(u.outside)||u.left.team.length+u.right.team.length-v.left.team.length-v.right.team.length||u.id-v.id);
   if(expected.some((v,s)=>v!==all.filter(t=>t.start<=s).length))throw Error('Contact counts differ from the team data');
   update(2);stop();
 }
 function tick(){
   if(!host.isConnected||document.hidden){stop();return}
   update(stage===2?0:stage+1);
   if(stage===2){stop();return}
   playLabel(ic('pause',17)+L('Pause','暂停'));timer=setTimeout(tick,2900);
 }
 function launch(){stop();host.scrollIntoView({behavior:motion?'instant':'smooth',block:'start'});query=find.value='';stage=2;tick()}
 const change=id=>{view.id=id;view.partner=null;sharedPage();syncUrl()};
 play.onclick=()=>{if(timer)stop();else if(stage===2)launch();else tick()};
 $('sourcePlay').onclick=()=>{if(timer){stop();return}if(stage===2)query=find.value='';tick()};
 box.querySelector('.sourceSteps').onclick=e=>{const b=e.target.closest('button[data-step]');if(b){update(+b.dataset.step);stop()}};
 steps.onclick=e=>{const b=e.target.closest('[data-stage]');if(b){update(+b.dataset.stage);stop()}};
 $('bridgePeer').onchange=e=>{partner=view.partner=+e.target.value;syncUrl();load()};
 $('sharedPerson').onchange=e=>{change(+e.target.value);$('sharedPerson').focus({preventScroll:true})};
 $('searchShared').onclick=()=>search(true);
 find.oninput=()=>{stop();query=norm(find.value);show(true)};
 host.onclick=e=>{
   const b=e.target.closest('[data-mid]');if(!b)return;
   stop();const id=+b.dataset.mid;
   if(!list.querySelector('[data-mid="'+id+'"]')){find.value=query='';show(false)}
   selected=all.find(a=>a.id===id);
   list.querySelectorAll('button').forEach(v=>v.setAttribute('aria-pressed',String(+v.dataset.mid===id)));
   const hit=list.querySelector('[aria-pressed=true]');if(hit&&hit!==b)list.scrollTop=hit.offsetTop-45;
   diagram(selected);
 };
 load();dispose=stop;
 if(location.hash.includes('section=sources')&&!view.play)box.scrollIntoView({block:'center'});
 if(view.play){view.play=false;syncUrl();requestAnimationFrame(()=>{if(host.isConnected)launch()})}
}

// Relative losses of separate fits to the training part of each split.
const duration=s=>s<90?s.toFixed(0)+L(' s',' 秒'):(s/60).toFixed(1)+L(' min',' 分钟');
function lossRows(rows,axis){
 const values=rows.flatMap(t=>t.splits),lo=Math.floor((Math.min(...values)-.8)/5)*5,hi=Math.max(100,Math.ceil((Math.max(...values)+.3)/5)*5)+(axis?1:0),at=v=>(100*(v-lo)/(hi-lo)).toFixed(2)+'%';
 const ticks=[];for(let v=lo;v<=hi;v+=5)ticks.push(v);
 const grid=ticks.map(v=>'<s class="'+(v===100?'base':'')+'" style="left:'+at(v)+'"></s>').join('');
 return '<div class="lossChart">'+rows.map(t=>'<div class="lossRow" style="--c:'+t.color+'"><div class="lossName"><b>'+t.name+'</b>'+(t.note?'<small>'+t.note+'</small>':'')+'</div><div class="lossTrack" aria-hidden="true">'+grid+
   t.splits.map(v=>'<i style="left:'+at(v)+'"></i>').join('')+'<em style="left:'+at(t.mean)+'"></em></div><div class="lossValue"><b>'+t.mean.toFixed(1)+'%</b>'+(t.time?'<small>'+t.time+'</small>':'')+'</div></div>').join('')+
   '<div class="lossRow lossAxis" aria-hidden="true"><div></div><div class="lossTrack">'+ticks.map(v=>'<span style="left:'+at(v)+'">'+v+'</span>').join('')+'</div><div></div></div></div>';
}
function validationPanel(){
 const d=window.CSCNValidation,name=m=>({scale:'SCALE',orderwise:L('Order-by-order sampling','逐阶抽样'),uniform:L('Uniform sampling','均匀抽样'),degree:L('No positions','无潜在位置')})[m];
 const color={scale:'#6ee6d1',orderwise:'#b4acff',uniform:'#ffb581',degree:'#9fb0c8'},rows=d.coauthor.map(t=>({...t,name:name(t.method),note:t.gamma?'γ = '+t.gamma:'',time:t.seconds?duration(t.seconds):'',color:color[t.method]}));
 const scale=d.coauthor.find(t=>t.method==='scale'),rest=d.coauthor.filter(t=>t!==scale),best=rest.every(t=>t.mean>scale.mean&&t.splits.every((v,i)=>v>scale.splits[i])&&t.orders.every((v,i)=>v>scale.orders[i]));
 const slowest=scale.seconds&&rest.every(t=>!t.seconds||t.seconds<scale.seconds),uniform=d.citation.find(t=>t.method==='uniform'),cited=d.citation.find(t=>t.method==='scale'),worse=rest.find(t=>t.method==='uniform'&&t.gamma===16&&t.mean>100),tr=d.training,tie=uniform&&cited&&uniform.mean===cited.mean;
 const training=tr&&lossRows([L('Small network','小网络'),L('All authors','全库作者'),L('All team sizes','全部团队规模')].map((v,i)=>({name:v,note:[L('teams of 2–4 among the 400','400 人内的 2–4 人团队'),L('all teams of 2–4','全部 2–4 人团队'),L('all teams of 2–10','全部 2–10 人团队')][i],color:stepColor[i],...tr.small[i]})));
 const table='<div class="valScroll" tabindex="0" role="region" aria-label="'+L('Relative loss by split and order','各划分与各阶数的相对损失')+'"><table><thead><tr><th scope="col">'+L('Method','方法')+'</th>'+[1,2,3,4,5].map(i=>'<th scope="col">'+L('Split ','划分 ')+i+'</th>').join('')+[2,3,4,'5–10'].map(i=>'<th scope="col">'+L('Order ','阶数 ')+i+'</th>').join('')+'</tr></thead><tbody>'+
  rows.map(t=>'<tr><th scope="row">'+t.name+(t.note?' · '+t.note:'')+'</th>'+[...t.splits,...t.orders].map(v=>'<td>'+v.toFixed(1)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 return '<section id="validation"><div class="eyebrow">'+L('Supplement E · Held-out data','补充材料 E · 留出数据')+'</div><h2>'+L('Held-out comparison','留出比较')+'</h2>'+
 '<p>'+L('Each of five splits holds out a random tenth of the possible hyperedges, whether present or absent. Every method is fitted to the rest. The relative loss is the negative log likelihood of the held-out possible hyperedges, as a percentage of its value under one constant probability per order. Smaller is better.','五次划分各随机留出十分之一的可能超边，不论是否出现。每种方法用其余部分拟合。相对损失是留出的可能超边的负对数似然，以每阶一个常数概率时的取值为 100%。数值越小越好。')+'</p>'+
 '<div class="lossPanel"><h3>'+L('Coauthorship · relative loss','合作网络 · 相对损失')+'</h3>'+lossRows(rows,true)+
 '<p>'+L('Large marks combine the five splits, and small marks show each split'+(scale.seconds?'. The times are mean fitting times':'')+'. SCALE sums over all possible teams. The sampling methods keep the present teams and draw absent teams, with γ expected draws per present team.','大点为五次划分合计的结果，小点为各次划分'+(scale.seconds?'，时间为平均拟合时间':'')+'。SCALE 对全部可能团队求和。两种抽样方法保留出现的团队，并抽取未出现的团队，γ 为每个出现团队的期望抽取数。')+'</p></div>'+
 '<p>'+(best?L('SCALE had the smallest loss in every split and at every order. ','SCALE 在每次划分和每个阶数上的损失都最小。'):'')+(slowest?L('It was also the slowest method here, because few teams are present and a sampled likelihood has few terms. ','SCALE 在这里也最慢，因为出现的团队很少，抽样似然的项数也很少。'):'')+(worse?L('With γ = 16, uniform sampling was worse than constant probabilities. ','γ = 16 时，均匀抽样的损失高于常数概率。'):'')+'</p>'+
 (uniform&&cited?'<p>'+L((tie?'For citations, SCALE and uniform sampling both had a relative loss of '+cited.mean.toFixed(2)+'%.':'For citations, SCALE had a relative loss of '+cited.mean.toFixed(2)+'% and uniform sampling '+uniform.mean.toFixed(2)+'%.')+' The tensor model has no degree parameters and cannot describe how unevenly authors are cited. The atlas uses the citation fit only to describe communities.',(tie?'引用网络中，SCALE 与均匀抽样的相对损失均为 '+cited.mean.toFixed(2)+'%。':'引用网络中，SCALE 的相对损失为 '+cited.mean.toFixed(2)+'%，均匀抽样为 '+uniform.mean.toFixed(2)+'%。')+'张量模型没有度参数，无法描述作者被引次数的悬殊差异。图谱只用引用网络的拟合来描述社区。')+'</p>':'')+
 (tr?'<div class="lossPanel"><h3>'+L('One model, three training sets','同一模型，三种训练数据')+'</h3>'+training+'<p>'+L('SCALE fits scored on the same held-out teams of two to four among the 400 selected authors, on average '+tr.test+' per split.','三个 SCALE 拟合在同一批留出团队上比较，即 400 位入选作者之间的二至四人团队，平均每次划分 '+tr.test+' 个。')+'</p></div>'+
 '<p>'+L('For held-out pairs in the whole registry, a fit to the pairs alone had a relative loss of '+tr.pairs[0].toFixed(1)+'%, compared with '+tr.pairs[1].toFixed(1)+'% after adding teams of three and four and '+tr.pairs[2].toFixed(1)+'% with teams of up to ten. For citations among the 256 selected authors, the fit to the small network did better, with '+tr.citation[0].toFixed(1)+'% against '+tr.citation[1].toFixed(1)+'% with all authors and '+tr.citation[2].toFixed(1)+'% with all team sizes.','在全库的留出双人团队上，只用双人团队拟合的相对损失为 '+tr.pairs[0].toFixed(1)+'%，加入三人和四人团队后为 '+tr.pairs[1].toFixed(1)+'%，加入至多十人的团队后为 '+tr.pairs[2].toFixed(1)+'%。对 256 位入选作者之间的引用，小网络的拟合更好，相对损失为 '+tr.citation[0].toFixed(1)+'%，全库作者为 '+tr.citation[1].toFixed(1)+'%，全部团队规模为 '+tr.citation[2].toFixed(1)+'%。')+'</p>':'')+
 '<details id="lossDetails"><summary>'+L('Splits and orders','各划分与各阶数')+'</summary><p>'+L('Relative loss for coauthorship in percent. Each split holds out '+fmt(d.held[0])+' to '+fmt(d.held[1])+' teams.','合作网络的相对损失（%）。每次划分留出 '+fmt(d.held[0])+' 至 '+fmt(d.held[1])+' 个出现的团队。')+'</p>'+table+'</details></section>';
}
