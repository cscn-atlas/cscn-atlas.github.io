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
 '<p class="explanation">'+(r?L('Both plots show '+(r===1?'the authors who cite this researcher, in their citing coordinates.':'the authors this researcher cites, in their cited coordinates.'),r===1?'两图均展示引用这位研究者的人，坐标取自施引侧。':'两图均展示这位研究者引用的人，坐标取自被引侧。'):L('The star marks the selected author. Lines connect that author to distinct collaborators.','星号标出所选作者，连线指向不同的合作者。'))+' '+tips+'</p>'+
 '<div class="neighbors"><div><h3>'+L('Within the limit','上限内')+'</h3><div id="kept" class="peerList"></div></div><div><h3>'+L('Added with larger teams','扩大上限后新增')+'</h3><div id="added" class="peerList"></div></div></div>'+footer()+'</div>';
 $('findPeer').onclick=search;
 const cv=[$('paired0'),$('paired1')];
 const ids=Array.from(all.tally.keys());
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
    const xy=i=>[x+z*info(i,other)[0],y-z*info(i,other)[1]];
    ctx.strokeStyle='#2a415b';ctx.lineWidth=.8;
    for(const rad of [.5,1]){ctx.beginPath();ctx.arc(x,y,z*limit*rad,0,Math.PI*2);ctx.stroke()}
    ctx.beginPath();ctx.moveTo(8,y);ctx.lineTo(w-8,y);ctx.moveTo(x,8);ctx.lineTo(x,h-8);ctx.stroke();
    ctx.fillStyle='#91a5bf';ctx.font='11px system-ui';ctx.fillText('0',x+4,y+13);ctx.fillText('±'+limit.toFixed(2),8,h-7);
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
    if(!sets[j].length){ctx.fillStyle='#c0d2ea';ctx.textAlign='center';ctx.font='14px system-ui';ctx.fillText(L('No contacts','暂无联系'),x,22)}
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
      $(name).insertAdjacentHTML('beforeend',part.map(i=>personLink(i,other,tally.get(i)+' '+L(r?'edges':'teams',r?'条引用超边':'个团队'))).join('')+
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
 const ct=caps.find(v=>v[0]===a&&v[1]===b),line=(label,v,m,c,t)=>'<div class="bar"><div class="between"><span>'+label+'</span><b>'+t+'</b></div><div><i style="width:'+100*v/m+'%;background:'+c+'"></i></div></div>';
 const opt=(key,v)=>'<div class="seg">'+[1,2,3,4,5].map(i=>'<button data-set="'+key+'" data-value="'+i+'" class="'+(i===v?'chosen':'')+'">'+i+'</button>').join('')+'</div>';
 const block=(i,h,d,v)=>'<section class="finding"><div><div class="eyebrow">0'+i+' / 03</div><h2>'+h+'</h2><p>'+d+'</p></div><div class="experiment">'+v+'</div></section>';
 $('main').innerHTML='<div class="content"><div class="topline"><div><div class="eyebrow">CSCN · 2005–2024</div><h1>'+L('What changes with scale?','网络规模如何改变研究发现？')+'</h1></div>'+shareButton()+'</div>'+
 block(1,L('Who disappears from a two-author network?','如果只看双人团队，谁会消失？'),L('Keeping only two-author teams removes 15,307 active coauthors. The loss ranges from 43% in the high-dimensional data community to 77% in the computational biology community. Move the slider to bring larger teams back.','只保留双人合作时，15,307 位活跃作者会消失。高维数据组损失约 43%，计算生物学组损失约 77%。拖动滑杆，逐步加入更大的团队。'),
 '<label class="between" for="order">'+L('Maximum team size','最大团队人数')+'<b id="orderN">'+n+'</b></label><input type="range" id="order" min="2" max="10" value="'+n+'"><div class="between ticks"><span>2</span><span>10</span></div><div id="orderBars"></div>')+
 block(2,L('A ranking that reverses','一项发生反转的排名'),L('Hui Zou and Trevor Hastie coauthored the elastic net paper. Change the maximum number of authors allowed on each side of a citation. With both limits at five, 647 authors cite Hastie only through the elastic net paper.','Hui Zou 和 Trevor Hastie 共同发表了弹性网论文。改变引用两端的人数上限，看看两人的不同引用作者数。两端均为五人时，647 位作者仅通过弹性网论文引用 Hastie。'),
 '<div class="capRow"><label>'+L('Cited team limit','被引团队上限')+opt('a',a)+'</label><label>'+L('Citing team limit','施引团队上限')+opt('b',b)+'</label></div><div class="tablehead">'+L('Distinct citing authors','不同引用作者数')+'</div>'+line('Trevor Hastie',ct[2],Math.max(...caps.flatMap(row=>row.slice(2))),'#6ee6d1',fmt(ct[2]))+line('Hui Zou',ct[3],Math.max(...caps.flatMap(row=>row.slice(2))),'#ffb581',fmt(ct[3]))+'<p>'+L((ct[2]>ct[3]?'Hastie':'Zou')+' leads by '+Math.abs(ct[2]-ct[3])+' authors.',(ct[2]>ct[3]?'Hastie':'Zou')+' 领先 '+Math.abs(ct[2]-ct[3])+' 人。')+'</p>')+
 block(3,L('A connection outside the selection','小图之外的共同合作者'),L('Eric J. Tchetgen Tchetgen and Peng Ding have no shared collaborator among the 400. Keep the four-person limit and expand to the registry. Five shared collaborators appear, four outside the selection. Tyler VanderWeele coauthored a two-person paper on mediation with each of them.','Eric J. Tchetgen Tchetgen 和 Peng Ding 在 400 人小图中没有共同合作者。仍限制每篇论文最多四人，扩大到全库后便出现了五位，其中四位在小图之外。Tyler VanderWeele 分别和两人合著过一篇关于中介分析的双人论文。'),
 '<div class="eyebrow">'+L('Mean shared neighbors out of five','五近邻平均重合人数')+'</div>'+['Z','U','V'].map((r,i)=>{const row=window.CSCN.local[r];return '<a class="tour" href="'+exampleLink(i)+'">'+role(i)+' · '+row.people.length+'<b>'+row.avg.toFixed(2)+' / 5</b>'+ic('arrow',16)+'</a>'}).join('')+'<p>'+L('Two random sets of five would share 0.06 names on average for coauthors and 0.11 for cited authors and 0.10 for citing authors. Choose a role to compare the fits.','从其余作者中独立随机抽取两份各含五人的名单，平均重合人数在合作图中为 0.06，被引侧为 0.11，施引侧为 0.10。选择角色可查看同一批作者的两次拟合。')+'</p>')+footer()+'</div>';
 function bars(){
   const w=orders[view.n-2];$('orderN').textContent=view.n;
   $('orderBars').innerHTML=line(L('Active coauthors','活跃合作者'),w[2],26298,'#6ee6d1',fmt(w[2]))+line(L('Largest connected component','最大连通分量'),w[3],26298,'#a1a2ff',fmt(w[3]))+line(L('Distinct teams','不同合作团队'),orders.slice(0,view.n-1).reduce((s,q)=>s+q[1],0),25718,'#ffb581',fmt(orders.slice(0,view.n-1).reduce((s,q)=>s+q[1],0)))
 }
 bars();$('order').oninput=e=>{view.n=+e.target.value;bars();syncUrl()};
 $$('[data-set]').forEach(el=>el.onclick=()=>{view[el.dataset.set]=+el.dataset.value;syncUrl();findings();document.querySelector('[data-set="'+el.dataset.set+'"][data-value="'+el.dataset.value+'"]').focus({preventScroll:true})});
}

function about(){
 const section=(h,t)=>'<section><h2>'+h+'</h2><p>'+t+'</p></section>';
 $('main').innerHTML='<div class="content"><article class="aboutBody"><div class="eyebrow">'+L('Data and methods','数据与方法')+'</div><h1>CSCN Atlas</h1><p class="standfirst">'+L('Explore coauthorship and citations in the Cross-Statistics Citation Network (CSCN V2).','探索跨统计学引用网络（CSCN V2）中的合作和引用关系。')+'</p><a class="jumpVal" href="#about?section=validation">'+L("Predictive validation","留出验证")+ic("arrow",15)+'</a><div class="metrics">'+measure('30,045',L('Author records','作者记录'))+measure('43,950',L('Papers','论文'))+measure('42',L('Venues','期刊与会议'))+'</div>'+
 section(L('Reading the maps','如何读图'),L('Each dot on the coauthorship map represents an author. Lines connect people who published together. We bundle lines between groups and use a force layout within each group. The map shows 22,020 authors in the twelve largest groups. Peer counts include collaborators outside the map. Play the team-size sequence to add larger teams to the same fixed layout. The slider filters observed links and keeps the full-fit groups fixed. Author profiles always use all team sizes. Choose Latent space to see all active authors in the two fitted dimensions. A position near the edge does not measure academic influence.','合作地图中每个点代表一位作者，线条连接发表过共同论文的人。社区间连线经过捆绑，社区内采用力导向布局。地图展示 12 个主要社区的 22,020 人，同行计数也包括地图外的合作者。人数滑杆仅筛选观测团队，社区和布局保持固定。作者详情显示全部保留的团队。切换到潜在空间可查看所有活跃作者的二维拟合坐标。离原点的远近不能衡量学术影响力。'))+
 section(L('One author, two citation roles','一个作者，两种引用角色'),L('A band connects the cited and citing groups of the same people. Its width counts authors. The ribbons cover '+fmt(flows.flat().reduce((a,b)=>a+b,0))+' people in displayed groups on both sides. Group totals in the side panel include authors active on only one side. Membership reflects this corpus and this particular fit.','色带连接同一批作者在被引和施引两侧的分组，宽度按作者人数计算。图中共有 '+fmt(flows.flat().reduce((a,b)=>a+b,0))+' 位在两侧均属于展示社区的作者。侧栏中的社区人数包括只在一侧活跃的作者。社区归属取决于语料范围和本次拟合。'))+
 section(L('Who remains visible in small teams?','小团队还能看到哪些作者？'),L('Select a ribbon to compare the same authors under two limits. With at most two authors on each side, 315 of 1,068 in computational biology still appear in both roles, compared with 714 of 1,013 in the group linking econometrics to time series and change points. This comparison keeps community assignments fixed.','点击色带，比较相同作者在两种人数上限下的活跃情况。两端各限两人时，计算生物学组的 1,068 人中有 315 人仍活跃于两侧。连接计量经济学与时间序列和变点的这组则是 1,013 人中的 714 人。比较时沿用全图的社区归属。')+'<br><br><a href="#citations?r=U&flow=6-6&more=1">U6 → V6</a> · <a href="#citations?r=U&flow=7-7&more=1">U7 → V7</a>')+
 section(L('Which teams count?','保留哪些团队？'),L('Papers from neighboring fields enter through citations to or from statistics papers. Teams include only authors linked in CSCN. Some bylines are incomplete and 4,877 papers have no linked author. In the 16 statistics journals, 22,103 of 28,442 comparable papers have as many linked authors as individual byline entries. We count each distinct team of two to ten once. Knowledge flows from the cited paper to the citing paper. We keep the cited team intact, remove shared authors from the citing team, then require one to five authors on each side. We count each ordered pair of teams once.','其他领域的论文通过与统计学论文的引用关系进入语料。人数按 CSCN 已关联的作者计算，部分署名不完整，4,877 篇论文没有关联作者。16 本统计学期刊中，可逐篇核对的 28,442 篇论文里，有 22,103 篇的关联作者数与个人署名数相同。合作图保留 2 至 10 人的团队并去重。知识从被引论文流向施引论文。被引团队保留全员，只在施引侧移除共同作者，再要求两侧各有 1 至 5 人。每个有序团队对计一次。'))+
 section(L('Estimation and interpretation','估计与解释'),L('SCALE fits a degree-adjusted inner-product model for coauthorship and an order-adjusted tensor model for citations, both with two coordinates and ridge regularization. The local view compares an exhaustive small fit with the same authors in the large fit. Team size filters observed contacts while holding the large fit fixed. Both full-network SCALE fits met the projected gradient tolerance of 0.000003. Most variation in the citation positions lies along a single direction. The fits differ in vertices, order limits and likelihood. Preparation and fitting took 40.3 seconds for coauthorship and 42.9 minutes for citations with SCALE, compared with 10.7 seconds and 26.9 minutes with uniform sampling.','SCALE 在合作端拟合带度参数的内积模型，在引用端拟合按阶调整的张量模型，均使用二维坐标和岭惩罚。局部拟合比较小图完整似然与大图 SCALE 中的同一批作者。团队规模页面则固定大图坐标与分组，筛选不同规模下的联系。两个全图 SCALE 拟合均达到 0.000003 的投影梯度阈值。引用坐标的变化主要集中在一个维度。两次拟合的作者集合、阶数和似然均有差异，近邻变化本身不能说明估计更准确。合作图和引用图的准备与拟合耗时，SCALE 分别为 40.3 秒和 42.9 分钟，均匀抽样分别为 10.7 秒和 26.9 分钟。'))+
 validationPanel()+
 section(L('Communities and labels','社区与标签'),L('After fitting, we weight observed teams by the sigmoid of their fitted interaction. Each coauthor pair receives this weight divided by team size minus one. Cited–citing pairs divide by the product of both sizes. We use weighted Leiden modularity with resolutions 0.5 and 1. The maps use the archived partition from seed 4103. Across 40 other seeds, the median pairwise adjusted Rand index on active coauthors was 0.52. We use 36 subject vocabularies drawn from paper titles. We first exclude all papers by the two hubs and compare the share of authors using each vocabulary inside and outside the group. We require an excess of at least five percentage points and 1.4 times the outside share. We rank fields by the product of the excess, the log base two of the inside-to-outside ratio and the geometric mean of the two hub coverage rates. Each hub must have at least two matching titles and 10% coverage. When several groups in the same role share their top choice, we reserve every top choice and visit the tied groups in group number order. Each takes the highest ranked unused alternative that meets the same thresholds, keeping its top choice if none is available. U7 and V7 share 1,013 authors. Time series terms were more common than econometrics terms in both, but the different hubs led to different labels. For each author we omit each of their papers in turn and rank them by the smallest number of distinct contacts left. We take the top two in each group and role, breaking ties by total distinct contacts, then incident hyperedges, then author ID. All papers enter the fits. The labels agree in 139 of 140 checks omitting one fifth of authors at a time.','拟合后按交互项的 sigmoid 值给观测团队赋权。合作关系权重再除以团队人数减一，引用关系除以两端人数的乘积。用加权 Leiden 模块度划分社区，分辨率为 0.5 和 1。地图使用种子 4103 得到的存档划分。另取 40 个种子，活跃合作者的两两划分调整兰德指数中位数为 0.52。我们从标题中整理了 36 个研究方向的词表。先去掉两位枢纽署名的全部论文，再比较各方向在仍有论文的组内外作者中的覆盖率。组内覆盖率须至少高出 5 个百分点，且至少为组外的 1.4 倍。用覆盖率差、覆盖率倍数的二进对数与两位枢纽标题命中率的几何平均数相乘后排序。最终标签须在两位枢纽各自的论文中至少匹配两个标题且覆盖率不低于 10%。若同一角色的多个社区首选方向相同，先保留所有首选方向，再按社区编号依次为重名的社区选取得分最高、达到门槛且尚未占用的其他方向。没有合格备选时沿用首选。U7 和 V7 共有 1,013 位作者。两侧时间序列词都比计量经济学词常见，枢纽作者的不同使两个标签不同。对每位作者轮流移除一篇论文，按最少保留的不同联系人数排序，每个社区和角色取前两位。若并列，依次比较全部联系人数量、参与超边数和作者编号。拟合时仍使用全部符合条件的论文。分五次各去掉约五分之一的作者，140 次检验中有 139 次保持原主题。'))+
 section(L('Data and attribution','来源与许可'),L('Derived from the Cross-Statistics Citation Network by Guojun Zhu, Haofei Wang and Mingyang Ren. This analysis uses a revision of the original corpus with updated paper and author links. The 29 December 2026 snapshot of CSCN V2 contains 30,045 author IDs. Of these, 26,344 also occur in the original corpus. Six retained identifiers have no linked paper. Use IDs within a single release because corrections can change which papers belong to an ID. Identical names carry an identifier suffix. Name disambiguation remains imperfect. All search and chart interaction runs locally in your browser.','原始数据为 Guojun Zhu、Haofei Wang 和 Mingyang Ren 发布的跨统计学引用网络。本次分析使用 2026 年 12 月 29 日冻结的 CSCN V2。30,045 个作者编号中有 26,344 个也出现在原始数据中。保留的编号中有 6 个没有关联论文。署名修订可能改变同一编号对应的论文，请在同一版本内按编号关联。同名条目显示编号后缀。姓名消歧仍可能存在误差。所有搜索和图表交互都在浏览器本地运行。')+'<br><br><a href="https://github.com/cscn-atlas/cscn-atlas.github.io/tree/main/results">'+L('Analysis tables and fitted coordinates','分析结果与拟合坐标')+ic('external',14)+'</a> · <a href="'+source+'">'+L('Original CSCN tables','原始 CSCN 数据表')+ic('external',14)+'</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://doi.org/10.1038/s41598-019-41695-z">'+L('Leiden algorithm','Leiden 算法')+ic('external',14)+'</a>')+
 '</article>'+footer()+'</div>';
 if(location.hash==='#about?section=validation') $('validation').scrollIntoView();
}
function guide(){
 const dlg=$('guide');
 const slides=[
 [L('One author, two views','一位作者，两种规模'),L('Peter Hall has 98 distinct collaborators. A two-person limit retains 39 of them. Follow his collaborators in the fitted space.','Peter Hall 的 98 位合作者中，有 39 位与他组成过双人团队。看看这些合作者在拟合空间中的位置。'),'compare?author='+P[featured[0]][1],'39 → 98'],
 [L('Teams in computational biology','计算生物学的团队'),L('Only six of the 131 people who worked with Aviv Regev appear with her in a two-person team. Play the sequence to see who joins.','Aviv Regev 的 131 位合作者中，只有 6 位与她组成过双人团队。播放人数变化，查看新增的合作者。'),'compare?author='+P[featured[1]][1],'6 → 131'],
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

// Both panes use the same authors, one common plotting scale, and exact saved neighbor lists.
function localFits(){
 dispose();
 const r=view.r,part=window.CSCN.local['ZUV'[r]],rows=part.people;
 const focus=rows.find(t=>t.i===view.id)||rows.find(t=>t.rank===1);
 const method='large';
 const members=new Map(rows.map(t=>[t.i,t]));
 const header=L('Small network','小网络')+' · Full',cap=r?'2 × 2':'2–'+part.cap,big=r?'5 × 5':'2–10';
 const other=L('Large network','大网络')+' · SCALE';
 const marks=['full',method],shared=focus.full[1].filter(v=>focus[method][1].includes(v));
 const lim=Math.max(1,Math.ceil(Math.max(...rows.flatMap(v=>marks.flatMap(m=>v[m][0].map(Math.abs))))*1.06));
 const plot=(m,j)=>{
   const hue=j?'#6ee6d1':'#ffb581',xy=t=>t[m][0].map((a,i)=>[245,175][i]+(i?-1:1)*a*154/lim);
   let svg='<svg viewBox="0 0 490 350" role="group" aria-label="'+(j?other:header)+'">';
   for(const z of [-1,-.5,0,.5,1]){
     const x=245+154*z,y=175-154*z;
     svg+='<path d="M'+x+' 21v308M91 '+y+'h308" stroke="'+(z?'#233449':'#506783')+'" stroke-width=".9"/>';
     if(Math.abs(z)===1)svg+='<g font-size="12" text-anchor="middle" fill="#8599b3"><text x="'+x+'" y="345">'+z*lim+'</text><text x="72" y="'+(y+4)+'">'+z*lim+'</text></g>'
   }
   if(j){
     svg+='<foreignObject x="0" y="0" width="490" height="350" pointer-events="none"><canvas xmlns="http://www.w3.org/1999/xhtml" id="localBackdrop" width="980" height="700" style="width:490px;height:350px"></canvas></foreignObject>';
   }
   const [fx,fy]=xy(focus);
   for(const id of focus[m][1]){
     const [x,y]=xy(members.get(id));
     svg+='<line x1="'+fx+'" y1="'+fy+'" x2="'+x+'" y2="'+y+'" stroke="'+(shared.includes(id)?'#fff':hue)+'" stroke-width="1.2" stroke-opacity=".75"/>';
   }
   const level=t=>t.i===focus.i?3:focus[m][1].includes(t.i)?2:t.h?1:0;
   for(const t of [...rows].sort((a,b)=>level(a)-level(b))){
     const [x,y]=xy(t),l=level(t),c=shared.includes(t.i)?'#fff':hue;
     svg+='<g class="localDot" data-focus="'+t.i+'" role="button" aria-label="'+nameOf(t.i)+'" transform="translate('+x+' '+y+')"><title>'+nameOf(t.i)+'</title>'+
     '<circle r="8" fill="transparent"/><circle r="'+[3.1,4.6,5.2,7.2][l]+'" fill="'+(l===3?c:l===2?c:'#869fbc')+'" opacity="'+(l?1:.73)+'" stroke="'+(l===3?'white':l===1?hue:'#081522')+'" stroke-width="'+(l===3?2:1.2)+'"/></g>';
   }
   const at=fx>247?'end':'start';
   svg+='<text x="'+(fx+(at==='end'?-12:12))+'" y="'+(fy+(fy<65?21:-14))+'" text-anchor="'+at+'" fill="white" font-size="15" font-weight="600" stroke="#0f1b2e" stroke-width="4" paint-order="stroke" pointer-events="none">'+nameOf(focus.i)+'</text></svg>';
   const nn=focus[m][1].map((i,n)=>'<button data-focus="'+i+'" class="localPeer '+(shared.includes(i)?'mutual':'')+'">'+nameOf(i)+' <b>'+fmt(focus[m][2][n])+'</b></button>').join('');
   return '<div class="localPlot"><div class="between"><h2 style="color:'+hue+'">'+(j?other:header)+'</h2><b>'+fmt(m==='large'?P.length:part.n)+' · '+(m==='large'?big:cap)+' · '+(j?(r?(part.scale/60).toFixed(1)+' min':part.scale.toFixed(1)+' s'):minutes+' min')+'</b></div>'+svg+
   '<div class="between"><span>'+L('Incident edges','该作者参与的超边')+'</span><b>'+fmt(focus.counts[m==='large'?2:0])+'</b></div><div class="peerKey">'+
   L('Five neighbors · shared '+['coauthors','citing authors','cited authors'][r]+' outside the '+part.n+' authors',
     '五位近邻 · '+part.n+' 人之外的共同'+['合作者','施引作者','被引作者'][r]+'数')+'</div><div class="localPeers">'+nn+'</div></div>'
 };
 const buttons=[0,1,2].map(v=>'<a href="'+addr('local',{r:'ZUV'[v],...(v&&r&&view.id!=null&&window.CSCN.local['ZUV'[v]].people.some(t=>t.i===focus.i)?{author:P[focus.i][1]}:{})})+'" class="'+(v===r?'chosen':'')+'">'+role(v)+'</a>').join('');
 const names=[...rows].sort((a,b)=>+b.h-+a.h||P[a.i][0].localeCompare(P[b.i][0],'en')).map(t=>'<option value="'+t.i+'" '+(t.i===focus.i?'selected':'')+'>'+(t.h?'★ ':'')+nameOf(t.i)+'</option>').join('');
 const otherN=part.avg;
 const title=L('What can a larger network reveal?','扩大网络后能看到什么？');
 const counts=part.edges;
 const chosen=focus.trace.reduce((best,w,j)=>w[2]>focus.trace[best][2]?j:best,0);
 const partner=focus.large[1][chosen];
 const metric=L(['Common collaborators','Authors citing both','Authors cited by both'][r],['共同合作者','共同施引作者','共同被引作者'][r]);
 const trace='<section class="localStory evidenceStory" id="connections"></section>';
 const minutes=(part.seconds/60).toFixed(1);

 $('main').innerHTML='<div class="content localPage"><div class="topline"><div><div class="eyebrow">CSCN V2 · '+L('Local fits','局部拟合')+'</div><h1>'+title+'</h1></div>'+shareButton()+'</div>'+
 '<div class="localPicker"><div class="seg">'+buttons+'</div><select id="localPerson" aria-label="'+L('Focal author','中心作者')+'">'+names+'</select><button id="searchLocal">'+ic('search',16)+L('Find author','查找作者')+'</button><button id="playGrowth" class="primary">'+ic('play',16)+L('Play network growth','播放网络扩展')+'</button></div>'+
 '<div class="localLead">'+L('Full evaluates all '+fmt(part.possible)+' possible edges on '+part.n+' authors. ','Full 在 '+part.n+' 人的小图上枚举全部 '+fmt(part.possible)+' 条可能超边。')+
 L('SCALE fits all 30,045 authors. Follow the same '+rows.length+' active authors in both plots.','SCALE 拟合全库 30,045 人。两图对照同一批在该角色均有记录的 '+rows.length+' 位作者。')+'</div>'+
 '<div class="between localResult"><strong>'+nameOf(focus.i)+' · '+shared.length+' / 5 '+L('neighbors in common','位共同近邻')+'</strong><span>'+L('Average','平均')+' '+otherN.toFixed(2)+' / 5</span></div>'+
 '<div class="localPair">'+marks.map(plot).join('')+'</div>'+
 '<div class="localOptions"><label class="line"><input type="checkbox" id="localContext" checked>'+L('Show the large network in the background','显示大图背景')+'</label><span>'+L('Choose a dot or a name. White marks shared neighbors.','点击散点或姓名，白色为共同近邻。')+'</span></div>'+
 '<div class="localStory"><p class="localNote">'+L('The number beside each neighbor counts '+['collaborators','citing authors','cited authors'][r]+' shared with '+nameOf(focus.i)+' outside the selected '+part.n+' authors. Both lists use records from the large network for these counts.','近邻姓名后的数字表示这位近邻与 '+nameOf(focus.i)+' 在这 '+part.n+' 人之外共同拥有的'+['合作者','施引作者','被引作者'][r]+'人数。两列的统计都使用大图记录。')+'</p></div>'+
 trace+
 '<div class="localStory"><h2>'+L('Which edges reach this neighborhood?','哪些超边进入了这个邻域？')+'</h2><p>'+L('Start with every hyperedge touching the selected authors. Apply the lower order limit, then require every participant to belong to the neighborhood.','从所有涉及这批作者的超边开始，先降低阶数上限，再要求整条超边的成员都在邻域内。')+'</p><div class="localCounts">'+
 [L('All incident edges','所有相关超边'),L('After limiting order','降低阶数后'),L('Complete local edges','仅局部完整超边')].map((x,j)=>'<div><b>'+fmt(counts[2-j])+'</b><span>'+x+'</span></div>').join('')+'</div>'+
 '<p>'+L('Full took '+minutes+' minutes for the selected start. Large SCALE took '+(r?(part.scale/60).toFixed(1)+' minutes':part.scale.toFixed(1)+' seconds')+' including preparation. The networks and order limits differ, so these times do not measure speedup on a common task.','小图 Full 选中解的单次用时为 '+minutes+' 分钟。全图 SCALE 含准备阶段用时 '+(r?(part.scale/60).toFixed(1)+' 分钟':part.scale.toFixed(1)+' 秒')+'。两组数据的作者范围和阶数上限不同，这些时间不能当作同一任务的加速比。')+'</p>'+
 '<p>'+L(r?'We select the same 256 authors for both roles. At least 32 come from each quadrant of each large map. Inside the selection, ' + window.CSCN.local.U.people.length + ' appear on a cited team and ' + window.CSCN.local.V.people.length + ' on a citing team.':'The 400 coauthors come from eight equal angular sectors of the large map, 50 per sector. All appear in complete small teams.',r?'两侧共用一份 256 人名单，在两张引用大图的每个象限至少各选 32 人。小图中有 ' + window.CSCN.local.U.people.length + ' 人参与被引，' + window.CSCN.local.V.people.length + ' 人参与施引。':'合作大图按角度等分为八个扇区，每区取 50 位作者，400 人都参加过小图内的完整团队。')+' '+L('Within these quotas we favor frequent participants in low-order teams and exchange authors within sectors to increase coverage. The sample is selected for display. It does not represent a random draw from the registry.','在配额内优先选取参与低阶超边较多的作者，再在同一分区内交换人选以提高覆盖率。这批作者按空间分布选取，不能代表全库随机样本。')+'</p>'+
 (r?'<p>'+L('Half the places ensure coverage across quadrants in each plane. Frequent participation guides the remaining choices. We favor complete teams and give extra weight to citations with one author on each side. Of the 2,140 local citations, 503 link two single authors. The two role maps use the same roster. An author missing from a local role has no observed citation in that role inside the selection.','在每一侧，半数名额保障四个象限都有覆盖，其余优先选低阶记录较多的作者。交换人选时兼顾团队完整性，额外重视两侧各一人的引用。小图的 2,140 条引用里，有 503 条是单人对单人。两侧使用同一份名单。某位作者在局部图的一侧缺席，表示该角色在名单内没有完整的引用记录。')+'</p>':'')+
 '<p>'+L('Both fits use ridge regularization. We selected the higher penalized likelihood from two spectral starts of Full. Changing the network also changes order limits and fitting method. Neighbor overlap alone cannot establish accuracy.','两种拟合均只使用岭惩罚。Full 从两组谱初值中选择惩罚似然较高的解。两张网络的阶数上限与估计方式也有差异，不能单凭近邻重合度判断估计精度。')+'</p>'+
 '<p>'+L('Distances and the five nearest neighbors are computed separately in each fit over common active authors. Ties use author ID. If each list were drawn independently and uniformly from the other '+(part.people.length-1)+' authors, the expected overlap would be 25 / '+(part.people.length-1)+' ≈ '+(25/(part.people.length-1)).toFixed(2)+'. The coauthor plots are orthogonally aligned without scaling. The citation plots allow only a joint permutation of the two coordinates. The axes have no shared scientific meaning across fits.','近邻只在两边都活跃的作者中分别计算，等距时按作者编号排序。从其余 '+(part.people.length-1)+' 人中独立均匀抽取两份名单，每份含五个不同的人，平均重合人数为 25 / '+(part.people.length-1)+' ≈ '+(25/(part.people.length-1)).toFixed(2)+'。合作坐标正交对齐，不缩放。引用坐标仅允许在两个角色上同步互换两列。不同拟合中的坐标轴没有共同的学科含义。')+'</p></div>'+footer()+'</div>';
 const canvas=$('localBackdrop'),ctx=canvas.getContext('2d');
 ctx.scale(2,2);ctx.fillStyle='rgba(131,195,217,.17)';
 for(const p of P){
   const pt=p[3+r];if(!pt||Math.max(Math.abs(pt[0]),Math.abs(pt[1]))>lim)continue;
   ctx.fillRect(244.4+pt[0]*154/lim,174.4-pt[1]*154/lim,1.2,1.2);
 }
 $('localContext').checked=!view.hide;
 canvas.style.visibility=view.hide?'hidden':'visible';
 $('localContext').onchange=e=>{view.hide=!e.target.checked;canvas.style.visibility=view.hide?'hidden':'visible';syncUrl()};
 const change=id=>{view.partner=null;view.id=id;view.k=0;view.extra=false;syncUrl();localFits()};
 $('searchLocal').onclick=()=>search(true);
 connectNeighborhood(focus,part,r,partner,cap,big,metric);
 $('localPerson').onchange=e=>{change(+e.target.value);$('localPerson').focus({preventScroll:true})};
 $$('[data-focus]').forEach(el=>el.onclick=()=>change(+el.dataset.focus));
}

function exampleLink(r){
 const [author,peer]=window.CSCN.local['ZUV'[r]].example.map(i=>P[i][1]);
 return addr('local',{r:'ZUV'[r],author,peer,play:1});
}
// Reconstruct the complete-edge witnesses in the public team data.
// A witness has a stage for each link. The later of the two is the first
// stage at which a person connects both endpoints.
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
 }else{
   for(const [a,b,flat] of layers()){
     const m=a+b;
     for(let i=0;i<flat.length;i+=m){
       for(let j=r===1?0:a;j<(r===1?a:m);j++){
         if(flat[i+j]!==id)continue;
         visit(flat.subarray(i,i+m),a,b,r===1?a:0,r===1?m:a);
         break;
       }
     }
   }
 }
 return best;
}
function sharedContacts(first,second,roster,expected){
 const matches=[];
 for(const [id,left] of first){
   const right=second.get(id);
   if(right)matches.push({id,left,right,start:Math.max(left.stage,right.stage),outside:!roster.has(id)});
 }
 const values=[0,1,2].map(s=>matches.filter(t=>t.start<=s).length);
 values.push(matches.filter(t=>t.outside).length);
 if(values.some((v,i)=>v!==expected[i]))throw Error('Contact counts differ from the recorded team data');
 return matches.sort((u,v)=>u.start-v.start||Number(v.outside)-Number(u.outside)||u.left.team.length+u.right.team.length-v.left.team.length-v.right.team.length||u.id-v.id);
}
function connectNeighborhood(focus,part,r,defaultPartner,cap,big,metric){
 const host=$('connections'),ids=focus.large[1],roster=new Set([...part.people.map(t=>t.i),...part.missing]);
 const first=contactStages(focus.i,r,roster);
 const small=L('Selected authors','入选作者'),registry=L('All authors','全库作者');
 const stageNames=[small+' · '+cap,registry+' · '+cap,registry+' · '+big];
 const direction=['A — B — C','A → B ← C','A ← B → C'][r];
 const meaning=L(['B coauthored with A and C.','B cited A and C.','A and C both cited B.'][r],
                 ['B 分别与 A 和 C 合作过。','B 引用过 A 和 C。','A 和 C 都引用过 B。'][r]);
 const motion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let timer,stage=2,selected=null,partner=ids.includes(view.partner)?view.partner:defaultPartner,all=[],query='';
 host.innerHTML='<div class="between connectionHeading"><div><div class="eyebrow">'+metric+'</div><h2>'+L('Who connects these two authors?','谁把这两位作者联系起来？')+'</h2></div><button id="bridgePlay" class="primary"></button></div>'+
  '<div class="endpoints"><span><em>A</em>'+nameOf(focus.i)+'</span><span class="connectionDir">'+direction+'</span><label><em>C</em><select aria-label="'+L('Neighbor in the large fit','大图近邻')+'" id="bridgePeer">'+ids.map((i,j)=>'<option value="'+i+'" '+(i===partner?'selected':'')+'>'+nameOf(i)+' · #'+(j+1)+'</option>').join('')+'</select></label></div>'+
  '<div class="bridgeGrid"><div class="constellation"><div class="between"><span>'+meaning+'</span><span id="bridgeTotal" aria-live="polite"></span></div>'+
  '<div id="bridgeDiagram"></div><div id="bridgeLegend"></div></div>'+
  '<div class="connectionList"><label>'+ic('search',17)+'<input type="search" id="bridgeFind" autocomplete="off" aria-label="'+L('Search shared contacts','搜索共同联系人')+'" placeholder="'+L('Find B by name or ID','按英文名、拼音或编号查找 B')+'"></label><div id="bridgeNames"></div></div></div>'+
  '<div id="bridgeSteps" class="localCounts"></div><p id="bridgeReadout"></p><details id="witness"><summary></summary><div></div></details>'+
  '<p class="bridgeHelp">'+L('Choose C from the five nearest neighbors in the large fit. The default shares the most contacts with A, with ties broken by distance rank. Play to expand the observed network. Each dot is one common contact, ordered by when the two links first become visible. The two fits above stay fixed.','C 从大图五近邻中选取。默认选择与 A 共有联系最多的一位，并列时按近邻顺序。播放时逐步扩大观测范围。每个点表示一位共同联系人，按两条联系首次同时出现的阶段排列。上方两次拟合保持不变。')+'</p>';
 const n=part.affected,gain=part.gain,total=part.people.length*5,pair=part.example.map(nameOf).join(' · ');
 host.insertAdjacentHTML('beforeend','<div class="revealCase"><div><div class="eyebrow">'+L('Across all five-neighbor lists','所有五近邻名单')+'</div><p>'+L(fmt(gain)+' of '+fmt(total)+' entries gain their first shared contact as the network grows. This affects '+n+' of '+part.people.length+' focal authors.',fmt(total)+' 个有序近邻对中，有 '+gain+' 对在网络扩展后首次出现共同联系人，涉及 '+part.people.length+' 位中心作者中的 '+n+' 位。')+'</p></div><a id="hiddenCase" class="tour" href="'+exampleLink(r)+'">'+ic('play',16)+'<span>'+L('From zero shared contacts','从零个共同联系人开始')+'<small>'+pair+'</small></span></a></div>');
 host.querySelector('.revealCase').insertAdjacentHTML('afterend',sourceChart(r));
 const play=$('bridgePlay'),steps=$('bridgeSteps'),names=$('bridgeNames'),find=$('bridgeFind'),detail=$('witness');
 const color=['#ffb581','#6ee6d1','#aaa6ff'];
 const playLabel=value=>{play.innerHTML=value;host.querySelector('#sourcePlay').innerHTML=value};
 const stop=()=>{
   clearTimeout(timer);timer=null;
   playLabel(ic('play',17)+(stage===2?L('Play from the start','从头播放'):L('Continue','继续播放')));
 };
 function witness(t){
   if(!t){detail.hidden=true;return}
   detail.hidden=false;
   const namesOf=x=>x.map(i=>'<span class="'+(i===t.id?'middleName':i===focus.i||i===partner?'endName':'')+'">'+nameOf(i)+'</span>').join(' · ');
   const team=e=>{
     const people=Array.from(e.team);
     return r?namesOf(people.slice(0,e.a))+' <strong>→</strong> '+namesOf(people.slice(e.a)):namesOf(people);
   };
   detail.querySelector('summary').innerHTML=L('Show the teams for ','查看团队记录 · ')+nameOf(t.id);
   detail.querySelector('div').innerHTML='<div>A · B &nbsp; '+team(t.left)+'</div><div>C · B &nbsp; '+team(t.right)+'</div><p>'+
     L('One observed team record per link, chosen at the earliest available step. ','每条联系展示一条最早在扩展过程中出现的团队记录。')+
     (r?L('Arrows point from the cited team to the citing team.','箭头从被引团队指向施引团队。'):'')+'</p>';
 }
 function diagram(t){
   const visible=all.filter(x=>x.start<=stage);
   const clouds=[],w=600,h=240;
   // Pack points on a lattice, keeping the same point positions throughout playback.
   const rows=Math.max(1,Math.ceil(Math.sqrt(all.length*.84))),cols=Math.ceil(all.length/rows);
   const pitch=Math.min(19,190/rows,250/Math.max(1,cols));
   let lines='',dots='';
   for(let j=0;j<visible.length;j++){
     const a=visible[j],row=j%rows,col=Math.floor(j/rows);
     const k=Math.min(rows,all.length-col*rows),x=300+(col-(cols-1)/2)*pitch,y=120+(row-(k-1)/2)*pitch;
     const live=a===t,c=color[a.start],rad=live?Math.max(4,pitch*.38):Math.min(6,pitch*.31);
     if(!live&&visible.length<=70)lines+='<path d="M56 120 Q150 '+y+' '+x+' '+y+' T544 120" fill="none" stroke="'+c+'" opacity=".12"/>';
     dots+='<circle class="bridgePoint" data-mid="'+a.id+'" style="--delay:'+Math.min(j*13,350)+'ms" cx="'+x+'" cy="'+y+'" r="'+rad+'" fill="'+c+'" '+(live?'stroke="#fff" stroke-width="2"':'')+'><title>'+nameOf(a.id)+'</title></circle>';
     if(live)clouds.push([x,y,c]);
   }
   let highlight='';
   if(clouds.length){
     const [x,y,c]=clouds[0],arrow=r?' marker-end="url(#tipArrow)"':'';
     for(const end of [56,544]){
       const sign=end<300?1:-1,from=end+20*sign,to=x-10*sign;
       const path=r===2?'M'+to+' '+y+' L'+from+' 120':'M'+from+' 120 L'+to+' '+y;
       highlight+='<path d="'+path+'" stroke="#f4fbff" stroke-width="1.7"'+arrow+'/><path class="movingLink" d="'+path+'" stroke="'+c+'" stroke-width="3"/>';
     }
   }
   const node=(x,s)=>'<circle cx="'+x+'" cy="120" r="19" fill="#1f3853" stroke="#b2e5ff"/><text x="'+x+'" y="126" fill="white" font-size="18" text-anchor="middle">'+s+'</text>';
   const blank='<text x="300" y="124" font-size="17" fill="#96abc4" text-anchor="middle">'+L('No shared contact at this step','这一步还没有共同联系人')+'</text>';
   $('bridgeDiagram').innerHTML='<svg viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+direction+'"><defs><marker id="tipArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="white"/></marker></defs>'+lines+highlight+node(56,'A')+node(544,'C')+(visible.length?dots:blank)+'</svg>'+
     '<div class="bridgeIdentity">'+(t?'<span style="color:'+color[t.start]+'">B &nbsp; '+nameOf(t.id)+'</span><small>'+ (t.outside?L('Outside the selection','名单外'):L('In the selection','名单内'))+'</small>':'&nbsp;')+'</div>';
   $('bridgeTotal').textContent=fmt(visible.length)+' / '+fmt(all.length);
   $('bridgeLegend').innerHTML=[L('Local','小图'),L('Added authors','扩大作者范围'),L('Larger teams','扩大团队')].map((s,j)=>'<span style="color:'+color[j]+'">'+dotColor(j)+s+'</span>').join('');
   witness(t);
 }
 function dotColor(i){return '<i style="background:'+color[i]+'"></i>'}
 function show(restart){
   const eligible=all.filter(x=>x.start<=stage&&(!query||matchesAuthor(x.id,query)));
   if(restart||!eligible.includes(selected))selected=eligible.find(x=>x.start===stage)||eligible.find(x=>x.start===1)||eligible[0];
   names.innerHTML=eligible.map(t=>'<button data-mid="'+t.id+'" aria-pressed="'+(t===selected)+'">'+dotColor(t.start)+nameOf(t.id)+'</button>').join('')||
      '<span>'+L('No matching contacts at this step.','这一步没有匹配的联系人。')+'</span>';
   names.scrollTop=0;
   const active=names.querySelector('[aria-pressed=true]');
   if(active)names.scrollTop=active.offsetTop-40;
   diagram(selected);
 }
 function update(s){
   stage=s;
   sourceStage(s);
   const v=focus.trace[ids.indexOf(partner)],gain=v[stage]-(stage?v[stage-1]:0);
   steps.innerHTML=stageNames.map((label,j)=>'<button style="--accent:'+color[j]+'" data-stage="'+j+'" aria-pressed="'+(j===stage)+'"><b>'+fmt(v[j])+'</b><span>'+label+'</span></button>').join('');
   const outside=all.filter(t=>t.start===stage&&t.outside).length;
   const inRoster=gain-outside;
   $('bridgeReadout').textContent=stage===0?L('Only complete teams among the '+part.n+' authors count.','仅计算 '+part.n+' 人名单内的完整团队。'):
     L((stage===1?'Expanding the roster at the same team limits':'Allowing larger teams')+' reveals '+fmt(gain)+' more shared contacts. '+fmt(outside)+' are outside the selection and '+fmt(inRoster)+' were already on the roster.',
     (stage===1?'保持阶数上限，加入全库作者':'放宽团队人数上限')+'，新增 '+fmt(gain)+' 位共同联系人。其中 '+fmt(outside)+' 位在名单之外，另 '+fmt(inRoster)+' 位原本就在名单内。');
   if(stage===2&&!gain)$('bridgeReadout').textContent=L('Larger teams add no new shared contacts. At the lower limit, '+fmt(v[1])+' were already visible, including '+fmt(v[3])+' outside the selection.','放宽人数上限后没有新增共同联系人。较低阶数下已有 '+fmt(v[1])+' 位，其中 '+fmt(v[3])+' 位在名单外。');
   show(true);
 }
 function load(){
   query=find.value='';
   all=sharedContacts(first,contactStages(partner,r,roster),roster,focus.trace[ids.indexOf(partner)]);
   update(2);stop();
 }
 function tick(){
   if(!host.isConnected||document.hidden){stop();return}
   update(stage===2?0:stage+1);
   if(stage===2){stop();return}
   playLabel(ic('pause',17)+L('Pause','暂停'));
   timer=setTimeout(tick,2900);
 }
 function launch(){
   stop();
   host.scrollIntoView({behavior:motion?'instant':'smooth',block:'start'});
   query=find.value='';stage=2;tick();
 }
 play.onclick=()=>{if(timer)stop();else if(stage===2)launch();else tick()};
 $('playGrowth').onclick=launch;
 $('sourcePlay').onclick=()=>{
    if(timer){stop();return}
    if(stage===2){query=find.value=''}
    tick();
 };
 $('sources').querySelector('.sourceSteps').onclick=e=>{
   const b=e.target.closest('button[data-step]');if(!b)return;
   update(+b.dataset.step);stop()
 };
 if(location.hash.includes('section=sources')&&!view.play)$('sources').scrollIntoView({block:'center'});
 steps.onclick=e=>{const b=e.target.closest('[data-stage]');if(b){update(+b.dataset.stage);stop()}};
 $('bridgePeer').onchange=e=>{partner=+e.target.value;view.partner=partner;syncUrl();load()};
 find.oninput=()=>{stop();query=norm(find.value);show(true)};
 host.addEventListener('click',e=>{
    const b=e.target.closest('[data-mid]');if(!b)return;
    stop();const id=+b.dataset.mid;
    if(!names.querySelector('[data-mid="'+id+'"]')){find.value=query='';show(false)}
    selected=all.find(a=>a.id===id);
    names.querySelectorAll('button').forEach(v=>v.setAttribute('aria-pressed',String(+v.dataset.mid===id)));
    const hit=names.querySelector('[aria-pressed=true]');
    if(hit&&hit!==b)names.scrollTop=hit.offsetTop-45;
    diagram(selected);
 });
 load();
 dispose=stop;
 if(view.play){view.play=false;syncUrl();requestAnimationFrame(()=>{if(host.isConnected)launch()})}
}
