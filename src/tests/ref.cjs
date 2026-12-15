require('./load.cjs')
const pairs=META_TEAMS.map((_,i)=>standardTeam(i))
let rows=[],vec=RADAR.map(()=>0)
for(let i=-1;i<pairs.length;i++){
 let a=i===-1?preset(0):pairs[i]
 for(let [j,b] of pairs.entries()){
  let seed=(BASE_SEED+j*718823)>>>0
  const r=simulate([a,b],100,seed,false),v=dimensions(r,0)
  if(i<0)rows.push({i:j,seed,v,w:r.w,N:r.N,loss:r.loss,score:r.score})
  else v.forEach((n,k)=>vec[k]+=n/144)
 }
}
require('fs').writeFileSync('snapshot.js','const BASELINE='+JSON.stringify(vec)+',DEFAULT_RATING='+JSON.stringify(rows)+';\n')
console.log(vec,rows.map(x=>x.score.toFixed(1)))
