const over=(f)=>!f[0].hp||!f[3].hp
function battle(teams,seed,trace=false){
 let issuing=null,log=[],frames=[],finish=null,r=0,early=[0,0],control=[0,0],turns=[0,0]
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 let roll=p=>rand()<p, msg=(a,s)=>{if(trace)log.push([r,a.side,a.n,s])}
 const f=teams.flatMap((t,side)=>t.m.map((h,j)=>{
  let [w,d,z,v]=stats(t,h),book=h.book,g=h.gear,has=x=>book.includes(x)||x===g||t.advisor===x
  let names=battleNames(t,h),sk=names.map((name,i)=>{let x=i===3?['普攻',1,'武',1,1,'',0]:skill(h,i)||['无',0,'辅',0,1,'',0];return {name,i,dragon:x[7]?.dragon&&chapterId(t)===30?x[7].rows:null,type:x[0],p:i>0&&i<3&&!h.custom[i-1]?probability(name,x[1],h.sl[i]):x[1],kind:x[2],coef:x[3],count:x[4],fx:x[5],prep:x[6],lv:i===3?1:(h.sl[i]+8)/18,use:0,dmg:0,heal:0,ready:0}})
  let b={},put=(a,key,val)=>{if(has(a))b[key]=(b[key]||0)+val}
  const scale=1+Math.max(d,z)/750
  for(let s of ['王道','周瑜'])put(s,'增伤',.045)
  for(let s of ['无畏','郭嘉'])put(s,'减伤',.035)
  for(let s of ['长虑','好学','鲁肃'])put(s,'疗效',.09)
  for(let s of ['诸葛亮','凝神'])put(s,'主动率',.045)
  for(let s of ['暴躁','庞统']){put(s,'奇谋',.04);put(s,'会心',.04)}
  put('将威','奇谋',.025);put('将威','会心',.025)
  put('武略','普攻',.08);put('奇正相生','连击',.15+z*.0003);put('雄烈','破阵',.18)
  put('藏刀','突击率',.03);put('锐利','突击率',.02);put('执锐','增伤',.03);put('防备','减伤',.03)
  put('久战','吸血',.03);put('曹操','吸血',.05);put('灵动','规避',.06);put('散仙','规避',.06)
  put('守而有道','谋防',.04+d*.00008);put('分而疾战','减伤',.035+v*.0001)
  put('审时度势','减伤',-.03);put('审时度势','疗效',.12)
  if(has('蛮勇非勇'))z+=w*.16
  if(has('仙姿')){w+=6;z+=6}
  if(has('千里疾行')){w*=.30;z*=.30}
  if(has('勇毅')&&counter(t.u,teams[1-side].u)<0)b.减伤=(b.减伤||0)+.15
  if(has('谋定后动'))for(let s of sk)if(s.type==='主动'&&!s.prep){s.prep=1;s.coef*=1.95}
  if(has('百战')&&sk[0].p<1)sk[0].p+=.03
  if(has('归心'))for(let s of sk)if(s.prep)s.p+=.03
  let manual={name:'兵书',use:0,dmg:0,heal:0,lv:1}
  let tie=t.bond?bond(t):''
  if(tie==='五虎上将'&&!j)b.会心=.08
  if(tie==='乱世妖星')b.规避=.1
  const field=applies(t,h)?t.field:null,charge=knows(t,h,'万军取将')
  if(hasStars(t)&&['袁术','关银屏','陆逊'].includes(h.n)||tie&&teamPerk(t,'东吴栋梁'))b.主动率=(b.主动率||0)+.03
  if(chapterId(t)===30&&t.field.even&&!counter(t.u,teams[1-side].u))b.减伤=(b.减伤||0)+.03
  if(charge)b.倒戈=.2*sk[0].lv
  if(knows(t,h,'久经沙场')&&counter(t.u,teams[1-side].u)<0)b.减伤=(b.减伤||0)+.05
  if(knows(t,h,'攻心为上'))b.攻心=.10
  return {field,charge,manual,scale,side,j,n:h.n,hp:h.hp,max:h.hp,hurt:0,w,d,z,v,has,sk,b,tie,status:{},timer:[],long:[],out:(1-.007*(100-t.morale))*(1+counter(t.u,teams[1-side].u)*.15)*(1+t.buff/100),debuff:{},t,stacks:0}
 }))
 for(let a of f){a.ally=f.filter(y=>y.side===a.side);a.enemy=f.filter(y=>y.side!==a.side)}
 function pick(xs,n=1){let a=xs.filter(x=>x.hp>0);if(a.length<=n)return a;let b=[];while(b.length<n)b.push(...a.splice(Math.floor(rand()*a.length),1));return b}
 const active=(a,k)=>a.status[k]?.end>=r&&!(a.status[k].issuer?.status.伪报?.end>=r), val=(a,k)=>(a.b[k]||0)+(active(a,k)?a.status[k].v:0)+(active(a,'伪报')?0:(a.debuff[k]||0))
 function broken(x,k){
  if(!active(x,'破坏'))return 0
  if(!x.eqLoss){
   const t=x.t,h=t.m[x.j],base=stats(t,h),bare={...h,eq:[0,0,0,0]}
   const v=stats({...t,m:t.m.map(y=>y===h?bare:y)},bare)
   x.eqLoss=Object.fromEntries(['w','d','z','v'].map((key,i)=>[key,base[i]-v[i]]))
  }
  return x.eqLoss[k]
 }
 const pace=x=>x.v*(1-val(x,'破绽'))-broken(x,'v')+val(x,'临时速度')+val(x,'剧本速度')+val(x,'夺魂')-val(x,'失魂')+val(x,'速度')-val(x,'减速')-val(x,'弱化')
 const stat=(x,k)=>x[k]*(1-val(x,'破绽'))-broken(x,k)+val(x,'临时'+k)+val(x,({w:'武力',z:'智力',d:'统率'})[k])-val(x,({w:'降武',z:'降智',d:'降统'})[k])+val(x,'夺魂')-val(x,'失魂')-val(x,'弱化')
 const visible=x=>Object.keys(x.status).filter(k=>active(x,k)).map(k=>k+(k==='抵御'?'×'+x.status[k].v:''))
 function courage(a){
  if(!a.hp||a.n!=='赵云'||active(a,'伪报')||a.stacks>=7||!roll(.7))return
  a.stacks++
  for(let k of ['w','d','z','v'])a[k]+=7*a.sk[0].lv
  if(trace)msg(a,'一身是胆 · 四维提升，第 '+a.stacks+' 层')
 }
 function add(a,k,v,d=2,source=null,bad=false,locked=false){
  if(!a?.hp)return
  if(bad&&val(a,'洞察')&&['震慑','计穷','缴械','混乱','嘲讽','伪报','虚弱','禁疗'].includes(k)){if(trace)msg(a,'洞察免疫'+k);courage(a);return}
  if(k==='缴械'&&a.tiger&&!active(a,'伪报')){msg(a,'虎踞鹰扬免疫缴械');return}
  if(bad&&k==='混乱'&&a.has('持重')&&[4,5].includes(r))return
  if(bad&&['失魂','破防','减速'].includes(k)&&a.has('洞若观火')&&roll(.2))return
  const later=bad&&a.acted===r&&r>0&&['震慑','计穷','缴械','混乱','虚弱','嘲讽','伪报','禁疗'].includes(k)
  let end=Math.max(1,r)+Math.max(1,d)-1+Number(later)
  if(active(a,k)){
   let old=a.status[k]
   if(old.locked&&!locked)return
   if(['震慑','计穷','缴械','混乱','虚弱','嘲讽','伪报','禁疗','洞察','先攻','遇袭','必中'].includes(k)){
    if(old.end>=end){if(trace)msg(a,k+'已存在，保留原时长');return}
    end=Math.max(old.end,end)
   }
   if(k==='抵御'){v+=old.v;end=Math.max(old.end,end)}
  }
  a.status[k]={v,end,bad,source,locked,issuer:issuing}
  if(bad&&['震慑','计穷','缴械','混乱','嘲讽','虚弱','禁疗'].includes(k)){
    a.controls=(a.controls||0)+1
    if(source?.has?.('妙算')&&roll(.5))add(a,'破防',16,1,source,true)
    if(source?.has?.('无战而胜'))add(source,'减伤',.1,1)
    if(a.has('神清气净')&&a.controls===2)cleanse(a)
    if(a.has('以直报怨')&&roll(.5))deal(a,a.manual,pick(a.enemy)[0],'武',.7,true)
  }
  if(trace)msg(a,(bad&&source?.n?source.n+'施加':'获得')+k+(d<9?'（'+d+'回合）':''))
 }
 function heal(a,s,x,n){
  if(!x.hp||!x.hurt)return
  if(active(x,'禁疗')){if(trace)msg(x,'禁疗阻止了'+a.n+'的'+s.name);return}
  if(a.has('乐善好施')&&roll(Math.max(val(a,'会心'),val(a,'奇谋'))))n*=2
  let u=Math.min(x.hurt,Math.round(n*(1+val(a,'剧本治疗')+val(a,'疗效')+(x.has('刚柔')?.07:0))))
  if(u&&a.has('援其必攻')&&x.ally.every(y=>!y.hp||y.max-y.hp<=x.max-x.hp))add(x,'减伤',.12,1)
  if(!u)return
  if(s===a.manual)s.use++
  x.hp+=u;x.hurt-=u;s.heal+=u;if(trace)msg(a,s.name+' 为'+x.n+'恢复 '+u+'（余 '+x.hp+'）')
 }
 function deal(a,s,x,kind,c,extra=false,lasting=false){
  if(!x?.hp||over(f))return 0
  if(a.accumulate&&!active(a,'伪报'))return 0
  if(active(a,'虚弱')||active(a,'挫锐')&&roll(val(a,'挫锐'))){if(trace)msg(a,(active(a,'虚弱')?'虚弱':'挫锐')+'，'+s.name+'未造成伤害');return 0}
  if(s===a.manual)s.use++
  if(active(x,'抵御')){
   if(--x.status.抵御.v<1)delete x.status.抵御
   if(trace)msg(x,'抵御了'+a.n+'的'+s.name)
   return 0
  }
  if(!active(a,'必中')&&!(a.has('精准')&&[2,3].includes(r))&&roll(val(x,'规避'))){if(trace)msg(x,'规避了'+a.n+'的'+s.name);return 0}
  const m=kind==='谋',w=stat(a,m?'z':'w'),d=(stat(x,m?'z':'d')-val(x,'破防'))*(1-cap(val(a,'破阵'),0,1))
  let crit=roll(val(a,m?'奇谋':'会心')+(m?0:val(a,'西凉'))),mul=cap(1+val(a,'增伤')-val(a,'降伤')-val(x,'减伤')-val(x,m?'谋防':'物防')+(s.i===3?val(a,'普攻'):0),.12,2.5)
  if(s.i===3&&x.tie&&teamPerk(x.t,'遗计平辽'))mul-=.25
  mul+=val(a,'工神')+val(a,'三势增')-val(x,'三势减')-val(x,'仁德')-val(a,'军民降')-val(x,'军民减')+(m?0:val(a,'兵刃增')-val(x,'藤甲'))
  mul-=val(a,m?'降谋伤':'降兵伤')
  if(!m&&a.tiger&&!active(a,'伪报'))mul+=.07*a.tiger.lv*a.tiger.hits
  if(a.unseen&&!active(a,'伪报'))mul-=.5
  mul+=val(x,'易伤')
  if(a.field)mul+=val(a,'剧本增伤')
  if(x.field)mul-=val(x,'剧本减伤')
  if(a.zhou?.hp&&a.hp>.7*a.max)mul+=.18*a.zhou.sk[0].lv
  if(a.power===r){mul+=.65*a.gang;a.power=0}
  if(s.type==='主动'){if(a.has('鬼谋'))mul+=.045;if(x.has('静心'))mul-=.07*x.scale}
  if(s.type==='突击'){if(a.has('一鼓作气'))mul+=Math.max(0,.18-.06*(s.use-1));if(a.has('藏刀'))mul-=.05}
  if((s.type==='突击'||s.i===3)&&x.has('铁甲'))mul-=.06*x.scale
  if(m&&a.has('文韬'))mul+=.028+a.z*.00004
  if(a.has('攻其不备')&&x.ally.every(y=>y.hp<=x.hp))mul+=.1
  if(a.has('以治击乱')&&['震慑','缴械','计穷','混乱','虚弱','嘲讽','禁疗'].some(k=>active(x,k)))mul+=.12
  if(a.has('应机立断')&&a.firstHit!==r){a.firstHit=r;mul+=.12}
  if(a.has('出奇制胜'))mul-=.5
  if(lasting){if(a.has('远谋'))mul+=.06;if(x.has('锤炼'))mul-=.1}
  mul=cap(mul,.1,3)
  let damage=(70+4.35*Math.sqrt(a.hp)+w*.53)*(lasting==='叛逃'?1:cap(1+(w-d)/460,.28,1.92))*c*s.lv*(crit?(a.has("出奇制胜")?1.5:2+(m?0:a.critBonus||0)):1)*mul*a.out*(.92+rand()*.16)
  if(active(x,'警戒')&&damage>Math.max(100,x.max*.06)){damage*=.6;if(--x.status.警戒.v<=0)delete x.status.警戒}
  if(active(x,'分担')&&!extra){let p=x.status.分担.source;if(p?.hp&&p!==x){let share=x.status.分担.v;deal(a,s,p,kind,c*share,true);damage*=1-share}}
  if(over(f))return 0
  let n=cap(Math.round(damage),0,x.hp);x.hp-=n;x.hurt+=Math.floor(n*.9);s.dmg+=n
  if(trace&&!x.hp&&!x.j)finish={round:r,side:a.side,who:a.n,skill:s.name,victim:x.n,damage:n,defeated:x.side}
  if(x.n==='赵云'&&x.hp){x.taken=(x.taken||0)+n;while(x.taken>=x.max*.07){x.taken-=x.max*.07;courage(x)}}
  if(r<=3&&a.side!==x.side)early[a.side]+=n
  if(!m&&x.gang)x.gotHit=r
  if(x.hp&&x.n==='程普'&&x.pu!==r&&!active(x,'伪报')&&roll(.35)){x.pu=r;x.sk[0].use++;cleanse(x);add(pick(x.enemy)[0],'震慑',1,1,x,true)}
  if(trace)msg(a,s.name+' 对'+x.n+'造成 '+n+' '+(m?'谋略':'兵刃')+'伤害'+(crit?(m?' · 奇谋':' · 会心'):'')+(x.hp?'（余 '+x.hp+'）':'，阵亡'))
  if(over(f))return n
  const drain=val(a,'吸血')+val(a,m?'攻心':'倒戈');if(drain)heal(a,s,a,n*drain)
  let ca=a.ally[0];if(ca.n==='曹操'&&ca!==a)heal(ca,ca.sk[0],ca,n*.1)
  if(a.wenwu){let k=m?'z':'w';if(a.wenwu[k]<5){a.wenwu[k]++;a[k]+=30*a.wenwu.level}}
  if(a.wenwu?.[m?'z':'w']===5)heal(a,s,a,n*.1)
  if(a.has('善战')&&(a.hits||0)<8){a.hits=(a.hits||0)+1;a.b.增伤=(a.b.增伤||0)+.005}
  if(x.has('分利')){let k=m?'z':'d';if((x['rise'+k]||0)<5){x['rise'+k]=(x['rise'+k]||0)+1;x[k]*=1.01}}
  if(a.ally.some(y=>y.n==='徐晃'&&!active(y,'伪报'))&&!m&&a.stacks<5){a.stacks++;a.b.增伤=(a.b.增伤||0)+.07;if(a.stacks===5)add(a,'减伤',.15,2)}
  if(a.n==='吕蒙'&&!active(a,'伪报')&&a['l'+m]!==r&&roll(.5)){a['l'+m]=r;add(x,m?'计穷':'缴械',1,m?1:2,a,true);a.sk[0].use++}
  if(x.hp&&active(x,'急救')){let [o,k]=x.status.急救.source;let grass=k.name==='草船借箭';if(roll(grass?.7:k.name==='陷阵营'?.4:.45))heal(o,k,x,(grass?n*(1+o.d/900):275+o.z*1.38)*val(x,'急救'))}
  if(!extra&&active(x,'连环')&&x.status.连环.source.hp){
    let o=x.status.连环.source
    heal(o,o.sk[0],o,n*(.04+o.z*.0001))
    for(let y of x.ally)if(y!==x&&active(y,'连环'))deal(o,o.sk[0],y,'谋',n*(.15+o.z*.00015)/850,true)
  }
  if(s.i===3&&!extra&&x.hp){
   if(val(x,'反击'))deal(x,x.status.反击?.source?.[1]||x.sk[3],a,'武',val(x,'反击'),true)
   if(!active(x,'伪报')&&x.sk.some(k=>k.name==='魅惑')&&roll(.42))add(a,['混乱','计穷','缴械'][Math.floor(rand()*3)],1,1,x,true)
   if(val(a,'群攻'))for(let y of x.ally)if(x!==y)deal(a,s,y,'武',val(a,'群攻'),true)
  }
  return n
 }
 function dot(a,s,x,key,c,d=2){
  if(a.has('顺天应时')&&roll(.35))d++
  add(x,key,c,d+(r&&x.acted===r?1:0),[a,s],true)
 }
 const cleanse=x=>{if(!x)return;for(let k in x.status)if(x.status[k].bad&&!x.status[k].locked){if(trace&&active(x,k))msg(x,'净化解除'+k);delete x.status[k]}}
 function attack(a,p){
    if(!p?.hp||!a.hp||over(f)||active(a,'震慑')||active(a,'缴械'))return
    let cover=p.ally.find(x=>x.hp&&x.guard===p)
    if(cover){if(trace)msg(cover,'仁心惠众 · 援护'+p.n);p=cover}
    if(a.n==='孙尚香'&&!active(a,'伪报')){let count=['连击','先攻','必中','洞察','破阵','群攻','抵御'].filter(k=>val(a,k)).length;a.sk[0].use++;deal(a,a.sk[0],p,'武',1.22+.2*count);if(count&&(a.archer||0)<5){a.archer=(a.archer||0)+1;a.w+=18}}
    if(!p.hp||!a.hp||over(f))return
    a.sk[3].use++;deal(a,a.sk[3],p,'武',1)
    if(!over(f)&&a.hp){
     for(let member of a.ally){
      if(member.king&&(member===a||member.king===a)&&member.hp&&!active(member,'伪报')&&roll(.75*member.sk[0].lv)){
       const options=['连击','洞察','先攻','必中','破阵'],missing=options.filter(k=>!active(member,k)),pool=missing.length?missing:options
       add(member,pool[Math.floor(rand()*pool.length)],1,2)
      }
     }
     if(a.scout&&!a.ally.some(x=>x.hp&&pace(x)>pace(a))){
      const [o,k]=a.scout,phys=stat(a,'w')>stat(a,'z')
      if(roll(.3))deal(a,k,pick(a.enemy)[0],phys?'武':'谋',(o.n==='韩当'?.72:.36)+Math.max(0,pace(a))*.4/850,true)
      else heal(a,k,pick(a.ally)[0],(275+Math.max(stat(a,'w'),stat(a,'z'))*1.38)*.72*k.lv)
     }
     if(p.hp&&p.gaps&&p.gaps.left&&!active(p.gaps.owner,'伪报')){
      let z=p.gaps,source=z.owner
      z.left--;source.left--
      add(p,'破绽',val(p,'破绽')+.03*source.sk[0].lv,9,source,true)
      if(!z.left){add(p,'虚弱',1,1,source,true);add(p,'易伤',.15*source.sk[0].lv,2,source,true)}
      if(!source.left)for(let y of pick(source.enemy,2))add(y,'破绽',val(y,'破绽')+.2*source.sk[0].lv,9,source,true)
     }
     for(let x of f)if(x.unseen&&x.hp&&!active(x,'伪报')&&roll(.35))add(x,'规避',Math.min(.4,val(x,'规避')+.05*x.unseen),1)
    }
    if(a.tiger&&!active(a,'伪报')&&a.tiger.hits<4&&++a.tiger.hits===4)add(a,'群攻',.3,1)
    if(a.has('胜而益强')&&roll(.4*a.scale))heal(a,a.manual,a,320)
    if(a.has('踩踏'))deal(a,a.sk[3],p,'武',.08)
    for(let s of a.sk){
     if(!a.hp||over(f)||active(a,'震慑'))break
     if(!active(a,'伪报')&&s.name==='兵无常势'&&a.sk[3].use%3===0){s.use++;deal(a,s,p,'谋',2.4);heal(a,s,a,(280+a.z)*2.4*s.lv)}
     if(s.type==='突击'&&(s.i||a.n!=='孙尚香')&&p.hp&&roll(s.p+val(a,'剧本突击')+val(a,'突击率')+(s.i?0:val(a,'自带率')))){proc(a,s,p);if(a.has('分险'))add(a,'减伤',.06*a.scale,1)}
    }
    if(!a.hp||!p.hp||over(f))return
    if(a.n==='太史慈'&&!active(a,'伪报'))for(let k of ['降武','降统'])add(p,k,val(p,k)+25*a.sk[0].lv,2,a,true)
    if(a.unitSkill){
      let [o,k]=a.unitSkill
      if(k.name==='锦帆军'&&roll(.45)){
       if(active(p,'溃逃')){let loss=deal(a,k,p,'武',1.1,true);heal(a,k,a,loss*.3)}
       else dot(a,k,p,'溃逃',.64,2)
      }
      if(k.name==='白毦兵'&&roll(.45))deal(a,k,p,'谋',o.n==='陈到'?1.3:1.1,true)
      if(k.name==='大戟士'&&roll(o.n==='张郃'?.4:.35))deal(a,k,pick(a.enemy)[0],'武',1.22,true)
    }
 }
 function enact(a,s,enemies){
  let last=[],stack=new Map()
  for(let [i,q] of s.dragon.entries()){
   if(over(f)||!a.hp)break
   const k=q.effect,t=q.target,bad=lyEnemy(k),pool=(bad?enemies:a.ally).filter(x=>x.hp)
   const rank={'敌军兵力最低':x=>x.hp,'敌军统率最低':x=>stat(x,'d'),'我方智力最高':x=>-stat(x,'z'),'我方武力最高':x=>-stat(x,'w')}[t]
   last=t==='同上'?last.filter(x=>x.hp):t==='携带者'?[a]:rank?pool.sort((x,y)=>rank(x)-rank(y)).slice(0,1):pick(pool,t.includes('两人')?2:t==='敌军全体'?3:1)
   for(let x of last){
    if(over(f)||!x.hp)continue
    const d=q.turns,v=q.value*s.lv,c=v/100,lock=k==='弱化'&&s.type==='阵法'
    if(!roll(q.chance/100)){if(trace)msg(a,'词条 '+(i+1)+' · '+k+' 未触发');continue}
    if(trace)msg(a,'词条 '+(i+1)+' · '+k+' → '+(x.side===a.side?'己方':'对方')+x.n)
    if(['破阵','必中','连击','增伤'].includes(k)&&active(x,k)){if(trace)msg(x,k+'存续中，不叠加');continue}
    if(k==='兵刃'||k==='谋略')deal(a,s,x,k==='兵刃'?'武':'谋',c)
    else if(lyDamage.includes(k)){
     let key=x.side+'-'+x.j+k,coef=(stack.get(key)||0)+c
     stack.set(key,coef);dot(a,s,x,k,coef,d)
    }else if(k==='急救'||k==='休整')add(x,k,c,d+(k==='休整'&&['突击','主动'].includes(s.type)?1:0),[a,s])
    else if(lyHeal.includes(k)){
     if(k==='刮骨')cleanse(x)
     heal(a,s,x,(275+stat(a,'z')*1.38)*c)
    }else if(k==='净化')cleanse(x)
    else if(lyGold.includes(k)||['先攻','必中','嘲讽'].includes(k))add(x,k,1,d,a,bad)
    else {
     let key=x.side+'-'+x.j+k,n=(stack.get(key)||0)+(['武力','统率','智力','弱化'].includes(k)?v:c)
     stack.set(key,n);add(x,({主动:'主动率',突击:'突击率'})[k]||k,n,d,a,bad,lock)
    }
   }
  }
 }
 function proc(a,s,target,opening=false){
  if(over(f)||!a.hp)return
  let name=s.name,fx=s.fx,inn=s.i===0,cast=inn?a.n:name,L=s.lv
  if(['拓·刮骨疗毒','拓·草船借箭','拓·当锋摧决','拓·锋矢阵','拓·暂避其锋','拓·太平道法','拓·士别三日','拓·横扫千军','拓·一骑当千','治·八门金锁阵','治·卧薪尝胆','治·奇计良谋','治·挫锐'].includes(cast))cast=cast.slice(2)
  let enemies=active(a,'混乱')?f.filter(y=>y!==a):a.enemy
  let E=target&&target.hp?[target]:pick(enemies,s.count),A=fx.includes('自身')?[a]:pick(a.ally,s.count),D=opening?9:2
  s.use++;if(trace)msg(a,'发动 '+name)
  if(r&&['主动','突击'].includes(s.type)&&(s.i||!['指挥','被动'].includes(INNATE_BASE[a.n]?.[0]))){
   if(a.iron&&r<=2&&!active(a.iron.owner,'伪报')){const x=pick(a.enemy)[0];if(x.hp<a.ally[0].hp)add(x,'降统',val(x,'降统')+x.d*.15*a.iron.lv,3,a,true)}
   let g=a.ally.find(x=>x.hp&&x.n==='SP郭嘉'&&!active(x,'伪报'))
   if(g&&roll(.7)){g.sk[0].use++;deal(g,g.sk[0],pick(g.enemy)[0],'谋',1);if(g===a&&roll(.5))for(let x of pick(g.ally,2))add(x,'攻心',Math.min(.3,val(x,'攻心')+.1),2)}
   if(over(f)||!a.hp)return
  }
  if(s.dragon)return enact(a,s,enemies)
  if(cast==='决水溃城'){
   for(let x of pick(enemies,roll(.5)?2:3)){add(x,'破坏',1,2,a,true);dot(a,s,x,'水攻',1.12,2)}
   return
  }
  if(cast==='万军夺帅'){
   let x=enemies.filter(x=>x.hp).sort((x,y)=>pace(y)-pace(x))[0]
   add(x,'减速',Math.max(0,pace(x))*.85*L,2,a,true)
   for(let k of ['遇袭','破坏','禁疗','计穷','缴械'])if(roll(.45))add(x,k,1,2,a,true)
   s.cool=r+1;return
  }
  if(cast==='孙权'){a.king=pick(a.ally.filter(x=>x!==a))[0];return}
  if(cast==='许攸'){
   a.left=15
   for(let x of a.enemy)x.gaps={left:1,owner:a}
   for(let i=0;i<12;i++)pick(a.enemy)[0].gaps.left++
   return
  }
  if(cast==='曹仁'){add(a,'洞察',1,2);add(a,'统率',150*L,2);for(let x of enemies)add(x,'嘲讽',1,2,a,true);return}
  if(cast==='独行赴斗'){add(a,'统率',a.d*.4*L,2);for(let x of enemies)add(x,'嘲讽',1,2,a,true);return}
  if(cast==='田丰'){
   for(let x of pick(enemies,roll(.5)?1:2)){add(x,'减速',Math.max(0,pace(x))*.15*L,2,a,true);add(x,'混乱',1,2,a,true)}
   add(pick(a.ally.filter(y=>y!==a))[0],'抵御',1,1);return
  }
  if(cast==='骁勇善战'||cast==='曹洪'){deal(a,s,E[0],'武',3);add(a,'速度',40*L,2);return}
  if(cast==='声东击西'){for(let x of E){deal(a,s,x,'谋',1.75);add(x,'减速',30*L,2,a,true)}return}
  if(cast==='卧薪尝胆'){
   const p=.25+.1*['连击','洞察','先攻','必中','破阵'].filter(k=>val(a,k)>0).length
   for(let x of E){deal(a,s,x,'武',.96);if(roll(p))add(x,'震慑',1,1,a,true)}
   return
  }
  if(cast==='伪书相间'){
   let x=E[0];deal(a,s,x,'谋',2.06)
   if(x?.hp&&active(x,'混乱'))deal(x,s,pick(x.ally.filter(y=>y!==x))[0],stat(x,'w')>stat(x,'z')?'武':'谋',1.86,true)
   else add(x,'混乱',1,1,a,true)
   return
  }
  if(cast==='百炼成钢'||cast==='臻于至善'){for(let k of ['w','d','z','v'])a[k]+=36*L;if(cast==='臻于至善')a.double=36*L;return}
  if(cast==='解烦卫'){for(let x of a.ally){x.v+=36*L;x.scout=[a,s]}return}
  if(cast==='横戈跃马'){for(let x of f)add(x,'降谋伤',.3*L,3);a.heng=L;return}
  if(cast==='不战蚀谋'){a.unseen=L;add(a,'先攻',1,9);return}
  if(cast==='蓄势待发'||cast==='拓·蓄势待发'){a.accumulate=L;add(a,'先攻',1,9);add(a,'智力',a.z*.2*L,9);add(a,'统率',a.d*.2*L,9);return}
  if(cast==='虎踞鹰扬'){a.tiger={lv:L,hits:0};return}
  if(cast==='净化'){for(let x of A){cleanse(x);for(let k of ['武力','智力','速度'])add(x,k,24*L,2)}return}
  if(cast==='奇计良谋'){
   for(let [k,fx] of [['w','降兵伤'],['z','降谋伤']])add(enemies.reduce((x,y)=>stat(x,k)>stat(y,k)?x:y),fx,(.32+pace(a)*.00045)*L,3,a,true)
   return
  }
  if(cast==='挫锐'){add(E[0],'挫锐',.65*L,3,a,true);return}
  if(cast==='箕形阵'){
   add(a.enemy[0],'降伤',(.4+a.w*.00035)*L,3,a,true)
   const j=roll(.5)?1:2;add(a.ally[j],'物防',.2*L,3);add(a.ally[3-j],'谋防',.2*L,3);return
  }
  if(cast==='文武双全'){a.wenwu={z:0,w:0,level:L};return}
  if(cast==='守望相助'){add(a.ally[0],'夺魂',(24+a.z*.04)*L,2);a.long.push(s);return}
  if(cast==='雁行阵'){a.yan=L;return}
  if(cast==='赵云'){a.debuff.洞察=1;return}
  if(cast==='曹操'){for(let x of a.ally)add(x,x===a?'减伤':'增伤',(x===a?.2:.19)*L,9);return}
  if(cast==='吕蒙'){for(let x of a.ally)add(x,'抵御',1,1);return}
  if(cast==='徐晃'||cast==='魅惑'||cast==='兵无常势')return
  if(cast==='郭嘉'){add(a.ally[0],'洞察',1,2);add(a.ally[0],'减伤',.5*L,2);return}
  if(cast==='诸葛亮'){for(let x of E.slice(0,1))deal(a,s,x,'谋',a.j?1:1.28);return}
  if(cast==='徐庶'){let chance=cap(.5+(a.z-200)*.00045,.35,.78);for(let x of pick(enemies,roll(.5)?3:2)){if(roll(chance))dot(a,s,x,'灼烧',.5,1);if(roll(chance))add(x,'虚弱',1,1,a,true)}
   for(let x of pick(a.ally,roll(.5)?3:2)){if(roll(chance))heal(a,s,x,(275+a.z*1.38)*.5*L);if(roll(chance))add(x,'急救',.5*L,1,[a,s])}return}
  if(cast==='陆逊'){for(let i=0,l=roll(.5)?2:3;i<l;i++){let x=pick(enemies)[0];if(!x)break;if(active(x,'灼烧')){for(let y of enemies)deal(a,s,y,'谋',.62)}else dot(a,s,x,'灼烧',a.j?.82:.98,3)}return}
  if(cast==='庞统')for(let x of E)add(x,'连环',1,2,a,true)
  if(cast==='暂避其锋'){for(let [k,j] of [['物防','z'],['谋防','w']])add(a.ally.reduce((u,v)=>u[j]>v[j]?u:v),k,(.32+a.z*.0009)*L,3);return}
  if(cast==='八门金锁阵'){for(let x of E)add(x,'降伤',(.26+a.z*.00065)*L,3,a,true);add(a.ally[0],'先攻',1,3);return}
  if(cast==='锋矢阵'){for(let x of a.ally){add(x,'增伤',(x.j?-.15:.3)*L,9);add(x,'减伤',(x.j?.25:-.2)*L,9)}return}
  if(cast==='横扫千军'){for(const x of E){deal(a,s,x,'武',1);if(x.hp&&(active(x,'缴械')||active(x,'计穷'))&&roll(.3))add(x,'震慑',1,1,a,true)}return}
  if(cast==='破军威胜'){for(const x of E){add(x,'降统',(70+a.w*.08)*L,2,a,true);deal(a,s,x,'武',2.28)}return}
  if(cast==='折冲御侮'){let x=pick(enemies)[0];if(x)for(let k of ['降统','降智'])add(x,k,100*L,2,a,true);if(a.j)add(a.ally[0],'抵御',2,2);return}
  if(cast==='当锋摧决'){if(target){deal(a,s,target,'谋',1.82);add(target,'伪报',1,1,a,true)}return}
  if(cast==='裸衣血战'){a.naked=true;add(a,'连击',.9,3);add(a,'倒戈',.1*L,3);for(let x of [a,...E])add(x,'降统',x.d*.4,3,a,true);return}
  if(cast==='一骑当千'){for(const x of enemies)deal(a,s,x,'武',a.j?.72:1.08);return}
  if(cast==='百骑劫营'){deal(a,s,pick(enemies)[0],'武',1.62);if(roll(.5))deal(a,s,a.enemy[0],'武',1.2);return}
  if(cast==='疾风骤雨'){for(let i=0,N=roll(.5)?3:4;i<N&&!over(f);i++){const x=pick(enemies)[0];if(!x)break;deal(a,s,x,'武',.78+.06*i);if(i>=2)add(x,'禁疗',1,1,a,true)}return}
  if(cast==='上兵伐谋'){for(let key of ['hp','w','z']){let y=enemies.filter(x=>x.hp).sort((x,y)=>(x[key]-y[key])*(key==='w'?-1:1))[0];deal(a,s,y,'谋',1.28)}return}
  if(cast==='竭力佐谋'){let x=enemies.filter(x=>x.hp).sort((x,y)=>y.z-x.z)[0];if(x)add(x,'降智',x.z*.2*L,1,a,true);if(roll(.7))add(a,'后续主动',1,1);return}
  if(cast==='草船借箭'){for(let x of pick(a.ally,roll(.5)?2:3))cleanse(x);for(let x of pick(a.ally,2))add(x,'急救',.28*L,2,[a,s]);s.cool=r+1;return}
  if(cast==='婴城自守'){for(let x of pick(a.ally,roll(.5)?2:3)){heal(a,s,x,(275+a.z*1.38)*.92*L);x.rest=[a,s,r+1]}return}
  if(cast==='抚辑军民'){for(let x of A){add(x,'军民减',(.24+a.d*.00032)*L,3);add(x,'军民降',.24,3);x.armyHeal=[a,s]}return}
  if(cast==='铁骑驱驰'){for(let x of a.enemy)add(x,'遇袭',1,2,a,true);for(let x of a.ally)x.iron={owner:a,lv:L};return}
  if(cast==='威谋靡亢'){for(let x of E)if(active(x,'虚弱'))dot(a,s,x,'叛逃',1.58,2);else add(x,'虚弱',1,2,a,true);return}
  if(cast==='虎豹骑'){for(let x of a.ally){x.w+=40*L;add(x,'突击率',.1*L,3)}return}
  if(cast==='陷阵营'){for(let x of a.ally){x.w+=22*L;x.d+=22*L;add(x,'急救',.6*L,3,[a,s])}return}
  if(cast==='藤甲兵'){for(let x of a.ally){add(x,'藤甲',(.24+a.d*.00046)*L,9);x.fireRisk=a.n==='兀突骨'?2.5:3}return}
  if(cast==='青州兵'){for(let x of pick(a.ally,2))add(x,'反击',.72*L,2,[a,s]);a.ally[0].qing=[a,s];return}
  if(cast==='锦帆军'||cast==='白毦兵'||cast==='大戟士'){for(let x of a.ally){x.unitSkill=[a,s];if(cast==='白毦兵')x.b.攻心=.12*L;if(cast==='大戟士')x.w+=14*L;if(cast==='锦帆军'&&a.n==='甘宁'&&x!==a)x.b.会心=(x.b.会心||0)+.06}return}
  if(cast==='白马义从'){for(let x of a.ally){let d=a.n==='公孙瓒'?4:2;add(x,'先攻',1,d);add(x,'主动率',(.1+(d===4?pace(a)*.00015:0))*L,d)}return}
  if(cast==='西凉铁骑'){for(let x of a.ally)add(x,'西凉',.25*L,3);return}
  if(cast==='三势阵'){if(new Set(a.t.m.map(h=>fieldCamp(a.t,h))).size===3&&['主动','突击'].includes(INNATE_BASE[a.ally[0].n][0])){a.ally[0].three=L;add(a.ally[0],'自带率',.16*L,5)}return}
  if(cast==='潜龙阵'){if(new Set(a.t.m.map(h=>fieldCamp(a.t,h))).size===3){for(let x of a.ally){if(!x.j)for(let k of ['w','d','v','z'])x[k]*=1+.1*L;add(x,'增伤',(x.j?.15:-.15)*L,9);if(x.j)add(x,'减伤',.15*L,9)}}return}
  if(cast==='太平道法'){add(a,'奇谋',.28*L,9);if(a.sk[0].type==='主动')add(a,'太平',(a.sk[0].prep?.12:.06)*L*(1+a.z/1000),9);return}
  if(cast==='盛气凌敌'){a.sheng=[s,E];return}
  if(cast==='强攻'){add(a,'连击',1,1);return}
  if(cast==='张角'){for(let j=0;j<5&&!over(f);j++){let x=pick(enemies)[0];if(!x)break;deal(a,s,x,'谋',1.36);if(x.hp&&roll(.3+(a.j?0:.2*(+active(x,'水攻') + +active(x,'沙暴')))))add(x,'震慑',1,1,a,true)}return}
  if(cast==='关羽'||cast==='张飞'||cast==='姜维'){
   for(let x of E){deal(a,s,x,s.kind,s.coef);if(!x.hp)continue
    if(cast==='关羽'){for(let k of ['计穷','缴械'])if(roll(a.j?.5:.65))add(x,k,1,1,a,true)}
    if(cast==='张飞'&&(active(x,'计穷')||active(x,'缴械')))add(x,'降统',x.d*.5,2,a,true)
    if(cast==='姜维')add(x,r%2?'降武':'降智',(r%2?64:34)*L,2,a,true)
   }
   if(cast==='关羽')add(a,'兵刃增',.36*L,2)
   return
  }
  if(cast==='凌统'){for(let x of [a,...pick(a.ally.filter(y=>y!==a))]){add(x,'先攻',1,3);add(x,'必中',1,3);add(x,'增伤',(.2+a.v*.00025)*L,3)}return}
  if(cast==='黄月英'){for(let x of a.ally){add(x,'先攻',1,3);add(x,'工神',(x.j?.15:.3)*L,3);x.gong=true}return}
  if(cast==='刘备'){for(let x of pick(a.ally,roll(.5)?2:3)){heal(a,s,x,(275+a.z*1.38)*.68*L);add(x,'仁德',.04*L,1)}if(roll(a.j?.1:.25))add(pick(a.enemy)[0],'虚弱',1,1,a,true);return}
  if(cast==='吕布'){let x=E[0];if(!a.j)add(a,'减伤',.07*L,2);for(let j=0;j<3&&x?.hp&&a.hp&&!over(f);j++){attack(a,x);if(x.hp&&a.hp&&!over(f))attack(x,a)}return}
  if(cast==='贾诩'){if(E[0])add(E[0],'混乱',1,2,a,true);for(let x of f)if(x!==a&&x.hp&&!over(f)){if(active(x,'混乱')){if(x.side===a.side){cleanse(x);if(!a.j)add(x,'增伤',.12*L,2)}else deal(a,s,x,'谋',1.75)}else if(roll(.35))add(x,'混乱',1,2,a,true)}return}
  if(cast==='甘宁'){a.b.会心=(a.b.会心||0)+.5*L;a.critBonus=.3*L;if(!a.j)for(let x of a.ally.slice(1)){x.b.会心=(x.b.会心||0)+.1*L;x.critBonus=.15*L;x.b.倒戈=.15*L}return}
  if(cast==='周泰'){for(let x of a.ally)if(x!==a){add(x,'分担',(x.j?.3:.6)*L,9,a);x.zhou=a}return}
  if(cast==='左慈'){for(let x of a.ally){add(x,'规避',.35*L,2);x.zuo=[a,s]}return}
  if(cast==='SP荀彧'){for(let x of pick(a.ally,roll(.5)?2:3))add(x,'警戒',2,3);return}
  if(cast==='刚勇无前'){a.gang=L;return}
  if(cast==='无当飞军'){for(let x of a.ally){x.d+=22*L;x.v+=22*L}for(let x of a.n==='王平'?a.enemy:E)dot(a,s,x,'中毒',.8,3);return}
  if(cast==='刮骨疗毒'){let x=a.ally.filter(x=>x.hp).sort((x,y)=>(y.max-y.hp)-(x.max-x.hp))[0];cleanse(x);heal(a,s,x,(275+a.z*1.38)*2.56*L);return}
  if(cast==='士别三日'){add(a,'规避',.3*L,3);a.noAttack=3;a.long.push(s);return}
  if(opening&&s.coef)a.long.push(s)
  if(cast==='破阵摧坚')for(let x of E)add(x,'破防',(65+a.w*.14)*L,2,a,true)
  const dt=TACTIC_DOT[name];if(!opening&&!dt?.[4]&&s.kind!=='辅'&&s.kind!=='疗')for(let x of E){
   deal(a,s,x,s.kind,s.coef)
   if(cast==='风助火势'&&active(x,'灼烧'))deal(a,s,x,'谋',2.28)
  }
  if(cast==='破阵摧坚')return
  for(let k of fx.split(' ')){
   if(k==='自身'||!k)continue
   if(['灼烧','中毒','水攻','溃逃','沙暴'].includes(k)){
    if(!opening)for(let x of E)if(!dt||roll(dt[1])){
      if(name==='左右开弓'&&x.t.u!==0)continue
      if(name==='火炽原燎'&&active(x,'灼烧'))deal(a,s,x,'武',1.18)
      else dot(a,s,x,k,dt?.[2]??.48,dt?.[3]??2)
    }
   }else if(k==='夺魂'){for(let x of E){let q=(38+a.z*.07)*L;add(x,'失魂',Math.min(2*q,val(x,'失魂')+q),2,a,true);add(a,k,Math.min(2*q,q+val(a,k)),2)}}
   else if(k==='驱散'){for(let x of E)for(let j in x.status)if(!x.status[j].bad&&!x.status[j].locked)delete x.status[j]}
   else if(['震慑','计穷','缴械','混乱','嘲讽','伪报','虚弱','禁疗','破防','减速'].includes(k)){for(let x of E)if(!['关羽','横扫千军'].includes(cast)||roll(.45))add(x,k,k==='破防'?55*L:k==='减速'?35:1,k==='破防'||k==='嘲讽'?2:1,a,true)}
   else if(k==='净化')A.forEach(cleanse)
   else if(k==='治疗'){if(s.kind!=='疗')for(let x of A)heal(a,s,x,(290+a.z*1.4)*L)}
   else{
    let q=({增伤:.16,减伤:.19,物防:.22,谋防:.22,先攻:1,连击:1,会心:.24,奇谋:.22,洞察:1,规避:.22,反击:.66,急救:1,抵御:1,分担:.2,吸血:.16,速度:28,主动率:.11,突击率:.12,破阵:1,群攻:.48})[k]
    if(!q)continue

    for(let x of A)add(x,k,q*L,k==='分担'?D:({白马义从:2,裸衣血战:3,陷阵营:3,西凉铁骑:3,抚辑军民:3,御敌屏障:4})[name]||D,k==='分担'?a:[a,s])
   }
  }
  if(!opening&&s.kind==='疗')for(let x of A)heal(a,s,x,(275+a.z*1.38)*s.coef*L)
 }

 for(let a of f){
  if(a.t.field&&trace)msg(a,fieldName(a.t)+' · '+[a.w,a.d,a.z,a.v].map(Math.round).join(' / ')+(a.t.field.owner===a.n?' · '+a.t.field.perks.join('、'):''))
  if(knows(a.t,teams[a.side].m[a.j],'仁心惠众'))a.guard=a.j?a.ally[0]:a.ally[1]
  if(a.has('先手')||a.has('神机'))add(a,'先攻',1,1)
  if(a.has('援助'))for(let x of a.enemy)add(x,'嘲讽',1,1,a,true)
  if(a.n==='诸葛亮')for(let x of pick(a.enemy,2))x.check=a
  if(a.has('荀彧'))add(a,'抵御',1,2)
  if(a.has('妖气'))a.b.奇谋=.08
 }
 for(let type of ['被动','阵法','兵种','指挥'])for(let a of [...f].sort((a,b)=>b.v-a.v))for(let s of a.sk)if(!s.dragon&&s.type===type&&roll(s.p)){
   issuing=type==='指挥'||type==='被动'?a:null
   proc(a,s,null,true);issuing=null
  }
 for(r=1;r<=8&&!over(f);r++){
  for(let a of f)for(let k in a.status)if(a.status[k].end<r){delete a.status[k];if(trace)msg(a,k+'结束')}
  for(let type of ['阵法','指挥'])for(let a of [...f].sort((x,y)=>pace(y)-pace(x)))for(let s of a.sk)if(a.hp&&s.dragon&&s.type===type){
   if(type==='指挥'&&active(a,'伪报'))msg(a,'伪报阻止指挥推演')
   else proc(a,s,null,true)
  }
  for(let x of f)if(x.hp&&x.t.field){
    const q=x.field
    if(q&&r===(q.begin||1)){
     if(q.pace)add(x,'剧本速度',q.pace,q.rounds)
     if(q.rush)add(x,'剧本突击',q.rush/100,q.rounds)
     if(q.care)add(x,'剧本治疗',q.care/100,q.rounds)
     if(q.atk)add(x,'剧本增伤',q.atk/100,q.rounds)
     if(q.def)add(x,'剧本减伤',q.def/100,q.rounds)
     if(q.rate)add(x,'剧本发动',q.rate/100,q.rounds)
     if(q.first)add(x,'先攻',1,q.rounds)
    }
    if(r===3&&x.tie&&knows(x.t,x,'义薄云天'))for(let y of x.ally)add(y,'抵御',2,1)
    if(r===3&&x.tie&&knows(x.t,x,'呼风唤雨'))for(let y of x.enemy)dot(x,x.sk[0],y,'沙暴',.2,6)
    if((r===1||r===5)&&knows(x.t,x,'权谋共济')){
     for(let k of ['w','d','z','v']){
      if(r===1){x['gift'+k]=x[k]*.08;for(let y of x.ally)if(y!==x)y[k]+=x['gift'+k]}
      else for(let y of x.ally)if(y!==x){y[k]-=x['gift'+k];if(y.hp)x[k]+=y[k]*.08}
     }
    }
  }
  for(let x of f)if(x.hp){
   if(r===3&&x.heng&&!active(x,'伪报'))for(let y of x.ally)add(y,'兵刃增',(.2+pace(x)*.0003)*x.heng,6)
   if(x.double&&!active(x,'伪报'))for(let k of ['w','d','z','速度'])if(roll(.36))add(x,'临时'+k,x.double,1)
   if(x.accumulate&&!active(x,'伪报')&&roll(.35))for(let y of pick(x.ally,roll(.5)?2:1))add(y,'规避',.2*x.accumulate,1)
   if(x.sheng&&r<=2&&!active(x,'伪报')){let [s,Y]=x.sheng;for(let y of Y)if(roll(.9*s.lv))add(y,'缴械',1,1,x,true)}
   if(x.three){let [u,v]=x.ally.slice(1).sort((a,b)=>(b.max-b.hp)-(a.max-a.hp));add(u,'三势减',.3*x.three,1);add(v,'三势增',.25*x.three,1)}
   if(x.gong&&r===4)add(x,'工神',-.15,2)
   if(x.gang&&x.gotHit===r-1){x.power=r;add(x,'会心',.2*x.gang,1)}
   if(x.n==='SP荀彧'&&roll(.42)&&!active(x,'伪报'))for(let y of pick(x.ally,roll(.5)?2:3))add(y,'警戒',Math.min(4,val(y,'警戒')+1),3)
   if(active(x,'休整')){let [o,s]=x.status.休整.source;heal(o,s,x,(275+stat(o,'z')*1.38)*val(x,'休整'))}
   if(x.rest?.[2]===r){let [o,s]=x.rest;heal(o,s,x,(275+o.z*1.38)*.62*s.lv)}
   if(x.zuo&&r>=3){let [o,s]=x.zuo;if(o.hp)heal(o,s,x,(275+o.z*1.38)*.58*s.lv)}
   if(x.armyHeal&&r===4){let [o,s]=x.armyHeal;heal(o,s,x,(275+o.z*1.38)*1.26*s.lv)}
   if(x.qing&&r===3){let [o,s]=x.qing,budget=(275+o.w*1.38)*1.8*s.lv;for(let y of [...x.ally].sort((a,b)=>a.hp-b.hp)){let before=y.hp;heal(o,s,y,Math.max(0,budget));budget-=y.hp-before}}
  }
  for(let x of f){
   if(x.hp&&x.yan&&roll(.35+x.d*.00045)){
    let y=pick(x.enemy)[0],u=pick(x.ally)[0]
    if(active(y,'减伤')){add(u,'减伤',val(y,'减伤'),1);delete y.status.减伤}
    for(let t of pick(x.ally,2))for(let key of Object.keys(t.status).filter(k=>active(t,k)&&t.status[k].bad&&!t.status[k].locked).slice(0,roll(.5)?1:2)){
     let s=t.status[key];add(pick(x.enemy)[0],key,s.v,1,s.source,true);delete t.status[key]
    }
    let low=x.ally.filter(k=>k.hp).sort((a,b)=>a.d-b.d)[0];for(let en of x.enemy)if(en.hp){en.d-=12*x.yan;low.d+=12*x.yan}
   }
   if(!x.hp)continue
   const allies=x.ally.filter(y=>y!==x)
   if(r===1){
    if(x.has('严阵以待'))for(let y of allies)add(y,'分担',.15,2,x)
    if(x.has('避其锐气')&&!x.j)add(x,'规避',.1*x.scale,2)
    if(x.has('守势'))add(x,'减伤',.05,3)
    if(x.has('救主')&&x.j){x.b.减伤=(x.b.减伤||0)-.05;x.ally[0].b.减伤=(x.ally[0].b.减伤||0)+.07}
    if(x.has('驰援'))for(let y of x.enemy)add(y,'嘲讽',1,2,x,true)
    if(x.has('诱敌之策')){x.b.减伤=(x.b.减伤||0)-.16;for(let y of allies)y.b.增伤=(y.b.增伤||0)+.05}
    if(x.has('励军')){let y=pick(allies)[0];y.b.增伤=(y.b.增伤||0)+.03}
    if(x.has('示敌以弱'))add(x,'降伤',.15,4)
   }
   if(r===2){
    if(x.has('胜战'))add(x,'破阵',.65,1)
    if(x.has('三军之众'))add(x,'急救',.5,3,[x,x.manual])
    if(x.has('千里疾行'))add(x,'突击率',.2,8)
    if(x.has('出奇制胜')&&x.sk[0].type==='主动')x.sk[0].p+=.30
    if(x.has('兵行诡道'))for(let y of [pick(x.ally)[0],pick(x.enemy)[0]])add(y,'降伤',.85,1,x,true)
   }
   if(x.has('惜兵爱民')&&roll(.60))heal(x,x.manual,x,320)
   if(x.has('合变')&&r>1&&x.lastProc!==r-1)add(x,'减伤',.06,1)
   if(x.has('无功而励')&&['震慑','混乱','缴械','计穷'].some(k=>active(x,k)))heal(x,x.manual,x,490)
   if(x.has('掩虚')&&x.ally.every(y=>!y.hp||y.max-y.hp<=x.max-x.hp))add(x,'减伤',.06*x.scale,1)
   if(x.has('以退为进'))add(x,'减伤',.15-.04*(r-1),1)
   if(x.has('占卜'))add(x,roll(.5)?'物防':'谋防',.06,1)
   if(x.has('枕戈坐甲')&&r>=2&&r<=6&&roll(.25*x.scale))add(x,'抵御',1,1)
   if(x.has('三里而还')&&r===3)add(x,'反击',.5,2,[x,x.manual])
   if(x.has('示敌以弱')&&r===5)add(x,'主动率',.07,4)
   if(x.has('不勇则死')&&r>=5&&roll(.4)){add(x,'连击',1,1);add(x,'禁疗',1,1,x,true)}
   if(x.tie==='桃园结义'&&r===6)add(x,'抵御',1,1)
   if(x.has('临敌不乱')&&r===4)cleanse(pick(x.ally)[0])
  }
  const order=f.filter(x=>x.hp)
  for(let x of order){
   x.first=!!(val(x,'先攻')||x.has('后发先至')&&x.sk.some(s=>s.ready))
   x.priority=Number(x.first)-Number(active(x,'遇袭'))
   x.speed=Math.round(pace(x)*100)/100
   x.lot=rand()
  }
  order.sort((x,y)=>y.priority-x.priority||y.speed-x.speed||y.lot-x.lot)
  let frame
  if(trace){
   frame={r,order:order.map(x=>({id:x.side*3+x.j,n:x.n,side:x.side,v:x.speed,p:x.priority,first:x.first,late:active(x,'遇袭'),before:x.hp,status:visible(x)}))}
   frames.push(frame)
  }
  for(let a of order){
   if(over(f))break
   if(!a.hp)continue
   if(!a.j)for(let x of a.enemy){
    if(x.n!=='SP马超'||!x.hp||active(x,'伪报')||active(x,'震慑')||active(x,'缴械')||x.noAttack>=r)continue
    const diff=pace(x)-pace(a)
    if(roll(cap(.33+diff*.0015,.05,.9)*x.sk[0].lv)){
     x.sk[0].use++;msg(x,'威武并昭 · 追击低速目标')
     for(const y of x.enemy)if(y.hp&&pace(y)<pace(x))attack(x,y)
     if(!x.j)x.v+=9*x.sk[0].lv
    }
   }
   if(!a.hp||over(f))continue
   if(r===1&&!a.j&&a.king&&!active(a,'伪报')&&roll(.75*a.sk[0].lv))add(a,['连击','洞察','必中'][Math.floor(rand()*3)],1,1)
   if(trace){
    let step=frame.order.find(o=>o.id===a.side*3+a.j)
    step.started=true;step.status=visible(a)
    msg(a,'行动 · 速度 '+a.speed+(a.priority>0?' · 先攻':a.priority<0?' · 遇袭':a.first?' · 先攻与遇袭抵消':''))
   }
   a.acted=r;for(let k of ['灼烧','溃逃','中毒','水攻','沙暴','叛逃'])if(active(a,k)){let [o,s]=a.status[k].source;deal(o,s,a,k==='溃逃'||k==='叛逃'&&o.w>o.z?'武':'谋',val(a,k),false,k);if(k==='灼烧'&&a.fireRisk)deal(o,s,a,'谋',a.fireRisk,true,true)}
   if(!a.hp||over(f))continue
   if(!active(a,'伪报')&&a.n==='赵云'&&!a.j&&a.stacks>=7){
    for(let q=0;q<7&&!over(f);q++)if(roll(.5))deal(a,a.sk[0],pick(a.enemy)[0],'武',.33,true)
    else heal(a,a.sk[0],pick(a.ally)[0],(275+a.w*1.38)*.33*a.sk[0].lv)
   }
   if(knows(a.t,a.t.m[a.j],'经世济民')&&roll(.5))deal(a,a.sk[0],pick(a.enemy)[0],'谋',.25+Math.min(.75,a.sk.reduce((n,k)=>n+k.heal,0)/20000),true)
   if(!active(a,'伪报'))for(let s of a.long){
    let n=s.name
    if(n==='拓·士别三日')n='士别三日'
    if(n==='士别三日'&&r!==4||n==='绝地反击'&&r!==5||['用武通神','整装待发'].includes(n)&&r%2||n==='守望相助'&&r<3||n==='诈降'&&r<3)continue
    if(n==='士别三日')a.z+=68*s.lv
    if(n==='用武通神')s.coef=[0,.9,1.2,1.35,1.65][r/2]
    if(!['士别三日','用武通神','整装待发','守望相助','合军聚众','自愈','绝地反击'].includes(n)&&!roll(.46))continue
    if(s.kind==='疗'||s.fx.includes('治疗'))for(let x of s.fx.includes('自身')?[a]:pick(a.ally,n==='守望相助'&&roll(.5)?3:s.count))heal(a,s,x,(295+a.z*1.42)*s.lv*(s.kind==='疗'?s.coef:.8))
    if(s.kind==='武'||s.kind==='谋')for(let x of pick(a.enemy,s.count))deal(a,s,x,s.kind,s.coef)

   }
   if(!over(f)&&a.hp&&a.sk[0].type==='主动'&&['指挥','被动'].includes(INNATE_BASE[a.n]?.[0])&&!['诸葛亮','周瑜'].includes(a.n)&&!active(a,'伪报')){
     let z=a.sk[0]
     if(a.charge){if(roll(.7*z.lv)){z.use++;msg(a,'发动 万军取将');for(let y of a.enemy)deal(a,z,y,'武',1.04)}}
     else if(a.n==='张飞'){if(r===2||r===4||(!a.j&&r===6)){z.coef=r===6?.88:1.04;proc(a,z)}}
     else if(a.n==='姜维'){let odd=r%2;z.coef=odd?1.84:.76;z.kind=odd?'武':'谋';z.count=odd?1:2;proc(a,z)}
     else if(a.n==='司马懿'){
      if(!a.j&&r===1)a.b.奇谋=(a.b.奇谋||0)+.16
      if(r<=4){if(roll(.8)){let k=roll(.5)?'攻心':'奇谋';if((a[k]||0)<2){a[k]=(a[k]||0)+1;a.b[k]=(a.b[k]||0)+.07}}}
      else{z.use++;for(let x of pick(a.enemy,roll(.5)?2:1))deal(a,z,x,'谋',1.54)}
     }else if(a.n==='于吉'){
      if(r===2)for(let x of a.enemy)dot(a,z,x,'水攻',.72,5)
      for(let k of ['灼烧','溃逃','水攻','中毒','沙暴','叛逃'])if(a.enemy.some(x=>x.hp&&active(x,k))){let x=pick(a.ally)[0];heal(a,z,x,(275+a.z*1.38)*.6*z.lv);if(roll(.6))add(x,'规避',.1,1);if(roll(.6))add(x,'抵御',1,1)}
     }else if(a.n==='鲁肃'){
      if(r===2&&a.j)for(let k of ['w','d','z','v']){a.ally[0][k]+=a[k]*.4*z.lv;a[k]*=1-.4*z.lv}
      if(r>=3&&r<=5){let x=a.ally.filter(y=>y.hp).sort((a,b)=>a.hp-b.hp)[0];z.use++;heal(a,z,x,(275+a.z*1.38)*2.84*z.lv);add(x,'减伤',.26*z.lv,1)}
     }else if(a.n==='满宠'){
      if(roll(.6)){let x=a.ally.find(x=>x.j&&x!==a&&x.hp)||a;z.use++;heal(a,z,x,(275+a.z*1.38)*1.92*z.lv);for(let y of a.enemy)add(y,'嘲讽',1,1,x,true)}
     }else if(!['程普','SP郭嘉','SP马超'].includes(a.n)&&roll(z.p))proc(a,z)
   }
   if(!a.hp||over(f))continue
   turns[a.side]++
   if(['震慑','缴械','计穷','虚弱','混乱'].some(k=>active(a,k)))control[a.side]++
   if(active(a,'震慑')||active(a,'计穷')){a.sk.forEach(s=>{if(s.ready&&trace)msg(a,'准备被打断 · '+s.name);s.ready=0});msg(a,active(a,'震慑')?'震慑，无法行动':'计穷，跳过主动战法')}
   else for(let s of a.sk){
    if(active(a,'震慑')||active(a,'计穷'))break
    if(a.naked||s.cool>=r||s.type!=='主动'||(!s.i&&['指挥','被动'].includes(INNATE_BASE[a.n]?.[0]))||over(f)||!a.hp)continue
    if(a.n==='张飞'&&!s.i){if(r!==2&&r!==4)continue;s.coef=1.04}
    else if(!s.ready&&!roll(s.p+val(a,'剧本发动')+val(a,'主动率')+(s.i?val(a,'后续主动'):val(a,'自带率')+val(a,'太平'))))continue
    if(s.prep&&!s.ready&&!(a.has("疾战突围")&&roll(.2))&&!(r===1&&s.name==="决水溃城")){s.ready=1;if(trace)msg(a,'准备 '+s.name);continue}
    s.ready=0
    let g=a.check
    if(g?.hp&&!active(g,'伪报')&&roll(.35)){if(trace)msg(g,'打断'+a.n+'的'+s.name);proc(g,g.sk[0],a);continue}
    proc(a,s)
    a.lastProc=r
    if(a.has('开阖'))add(a,'减伤',.06,1)
    if(a.has('大谋不谋')&&roll(.5))for(let k of ['会心','奇谋'])add(a,k,.045+(active(a,k)?.045:0),2)
    if(a.n==='周瑜'&&!active(a,'伪报')&&roll(.8)&&!over(f)){let u=a.sk[0];u.use++;for(let x of a.enemy){deal(a,u,x,'谋',active(x,'灼烧')?1.02:.68);if(!a.j&&x.hp&&roll(.5))dot(a,u,x,'灼烧',.34,1)}}
   }
   if(!a.hp||over(f)||active(a,'震慑'))continue
   if(a.charge){msg(a,'万军取将，跳过普攻');continue}
   if(active(a,'缴械')||a.noAttack>=r||a.n==='郝昭'){msg(a,active(a,'缴械')?'缴械，跳过普攻和突击':'战法限制，跳过普攻和突击');continue}
   for(let n=roll(val(a,'连击'))?2:1;n>0&&a.hp&&!over(f);n--){
    let p=active(a,'嘲讽')&&a.status.嘲讽.source.hp?a.status.嘲讽.source:pick(active(a,'混乱')?f.filter(y=>y!==a):a.enemy)[0]
    attack(a,p)
   }
  }
  if(trace){frame.hp=f.map(x=>x.hp);frame.end=f.map(x=>visible(x))}
  for(let x of f)x.hurt=Math.floor(x.hurt*.9)
 }
 return {res:f[0].hp?f[3].hp?1:0:2,round:r-1,log,frames,finish,f,early,control,turns}
}
function percentiles(dist,N){return dist.map(a=>{a.sort((a,b)=>a-b);return [.1,.5,.9].map(q=>a[Math.floor(N*q)])})}
function simulate(ts,N,seed,verbose=true,progress,raw=false){
 let m=ts.flatMap(t=>t.m.map(h=>({n:h.n,max:h.hp,hp:0,hurt:0,dead:0,sk:[...battleNames(t,h),'兵书'].map(name=>({name,use:0,dmg:0,heal:0}))})))
 let R={early:[0,0],control:[0,0],turns:[0,0],m,w:[0,0,0],rounds:0,N,seed,loss:[0,0],log:[],dist:[[],[]]}
 for(let i=0;i<N;i++){
  let game=battle(ts,(seed+i*2654435761)>>>0,verbose&&!i)
  for(let k of ["early","control","turns"])for(let j of [0,1])R[k][j]+=game[k][j]/N
  R.w[game.res]++;R.rounds+=game.round/N
  if(!i){R.log=game.log;R.frames=game.frames;R.finish=game.finish;R.first=game.res}
  let loss=[0,0]
  game.f.forEach((x,j)=>{
   let a=m[j];a.hp+=x.hp/N;a.hurt+=x.hurt/N;a.dead+=Number(!x.hp)/N
   loss[x.side]+=x.max-x.hp
   ;[...x.sk,x.manual].forEach((s,k)=>{let o=a.sk[k];o.use+=s.use/N;o.dmg+=s.dmg/N;o.heal+=s.heal/N})
  })
  loss.forEach((l,j)=>{R.loss[j]+=l/N;R.dist[j].push(l)})
  if(progress&&i%100===99)progress((i+1)/N)
 }
 if(!raw)R.dist=percentiles(R.dist,N)
 R.score=scoreOf(R,ts)
 return R
}
