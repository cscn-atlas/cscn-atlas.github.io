/* The contact paths use the fixed large-fit lists. The holdout tables use separate fits. */
function sourceChart(active) {
  const rows = ['Z','U','V'].map((key,r) => {
    const part = window.CSCN.local[key];
    const traces = part.people.flatMap(author => author.trace);
    const added = traces.filter(t=>!t[0] && t[1]).length;
    const larger = traces.filter(t=>!t[1] && t[2]).length;
    const n = added + larger;
    if (n !== part.gain) throw Error('Contact totals differ');
    return '<div class="sourceRow'+(active===r?' current':'')+'" data-role="'+key+'">'+
      '<div class="sourceLabel"><strong>'+role(r)+'</strong><small>'+fmt(n)+L(' new pairs',' 对新增联系')+'</small></div>'+
      '<div class="sourceTrack" style="--cut:'+pc(added/n,5)+'" aria-hidden="true"><i></i><i></i></div>'+
      '<div class="sourceNum first">'+fmt(added)+' <b>'+pc(added/n)+'</b></div>'+
      '<div class="sourceNum second">'+fmt(larger)+' <b>'+pc(larger/n)+'</b></div></div>';
  });
  return '<div id="sources" class="sources" data-step="2">'+
    '<div class="between"><h3>'+L('Where do new links come from?','新增联系从哪里来？')+'</h3>'+
    '<button id="sourcePlay" class="secondary"></button></div>'+
    '<p>'+L('We keep each author’s five SCALE neighbors fixed. Each ordered pair counts once, when its first shared contact appears. These shares depend on adding authors first. Of 2,000 coauthor pairs from Full, 788 shared a collaborator across the registry, compared with 576 from SCALE. Among all ordered pairs of active authors in the local cited and citing rosters, larger teams accounted for 43.5% and 44.1% of new links. These counts describe the data and cannot rank the fits.',
      '固定每位作者在大图中的五位近邻。每个有序近邻对只在首次出现共同联系人时计一次。比例取决于先增加作者再提高人数上限的顺序。在全库中，Full 的 2,000 对合作近邻有 788 对存在共同合作者，SCALE 有 576 对。在局部被引和施引两侧各自全部活跃作者的有序配对中，提高人数上限分别带来 43.5% 和 44.1% 的新增联系。这些计数描述数据，无法判断哪个拟合更准确。')+'</p>'+
    '<div class="sourceSteps">'+[L('Local network','局部网络'), L('More authors','扩大作者范围'), L('Larger teams','提高人数上限')].map((v,i)=>
    '<button type="button" data-step="'+i+'" aria-pressed="false"><i></i>'+v+'</button>').join('')+'</div>'+
    '<div class="sourceHead" aria-hidden="true"><span>'+L('Role','角色')+'</span><span>'+L('Share of new pairs','新增联系占比')+'</span><span>'+L('More authors','扩大作者范围')+'</span><span>'+L('Larger teams','提高人数上限')+'</span></div>'+
    '<div class="sourceBody">'+rows.join('')+'</div>'+
    '<div id="sourceNote" aria-live="polite"></div></div>';
}

function sourceStage(s) {
  const box=$('sources');
  box.dataset.step=s;
  for (const b of box.querySelectorAll('[data-step]')) b.setAttribute('aria-pressed',+b.dataset.step===s);
  $('sourceNote').textContent=[
    L('We start with pairs that share no contact in the local network. The numbers show how these pairs will split as the network grows.',
      '从局部网络中没有共同联系人的近邻对开始。右侧数字列出扩展后首次出现联系的两种来源。'),
    L('First add all authors, keeping teams of up to four for coauthorship and two per side for citations.',
      '先加入全库作者。合作团队仍限四人，引用两端仍各限两人。'),
    L('Next allow ten coauthors and five authors per citation side. Larger teams reveal about two in five new links in each citation role, versus one in eight for coauthorship.',
      '再把合作团队放宽到十人，引用两端各放宽到五人。引用两侧各有约五分之二的新增联系需要更大的团队，合作网络中这一比例约为八分之一。')
  ][s];
}

function validationPanel(){
  const d=window.CSCNValidation;
  const labels=[L('Orders 2–10','二至十阶'),L('Orders 5–10','五至十阶')];
  const cap=Math.ceil(Math.max(...d.loss.map(row=>row[4]))/10)*10;
  const minimum=i=>Math.min(...d.loss.map(row=>row[i+3])).toFixed(2);
  const table=(name,columns,rows,layout='valWide')=>'<div class="valScroll '+layout+'" tabindex="0" role="region" aria-label="'+name+'">'+
    '<table><caption>'+name+'</caption><thead><tr>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(row=>'<tr><th scope="row">'+row[0]+'</th>'+row.slice(1).map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+
    '</tbody></table></div>';
  const chart=d.loss.map((row,i)=>'<div class="boundRow"><span>'+L('Split ','划分 ')+(i+1)+'</span><div>'+
    row.slice(3).map((v,j)=>'<div class="boundLine"><i style="--v:'+(100*v/cap)+'%"></i><b><span class="visuallyHidden">'+labels[j]+' </span>'+v.toFixed(2)+'×</b></div>').join('')+
    '</div></div>').join('');
  const fullLoss=table(L('D.4 · Coauthorship','D.4 · 合作网络'),
    [L('Split','划分'),L('Possible','可能团队数'),'SCALE','Uniform','2–10','5–10'],
    d.loss.map(([n,a,b,c,h],i)=>[i+1,fmt(n),a.toFixed(3),fmt(b),c.toFixed(2),h.toFixed(2)]));
  const loss=fullLoss+'<div class="lossMobile"><h4>'+L('D.4 · Coauthorship','D.4 · 合作网络')+'</h4>'+
    d.loss.map(([n,a,b,c,h],i)=>'<div><b>'+L('Split ','划分 ')+(i+1)+'</b><span>'+L('Possible teams','可能团队数')+' '+fmt(n)+'</span>'+
      '<span>SCALE <b>'+a.toFixed(3)+'</b></span><span>Uniform <b>'+fmt(b)+'</b></span>'+
      '<span>2–10 <b>'+c.toFixed(2)+'×</b></span><span>5–10 <b>'+h.toFixed(2)+'×</b></span></div>').join('')+'</div>';
  const keys=[L('Role','角色'),'SCALE','Uniform',L('Frequency','频次'),L('Eligible','可匹配'), 'SCALE','Uniform'];
  const rows=d.recovery.map((v,i)=>[role([0,1,2,1,2][i]),...v.map(x=>x.toFixed(2))]);
  const wide=(name,values)=>table(name,keys,values).replace('<thead>','<thead><tr><td></td><th colspan="3" scope="colgroup">'+L('Top ten','前十命中率')+'</th><th colspan="3" scope="colgroup">'+L('Same frequency','同频比较')+'</th></tr>');
  const w=d.paper_weighted.map(x=>x.toFixed(2)+'%');
  const recovery=(name,values)=>{
    const heads=[L('Measure','指标'), ...values.map(r=>r[0])];
    const lines=keys.slice(1).map((label,i)=>[label,...values.map(row=>row[i+1])]);
    const group=label=>'<tr class="metricBand"><th colspan="'+heads.length+'" scope="rowgroup">'+label+'</th></tr>';
    const compact=table(name,heads,lines,'valCompact')
      .replace('<tbody>','<tbody>'+group(L('Top ten','前十命中率')))
      .replace('<tr><th scope="row">'+keys[4]+'</th>',group(L('Same frequency','同频比较'))+'<tr><th scope="row">'+keys[4]+'</th>');
    return wide(name,values)+compact;
  };
  return '<section id="validation"><div class="eyebrow">'+L('Supplement D.7 · Held-out data','补充材料 D.7 · 留出数据')+'</div>'+
    '<h2>'+L('Predictive validation','留出验证')+'</h2><p>'+
    L('For each of five overlapping splits we set aside about 10% of possible teams or team pairs. We refitted SCALE and Uniform with the same starting values and nominal budgets. The maps use the full data.',
      '每次在可能的团队或团队对中留出约 10%，共做五次允许重叠的划分。每次用相同的初值和名义抽样预算重新拟合 SCALE 和 Uniform。地图仍使用全数据拟合。')+'</p>'+
    '<div class="boundChart"><h3>'+L('Coauthorship · test loss ratio','合作网络 · 测试损失比')+'</h3>'+
    '<p>'+L('Lower bounds for Uniform divided by SCALE. A value above 1 favors SCALE.',
      'Uniform 相对于 SCALE 的损失比下界。下界大于 1 表示 SCALE 的损失更低。')+'</p>'+
    '<div class="boundKeys"><i></i>'+labels[0]+'<i></i>'+labels[1]+'</div>'+chart+
    '<p class="boundResult">'+L('Across the five splits, the smallest reported bounds were <b>'+minimum(0)+'×</b> for orders 2–10 combined and <b>'+minimum(1)+'×</b> for orders 5–10 combined.',
      '五次划分中，二至十阶合计的损失比下界最低为 <b>'+minimum(0)+' 倍</b>，五至十阶合计最低为 <b>'+minimum(1)+' 倍</b>。')+'</p></div>'+
    '<p>'+L('The comparison sums negative log likelihoods over each range before taking the ratio. Losses on observed test teams differed by less than 3% in every split. The gap came from teams that never appeared.',
      '在每个阶数范围内，先将测试负对数似然相加，再计算比值。每次划分中，两种方法在实际出现的测试团队上的损失相差不到 3%。差距主要来自未出现的团队。')+'</p>'+
    '<details id="lossDetails"><summary>'+L('How the bounds work · Table D.4','损失界的计算方法 · 表 D.4')+'</summary>'+
    '<p>'+L('After seeing large Uniform probabilities, we ranked authors by the number of distinct training teams and examined teams of five to ten among the top 30. None of these test teams appeared. Possible and expected counts refer to that subset. The loss ratio bounds cover all test teams in each order range, rounded down.',
      '观察到 Uniform 给出较高概率后，我们按训练团队数选取最活跃的 30 位作者，检查由他们组成的五至十人团队。测试区中没有实际出现的此类团队。可能团队数和两种方法的预期团队数仅针对这一子集。损失比下界覆盖对应阶数范围内的所有测试团队，向下截取两位小数。')+'</p>'+loss+
    '<p>'+L('Both losses include every observed test team. For Uniform we add only the loss on absent test teams in this subset. All omitted terms are nonnegative. For SCALE we bound the absent loss by the sum of fitted odds over all possible teams, using the recursion in the paper. Dividing the first bound by the second gives a lower bound on the loss ratio.',
      '两法都计入全部已观察测试团队的损失。Uniform 仅加上上述子集内未出现团队的测试损失，其余各项非负。SCALE 用所有可能团队的拟合赔率之和控制未出现团队的损失，并用论文中的递推求界。前者的下界除以后者的上界，就得到损失比下界。')+'</p></details>'+
    '<p class="constantModel">'+L('A separate check assigns one probability to each team size, using its training count divided by 90% of all possible teams of that size. At sizes five to ten, the SCALE loss on present test teams alone exceeded the estimated total loss of this baseline in all five splits. We used the nominal 10% test fraction to estimate how many teams were absent.',
      '另按每个团队人数设定一个常数概率，等于该阶训练团队数除以该阶可能团队总数的 90%。在五至十人团队上，五次划分中 SCALE 仅在已出现测试团队上的损失就超过这一基线的估计总损失。未出现团队的数量按名义测试比例 10% 估算。')+'</p>'+
    '<details id="recoveryDetails"><summary>'+L('Can we recover a missing author? · Table D.5','能否找回被遮住的作者？· 表 D.5')+'</summary>'+
    '<p>'+L('Hide one author at a time, keeping the other authors and their roles fixed. Top ten measures how often the missing author ranks among the first ten, averaging over ties. Eligible is the share of queries with another candidate of the same positive training frequency in that role. SCALE and Uniform win rates in this group count ties as half.',
      '每次遮住一位作者，固定其余成员和角色。前十命中率衡量该作者进入前十名的比例，并列时取平均。可匹配比例指有其他候选人在该角色的训练频次与目标相同且大于零的题目占比。同频胜率比较目标与这些候选人的排序，平局计半分。')+'</p>'+
    recovery(L('D.5 · Five hyperedge splits (%)','D.5 · 五次超边划分（%）'),rows.slice(0,3))+
    '<p>'+L('Queries carry equal weight within a split, and each split carries equal weight. For coauthors SCALE led on both measures in all five splits. For citations, frequency led on top-ten hits. On the citing side, Uniform beat SCALE on this measure in all five splits and in the paper split. Among authors with the same training frequency, SCALE had the higher win rate in '+d.matched_wins[1]+' of five splits on the cited side and '+d.matched_wins[2]+' of five on the citing side.',
      '每次划分内各题等权，五次划分等权。合作图中 SCALE 在五次划分的两项指标上均领先。引用两侧按频次排序的前十命中率最高。施引侧的五次超边划分和按论文划分中，Uniform 的前十命中率均高于 SCALE。比较同频作者时，五次划分中 SCALE 的胜率高于 Uniform 的次数在被引侧为 '+d.matched_wins[1]+' 次，在施引侧为 '+d.matched_wins[2]+' 次。')+'</p>'+
    '<p>'+L('On average, '+d.shared_paper+'% of test pairs shared a citing paper with a training pair. We also held out whole citing papers once. Of '+fmt(d.pairs+d.duplicate)+' pairs, '+fmt(d.duplicate)+' also appeared in training and stayed there. The remaining '+fmt(d.pairs)+' came from '+fmt(d.papers)+' papers.',
      '平均有 '+d.shared_paper+'% 的测试团队对与训练团队对出自同一篇施引论文。为此又按整篇施引论文留出一次。'+fmt(d.pairs+d.duplicate)+' 个团队对中有 '+fmt(d.duplicate)+' 个也出现在训练论文中，仍归入训练集。余下 '+fmt(d.pairs)+' 个来自 '+fmt(d.papers)+' 篇论文。')+'</p>'+
    recovery(L('D.5 · One split by citing paper (%)','D.5 · 按施引论文划分一次（%）'),rows.slice(3))+
    '<p>'+L('The table weights queries equally. Giving each paper with eligible queries equal weight gives '+w[0]+' for SCALE and '+w[1]+' for Uniform on the cited side. On the citing side the rates are '+w[2]+' and '+w[3]+', respectively.',
      '表内按题等权。改为有可匹配题目的论文等权后，被引侧 SCALE 和 Uniform 的同频胜率分别为 '+w[0]+' 和 '+w[1]+'，施引侧分别为 '+w[2]+' 和 '+w[3]+'。')+'</p></details></section>';
}
