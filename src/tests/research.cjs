const fs=require('fs'),vm=require('vm'),assert=require('assert')
const elements={},store={}
const el=id=>elements[id]??={value:'',append(){},style:{},querySelector:()=>({}),querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false},scrollIntoView(){}}
const ctx=vm.createContext({console,assert,structuredClone,scrollTo(){},setTimeout,clearTimeout,document:{body:{append(){}},getElementById:el},localStorage:{getItem:k=>store[k],setItem:(k,v)=>store[k]=v}})
const run=s=>vm.runInContext(s,ctx)
for(let [,f] of fs.readFileSync('../template.html','utf8').matchAll(/<script src="([^"]+)/g))run(fs.readFileSync(f,'utf8'))
run(`
assert(app.innerHTML.includes('克制矩阵'))
inventory();addCurrent();assert.equal(sizeOf(bag.h),3);assert.equal(sizeOf(bag.s),6)
searchDialog();matrixDialog();calibrate()
for(let id=0;id<chapters.length;id++){
 $('owner0').selectedOptions=$('owner1').selectedOptions=[{text:'未启用'}]
 fieldDialog(id)
 let t=attachField(preset(7),{id})
 let r=simulate([t,preset(1)],5,BASE_SEED)
 assert(Number.isFinite(r.score))
 if(id===1)assert(!t.m[0].book[0])
 attachField(t,null);assert.deepEqual(t,preset(7))
}
let peach=attachField(preset(7),{id:29,owner:'张飞',perks:['万军取将','义薄云天']})
let z=simulate([peach,preset(0)],100,BASE_SEED)
assert.equal(z.m[2].sk[0].name,'万军取将')
assert.equal(z.m[2].sk[3].use,0);assert(z.m[2].sk[0].dmg>100)
let bow=preset(1),zz=simulate([bow,preset(0)],100,BASE_SEED)
attachField(bow,{id:30,star:true})
let rq=simulate([bow,preset(0)],100,BASE_SEED);assert.notEqual(zz.score,rq.score)
console.log('龙舆争衡 陆逊',zz.score,rq.score)
let aa=attachField(preset(6),{id:29,owner:'姜维',perks:['易帜更弦','勤学苦练']})
assert.equal(fieldCamp(aa,aa.m[0]),'魏')
assert.equal(apt(aa,aa.m[0]),'S')
let vals=stats(aa,aa.m[0]);assert.equal(vals[0],vals[2])
let s=choosePlans(0);assert.equal(s.length,24);assert(s.every(p=>!teamIssues(p[0]).length))
let rows=s.map((pair,i)=>({pair,...simulate(pair,10,BASE_SEED,false)})).sort((a,b)=>b.score-a.score)
let sel3=combineRows(rows,{slots:3,pin:true});assert.equal(sel3.length,3)
let ns=sel3.flatMap(i=>rows[i].pair[0].m.flatMap(h=>[h.n,...h.sk]));assert.equal(new Set(ns).size,27)
console.log('共存',sel3.map(i=>rows[i].pair[0].name))
report={mode:'多队共存',rows,N:10,plan:{slots:3,pin:true}};assert(resultView().includes('收藏整组'))
assert(choosePlans(1,[0,1]).every(p=>p[0].m[0].n==='诸葛亮'&&p[0].m[1].n==='赵云'))
stock=copy(bag);stock.on=true;stock.h.赵云=4;stock.s.破阵摧坚=7
let plans=choosePlans(0)
assert(plans.every(p=>p[0].m.every(h=>stock.h[h.n]===h.red&&h.sk.every((n,j)=>stock.s[n]===h.sl[j+1]))))
assert(plans.length);stock.on=false
let opts3=matrixPool().slice(0,3).map((t,i)=>({...t,matrixId:i}))
let rr=[[0,1],[0,2],[1,2]].map(v=>{let pair=v.map(i=>opts3[i]);return {pair,...simulate(pair,10,BASE_SEED,false)}})
report={rows:rr,N:10,mode:'克制矩阵'};assert.equal((resultView().match(/matrixDetail/g)||[]).length,6);matrixDetail(0,true)
report={mode:'对战',...simulate(ts,100,BASE_SEED)}
assert.throws(()=>csvRows('x'));let old=report.score
addSamples(csvRows('胜,平,负\\n9,1,0'));assert.equal(sum(observed(ts)),10)
assert.equal(observed([...ts].reverse())[2],9)
assert(adjusted(report,ts).score>old);assert.equal(report.score,old)
let alt=copy(ts);alt[0].m[0].red=1;assert.equal(sum(observed(alt)),0)
dropSample(0);assert.equal(sum(observed(ts)),0)
console.log('chapter / inventory / matrix / recommendation / calibration passed')
`)
