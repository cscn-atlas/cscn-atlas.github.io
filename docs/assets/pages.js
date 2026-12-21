'use strict';
const homepage='https://zgj19stat.github.io/'+(zh?'cn/':'');
const source='https://github.com/zgj19stat/FOLD/tree/2c71e264ca75b8ed959039b5f687b05bf357871c/data';
function shareButton(){return '<button data-share class="secondary">'+ic('link',17)+L('Copy view link','复制视图链接')+'</button>'}
function footer(){return '<footer><div><b>CSCN Atlas</b> · '+L('Cross-Statistics Citation Network 2.0.0','跨统计学引用网络 2.0.0')+' · 2005–2024</div><div><a href="'+source+'">'+L('Original corpus','原始语料')+ic('external',14)+'</a><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a><a href="'+homepage+'">'+L('Guojun Zhu','祝国隽')+ic('external',14)+'</a></div></footer>'}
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
 const all=contacts(edges,9,5);
 if(all.count!==(v?.[3]||0)||all.tally.size!==(v?.[4]||0))throw Error('Team count mismatch');
 const select=(i,j=r)=>addr('compare',{author:P[i][1],r:'ZUV'[j],n:view.n,a:view.a,b:view.b});
 const knob=(k,title,min,max)=>'<label class="lensControl"><span>'+title+' <b id="val'+k+'">'+view[k]+'</b></span><input aria-label="'+title+'" type="range" data-limit="'+k+'" min="'+min+'" max="'+max+'" value="'+view[k]+'"></label>';
 const tips=L('Select a point to follow a contact. The coordinates stay fixed as you change the limits.','点选散点可继续追踪联系人。调整人数上限时，坐标保持不变。');
 const modes=[0,1,2].map(j=>'<a class="'+(j===r?'chosen':'')+'" href="'+select(id,j)+'">'+role(j)+'</a>').join('');
 $('main').innerHTML='<div class="content comparePage"><div class="topline"><div><div class="eyebrow">CSCN 2.0.0 · '+L('Team size','团队规模')+'</div><h1>'+L('Which contacts disappear?','哪些联系会消失？')+'</h1></div>'+shareButton()+'</div>'+
 '<div class="controlRow"><div class="seg">'+modes+'</div><div class="chips">'+featured.slice(0,5).map((i,j)=>'<a class="chip '+(i===id?'picked':'')+'" href="'+select(i,j>2?1:0)+'">'+nameOf(i)+'</a>').join('')+'</div><button class="secondary" id="findPeer">'+ic('search',16)+L('Find','查找')+'</button></div>'+
 '<section class="comparePanel"><div class="compareHead"><div><h2>'+nameOf(id)+'</h2><div class="line">'+(v?dot(r,v[2])+topic(r,v[2]):L('No linked teams in this role','此角色无团队记录'))+'</div></div><div class="metrics" id="contrast" aria-live="polite"></div></div>'+
 '<div class="knobs">'+(r?knob('a',L('Cited limit','被引上限'),1,5)+knob('b',L('Citing limit','施引上限'),1,5):knob('n',L('Maximum team size','最大团队人数'),2,9))+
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
  $('limit1').textContent=L('Full ','完整 ')+(r?'5 × 5':'2–9');
  sets.forEach((a,j)=>$('sum'+j).textContent=fmt(a.length));
  $$('[data-limit]').forEach(e=>{e.value=view[e.dataset.limit];$('val'+e.dataset.limit).textContent=e.value});
  peopleList('kept',Array.from(kept.tally.keys()),kept.tally);peopleList('added',lost,all.tally);
  hovered=null;request()
 }
 function stop(){clearInterval(animation);animation=0;$('sweep').innerHTML=ic('play',14)+L('Play','播放')}
 $('sweep').onclick=()=>{
   if(animation){stop();return}
   let step=r?1:2;
   function next(){if(r)view.a=view.b=step;else view.n=step;update();syncUrl();if(step++===(r?5:9))stop()}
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
 block(1,L('Who disappears from a two-author network?','如果只看双人团队，谁会消失？'),L('Keeping only two-author teams removes 12,397 active coauthors. The loss ranges from 36% in the nonparametric methods community to 77% in the computational biology community. Move the slider to bring larger teams back.','只保留双人合作时，12,397 位活跃作者会消失。非参数方法组损失约 36%，计算生物学组损失约 77%。拖动滑杆，逐步加入更大的团队。'),
 '<label class="between" for="order">'+L('Maximum team size','最大团队人数')+'<b id="orderN">'+n+'</b></label><input type="range" id="order" min="2" max="9" value="'+n+'"><div class="between ticks"><span>2</span><span>9</span></div><div id="orderBars"></div>')+
 block(2,L('A ranking that reverses','一项发生反转的排名'),L('Hui Zou and Trevor Hastie coauthored the elastic net paper. Change the maximum number of authors allowed on each side of a citation. With both limits at five, 312 authors cite Hastie only through the three-author paper on the graphical lasso.','Hui Zou 和 Trevor Hastie 共同发表了弹性网论文。改变引用两端的人数上限，看看两人的不同引用作者数。两端均为五人时，312 位作者仅通过三人合著的图形套索论文引用 Hastie。'),
 '<div class="capRow"><label>'+L('Cited team limit','被引团队上限')+opt('a',a)+'</label><label>'+L('Citing team limit','施引团队上限')+opt('b',b)+'</label></div><div class="tablehead">'+L('Distinct citing authors','不同引用作者数')+'</div>'+line('Trevor Hastie',ct[2],2500,'#6ee6d1',fmt(ct[2]))+line('Hui Zou',ct[3],2500,'#ffb581',fmt(ct[3]))+'<p>'+L((ct[2]>ct[3]?'Hastie':'Zou')+' leads by '+Math.abs(ct[2]-ct[3])+' authors.',(ct[2]>ct[3]?'Hastie':'Zou')+' 领先 '+Math.abs(ct[2]-ct[3])+' 人。')+'</p>')+
 block(3,L('What changes beyond the selection?','样本之外还有哪些联系？'),L('Raymond J. Carroll and Yanyuan Ma share three collaborators within the 400-person network. With all authors and the same limit of four, the count rises to 25. Eighteen of those collaborators lie outside the selection.','Raymond J. Carroll 与 Yanyuan Ma 在 400 人小图里有 3 位共同合作者。保持最高四阶，纳入全库作者后，这个数字增至 25，其中 18 位在样本之外。'),
 '<div class="eyebrow">'+L('Mean shared neighbors out of five','五近邻平均重合人数')+'</div>'+['Z','U','V'].map((r,i)=>{const row=window.CSCN.local[r];return '<a class="tour" href="#local?r='+r+'">'+role(i)+' · '+row.people.length+'<b>'+row.avg.toFixed(2)+' / 5</b>'+ic('arrow',16)+'</a>'}).join('')+'<p>'+L('Follow a role to compare small Full and large SCALE for the same authors.','选择角色，对照同一批作者的小图 Full 与大图 SCALE。')+'</p>')+footer()+'</div>';
 function bars(){
   const w=orders[view.n-2];$('orderN').textContent=view.n;
   $('orderBars').innerHTML=line(L('Active coauthors','活跃合作者'),w[2],22781,'#6ee6d1',fmt(w[2]))+line(L('Largest connected component','最大连通分量'),w[3],22781,'#a1a2ff',fmt(w[3]))+line(L('Distinct teams','不同合作团队'),orders.slice(0,view.n-1).reduce((s,q)=>s+q[1],0),23821,'#ffb581',fmt(orders.slice(0,view.n-1).reduce((s,q)=>s+q[1],0)))
 }
 bars();$('order').oninput=e=>{view.n=+e.target.value;bars();syncUrl()};
 $$('[data-set]').forEach(el=>el.onclick=()=>{view[el.dataset.set]=+el.dataset.value;syncUrl();findings();document.querySelector('[data-set="'+el.dataset.set+'"][data-value="'+el.dataset.value+'"]').focus({preventScroll:true})});
}

function about(){
 const section=(h,t)=>'<section><h2>'+h+'</h2><p>'+t+'</p></section>';
 $('main').innerHTML='<div class="content"><article class="aboutBody"><div class="eyebrow">'+L('Data and methods','数据与方法')+'</div><h1>CSCN Atlas</h1><p class="standfirst">'+L('Explore coauthorship and citations in the Cross-Statistics Citation Network 2.0.0.','探索跨统计学引用网络 2.0.0 中的合作和引用关系。')+'</p><div class="metrics">'+measure('26,672',L('Author records','作者记录'))+measure('43,950',L('Papers','论文'))+measure('42',L('Venues','期刊与会议'))+'</div>'+
 section(L('Reading the maps','如何读图'),L('Each dot on the coauthorship map represents an author. Lines connect people who published together. We bundle lines between groups and use a force layout within each group. The map shows 18,556 authors in the eleven largest groups. Peer counts include collaborators outside the map. Play the team-size sequence to add larger teams to the same fixed layout. The slider filters observed links and keeps the full-fit groups fixed. Author profiles always use all team sizes. Choose Latent space to see all active authors in the two fitted dimensions. A position near the edge does not measure academic influence.','合作地图中每个点代表一位作者，线条连接发表过共同论文的人。社区间连线经过捆绑，社区内采用力导向布局。地图展示 11 个主要社区的 18,556 人，同行计数也包括地图外的合作者。人数滑杆仅筛选观测团队，社区和布局保持固定。作者详情显示全部保留的团队。切换到潜在空间可查看所有活跃作者的二维拟合坐标。离原点的远近不能衡量学术影响力。'))+
 section(L('One author, two citation roles','一个作者，两种引用角色'),L('A band connects the cited and citing groups of the same people. Its width counts authors. The ribbons cover '+fmt(flows.flat().reduce((a,b)=>a+b,0))+' people in displayed groups on both sides. Group totals in the side panel include authors active on only one side. Membership reflects this corpus and this particular fit.','色带连接同一批作者在被引和施引两侧的分组，宽度按作者人数计算。图中共有 '+fmt(flows.flat().reduce((a,b)=>a+b,0))+' 位在两侧均属于展示社区的作者。侧栏中的社区人数包括只在一侧活跃的作者。社区归属取决于语料范围和本次拟合。'))+
 section(L('Who remains visible in small teams?','小团队还能看到哪些作者？'),L('Select a ribbon to compare the same authors under two limits. With at most two authors on each side, 334 of 1,094 in computational biology still appear in both roles, compared with 718 of 975 in the group linking econometrics to time series and change points. This comparison keeps community assignments fixed.','点击色带，比较相同作者在两种人数上限下的活跃情况。两端各限两人时，计算生物学组的 1,094 人中有 334 人仍活跃于两侧。连接计量经济学与时间序列和变点的这组则是 975 人中的 718 人。比较时沿用全图的社区归属。')+'<br><br><a href="#citations?r=U&flow=4-4&more=1">U4 → V4</a> · <a href="#citations?r=U&flow=5-5&more=1">U5 → V5</a>')+
 section(L('Which teams count?','保留哪些团队？'),L('Papers from neighboring fields enter through citations to or from statistics papers. Teams include only authors linked in CSCN. Some bylines are incomplete and 5,496 papers have no linked author. We count each distinct team of two to nine once. Knowledge flows from the cited paper to the citing paper. We keep the cited team intact, remove shared authors from the citing team, then require one to five authors on each side. We count each ordered pair of teams once.','其他领域的论文通过与统计学论文的引用关系进入语料。人数按 CSCN 已关联的作者计算，部分署名不完整，5,496 篇论文没有关联作者。合作图保留 2 至 9 人的团队并去重。知识从被引论文流向施引论文。被引团队保留全员，只在施引侧移除共同作者，再要求两侧各有 1 至 5 人。每个有序团队对计一次。'))+
 section(L('Estimation and interpretation','估计与解释'),L('SCALE fits a degree-adjusted inner-product model for coauthorship and an order-adjusted tensor model for citations, both with two coordinates and ridge regularization. Local fits compares an exhaustive small fit with the same authors in the large fit. Team size filters observed contacts while holding the large fit fixed. Both full-network SCALE fits met the projected gradient tolerance of 0.000003. The citation positions vary mostly along one coordinate. Differences between neighborhoods need not indicate better estimation.','SCALE 在合作端拟合带度参数的内积模型，在引用端拟合按阶调整的张量模型，均使用二维坐标和岭惩罚。局部拟合比较小图完整似然与大图 SCALE 中的同一批作者。团队规模页面则固定大图坐标与分组，筛选不同规模下的联系。两个全图 SCALE 拟合均达到 0.000003 的投影梯度阈值。引用坐标的变化主要集中在一个维度。近邻变化本身不能说明估计更准确。'))+
 section(L('Communities and labels','社区与标签'),L('After fitting, we weight observed teams by the sigmoid of their fitted interaction. Each coauthor pair receives this weight divided by team size minus one. Cited–citing pairs divide by the product of both sizes. We use weighted Leiden modularity with resolutions 0.5 and 1. We compared 30 subject vocabularies informed by the titles. We first exclude all papers by the two hubs and compare the share of authors using each vocabulary inside and outside the group. We require an excess of at least five percentage points and 1.4 times the outside share. We rank fields by the product of the excess, the log base two of the inside-to-outside ratio and the geometric mean of the two hub coverage rates. We check for at least two matching titles and 10% coverage per hub, pairing areas only if no single field covers both hubs. Labels summarize a community and can cover several topics. Hub labels use the most distinct peers, with incident counts and identifier breaking ties.','拟合后按交互项的 sigmoid 值给观测团队赋权。合作关系权重再除以团队人数减一，引用关系除以两端人数的乘积。用加权 Leiden 模块度划分社区，分辨率为 0.5 和 1。我们从标题中整理了 30 个研究方向的词表。先去掉两位枢纽署名的全部论文，再比较各方向在仍有论文的组内外作者中的覆盖率。组内覆盖率须至少高出 5 个百分点，且至少为组外的 1.4 倍。用覆盖率差、覆盖率倍数的二进对数与两位枢纽标题命中率的几何平均数相乘后排序。最终标签须在两位枢纽各自的论文中至少匹配两个标题且覆盖率不低于 10%。仅在单一主题无法覆盖两位枢纽时才考虑并列。标签概括社区，不能代表每位成员。枢纽按不同同行人数排序，再依次按超边数和作者编号打破平局。'))+
 section(L('Data and attribution','来源与许可'),L('Derived from the Cross-Statistics Citation Network by Guojun Zhu, Haofei Wang and Mingyang Ren. This analysis uses a revision of the original corpus with updated paper and author links. The atlas uses CSCN 2.0.0 identifiers throughout. Identical names carry an identifier suffix. Name disambiguation remains imperfect. All search and chart interaction runs locally in your browser.','原始数据为祝国隽、王浩飞、任明旸发布的跨统计学引用网络。本次分析使用修订了论文和作者关联的 CSCN 2.0.0，本站各处统一使用该版作者编号。同名条目显示编号后缀。姓名消歧仍可能存在误差。所有搜索和图表交互都在浏览器本地运行。')+'<br><br><a href="https://github.com/cscn-atlas/cscn-atlas.github.io/tree/main/results">'+L('Analysis tables and fitted coordinates','分析结果与拟合坐标')+ic('external',14)+'</a> · <a href="'+source+'">'+L('Original CSCN tables','原始 CSCN 数据表')+ic('external',14)+'</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://doi.org/10.1038/s41598-019-41695-z">'+L('Leiden algorithm','Leiden 算法')+ic('external',14)+'</a>')+
 '</article>'+footer()+'</div>'
}
function guide(){
 const dlg=$('guide');
 const slides=[
 [L('One hub, two views','一位枢纽，两种规模'),L('Peter Hall has 95 distinct collaborators. A two-person limit retains 41 of them. Follow his collaborators in the fitted space.','Peter Hall 的 95 位合作者中，有 41 位与他组成过双人团队。看看这些合作者在拟合空间中的位置。'),'compare?author='+P[featured[0]][1],'41 → 95'],
 [L('Teams in computational biology','计算生物学的团队'),L('Only six of the 108 people who worked with Aviv Regev appear with her in a two-person team. Play the sequence to see who joins.','Aviv Regev 的 108 位合作者中，只有 6 位与她组成过双人团队。播放人数变化，查看新增的合作者。'),'compare?author='+P[featured[1]][1],'6 → 108'],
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
 const r=view.r,part=window.CSCN.local['ZUV'[r]],rows=part.people;
 const focus=rows.find(t=>t.i===view.id)||rows.find(t=>t.rank===1);
 const method='large';
 const members=new Map(rows.map(t=>[t.i,t]));
 const header=L('Small network','小网络')+' · Full',cap=r?'2 × 2':'2–'+part.cap,big=r?'5 × 5':'2–9';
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
   return '<div class="localPlot"><div class="between"><h2 style="color:'+hue+'">'+(j?other:header)+'</h2><b>'+fmt(m==='large'?26672:part.n)+' · '+(m==='large'?big:cap)+' · '+(j?(r?'30.4 min':'38.3 s'):minutes+' min')+'</b></div>'+svg+
   '<div class="between"><span>'+L('Incident edges','该作者参与的超边')+'</span><b>'+fmt(focus.counts[m==='large'?2:0])+'</b></div><div class="localPeers">'+nn+'</div></div>'
 };
 const buttons=[0,1,2].map(v=>'<a href="'+addr('local',{r:'ZUV'[v],...(v&&r&&window.CSCN.local['ZUV'[v]].people.some(t=>t.i===focus.i)?{author:P[focus.i][1]}:{})})+'" class="'+(v===r?'chosen':'')+'">'+role(v)+'</a>').join('');
 const names=[...rows].sort((a,b)=>+b.h-+a.h||P[a.i][0].localeCompare(P[b.i][0],'en')).map(t=>'<option value="'+t.i+'" '+(t.i===focus.i?'selected':'')+'>'+(t.h?'★ ':'')+nameOf(t.i)+'</option>').join('');
 const otherN=part.avg;
 const title=L('Same authors, different fits','同一批作者，两次独立拟合');
 const counts=part.edges;
 const chosen=focus.trace.reduce((best,w,j)=>w[2]>focus.trace[best][2]?j:best,0);
 const evidence=focus.trace[chosen],partner=focus.large[1][chosen];
 const metric=L(['Common collaborators','Authors citing both','Authors cited by both'][r],['共同合作者','共同施引作者','共同被引作者'][r]);
 const explain=L('Of the five neighbors in the large fit, this pair shares the most contacts. Ties follow distance rank. The first step adds authors at fixed order. The second admits larger teams.','在大图的五近邻里，这一对共有联系最多，并列时按近邻顺序取第一位。先固定阶数扩展作者范围，再放宽团队人数上限。');
 const trace='<section class="localStory evidenceStory"><div class="eyebrow">'+metric+'</div><h2>'+nameOf(focus.i)+' &amp; '+nameOf(partner)+'</h2><div class="localCounts">'+
 [L('Selected · ','小图 · ')+cap,L('Registry · ','全库 · ')+cap,L('Registry · ','全库 · ')+big].map((text,i)=>'<div><b>'+fmt(evidence[i])+'</b><span>'+text+'</span></div>').join('')+'</div>'+
 '<p><strong>'+L(fmt(evidence[3])+' of '+fmt(evidence[2])+' shared contacts lie outside the selection. ',fmt(evidence[2])+' 位共有联系中有 '+fmt(evidence[3])+' 位在样本之外。')+'</strong>'+explain+'</p></section>';
 const minutes=(part.seconds/60).toFixed(1);

 $('main').innerHTML='<div class="content localPage"><div class="topline"><div><div class="eyebrow">CSCN 2.0.0 · '+L('Local fits','局部拟合')+'</div><h1>'+title+'</h1></div>'+shareButton()+'</div>'+
 '<div class="localPicker"><div class="seg">'+buttons+'</div><select id="localPerson" aria-label="'+L('Focal author','中心作者')+'">'+names+'</select></div>'+
 '<div class="localLead">'+L('Full evaluates all '+fmt(part.possible)+' possible edges on '+part.n+' authors. ','Full 在 '+part.n+' 人的小图上枚举全部 '+fmt(part.possible)+' 条可能超边。')+
 L('SCALE fits all 26,672 authors. Follow the same '+rows.length+' active authors in both plots.','SCALE 拟合全库 26,672 人。两图对照同一批在该角色均有记录的 '+rows.length+' 位作者。')+'</div>'+
 '<div class="between localResult"><strong>'+nameOf(focus.i)+' · '+shared.length+' / 5 '+L('neighbors in common','位共同近邻')+'</strong><span>'+L('Average','平均')+' '+otherN.toFixed(2)+' / 5</span></div>'+
 '<div class="localPair">'+marks.map(plot).join('')+'</div>'+
 '<div class="localOptions"><label class="line"><input type="checkbox" id="localContext" checked>'+L('Show the large network in the background','显示大图背景')+'</label><span>'+L('Choose a dot or a name. White marks shared neighbors.','点击散点或姓名，白色为共同近邻。')+'</span></div>'+
 '<div class="localStory"><p class="localNote">'+L('The number beside each neighbor counts '+['collaborators','citing authors','cited authors'][r]+' shared with '+nameOf(focus.i)+' outside the selected '+part.n+' authors. Both lists use records from the large network for these counts.','近邻姓名后的数字表示这位近邻与 '+nameOf(focus.i)+' 在这 '+part.n+' 人之外共同拥有的'+['合作者','施引作者','被引作者'][r]+'人数。两列的统计都使用大图记录。')+'</p></div>'+
 trace+
 '<div class="localStory"><h2>'+L('Which edges reach this neighborhood?','哪些超边进入了这个邻域？')+'</h2><p>'+L('Start with every hyperedge touching the selected authors. Apply the lower order limit, then require every participant to belong to the neighborhood.','从所有涉及这批作者的超边开始，先降低阶数上限，再要求整条超边的成员都在邻域内。')+'</p><div class="localCounts">'+
 [L('All incident edges','所有相关超边'),L('After limiting order','降低阶数后'),L('Complete local edges','仅局部完整超边')].map((x,j)=>'<div><b>'+fmt(counts[2-j])+'</b><span>'+x+'</span></div>').join('')+'</div>'+
 '<p>'+L('Full took '+minutes+' minutes for the selected start. Large SCALE took '+(r?'30.4 minutes':'38.3 seconds')+' including preparation. The networks and order limits differ, so these times do not measure speedup on a common task.','小图 Full 选中解的单次用时为 '+minutes+' 分钟。全图 SCALE 含准备阶段用时 '+(r?'30.4 分钟':'38.3 秒')+'。两组数据的作者范围和阶数上限不同，这些时间不能当作同一任务的加速比。')+'</p>'+
 '<p>'+L(r?'The same 256 authors fill both citation roles, 64 per quadrant on each large map. Of these, 205 appear in a cited team and 222 in a citing team inside the small graph.':'The 400 coauthors come from eight equal angular sectors of the large map, 50 per sector. All appear in complete small teams.',r?'同一批 256 位作者在两张引用大图上均为每象限 64 人。小图中有 205 人参与被引，222 人参与施引。':'合作大图按角度等分为八个扇区，每区取 50 位作者，400 人都参加过小图内的完整团队。')+' '+L('Within these quotas we favor frequent participants in low-order teams and exchange authors within sectors to increase coverage. The sample is selected for display. It does not represent a random draw from the registry.','在配额内优先选取参与低阶超边较多的作者，再在同一分区内交换人选以提高覆盖率。这批作者按空间分布选取，不能代表全库随机样本。')+'</p>'+
 (r?'<p>'+L('The small citation fit is nearly one-dimensional. For these same authors, the weaker principal direction in the large fit accounts for '+(r===1?'27.2%':'20.5%')+' of the spread. The selection balances quadrants of the large map, so this figure differs from the share for all active authors. The small tensor fit is sensitive to initialization.','引用小图接近一维。同一批作者在大图中，较弱主方向的方差占比为 '+(r===1?'27.2%':'20.5%')+'。由于按大图象限均衡选人，这个比例与全体活跃作者不同。小图张量拟合对初始值敏感。')+'</p>':'')+
 '<p>'+L('Both fits use ridge regularization. We selected the higher penalized likelihood from two spectral starts of Full. Changing the network also changes order limits and fitting method. Neighbor overlap alone cannot establish accuracy.','两种拟合均只使用岭惩罚。Full 从两组谱初值中选择惩罚似然较高的解。两张网络的阶数上限与估计方式也有差异，不能单凭近邻重合度判断估计精度。')+'</p>'+
 '<p>'+L('Distances and the five nearest neighbors are computed separately in each fit over common active authors. Ties use author ID. The coauthor plots are orthogonally aligned without scaling. The citation plots allow only a joint permutation of the two coordinates. The axes have no shared scientific meaning across fits.','近邻只在两边都活跃的作者中分别计算，等距时按作者编号排序。合作坐标正交对齐，不缩放。引用坐标仅允许在两个角色上同步互换两列。不同拟合中的坐标轴没有共同的学科含义。')+'</p></div>'+footer()+'</div>';
 const canvas=$('localBackdrop'),ctx=canvas.getContext('2d');
 ctx.scale(2,2);ctx.fillStyle='rgba(131,195,217,.17)';
 for(const p of P){
   const pt=p[3+r];if(!pt||Math.max(Math.abs(pt[0]),Math.abs(pt[1]))>lim)continue;
   ctx.fillRect(244.4+pt[0]*154/lim,174.4-pt[1]*154/lim,1.2,1.2);
 }
 $('localContext').checked=!view.hide;
 canvas.style.visibility=view.hide?'hidden':'visible';
 $('localContext').onchange=e=>{view.hide=!e.target.checked;canvas.style.visibility=view.hide?'hidden':'visible';syncUrl()};
 const change=id=>{view.id=id;view.k=0;view.extra=false;syncUrl();localFits()};
 $('localPerson').onchange=e=>{change(+e.target.value);$('localPerson').focus({preventScroll:true})};
 $$('[data-focus]').forEach(el=>el.onclick=()=>change(+el.dataset.focus));
}
