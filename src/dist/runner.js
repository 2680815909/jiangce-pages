function makeRunner(){
 let url=null,w=null,cancel=false,started=false,current
 const api={
  terminate(){cancel=true;w?.terminate();if(url)URL.revokeObjectURL(url)},
  postMessage(data){
   current=data; if(w&&!started){w.postMessage(data);return}
   if(started){w=null;started=false;if(url)URL.revokeObjectURL(url);url=null}
   function fallback(){
    if(started||cancel)return
    started=true;w?.terminate()
    const {ts,N,seed,options,mode}=current
    let rows=[],i=0,partial=null,offset=0
    function tick(){
     if(cancel)return
     try{
      {
       const multi=mode!=='对战',pair=multi?options[i]:ts
       const count=Math.min(N-offset,50),r=simulate(pair,count,(seed+offset*2654435761)>>>0,!multi&&!offset,null,true)
       if(!partial)partial=r
       else{
        const blend=(a,b)=>(a*offset+b*count)/(offset+count)
        for(const key of ['control','early','turns'])partial[key]=partial[key].map((v,i)=>blend(v,r[key][i]));partial.rounds=blend(partial.rounds,r.rounds)
        r.w.forEach((v,j)=>partial.w[j]+=v)
        for(let j=0;j<2;j++){partial.loss[j]=blend(partial.loss[j],r.loss[j]);partial.dist[j].push(...r.dist[j])}
        r.m.forEach((x,j)=>{let m=partial.m[j];for(let k of ['hp','hurt','dead'])m[k]=blend(m[k],x[k]);x.sk.forEach((s,l)=>{let z=m.sk[l];for(let k of ['use','dmg','heal'])z[k]=blend(z[k],s[k])})})
       }
       offset+=count
       if(offset===N){
        partial.N=N;partial.score=scoreOf(partial,pair);partial.dist=percentiles(partial.dist,N)
        if(!multi){api.onmessage({data:{result:partial}});return}
        rows.push({pair,...partial});i++;partial=null;offset=0
        if(i===options.length){api.onmessage({data:{result:{rows:rows.sort((a,b)=>b.score-a.score),N,seed}}});return}
       }
       api.onmessage({data:{p:multi?(i+offset/N)/options.length:offset/N}})
      }
      setTimeout(tick,1)
     }catch(e){api.onerror(e)}
    }
    setTimeout(tick,1)
   }
   try{
    if(typeof bundledRunner==='string')url=URL.createObjectURL(new Blob([bundledRunner],{type:'text/javascript'}))
    w=new Worker(url||'worker.js?v=3')
    w.onmessage=e=>{if(!started&&!cancel)api.onmessage(e)}
    w.onerror=e=>{e.preventDefault();fallback()}
    w.postMessage(data)
   }catch{fallback()}
  }
 }
 return api
}
