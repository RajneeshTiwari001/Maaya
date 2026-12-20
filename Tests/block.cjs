const fs=require('node:fs'),assert=require('node:assert/strict')
let rules=[],alarm,storage={},fail=false,dispatch,reset,startup
const chrome={
 declarativeNetRequest:{getSessionRules:async()=>rules,updateSessionRules:async x=>{rules=x.addRules}},
 alarms:{create:async(_,x)=>alarm=x.when,clear:async()=>alarm=null,onAlarm:{addListener(f){reset=f}}},
 storage:{local:{get:async()=>storage,set:async x=>{if(fail&&x.until)throw Error('save failed');Object.assign(storage,x)}}},
 runtime:{onMessage:{addListener(f){dispatch=f}},onStartup:{addListener(f){startup=f}}}}
global.chrome=chrome
require('../BraveBlock/worker.js')
function send(data){return new Promise(resolve=>dispatch(data,{},resolve))}
;(async()=>{
 const input={hosts:['example.com','example.com'],minutes:10}
 for(const hosts of [['*.com'],['bad-.com'],[],['https://example.com'],['localhost'],['a..com']])assert.ok((await send({...input,hosts})).error)
 assert.ok((await send({...input,minutes:0})).error)
 await send(input)
 assert.deepEqual(rules[0].condition.requestDomains,['example.com'])
 assert.deepEqual(rules[0].condition.resourceTypes,['main_frame'])
 assert.equal(rules[0].action.type,'block')
 assert.ok(alarm>Date.now())
 reset({name:'reset'})
 await send({inspect:true})
 assert.equal(rules.length,1)
 storage.until=1
 reset({name:'reset'})
 await new Promise(r=>setImmediate(r))
 assert.deepEqual(rules,[])
 fail=true
 assert.ok((await send(input)).error)
 assert.equal(rules.length,0)
 assert.equal(alarm,null)
 fail=false
 await Promise.all([send(input),send({clear:true})])
 assert.equal(rules.length,0)
 await send(input);startup()
 await new Promise(r=>setImmediate(r))
 assert.equal(storage.until,0)
 assert.deepEqual(rules,[])
 console.log('Simulated extension expiry, race, invalid hosts, fail-open and restart passed')
})()
