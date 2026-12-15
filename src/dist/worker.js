importScripts('roster.js?v=3','innate.js?v=3','tactics.js?v=3','books.js?v=3','catalog.js?v=3','foundation.js?v=3','rules.js?v=3','seasons.js','model.js?v=3','battle.js?v=3')
onmessage=e=>{
 const {ts,N,seed,mode,options}=e.data
 let progress=p=>postMessage({p}),result
 if(mode==='对战')result=simulate(ts,N,seed,true,progress)
 else{
  let rows=[]
  for(let [i,pair] of options.entries()){
   let r=simulate(pair,N,seed,false,p=>progress((i+p)/options.length))
   rows.push({pair,...r});progress((i+1)/options.length)
  }
  result={rows:rows.sort((a,b)=>b.score-a.score),N,seed}
 }
 postMessage({result})
}
