const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict')
const els={},el=id=>els[id]??={value:'',append(){},style:{},querySelector:()=>({}),querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false},scrollIntoView(){}}
let ctx=vm.createContext({console,structuredClone,assert,scrollTo(){},setTimeout,clearTimeout,document:{body:{append(){}},getElementById:el},localStorage:{getItem(){return null},setItem(){}}})
const run=s=>vm.runInContext(s,ctx)
for(let [,f] of fs.readFileSync('../template.html','utf8').matchAll(/<script src="([^"]+)/g))run(fs.readFileSync(f,'utf8'))
run(`
assert.equal(Object.keys(faceRefs).length,257)
assert(Object.keys(faceRefs).every(n=>ROSTER[n]))
function blankPair(){
 return [preset(0),preset(1)].map(t=>{
  t.m=['刘禅','曹丕','马钧'].map(n=>hero(n))
  for(let h of t.m){h.book=noBook();h.hp=20000}
  return t
 })
}
let p=blankPair()
p[0].m[0].sk=['白马义从','']
p[1].m[0].sk=['铁骑驱驰','']
let game=battle(p,999,true)
assert.equal(game.frames.length,8)
assert(game.frames[0].order.filter(o=>o.side===0).every(o=>o.p===0&&o.first&&o.late))
assert(game.frames[2].order.every(o=>o.p===0&&!o.first&&!o.late))
for(let f of game.frames)assert(f.order.every((o,i)=>!i||o.v<=f.order[i-1].v))
p=blankPair()
p[0].m[0].sk[0]='虎踞鹰扬'
p[1].m[0].sk[0]='盛气凌敌'
assert(Array.from({length:20},(_,i)=>battle(p,i*3791,true)).some(g=>g.log.some(v=>v[3].includes('免疫缴械'))))
p=blankPair()
let v=stats(p[0],p[0].m[0])[3]
attachField(p[0],{id:12,begin:3,rounds:2,pace:55,target:'刘禅'})
assert.deepEqual(battle(p,123,true).frames.map(f=>f.order.find(o=>o.id===0).v),[v,v,v+55,v+55,v,v,v,v].map(x=>+x.toFixed(2)))
p=blankPair()
p[1].m[0].eq[3]=7
let test=pacePlan(p,0,3)
assert(test.next&&test.delta===8)
assert.equal(sum(test.next[0].m[0].p),sum(p[0].m[0].p))
assert.equal(p[0].m[0].p[3],0)
p[1].m[0].gear='先手'
assert(!pacePlan(p,0,3).next)
p=blankPair().map(t=>attachField(t,{id:30}))
for(let type of lyTypes){
 for(let e of lyEffects){
  let z=lyMake(type,[e,'兵刃','兵刃'])
  assert.equal(lyError(z),'')
  let next=lyEquipped(p,0,0,0,z)
  assert.equal(teamIssues(next[0]).length,0)
  assert(hasStars(next[0])&&!hasStars(next[1]))
  let r=simulate(next,5,3454)
  assert(Number.isFinite(r.score))
  assert(r.frames.length>0&&r.frames[0].hp.length===6)
  assert(r.m[0].sk[1].use>0)
  assert(Math.abs(sum(r.loss)-sum(r.m.flatMap(m=>m.sk.map(s=>s.dmg-s.heal))))<1e-5)
 }
}
let bad=lyMake('主动',['震慑','缴械','兵刃'])
assert(lyError(bad))
bad=lyMake('主动',['兵刃','兵刃','兵刃'])
bad[7].rows[0].value=121
assert(lyError(bad))
let z6=lyMake('阵法',['弱化','弱化','虚弱'])
ts=lyEquipped(p,0,1,0,z6)
assert(teamIssues(lyEquipped(ts,0,2,0,z6)[0]).length)
assert(teamIssues(attachField(copy(ts[0]),{id:1})).length)
let backup=JSON.stringify(jcBackup())
assert(validateProfile(backup))
assert.throws(()=>validateProfile(backup.replace('"target":"同上"','"target":"无效"')))
let team6=attachField(preset(6),{id:30}),before=stats(team6,team6.m[0])[0]
team6.m[2].custom[1]=z6
assert.equal(stats(team6,team6.m[0])[0],before+20)
assert(starTrait('姜维').includes('锐枪'))
ts=[preset(0),preset(1)]
let proposed=choosePlans(1,[0,1],24)
for(let pair of proposed)assert.equal(JSON.stringify(pair[0].m.slice(0,2)),JSON.stringify(ts[0].m.slice(0,2)))
assert(proposed.some(([t])=>t.m[2].n!==ts[0].m[2].n&&t.m[2].sk.every((s,k)=>s!==ts[0].m[2].sk[k])))
let outcome=simulate(ts,100,12345)
let fight=battle(ts,12345,true)
assert.deepEqual(outcome.frames,fight.frames)
assert.deepEqual(outcome.frames.at(-1).hp,fight.f.map(x=>x.hp))
assert.deepEqual(outcome.w,simulate(ts,100,12345,false).w)
p=blankPair()
p[0].m[0].p=[0,0,35,15]
let origP=[...p[0].m[0].p]
let lead=pacePlan(p,0,3)
assert.equal(lead.next,null)
assert.equal(lead.reason,'already_met')
assert(lead.saveable>0)
assert(lead.optimalNext)
assert.equal(sum(lead.optimalNext[0].m[0].p),sum(origP))
assert.equal(lead.mainLeft,sum(lead.optimalNext[0].m[0].p.slice(0,3)))
assert.deepEqual(p[0].m[0].p,origP)
assert(lead.before&&lead.after)
p[0].m[0].gear='先手'
let tw=pacePlan(p,0,3)
assert.equal(tw.next,null)
assert.equal(tw.reason,'tier_win')
assert.equal(tw.saveable,15)
assert.equal(sum(tw.optimalNext[0].m[0].p),sum(origP))
p=blankPair()
p[1].m[0].gear='先手'
let tb=pacePlan(p,0,3)
assert.equal(tb.next,null)
assert.equal(tb.reason,'tier_blocked')
p=blankPair()
p[0].m[0].p=[0,0,30,20]
p[1].m[0].eq[3]=5
let origP2=[...p[0].m[0].p]
let beh=pacePlan(p,0,3,{goal:'behind'})
assert(beh.next)
assert.equal(beh.reason,'solved')
assert(beh.delta<0)
assert.equal(sum(beh.next[0].m[0].p),sum(origP2))
assert.deepEqual(p[0].m[0].p,origP2)
assert(beh.after.v<battle(beh.next,BASE_SEED,true).frames[0].order.find(o=>o.id===3).v)
p=blankPair()
p[1].m[0].eq[3]=10
attachField(p[0],{id:12,begin:3,rounds:2,pace:55,target:'刘禅'})
let stab=analyzeTempoStability(p,0,3,{N:30,seed:12345,goal:'ahead'})
assert.equal(stab.roundRate.length,8)
assert(stab.roundRate.every(r=>Number.isFinite(r)&&r>=0&&r<=1))
assert.equal(stab.roundRate[0],0)
assert.equal(stab.roundRate[2],1)
assert.equal(stab.roundRate[3],1)
assert.equal(stab.roundRate[4],0)
assert.deepEqual(stab.shiftRounds,[3,5])
assert.equal(stab.meanFlips,2)
assert(stab.early3Rate>=0&&stab.early3Rate<=1)
assert(stab.all8Rate>=0&&stab.all8Rate<=1)
console.log(lyTypes.length*lyEffects.length,'effect combinations, initiative, scenarios, locks, backup and replay OK')
`)
