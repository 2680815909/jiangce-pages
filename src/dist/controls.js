const builtinFaces=['贾诩','赵云','曹操','周瑜','陆逊','吕蒙'],userFaces=new Map()
const facePath=['faces/0.webp','faces/1.webp','faces/2.webp','faces/3.webp','faces/4.webp','faces/5.webp']
const paintings=['诸葛亮','赵云','徐庶','庞统','周瑜','陆逊','吕蒙','孙权','曹操','贾诩','徐晃','司马懿','刘备','关羽','张飞','孙尚香']
function pic(n){
 let j=paintings.indexOf(n)
 if(j>=0&&!userFaces.has(n))return `<span class="portrait painted" style="background-position:${j%4*100/3}% ${Math.floor(j/4)*100/3}%"></span>`
 let i=builtinFaces.indexOf(n),src=userFaces.get(n)||facePath[i]
 return src?`<img class="portrait" src="${src}" alt="" loading="lazy">`:`<span class="portrait mono c${camps.indexOf(ROSTER[n][0])}" aria-hidden="true">${n.replace(/^SP/,'').slice(0,/^(诸葛|司马|夏侯|太史|公孙)/.test(n.replace(/^SP/,''))?2:1)}</span>`
}
let faceDB
function initFaces(){
 try{let r=indexedDB.open('jiangce-profile',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('faces')
 r.onsuccess=()=>{faceDB=r.result;let q=faceDB.transaction('faces').objectStore('faces').openCursor()
 q.onsuccess=e=>{let c=e.target.result;if(c){userFaces.set(c.key,URL.createObjectURL(c.value));c.continue()}else if(userFaces.size&&!box.open)render()}}
 }catch{}
}
function setFace(n,file){
 if(userFaces.has(n))URL.revokeObjectURL(userFaces.get(n))
 if(file)userFaces.set(n,URL.createObjectURL(file));else userFaces.delete(n)
 if(faceDB){let a=faceDB.transaction('faces','readwrite').objectStore('faces');if(file)a.put(file,n);else a.delete(n)}
}
function addFaces(input,who=''){
 let files=[...input.files],count=0
 for(let file of files){
  let n=who||file.name.replace(/\.[^.]+$/,'').replace(/[·\s]/g,'').toUpperCase()
  if(Object.prototype.hasOwnProperty.call(ROSTER,n)&&/^image\/(?:png|jpeg|webp)$/.test(file.type)){setFace(n,file);count++}
 }
 if(who)$('faceView').innerHTML=pic(who)
 render();toast('已匹配 '+count+' / '+files.length+' 张'+(faceDB?'，仅保存在此浏览器':'，本次有效'))
}
function faceActions(){return `<div class="row faceActions"><div id="faceView">${pic(H.n)}</div><label class="border upload">设置原图<input type="file" accept="image/png,image/webp,image/jpeg" onchange="addFaces(this,H.n)"></label>${btn('还原头像',"setFace(H.n);$('faceView').innerHTML=pic(H.n);render()",'text')}${refLink(HERO_AUDIT[H.n]?.url,'武将图鉴')}</div>`}
function refLink(url,title){return url&&url.startsWith('https://')?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${title}</a>`:''}
function shortBook(h){return h.book[0]?h.book[0]+' · '+h.book[1].slice(0,2):'选择兵书'}
function quickBook(i,j){
 I=i;J=j;T=copy(ts[i]);H=T.m[j]
 modal(H.n+' · 选择兵书','<div id="books"></div>',btn('清空兵书','H.book=noBook();showBooks()','border')+ok('commitBook()'))
 showBooks()
}
function commitBook(){
 if(!bookOK(H.n,H.book,T.phase))return toast('请检查兵书搭配')
 ts[I]=T;refresh()
}
function setPath(k){if(!k)H.book=noBook();else H.book=[k,BOOK_POOL[H.n][k][0][0],'',''];showBooks()}
function setMinor(x){
 let b=H.book,items=b.slice(2).filter(Boolean),max=bookCount(H.n,T.phase)-1
 if(items.includes(x))items=items.filter(a=>a!==x)
 else if(items.length<max)items.push(x)
 else if(max===1)items=[x]
 else return toast('请先取消已选的一本副兵书')
 b[2]=items[0]||'';b[3]=items[1]||'';showBooks()
}
function showBooks(){
 const n=H.n,b=H.book,k=b[0],pool=permitted(n,T.phase),max=bookCount(n,T.phase),row=pool[k],source=BOOK_ORIGIN[n],examples=(BOOK_EXAMPLE[n]||[]).map(a=>max<3?[...a.slice(0,3),'']:a).filter(a=>bookOK(n,a,T.phase))
 let body=`<div class="row bookline"><b>${HERO_META[n].star} 星 · ${T.phase}</b><span class="grow"></span><small>${max?'主兵书 1 本 · 副兵书 '+(max-1)+' 本':'不可装备'}</small></div>`
 if(!Object.keys(pool).length)body+='<p>'+(max?'该武将暂无可核对的兵书条目，暂不预填。':T.phase==='S1'?'S1 不启用兵书。可在队伍设置里更改赛季。':'低于四星的武将不使用兵书。')+'</p>'
 else{
  body+=`<div class="pills">${html(['',...Object.keys(pool)],x=>btn(x||'不装备',`setPath('${x}')`,x===k?'active':''))}</div>`
  if(row)body+=`<h3>主兵书</h3><div class="pills">${html(row[0],x=>btn(x,`H.book[1]='${x}';showBooks()`,b[1]===x?'active':''))}</div><h3>副兵书 <small>已选 ${b.slice(2).filter(Boolean).length} / ${max-1}</small></h3><div class="pills">${html(row[1],x=>btn(x,`setMinor('${x}')`,b.includes(x)?'active':''))}</div>`
  if(examples.length)body+='<h3>已见搭配</h3>'+html(examples.slice(0,5),a=>btn(a.filter(Boolean).join(' · '),`loadBook('${a.join('/')}')`,'sample'))
  body+=`<p class="snote">${source?.cn?'收录国服公开配队。':''}${source?.sample?'含你提供的配队示例。':''}${source?.jp?'可选项参考其他版本的同名武将，国服完整池待核。':'只列已找到的搭配，可能不全。'} ${refLink(source?.cn,'配队资料')} ${refLink(source?.jp,'其他版本参考')}</p>`
 }
 $('books').innerHTML=body
 if($('lv'))calc()
}
function loadBook(csv){H.book=csv.split('/');showBooks()}
function gradeQuick(i,j){
 I=i;J=j;T=copy(ts[i]);H=T.m[j]
 modal(H.n+' · 兵种适性','<div id="rankRows"></div><p>每个兵种单独保存。S↑ 表示进阶至 S，面板按 S 结算。</p>',btn('全部还原',"H.ranks.fill('');rankRows()",'border')+ok('ts[I]=T;refresh()'))
 rankRows()
}
function rankRows(){
 $('rankRows').innerHTML=html(units,(u,i)=>`<div class="rrow ${T.u===i?'current':''}"><div><b>${u}</b><small>原 ${ROSTER[H.n][6][i]}</small></div>${html(grades,g=>btn(g,`H.ranks[${i}]='${g}'===ROSTER[H.n][6][${i}]?'':'${g}';rankRows()`,aptitude(T,H,i)===g?'active':''))}</div>`)+`<p>当前 · ${units[T.u]} ${apt(T,H)}<br>武 / 统 / 智 / 速　${frozenStats(T,H)}</p>`
 if($('lv'))calc()
}
function audit(){
 modal('数据复核 · 国服参考',`<div class="reportgrid">${html([['武将',Object.keys(ROSTER).length],['自带战法',Object.keys(INNATE).length],['可选战法',Object.keys(TACTICS).length],['有兵书参考',Object.keys(BOOK_POOL).length]],p=>`<div><strong>${p[1]}</strong><small>${p[0]}</small></div>`)}</div>
 <p>公开图鉴匹配 ${Object.keys(BASE_DATA).length} 名武将，逐项比对初始四维、成长、满级与适性。已修订 ${REVISED.join("、")} 的初始值。SP甄姬和SP张绣采用补充资料。可选战法中有 ${Object.keys(TACTICS).filter(n=>REFERENCE[n]).length} 项可直接对照三略库，其余按已有来源或估算处理。</p>
 <p>全部记录已检查字段与引用。待核实包括来源冲突、缺失及部分国服兵书。战斗机制存在折算，面板核对不等同于实战校准。</p>
 <input id="auditSearch" type="search" oninput="auditList()" placeholder="输入武将、战法名查面板与依据">
 <div class="pills" id="aFilters">${html(['武将','可选战法','待核实','模型边界'],(s,i)=>btn(s,`auditList(${i})`))}</div>
 <div id="aRows"></div>`,'',true);auditList(0)
}
let dataTab=0
function auditList(i=dataTab){
 dataTab=i;let q=$('auditSearch').value.trim().toUpperCase()
 box.querySelectorAll('#aFilters button').forEach((x,j)=>x.className=i===j?'active':'')
 if(i===3){$('aRows').innerHTML=`<h3>一致性范围</h3><p>核对武将阵营、适性、自带战法、四维面板及可选战法的类型、发动率、准备回合。${INNATE_AUDIT.triggerApproximation.length} 名武将使用近似触发或专项逻辑。部分等级属性依起点和满级插值。兵书分国服搭配与其他版本参考，国服逐将清单尚不完整。S1 停用兵书，S2 或四星按一主一副，PK 五星按一主两副。</p>
 <p>非官方结算。装备与军师仅支持选定效果，科技、建筑由玩家填入增量。部分缘分、控制持续时间、叠层、兵种限制、技能目标、触发优先级等为简化或未覆盖。未标为待核表示面板有参考，战斗效果仍是估算。伤害与伤兵公式未完成同配置实战校准。</p>
 <p>${refLink(INNATE_AUDIT.sources.update,'12 月 2 日公告')}　${refLink('https://yosheng.github.io/sgzzlb-book/military-strategy.html','兵书目录')}　${refLink('https://sanzhan.slgsim.com/zh-hans/generals/','武将图鉴')}</p>`;return}
 let rows=[]
 if(i!==1)for(let n of Object.keys(ROSTER)){
  let a=HERO_AUDIT[n],p=INNATE_BASE[n],b=ROSTER[n],o=BOOK_ORIGIN[n],flags=[...a.flags]
  if(!BASE_DATA[n])flags.push('图鉴缺失');if(!REFERENCE[b[1]])flags.push('其他来源');if(INNATE_AUDIT.pending.includes(n))flags.push('自带战法')
  if(HERO_META[n].star>=4&&!o?.cn&&!o?.sample)flags.push('国服兵书')
  if(!(n+b[1]).includes(q)||i===2&&!flags.length)continue
  rows.push(`<details><summary>${n} · ${b[1]} <small>${flags.length?'待核 '+flags.join('、'):'面板有参考'}</small></summary>
  <p>${b[0]} · ${HERO_META[n].star} 星 · 统御 ${HERO_META[n].cost}<br>骑盾弓枪械　${b[6].split('').join(' / ')}<br>武统智速 · 1 级　${HERO_META[n].base.join(' / ')}<br>武统智速 · 50 级　${b.slice(2,6).join(' / ')}<br>成长　${HERO_META[n].growth?.join(' / ')||'估算'}<br>${p[0]} · ${pct(p[1])} · 准备 ${p[2]} 回合<br>${a.note||''} ${INNATE_AUDIT.notes[n]||''} ${INNATE_AUDIT.triggerApproximation.includes(n)?'触发规则已折算。':''}</p>
  <p>${refLink(a.url,'武将资料')}　${refLink(o?.cn,'配队资料')}　${refLink(o?.jp,'其他版本兵书')}</p></details>`)
 }
 if(i!==0)for(let [n,a] of Object.entries(TACTIC_AUDIT)){
  if(!n.includes(q)||i===2&&a.panel&&REFERENCE[n]&&!/冲突|待核|分歧/.test(a.flags.join('')))continue
  let p=a.panel
  rows.push(`<details><summary>${n} <small>${p?p[0]+' · '+pct(p[1])+' · 准备 '+p[2]+' 回合':'自定义估算'}</small></summary><p>${!REFERENCE[n]?'主图鉴未收录 · ':''}${a.flags.join(' · ')} ${TACTIC_NOTE[n]||'战斗结算按近似参数计算。'}</p>${learnInfo(n)}<p>${html(a.refs,k=>refLink(TACTIC_REFS[k]?.url,TACTIC_REFS[k]?.label||'参考')+'　')}</p></details>`)
 }
 $('aRows').innerHTML='<p>共 '+rows.length+' 条 · 点开查看来源</p>'+rows.join('')
}
