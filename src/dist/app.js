const $=x=>document.getElementById(x),app=$('app'),box=$('box'),num=n=>Math.round(n).toLocaleString('en-US'),pct=n=>(100*n).toFixed(1)+'%',copy=globalThis.structuredClone||(x=>JSON.parse(JSON.stringify(x))),esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,"&#39;"),html=(a,fn)=>a.map(fn).join('')
// Older in-app browsers can lack native dialogs.
if(typeof box.showModal!=='function'){
 box.setAttribute('role','dialog');box.setAttribute('aria-modal','true')
 box.showModal=function(){this.open=true;this.setAttribute('open','');document.body.classList.add('dialogActive')}
 box.close=function(){this.open=false;this.removeAttribute('open');document.body.classList.remove('dialogActive');this.onclose?.()}
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&box.open)box.close()})
}
const paths={battle:'M3 3l4 1 12 12-3 3L4 7zM14 21l7-7m-2 5 2 2M14 9l5-5 2-1-1 4-4 4M3 14l7 7m-5-2-2 2m3-3 4-4',lib:'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',history:'M3 12a9 9 0 1 0 2-6l-2 3m0-6v6h6m3-2v6l3 2',help:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01',swap:'M4 8h16l-4-4M20 16H4l4 4',down:'M6 9l6 6 6-6',save:'M5 3h14v18l-7-5-7 5z',tune:'M3 6h6m4 0h8M3 12h12m4 0h2M3 18h3m4 0h11M9 4v4m10 2v4M6 16v4',reset:'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6',flag:'M5 22V4q4-3 8 0t8 0v10q-4 3-8 0t-8 0',chart:'M4 20v-7m6 7V4m6 16v-9m5 9V7',spark:'M10 4q1 7 8 9-7 1-8 8-1-7-8-8 7-2 8-9M19 2v6m-3-3h6',close:'M6 6l12 12M18 6 6 18',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',pen:'M4 16L16 4q4-3 5 2L8 19l-5 1zM14 6l4 4',users:'M16 21v-3q0-4-4-4H6q-4 0-4 4v3m11-14a4 4 0 1 1-8 0 4 4 0 0 1 8 0m4-4q6 4 0 8m1 3q4 1 4 6',trash:'M3 6h18M6 6l1 15h10l1-15M10 10v7m4-7v7M9 6V3h6v3',plus:'M12 4v16M4 12h16',check:'M4 12l5 5L20 6',back:'M15 6l-6 6 6 6'}
const ic=(name,size=18)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
const btn=(s,c,cls='',title='')=>`<button class="${cls}" onclick="${c}" ${title?'title="'+title+'" aria-label="'+title+'"':''}>${s}</button>`,icon=(i,c,t)=>btn(ic(i),c,'icon',t)
const side=['我方','敌方']
function read(k,d){try{return JSON.parse(localStorage.getItem('jc2'+k))??d}catch{return d}}
function storeData(k,d){try{localStorage.setItem('jc2'+k,JSON.stringify(d))}catch{toast('本机存储空间不足，记录未保存')}}
let ts=read('teams',[preset(0),preset(1)]),saved=read('saved',[]),hist=read('hist',[]),page=0,N=100,report=null,tab=0,worker,timer,level=0,season='PK'
ts.forEach(fixTeam);saved.forEach(fixTeam)
for(let record of hist){record.ts.forEach(fixTeam);record.options.flat().forEach(fixTeam)}
initFaces()
function toast(msg){(box.open?box:document.body).append($('toast'));$('toast').textContent=msg;$('toast').className='visible';clearTimeout(timer);timer=setTimeout(()=>$('toast').className='',2400)}
function closeBox(){box.close()}
function modal(title,body,footer='',wide=false,back=''){
 document.body.append($('toast'));box.innerHTML=`<div class="modalhead row">${back?icon('back',back,'返回'):''}<h2>${title}</h2>${icon('close','closeBox()','关闭')}</div><div class="body">${body}</div>${footer?'<div class="foot row">'+footer+'</div>':''}`;box.className=wide?'wide':'';if(!box.open)box.showModal();box.querySelector('.body').scrollTop=0
}
box.onclick=e=>{if(e.target===box&&e.clientX>=0){let a=box.getBoundingClientRect();if(e.clientX<a.left||e.clientX>a.right||e.clientY<a.top||e.clientY>a.bottom)closeBox()}}
box.onclose=()=>{document.body.append($('toast'));if(worker&&!box.open){worker.terminate();worker=null}}
const ok=(c,s='确认保存')=>btn(s,c,'primary'),opts=(a,k)=>html(a,(s,i)=>`<option value="${i}" ${k===s?'selected':''}>${esc(s)}</option>`),sel=(a,k,c)=>`<select onchange="${c}">${opts(a,k)}</select>`
const label=(s,h)=>`<label><span>${s}</span>${h}</label>`,input=(id,x,min,max)=>`<input type="number" id="${id}" value="${x}" min="${min}" max="${max}" inputmode="numeric">`,get=id=>{let e=$(id);return cap(Math.round(+e.value||0),+e.min,+e.max)}
const mainTitle=['阵容推演','阵容库','推演记录'],stage=(i)=>{page=i;render();scrollTo(0,0)}
function refresh(){report=null;storeData('teams',ts);closeBox();render()}
function card(t,h,i,j){
 let go=`edit(${i},${j})`
 return `<article><button class="face" onclick="choose(${i},${j})" title="更换${h.n}">${pic(h.n)}<span class="role">${j?'副将':'主将'}</span><span class="country">${fieldCamp(t,h)}</span><strong>${h.n}</strong><small>Lv.${h.lv}</small></button>
 <div class="stat row"><button class="grade" aria-label="${h.n}兵种适性" onclick="gradeQuick(${i},${j})">${apt(t,h)}${ic('down',11)}</button><button onclick="${go}">${num(h.hp)} 兵${ic('pen',13)}</button></div>
 <div class="skills">${html(battleNames(t,h).slice(0,3),(s,k)=>btn(`<b class="rank ${k?'':'native'}">${k?h.custom[k-1]?'演':TACTIC_RANK[s]||'+':'固'}</b><span>${esc(s)||'选择战法'}</span>`,k?`choose(${i},${j},${k-1})`:go,'sk'))}</div>
 ${btn(ic('book',15)+shortBook(h)+ic('down',14),`quickBook(${i},${j})`,'book',h.n+'兵书 '+h.book.join(' '))}
 </article>`
}
const troops=t=>sum(t.m.map(h=>h.hp))
function team(t,i){
 return `<section class="army team${i} ${smallSide===i?'showSide':''}"><div class="row teamhead"><div class="banner">${side[i]}</div>${btn(esc(t.name)+ic('down',16),`pickTeam(${i})`,'teamname')}<div class="grow"></div>${icon('save',`saveTeam(${i})`,'收藏阵容') }${icon('tune',`teamEdit(${i})`,'队伍设置')}</div>
 <div class="row sub">${sel(units,units[t.u],`ts[${i}].u=+this.value;refresh()`)}<span>士气 <b>${t.morale}</b></span><span>兵力 <b>${num(troops(t))}</b></span>${btn('队伍设置',`teamEdit(${i})`,'text')}</div>
 ${chapterId(t)&&t.m.some(h=>!inEra(t,h))?'<div class="warning">含后续赛季武将，仅作跨赛季对照。</div>':''}
 ${teamIssues(t).length?'<div class="warning">'+teamIssues(t).map(esc).join('、')+'</div>':''}${t.migrated?'<div class="warning">旧版示例已替换，请核对战法和空位。'+btn('知道了','delete ts['+i+'].migrated;refresh()','text')+'</div>':''}
 <div class="tri">${html(t.m,(h,j)=>card(t,h,i,j))}</div>${lyBlock(t,i)}</section>`
}
function render(){
 $('nav').innerHTML=html(['对战模拟','阵容库','推演记录'],(s,i)=>btn(ic(['battle','lib','history'][i])+s,`stage(${i})`,page===i?'selected':''))
 $('help').innerHTML=ic('help')+'<span>使用说明</span>'
 let head=`<div class="title row"><h1>${mainTitle[page]}</h1><div class="grow"></div>${!page&&typeof hostedEdition!=='undefined'?'<a class="soft portable" href="jiangce.zip" download="jiangce.zip">下载离线包</a>':''}${!page?btn(ic('book',16)+'数据复核','audit()','soft')+btn(ic('reset',16)+'重置阵容','resetTeams()','soft'):''}</div>`
 app.innerHTML=head+(page===1?library():page===2?historyView():`${researchBar()}${mobileTeams()}<div class="versus">${team(ts[0],0)}${btn(ic('swap',21),'swap()','swap','交换双方阵容')}${team(ts[1],1)}</div>
 ${pacePanel()}<section class="bar row"><div class="range row"><b>模拟场次</b><div class="segments">${html([1,100,1000,10000],(x,i)=>btn(['单场','百场','千场','万场'][i],`N=${x};render()`,N===x?'on':''))}</div></div>
 <button class="quick" onclick="document.getElementById('rating').scrollIntoView({behavior:'smooth'})"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M12 2 21 7v10l-9 5-9-5V7z M12 7l5 3-1 6-7 1-2-6z"/></svg><span id="quickScore">阵容评分</span></button><div class="grow"></div><div class="actions row">${btn(ic('spark')+'战法优选','suggest()','border') }${btn(ic('chart')+'多队评测','compare()','border') }${btn(ic('battle',21)+'开始推演','run()','primary start')}</div></section>
 <div id="results">${report?resultView():''}</div>${ratingPanel()}<div class="hint row">${ic('help',15)}<span>非官方估算 · 点头像换将，点战法演练</span>${btn('模型说明','help()','text')}${typeof hostedEdition==='undefined'?'<small>离线版 · 免登录</small>':'<a href="offline.html" download="Jiangce.html">下载单文件</a>'}</div>`)
 if(!page)syncRating()
}
function resetTeams(){modal('重置阵容','恢复为蜀智弓对阵东吴都督，已收藏的阵容和历史记录会保留。',ok('ts=[preset(0),preset(1)];refresh()','确认重置'))}
function swap(){ts.reverse();refresh()}
function saveTeam(i){modal('收藏阵容',label('阵容名称',`<input id="sn" maxlength="14" value="${esc(ts[i].name)}">`)+'<p>保存在当前浏览器，可从阵容库载入。</p>',ok(`saveNow(${i})`,'收藏'))}
function saveNow(i){let s=$('sn').value.trim();if(!s)return toast('请输入阵容名称');ts[i].name=s;saved.unshift(copy(ts[i]));storeData('saved',saved);refresh();toast('已收藏到阵容库')}
const teams=()=>[...saved,...formations.map((_,i)=>preset(i))]
function useTeam(n,i){smallSide=i;ts[i]=n<saved.length&&chapterId(teams()[n])===chapterId(ts[i])&&fieldName(teams()[n])===fieldName(ts[i])?copy(teams()[n]):withChapter(teams()[n],ts[i]);page=0;refresh();scrollTo(0,0);toast('已设为'+side[i])}
function tile(t,n,i){
 return `<div class="tile"><div class="row"><b>${esc(t.name)}</b><small>${units[t.u]} · ${num(troops(t))}</small><div class="grow"></div>${n<saved.length&&i==null?icon('trash',`removeTeam(${n})`,'删除收藏'):''}</div><div class="row lineup">${html(t.m,h=>`<span>${pic(h.n)}${h.n}</span>`)}</div><div class="row">${i==null?html(side,(s,j)=>btn('设为'+s,`useTeam(${n},${j})`,'border')):btn('选用阵容',`useTeam(${n},${i})`,'border')}</div></div>`
}
function library(i){return `${i==null?'<div class="panel"><label class="border upload">批量导入游戏头像<input type="file" multiple accept="image/png,image/webp,image/jpeg" onchange="addFaces(this)"></label><p>按文件名匹配，如赵云.png、SP关羽.jpg。仅保存在当前浏览器，不上传。缺图时显示姓氏。</p></div>':''}<div class="lib">${html(teams(),(t,n)=>(n===0&&saved.length?'<h3>我的收藏</h3>':n===saved.length?'<h3>预设阵容 · 32 队</h3>':'')+tile(t,n,i))}</div>`}
function pickTeam(i){modal('切换'+side[i]+'阵容',library(i),'',true)}
function removeTeam(n){modal('删除收藏','确定删除「'+esc(saved[n].name)+'」吗？',ok(`saved.splice(${n},1);storeData('saved',saved);closeBox();render()`,'删除'))}

let T,H,I,J,K,filter,items
function teamEdit(i){
 I=i;T=copy(ts[i])
 modal(side[i]+'队伍设置',`<div class="fields">
 ${label('兵书赛季',chapterId(T)>0&&chapterId(T)<=3?'<b>'+T.phase+' · 由剧本决定</b>':sel(['S1','S2','S3','PK'],T.phase,"T.phase=['S1','S2','S3','PK'][this.value]"))}
 ${label('队名',`<input maxlength="14" id="tn" value="${esc(T.name)}">`)}
 ${label('兵种',sel(units,units[T.u],'T.u=+this.value'))}
 ${label('士气 · 0–100',input('mor',T.morale,0,100))}
 ${label('军师 · 简化加成',sel(advisers,T.advisor,'T.advisor=advisers[this.value]'))}
 ${label('科技属性加成 %',input('tech',T.tech,0,40))}
 ${label('建筑四维加点',input('building',T.building,0,100))}
 ${label('额外增减伤 %',input('buff',T.buff,-50,50))}
 ${label('全队红度',sel(['保持原样','白板','半红 · 3','满红 · 5'],'保持原样','T.red=[null,0,3,5][this.value]'))}
 </div><h3>队伍加成</h3>${html(['faction','bond'],(k,j)=>`<label class="check"><input type="checkbox" ${T[k]?'checked':''} onchange="T.${k}=this.checked">${j?'缘分 · '+(bond(T)||'未匹配已建模缘分'):'同阵营 · '+(fieldUnity(T)?'四维 +10%':'未满足')}</label>`)}
 <p>切换兵书赛季将卸下不符合条件的兵书。科技、建筑可填写实际面板增量。军师只折算部分效果。${advisers.slice(1).map((n,i)=>n+['提升主动率','减伤','加速','增伤','吸血','提供抵御','提升暴击率','提升治疗'][i]).join('，')}。</p>`,ok('commitTeam()'))
}
function commitTeam(){
 Object.assign(T,{name:$('tn').value.trim()||'自选阵容',morale:get('mor'),tech:get('tech'),building:get('building'),buff:get('buff')})
 if(T.red!=null)for(let h of T.m){let j=h.p.indexOf(Math.max(...h.p));h.red=T.red;h.p=[0,0,0,0];h.p[j]=points(h)}
 delete T.red;ts[I]=fixTeam(T);refresh()
}
function edit(i,j){I=i;J=j;T=copy(ts[i]);H=T.m[j];paintHero()}
function paintHero(){
 modal('武将配置 · '+H.n,`${faceActions()}<div class="fields">
 ${label('等级',input('lv',H.lv,1,50))}${label('当前兵力',input('hp',H.hp,1,20000))}
 ${label('红度',sel(['0 · 白板','1','2','3','4','5 · 满红'],['0 · 白板','1','2','3','4','5 · 满红'][H.red],'H.red=+this.value;calc()'))}
 ${label('阵营',sel(camps,H.f,'H.f=camps[this.value];calc()'))}
 ${label('装备特技',sel(gear,H.gear,'H.gear=gear[this.value];calc()'))}</div>
 <h3>兵种适性</h3><div id="rankRows"></div><h3 class="row">属性加点 <small id="rest"></small><div class="grow"></div>${btn('清空','alloc(-1)','text')}</h3>
 <div class="points"><small>属性</small><small>加点</small><small>装备</small><small>战斗面板</small><small></small>
 ${html(attrs,(x,k)=>`<b>${x}</b>${input('p'+k,H.p[k],0,100)}${input('e'+k,H.eq[k],0,150)}<strong id="v${k}"></strong>${btn('全加',`alloc(${k})`,'text')}`)}</div>
 <h3>兵书</h3><div id="books"></div><h3>战法等级</h3>
 ${html(skillnames(H).slice(0,3),(x,k)=>{let z=skill(H,k);return x?`<div class="skillLine row"><div>${esc(x)}<small>${k?z[0]+' · '+pct(z[1])+' · '+z[2]+' '+Math.round(z[3]*100)+'% '+z[5]:INNATE_BASE[H.n][0]+' · '+pct(INNATE_BASE[H.n][1])+' · 自带战法'}</small></div>${input('sl'+k,H.sl[k],1,10)}</div>`:''})}
 <p>面板含适性、同阵营、装备和部分常驻加成。${HERO_META[H.n].estimated||HERO_META[H.n].baseEstimated?'该武将含估算基础属性或适性。':''}战法展示模型参数，复杂效果已折算。</p>`,btn('更换武将','choose(I,J)','border')+(J?btn('设为主将','commitHero(true)','border'):'')+ok('commitHero()'))
 rankRows();showBooks();box.querySelectorAll('input').forEach(x=>x.oninput=calc);calc()
}
function calc(){
 H.lv=get('lv');H.hp=get('hp')
 for(let k=0;k<4;k++){H.p[k]=get('p'+k);H.eq[k]=get('e'+k);if($('sl'+k))H.sl[k]=get('sl'+k)}
 let p=points(H)-sum(H.p);$('rest').textContent='剩余 '+p+' / '+points(H);$('rest').style.color=p<0?'var(--red)':''
 stats(T,H).forEach((n,i)=>$('v'+i).textContent=n);return p
}
function alloc(i){for(let j=0;j<4;j++)$('p'+j).value=i===j?points(H):0;calc()}
function commitHero(main){
 if(calc()<0)return toast('加点超出上限，请重新分配')
 if(!bookOK(H.n,H.book,T.phase))return toast('请勿重复选择兵书')
 if(main)[T.m[0],T.m[J]]=[H,T.m[0]]
 ts[I]=T;refresh()
}
function choose(i,j,k=-1){
 I=i;J=j;K=k;filter='全部';H=ts[i].m[j];let heroMode=k<0
 let cats=heroMode?camps:['主动','突击','指挥','被动','阵法','兵种','传承','事件','剧本']
 modal(heroMode?'选择武将 · '+side[i]:'选择战法 · '+H.n,`${heroMode?heroField():chapterId(ts[i])===30?btn('龙舆争衡 · 三词条推演','lyEditor(I,J,K)','border'):''}<input type="search" placeholder="${heroMode?'搜索武将或自带战法':'搜索战法、效果或传承武将'}" oninput="choices()" id="query"><div class="filters">${html(['全部',...cats],x=>btn(x,`filter='${x}';choices()`))}</div><div id="choiceList"></div>`,heroMode?btn('配置当前武将','edit(I,J)','border'):btn('卸下战法',"setSk('',null)",'border')+ok('custom()','自定义战法'),true)
 choices()
}
function choices(){
 const q=$('query').value.trim().toUpperCase(),heroMode=K===-1
 box.querySelectorAll('.filters button').forEach(b=>b.className=b.textContent===filter?'on':'')
 items=Object.keys(heroMode?ROSTER:TACTICS).filter(n=>{let t=heroMode?ROSTER[n]:TACTICS[n];return (filter==='全部'||filter===t[0]||!heroMode&&filter===TACTIC_SOURCE[n])&&(n+(heroMode?t[1]:t[5]+((REFERENCE[n]||LEARN_MORE[n])?.inherit||[]).join(''))).toUpperCase().includes(q)})
 if(heroMode)items.sort((a,b)=>HERO_META[b].star-HERO_META[a].star)
 let m=ts[I].m,used=heroMode?m.map(h=>h.n):m.flatMap(h=>h.sk)
 $('choiceList').innerHTML=`<p>共 ${items.length} 项 · ${heroMode?'显示当前兵种适性':'点战法查看演练等级、来源与试算'}</p><div class="options">${html(items,(n,i)=>`<button onclick="selectItem(${i})" ${used.includes(n)?'disabled':''}>${heroMode?pic(n):'<b class="rank">'+TACTIC_RANK[n]+'</b>'}<div><b>${n}</b><small>${used.includes(n)?'已上阵':!heroMode&&ruleError(ts[I],n,H,K)?ruleError(ts[I],n,H,K):heroMode?applicant(n):TACTICS[n][0]+' · '+Math.round(TACTICS[n][1]*100)+'%'}</small></div></button>`)}</div>`
}
function selectItem(i){
 let n=items[i]
 if(K<0){ts[I]=replaceHero(copy(ts[I]),J,n);return refresh()}
 previewTactic(i)
}
function setSk(n,z){H.sk[K]=n;H.custom[K]=z;refresh()}
function custom(){
 if(H.custom[K]?.[7]?.dragon&&chapterId(ts[I])===30)return lyEditor(I,J,K)
 let z=H.custom[K]||['主动',.5,'谋',1.2,2,'',0]
 modal('通用自定义战法',`<div class="fields">${label('战法名',`<input value="${esc(H.custom[K]?H.sk[K]:'自订战法')}" id="cn" maxlength="10">`)}
 ${label('类型','<select id="ct">'+opts(['主动','突击','指挥','被动','阵法','兵种'],z[0])+'</select>')}
 ${label('发动率 %',input('cp',z[1]*100,1,100))}
 ${label('目标数',input('cl',z[4],1,3))}
 ${label('效果','<select id="ck">'+opts(['谋','武','辅','疗'],z[2])+'</select>')}
 ${label('系数 %',input('cc',z[3]*100,0,500))}
 ${label('附加效果','<select id="cf">'+opts(['无','灼烧','急救','减伤','增伤','破防','震慑','缴械','混乱','虚弱','计穷','中毒','治疗','净化','先攻','抵御','连击','会心','奇谋','禁疗','洞察','反击','吸血','群攻'],z[5])+'</select>')}
 ${label('准备回合',input('cr',z[6],0,1))}</div><p>准备仅对主动战法有效。指挥、被动、阵法、兵种按开场触发，持续伤害或治疗按回合折算。</p>`,ok('saveCustom()','装备自定义战法'),false,'choose(I,J,K)')
}
function saveCustom(){
 const read=id=>$(id).selectedOptions[0].text,n=$('cn').value.trim()
 if(!n||Object.prototype.hasOwnProperty.call(TACTICS,n)||ts[I].m.some(h=>h.sk.some((s,k)=>s===n&&(h!==H||k!==K))))return toast('请填写不重复的战法名')
 setSk(n,[read('ct'),get('cp')/100,read('ck'),get('cc')/100,get('cl'),read('cf')==='无'?'':read('cf'),get('cr')])
}
function compare(){
 modal('多队评测',`<p>我方阵容分别对战选中的队伍，每队独立重复模拟。赛季方案只筛选对手，不限制手动配将。</p><div class="fields">
 ${label('评测方案',sel(['S1','S2','PK'],season,"season=['S1','S2','PK'][this.value];compare()"))}
 ${label('对手红度',sel(['白板','半红','满红'],['白板','半红','满红'][level],'level=+this.value'))}
 ${label('每队场次','<select id="count">'+opts([10,50,100,500,1000,10000],studyN())+'</select>')}
 </div><div class="row"><h3>选择对手</h3><div class="grow"></div>${btn('全选','markAll(true)','text') }${btn('清空','markAll(false)','text')}</div>
 <div class="opponents">${html([ts[1],...teams()],(t,i)=>{let j=i-saved.length-1;return `<label class="check"><input type="checkbox" name="opp" value="${i}" ${j>=2&&(season==='PK'||(season==='S1'?[4,7,8,9,24,26,27,28]:[4,7,8,9,11,12,19,24,26,27,28]).includes(j))?'checked':''}>${i===0?'当前 · ':''}${esc(t.name)}<small>${units[t.u]}</small></label>`})}</div>`,ok('multi()','开始评测'))
}
function markAll(v){for(let e of document.getElementsByName('opp'))e.checked=v}
function multi(){
 let a=[ts[1],...teams()],options=[]
 for(let x of document.getElementsByName('opp'))if(x.checked){
  let t=copy(a[x.value]);if(+x.value>saved.length)for(let h of t.m){h.red=[0,3,5][level];h.p[h.p.indexOf(Math.max(...h.p))]=points(h)}
  options.push([ts[0],+x.value?withChapter(t,ts[1]):t])
 }
 if(!options.length)return toast('请至少选择一支队伍')
 run('多队评测',+$('count').selectedOptions[0].text,options)
}
function suggest(){
 modal('战法优选',`<p>逐个替换我方的一个战法，保留其余配置，对当前敌方每种搭配按首页所选场次试算（最低 100 场）。按胜平表现及双方兵损差排序。</p>
 ${label('优化位置','<select id="spot"><option value="-1">全部六个位置</option>'+html(ts[0].m.flatMap(h=>h.sk.map((s,i)=>h.n+' · '+(s||'空位'+(i+1)))),(n,i)=>`<option value="${i}">${esc(n)}</option>`)+'</select>')}
 <p>从常用的输出、控制、减伤和治疗战法中筛选。仅比较本次候选，未穷举所有组合。</p>`,ok('findBest()','开始优选'))
}
function findBest(){
 let options=[copy(ts)],used=ts[0].m.flatMap(h=>h.sk),spot=+$('spot').value
 for(let j=0;j<6;j++){
  if(spot>=0&&j!==spot)continue
  let h=ts[0].m[j>>1],a=stats(ts[0],h)
  for(let s of [...(a[0]>a[2]?['破阵摧坚','横扫千军','所向披靡','破军威胜','轻勇飞燕','暴戾无仁']:['夺魂挟魄','杯蛇鬼车','太平道法','当锋摧决','士别三日','四面楚歌']),'暂避其锋','刮骨疗毒','草船借箭','盛气凌敌','御敌屏障']){
   if(stock.on&&!stock.s[s]||used.includes(s)||!TACTICS[s]||ruleError(ts[0],s,h,j%2))continue
   let pair=copy(ts),t=pair[0],u=t.m[j>>1];t.name=h.n+' · '+(u.sk[j%2]||'空位')+' 换 '+s;u.sk[j%2]=s;u.custom[j%2]=null;options.push(pair)
  }
 }
 if(stock.on)options=options.filter(p=>fitOwned(p[0]))
 if(!options.length)return toast('个人库中无可用搭配')
 run('战法优选',studyN(),options)
}
function run(mode='对战',count=N,options=[],seed=globalThis.crypto?.getRandomValues?crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296),record=true,plan={}){
 if((options.length?options:[ts]).some(([a,b])=>chapterId(a)!==chapterId(b)))return modal('请统一双方剧本','<p>选择一个剧本后再比较双方。</p>',ok('fieldDialog()','选择剧本'))
 const invalid=(options.length?options:[ts]).flatMap(pair=>pair.flatMap(t=>teamIssues(t)))
 if(invalid.length)return modal('请先调整战法','<p>'+[...new Set(invalid)].map(esc).join('<br>')+'</p>',ok('closeBox()','知道了'))
 const total=count*(options.length||1)
 modal(mode==='对战'?'正在推演':mode,`<div class="progress"><h2 id="done">0 / ${num(total)}</h2><progress id="prog" value="0" max="1"></progress><p>正在逐场结算战法、伤害与伤兵…</p></div>`,btn('取消','closeBox()','border'))
 if(worker)worker.terminate()
 const w=worker=makeRunner()
 w.onerror=e=>{console.error(e);closeBox();toast('计算失败，请重试或重置阵容')}
 w.onmessage=({data:d})=>{
  if(worker!==w)return
  if(!d.result){$('done').textContent=num(d.p*total)+' / '+num(total);$('prog').value=d.p;return}
  w.terminate();worker=null;closeBox();report={mode,plan,...d.result};tab=0;frameIndex=0
  if(record){hist.unshift({version:6,plan,ts:copy(ts),seed,mode,N:count,options,time:Date.now(),total,w:report.w});hist=hist.slice(0,15);while(hist.length>1&&JSON.stringify(hist).length>1200000)hist.pop();storeData('hist',hist)}
  render();$('results').scrollIntoView({behavior:'smooth',block:'start'})
 }
 w.postMessage({ts,N:count,seed,mode,options})
}
function historyView(){return hist.length?`<section class="panel">${html(hist,(h,i)=>`<div class="history row"><div><b>${esc(h.ts[0].name)}${h.version===6?'':'（旧版记录，按新规则复算）'} · ${h.mode==='对战'?esc(h.ts[1].name):h.mode}</b><small>${new Date(h.time).toLocaleString('zh-CN')} · ${h.total} 场 ${h.w?' · 胜率 '+pct(h.w[0]/h.N):''}</small></div><div class="grow"></div>${btn('载入',`replay(${i},false)`,'border') }${btn('复现',`replay(${i},true)`,'primary')}</div>`)}</section>`:'<section class="panel blank"><h2>还没有推演记录</h2><p>本机最多保留最近 15 次推演，可载入配置或用相同随机种子复现。</p>'+ok('stage(0)','去推演')+'</section>'}
function replay(i,r){let h=hist[i];ts=copy(h.ts);if(h.mode==="对战"&&[1,100,1000,10000].includes(h.N))N=h.N;page=0;refresh();if(r)run(h.mode,h.N,h.options,h.seed,false,h.plan)}
function switchTab(i){tab=i;$('results').innerHTML=resultView()}
function summary(r){
 return `<div class="rates">${html(['胜','平','负'],(s,i)=>`<b>${s} ${pct(r.w[i]/r.N)} <small>${r.w[i]} 场</small></b>`)}</div><div class="line">${html(r.w,(v,i)=>`<i style="width:${100*v/r.N}%"></i>`)}</div>`
}
function details(r,i){
 let m=r.m.slice(i*3,i*3+3),hp=sum(m.map(x=>x.hp)),tot=sum(m.map(x=>x.max)),hurt=sum(m.map(x=>x.hurt))
 return `<section class="panel team${i}"><div class="row"><h3>${side[i]} · ${esc(ts[i].name)}</h3><div class="grow"></div><b>兵损 ${num(r.loss[i])}</b></div>
 <div class="row"><span>余兵 ${num(hp)} / ${num(tot)}</span><div class="grow"></div><span>伤兵 ${num(hurt)}</span></div><div class="line"><i style="width:${100*hp/tot}%;background:var(--ac)"></i><i style="width:${100*hurt/tot}%;background:var(--ac);opacity:.35"></i></div>
 ${r.N>1?'<p>兵损中位数 '+num(r.dist[i][1])+' · 中间 80% 范围 '+num(r.dist[i][0])+' – '+num(r.dist[i][2])+'</p>':''}
 ${html(m,x=>`<div class="heroResult"><div class="row">${pic(x.n)}<b>${x.n}</b><div class="grow"></div><small>阵亡率 ${pct(x.dead)} · 余兵 ${num(x.hp)}</small></div><table><thead><tr><th>战法</th><th>发动</th><th>伤害</th><th>治疗</th></tr></thead><tbody>${html(x.sk.filter(s=>s.name),s=>`<tr><td>${esc(s.name)}</td><td>${+s.use.toFixed(2)}</td><td>${num(s.dmg)}</td><td>${num(s.heal)}</td></tr>`)}</tbody></table></div>`)}</section>`
}
function openRow(i){let a=report.rows[i];ts=copy(a.pair);report=null;render();storeData('teams',ts);run('对战',a.N,[],a.seed,false)}
function applyRow(i){ts=copy(report.rows[i].pair);if(report.mode==='战法优选')ts[0].name='优选阵容';smallSide=0;refresh();scrollTo(0,0)}
function resultView(){
 let r=report
 if(r.mode==='克制矩阵')return matrixView(r)
 if(['保留核心','反向配将','多队共存'].includes(r.mode))return recommendation(r)
 if(r.rows)return `<div class="panel"><h2>${r.mode} · ${r.rows.length} 组</h2>${r.mode==='多队评测'?'<h3>所选对手平均 '+mean(r.rows,x=>x.score).toFixed(1)+' 分</h3>':''}<p>每组 ${r.N} 场。对阵分 = 70 ×（胜率 + 0.5 × 平率）+ 15 ×（我方余兵率 + 敌方兵损率）。点击战报可复现对应对局。</p>
 ${html(r.rows,(o,i)=>`<div class="compareRow"><div class="row"><b>${esc(o.pair[r.plan?.side||+(r.mode==='多队评测')].name)}</b><div class="grow"></div><strong>${o.score.toFixed(1)} 分</strong></div>
 ${compareNote(o,r)}${summary(o)}<div class="row"><small>我损 ${num(o.loss[0])} · 敌损 ${num(o.loss[1])}</small><div class="grow"></div>${btn('战报',`openRow(${i})`,'text') }${btn('应用',`applyRow(${i})`,'border')}</div></div>`)}</div>`
 return `<section class="panel"><div class="row"><h2>${r.N===1?['我方胜利','双方战平','我方战败'][r.first]:num(r.N)+' 场推演'}</h2><div class="grow"></div><small>平均 ${+r.rounds.toFixed(2)} 回合</small></div>${summary(r)}${duel(r)}</section>${diagnosis(r)}<section class="panel"><div class="segments">${btn('兵损统计','switchTab(0)',!tab?'on':'') }${btn(r.N>1?'首场逐回合战报':'逐回合战报','switchTab(1)',tab?'on':'')}</div><p>${tab?'首场结果 · '+['胜','平','负'][r.first]+'，随机种子 '+r.seed:'各项取每场平均值，兵损 = 初始兵力 − 剩余兵力，含伤兵。'}</p></section>
 ${tab?`${turnView(r)}<section class="panel logs">${r.log.filter(([rd])=>!r.frames?.length||rd===frameIndex+1||!rd&&!frameIndex).map(([rd,i,n,s],k,list)=>(rd!==list[k-1]?.[0]?'<h3>'+(rd?'第 '+rd+' 回合':'准备阶段')+'</h3>':'')+`<div class="team${i}"><b>${side[i]} · ${n}</b> ${esc(s)}</div>`).join('')}</section>`:'<div class="split">'+details(r,0)+details(r,1)+'</div>'}`
}
function help(){
 modal('使用与模型说明',`<div class="row bankActions">${btn("迁移本机数据","transferMenu()","border")}<!--PAGES_ZIP--></div>${studyHelp()}<h3>剧本与克制研究</h3><p>点击选剧本或当前剧本名切换剧本。反向配将根据当前敌方评测候选，保留核心可指定不替换的位置。矩阵按行读取。个人库、共存与实战数据均在本机管理。</p><h3>免登录使用</h3><p>所有推演都在本机运行。收藏和记录仅保存在当前浏览器。图鉴头像和资料链接需要网络，断网不影响推演。</p>${typeof hostedEdition!=='undefined'?'<p>朋友打不开网址时，请先<a href="jiangce.zip" download="jiangce.zip">下载离线包</a>，将 ZIP 文件转发给对方。解压后用浏览器打开 index.html 即可。文件不包含你的阵容、头像或记录。</p>':''}<h3>配队与对战</h3><p>点队名快速换阵，点头像更换武将。点适性等级单独设置骑盾弓枪械，点兵书切换主副兵书。点兵力或固有战法可调整红度、等级、加点、头像、装备、主将与战法等级。点击其余战法可搜索和自定义。</p><p>单场至万场均独立随机推演。多队评测可自行勾选对手和场次。战法优选逐项替换并试算。阵容与记录仅存在本机浏览器。</p>
 <h3>非官方实验模型 · 复核版</h3><p>参考国服公开资料整理 ${Object.keys(ROSTER).length} 名武将及其自带战法、${Object.keys(TACTICS).length} 项可选战法（含剧本变体，自定义战法独立试算）。未核实全赛季覆盖。内政战法无战斗收益。可跨赛季手动试配，检查专属兵种、重复战法、阵法与兵种数量及三势阵、潜龙阵的基础条件，未覆盖全部剧本限制。演练只比较游戏内战斗表现，不消耗卡牌。</p>
 <p>准备阶段按被动、阵法、兵种、指挥结算。按先攻和速度行动，依次判定主动、普攻、突击。主将兵力归零即结束，第八回合结束双方主将存活则平局。</p>
 <h3>估算边界</h3><p>基础伤害由兵力平方根、武力或智力、攻防差与战法系数等估算，带 ±8% 波动。兵种克制按 ±15%，每缺 1 点士气降低 0.7% 输出。模型将损失的 90% 暂记伤兵，每回合末伤兵衰减 10%，回复量受伤兵限制。</p>
 <p>可在首页数据复核查看逐项资料。兵书池含其他版本参考，未完全核准国服。限时加成与伤害按模型参数估算，破坏只扣除装备属性，装备特技未完全停用，部分武将单独处理。多段伤害、叠层、事件触发、控制时长、兵书、特技、科技、缘分与军师均有简化，部分为等效加成。剧本自定义战法按所填参数近似。没有预置玩家私有战报。可在实战校准中录入自己的数据。原始对阵分、矩阵与综合分保留模拟口径，校准分单独展示。SP马超追击判定为速度差估算，未完整模拟看破。</p>
 <p>武将自带、可选战法、兵种、兵书及对照阵容均随版本内置。新版预设统一满兵，移除了 5 个旧版示例，旧记录以当前参数复算。战法演练从携带者一方的视角对比两种搭配，点击应用可载入对应对局。</p>
  <h3>资料参考</h3><p><a href="https://sanzhan.slgsim.com/zh-hans/generals/" target="_blank" rel="noopener">国服武将图鉴</a>　<a href="https://sanzhan.slgsim.com/zh-hans/tactics/" target="_blank" rel="noopener">战法图鉴</a>　<a href="https://news.17173.com/z/sgzzlb/content/03102022/181039901.shtml" target="_blank" rel="noopener">战斗规则</a></p>`)
}

