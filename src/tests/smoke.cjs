const fs=require('fs'),vm=require('vm'),assert=require('assert');
for (const page of ['index.html','offline.html']){
let el={},sim=[],call=s=>vm.runInContext(s,ctx),document={body:{append(){}},getElementById:id=>el[id]??={querySelector:()=>({}),showModal(){this.open=true},close(){this.open=false}},querySelectorAll:()=>sim};
let ctx=vm.createContext({document,structuredClone,console,assert})
for(let [,attr,code] of fs.readFileSync(page,'utf8').matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){
 if(attr.includes('text/plain')){document.getElementById('workerBody').textContent=code;continue}
 if(attr.includes('data-sim'))sim.push({textContent:code});
 call(code||fs.readFileSync(attr.split('"')[1].split('?')[0],'utf8'))
}
call(`assert(app.innerHTML.includes('开始推演'));assert(rating.length===12);assert(ratingView().includes('综合分'));assert(ratingView().includes('护主'));console.log(ratingView().slice(0,180));report=simulate(ts,100,12345);assert.equal(report.w.join(), '49,27,24');render();assert(app.innerHTML.includes('49.0%'));switchTab(1);assert($('results').innerHTML.includes('第 1 回合'));assert(library().includes('太尉盾'));console.log('pass',report.w,report.log.length)`)
if(sim.length){let ctx2={postMessage:({result})=>{if(result)assert.equal(result.w.join(),'49,27,24')}};vm.runInNewContext(call('bundledRunner')+"\nonmessage({data:{ts:[preset(0),preset(1)],N:100,seed:12345,mode:'对战'}})",ctx2);console.log('offline worker pass')}
}
