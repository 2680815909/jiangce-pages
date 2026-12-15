const disciplines=['作战','虚实','军形','九变','始计','用间']
const noBook=()=>['','','','']
function bookCount(n,phase='PK'){
 const star=HERO_META[n].star
 return phase==='S1'||star<4?0:phase==='S2'||star===4?2:3
}
function permitted(n,phase='PK'){
 let r=BOOK_POOL[n]||{}
 return Object.fromEntries(Object.entries(r).filter(([k])=>bookCount(n,phase)&&(phase==='PK'||!['始计','用间'].includes(k))))
}
function bookOK(n,b,phase='PK'){
 if(!b?.[0])return !!b&&b.every(x=>!x)
 let z=permitted(n,phase)[b[0]],count=bookCount(n,phase)
 return !!z&&z[0].includes(b[1])&&(!b[2]||z[1].includes(b[2]))&&(!b[3]||count===3&&b[2]!==b[3]&&z[1].includes(b[3])&&!!b[2])
}
function bestBook(n,phase='PK'){
 let b=BOOK_EXAMPLE[n]?.[0]
 if(!b)return noBook()
 let a=b.slice();if(bookCount(n,phase)<3)a[3]=''
 return bookOK(n,a,phase)?a:noBook()
}
function fixTeam(t){
 t.phase=t.phase||'PK'
 for(let h of t.m){
  for(let k=0;k<2;k++)if(!h.custom[k]&&DEMO[h.sk[k]]){
    let next=DEMO[h.sk[k]]
    h.sk[k]=t.m.some(q=>q.sk.includes(next))?'':next
    t.migrated=true
  }
  if(!Array.isArray(h.ranks))h.ranks=Array(5).fill('')
  if(h.apt){h.ranks[t.u]=h.apt;delete h.apt}
  if(!bookOK(h.n,h.book,t.phase)){
    let reduced=h.book?.slice(0,3).concat('')
    h.book=bookOK(h.n,reduced,t.phase)?reduced:noBook()
  }
  if(t.phase==='S1')h.book=noBook()
 }
 return t
}
function aptitude(t,h,u=t.u){return fieldApt(t,h,u,h.ranks?.[u]||ROSTER[h.n][6][u])}
function frozenStats(t,h){return stats(t,h).map(n=>n.toFixed(1)).join(' / ')}

