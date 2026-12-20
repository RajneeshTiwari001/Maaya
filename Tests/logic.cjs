const fs=require('node:fs'),assert=require('node:assert/strict')
const file=fs.readFileSync(__dirname+'/../Web/engine.js','utf8')
eval(file+'\n'+String.raw`
now=at('2026-12-20')+3600000
let z=midnight(now)
events=[[1,'com.microsoft.VSCode','Code',z-1000,z+3000],[2,'com.microsoft.VSCode','Code',z+2000,z+5000],[3,selfID,'Maaya',z+5000,z+8000],[4,'site:youtube.com / Shorts','Shorts',z+8000,z+11000],[5,'com.microsoft.VSCode','Code',z+11000,z+19000],[6,idleID,'Idle',z+19000,z+26000],[7,'other','other',z+26000,z+30000]]
let s=stats(z,now)
assert.equal(s.total,20)
assert.equal(s.totals.Productive,13)
assert.equal(s.totals.Idle,7)
assert.equal(s.totals.Unknown,4)
assert.equal(s.longest,8)
assert.equal(s.recovery,3)
assert.equal(s.score,65) // 13 productive seconds of 20 active
assert.equal(stats(z,now,[]).score,null)
assert.equal(stats(z-10000,z).total,1)
assert.equal(classify('site:youtube.com'),'Unknown')
assert.equal(classify('site:fakeleetcode.com'),'Unknown')
p.rules.other='Productive'
assert.equal(stats(z,now).totals.Productive,17)
assert.equal(day(range(z,'Week')[0]),'2026-12-14')
assert.equal(day(range(z,'Month')[1]),'2027-01-01')
assert.equal(day(range(z,'Year',-1)[0]),'2025-01-01')
let g={date:'2026-01-31',repeat:'Monthly',done:[]}
assert.ok(due(g,at('2026-02-28')))
g.repeat='Once';assert.ok(due(g,now))
g.done=['2026-12-19'];assert.ok(!due(g,now))
g.repeat='Habit';assert.equal(streak(g),1)
assert.ok(csv([['=HYPERLINK()']]).includes("'="))
assert.equal(stats(z,now,[[1,'test','Test',z,now+1000]]).total,3600)
console.log('21 engine assertions passed')
`)
