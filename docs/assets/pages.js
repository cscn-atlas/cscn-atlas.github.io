'use strict';
const homepage='https://zgj19stat.github.io/'+(zh?'cn/':'');
const source='https://github.com/zgj19stat/FOLD/tree/2c71e264ca75b8ed959039b5f687b05bf357871c/data';
function shareButton(){return '<button data-share class="secondary">'+ic('link',17)+L('Copy view link','复制视图链接')+'</button>'}
function footer(){return '<footer><div><b>CSCN Atlas</b> · '+L('Cross-Statistics Citation Network','跨统计学引用网络')+' · 2005–2024</div><div><a href="'+source+'">'+L('Source data','数据源')+ic('external',14)+'</a><a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a><a href="'+homepage+'">'+L('Guojun Zhu','祝国隽')+ic('external',14)+'</a></div></footer>'}
function compare(){
 const {r,id,extra}=view,a=info(id,r),s=S[r][id],n=shared[r].length,showMore=extra||(!s&&!!a);
 const select=(i,roleIdx=r)=>addr('compare',{author:P[i][1],r:'ZUV'[roleIdx],...(extra?{more:1}:{})});
 const codes=shared[r], members=P.flatMap((a,i)=>a[2]?[i]:[]).sort((a,b)=>P[a][0].localeCompare(P[b][0]));
 let overlap=s?s[5].filter(j=>s[6].includes(j)).length:0;
 const row=(i,label)=>'<a class="chip '+(i===id?'picked':'')+'" href="'+select(i,i===featured[2]?1:r)+'">'+label+'</a>';
 $('main').innerHTML='<div class="content comparePage"><div class="topline"><div><div class="eyebrow">'+L('Fixed roster · 233 authors','固定名单 · 233 位作者')+'</div><h1>'+L('Same authors, different scales','同一批作者，两种网络尺度')+'</h1></div>'+shareButton()+'</div>'+
 '<div class="controlRow"><div class="seg">'+[0,1,2].map(j=>'<a class="'+(j===r?'chosen':'')+'" href="'+select(id,j)+'">'+role(j)+'</a>').join('')+'</div><div class="chips">'+row(featured[0],'Michael I. Jordan')+row(featured[1],'Jianqing Fan')+row(featured[2],'Alkes L. Price')+'</div><select id="authorPick" aria-label="'+L('Roster member','选择名单内作者')+'">'+members.map(i=>'<option value="'+i+'" '+(i===id?'selected':'')+'>'+nameOf(i)+'</option>').join('')+'</select></div>'+
 '<section class="comparePanel"><div class="compareHead"><div><h2>'+nameOf(id)+'</h2><div class="line">'+(a?dot(r,a[2])+topic(r,a[2]):L('No record in this role','该角色无记录'))+'</div></div>'+
 '<div class="metrics">'+measure((s?s[2]:0)+' → '+fmt(a?a[3]:0),L('Incident hyperedges','参与的超边数'))+
 measure(s?s[3]+' → '+s[4]:'—',L('Norm rank of '+n,n+' 人中范数排名'))+measure(s?overlap+' / 10':'—',L('Shared neighbors','共同近邻'))+'</div></div>'+
 '<div class="paired">'+[0,1].map(j=>'<figure><div class="between"><h3>'+(j?L('Full network','全图拟合'):L('Roster alone','名单内单独拟合'))+'</h3><small>'+(j&&showMore?core[r].length:n)+L(' active',' 位活跃作者')+'</small></div><canvas id="paired'+j+'" aria-label="'+L('Fitted latent positions','潜在位置估计')+'"></canvas><div class="caption" id="cap'+j+'"></div></figure>').join('')+'</div>'+
 '<div class="compareFoot"><span>'+L('The two rings track one author. Select a point to change the focus.','圆环追踪同一位作者，点击散点切换。')+'</span><label><input type="checkbox" id="extra" '+(showMore?'checked ':'')+(!s&&a?'disabled':'')+'>'+L('Include roster members missing from the small fit','补充显示小图缺席的名单成员')+'</label></div></section>'+
 (!s?'<p class="explanation">'+(!a?L('No records for this author in the selected role. Try another role.','此作者在该角色下没有记录，请切换角色。'):L('Every incident edge for this role includes at least one author outside the roster. The full fit recovers this author’s position.','这一角色的每条关联超边都包含名单外作者，只有全图提供了该作者的活跃位置。'))+'</p>':
 '<div class="neighbors">'+[0,1].map(j=>'<section><h3>'+(j?L('Neighbors in the full fit','全图中的近邻'):L('Neighbors in the roster fit','小图中的近邻'))+'</h3><div class="chips">'+s[5+j].map(i=>'<a class="chip '+(s[6-j].includes(i)?'picked':'')+'" href="'+select(i)+'">'+nameOf(i)+'</a>').join('')+'</div></section>').join('')+'</div>')+
 '<p class="explanation">'+L('Ranks and nearest neighbors use the same '+n+' active authors in both fits. Teal marks shared neighbors. Norm ranks measure distance from the origin. They do not measure scholarly influence. Coauthor coordinates are aligned without rescaling. Citation axes may differ between fits.','两次拟合均按共同活跃的 '+n+' 人计算范数排名和近邻。青色表示共同近邻。范数描述离原点的距离，不能衡量学术影响力。合作图只做正交对齐，引用坐标方向可能不同。')+'</p>'+footer()+'</div>';
 $('authorPick').onchange=e=>{location.hash=select(+e.target.value)};
 $('extra').onchange=e=>go('compare',{r:'ZUV'[r],author:P[id][1],...(e.target.checked?{more:1}:{})});
 let hoverId=null,disposed=false;
 const list=[codes,showMore?core[r]:codes],canvas=[$('paired0'),$('paired1')];
 const m=(i,j)=>j?info(i,r):S[r][i],extent=Math.ceil(Math.max(...list.flatMap((ii,j)=>ii.map(i=>Math.max(Math.abs(m(i,j)[0]),Math.abs(m(i,j)[1]))))));
 let hits=[[],[]];
 function draw(){
  if(disposed)return;
  for(let j of [0,1]){
   const c=canvas[j],ctx=c.getContext('2d'),w=c.clientWidth,h=c.clientHeight,d=Math.min(2,devicePixelRatio||1);
   c.width=w*d;c.height=h*d;ctx.scale(d,d);
   const t=(Math.min(w,h)-44)/2/extent,cx=w/2,cy=h/2;
   ctx.font='11px system-ui';ctx.lineWidth=.8;ctx.textAlign='center';
   for(let i of [-extent,-extent/2,0,extent/2,extent]){
    let x=cx+t*i,y=cy-t*i;
    ctx.strokeStyle=i?'#253449':'#53627a';ctx.setLineDash(i?[3,5]:[]);ctx.beginPath();ctx.moveTo(x,22);ctx.lineTo(x,h-22);ctx.moveTo(cx-t*extent,y);ctx.lineTo(cx+t*extent,y);ctx.stroke();
    ctx.fillStyle='#92a4ba';ctx.fillText(i,x,h-5);ctx.fillText(i,cx-t*extent-12,y+3)
   }
   ctx.setLineDash([]);hits[j]=[];
   for(let i of list[j]){
    const xy=m(i,j),x=cx+t*xy[0],y=cy-t*xy[1],col=cols(r,info(i,r)[2]),missing=!S[r][i];
    hits[j].push([x,y,i]);ctx.beginPath();ctx.arc(x,y,missing?4:3.7,0,7);ctx.fillStyle=missing?'#0a1423':hex(col,.85);ctx.fill();ctx.strokeStyle=missing?col:'#081424';ctx.lineWidth=missing?1.5:.65;ctx.stroke()
   }
   for(let focus of [id,hoverId]){
    const q=m(focus,j);if(!q)continue;
    const x=cx+t*q[0],y=cy-t*q[1];
    ctx.fillStyle='#0a1423';ctx.strokeStyle=focus===id?'#fff':'#7bfaeb';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,8,0,7);ctx.fill();ctx.stroke();
    ctx.fillStyle=ctx.strokeStyle;ctx.beginPath();ctx.arc(x,y,3,0,7);ctx.fill();
    const tt=P[focus][0];ctx.font='bold 12px system-ui';let wid=ctx.measureText(tt).width+18;
    const left=Math.max(0,Math.min(w-wid,x-wid/2)),top=y>49?y-40:y+15;ctx.fillStyle='#142036';ctx.beginPath();ctx.roundRect(left,top,wid,23,5);ctx.fill();ctx.fillStyle='#fff';ctx.fillText(tt,left+wid/2,top+16)
   }
   let q=m(id,j);$('cap'+j).textContent=q?'('+q[0].toFixed(2)+', '+q[1].toFixed(2)+')   ·   '+L('Norm ','范数 ')+Math.hypot(q[0],q[1]).toFixed(2):L('No complete team in this fit','该拟合中没有完整团队记录')
  }
 }
 canvas.forEach((c,j)=>{
  const nearest=e=>{let box=c.getBoundingClientRect(),best=null,d=105;for(let [x,y,i] of hits[j]){let a=(e.clientX-box.left-x)**2+(e.clientY-box.top-y)**2;if(a<d){d=a;best=i}}return best};
  c.onpointermove=e=>{let i=nearest(e);if(i!==hoverId){hoverId=i;draw()}};
  c.onpointerleave=()=>{hoverId=null;draw()};
  c.onclick=e=>{let i=nearest(e);if(i!=null)location.hash=select(i)}
 });
 const obs=new ResizeObserver(draw);canvas.forEach(c=>obs.observe(c));draw();dispose=()=>{disposed=true;obs.disconnect()}
}
function findings(){
 const {n,a,b,activeOnly}=view;
 const ct=caps.find(v=>v[0]===a&&v[1]===b),line=(label,v,m,c,t)=>'<div class="bar"><div class="between"><span>'+label+'</span><b>'+t+'</b></div><div><i style="width:'+100*v/m+'%;background:'+c+'"></i></div></div>';
 const opt=(key,v)=>'<div class="seg">'+[2,5].map(i=>'<button data-set="'+key+'" data-value="'+i+'" class="'+(i===v?'chosen':'')+'">'+i+'</button>').join('')+'</div>';
 const block=(i,h,d,v)=>'<section class="finding"><div><div class="eyebrow">0'+i+' / 03</div><h2>'+h+'</h2><p>'+d+'</p></div><div class="experiment">'+v+'</div></section>';
 $('main').innerHTML='<div class="content"><div class="topline"><div><div class="eyebrow">CSCN · 2005–2024</div><h1>'+L('What changes with scale?','网络规模如何改变研究发现？')+'</h1></div>'+shareButton()+'</div>'+
 block(1,L('Who disappears from a two-author network?','如果只看双人论文，谁会消失？'),L('Keeping only two-author teams removes 12,914 active coauthors. The loss ranges from 32% in the econometrics community to 75% in the computational biology community. Move the slider to bring larger teams back.','只保留双人合作时，12,914 位活跃作者会消失。计量经济学组损失约 32%，计算生物学组损失约 75%。拖动滑杆，逐步加入更大的团队。'),
 '<label class="between" for="order">'+L('Maximum team size','最大团队人数')+'<b id="orderN">'+n+'</b></label><input type="range" id="order" min="2" max="9" value="'+n+'"><div class="between ticks"><span>2</span><span>9</span></div><div id="orderBars"></div>')+
 block(2,L('A ranking that reverses','一项发生反转的排名'),L('Hui Zou and Trevor Hastie coauthored the elastic net paper. Change the maximum number of authors allowed on each side of a citation. With both limits at five, 316 authors cite Hastie only through the three-author paper on the graphical lasso.','Hui Zou 和 Trevor Hastie 共同发表了弹性网论文。改变引用两端的人数上限，看看两人的不同引用作者数。两端均为五人时，316 位作者仅通过三人合著的图形套索论文引用 Hastie。'),
 '<div class="capRow"><label>'+L('Cited team limit','被引团队上限')+opt('a',a)+'</label><label>'+L('Citing team limit','施引团队上限')+opt('b',b)+'</label></div><div class="tablehead">'+L('Distinct citing authors','不同引用作者数')+'</div>'+line('Trevor Hastie',ct[2],2500,'#6ee6d1',fmt(ct[2]))+line('Hui Zou',ct[3],2500,'#ffb581',fmt(ct[3]))+'<p>'+L((ct[2]>ct[3]?'Hastie':'Zou')+' leads by '+Math.abs(ct[2]-ct[3])+' authors.',(ct[2]>ct[3]?'Hastie':'Zou')+' 领先 '+Math.abs(ct[2]-ct[3])+' 人。')+'</p>')+
 block(3,L('Can a larger graph recover a missing member?','更大的网络能找回缺失的作者吗？'),L('We hid the same internal teams in both fits. Each score is the mean share of alternative members ranked below the true author. The coauthorship gain persists with active candidates. The citation result depends on the role. Restricted training counts alone beat both citation fits on all candidates.','两次拟合遮住相同的内部团队，得分是真实成员排在备选者之前的平均比例。限制在活跃候选人后，合作端仍有提升，引用两端的表现不同。使用全部候选人时，只按小图训练次数排序就超过了两次引用拟合。'),
 '<label class="line"><input type="checkbox" id="active" '+(activeOnly?'checked':'')+'>'+L('Only candidates active in roster training','只比较小图训练中活跃的候选人')+'</label><table><thead><tr><th>'+L('Role','角色')+'</th><th>'+L('Roster','小图')+'</th><th>'+L('Full','全图')+'</th><th>'+L('Change','变化')+'</th></tr></thead><tbody>'+checks.map((v,j)=>{const x=activeOnly?2:0,delta=v[x+1]-v[x];return '<tr><td>'+role(j)+'</td><td>'+pc(v[x])+'</td><td>'+pc(v[x+1])+'</td><td style="color:'+(delta<0?'#ff9689':'#72e2ce')+'">'+(delta>0?'+':'')+(100*delta).toFixed(1)+' '+L('pp','百分点')+'</td></tr>'}).join('')+'</tbody></table><p class="note">'+L('One fixed split · 60 coauthorship and 126 citation hyperedges. Slots from the same team are dependent.','单次固定留出 · 60 条合作超边和 126 条引用超边，同一团队内多个位置相互依赖。')+'</p>')+footer()+'</div>';
 function bars(){
   const w=orders[view.n-2];$('orderN').textContent=view.n;
   $('orderBars').innerHTML=line(L('Active coauthors','活跃合作者'),w[2],23708,'#6ee6d1',fmt(w[2]))+line(L('Largest connected component','最大连通分量'),w[3],23708,'#a1a2ff',fmt(w[3]))+line(L('Distinct teams','不同合作团队'),orders.slice(0,view.n-1).reduce((s,q)=>s+q[1],0),23848,'#ffb581',fmt(orders.slice(0,view.n-1).reduce((s,q)=>s+q[1],0)))
 }
 bars();$('order').oninput=e=>{view.n=+e.target.value;bars();syncUrl()};
 $$('[data-set]').forEach(el=>el.onclick=()=>{view[el.dataset.set]=+el.dataset.value;syncUrl();findings();document.querySelector('[data-set="'+el.dataset.set+'"][data-value="'+el.dataset.value+'"]').focus({preventScroll:true})});
 $('active').onchange=e=>{view.activeOnly=e.target.checked;syncUrl();findings();$('active').focus({preventScroll:true})}
}

function about(){
 const section=(h,t)=>'<section><h2>'+h+'</h2><p>'+t+'</p></section>';
 $('main').innerHTML='<div class="content"><article class="aboutBody"><div class="eyebrow">'+L('Data and methods','数据与方法')+'</div><h1>CSCN Atlas</h1><p class="standfirst">'+L('An interactive study of coauthorship and citation in the Cross-Statistics Citation Network.','一个探索跨统计学引用网络（CSCN）中合作和引用关系的交互式研究网站。')+'</p><div class="metrics">'+measure('27,663',L('Authors','作者'))+measure('44,004',L('Papers','论文'))+measure('42',L('Venues','期刊与会议'))+'</div>'+
 section(L('Reading the maps','如何读图'),L('Each dot on the coauthorship map represents an author. Lines connect people who published together. We bundle lines between groups and use a force layout within each group. The map shows 18,278 authors in the eleven largest groups. Peer counts include collaborators outside the map. Play the team-size sequence to add larger teams to the same fixed layout. The slider filters observed links and keeps the full-fit groups fixed. Author profiles always use all team sizes. Choose Latent space to see all active authors in the two fitted dimensions. A position near the edge does not measure academic influence.','合作地图中每个点代表一位作者，线条连接发表过共同论文的人。社区间连线经过捆绑，社区内采用力导向布局。地图展示 11 个主要社区的 18,278 人，同行计数也包括地图外的合作者。人数滑杆仅筛选观测团队，社区和布局保持固定。作者详情显示全部保留的团队。切换到潜在空间可查看所有活跃作者的二维拟合坐标。离原点的远近不能衡量学术影响力。'))+
 section(L('One author, two citation roles','一个作者，两种引用角色'),L('A band connects the cited and citing groups of the same people. Its width counts authors. The ribbons cover 13,064 authors in the nine largest groups on both sides. Group totals in the side panel include authors active on only one side. Membership reflects this corpus and this particular fit.','色带连接同一批作者在被引和施引两侧的分组，宽度按作者人数计算。图中共有 13,064 位两侧都在九个主要社区之内的作者。侧栏中的社区人数包括只在一侧活跃的作者。社区归属取决于语料范围和本次拟合。'))+
 section(L('Which teams count?','保留了哪些团队？'),L('The 2005–2024 corpus includes papers from other fields through their citations to or from statistics papers. We count distinct teams of two to nine coauthors. For citations, we remove authors shared by both papers and keep one to five authors per side. Each ordered pair of remaining sets counts once. The comparison uses the 233-author FOLD roster but keeps only complete teams. FOLD’s original truncated teams follow a different rule.','2005–2024 年的语料通过与统计学论文的引用关系纳入其他领域论文。合作图保留 2 至 9 人的不同团队。引用图移除两篇论文的共同作者后，两端分别保留 1 至 5 人，每种有序团队组合计一次。尺度对比沿用 FOLD 的 233 人名单，只保留完整团队，与原 FOLD 的团队截断规则不同。'))+
 section(L('Estimation and interpretation','估计与解释'),L('SCALE fits a degree-adjusted inner-product model for coauthorship and an order-adjusted tensor model for citation. Both use two coordinates and ridge regularization. The restricted coauthor fit is orthogonally aligned without rescaling. We compare neighborhoods only among authors active in both fits. Coverage and held-out scores are exploratory. One split cannot establish a general prediction gain.','合作端拟合带度参数的内积模型，引用端拟合按阶调整的张量模型，均使用 SCALE、二维坐标和岭惩罚。合作小图做正交对齐，不改变比例。近邻仅在两次拟合中共同活跃的作者中比较。覆盖率分析和单次留出检查属于探索性结果，无法推断普遍预测收益。'))+
 section(L('Communities and labels','社区与标签'),L('After fitting, we weight observed teams by the sigmoid of their fitted interaction. Each coauthor pair receives this weight divided by team size minus one. Cited–citing pairs divide by the product of both sizes. We use weighted Leiden modularity with resolutions 0.5 and 1. Field labels use 16 exploratory vocabularies. We first exclude all papers by the two hubs and compare the share of authors using each vocabulary inside and outside the group. A candidate must lead by at least ten percentage points. We check for at least two matching titles per hub, combining two areas when the hubs differ or when two qualifying contrasts are close. Labels summarize a community and can cover several topics. Hub labels use the most distinct peers, with incident counts and identifier breaking ties.','拟合后按交互项的 sigmoid 值给观测团队赋权。合作关系权重再除以团队人数减一，引用关系除以两端人数的乘积。用加权 Leiden 模块度划分社区，分辨率为 0.5 和 1。我们从标题中整理了 16 个研究方向的词表。先去掉两位枢纽署名的全部论文，再比较各方向在仍有论文的组内外作者中的覆盖率。组内须至少高出 10 个百分点，最终标签须在两位枢纽各自的论文中至少匹配两个标题。两人方向不同或两个方向的差距接近时可以并列。标签概括社区，不能代表每位成员。枢纽按不同同行人数排序，再依次按超边数和作者编号打破平局。'))+
 section(L('Data and attribution','来源与许可'),L('Derived from the Cross-Statistics Citation Network by Guojun Zhu, Haofei Wang and Mingyang Ren. The atlas recomputes complete hyperedges, fitted positions, groups and summaries. We retain the released identifiers. T. Cai [15d36] displays an initial and identifier suffix because bylines vary. All search and chart interaction runs locally in your browser.','原始数据为祝国隽、王浩飞、任明旸发布的跨统计学引用网络。本站重新整理了完整超边、拟合坐标、社区和摘要。作者沿用原始编号。由于署名存在差异，T. Cai [15d36] 用名字首字母和编号后缀标明。所有搜索和图表交互都在浏览器本地运行。')+'<br><br><a href="'+source+'">'+L('CSCN on GitHub','GitHub 数据源')+ic('external',14)+'</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · <a href="https://doi.org/10.1038/s41598-019-41695-z">'+L('Leiden algorithm','Leiden 算法')+ic('external',14)+'</a>')+
 '</article>'+footer()+'</div>'
}
function guide(){
 const dlg=$('guide');
 const slides=[
 [L('Follow a collaborator','追踪一位合作者'),L('Michael I. Jordan has 133 collaborators in the full network. Of his 90 teams, only four are entirely within the 233-person roster. Compare his fitted position and nearest neighbors.','Michael I. Jordan 在全图有 133 位合作者。他的 90 个合作团队中，只有 4 个全部在名单内。对比他的潜在坐标与最近邻。'),'compare?author='+P[featured[0]][1],'4 → 90'],
 [L('Find a missing community','寻找消失的社区'),L('The cited computational biology group contains 24 authors on the roster. None has a qualifying citation entirely within that roster. Follow Alkes L. Price from zero to 112 cited hyperedges.','被引侧计算生物学社区有 24 位名单成员，没人拥有完全在名单内的合格引用超边。看看 Alkes L. Price 的被引超边数如何从 0 增加到 112。'),'compare?r=U&more=1&author='+P[featured[2]][1],'0 → 24'],
 [L('Follow a change of role','从被引到施引'),L('Of 1,066 high-dimensional regression authors on the cited side with both roles displayed, 531 stay in that group when citing. Select a ribbon to see the authors behind the overlap.','图中被引端高维回归组的 1,066 位双侧作者中，531 位在施引时仍属于此组。点击色带即可查看成员。'),'citations?group=8','49.8%'],
 [L('Reverse a ranking','反转两位作者的排名'),L('Compare Hui Zou and Trevor Hastie. Start at two authors per side, then increase only the cited team limit to five.','比较 Hui Zou 和 Trevor Hastie。先把两侧都限制为两人，再仅放宽被引侧到五人。'),'findings?a=2&b=2','2 × 2']
 ];let i=0;
 function update(){
  const [title,body,hash,num]=slides[i];dlg.innerHTML='<div class="guideBox"><div class="between"><div class="eyebrow">'+L('Guided tour','探索导览')+' · '+(i+1)+' / 4</div>'+btn('close','guideX',L('Close','关闭'))+'</div><div class="giant">'+num+'</div><h2>'+title+'</h2><p>'+body+'</p><div class="between"><div class="line">'+btn('back','prev',L('Previous','上一页'))+btn('arrow','next',L('Next','下一页'))+'</div><a class="primary" id="jump" href="#'+hash+'">'+L('Explore this view','进入此视图')+ic('arrow',16)+'</a></div></div>';
  $('guideX').onclick=$('jump').onclick=()=>dlg.close();$('prev').onclick=()=>{i=(i+3)%4;update()};$('next').onclick=()=>{i=(i+1)%4;update()}
 }
 update();dlg.showModal()
}
render();
