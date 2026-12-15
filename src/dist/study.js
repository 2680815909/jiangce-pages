// 同剧本比较。首回合预览、配速和战报均读取 battle 的实际排序。
const firstFrame=(pair=ts)=>battle(pair,BASE_SEED,true).frames[0]
const priorityText=o=>o.p>0?'先攻':o.p<0?'遇袭':o.first?'抵消':'常速'
function speedLine(frame){
 if(!frame)return ''
 return `<div class="paceGrid">${html(frame.order,(o,i)=>`<div class="team${o.side}"><small>${i+1} · ${side[o.side]}${o.p||o.first?' '+priorityText(o):''}</small><b>${o.n}</b> ${+o.v.toFixed(2)}</div>`)}</div>`
}
function checkConfig(pair){
 let notes=[]
 for(let [i,t] of pair.entries()){
  let opp=enemyType(pair[1-i]),all=t.m.flatMap(h=>h.sk),who=side[i]+' · '
  if(counter(t.u,pair[1-i].u)<0)notes.push(who+units[t.u]+'被'+units[pair[1-i].u]+'克制')
  if(all.includes('藤甲兵')&&opp.fire)notes.push(who+'藤甲遇灼烧会追加伤害，可换减伤战法')
  if(t.m.some(h=>h.sk.includes('白马义从'))&&all.includes('八门金锁阵'))notes.push(who+'白马与八门的主将先攻重叠，前两回合不会重复提速')
  if(opp.rush&&!all.includes('盛气凌敌'))notes.push(who+'对方依赖普攻或突击，可试盛气凌敌压制前两回合')
  t.m.forEach(h=>{
   const a=h.sk.map((_,k)=>skill(h,k+1)?.[0])
   if(h.sk.includes('裸衣血战')&&(a.includes('主动')||INNATE_BASE[h.n]?.[0]==='主动'))notes.push(who+h.n+'的裸衣血战会限制主动战法')
   if((h.sk.includes('士别三日')||knows(t,h,'万军取将')||h.n==='郝昭')&&(a.includes('突击')||INNATE_BASE[h.n]?.[0]==='突击'))notes.push(who+h.n+'的普攻受限，突击可能无法触发')
   if(h.sk.includes('草船借箭')||h.sk.includes('刮骨疗毒')){
    let lead=t.m[0]
    if(h!==lead&&stats(t,h)[3]<=stats(t,lead)[3])notes.push(who+h.n+'的面板速度未超过主将，解控可能偏晚，建议试算配速')
   }
  })
 }
 return notes
}
function pacePanel(){
 const invalid=ts.flatMap(teamIssues),notes=checkConfig(ts)
 return `<section class="tempo"><div class="row"><b>首回合行动顺序</b><div class="grow"></div>${btn('配速试算','paceDialog()','text') }${btn('锁二配一','searchDialog(1)','text')}</div>
 ${invalid.length?'<p>调整冲突后可预览行动顺序。</p>':speedLine(firstFrame())}
 <details><summary>${notes.length?'配队提示 · '+notes.length+' 条':'查看先后手规则'}　·　固定种子预览</summary><p>先攻优先，遇袭后置，两者抵消。同档按有效速度降序，同速由种子抽签。回合中速度变化影响下一轮排序。预览与随机对战可能不同。</p>${html(notes,n=>'<p>'+esc(n)+'</p>')}</details></section>`
}
function shiftSpeed(h,delta){
 let spare=Math.max(0,points(h)-sum(h.p))
 if(delta<0||delta>points(h)-h.p[3]||sum(h.p)>points(h))return false
 let need=Math.max(0,delta-spare)
 for(let k of [0,1,2].sort((a,b)=>h.p[b]-h.p[a])){let q=Math.min(need,h.p[k]);h.p[k]-=q;need-=q}
 h.p[3]+=delta
 return !need
}
function pacePlan(pair,a,b){
 let frame=firstFrame(pair),find=(f,id)=>f?.order.find(o=>o.id===id)
 let x=find(frame,a),y=find(frame,b)
 if(!x||!y||a===b)return {reason:'请选两名不同且可行动的武将'}
 if(x.p!==y.p)return {reason:x.p>y.p?'已占先手档位，无需挪点。':'行动档位落后，单靠加速无法反超。请检查先攻、遇袭和兵书。'}
 if(x.v>y.v)return {reason:'当前速度已超过目标 '+(x.v-y.v).toFixed(2)+'，无需挪点。'}
 const i=Math.floor(a/3),j=a%3,h=pair[i].m[j]
 for(let delta=1;delta<=points(h)-h.p[3];delta++){
  let next=copy(pair),m=next[i].m[j]
  if(!shiftSpeed(m,delta))break
  let after=firstFrame(next),u=find(after,a),v=find(after,b)
  if(u&&v&&u.p===v.p&&u.v>v.v){
   const cost=attrs.slice(0,3).map((n,k)=>h.p[k]!==m.p[k]?n+' −'+(h.p[k]-m.p[k]):'').filter(Boolean).join('，')
   return {next,delta,reason:`${h.n} 速度加点 +${delta}${cost?'，'+cost:''}。首回合速度 ${x.v} → ${u.v}，超过 ${y.n} 的 ${v.v}。`}
  }
 }
 return {reason:'把可用点数全给速度也无法稳定超过目标。可尝试先攻、速战或调整装备。'}
}
function paceDialog(a=0,b=3){
 if(ts.some(t=>teamIssues(t).length))return toast('请先处理队伍战法冲突')
 let names=ts.flatMap((t,i)=>t.m.map(h=>side[i]+' · '+h.n)),p=pacePlan(ts,a,b)
 const menu=(id,v)=>`<select id="${id}" onchange="paceDialog(+$('paceA').value,+$('paceB').value)">${opts(names,names[v])}</select>`
 modal('配速试算',speedLine(firstFrame())+`<div class="fields">${label('加速武将',menu('paceA',a))}${label('想要先于',menu('paceB',b))}</div><h3>${esc(p.reason)}</h3><p>固定种子下，从 1 点起逐点试算。优先用余点，再从加点最多的属性挪出。双方都可选，适合比较先手控制或辅助先解控。多场试算仍按我方视角计分。</p>${p.next?speedLine(firstFrame(p.next))+studyCount():''}`,p.next?btn('直接应用',`applyPace(${a},${b},false)`,'border')+ok(`applyPace(${a},${b},true)`,'原方案对比'):'',true)
}
function applyPace(a,b,test){
 let p=pacePlan(ts,a,b)
 if(!p.next)return toast(p.reason)
 if(!test){ts=p.next;refresh();return}
 run('配速试算',+$('studyN').value,[copy(ts),p.next],BASE_SEED,true,{title:p.reason})
}
let frameIndex=0
function turnView(r){
 if(!r.frames?.length)return ''
 let f=r.frames[frameIndex]||r.frames[0]
 return `<section class="panel"><div class="roundButtons">${html(r.frames,(q,k)=>btn('第 '+q.r+' 回合','frameIndex='+k+';switchTab(1)',f===q?'primary':'border'))}</div>
 <p>按行动顺序显示起手状态和回合末兵力。点回合切换，下方保留本回合记录。</p>
 ${html(f.order,(o,k)=>`<div class="turnRow team${o.side}"><b>${k+1}</b>${pic(o.n)}<div><b>${side[o.side]} · ${o.n}</b><small>${priorityText(o)} ${o.v}　${!o.started?'未轮到行动':esc(o.status.join('、'))||'无临时状态'}</small></div><div>${num(f.hp[o.id])} 兵<div class="hpTrack"><i style="width:${100*f.hp[o.id]/r.m[o.id].max}%"></i></div><small>${f.hp[o.id]-o.before>0?'+':''}${num(f.hp[o.id]-o.before)}</small></div></div>`)}
 <details><summary>回合末状态</summary>${html(f.order,o=>`<p>${side[o.side]} · ${o.n}　${f.hp[o.id]?esc(f.end[o.id].join('、'))||'无临时状态':'退场'}</p>`)}</details></section>`
}
function turnNotes(r){
 const x=r.finish,misses=r.log.filter(([rd,i,n,s])=>!i&&/无法行动|准备被打断|跳过主动|缴械，跳过|打断了/.test(s))
 return `<div class="keyTurn"><b>首场复盘</b>　${x?`第 ${x.round} 回合，${side[x.side]}${esc(x.who)}用「${esc(x.skill)}」造成 ${num(x.damage)} 伤害，${side[x.defeated]}主将${esc(x.victim)}退场。`:'八回合结束，双方主将仍有兵力。'}${misses.length?'<p>'+html(misses.slice(0,3),([rd,i,n,s])=>'第 '+rd+' 回合 · '+n+' '+esc(s)+'<br>')+'</p>':''}${btn('查看逐回合战报','frameIndex=0;switchTab(1);document.querySelector(\'.roundButtons\')?.scrollIntoView({block:\'center\'})','text')}</div>`
}
function compareNote(o,r){
 if(!['配速试算','推演比选','选将对比'].includes(r.mode))return ''
 let i=r.plan?.side||0,t=o.pair[i],base=r.rows.find(x=>x.pair.every((v,k)=>teamCode(v)===teamCode(ts[k])))
 let orig=base===o,d=base?o.score-base.score:0
 let title=orig?'当前配置':r.mode==='配速试算'?r.plan.title:r.mode==='推演比选'?lySummary(t)+' · '+(lySlots(t)[0]?.z[7].rows.map(q=>q.target).join(' / ')||''):lineup(t)
 return `<p class="compareNote">${esc(title)}${orig||!base?'':'　我方 '+(d>=0?'+':'')+d.toFixed(1)+' 分'}</p>`
}

function lySummary(t){
 let a=lySlots(t)[0]
 return a?a.h.n+' · '+a.z[0]+' · '+a.z[7].rows.map(q=>q.effect).join(' / '):'未装备推演'
}
function lyBlock(t,i){
 const a=lySlots(t)[0]
 if(chapterId(t)!==30)return a?btn('卸下龙舆推演','dropLy('+i+')','border'):''
 let stars=t.m.map(h=>starTrait(h.n)?h.n+' · '+starTrait(h.n):'').filter(Boolean)
 return `<div class="lyBlock"><div class="row"><b>龙舆争衡</b><div class="grow"></div>${btn(a?'编辑推演':'配置推演','lyPick('+i+')','text')}</div><small>${esc(lySummary(t))}　·　将星${hasStars(t)?'已激活':'未激活'}</small>${stars.length?'<details><summary>本队将星 '+stars.length+' 人</summary>'+html(stars,x=>'<p>'+x+'</p>')+'</details>':''}</div>`
}
function lyPick(i){
 let t=ts[i],a=lySlots(t)[0]
 if(a)return lyEditor(i,a.j,a.k)
 modal('选择推演位置','<p>每队一套，占用一格学习战法。保存后替换此格，自动开启本队将星。</p>'+html(t.m,(h,j)=>`<h3>${h.n}</h3><div class="fields">${html(h.sk,(s,k)=>btn('第 '+(k+1)+' 格 · '+esc(s||'空位'),`lyEditor(${i},${j},${k})`,'border'))}</div>`))
}
function dropLy(i){
 for(let {h,k} of lySlots(ts[i])){h.sk[k]='';h.custom[k]=null}
 refresh()
}
function lyOptions(i){
 const profile=enemyType(ts[1-i])
 const offense=lyMake('主动',['破阵','必中','武力']),magic=lyMake('主动',['破阵','智力','增伤'])
 offense[7].rows[0].target='我方武力最高'
 magic[7].rows[0].target='我方智力最高'
 return [
  lyMake('主动',[profile.rush?'缴械':profile.active>=3?'计穷':'震慑',profile.armor?'灼烧':'谋略','谋略']),
  lyMake('阵法',['弱化','弱化','虚弱']),
  lyMake('突击',['禁疗','兵刃','兵刃']),
  lyMake('指挥',['先攻','减伤','急救']),
  lyMake('主动',[profile.armor?'灼烧':'兵刃','兵刃','兵刃']),offense,magic
 ]
}
function lyEditor(i,j,k){
 const h=ts[i].m[j],a=lySlots(ts[i])[0]
 if(a&&(a.j!==j||a.k!==k))return modal('本队已配置推演','<p>'+esc(lySummary(ts[i]))+'。如需换人，先卸下原来的推演。</p>',ok('lyPick('+i+')','查看原配置'))
 const z=a?copy(a.z):lyOptions(i)[0]
 modal('龙舆争衡 · 战法推演',`<div class="enemystrip"><small>${side[i]} · ${h.n} · 将替换「${esc(h.sk[k]||'空位')}」</small><h3>一金两银或三银</h3>战法发动后按顺序判定三条词条。银词条可重复，同目标会沿用上一条的选人结果。</div>
 <div class="fields">${label('发动方式',`<select id="lyType" onchange="lyReset()">${html(lyTypes,(t,u)=>`<option value="${u}" ${t===z[0]?'selected':''}>${t} · ${100*lyRate[u]}%</option>`)}</select>`)}
 ${label('套用方案',`<select id="lyExample" onchange="lyExample(${i},this.value)"><option value="">选择参考搭配</option>${html(lyOptions(i),(q,u)=>`<option value="${u}">${q[0]} · ${q[7].rows.map(a=>a.effect).join(' / ')}</option>`)}</select>`)}</div>
 <div id="lyRows">${html(z[7].rows,(q,u)=>lyInputs(z[0],q,u))}</div>
 <div id="lyError" class="lyError" role="status"></div>
 ${studyCount()}<details><summary>规则、资料与估算范围</summary><p>参考 ${refLink('https://junshipt.cn/data_longyu.js','军师配将台剧本资料')}。阵法和指挥按回合开始判定，指挥受伪报影响。主动看行动时能否发动，突击需要普攻。默认视作满级，装备后可在武将页调级。增伤、破阵、连击、必中存续时不刷新。</p><p>「必中」暂按银词条。标有试算的数值缺少可靠上限，按录入的概率与倍率估算。回复类与净化、群体目标收益、同名叠加、属性修正采用简化规则，未校验实际可抽取的全部组合。对比按我方得分从高到低排序。</p></details>`,
 (a?btn('卸下','dropLy('+i+')','text'):'')+btn('方案比选',`lyCommit(${i},${j},${k},true)`,'border')+ok(`lyCommit(${i},${j},${k},false)`,'装备'),true)
}
function lyInputs(t,q,u){
 const b=lyBounds(t,q.effect),menu=lyTargets(q.effect).concat(u?['同上']:[]),id='ly'+u
 return `<section class="lyRow" id="${id}"><div class="fields">${label('词条 '+(u+1)+(b.known?'':' · 试算'),`<select id="${id}e" onchange="lyChange(${u})">${html(lyEffects,(e,v)=>`<option value="${v}" ${q.effect===e?'selected':''}>${lyGold.includes(e)?'金':'银'} · ${e}</option>`)}</select>`)}
 ${label('选择目标',`<select id="${id}t">${opts(menu,q.target)}</select>`)}</div>
 <div class="lyNums">${b.proc?'':label(b.unit+' ≤ '+b.max,input(id+'v',q.value,1,b.max))}${label('概率 % ≤ '+(b.proc?b.max:100),input(id+'c',q.chance,1,b.proc?b.max:100))}${['兵刃','谋略','刮骨','包扎','支援','净化'].includes(q.effect)?'<small>即时生效</small>':label('回合 ≤ '+(b.known?b.duration:8),input(id+'d',q.turns,1,b.known?b.duration:8))}</div></section>`
}
function lyChange(u){
 let t=lyTypes[+$('lyType').value],q=lyRow(t,lyEffects[+$('ly'+u+'e').value])
 $('ly'+u).outerHTML=lyInputs(t,q,u)
}
function lyReset(){for(let u=0;u<3;u++)lyChange(u)}
function lyExample(i,n){
 if(n==='')return
 let z=lyOptions(i)[+n]
 $('lyType').value=lyTypes.indexOf(z[0]);$('lyRows').innerHTML=html(z[7].rows,(q,u)=>lyInputs(z[0],q,u))
}
function lyRead(){
 let t=lyTypes[+$('lyType').value],z=lyMake(t,[0,1,2].map(u=>lyEffects[+$('ly'+u+'e').value]))
 z[7].rows.forEach((q,u)=>{
  let id='ly'+u
  q.target=nameAt(id+'t');q.chance=+$(id+'c').value;q.value=+($(id+'v')?.value??1);q.turns=+($(id+'d')?.value??1)
 })
 return z
}
function lyEquipped(pair,i,j,k,z){
 let next=copy(pair),h=next[i].m[j]
 h.custom[k]=z;h.sk[k]='推演·'+z[0];h.sl[k+1]=10
 next[i].field.star=false
 return next
}
function lyCommit(i,j,k,test){
 let z=lyRead(),next=lyEquipped(ts,i,j,k,z),why=teamIssues(next[i])
 if(why.length){$('lyError').textContent=why.join('、');return toast(why[0])}
 if(!test){ts=next;refresh();return}
 let pairs=[copy(ts),next,...lyOptions(i).map(v=>lyEquipped(ts,i,j,k,v))],seen=new Set()
 pairs=pairs.filter(p=>{const key=teamCode(p[i]);if(seen.has(key)||p.some(t=>teamIssues(t).length))return false;seen.add(key);return true})
 if(pairs.length<2)return toast('缺少可用方案，请先排除双方冲突')
 run('推演比选',+$('studyN').value,pairs,BASE_SEED,true,{side:i})
}


function heroField(){
 let t=ts[I],id=chapterId(t)
 return `<div class="draftBar">${label('双方剧本',`<select onchange="fieldDialog(+this.value,true)">${html(chapters,([n],v)=>`<option value="${v}" ${id===v?'selected':''}>${n}</option>`)}</select>`)}${btn('调整特性','fieldDialog('+id+',true)','text') }${btn('候选对比','shortlist()','border')}</div><p>${esc(chapters[id][1])}</p>`
}
function replaceHero(t,j,n){
 let h=t.m[j],v=hero(n,...h.sk,h.lv)
 v.sl=[10,...h.sl.slice(1)];v.red=h.red;v.hp=h.hp;v.custom=copy(h.custom)
 v.p[v.p.indexOf(Math.max(...v.p))]=points(v)
 t.m[j]=v;t.name='自选'+units[t.u][0]+'阵'
 return fixTeam(withChapter(t,t))
}
function applicant(n){
 const t=ts[I],clue=chapterId(t)===30?starTrait(n):chapterId(t)===29&&marshal[n]?'可治军':''
 const h=n===H.n?H:hero(n)
 return fieldCamp(t,h)+' · '+units[t.u]+apt(t,h)+(clue?' · '+clue:'')+(!inEra(t,h)?' · 跨赛季':'')
}
function shortlist(){
 let t=ts[I],a=items.filter(n=>inEra(t,{n})&&!t.m.some(h=>h.n===n)&&(!stock.on||I||stock.h[n]!=null))
 modal('同剧本选将对比',`<div class="enemystrip">${esc(fieldName(t))} · ${side[I]} · 替换${H.n}</div><p>勾选 1–12 人，保留原战法、等级、红度和兵力，使用候选人的默认加点、装备与兵书。已按搜索、阵营和赛季筛选，冲突方案会跳过。按我方视角计分。</p>${studyCount()}<div class="shortList">${html(a,n=>check('try_'+n,n+'　'+applicant(n)))||'<p>没有符合条件的候选人。</p>'}</div>`,btn('重新筛选','choose(I,J)','text')+ok('compareHeroes()','开始对比'),true)
}
function compareHeroes(){
 let names=items.filter(n=>$('try_'+n)?.checked)
 if(!names.length||names.length>12)return toast('请勾选 1 到 12 人')
 let pairs=names.map(n=>{let p=copy(ts);p[I]=replaceHero(p[I],J,n);p[I].name=H.n+' 换 '+n;return p}).filter(p=>!p.some(t=>teamIssues(t).length))
 if(!pairs.length)return toast('当前配置均有战法冲突，请调整战法后重试')
 if(!ts.some(t=>teamIssues(t).length))pairs.unshift(copy(ts))
 run('选将对比',+$('studyN').value,pairs,BASE_SEED,true,{side:I})
}
function chapterOptions(id,i,q){
 if(!id)return ''
 if(id===30)return check('even'+i,'势均力敌 · 无兵种克制时承伤 −3%',q.even)
 if(id<=3)return '<p>仅比较本赛季武将时，点选将页的候选对比。后续赛季武将可手动选入对照。</p>'
 let stage=['','初始','S2','S3','兵种宝物','同盟秘策','侠客军','水战船只','军阵地形','阵营计略','个性','战械','信符套装','商店战法','四季','出身特技','拜师','拓印','军令台','异族兵种','卦意','国策','兵书宝物','旗阵','治军','专属拓印','都尉','两汉协力','历练','军议','诏勤易权','自定义'][id]
 return `<h4>${stage} · 战场条件</h4><small>按游戏面板填写，留空或填 0 表示没有额外影响。与下方手动修正使用同一生效对象。</small>
 <div class="fields">${label('起始回合',input('begin'+i,q.begin||1,1,8))}${label('限时速度 ±',input('pace'+i,q.pace||0,-150,150))}${label('突击率增量 %',input('rush'+i,q.rush||0,-50,50))}${label('治疗增量 %',input('care'+i,q.care||0,-50,50))}</div>`
}
function studyHelp(){
 return `<h3>头像与资料</h3>${typeof hostedEdition!=='undefined'?check('onlineFaces','使用国服公开图鉴头像（加载时联系第三方图鉴站）',read('atlas6',true))+btn('保存头像偏好',"storeData('atlas6',$('onlineFaces').checked);missingFaces.clear();closeBox();render()",'border'):''}<p>257 位武将可在线引用三略库公开图鉴。SP张绣、SP甄姬未匹配到同名图，或图鉴不可用时显示本地头像或姓氏。自己上传的头像优先。离线包默认使用本地资源。</p><h3>配速与战法</h3><p>先攻与遇袭互抵，同档看有效速度，同速按随机种子抽签。必中跳过规避，抵御按次数扣减。震慑限制行动，计穷打断主动准备，缴械限制普攻与后续突击。洞察、伪报、净化和同名状态覆盖按简化模型处理。战报中的数值仅指首场。</p>`
}
