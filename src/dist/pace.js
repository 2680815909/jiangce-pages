const paceClone=x=>typeof structuredClone==='function'?structuredClone(x):JSON.parse(JSON.stringify(x))

function pacePrimaryAttr(h,primaryAttrIdx){
 if(primaryAttrIdx===0||primaryAttrIdx===1||primaryAttrIdx===2)return primaryAttrIdx
 const base=ROSTER[h.n]
 if(Math.max(h.p[0],h.p[1],h.p[2])>0){
  return [0,1,2].reduce((best,k)=>h.p[k]>h.p[best]||(h.p[k]===h.p[best]&&base[2+k]>base[2+best])?k:best,0)
 }
 return [0,1,2].reduce((best,k)=>base[2+k]>base[2+best]?k:best,0)
}

function paceReallocate(h,targetSpeed,primaryIdx){
 const total=sum(h.p)
 if(targetSpeed<0||targetSpeed>total||total>points(h))return false
 const delta=targetSpeed-h.p[3]
 if(delta>0){
  let need=delta
  const order=[0,1,2].filter(k=>k!==primaryIdx).sort((x,y)=>h.p[y]-h.p[x])
  order.push(primaryIdx)
  for(const k of order){
   const q=Math.min(need,h.p[k])
   h.p[k]-=q
   need-=q
  }
  if(need)return false
  h.p[3]=targetSpeed
 }else if(delta<0){
  h.p[3]=targetSpeed
  h.p[primaryIdx]+=-delta
 }
 return sum(h.p)===total
}

function paceSnap(frame,id){
 if(!frame?.order)return null
 const idx=frame.order.findIndex(o=>o.id===id)
 if(idx<0)return null
 const o=frame.order[idx]
 return {p:o.p,v:o.v,first:!!o.first,late:!!o.late,rank:idx+1}
}

function paceMeets(u,v,goal){
 if(!u||!v)return false
 if(goal==='behind')return u.p<v.p||(u.p===v.p&&u.v<v.v)
 return u.p>v.p||(u.p===v.p&&u.v>v.v)
}

function pacePlan(pair,a=0,b=3,opts={}){
 const goal=opts.goal==='behind'?'behind':'ahead'
 const round=cap(Math.floor(opts.round??1),1,8)
 const seed=(opts.seed??BASE_SEED)>>>0
 const i=Math.floor(a/3),j=a%3,h=pair?.[i]?.m?.[j]
 const ti=Math.floor(b/3),tj=b%3,targetHero=pair?.[ti]?.m?.[tj]
 const baseFrame=pair?.[0]&&pair?.[1]?battle(pair,seed,true).frames[round-1]:null
 const before=paceSnap(baseFrame,a),targetBefore=paceSnap(baseFrame,b)
 const baseMain=h?sum(h.p.slice(0,3)):0
 if(!h||!targetHero||!before||!targetBefore||a===b){
  return {next:null,delta:0,saveable:0,optimalNext:null,mainLeft:baseMain,reason:'invalid',summary:'请选两名不同且可行动的武将',before,after:null}
 }
 const curSpeed=h.p[3],total=sum(h.p),primaryIdx=pacePrimaryAttr(h,opts.primaryAttrIdx)
 const evalSpeed=targetSpeed=>{
  const cand=paceClone(pair)
  if(!paceReallocate(cand[i].m[j],targetSpeed,primaryIdx))return {cand:null,u:null,v:null,ok:false}
  const f=battle(cand,seed,true).frames[round-1]
  const u=paceSnap(f,a),v=paceSnap(f,b)
  return {cand,u,v,ok:paceMeets(u,v,goal)}
 }
 const findMinSpeed=()=>{
  let lo=0,hi=curSpeed-1,ans=curSpeed,bestRes=null
  while(lo<=hi){
   const mid=(lo+hi)>>1,res=evalSpeed(mid)
   if(res.ok){ans=mid;bestRes=res;hi=mid-1}
   else lo=mid+1
  }
  return {s:ans,res:bestRes}
 }
 const tierCmp=before.p-targetBefore.p
 const blocked=goal==='ahead'?tierCmp<0:tierCmp>0
 if(blocked){
  return {
   next:null,delta:0,saveable:0,optimalNext:null,mainLeft:baseMain,reason:'tier_blocked',
   summary:goal==='ahead'?'行动档位落后，单靠加速无法反超。请检查先攻、遇袭和兵书。':'行动档位领先，单靠降速无法后置。请检查先攻、遇袭和兵书。',
   before,after:null
  }
 }
 const tierWin=goal==='ahead'?tierCmp>0:tierCmp<0
 if(tierWin){
  const best=findMinSpeed(),saveable=curSpeed-best.s
  const optimalNext=saveable>0?best.res.cand:null
  const mainLeft=sum((optimalNext?optimalNext[i].m[j]:h).p.slice(0,3))
  const after=saveable>0?best.res.u:before
  return {
   next:null,delta:0,saveable,optimalNext,mainLeft,reason:'tier_win',
   summary:goal==='ahead'?'已占先手档位，无需挪点。':'已占后手档位，无需挪点。',
   before,after
  }
 }
 if(paceMeets(before,targetBefore,goal)){
  const best=findMinSpeed(),saveable=curSpeed-best.s
  const optimalNext=saveable>0?best.res.cand:null
  const mainLeft=sum((optimalNext?optimalNext[i].m[j]:h).p.slice(0,3))
  const after=saveable>0?best.res.u:before
  return {
   next:null,delta:0,saveable,optimalNext,mainLeft,reason:'already_met',
   summary:goal==='ahead'
    ?'当前速度已超过目标 '+(before.v-targetBefore.v).toFixed(2)+'，无需挪点。'
    :'当前速度已慢于目标 '+(targetBefore.v-before.v).toFixed(2)+'，无需挪点。',
   before,after
  }
 }
 let ans=-1,bestRes=null
 if(goal==='ahead'){
  let lo=curSpeed+1,hi=total
  while(lo<=hi){
   const mid=(lo+hi)>>1,res=evalSpeed(mid)
   if(res.ok){ans=mid;bestRes=res;hi=mid-1}
   else lo=mid+1
  }
 }else{
  let lo=0,hi=curSpeed-1
  while(lo<=hi){
   const mid=(lo+hi)>>1,res=evalSpeed(mid)
   if(res.ok){ans=mid;bestRes=res;lo=mid+1}
   else hi=mid-1
  }
 }
 if(ans>=0&&bestRes){
  const next=bestRes.cand,m=next[i].m[j],delta=ans-curSpeed,mainLeft=sum(m.p.slice(0,3))
  const roundLabel=round===1?'首回合':'第 '+round+' 回合'
  let summary
  if(goal==='ahead'){
   const cost=attrs.slice(0,3).map((n,k)=>h.p[k]>m.p[k]?n+' −'+(h.p[k]-m.p[k]):'').filter(Boolean).join('，')
   summary=`${h.n} 速度加点 +${delta}${cost?'，'+cost:''}。${roundLabel}速度 ${before.v} → ${bestRes.u.v}，超过 ${targetHero.n} 的 ${bestRes.v.v}。`
  }else{
   const gain=attrs.slice(0,3).map((n,k)=>m.p[k]>h.p[k]?n+' +'+(m.p[k]-h.p[k]):'').filter(Boolean).join('，')
   summary=`${h.n} 速度加点 ${delta}${gain?'，'+gain:''}。${roundLabel}速度 ${before.v} → ${bestRes.u.v}，慢于 ${targetHero.n} 的 ${bestRes.v.v}。`
  }
  return {next,delta,saveable:0,optimalNext:null,mainLeft,reason:'solved',summary,before,after:bestRes.u}
 }
 return {
  next:null,delta:0,saveable:0,optimalNext:null,mainLeft:baseMain,reason:'impossible',
  summary:goal==='ahead'
   ?'把可用点数全给速度也无法稳定超过目标。可尝试先攻、速战或调整装备。'
   :'把速度点数降为 0 也无法慢于目标。可尝试遇袭或调整装备。',
  before,after:null
 }
}

function analyzeTempoStability(pair,a=0,b=3,opts={}){
 const N=Math.max(1,Math.floor(opts.N??200))
 const seed=(opts.seed??12345)>>>0
 const goal=opts.goal==='behind'?'behind':'ahead'
 const hits=Array(8).fill(0),valid=Array(8).fill(0),shiftRounds=[]
 let totalFlips=0
 for(let m=0;m<N;m++){
  const s=(seed+m*3791)>>>0
  const game=battle(pair,s,true)
  let prevMet=null,flips=0
  for(const frame of game.frames){
   const idxA=frame.order.findIndex(o=>o.id===a)
   const idxB=frame.order.findIndex(o=>o.id===b)
   if(idxA<0||idxB<0)continue
   const ri=frame.r-1
   valid[ri]++
   const met=goal==='behind'?idxA>idxB:idxA<idxB
   if(met)hits[ri]++
   if(prevMet!==null&&met!==prevMet){
    flips++
    if(m===0)shiftRounds.push(frame.r)
   }
   prevMet=met
  }
  totalFlips+=flips
 }
 const r4=x=>+x.toFixed(4)
 const roundRate=Array.from({length:8},(_,k)=>valid[k]?r4(hits[k]/valid[k]):0)
 const avgRange=(from,to)=>{
  let s=0,c=0
  for(let k=from;k<to;k++)if(valid[k]){s+=hits[k]/valid[k];c++}
  return c?r4(s/c):0
 }
 return {N,seed,goal,roundRate,early3Rate:avgRange(0,3),all8Rate:avgRange(0,8),meanFlips:r4(totalFlips/N),shiftRounds}
}
