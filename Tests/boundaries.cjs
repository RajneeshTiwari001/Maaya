const fs=require('node:fs'),assert=require('node:assert/strict')
eval(fs.readFileSync(__dirname+'/../Web/engine.js','utf8')+'\n'+`
now=at('2027-03-01')
let seed=1234
function random(n){seed=(1664525*seed+1013904223)>>>0;return seed%n}
for(let test=0;test<300;test++){
 const base=at('2026-01-01')+random(60)*60000,rows=[],used=new Set()
 for(let id=1;id<=100;id++){
   const start=random(400),end=start+random(50)
   rows.push([id,'com.microsoft.VSCode','Code',base+start*1000,base+end*1000])
   for(let s=Math.max(start,40);s<Math.min(350,end);s++)used.add(s)
 }
 let result=stats(base+40000,base+350000,rows)
 assert.equal(result.total,used.size)
 assert.equal(result.hours.reduce((a,b)=>a+b,0),used.size)
 assert.equal(result.segments.reduce((a,b)=>a+(b.e-b.s)/1000,0),used.size)
}
for(let date of ['2026-03-08','2026-11-01','2026-12-31']){
 const start=at(date),end=add(start,1),total=(end-start)/1000
 const rows=[[1,'com.microsoft.VSCode','Code',start,end]]
 const s=stats(start,end,rows)
 assert.equal(s.total,total)
 assert.equal(s.hours.reduce((a,b)=>a+b,0),total)
 assert.equal(Object.keys(s.days).length,1)
}
console.log('300 randomized overlap cases and three date boundaries passed in '+process.env.TZ)
`)
