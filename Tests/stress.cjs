const fs=require('node:fs'),assert=require('node:assert/strict')
eval(fs.readFileSync(__dirname+'/../Web/engine.js','utf8')+'\n'+`
now=at('2026-12-20')
let base=now-100000*30000
events=Array.from({length:100000},(_,i)=>[i+1,'com.microsoft.VSCode','Code',base+i*30000,base+(i+1)*30000])
console.time('100k segments')
let s=stats(base,now)
console.timeEnd('100k segments')
assert.equal(s.total,3000000)
assert.equal(s.longest,3000000)
assert.equal(s.segments.length,1)
let batch=events
events=[]
for(let i=0;i<batch.length;i+=2000)ingest(batch.slice(i,i+2000))
ingest(batch)
assert.equal(receivedThrough,100000)
assert.ok(events.length<=40)
assert.equal(stats(base,now).total,3000000)
const size=events.length
ingest([[100001,'other','Other',now,now+30000],[100002,'other','Other',now+31000,now+40000]])
assert.equal(events.length,size+2)
console.log('100k continuous checkpoints retained as '+size+' daily spans, replay and gap passed')
`)
