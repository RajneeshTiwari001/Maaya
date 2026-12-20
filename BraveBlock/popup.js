const $=s=>document.getElementById(s)
let expiry=0,busy=false
function refresh(){
 if(!expiry||busy)return
 const seconds=Math.ceil((expiry-Date.now())/1000)
 if(seconds<=0){
  expiry=0
  $('remaining').textContent=''
  $('status').textContent='Checking block status…'
  update({inspect:true},true)
  return
 }
 $('remaining').textContent=Math.floor(seconds/60)+'m '+String(seconds%60).padStart(2,'0')+'s remaining'
}
async function update(action,keepInput=false){
 if(busy)return
 busy=true
 const controls=['stop','start','minutes','domains'].map($)
 controls.forEach(el=>el.disabled=true)
 $('error').textContent=''
 try{
  const result=await chrome.runtime.sendMessage(action)
  if(!result||result.error)throw Error(result?.error||'No reply from the browser. Reopen this panel.')
  const {hosts=[],until=0}=await chrome.storage.local.get(['hosts','until'])
  if(!keepInput)$('domains').value=hosts.join('\n')
  expiry=until>Date.now()?until:0
  $('status').textContent=expiry?'Blocked until '+new Date(until).toLocaleTimeString():'No active blocks'
  $('remaining').textContent=''
 }catch(error){
  $('error').textContent=error.message
  if(!expiry)$('status').textContent='Block status unavailable'
 }finally{
  busy=false
  controls.forEach(el=>el.disabled=false)
  refresh()
 }
}
$('start').onclick=()=>update({minutes:Number($('minutes').value),hosts:$('domains').value.trim().toLowerCase().split(/\s+/)})
$('stop').onclick=()=>update({clear:true})
update({inspect:true})
setInterval(refresh,1000)
