require('./load.cjs')
const assert=require('assert'),fs=require('fs')
let count=0
function check(pair){
 const r=simulate(pair,6,BASE_SEED)
 assert.equal(sum(r.w),6)
 assert(r.score>=0&&r.score<=100)
 assert(dimensions(r,0).every(Number.isFinite))
 assert(Math.abs(sum(r.loss)-sum(r.m.flatMap(h=>h.sk.map(s=>s.dmg-s.heal))))<1e-5)
 assert(r.m.every(h=>h.hp>=0&&h.hp+h.hurt<=h.max+1e-6))
 count++
}
for(let [n,h] of Object.entries(ROSTER)){
 assert(HERO_META[n]&&HERO_AUDIT[n]&&INNATE[n]&&INNATE_BASE[n]&&h[6].match(/^[SABC]{5}$/))
 if(BASE_DATA[n])assert(BASE_DATA[n][1].every((v,i)=>Math.abs(BASE_DATA[n][0][i]+49*v-h[i+2])<.01),n)
 let t=preset(1);t.m[0]=hero(n,'横扫千军','刮骨疗毒');check([t,preset(0)])
}
for(let [n,v] of Object.entries(TACTICS)){
 assert(TACTIC_RANK[n]&&TACTIC_AUDIT[n]&&TACTIC_SOURCE[n]&&v.length===7&&v[1]<=1&&v[1]>=0&&v[4]>=1&&v[4]<=3,n)
 let t=preset(0);t.m[0].sk[0]=n;check([t,preset(1)])
}
for(let [n,paths] of Object.entries(BOOK_POOL)){assert(ROSTER[n]);for(let [p,[a,b]] of Object.entries(paths)){for(let k of a)assert(bookOK(n,[p,k,b[0],'']),n)}}
for(let t of [...META_TEAMS.map((q,i)=>standardTeam(i)),...formations.map((s,i)=>preset(i))]){assert(!teamIssues(t).length,t.name);assert(t.m.every(h=>bookOK(h.n,h.book)));check([preset(0),t])}
console.log('passed',count)
