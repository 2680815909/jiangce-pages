const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict')
const elements={},data={}
const el=id=>elements[id]??={value:'',style:{},append(){},querySelector:()=>({}),querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false},scrollIntoView(){}}
const context=vm.createContext({console,assert,structuredClone,scrollTo(){},setTimeout:()=>0,clearTimeout(){},document:{body:{append(){}},getElementById:el},localStorage:{getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v}})
for(const [,f] of fs.readFileSync('../template.html','utf8').matchAll(/<script src="([^"]+)/g))vm.runInContext(fs.readFileSync(f,'utf8'),context)
vm.runInContext(`
help();assert(box.innerHTML.includes('迁移本机数据'));transferMenu();assert(box.innerHTML.includes('导出备份'))
saved=formations.map((_,i)=>preset(i)).concat(META_TEAMS.map((_,i)=>standardTeam(i)))
stock={h:{赵云:5},s:{横扫千军:10},on:true}
samples=[currentSample([8,2,3])]
let before=JSON.stringify(jcBackup())
pendingMove=validateProfile(before)
saved=[];stock={h:{},s:{},on:false};samples=[]
restoreProfile()
assert.equal(JSON.stringify(jcBackup()),before)
for(let i=1;i<chapters.length;i++){
 let pair=copy(ts)
 pair.forEach(t=>attachField(t,{id:i,attr:[1,2,3,4],rate:10,rounds:3}))
 validateProfile(JSON.stringify({...jcBackup(),teams:pair}))
}
let bad=copy(jcBackup());bad.teams[1].m[0].n='unknown'
assert.throws(()=>validateProfile(JSON.stringify(bad)))
assert.throws(()=>validateProfile('{}'))
console.log('migration, profile round trip and malformed data checks passed')
`,context)
