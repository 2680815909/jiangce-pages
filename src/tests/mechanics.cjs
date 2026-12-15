require('./load.cjs')
const assert=require('node:assert/strict')
function pair(){
 return [preset(0),preset(1)].map(t=>{
  t.m=['刘禅','曹丕','马钧'].map(n=>hero(n))
  for(let h of t.m){h.book=noBook();h.hp=20000}
  return t
 })
}
let ts=pair()
let h=ts[0].m[0]
h.sk=['横扫千军','']
for(let i=0;i<30;i++)assert(!battle(ts,i,true).log.some(x=>x[3].includes('震慑')))
h.sk=['盛气凌敌','横扫千军']
let logs=Array.from({length:60},(_,i)=>battle(ts,i*991181,true).log).flat()
assert(logs.some(x=>x[3].includes('震慑')))
assert(logs.filter(x=>x[3].includes('获得缴械')).every(x=>x[0]<=2))
h.sk=['草船借箭','用武通神']
for(let i=0;i<30;i++){
 let game=battle(ts,i,true)
 let used=game.log.filter(x=>x[3]==='发动 草船借箭').map(x=>x[0])
 assert(used.every((r,j)=>!j||r-used[j-1]>1))
 let rounds=game.log.filter(x=>x[3].startsWith('用武通神 对')).map(x=>x[0])
 assert(rounds.every(r=>r%2===0&&r<=8))
}
h.sk=['裸衣血战','横扫千军']
for(let i=0;i<20;i++)assert.equal(battle(ts,i).f[0].sk[2].use,0)
for(let [i,x] of META_TEAMS.entries()){
 const t=standardTeam(i),report=simulate([preset(0),t],100,BASE_SEED+i*718823,false)
 assert(report.w.every(n=>Number.isInteger(n)))
 assert(Math.abs(scoreOf({w:report.w.slice().reverse(),loss:report.loss.slice().reverse(),N:100},[t,preset(0)])+report.score-100)<1e-6)
 assert(Math.abs(report.score-require('vm').runInThisContext(require('fs').readFileSync('snapshot.js','utf8').replaceAll('const ','var ')+'\nDEFAULT_RATING')[i].score)<1e-6)
}
console.log('status, timing, symmetric score and fixed results OK')
