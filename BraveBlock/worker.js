'use strict'
const dnr=chrome.declarativeNetRequest
let pending=Promise.resolve()
function queue(action){
 const result=pending.then(action)
 pending=result.catch(()=>{})
 return result
}
async function clearRules(){
 await dnr.updateSessionRules({removeRuleIds:[1],addRules:[]})
 await chrome.storage.local.set({until:0})
 await chrome.alarms.clear('reset')
}
function validHost(value){
 return typeof value==='string'&&value.length<=253&&/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value)
}
async function change({clear,minutes,hosts}){
 if(clear)return clearRules()
 if(!Number.isInteger(minutes)||minutes<1||minutes>180||!Array.isArray(hosts)||!hosts.length||hosts.length>100||!hosts.every(validHost))throw Error('Enter full domain names and 1–180 minutes.')
 const until=Date.now()+minutes*60000
 const domains=[...new Set(hosts)]
 // Ensure an expiry exists before enabling a block, then fail open on a partial update.
 try{
  await chrome.alarms.create('reset',{when:until})
  await dnr.updateSessionRules({removeRuleIds:[1],addRules:[{id:1,priority:1,action:{type:'block'},condition:{requestDomains:domains,resourceTypes:['main_frame']}}]})
  await chrome.storage.local.set({hosts:domains,until})
 }catch(error){
  await clearRules()
  throw error
 }
}
async function reconcile(){
 const {until}=await chrome.storage.local.get('until')
 const rules=await dnr.getSessionRules()
 if(!rules.some(x=>x.id===1)||!Number.isFinite(until)||until<=Date.now())await clearRules()
 else await chrome.alarms.create('reset',{when:until})
}
chrome.runtime.onMessage.addListener((m,s,reply)=>{
 queue(()=>m.inspect?reconcile():change(m)).then(()=>reply({}),e=>reply({error:e.message}))
 return true
})
chrome.alarms.onAlarm.addListener(a=>{if(a.name==='reset')queue(reconcile)})
chrome.runtime.onStartup.addListener(()=>queue(clearRules))
