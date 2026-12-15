const fs=require('fs'),vm=require('vm'),assert=require('assert')
const el={},get=id=>el[id]??={value:'',style:{},querySelector:()=>({}),querySelectorAll:()=>[],showModal(){this.open=true},close(){this.open=false},scrollIntoView(){}}
let page=fs.readFileSync('../template.html','utf8'),ctx=vm.createContext({console,assert,document:{body:{append(){}},getElementById:get},structuredClone,scrollTo(){},setTimeout,clearTimeout,localStorage:{getItem:()=>null,setItem(){}}}),call=s=>vm.runInContext(s,ctx)
for(let [,f] of page.matchAll(/<script src="([^"]+)/g))call(fs.readFileSync(f.split('?')[0],'utf8'))
call(`
ratingHelp();assert(box.innerHTML.includes("14,400"));poolDetail(2);assert(box.innerHTML.includes("吴骑"))
audit();auditList(1);auditList(2);auditList(3)
choose(0,1,0);selectItem(items.indexOf('横扫千军'));assert(box.innerHTML.includes('演练等级'));$('learnLv').value='8';trial(items.indexOf('横扫千军'))
`)
async function waitFor(expr){
 for(let i=0;i<600;i++){if(call(expr))return;await new Promise(r=>setTimeout(r,30))}
 throw Error(expr)
}
;(async()=>{
 await waitFor('!!report')
 call(`assert(report.rows.length===2);assert(resultView().includes('演练'));assert(hist.length===1);report=null;ts[0]=preset(7);render()`)
 await waitFor('!!rating')
 call(`assert.equal(rating.length,12);assert.equal(rating[0].N,100);assert.deepEqual(rating[0].w,simulate([preset(7),standardTeam(0)],100,BASE_SEED).w); assert(!analysisError);console.log('new rating',mean(rating,r=>r.score));ts[0]=preset(0);render();poolUse(3,true)`)
 await waitFor('!!report')
 call(`assert.deepEqual(report.w,DEFAULT_RATING[3].w);assert(Math.abs(report.score-DEFAULT_RATING[3].score)<1e-6);assert(resultView().includes('本次对阵分'));console.log("fallback and replay OK");let old=preset(0);old.m[2].sk[1]="急救·20";fixTeam(old);assert(old.migrated&&old.m[2].sk[1]==="婴城自守");assert(ruleError(old,'虎豹骑',old.m[0],1));assert(ruleError(old,'夺魂挟魄',old.m[1],1));assert.equal(probability('折冲御侮',.45,1),.25);console.log('migration, rules and training OK')`)
})()
