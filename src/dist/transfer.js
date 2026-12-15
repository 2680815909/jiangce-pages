// The public site never includes a player's local records. Only import user-selected JSON.
const jcBackup = () => ({format:'jiangce/5',teams:ts,saved,stock5:stock,observed5:samples})
let pendingMove=null
function exportProfile(){
 const url=URL.createObjectURL(new Blob([JSON.stringify(jcBackup())],{type:'application/json'}))
 const a=document.createElement('a')
 a.href=url;a.download='jiangce-profile-'+new Date().toISOString().slice(0,10)+'.json'
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
function transferMenu(){
 pendingMove=null
 modal('迁移本机数据','<p>先在原网址导出备份，再到新网址的「使用说明」中导入。无需登录，文件仅在本机读取。</p>'+
 '<div class="enemystrip">'+esc(lineup(ts[0]))+'<br>'+esc(lineup(ts[1]))+'<p>收藏 '+saved.length+' 队　武将 '+sizeOf(stock.h)+' 名　战法 '+sizeOf(stock.s)+' 项　战报 '+samples.length+' 批</p></div>'+
 '<p>备份包含当前两队、收藏、个人库和实战校准。自定义头像和推演历史留在原浏览器。请自行保管备份，勿放入公开仓库。</p>'+
 '<div class="row bankActions">'+btn('导出备份','exportProfile()','primary')+'<label class="border upload">导入备份<input type="file" accept="application/json,.json" onchange="openProfile(this.files[0])"></label></div>','','','help()')
}
function validateProfile(raw){
 const must=ok=>{if(!ok)throw new Error('备份格式不符')}
 const own=(obj,k)=>typeof k==='string'&&Object.prototype.hasOwnProperty.call(obj,k)
 const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
 const list=(a,n,f)=>Array.isArray(a)&&a.length===n&&a.every(f)
 const text=(s,max)=>typeof s==='string'&&s.length<=max
 const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)
 const a=JSON.parse(raw,(k,v)=>{must(!['__proto__','constructor','prototype'].includes(k));return v})
 must(a.format==='jiangce/5'&&Array.isArray(a.saved)&&a.saved.length<=1500&&list(a.teams,2,obj))
 for(let t of [...a.teams,...a.saved]){
  must(text(t.name,120)&&int(t.u,0,4)&&list(t.m,3,obj)&&['S1','S2','S3','PK'].includes(t.phase))
  must(int(t.morale,0,100)&&int(t.tech,0,40)&&int(t.buff,-50,50)&&int(t.building,0,100)&&advisers.includes(t.advisor))
  for(let h of t.m){
   must(own(ROSTER,h.n)&&camps.includes(h.f)&&int(h.lv,1,50)&&int(h.hp,1,20000)&&int(h.red,0,5)&&gear.includes(h.gear))
   must(list(h.p,4,n=>int(n,0,100))&&list(h.eq,4,n=>int(n,0,150))&&list(h.sl,3,n=>int(n,1,10)))
   must(list(h.ranks,5,n=>!n&&n===''||grades.includes(n))&&list(h.book,4,s=>text(s,30))&&bookOK(h.n,h.book,t.phase))
   must(list(h.sk,2,n=>text(n,40))&&list(h.custom,2,(z,i)=>z===null?(!h.sk[i]||own(TACTICS,h.sk[i])):(
    Array.isArray(z)&&(z.length===7||z.length===8&&!lyError(z))&&['主动','突击','指挥','被动','阵法','兵种'].includes(z[0])&&Number.isFinite(z[1])&&z[1]>=0&&z[1]<=1&&
    ['武','谋','辅','疗'].includes(z[2])&&Number.isFinite(z[3])&&z[3]>=0&&z[3]<=5&&int(z[4],1,3)&&typeof z[5]==='string'&&/^[\u4e00-\u9fff]{0,8}$/.test(z[5])&&int(z[6],0,1))))
  }
  if(t.field){
   let q=t.field
   must(int(q.id,1,chapters.length-1)&&(!q.alias||text(q.alias,20))&&(!q.attr||list(q.attr,4,v=>int(v,-150,150))))
   must(!q.s||Array.isArray(q.s)&&q.s.every(n=>own(ROSTER,n)))
   must(!q.camps||obj(q.camps)&&Object.entries(q.camps).every(([n,c])=>own(ROSTER,n)&&camps.includes(c)))
   must(!q.perks||Array.isArray(q.perks)&&q.perks.every(s=>own(traits,s)))
   must((q.pace==null||int(q.pace,-150,150))&&(q.begin==null||int(q.begin,1,8)))
   must(['atk','def','rate','rush','care'].every(k=>q[k]==null||int(q[k],-50,50))&&(q.rounds==null||int(q.rounds,1,8)))
  }
  if(t.oldBooks){
   const {phase,saved:b}=t.oldBooks
   must(['S1','S2','S3','PK'].includes(phase)&&obj(b)&&Object.entries(b).every(([n,v])=>own(ROSTER,n)&&list(v,4,s=>text(s,30))&&bookOK(n,v,phase)))
  }
  must(t.m.every(h=>stats(t,h).every(Number.isFinite)))
 }
 const b=a.stock5
 must(typeof b.on==='boolean'&&obj(b.h)&&obj(b.s)&&Object.entries(b.h).every(([k,x])=>own(ROSTER,k)&&int(x,0,5))&&Object.entries(b.s).every(([k,x])=>own(TACTICS,k)&&int(x,1,10)))
 must(Array.isArray(a.observed5)&&a.observed5.length<=2000&&a.observed5.every(r=>text(r.a,30)&&text(r.b,30)&&text(r.title,220)&&list(r.w,3,v=>int(v,0,100000))))
 return a
}
async function openProfile(file){
 if(!file)return
 if(file.size>8*1024*1024)return toast('备份超过 8 MB')
 try{
  const a=validateProfile(await file.text())
  pendingMove=a
  modal('核对备份','<h3>'+esc(lineup(a.teams[0]))+'</h3><p>将恢复当前两队、'+a.saved.length+' 支收藏、'+sizeOf(a.stock5.h)+' 名武将、'+sizeOf(a.stock5.s)+' 项战法和 '+a.observed5.length+' 批战报。</p><p class="warning">恢复会替换本机以上数据。建议先导出原有备份。</p>',btn('先导出原数据','exportProfile()','border')+ok('restoreProfile()','确认替换'),false,'transferMenu()')
 }catch{toast('未导入，请选择将策导出的有效 JSON 备份')}
}
function restoreProfile(){
 const a=pendingMove
 if(!a)return
 const previous=[]
 try{
  for(const key of ['teams','saved','stock5','observed5']){
   const name='jc2'+key
   previous.push([name,localStorage.getItem(name)])
   localStorage.setItem(name,JSON.stringify(a[key]))
  }
 }catch{
  try{for(const [k,v] of previous.reverse())if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch{}
  return toast('本地存储空间不足或不可用，无法恢复')
 }
 ts=a.teams;saved=a.saved;stock=a.stock5;samples=a.observed5;pendingMove=null
 page=0;report=null;smallSide=0;closeBox();render();toast('本机数据已恢复')
}
