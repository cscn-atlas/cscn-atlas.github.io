'use strict';
const homepage='https://zgj19stat.github.io/'+(zh?'cn/':'');
const source='https://github.com/zgj19stat/FOLD/tree/2c71e264ca75b8ed959039b5f687b05bf357871c/data';
function shareButton(){return '<button data-share class="secondary">'+ic('link',17)+L('Copy view link','复制视图链接')+'</button>'}
function footer(){return '<footer><div><b>CSCN Atlas</b> · '+L('Cross-Statistics Citation Network (CSCN V2)','跨统计学引用网络（CSCN V2）')+' · 2005–2024</div><div><a href="'+source+'">'+L('Original corpus','原始语料')+ic('external',14)+'</a><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a><a href="'+homepage+'">'+'Guojun Zhu'+ic('external',14)+'</a></div></footer>'}
// A contact can first appear at several incomparable team-size pairs.
// Keep the linked edges for a single focal author so every threshold is exact.
let citationLayers=null;
function layers(){
 if(!citationLayers) citationLayers=encodedCitations.map(([a,b,n,block])=>{
   const bytes=Uint8Array.from(atob(block),c=>c.charCodeAt(0));
   const data=new DataView(bytes.buffer),nodes=new Uint16Array(n*(a+b));
   if(nodes.length*2!==bytes.length)throw Error('Invalid edge payload');
   for(let j=0;j<nodes.length;j++)nodes[j]=data.getUint16(2*j,true);
   return [a,b,nodes]
 });
 return citationLayers
}
function links(id,r){
 if(!r)return teams.filter(v=>v.includes(id)).map(v=>[v.length,0,v.filter(i=>i!==id)]);
 const all=[];
 for(const [a,b,v] of layers()){
  const len=a+b;
  for(let i=0;i<v.length;i+=len){
    for(let j=r===1?0:a;j<(r===1?a:len);j++)if(v[i+j]===id){
      all.push([a,b,v.subarray(i+(r===1?a:0),i+(r===1?len:a))]);break
    }
  }
 }
 return all
}
function contacts(edges,first,second){
 const tally=new Map();let count=0;
 for(const [a,b,v] of edges)if(a<=first&&b<=second){
    count++;
    for(const i of v)tally.set(i,(tally.get(i)||0)+1)
 }
 return {count,tally}
}
function compare(){
 const {r,id}=view,other=r?3-r:0,v=info(id,r),edges=links(id,r);
 const all=contacts(edges,10,5);
 if(all.count!==(v?.[3]||0)||all.tally.size!==(v?.[4]||0))throw Error('Team count mismatch');
 const select=(i,j=r)=>addr('compare',{author:P[i][1],r:'ZUV'[j],n:view.n,a:view.a,b:view.b});
 const knob=(k,title,min,max)=>'<label class="lensControl"><span>'+title+' <b id="val'+k+'">'+view[k]+'</b></span><input aria-label="'+title+'" type="range" data-limit="'+k+'" min="'+min+'" max="'+max+'" value="'+view[k]+'"></label>';
 const tips=L('Select a point to follow a contact. The coordinates stay fixed as you change the limits.','点选散点可继续追踪联系人。调整人数上限时，坐标保持不变。');
 const modes=[0,1,2].map(j=>'<a class="'+(j===r?'chosen':'')+'" href="'+select(id,j)+'">'+role(j)+'</a>').join('');
 $('main').innerHTML='<div class="content comparePage"><div class="topline"><div><div class="eyebrow">CSCN V2 · '+L('Team size','团队规模')+'</div><h1>'+L('Which contacts disappear?','哪些联系会消失？')+'</h1></div>'+shareButton()+'</div>'+
 '<div class="controlRow"><div class="seg">'+modes+'</div><div class="chips">'+featured.slice(0,5).map((i,j)=>'<a class="chip '+(i===id?'picked':'')+'" href="'+select(i,j>2?1:0)+'">'+nameOf(i)+'</a>').join('')+'</div><button class="secondary" id="findPeer">'+ic('search',16)+L('Find','查找')+'</button></div>'+
 '<section class="comparePanel"><div class="compareHead"><div><h2>'+nameOf(id)+'</h2><div class="line">'+(v?dot(r,v[2])+topic(r,v[2]):L('No linked teams in this role','此角色无团队记录'))+'</div></div><div class="metrics" id="contrast" aria-live="polite"></div></div>'+
 '<div class="knobs">'+(r?knob('a',L('Cited limit','被引上限'),1,5)+knob('b',L('Citing limit','施引上限'),1,5):knob('n',L('Maximum team size','最大团队人数'),2,10))+
 '<button class="secondary" id="sweep">'+ic('play',14)+L('Play','播放')+'</button></div>'+
 '<div class="paired">'+[0,1].map(j=>'<figure><div class="between"><h3 id="limit'+j+'"></h3><b id="sum'+j+'"></b></div><canvas id="paired'+j+'" aria-label="'+roleN(r)+'"></canvas></figure>').join('')+'</div>'+
 '<div class="compareFoot"><div class="line">'+dotLegend('#73ebd6',L('Within the limit','上限内'))+dotLegend('#ffb284',L('Larger teams only','仅见于更大团队'))+'</div><a class="chip" href="'+addr(r?'citations':'map',{r:'ZUV'[r],author:P[id][1],view:'space'})+'">'+role(r)+' '+ic('arrow',15)+'</a></div></section>'+
 '<p class="explanation">'+(r?L('Both plots show '+(r===1?'the authors who cite this researcher, in the citing role.':'the authors this researcher cites, in the cited role.')+' Rows are communities, and the horizontal position is the first fitted coordinate.',(r===1?'两图均展示引用这位研究者的人及其施引角色。':'两图均展示这位研究者引用的人及其被引角色。')+'每行一个社区，横坐标为第一拟合坐标。'):L('The star marks the selected author. Lines connect that author to distinct collaborators.','星号标出所选作者，连线指向不同的合作者。'))+' '+tips+'</p>'+
 '<div class="neighbors"><div><h3>'+L('Within the limit','上限内')+'</h3><div id="kept" class="peerList"></div></div><div><h3>'+L('Added with larger teams','扩大上限后新增')+'</h3><div id="added" class="peerList"></div></div></div>'+footer()+'</div>';
 $('findPeer').onclick=search;
 const cv=[$('paired0'),$('paired1')];
 const ids=Array.from(all.tally.keys());
 const strip=other>0,rows=G[other].length;
 const limit=Math.max(.8,...ids.concat(!r&&v?[id]:[]).map(i=>Math.max(Math.abs(info(i,other)[0]),Math.abs(info(i,other)[1]))));
 let hovered=null,sets,kept,frame,spots=[[],[]],animation=0;
 function dotLegend(c,s){return '<span><i class="dot" style="--c:'+c+'"></i>'+s+'</span>'}
 function paint(){
  cv.forEach((el,j)=>{
    const w=el.clientWidth,h=el.clientHeight,p=Math.min(devicePixelRatio||1,2);
    if(!w||!h)return;
    el.width=w*p;el.height=h*p;
    const ctx=el.getContext('2d');ctx.scale(p,p);
    const x=w/2,y=h/2,z=(Math.min(x,y)-17)/limit;
    const left=34,rowH=(h-26)/rows,xz=(w-left-14)/(2*limit);
    const xy=strip?i=>[left+(info(i,other)[0]+limit)*xz,6+(rowOf(i,other)+.5+spread(i))*rowH]:i=>[x+z*info(i,other)[0],y-z*info(i,other)[1]];
    ctx.strokeStyle='#2a415b';ctx.lineWidth=.8;ctx.font='11px system-ui';
    if(strip){
      for(let k=0;k<rows;k++){
        if(k%2)continue;ctx.fillStyle='#14253c88';ctx.fillRect(0,6+k*rowH,w,rowH)
      }
      for(let k=0;k<rows;k++){ctx.fillStyle=cols(other,k+1);ctx.fillText(k+1<rows?'ZUV'[other]+(k+1):L('Other','其他'),4,6+(k+.5)*rowH+4)}
      ctx.fillStyle='#91a5bf';
      for(let v=-Math.floor(limit);v<=limit;v++){const u=left+(v+limit)*xz;ctx.beginPath();ctx.moveTo(u,6);ctx.lineTo(u,h-20);ctx.stroke();ctx.fillText(v,u-3,h-6)}
    }else{
      for(const rad of [.5,1]){ctx.beginPath();ctx.arc(x,y,z*limit*rad,0,Math.PI*2);ctx.stroke()}
      ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(w-8,y);ctx.moveTo(x,8);ctx.lineTo(x,h-8);ctx.stroke();
      ctx.fillStyle='#91a5bf';ctx.fillText('0',x+4,y+13);ctx.fillText('±'+limit.toFixed(2),8,h-7);
    }
    spots[j]=[];
    if(!r&&v){
      const [u,t]=xy(id);
      for(const i of sets[j]){
        const [a,b]=xy(i);ctx.beginPath();ctx.moveTo(u,t);ctx.lineTo(a,b);
        ctx.strokeStyle=kept.tally.has(i)?'#67f9dc55':'#ffb28430';ctx.stroke()
      }
    }
    for(const i of sets[j]){
      const [a,b]=xy(i),yes=kept.tally.has(i);
      ctx.fillStyle=yes?'#74edda':'#ffac78';ctx.globalAlpha=ids.length>400?.52:.94;
      ctx.beginPath();ctx.arc(a,b,ids.length>400?2.2:3.6,0,Math.PI*2);ctx.fill();
      spots[j].push([i,a,b])
    }
    ctx.globalAlpha=1;
    if(!r&&v){
      const [u,t]=xy(id);ctx.fillStyle='#fff';ctx.beginPath();
      for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,d=k%2?4.7:10;ctx.lineTo(u+d*Math.cos(a),t+d*Math.sin(a))}ctx.closePath();ctx.fill()
    }
    if(hovered!=null&&sets[j].includes(hovered)){
      const [u,t]=xy(hovered);ctx.strokeStyle='white';ctx.lineWidth=1.6;
      ctx.beginPath();ctx.arc(u,t,7,0,Math.PI*2);ctx.stroke()
    }
    if(!sets[j].length){ctx.fillStyle='#c0d2ea';ctx.textAlign='center';ctx.font='14px system-ui';ctx.fillText(L('No contacts','暂无联系'),x,22);ctx.textAlign='left'}
  })
 }
 function request(){cancelAnimationFrame(frame);frame=requestAnimationFrame(paint)}
 function peopleList(name,indices,tally){
    indices.sort((i,j)=>tally.get(j)-tally.get(i)||info(j,other)[4]-info(i,other)[4]||i-j);
    $(name).innerHTML=indices.length?'':'<p class="note">'+L('None at this setting','当前设置下没有记录')+'</p>';
    let n=0;
    function append(){
      $(name+'More')?.remove();
      const part=indices.slice(n,n+10);n+=part.length;
      $(name).insertAdjacentHTML('beforeend',part.map(i=>personLink(i,other,tally.get(i)+' '+L(r?'hyperedges':'teams',r?'条超边':'个团队'))).join('')+
        (n<indices.length?'<button id="'+name+'More" class="tour">'+L('Show more','显示更多')+'</button>':''));
      if($(name+'More'))$(name+'More').onclick=append
    }
    append()
 }
 function update(){
  kept=contacts(edges,r?view.a:view.n,r?view.b:0);
  sets=[Array.from(kept.tally.keys()),ids];
  const lost=ids.filter(i=>!kept.tally.has(i));
  $('contrast').innerHTML=measure(fmt(kept.count)+' / '+fmt(all.count),L(r?'Hyperedges':'Teams',r?'超边':'团队'))+measure(fmt(kept.tally.size)+' / '+fmt(ids.length),roleN(r))+measure('+'+fmt(lost.length),L('Additional contacts','新增联系人'));
  $('limit0').textContent=L('Limit ','人数上限 ')+(r?view.a+' × '+view.b:view.n);
  $('limit1').textContent=L('Full ','完整 ')+(r?'5 × 5':'2–10');
  sets.forEach((a,j)=>$('sum'+j).textContent=fmt(a.length));
  $$('[data-limit]').forEach(e=>{e.value=view[e.dataset.limit];$('val'+e.dataset.limit).textContent=e.value});
  peopleList('kept',Array.from(kept.tally.keys()),kept.tally);peopleList('added',lost,all.tally);
  hovered=null;request()
 }
 function stop(){clearInterval(animation);animation=0;$('sweep').innerHTML=ic('play',14)+L('Play','播放')}
 $('sweep').onclick=()=>{
   if(animation){stop();return}
   let step=r?1:2;
   function next(){if(r)view.a=view.b=step;else view.n=step;update();syncUrl();if(step++===(r?5:10))stop()}
   $('sweep').textContent=L('Pause','暂停');animation=setInterval(next,900);next()
 };
 $$('[data-limit]').forEach(el=>el.oninput=()=>{stop();view[el.dataset.limit]=+el.value;update();syncUrl()});
 cv.forEach((el,j)=>{
   const hit=e=>{
     const rect=el.getBoundingClientRect();let best=11,ans=null;
     for(const [i,a,b] of spots[j]){
       const d=Math.hypot(e.clientX-rect.left-a,e.clientY-rect.top-b);
       if(d<best){best=d;ans=i}
     }
     return ans
   };
   el.onpointermove=e=>{hovered=hit(e);request();showTip(e,hovered==null?'':'<b>'+nameOf(hovered)+'</b><span>'+topic(other,info(hovered,other)[2])+'</span>')};
   el.onpointerleave=()=>{hovered=null;showTip();request()};
   el.onclick=e=>{const i=hit(e);if(i!=null)selectAuthor(i,other)}
 });
 const ob=new ResizeObserver(request);cv.forEach(el=>ob.observe(el));update();
 dispose=()=>{stop();ob.disconnect();cancelAnimationFrame(frame)}
}

function findings(){
 const {n,a,b}=view;
 const loss=G[0].slice(1).map(g=>[g,(100*g[2]/g[1]).toFixed(0)+'%']).sort((a,b)=>a[0][2]/a[0][1]-b[0][2]/b[0][1]),least=loss[0],most=loss.at(-1),SH=window.CSCN.shared,[x1,x2]=SH.Z.example.map(nameOf),[,n1,n2]=SH.Z.counts;
 const ct=caps.find(v=>v[0]===a&&v[1]===b),line=(label,v,m,c,t)=>'<div class="bar"><div class="between"><span>'+label+'</span><b>'+t+'</b></div><div><i style="width:'+100*v/m+'%;background:'+c+'"></i></div></div>';
 const opt=(key,v)=>'<div class="seg">'+[1,2,3,4,5].map(i=>'<button data-set="'+key+'" data-value="'+i+'" class="'+(i===v?'chosen':'')+'">'+i+'</button>').join('')+'</div>';
 const block=(i,h,d,v)=>'<section class="finding"><div><div class="eyebrow">0'+i+' / 03</div><h2>'+h+'</h2><p>'+d+'</p></div><div class="experiment">'+v+'</div></section>';
 $('main').innerHTML='<div class="content"><div class="topline"><div><div class="eyebrow">CSCN · 2005–2024</div><h1>'+L('What changes with scale?','网络规模如何改变研究发现？')+'</h1></div>'+shareButton()+'</div>'+
 block(1,L('Who disappears from a two-author network?','如果只看双人团队，谁会消失？'),L('Keeping only two-author teams removes 15,307 active coauthors. The loss ranges from '+least[1]+' in the '+least[0][0].toLowerCase()+' community to '+most[1]+' in the '+most[0][0].toLowerCase()+' community. Move the slider to bring larger teams back.','只保留双人合作时，15,307 位活跃作者会消失。'+least[0][7]+'社区损失 '+least[1]+'，'+most[0][7]+'社区损失 '+most[1]+'。拖动滑杆，逐步加入更大的团队。'),
 '<label class="between" for="order">'+L('Maximum team size','最大团队人数')+'<b id="orderN">'+n+'</b></label><input type="range" id="order" min="2" max="10" value="'+n+'"><div class="between ticks"><span>2</span><span>10</span></div><div id="orderBars"></div>')+
 block(2,L('A ranking that reverses','一项发生反转的排名'),L('Hui Zou and Trevor Hastie coauthored the elastic net paper. Change the maximum number of authors allowed on each side of a citation. With both limits at five, 647 authors cite Hastie only through the elastic net paper.','Hui Zou 和 Trevor Hastie 共同发表了弹性网论文。改变引用两端的人数上限，看看两人的不同引用作者数。两端均为五人时，647 位作者仅通过弹性网论文引用 Hastie。'),
 '<div class="capRow"><label>'+L('Cited team limit','被引团队上限')+opt('a',a)+'</label><label>'+L('Citing team limit','施引团队上限')+opt('b',b)+'</label></div><div class="tablehead">'+L('Distinct citing authors','不同引用作者数')+'</div>'+line('Trevor Hastie',ct[2],Math.max(...caps.flatMap(row=>row.slice(2))),'#6ee6d1',fmt(ct[2]))+line('Hui Zou',ct[3],Math.max(...caps.flatMap(row=>row.slice(2))),'#ffb581',fmt(ct[3]))+'<p>'+L((ct[2]>ct[3]?'Hastie':'Zou')+' leads by '+Math.abs(ct[2]-ct[3])+' authors.',(ct[2]>ct[3]?'Hastie':'Zou')+' 领先 '+Math.abs(ct[2]-ct[3])+' 人。')+'</p>')+
 block(3,L('A link through someone else','通过他人建立的联系'),L(x1+' and '+x2+' never appeared on a common team and share no coauthor among the 400 authors with the most teams of two to four. With all authors in the registry and the same team sizes, they share '+n1+' coauthors. Larger teams raise the number to '+n2+'.',x1+' 和 '+x2+' 没有出现在同一个团队中。在二至四人团队数最多的 400 位作者内，两人没有共同合作者。团队人数上限不变，加入全库作者后，两人有 '+n1+' 位共同合作者。加入更大的团队后有 '+n2+' 位。'),
 '<div class="eyebrow">'+L('Pairs of selected authors with a shared contact','有共同联系人的入选作者配对')+'</div>'+['Z','U','V'].map((k,i)=>'<a class="tour" href="'+exampleLink(i)+'">'+role(i)+'<b>'+SH[k].steps.map(v=>pc(v/SH[k].pairs)).join(' → ')+'</b>'+ic('arrow',16)+'</a>').join('')+'<p>'+L('The three shares use the small network, all authors with the same limits on team size, and all team sizes. Choose a role to play an example.','三个比例依次对应小网络、相同人数上限下的全库作者和全部团队规模。选择角色可播放一个例子。')+'</p>')+footer()+'</div>';
 function bars(){
   const w=orders[view.n-2];$('orderN').textContent=view.n;
   $('orderBars').innerHTML=line(L('Active coauthors','活跃合作者'),w[2],26298,'#6ee6d1',fmt(w[2]))+line(L('Largest connected component','最大连通分量'),w[3],26298,'#a1a2ff',fmt(w[3]))+line(L('Distinct teams','不同合作团队'),orders.slice(0,view.n-1).reduce((s,q)=>s+q[1],0),25718,'#ffb581',fmt(orders.slice(0,view.n-1).reduce((s,q)=>s+q[1],0)))
 }
 bars();$('order').oninput=e=>{view.n=+e.target.value;bars();syncUrl()};
 $$('[data-set]').forEach(el=>el.onclick=()=>{view[el.dataset.set]=+el.dataset.value;syncUrl();findings();document.querySelector('[data-set="'+el.dataset.set+'"][data-value="'+el.dataset.value+'"]').focus({preventScroll:true})});
}

function about(){
 const section=(h,t)=>'<section><h2>'+h+'</h2><p>'+t+'</p></section>',C=window.CSCN,A=C.agreement,shown=[0,1,2].map(r=>G[r].slice(1).reduce((n,g)=>n+g[1],0)),both=flows.flat().reduce((a,b)=>a+b,0),same=flows.reduce((n,row,i)=>n+row[i],0);
 const band=k=>[C.flows22[k-1][k-1],flows[k-1][k-1]],bio=G[1].findIndex(g=>g&&g[5]==='gen'),econ=G[1].findIndex(g=>g&&g[5]==='econ'),[b1,b2]=band(bio),[e1,e2]=band(econ),t=window.CSCNValidation.minutes;
 const moved=A.moved.length,labelled=A.labels[1]/5;
 $('main').innerHTML='<div class="content"><article class="aboutBody"><div class="eyebrow">'+L('Data and methods','数据与方法')+'</div><h1>CSCN Atlas</h1><p class="standfirst">'+L('Explore coauthorship and citations in the Cross-Statistics Citation Network (CSCN V2).','探索跨统计学引用网络（CSCN V2）中的合作和引用关系。')+'</p><a class="jumpVal" href="#about?section=validation">'+L('Held-out comparison','留出比较')+ic('arrow',15)+'</a><div class="metrics">'+measure('30,045',L('Author records','作者记录'))+measure('43,950',L('Papers','论文'))+measure('42',L('Venues','期刊与会议'))+'</div>'+
 section(L('Reading the maps','如何读图'),L('Each dot on the coauthorship map represents an author, and lines connect people who published together. The map shows '+fmt(shown[0])+' authors in '+(G[0].length-1)+' communities, each with at least 2.5% of the active authors. Lines between communities are bundled, and a force-directed layout places the authors within each community. Distances in the map have no fitted scale. The contact counts include collaborators outside the map. The slider filters the present teams and keeps communities and layout fixed. Author profiles use all team sizes. Choose Latent space for the fitted positions of all active authors. For citations, almost all positions lie close to one axis, so the citation views place each community in its own row.','合作地图中每个点代表一位作者，线条连接共同发表过论文的人。地图展示 '+(G[0].length-1)+' 个社区的 '+fmt(shown[0])+' 位作者，每个社区至少含 2.5% 的活跃作者。社区之间的连线经过捆绑，社区内部采用力导向布局。地图上的距离没有拟合尺度。联系人数也包括地图外的合作者。人数滑杆只筛选出现的团队，社区和布局保持固定。作者详情使用全部团队规模。切换到潜在空间可查看所有活跃作者的拟合位置。引用网络的位置几乎都靠近同一条轴，因此引用视图让每个社区占一行。'))+
 section(L('One author, two citation roles','一个作者，两种引用角色'),L('Communities are numbered jointly across the cited role (U) and the citing role (V). A band connects the same people in both roles, and its width counts authors. Of the '+fmt(both)+' authors shown in both roles, '+fmt(same)+' ('+pc(same/both)+') belong to the same community in both. The community totals in the side panel include authors active in only one role.','社区在被引角色（U）和施引角色（V）之间统一编号。色带连接两种角色下的同一批作者，宽度按人数计算。在两侧都展示的 '+fmt(both)+' 位作者中，'+fmt(same)+' 位（'+pc(same/both)+'）在两种角色下属于同一社区。侧栏的社区人数包括只在一种角色下活跃的作者。'))+
 section(L('Who remains visible in small teams?','小团队还能看到哪些作者？'),L('Select a band to compare the same authors under two limits. With at most two authors on each side, '+fmt(b1)+' of the '+fmt(b2)+' authors in both U'+bio+' and V'+bio+' (computational biology) remain active in both roles, against '+fmt(e1)+' of '+fmt(e2)+' in U'+econ+' and V'+econ+' (econometrics). The communities stay fixed.','点击色带，可比较同一批作者在两种人数上限下的活跃情况。两侧各限两人时，同属 U'+bio+' 和 V'+bio+'（计算生物学）的 '+fmt(b2)+' 位作者中有 '+fmt(b1)+' 位仍在两种角色下活跃，同属 U'+econ+' 和 V'+econ+'（计量经济学）的 '+fmt(e2)+' 位中有 '+fmt(e1)+' 位。社区保持不变。')+'<br><br><a href="#citations?r=U&flow='+bio+'-'+bio+'&more=1">U'+bio+' → V'+bio+'</a> · <a href="#citations?r=U&flow='+econ+'-'+econ+'&more=1">U'+econ+' → V'+econ+'</a>')+
 section(L('Which teams count?','保留哪些团队？'),L('Papers from neighboring fields enter through citations to or from statistics papers. Teams include only authors linked in CSCN. Some bylines are incomplete and 4,877 papers have no linked author. In the 16 statistics journals, 22,103 of 28,442 comparable papers have as many linked authors as individual byline entries. We count each distinct team of two to ten once. Knowledge flows from the cited paper to the citing paper. We keep the cited team intact, remove shared authors from the citing team, then require one to five authors on each side. We count each ordered pair of teams once.','其他领域的论文通过与统计学论文的引用关系进入语料。人数按 CSCN 已关联的作者计算，部分署名不完整，4,877 篇论文没有关联作者。16 本统计学期刊中，可逐篇核对的 28,442 篇论文里，有 22,103 篇的关联作者数与个人署名数相同。合作图保留 2 至 10 人的团队并去重。知识从被引论文流向施引论文。被引团队保留全员，只在施引侧移除共同作者，再要求两侧各有 1 至 5 人。每个有序团队对计一次。'))+
 section(L('Models and estimation','模型与估计'),L('For coauthorship we fit an inner-product model with a degree parameter and a two-dimensional position for each author. SCALE maximizes the likelihood over all 1.65 × 10<sup>38</sup> possible teams of two to ten. For citations we fit a tensor model with one two-dimensional position per role. This model has no degree parameters. The 4.16 × 10<sup>40</sup> possible ordered pairs of teams have no product form, so SCALE sums a known part and samples only the difference (difference sampling), with four draws per present pair. Both fits use ridge penalties, and we report the best of three starts. '+(t.C&&t.D?'From the first start, the coauthorship fit took '+t.C.toFixed(1)+' minutes and the citation fit '+t.D.toFixed(1)+' minutes. ':'')+'The positions describe this corpus and do not measure academic influence.','合作网络采用内积模型，每位作者有一个度参数和一个二维位置。SCALE 在全部 1.65 × 10<sup>38</sup> 个可能的二至十人团队上最大化似然。引用网络采用张量模型，每位作者在每种角色下有一个二维位置，没有度参数。4.16 × 10<sup>40</sup> 个可能的有序团队对没有乘积形式，SCALE 对已知部分求和，只抽取差异部分（差异抽样），每个出现的团队对抽取四次。两个拟合均使用岭惩罚，报告三组初值中最好的结果。'+(t.C&&t.D?'以第一组初值计，合作网络的拟合用时 '+t.C.toFixed(1)+' 分钟，引用网络用时 '+t.D.toFixed(1)+' 分钟。':'')+'拟合位置只描述本语料，不衡量学术影响力。'))+
 validationPanel()+
 section(L('Communities','社区'),L('After the fit, every present hyperedge links its members with a weight that increases with the fitted interaction. We run the Leiden algorithm with 60 seeds, keep the links whose endpoints share a community in at least half of the runs, multiply their weights by this share and repeat with 20 seeds until the runs agree or ten rounds have passed. Two such partitions for each of the three starts had adjusted Rand indices of '+A.C.lo.toFixed(2)+' to '+A.C.hi.toFixed(2)+' for coauthorship and '+A.D.lo.toFixed(2)+' to '+A.D.hi.toFixed(2)+' for citations, compared with averages of '+A.C.single.toFixed(2)+' and '+A.D.single.toFixed(2)+' between two single runs. With equal weights for all present hyperedges, the procedure uses no model. The average indices between these partitions and the partitions above were '+A.C.flat.toFixed(2)+' for coauthorship and '+A.D.flat.toFixed(2)+' for citations. For citations, '+A.same[0]+'% of the authors have the same community in both roles without the model and '+A.same[1]+'% to '+A.same[2]+'% with it. The citation communities thus reflect the citations more than the tensor model.','拟合之后，每条出现的超边以随拟合交互项递增的权重连接其成员。我们用 60 个种子运行 Leiden 算法，保留两端在至少一半运行中同属一个社区的连线，将权重乘以这一比例，再用 20 个种子重复，直到各次运行一致或满十轮。对三组初值各做两次，所得划分之间的调整兰德指数在合作网络中为 '+A.C.lo.toFixed(2)+' 至 '+A.C.hi.toFixed(2)+'，在引用网络中为 '+A.D.lo.toFixed(2)+' 至 '+A.D.hi.toFixed(2)+'。两次单独运行之间的平均指数分别为 '+A.C.single.toFixed(2)+' 和 '+A.D.single.toFixed(2)+'。若所有出现的超边权重相等，则整个过程不使用模型。这样得到的划分与上述划分的平均指数在合作网络中为 '+A.C.flat.toFixed(2)+'，在引用网络中为 '+A.D.flat.toFixed(2)+'。引用网络中，不使用模型时有 '+A.same[0]+'% 的作者在两种角色下属于同一社区，使用模型时为 '+A.same[1]+'% 至 '+A.same[2]+'%。引用社区反映的主要是引用本身，而不是张量模型。'))+
 section(L('Hubs and labels','枢纽与标签'),L('For each author we omit each paper in turn and record the smallest number of distinct contacts left. The two authors with the largest numbers in a community and role are its hubs. Ties are resolved by all distinct contacts, then hyperedges, then author ID. Labels come from paper titles, which the fits do not use. We compare 36 subject vocabularies inside and outside each community, excluding papers by the hubs. A subject qualifies if its share of authors inside is at least five percentage points above the share outside and at least 1.4 times as large, and if each hub has at least two matching titles covering at least 10% of the titles. Qualifying subjects are ranked by the excess, times the base-two logarithm of the ratio, times the geometric mean of the two hub shares. When communities in one role share a first choice, all first choices are reserved and each of these communities takes its highest-ranked unused alternative. No subject qualified in U8, which is called mixed themes. When we omitted a fifth of the authors at a time, '+A.labels[0]+' of '+A.labels[1]+' labels stayed the same. When we changed the thresholds one at a time, '+(labelled-moved)+' of the '+labelled+' labels never changed. Those of '+A.moved.slice(0,-1).join(', ')+' and '+A.moved.at(-1)+' changed or were lost at least once.','对每位作者逐篇移除一篇论文，记录最少还剩多少位不同的联系人。每个社区和角色中，这一数值最大的两位作者是枢纽，并列时依次比较全部联系人数、超边数和作者编号。标签来自论文标题，拟合不使用标题。我们用 36 个研究方向的词表比较社区内外，排除枢纽署名的论文。入选方向在社区内的作者覆盖率须比社区外至少高 5 个百分点，且至少为 1.4 倍，每位枢纽至少有两个命中标题，且占其标题的 10% 以上。合格方向按覆盖率差、覆盖率之比的二进对数和两位枢纽命中率的几何平均数三者的乘积排序。同一角色的多个社区首选相同时，先保留所有首选，再由这些社区依次选取得分最高且未占用的备选。U8 没有合格方向，标为混合主题。每次去掉五分之一的作者，'+A.labels[1]+' 个标签中有 '+A.labels[0]+' 个不变。逐一改变各项门槛时，'+labelled+' 个标签中有 '+(labelled-moved)+' 个始终不变，'+A.moved.join('、')+' 的标签至少改变或失去过一次。'))+
 section(L('Data and attribution','来源与许可'),L('Derived from the Cross-Statistics Citation Network by Guojun Zhu, Haofei Wang and Mingyang Ren. This analysis uses a revision of the original corpus with updated paper and author links. The 29 December 2026 snapshot of CSCN V2 contains 30,045 author IDs. Of these, 26,344 also occur in the original corpus. Six retained identifiers have no linked paper. Use IDs within a single release because corrections can change which papers belong to an ID. Identical names carry an identifier suffix. Name disambiguation remains imperfect. All search and chart interaction runs locally in your browser.','原始数据为 Guojun Zhu、Haofei Wang 和 Mingyang Ren 发布的跨统计学引用网络。本次分析使用 2026 年 12 月 29 日冻结的 CSCN V2。30,045 个作者编号中有 26,344 个也出现在原始数据中。保留的编号中有 6 个没有关联论文。署名修订可能改变同一编号对应的论文，请在同一版本内按编号关联。同名条目显示编号后缀。姓名消歧仍可能存在误差。所有搜索和图表交互都在浏览器本地运行。')+'<br><br><a href="https://github.com/cscn-atlas/cscn-atlas.github.io/tree/main/results">'+L('Analysis tables and fitted positions','分析结果与拟合位置')+ic('external',14)+'</a> · <a href="'+source+'">'+L('Original CSCN tables','原始 CSCN 数据表')+ic('external',14)+'</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://doi.org/10.1038/s41598-019-41695-z">'+L('Leiden algorithm','Leiden 算法')+ic('external',14)+'</a>')+
 '</article>'+footer()+'</div>';
 if(location.hash==='#about?section=validation')$('validation').scrollIntoView();
}
function guide(){
 const dlg=$('guide');
 const slides=[
 [L('One author, two views','一位作者，两种规模'),L('Peter Hall has 98 distinct coauthors. A limit of two per team retains 39 of them. Follow these coauthors in the latent space.','Peter Hall 的 98 位合作者中，有 39 位与 Hall 组成过双人团队。看看这些合作者在潜在空间中的位置。'),'compare?author='+P[featured[0]][1],'39 → 98'],
 [L('Teams in computational biology','计算生物学的团队'),L('Only six of the 131 coauthors of Aviv Regev share a two-author team with Regev. Play the sequence to see who joins.','Aviv Regev 的 131 位合作者中，只有 6 位与 Regev 组成过双人团队。播放人数变化，查看新增的合作者。'),'compare?author='+P[featured[1]][1],'6 → 131'],
 [L('One person, two roles','同一位作者的两种角色'),L('Each band connects the same people in their cited and citing roles. Choose a band to see their names.','每条色带连接一批作者在被引和施引两个角色中的分组。点选查看姓名。'),'citations',fmt(flows.flat().reduce((a,b)=>a+b,0))],
 [L('Reverse a ranking','反转两位作者的排名'),L('Compare Hui Zou and Trevor Hastie. Start at two authors per side, then increase only the cited team limit to five.','比较 Hui Zou 和 Trevor Hastie。先把两侧都限制为两人，再仅放宽被引侧到五人。'),'findings?a=2&b=2','2 × 2']
 ];let i=0;
 function update(){
  const [title,body,hash,num]=slides[i];dlg.innerHTML='<div class="guideBox"><div class="between"><div class="eyebrow">'+L('Guided tour','探索导览')+' · '+(i+1)+' / 4</div>'+btn('close','guideX',L('Close','关闭'))+'</div><div class="giant">'+num+'</div><h2>'+title+'</h2><p>'+body+'</p><div class="between"><div class="line">'+btn('back','prev',L('Previous','上一页'))+btn('arrow','next',L('Next','下一页'))+'</div><a class="primary" id="jump" href="#'+hash+'">'+L('Explore this view','进入此视图')+ic('arrow',16)+'</a></div></div>';
  $('guideX').onclick=$('jump').onclick=()=>dlg.close();$('prev').onclick=()=>{i=(i+3)%4;update()};$('next').onclick=()=>{i=(i+1)%4;update()}
 }
 update();dlg.showModal()
}
render();
