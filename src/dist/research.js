// 浏览器本地研究。阵容配置与统计样本严格分离。
const heroNames=Object.keys(ROSTER).sort((a,b)=>HERO_META[b].star-HERO_META[a].star),skillList=Object.keys(TACTICS)
let stock=read('stock5',{on:false,h:{},s:{}}),samples=read('observed5',[]),draft,bag,bankTab=0
const sizeOf=o=>Object.keys(o).length,lineup=t=>t.m.map(h=>h.n).join(' · '),studyN=()=>[100,1000,10000].includes(N)?N:100
const studyCount=()=>label('每组模拟场次',`<select id="studyN">${html([100,1000,10000],n=>`<option value="${n}" ${studyN()===n?'selected':''}>${num(n)} 场</option>`)}</select>`)
const check=(id,name,yes=false)=>`<label class="check"><input type="checkbox" id="${id}" ${yes?'checked':''}>${name}</label>`
function researchBar(){
 return `<section class="studybar" aria-label="克制研究">${html([
  ['tune',(chapterId(ts[0])?'':'选剧本 · ')+esc(chapterId(ts[0])?fieldName(ts[0]):'通用'),'fieldDialog()'],['spark','反向配将','searchDialog()'],['chart','克制矩阵','matrixDialog()'],['lib','多队共存','searchDialog(2)'],['book',stock.on?'我的库 · 已启用':'我的库','inventory()'],['history','实战校准'+(samples.length?' · '+samples.length:''),'calibrate()']
 ],([g,n,c],i)=>btn(ic(g,18)+'<span>'+n+'</span>'+(i?'':ic('down',14)),c,i?'':'studySeason'))}</section>`
}
function fieldDialog(id=chapterId(ts[0]),backToHero=false){
 draft=ts.map(t=>chapterId(t)===id&&t.field?copy(t.field):{id})
 const q=chapters[id]
 modal('剧本与战场',`<select id="chapter" aria-label="选择剧本" onchange="fieldDialog(+this.value,${backToHero})">${html(chapters,([n],j)=>`<option value="${j}" ${j===id?'selected':''}>${n}</option>`)}</select>
 <p>${q[1]}</p>${id===31?label('剧本名',`<input id="alias" maxlength="12" value="${esc(draft[0].alias||'')}">`):''}
 ${(seals[id]||[]).map(([n,s])=>'<p>每队最多 '+n+' 项　'+s+'</p>').join('')}
 ${id===30?'<p>将星按对应名单提升一档骑、盾、弓或枪适性，并分别加 20 速度、统率、智力或武力。袁术、关银屏、陆逊主动率加 3 个百分点。SP荀彧、SP朱儁、SP曹真可触发二人协力。凌统、张角、诸葛亮可降低已收录三人缘分要求。统御只作提示。</p>':''}
 ${id?'<div class="fields seasonSides">'+html(ts,(t,i)=>fieldForm(t,i,id))+'</div>':'<p>清除额外剧本修正，保留手动设置。退出基础赛季后恢复之前的兵书赛季。</p>'}
 <p>剧本参考 ${refLink('https://junshipt.cn/','军师配将台')} 与 ${refLink('https://sanzhan.slgsim.com/zh-hans/tactics/','战法图鉴')}。仅按所列条件结算，未核实的地图、机制和版本差异由你录入。武将范围以资料库标签为准，未校验全部解锁条件。不要重复填写已计入的增益。</p>`,btn('恢复通用','fieldDialog(0,'+backToHero+')','border')+ok('saveField('+id+','+backToHero+')','应用剧本'),true)
 for(let i=0;i<2;i++)if(id===29)listPerks(i)
}
const canS=id=>[4,17,27].includes(id),canCamp=id=>[9,11,16,18,26,27,31].includes(id)
function fieldForm(t,i,id){
 let q=draft[i],ns=t.m.map(h=>h.n)
 return `<section class="studyCard"><h3>${side[i]} · ${esc(t.name)}</h3>
 ${id===30?check('star'+i,'只试算将星（装备推演后自动激活）',q.star):''}
 ${id===29?label('治军武将',`<select id="owner${i}" onchange="listPerks(${i})">${opts(['未启用',...ns.filter(n=>marshal[n])],q.owner)}</select>`)+'<div id="perks'+i+'"></div>':''}
 ${id===27?check('han'+i,'习武扶汉 · 两汉协力',q.han):''}
 ${canS(id)?'<h4>适性升至 S</h4>'+html(ns,(n,j)=>check('s'+i+j,n,q.s?.includes(n))):''}
 ${canCamp(id)?html(t.m,(h,j)=>label(h.n+' · 阵营',`<select id="camp${i}${j}">${opts(camps,q.camps?.[h.n]||h.f)}</select>`)):''}
 ${chapterOptions(id,i,q)}<h4>手动修正</h4>
 ${label('生效对象',`<select id="target${i}">${opts(['全队',...ns],q.target)}</select>`)}
 <div class="fields">${html(attrs,(n,j)=>label(n+' 增量',input('attr'+i+j,q.attr?.[j]||0,-150,150)))}</div>
 <h4>限时修正</h4><div class="fields">${html(['增伤 %','减伤 %','主动率增量 %','持续回合'],(n,j)=>label(n,input('ef'+i+j,q[['atk','def','rate','rounds'][j]]??(j===3?8:0),j===3?1:-50,j===3?8:50)))}</div>
 ${check('first'+i,'先攻',q.first)}<small>四维增量全程有效。限时效果按设定回合结算。</small></section>`
}
function nameAt(id){return $(id).selectedOptions[0].text}
function listPerks(i){
 const n=nameAt('owner'+i),q=draft[i]
 $('perks'+i).innerHTML=marshal[n]?'<p>最多两项，缘分类仅在已建模缘分生效时触发。</p>'+html(marshal[n],(s,j)=>check('perk'+i+j,s+' · '+traits[s],q.owner===n&&q.perks?.includes(s))):'<p>可选 '+Object.keys(marshal).join('、')+' 中已上阵的武将。</p>'
}
function saveField(id,backToHero=false){
 let next=copy(ts)
 for(let [i,t] of next.entries()){
  let q={id}
  if(id){
   q.attr=attrs.map((_,j)=>get('attr'+i+j))
   ;['atk','def','rate','rounds'].forEach((k,j)=>q[k]=get('ef'+i+j))
   q.first=$('first'+i).checked;q.target=+$('target'+i).value?nameAt('target'+i):''
   if(canS(id)){q.s=t.m.filter((h,j)=>$('s'+i+j).checked).map(h=>h.n);if(q.s.length>(id===27?2:1))return toast('请减少'+side[i]+'的适性提升人数')}
   if(canCamp(id))q.camps=Object.fromEntries(t.m.map((h,j)=>[h.n,nameAt('camp'+i+j)]).filter(([n,c],j)=>t.m[j].f!==c))
   if(id===30){q.star=!lySlots(t).length&&$('star'+i).checked;q.even=$('even'+i).checked}
   if(id>3&&id!==30)for(let k of ['begin','pace','rush','care'])q[k]=get(k+i)
   if(q.begin&&q.begin+q.rounds>9)q.rounds=9-q.begin
   if(id===27)q.han=$('han'+i).checked
   if(id===29){
    q.owner=nameAt('owner'+i)
    q.perks=(marshal[q.owner]||[]).filter((s,j)=>$('perk'+i+j).checked)
    if(q.perks.length>2)return toast('每名治军武将最多两项特技')
   }
   if(id===31)q.alias=$('alias').value.trim()
  }
  attachField(t,q)
 }
 ts=next;refresh();if(backToHero)choose(I,J)
}
function inventory(){
 bag=copy(stock);bankTab=0
 modal('我的武将与战法',`<div class="row bankActions">${check('limit','仅用我的库自动配将',bag.on)}<div class="grow"></div>${btn('加入我方','addCurrent()','text')}</div>
 <p>勾选武将并填写红度，勾选已解锁战法并填写等级。只限制推荐、共存与战法优选，手动对战可自由试配。数据存在本机浏览器。</p>
 <div class="row bankActions"><div id="bankTabs" class="segments"></div><div class="grow"></div>${btn('本页全选','bagAll(true)','text')}${btn('取消全选','bagAll(false)','text')}</div>
 <input type="search" id="bankQ" placeholder="输入武将名或战法名" oninput="showBag()"><div id="stockList"></div>`,ok('stock=bag;stock.on=$(\'limit\').checked;storeData(\'stock5\',stock);closeBox();render()','保存个人库'),true)
 showBag()
}
function addCurrent(){for(let h of ts[0].m){bag.h[h.n]=h.red;h.sk.forEach((s,k)=>{if(s&&!h.custom[k])bag.s[s]=h.sl[k+1]})}showBag();toast('已加入当前我方配置')}
const bagNames=()=>bankTab?skillList:heroNames,bagSet=()=>bankTab?bag.s:bag.h
function bagAll(add){for(let n of bagNames())if(n.includes($('bankQ').value.trim())){if(add)bagSet()[n]??=bankTab?10:0;else delete bagSet()[n]}showBag()}
function bagHead(){$('bankTabs').innerHTML=html(['武将 '+sizeOf(bag.h),'战法 '+sizeOf(bag.s)],(s,i)=>btn(s,'bankTab='+i+';$(\'bankQ\').value=\'\';showBag()',bankTab===i?'on':''))}
function changeBag(i,on){
 let n=bagNames()[i];if(on)bagSet()[n]=+$('own'+i).value;else delete bagSet()[n]
 $('own'+i).disabled=!on;bagHead()
}
function showBag(){
 bagHead()
 $('stockList').innerHTML=html(bagNames(),(n,i)=>{
  if(!n.includes($('bankQ').value.trim()))return ''
  const v=bagSet()[n],on=v!=null
  return `<div class="row stockItem"><label class="check"><input type="checkbox" onchange="changeBag(${i},this.checked)" ${on?'checked':''}>${n}</label><select id="own${i}" aria-label="${n}${bankTab?'等级':'红度'}" ${on?'':'disabled'} onchange="changeBag(${i},true)">${html(Array.from({length:bankTab?10:6},(_,k)=>bankTab?10-k:k),k=>`<option value="${k}" ${k===(v??(bankTab?10:0))?'selected':''}>${k}${bankTab?'级':'红'}</option>`)}</select></div>`
 })||'<p>没有匹配项</p>'
}
function benchmarkTeam(i){return attachField(standardTeam(i),{id:chapterId(ts[0])})}
function withChapter(t,base=ts[0]){
 let q=base.field
 if(q){
  q=copy(q)
  let present=n=>t.m.some(h=>h.n===n)
  if(q.target&&!present(q.target)){q.target='';q.attr=[0,0,0,0];q.atk=q.def=q.rate=0;q.first=false}
  if(q.owner&&!present(q.owner)){q.owner='未启用';q.perks=[]}
  if(q.s)q.s=q.s.filter(present)
  if(q.camps)for(const n in q.camps)if(!present(n))delete q.camps[n]
 }
 return attachField(copy(t),q)
}
function studyPool(){return [ts[0],...saved,...META_TEAMS.map((_,i)=>standardTeam(i)),...formations.map((_,i)=>preset(i))]}
const fitKey=t=>JSON.stringify([t.u,t.m.map(h=>[h.n,...h.sk,h.custom])])
function fitOwned(t){
 if(!stock.on)return t
 for(let h of t.m){
  if(stock.h[h.n]==null)return null
  let orig=points(h);h.red=stock.h[h.n]
  let rest=points(h)
  if(orig>0)h.p=h.p.map(v=>{let q=Math.floor(v*points(h)/orig);rest-=q;return q})
  h.p[h.p.indexOf(Math.max(...h.p))]+=Math.max(rest,0)
  for(let k=0;k<2;k++)if(h.sk[k]){
   if(h.custom[k]?.[7]?.dragon)continue
   if(h.custom[k]||!stock.s[h.sk[k]])return null
   h.sl[k+1]=stock.s[h.sk[k]]
  }
 }
 return t
}
function searchDialog(mode=0){
 modal('针对敌方配将',`<div class="enemystrip"><small>当前敌方 · ${units[ts[1].u]} · ${esc(fieldName(ts[1]))}</small><h3>${lineup(ts[1])}</h3></div>
 <div class="segments pickMode">${html(['反向配将','保留核心','多队共存'],(n,i)=>btn(n,'searchDialog('+i+')',mode===i?'on':''))}</div>
 ${mode===1?'<p>锁定的武将和携带战法保持原样，锁两人时，会联合搜索第三人和两格战法。</p>'+html(ts[0].m,(h,i)=>check('lock'+i,h.n+'　'+esc(h.sk.join(' / ')),i<2)):mode===2?'<p>从候选中选择对当前敌方得分之和最高的组合。队伍之间不重复使用同名武将和战法。</p>'+label('共存队数','<select id="slots"><option>2</option><option>3</option><option>4</option><option>5</option></select>')+check('pin','必须包含当前我方'): '<p>将收藏、热门模板和按敌方特点生成的候选逐队推演，按对阵分排序。包含我方作为参照。</p>'}
 <div class="fields">${studyCount()}${label('候选上限','<select id="limitN"><option>12</option><option selected>24</option><option>48</option><option>72</option></select>')}</div>
 <p>使用我方剧本、士气、科技与建筑，手填特性按姓名匹配。筛选范围有限，不穷举全库。万场模式可能耗时较长。</p>
 <div class="row">${btn(stock.on?'个人库 · '+sizeOf(stock.h)+' 将 / '+sizeOf(stock.s)+' 法':'全部武将和战法','inventory()','text')}<small>${stock.on?'限制已开启':'点此限制库存'}</small></div>`,ok('startSearch('+mode+')','开始筛选'))
}
function enemyType(t){
 const all=t.m.flatMap(h=>[0,1,2].map(i=>skill(h,i))).filter(Boolean)
 return {rush:all.filter(z=>z[0]==='突击'||z[5].includes('连击')).length>=2,fire:t.m.some(h=>h.n==='陆逊'||h.n==='徐庶')||all.some(z=>z[5].includes('灼烧')),armor:t.m.some(h=>h.sk.includes('藤甲兵')),active:all.filter(z=>z[0]==='主动').length,magic:all.filter(z=>z[2]==='谋').length}
}
function choosePlans(mode,locks=[],limit=24){
 const [a,b]=ts,profile=enemyType(b),rows=[],seen=new Set(),available=heroNames.filter(n=>(!stock.on||stock.h[n]!=null)&&inEra(a,{n}))
 const generic=stock.on?skillList.filter(n=>stock.s[n]):[]
 function include(t,priority=0,manual=false){
  if(t.m.some(h=>!inEra(a,h))||new Set(t.m.map(h=>h.n)).size<3||teamIssues(t).length||!fitOwned(t))return
  if(mode===1)for(let j of locks){if(stock.on&&(stock.h[a.m[j].n]<a.m[j].red||a.m[j].sk.some((n,k)=>n&&!a.m[j].custom[k]&&stock.s[n]<a.m[j].sl[k+1])))return;t.m[j]=copy(a.m[j])}
  if(!manual&&t.m.some(h=>h.sk.includes('')))return
  let key=fitKey(t)
  if(seen.has(key))return
  seen.add(key)
  let p=priority+counter(t.u,b.u)*3+sum(t.m.map(h=>grades.indexOf(apt(t,h))*.55+h.red*.28))
  let sk=t.m.flatMap(h=>h.sk)
  if(profile.rush&&sk.includes('盛气凌敌'))p+=2
  if(profile.armor&&enemyType(t).fire)p+=3
  if(profile.fire&&sk.includes('藤甲兵'))p-=4
  if(profile.active>=4&&t.m.some(h=>h.n==='诸葛亮'))p+=2
  rows.push({t,p})
 }
 function configure(t){
  for(let k of ['tech','morale','building','advisor','buff','faction','bond'])t[k]=a[k]
  return withChapter(t)
 }
 include(copy(a),100,true)
 if(mode!==1)for(let [i,t] of studyPool().entries())if(i)include(configure(copy(t)),i<=saved.length?7:i<=saved.length+12?3:1)
 const healing=['刮骨疗毒','草船借箭','婴城自守','坐守孤城','整装待发'],guard=['暂避其锋','抚辑军民','御敌屏障','盛气凌敌','八门金锁阵','锋矢阵','箕形阵'],magic=['夺魂挟魄','杯蛇鬼车','士别三日','太平道法','四面楚歌','当锋摧决','风助火势','上兵伐谋','火炽原燎'],power=['破阵摧坚','横扫千军','破军威胜','威谋靡亢','所向披靡','轻勇飞燕','卧薪尝胆','一骑当千','暴戾无仁','折冲御侮']
 function choicesFor(h,kind){
  let phys=ROSTER[h.n][2]>ROSTER[h.n][4]
  let list=[...profile.armor&&!phys?['火炽原燎','熯天炽地']:[],...profile.rush&&kind?['盛气凌敌']:[],...kind===2?[...healing,...guard]:kind===1?[...guard,...(phys?power:magic)]:phys?power:magic,...generic]
  return [...new Set(list)].filter(n=>TACTICS[n]&&(!stock.on||stock.s[n])&&TACTIC_SOURCE[n]!=='剧本')
 }
 if(mode===1){
  for(let i=0;i<3;i++)if(!locks.includes(i)){
   let h=a.m[i]
   if(locks.length===2){
    const candidates=available.filter(n=>!a.m.some(x=>x.n===n)).sort((x,y)=>strength(y,a.u)-strength(x,a.u)).slice(0,32)
    for(let [rank,n] of candidates.entries()){
     const base=replaceHero(copy(a),i,n),chosen=base.m[i]
     const pool=[...new Set([...choicesFor(chosen,i),...choicesFor(chosen,0)])].filter(s=>!locks.some(j=>a.m[j].sk.includes(s)))
     const atk=choicesFor(chosen,0).filter(s=>pool.includes(s))
     for(let [j,[s,z]] of [[pool[0],pool[1]],[pool[0],atk[0]],[atk[0],atk[1]],[pool[2],pool[3]]].entries()){
      if(!s||!z||s===z)continue
      let t=copy(base);t.m[i].sk=[s,z];t.m[i].sl=[chosen.sl[0],10,10];t.m[i].custom=[null,null]
      t.name=n+' · '+s+' / '+z
      include(t,5-j*.7-rank*.08)
     }
    }
   }
   for(let n of available.filter(n=>!a.m.some(h=>h.n===n)).sort((x,y)=>strength(y,a.u)-strength(x,a.u)).slice(0,20)){
    let t=replaceHero(copy(a),i,n);t.name=h.n+' 换 '+n;include(fixTeam(t),0,true)
   }
   for(let s of choicesFor(h,i).slice(0,12))for(let k=0;k<2;k++){
    let t=copy(a);t.name=h.n+' · '+(h.sk[k]||'空位')+' 换 '+s;t.m[i].sk[k]=s;t.m[i].custom[k]=null;include(t,0,true)
   }
  }
 }else{
  for(let u=0;u<4;u++){
   const ns=[...available].sort((x,y)=>strength(y,u)-strength(x,u))
   for(let j=0;j<Math.min(14,ns.length);j++){
    let n=ns[j],same=ns.filter(v=>v!==n&&ROSTER[v][0]===ROSTER[n][0]),other=ns.filter(v=>v!==n)
    let names=[n,...(same.length>=2&&j%3!==2?same:other).slice(0,2)]
    if(names.length<3)continue
    let t=configure({...preset(6),name:n+' · 自配'+units[u],u,m:names.map(n=>hero(n))})
    t.m.forEach((h,i)=>{
     let list=choicesFor(h,i)
     for(let k=0;k<2;k++){
      let valid=list.filter(s=>!ruleError(t,s,h,k))
      if(valid.length)h.sk[k]=valid[(j+k)%Math.min(4,valid.length)]
     }
    })
    include(t,j===0?2:-1)
   }
  }
 }
 function strength(n,u){
  return grades.indexOf(ROSTER[n][6][u])*15+HERO_META[n].star*6+Math.max(ROSTER[n][2],ROSTER[n][4])/15+(stock.on?stock.h[n]*2:0)+(profile.armor&&n==='陆逊'||profile.active>=4&&n==='诸葛亮'?16:0)
 }
 return rows.sort((x,y)=>y.p-x.p).slice(0,limit).map(o=>[o.t,b])
}
function startSearch(mode){
 let locks=[0,1,2].filter(j=>mode===1&&$('lock'+j).checked)
 if(locks.length===3)return toast('请至少留出一个可调整的位置')
 let options=choosePlans(mode,locks,+$('limitN').value)
 let plan={slots:mode===2?+$('slots').value:1,pin:mode===2&&$('pin').checked}
 if(plan.pin&&!options.some(p=>fitKey(p[0])===fitKey(ts[0])))return toast('当前我方不满足剧本、战法或库存限制')
 if(!options.length||mode===1&&options.length===1&&fitKey(options[0][0])===fitKey(ts[0]))return toast('没有符合条件的新方案，请检查个人库、剧本和锁定位置')
 run(['反向配将','保留核心','多队共存'][mode],+$('studyN').value,options,BASE_SEED,true,plan)
}
function combineRows(rows,{slots,pin}){
 const keys=rows.map(o=>new Set(o.pair[0].m.flatMap(h=>['将'+h.n,...h.sk.filter(Boolean).map(n=>'法'+n)])))
 let best=[],value=-1
 const fixed=pin?rows.findIndex(o=>fitKey(o.pair[0])===fitKey(ts[0])):-1
 if(pin&&fixed<0)return []
 const walk=(start,ids,score,used)=>{
  if(ids.length>best.length||ids.length===best.length&&score>value){best=ids;value=score}
  if(ids.length===slots)return
  for(let i=start;i<rows.length;i++){
   if(best.length===slots&&score+(slots-ids.length)*rows[i].score<=value)break
   if(i===fixed||[...keys[i]].some(k=>used.has(k)))continue
   walk(i+1,ids.concat(i),score+rows[i].score,new Set([...used,...keys[i]]))
  }
 }
 walk(0,pin?[fixed]:[],pin?rows[fixed].score:0,pin?keys[fixed]:new Set())
 return best
}
function matrixPool(){return [ts[0],ts[1],...META_TEAMS.map((q,i)=>standardTeam(i)),...saved,...formations.map((_,i)=>preset(i))]}
function matrixDialog(){
 modal('克制矩阵',`<p>选 2 至 12 队。每个组合独立推演一次并镜像显示双方对阵分。模板只套用剧本基础规则，当前两队保留各自的额外修正。</p>${studyCount()}
 <div class="row bankActions">${btn('热门 12 队','matrixPick(true)','text')}${btn('清空','matrixPick(false)','text')}<div class="grow"></div><small id="pairTotal"></small></div>
 <div class="opponents" onchange="pairTotal()">${html(matrixPool(),(t,i)=>check('mx'+i,(i<2?side[i]+' · ':'')+esc(t.name)+' '+units[t.u][0],[0,1,3,7,8,11].includes(i)))}</div>`,ok('startMatrix()','生成矩阵'),true)
 pairTotal();$('studyN').onchange=pairTotal
}
function matrixPick(yes){matrixPool().forEach((_,i)=>$('mx'+i).checked=yes&&i>=2&&i<14);pairTotal()}
function selectedMatrix(){return matrixPool().map((t,i)=>$('mx'+i).checked?i<2?copy(t):attachField(copy(t),{id:chapterId(ts[0]),alias:ts[0].field?.alias}):null).filter(Boolean)}
function pairTotal(){let n=selectedMatrix().length;$('pairTotal').textContent=n+' 队 · '+num(n*(n-1)/2*+$('studyN').value)+' 场'}
function startMatrix(){
 let list=selectedMatrix(),options=[]
 if(list.length<2||list.length>12)return toast('请选择 2 至 12 支队伍')
 list.forEach((t,i)=>{t.matrixId=i;for(let j=0;j<i;j++)options.push([list[j],t])})
 run('克制矩阵',+$('studyN').value,options,BASE_SEED,true)
}
function matrixView(r){
 let list=[],arr={}
 r.rows.forEach((o,k)=>{
  let [i,j]=o.pair.map(t=>{list[t.matrixId]=t;return t.matrixId})
  arr[i+','+j]=[k,o.score];arr[j+','+i]=[k,100-o.score]
 })
 return `<section class="panel labPanel"><h2>克制矩阵</h2><p>行对列得分 · 每组 ${num(r.N)} 场 · <b class="pos">青色占优</b>　<b class="neg">红色承压</b>　点方格查看行方战报</p><div class="tableScroll"><table class="heat"><thead><tr><th>行方 / 列方</th>${html(list,(t,i)=>'<th>'+(i+1)+'</th>')}<th>均分</th></tr></thead>
 <tbody>${html(list,(t,i)=>{let scores=[];return `<tr><th>${i+1} · ${esc(t.name)}</th>${html(list,(_,j)=>{
  if(i===j)return '<td>—</td>'
  let [k,x]=arr[i+','+j];scores.push(x)
  return `<td style="background:rgba(${x>=50?'31,146,122':'194,82,54'},${.05+Math.abs(x-50)*.008})">${btn(x.toFixed(1),'matrixDetail('+k+','+(j<i)+')')}</td>`
 })}<th>${(sum(scores)/scores.length).toFixed(1)}</th></tr>`})}</tbody></table></div><p>对阵分兼顾胜平和兵损。反向格由同一组结果换算，避免两次随机抽样产生偏差。</p>${btn('重新选择','matrixDialog()','border')}</section>`
}
function matrixDetail(k,flip){
 let r=report.rows[k],s=+flip,[a,b]=flip?[...r.pair].reverse():r.pair
 modal('矩阵对局',`<p>${esc(a.name)} · ${lineup(a)}<br>对阵 ${esc(b.name)} · ${lineup(b)}</p>${gradeBox(flip?100-r.score:r.score)}${summary({...r,w:flip?[...r.w].reverse():r.w})}<p>场均兵损 ${num(r.loss[s])} / ${num(r.loss[1-s])}</p><p>原始战报按 ${esc(r.pair[0].name)} 为我方展示。载入行方后可重新模拟。</p>`,btn('原始战报','openRow('+k+')','border')+ok('loadMatrix('+k+','+flip+')','载入行方'))
}
function loadMatrix(k,flip){let p=copy(report.rows[k].pair);ts=flip?p.reverse():p;smallSide=0;refresh();scrollTo(0,0)}
function recommendation(r){
 let combo=r.mode==='多队共存',indices=combo?combineRows(r.rows,r.plan):r.rows.map((_,i)=>i)
 let orig=r.rows.find(o=>fitKey(o.pair[0])===fitKey(ts[0]))
 let title=combo?'共存方案 · '+indices.length+' / '+r.plan.slots+' 队':r.mode+' · '+indices.length+' 组'
 return `<section class="panel labPanel"><h2>${title}</h2><p>对阵 ${esc(ts[1].name)} · 每组 ${num(r.N)} 场。${combo?'已排除同名武将和重复战法，得分仅针对当前敌方。':orig?'分差相对当前阵容，接近的结果建议加大场次复核。':'原队不符合筛选条件，未计入。'}</p>
 ${combo&&indices.length<r.plan.slots?'<p class="warning">候选中未找到足够的无冲突阵容，可扩大候选范围。</p>':''}
 ${html(indices,(k,j)=>{
  let o=r.rows[k],t=o.pair[0],d=o.score-(orig?.score||0)
  return `<div class="compareRow"><div class="row"><b>${j+1}　${esc(t.name)} · ${units[t.u]}</b><div class="grow"></div><strong>${o.score.toFixed(1)} 分</strong></div>
  <div class="row"><small>${lineup(t)}</small><div class="grow"></div>${orig?'<b class="'+(d>=0?'pos':'neg')+'">'+(orig===o?'参照':(d>0?'+':'')+d.toFixed(1))+'</b>':''}</div>
  ${summary(o)}<details ${j<1||combo?'open':''}><summary>配将与克制依据</summary>${html(t.m,h=>'<p>'+h.n+' · '+h.red+' 红　'+esc(h.sk.join(' / '))+'</p>')}${explain(o,o.pair)}</details>
  <div class="row"><small>我损 ${num(o.loss[0])}　敌损 ${num(o.loss[1])}</small><div class="grow"></div>${btn('战报','openRow('+k+')','text')}${btn('应用','applyRow('+k+')','border')}</div></div>`
 })}${combo?btn('收藏整组','saveCombination()','primary'):''}</section>`
}
function saveCombination(){
 const ids=combineRows(report.rows,report.plan)
 for(let k of ids){let t=report.rows[k].pair[0];if(!saved.some(s=>JSON.stringify(s)===JSON.stringify(t)))saved.unshift(copy(t))}
 storeData('saved',saved);toast('共存方案已加入阵容库')
}
// 有向对局按两队配置匹配。等价的反向对局可复用实战样本。
function teamCode(t){
 const raw=JSON.stringify([t.u,t.m.map(h=>[h.n,h.f,h.lv,h.red,h.hp,h.ranks,h.p,h.eq,h.gear,h.book,h.sk,h.sl,h.custom]),t.phase,t.morale,t.tech,t.building,t.advisor,t.faction,t.bond,t.buff,t.field||null])
 let k=2166136261,l=5381
 for(let c of raw){let v=c.charCodeAt(0);k=Math.imul(k^v,16777619);l=Math.imul(l,33)^v}
 return (k>>>0).toString(36)+'-'+(l>>>0).toString(36)
}
function observed(pair){
 let [a,b]=pair.map(teamCode),w=[0,0,0]
 for(let x of samples){
  if(x.a===a&&x.b===b)x.w.forEach((n,i)=>w[i]+=n)
  else if(x.a===b&&x.b===a)x.w.forEach((n,i)=>w[2-i]+=n)
 }
 return w
}
function adjusted(r,pair){
 let w=observed(pair),n=sum(w),p=r.w.map((v,i)=>(20*v/r.N+w[i])/(20+n))
 let change=70*(p[0]+p[1]/2-(r.w[0]+r.w[1]/2)/r.N)
 return {n,w,p,score:cap(r.score+change,0,100)}
}
function explain(r,pair){
 const [t,e]=pair,c=counter(t.u,e.u),et=enemyType(e),our=enemyType(t),notes=[]
 let ctrl=r.control.map((x,i)=>x/Math.max(1,r.turns[i])),main=r.m[0].dead
 const enemyDmg=r.m.slice(3).flatMap(h=>h.sk.map(s=>[h.n,s])).sort((a,b)=>b[1].dmg-a[1].dmg)[0]
 if(c)notes.push(units[t.u]+' 对 '+units[e.u]+(c>0?'有克制优势，模型按我方输出 +15% 结算。':'受到压制。可试 '+(units[restraints.indexOf(e.u)]||'常规兵种')+'，也要检查适性和兵种战法。'))
 if(et.armor)notes.push(our.fire?'我方有灼烧来源，能触发藤甲额外兵损。':'敌带藤甲兵，建议试配陆逊或火炽原燎，再对比兵损。')
 if(et.fire&&our.armor)notes.push('我方藤甲遇灼烧有额外兵损风险，可用陷阵营对照。')
 if(et.rush)notes.push(t.m.some(h=>h.sk.includes('盛气凌敌'))?'前两回合缴械可打断敌方普攻与后续突击，注意洞察。':'敌方依赖普攻与突击，建议试配盛气凌敌，留意敌方洞察。')
 if(ctrl[0]>ctrl[1]+.07)notes.push('我方受控行动占比 '+pct(ctrl[0])+'，高于敌方的 '+pct(ctrl[1])+'。可测试草船借箭或刮骨疗毒。')
 if(main>.42)notes.push('我方主将阵亡率 '+pct(main)+'，建议测试暂避其锋的保护目标，或给副将配置折冲御侮。')
 if(r.early[1]>r.early[0]*1.25)notes.push('前三回合敌方场均伤害高出 '+num(r.early[1]-r.early[0])+'，可测试前期减伤或先攻控制。')
 if(!notes.length)notes.push('兵种未形成直接克制。可锁定主将，比较替换副将前后的场均兵损。')
 let adj=adjusted(r,pair),p=r.w[0]/r.N,z=1.96,half=z*Math.sqrt(p*(1-p)/r.N+z*z/(4*r.N*r.N))/(1+z*z/r.N),center=(p+z*z/(2*r.N))/(1+z*z/r.N)
 return `<div class="explain"><b>${esc(fieldName(t))} · ${r.score>55?'我方占优':r.score<45?'我方承压':'双方接近'}</b>
 <p>敌方主要伤害来自 ${enemyDmg[0]}的「${esc(enemyDmg[1].name)}」，场均 ${num(enemyDmg[1].dmg)}。</p>
 ${html(notes.slice(0,4),n=>'<p>'+n+'</p>')}
 <small>模拟胜率 95% 抽样区间 ${pct(Math.max(0,center-half))} 至 ${pct(Math.min(1,center+half))}，仅描述模拟波动。建议需再试算验证。</small>
 ${adj.n?`<p class="pos">本机实战 ${adj.n} 场 · 校准分 ${adj.score.toFixed(1)} · 胜 ${pct(adj.p[0])}　平 ${pct(adj.p[1])}　负 ${pct(adj.p[2])}</p>`:''}</div>`
}
function diagnosis(r){return `<section class="labPanel panel"><div class="row"><h3>对局诊断</h3><div class="grow"></div>${btn('保留核心','searchDialog(1)','text')}${btn('录入实战','calibrate()','text')}</div>${explain(r,ts)}${turnNotes(r)}</section>`}
function calibrate(){
 let w=observed(ts),current=report?.mode==='对战'?adjusted(report,ts):null
 modal('实战校准',`<div class="enemystrip"><small>${esc(fieldName(ts[0]))} · 当前配置已匹配 ${sum(w)} 场</small><h3>${lineup(ts[0])}</h3>对阵　${lineup(ts[1])}</div>
 <p>按当前双方配置录入真实战报，胜平负均从我方视角填写。请先对齐兵种、红度、兵力和剧本。支持累计多批数据。</p>
 <div class="tri">${html(['胜','平','负'],(n,i)=>label(n+'场',input('w'+i,0,0,100000)))}</div>
 <p>已记录 ${w[0]} 胜 / ${w[1]} 平 / ${w[2]} 负</p>
 ${current?'<p>模拟分 '+report.score.toFixed(1)+'　校准分 '+current.score.toFixed(1)+'　校准胜率 '+pct(current.p[0])+'</p>':''}
 <details class="sourceRow"><summary>批量上传战报与备份</summary><p>仅支持 UTF-8 的 CSV 统计表。三列文件首行为「胜,平,负」，后续每行一批，归到当前对局。备份文件保留配置编号，可跨设备恢复样本。重复导入会累加。</p>
 <div class="row bankActions">${btn('下载模板','sampleFile(true)','text')}${btn('导出全部','sampleFile(false)','text')}<label class="border upload">导入 CSV<input type="file" accept=".csv,text/csv" onchange="readSample(this.files[0])"></label></div></details>
 <details class="sourceRow"><summary>校准方法与记录 · ${samples.length} 批</summary><p>原始模拟按 20 场先验权重，和同配置实战的胜、平、负次数相加后归一化，更新对阵分的胜平部分。反向对局反转胜负。保留模拟兵损和原始排序供对照，不修改战法概率。样本仅在本浏览器保存。</p>
 ${html(samples.slice(0,100),(x,i)=>`<div class="row"><small>${esc(x.title)} · ${x.w.join(' / ')}</small><div class="grow"></div>${btn('删除','dropSample('+i+')','text')}</div>`)}</details>`,btn('完成','closeBox()','border')+ok('recordMatch()','追加战报'))
}
function currentSample(w){return {a:teamCode(ts[0]),b:teamCode(ts[1]),w,title:fieldName(ts[0])+' '+lineup(ts[0])+' 对 '+lineup(ts[1])}}
function addSamples(arr){
 if(!arr.length||arr.some(x=>!sum(x.w)||x.w.some(n=>!Number.isInteger(n)||n<0||n>100000)))return toast('每行请填写有效的胜平负场次，至少一场')
 if(arr.length+samples.length>2000)return toast('最多保留 2000 批，请先导出并整理')
 samples=arr.concat(samples);persistSamples();toast('已追加 '+arr.length+' 批实战记录')
}
function persistSamples(){storeData('observed5',samples);render();calibrate()}
function recordMatch(){addSamples([currentSample([0,1,2].map(i=>+$('w'+i).value))])}
function dropSample(i){samples.splice(i,1);persistSamples()}
function sampleFile(template){
 let content=template?'胜,平,负\r\n':'我方编号,敌方编号,胜,平,负,备注\r\n'+samples.map(x=>[x.a,x.b,...x.w,x.title.replace(/[,=\r\n@+\-"]/g,' ')].join(',')).join('\r\n')
 let a=document.createElement('a');a.download=template?'当前对局战报模板.csv':'将策实战备份.csv';a.href=URL.createObjectURL(new Blob(['\ufeff'+content],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1200)
}
function csvRows(text){
 let [head,...rows]=text.trim().split(/\r?\n/),backup=head==='我方编号,敌方编号,胜,平,负,备注'
 if(!backup&&head!=='胜,平,负')throw Error()
 return rows.filter(s=>s.trim()).map(s=>{
  let a=s.split(',').map(x=>x.trim()),v=backup?a.slice(2,5):a
  if(a.length!==(backup?6:3)||!v.every(x=>/^\d{1,6}$/.test(x))||backup&&!a.slice(0,2).every(x=>/^[a-z0-9]{1,8}-[a-z0-9]{1,8}$/.test(x)))throw Error()
  return backup?{a:a[0],b:a[1],w:v.map(Number),title:a[5].slice(0,100)}:currentSample(v.map(Number))
 })
}
async function readSample(f){
 if(!f||f.size>1024*1024)return toast('请选择小于 1 MB 的 CSV')
 try{const arr=csvRows(await f.text());if(!box.open)return;modal('确认导入',`<p>将追加 ${arr.length} 批，共 ${num(sum(arr.map(x=>sum(x.w))))} 场。重复记录会累加。</p>`,btn('返回','calibrate()','border')+ok('addSamples(importRows)','确认导入'));importRows=arr}catch{toast('格式不符，请使用下载的模板')}
}
let importRows=[]
render()
