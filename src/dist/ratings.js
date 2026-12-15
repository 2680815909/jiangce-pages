let smallSide=0,depth=100,analysisKey='',rating=null,background=null,progressValue=0,analysisError=''
const mean=(a,fn)=>sum(a.map(fn))/a.length
const ratingKey=()=>JSON.stringify([ts[0],depth])
const poolLink=q=>refLink('https://sanzhan.slgsim.com'+q.url,'三略库 · '+q.alias)+'　'+refLink('https://junshipt.cn'+q.other,'军师配将台 · '+q.otherName)
function selectSide(i){smallSide=i;render()}
function mobileTeams(){
 return '<div class="mobileTeams">'+html(ts,(t,i)=>btn(side[i]+' · '+esc(t.name),'selectSide('+i+')','team'+i+(i===smallSide?' here':'')))+icon('swap','swap()','交换双方阵容')+'</div>'
}
function gradeBox(n){
 return '<strong class="scoreNum">'+n.toFixed(1)+'<small> / 100</small></strong>'
}
function webChart(v,other,labels){
 const xy=(j,r)=>[176+Math.sin(j*Math.PI/3)*r,132-Math.cos(j*Math.PI/3)*r].map(n=>+n.toFixed(2))
 const points=values=>values.map((n,i)=>xy(i,n*.94).join(',')).join(' ')
 return `<div class="radar"><svg viewBox="0 0 352 264" role="img" aria-label="${html(RADAR,(n,i)=>n+' '+v[i].toFixed(1)+'，对比 '+other[i].toFixed(1)+'。')}">
 ${html([100,80,60,40,20],(n,j)=>'<polygon points="'+points(RADAR.map(()=>n))+'" fill="'+(j%2?'#fcfcf8':'#f5f6ef')+'" stroke="#d8dfd5"/>')}
 ${html(RADAR,(_,i)=>{let [x,y]=xy(i,94);return '<line x1="176" y1="132" x2="'+x+'" y2="'+y+'" stroke="#dae1d9"/>'})}
 <polygon points="${points(other)}" stroke="#b87b36" stroke-dasharray="5 3" stroke-width="2" fill="#d7a25320"/>
 <polygon points="${points(v)}" stroke="#0e7266" stroke-width="2.4" fill="#0d8c782e"/>
 ${html(RADAR,(name,i)=>{let [x,y]=xy(i,119),[cx,cy]=xy(i,v[i]*.94);return `<g><title>${name}　${labels[0]} ${v[i].toFixed(1)}　${labels[1]} ${other[i].toFixed(1)}</title><circle cx="${cx}" cy="${cy}" r="3.6" stroke="white" stroke-width="1.2" fill="#0e7266"/><text x="${x+(i>0&&i<3?19:i>3?-19:0)}" y="${y+5}" text-anchor="middle" fill="#293e38" font-size="15">${name} <tspan font-weight="700" fill="#146459">${Math.round(v[i])}</tspan></text></g>`})}</svg>
 <div class="legend"><span>${labels[0]}</span><span>${labels[1]}</span></div></div>`
}
function ratingHelp(){
 modal('评分依据',`<h3>对阵分与综合分</h3><p>对阵分 = 70 ×（胜率 + 0.5 × 平率）+ 15 ×（我方余兵率 + 敌方兵损率）。分值在 0 到 100 之间，双方之和为 100，50 表示势均力敌。</p>
 <p>综合分取下列 12 个对阵分的算术平均，每队权重 1/12。使用我方当前配置，对手统一 50 级、零红度、满级战法、3 万兵、100 士气，使用模型默认加点和兵书。固定随机种子，改配置可复测。统一对手沿用所选剧本的基础规则，不带自选特性，跨赛季模板仅供对照。单独更改敌方不会影响综合分。</p>
 <h3>六维指标</h3><p>破敌为敌军兵损率，生存为我军余兵率，护主为主将存活率。爆发以首三回合对敌伤害达敌方初始兵力的 60% 为满分。续航以有效治疗达己方初始兵力的 50% 为满分。控制以敌方 50% 行动时处于震慑、缴械、计穷、混乱或虚弱为满分。各轴单独封顶 100，不重复计入总分。</p>
 <p>金色虚线为通用规则下 12 队各自对阵这 12 队（含镜像），每组 100 场、共 14,400 场的六维均值。单独对战图的虚线则显示当前敌方。</p>
 <h3>热门阵容取样</h3><p>按两家公开攻略均收录的武将组合选取，采用三略库 PK-S28 的位置、兵种和战法，兼顾不同兵种与打法。热度依据攻略收录情况，未取得全服实时出场率。游戏版本、红度和战法折算都会影响结果。</p>
 ${html(META_TEAMS,(q,i)=>`<details class="sourceRow"><summary>${units[q.u]} · ${q.name}　${q.line.filter((x,j)=>j%3===0).join(' / ')}</summary>${poolInfo(i)}</details>`)}`,'',true)
}
function poolInfo(i){
 let q=META_TEAMS[i]
 return '<p>'+html([0,3,6],k=>q.line[k]+'　'+q.line[k+1]+' · '+q.line[k+2]+'<br>')+poolLink(q)+'</p>'
}
function ratingView(){
 let issue=teamIssues(ts[0])
 if(issue.length)return '<p class="warning">请先调整我方战法　'+issue.map(esc).join('、')+'</p>'
 if(analysisError)return '<p>'+analysisError+'</p>'+btn('重新评测','analysisKey="";render()','border')
 if(!rating)return '<div class="computing">正在对阵 12 支热门阵容　'+Math.round(progressValue*100)+'%<progress max="1" value="'+progressValue+'"></progress></div>'
 let rows=rating,avg=mean(rows,r=>r.score),v=RADAR.map((n,i)=>mean(rows,r=>r.v[i]))
 let ordered=[...rows].sort((a,b)=>b.score-a.score),good=ordered[0],bad=ordered[ordered.length-1]
 let overall={N:rows.length*depth,w:[0,1,2].map(i=>sum(rows.map(r=>r.w[i])))}
 let rec=ts[0].m.filter(h=>h.sk.includes('')).map(h=>h.n)
 let card=r=>`<button class="match" onclick="poolDetail(${r.i})"><span class="unit">${units[META_TEAMS[r.i].u][0]}</span><span>${META_TEAMS[r.i].name}</span><i><em style="width:${r.score}%;background:${r.score>=50?'#298378':'#c07351'}"></em></i><b>${r.score.toFixed(1)}</b></button>`
 return `<div class="dashboard"><div class="verdict"><div class="eyeline">我方综合分 · ${esc(ts[0].name)}</div>${gradeBox(avg)}
 <div class="context">${num(overall.N)} 场平均 · ${avg>=55?'整体占优':avg<45?'整体承压':'整体接近均势'}</div>${summary(overall)}
 <div class="extremes">最高　<b>${META_TEAMS[good.i].name}</b>　${good.score.toFixed(1)} 分<br>最低　<b>${META_TEAMS[bad.i].name}</b>　${bad.score.toFixed(1)} 分</div>
 ${rec.length?'<p class="warning">'+esc(rec.join('、'))+' 尚有空战法位</p>':''}</div>
 ${webChart(v,BASELINE,['我方','热门队均值'])}
 <div class="matchups"><div class="row"><b>对阵得分</b><div class="grow"></div><small>点队名查看详情</small></div><div class="matchList">${html(rows,card)}</div></div></div>`
}
function poolDetail(i){
 const q=META_TEAMS[i],r=rating[i]
 modal(q.name+' · '+units[q.u],gradeBox(r.score)+summary(r)+'<p>场均我损 '+num(r.loss[0])+'　场均敌损 '+num(r.loss[1])+'</p><h3>对手配置</h3>'+poolInfo(i)+'<p>查看战报将切换敌方，并以相同种子复算该组对局。</p>',btn('设为敌方','poolUse('+i+',false)','border')+ok('poolUse('+i+',true)','查看战报'))
}
function poolUse(i,play){
 const r=rating[i];ts[1]=benchmarkTeam(i);smallSide=1;refresh()
 if(play){N=r.N;render();run('对战',r.N,[],r.seed)}else scrollTo(0,0)
}
function updateRating(){
 const el=$('ratingBody');if(!el||page)return
 el.innerHTML=ratingView()
 const m=$('quickScore');if(m)m.textContent=rating?'综合 '+mean(rating,r=>r.score).toFixed(1)+' 分':'阵容评分'
}
function syncRating(){
 const key=ratingKey()
 if(key===analysisKey){updateRating();return}
 analysisKey=key;background?.terminate();background=null;rating=null;progressValue=0;analysisError=''
 if(teamIssues(ts[0]).length){updateRating();return}
 if(depth===100&&JSON.stringify(preset(0))===JSON.stringify(ts[0])){rating=DEFAULT_RATING;updateRating();return}
 updateRating()
 const a=copy(ts[0]),workerRef=background=makeRunner(),batch=[],size=depth
 function next(){
  let i=batch.length
  workerRef.postMessage({mode:'对战',ts:[a,benchmarkTeam(i)],N:size,seed:(BASE_SEED+i*718823)>>>0})
 }
 workerRef.onerror=()=>{if(analysisKey!==key)return;workerRef.terminate();background=null;analysisError='评测中断，请重试。';updateRating()}
 workerRef.onmessage=({data:d})=>{
  if(key!==analysisKey||workerRef!==background)return
  if(!d.result){progressValue=(batch.length+d.p)/12;updateRating();return}
  let r=d.result;batch.push({i:batch.length,score:r.score,w:r.w,N:r.N,loss:r.loss,seed:r.seed,v:dimensions(r,0)})
  if(batch.length<12){next();return}
  workerRef.terminate();background=null;rating=batch;updateRating()
 }
 next()
}
function ratingPanel(){
 return `<section id="rating" class="panel"><div class="row ratingTitle"><h2>阵容强度</h2>${btn(ic('help',16)+'评分依据','ratingHelp()','text')}<div class="grow"></div><select aria-label="综合评分每队场次" onchange="depth=+this.value;syncRating()">${html([100,300,1000,10000],n=>'<option value="'+n+'" '+(n===depth?'selected':'')+'>12 队 × '+n+' 场</option>')}</select></div><div id="ratingBody"></div></section>`
}
function duel(r){
 let v=dimensions(r,0),w=dimensions(r,1)
 return `<div class="duel"><div><div class="row"><h3>本次对阵分</h3>${btn(ic('help',16),'ratingHelp()','text','评分依据')}</div><div class="row"><div>我方${gradeBox(r.score)}</div><div>敌方${gradeBox(100-r.score)}</div></div><p>${esc(ts[0].name)} 对 ${esc(ts[1].name)} · ${r.N} 场<br>仅反映当前对局。下方综合分取 12 支热门阵容的平均值。</p></div>${webChart(v,w,['我方','敌方'])}</div>`
}
function learnInfo(n){
 let x=REFERENCE[n]||LEARN_MORE[n],list=x?.inherit||[],limit=n in TROOP_RULE?units[TROOP_RULE[n]]:''
 return '<p>'+[limit?'限定'+limit:'',list.length?'传承来源　'+list.join('、'):TACTIC_SOURCE[n]==='传承'?'传承武将待核实':TACTIC_SOURCE[n]+'战法',x?refLink(x.url.startsWith('/')?'https://sanzhan.slgsim.com'+x.url:x.url,'资料原文'):''].filter(Boolean).join('　')+'</p>'
}
function previewTactic(i){
 let n=items[i],why=ruleError(ts[I],n,H,K),[type,p,kind,c,l,fx,prep]=TACTICS[n],dt=TACTIC_DOT[n]
 let text={
 '万军夺帅':'选敌方速度最快者，降速 85%，对遇袭、破坏、禁疗、计穷、缴械分别判定 45%，持续两回合，冷却一回合。',
 '虎踞鹰扬':'免疫缴械。普攻后兵刃伤害提升，满四层获得一回合群攻。伪报期间被动受限。',
 '解烦卫':'全体速度提升 36 点，最快武将普攻后按 30% 概率追加伤害，否则治疗。速度附伤为近似值。',
 '声东击西':'准备一回合，伤害后使敌方两人降低 30 速度，持续两回合。',
 '白马义从':'我方前两回合先攻、主动率提升 10 个百分点。公孙瓒统领时按四回合计算，速度加成为估算。',
 '净化':'清除我方两人负面状态，并提高武力、智力、速度各 24 点，持续两回合。',
 '卧薪尝胆':'对两人造成兵刃伤害。基础震慑率 25%，自身每有连击、洞察、先攻、必中、破阵之一，加 10 个百分点。',
 '横扫千军':'对敌军全体发动兵刃攻击。仅对已缴械或计穷的目标，独立判定 30% 概率震慑一回合。',
 '用武通神':'第 2、4、6、8 回合对两人造成谋略伤害，满级系数逐次为 90%、120%、135%、165%。',
 '草船借箭':'净化 2 至 3 人，为 2 人提供两回合急救。受伤时有 70% 概率按伤害量恢复兵力，发动后冷却一回合。',
 '盛气凌敌':'前两回合，每回合分别判定两名敌军是否缴械，满级概率 90%。',
 '折冲御侮':'普攻后降低随机敌军统率与智力。由副将携带时，主将获得两次抵御，持续两回合。',
 '裸衣血战':'禁用主动战法，前三回合获得 90% 连击与倒戈，自己和一名敌军统率下降。',
 '一骑当千':'对全体造成兵刃伤害，主将满级系数 108%，副将 72%。',
 '威谋靡亢':'对两人施加两回合虚弱，目标已有虚弱则施加叛逃。',
 '太平道法':'增加奇谋和自带主动战法发动率，准备战法获得较高加成。',
 '三势阵':'前五回合提升主将自带主动或突击战法发动率。每回合依副将损兵情况分别提供减伤和增伤。',
 '当锋摧决':'普攻后造成谋略伤害，施加一回合伪报。仅部分指挥和被动效果会被本模型禁用。'
 }[n]
 let model=dt?'每回合'+dt[0]+' '+pct(dt[2])+'，持续 '+dt[3]+' 回合，附加概率 '+pct(dt[1])+'。':''
 modal(n,`<h3>${TACTIC_RANK[n]} 级 · ${type} · ${TACTIC_SOURCE[n]}</h3>${learnInfo(n)}<p>满级发动率 ${pct(p)}　准备 ${prep} 回合</p><p>${text||('模型目标 '+l+' 人 · '+(kind==='辅'?'辅助':({谋:'谋略',武:'兵刃',疗:'治疗'})[kind]+pct(c))+' '+fx)} ${model}</p>
 <p>${TACTIC_NOTE[n]||'按模型估算，特殊条件和成长曲线可能与当前剧本有差异。'}</p>
 ${why?'<p class="warning">'+why+'</p>':label('演练等级','<select id="learnLv">'+html(Array.from({length:10},(_,k)=>10-k),v=>'<option value="'+v+'">'+v+' 级 · 发动率 '+pct(probability(n,p,v))+'</option>')+'</select>')}`,
 why?btn('返回选择','choose(I,J,K)','border'):btn('对比试算','trial('+i+')','border')+ok('learn('+i+')','装备战法'),false,'choose(I,J,K)')
}
function learn(i){H.sl[K+1]=+$('learnLv').value;setSk(items[i],null)}
function trial(i){
 let a=copy(ts),b=copy(ts),x=b[I].m[J],n=items[i]
 x.sk[K]=n;x.custom[K]=null;x.sl[K+1]=+$('learnLv').value
 if(I){a.reverse();b.reverse()}
 a[0].name='原搭配 · '+(H.sk[K]||'空位');b[0].name='演练 · '+n
 run('战法演练',100,[a,b],BASE_SEED)
}
