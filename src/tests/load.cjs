const vm=require('vm'),fs=require('fs')
global.importScripts=(...a)=>a.forEach(f=>vm.runInThisContext(fs.readFileSync(f.split('?')[0],'utf8'),{filename:f}))
importScripts('worker.js')
