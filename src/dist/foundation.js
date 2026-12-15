// 面板参考单独存档，战斗机制见 battle.js。每次初始化统一使用校对后的数值。
const DEMO={'急救·20':'婴城自守','急救四十四':'伪书相间','灼烧·69':'当锋摧决','破阵·24':'骑虎难下','火烧赤壁':'草船借箭'}
for(const n in DEMO)for(const db of [TACTICS,TACTIC_RANK,TACTIC_SOURCE,TACTIC_AUDIT,TACTIC_DOT,TACTIC_NOTE])delete db[n]
for(const [n,[base,growth,grade]] of Object.entries(BASE_DATA)){
 const meta=HERO_META[n],a=HERO_AUDIT[n]
 meta.base=base;meta.baseEstimated=false;meta.growth=growth
 a.flags=a.flags.filter(k=>k!=='初始属性')
 if(grade&&grade===ROSTER[n][6])a.flags=a.flags.filter(k=>!k.includes('适性'))
 if(n!=='张辽')a.note=(REVISED.includes(n)?'已更新初始属性。':'')+'已核对初始值、成长和满级面板。'+(grade?'已核对五种适性。':'适性待复核。')
 if(!grade)a.flags.push('适性')
}
const TROOP_RULE={虎豹骑:0,西凉铁骑:0,象兵:0,飞熊军:0,藤甲兵:1,陷阵营:1,丹阳兵:1,虎卫军:1,锦帆军:2,无当飞军:2,白马义从:2,先登死士:2,青州兵:3,解烦卫:3,大戟士:3,白毦兵:3}
const LOWER_RATE=new Set(['强攻','折冲御侮','净化','驱散','挫志怒袭','出其不意','骁健神行','乘敌不虞','结盟'].filter(n=>TACTIC_AUDIT[n].flags.includes('按满级发动率')))
for(const n of ['挑衅','谈心','追伤'])LOWER_RATE.add(n)
function probability(n,p,lv){
 const lo=(REFERENCE[n]||LEARN_MORE[n])?.rate
 return LOWER_RATE.has(n)&&lo!=null?lo+(p-lo)*(lv-1)/9:p
}
function ruleError(t,n,h,k){
 if(!n)return ''
 if(n in TROOP_RULE&&t.u!==TROOP_RULE[n])return '仅限'+units[TROOP_RULE[n]]
 let type=TACTICS[n]?.[0]
 if(['兵种','阵法'].includes(type)&&t.m.some(a=>a.sk.some((s,j)=>!(a===h&&k===j)&&!a.custom[j]&&TACTICS[s]?.[0]===type)))return '已有'+type+'战法'
 if(t.m.some(a=>a.sk.some((s,j)=>s===n&&!(h===a&&k===j))))return '队内已携带'
 if(ROSTER[h.n][1]===n)return '与自带战法重复'
 if(['三势阵','潜龙阵'].includes(n)&&new Set(t.m.map(x=>fieldCamp(t,x))).size!==3)return '需三种阵营'
 if(n==='三势阵'&&!['主动','突击'].includes(INNATE_BASE[t.m[0].n][0]))return '主将需自带主动或突击战法'
 return ''
}
function teamIssues(t){
 return t.m.flatMap(h=>h.sk.map((n,j)=>{let why=!h.custom[j]&&ruleError(t,n,h,j);return why?h.n+' · '+n+'（'+why+'）':''})).filter(Boolean).concat(fieldErrors(t))
}
function standardTeam(index){
 const q=META_TEAMS[index]
 const m=[0,3,6].map(i=>hero(...q.line.slice(i,i+3)))
 return fixTeam({...preset(6),name:q.name,u:q.u,m})
}
const RADAR=['破敌','爆发','控制','续航','生存','护主']
const BASE_SEED=391781
function scoreOf(r,pair){
 const loss=r.loss.map((l,i)=>l/sum(pair[i].m.map(x=>x.hp)))
 return cap(70*(r.w[0]+r.w[1]*.5)/r.N+15*(1+loss[1]-loss[0]),0,100)
}
function dimensions(r,i){
 const own=r.m.slice(3*i,3*i+3),other=r.m.slice(3-3*i,6-3*i)
 const max=sum(own.map(h=>h.max)),emax=sum(other.map(h=>h.max))
 return [r.loss[1-i]/emax,r.early[i]/(.6*emax),r.control[1-i]/Math.max(1,r.turns[1-i]*.5),sum(own.flatMap(h=>h.sk.map(s=>s.heal)))/(.5*max),1-r.loss[i]/max,1-own[0].dead].map(v=>cap(v*100,0,100))
}
