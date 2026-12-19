'use strict'
const $=id=>document.getElementById(id)
const paths={
 today:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',
 chat:'M20 15a4 4 0 0 1-4 4H9l-6 3V7a4 4 0 0 1 4-4h9a4 4 0 0 1 4 4Z M8 9h8M8 13h5',
 plan:'M9 5h12M9 12h12M9 19h12M2 5l1.5 1.5L6 3M2 12l1.5 1.5L6 10M2 19l1.5 1.5L6 17',
 insights:'M4 20V10m6 10V4m6 16v-7m5 7V7',
 memory:'M12 3v17M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v15H4zM8 8h.1M8 12h.1',
 accounts:'M10 13a5 5 0 0 0 7.5.5l3-3A5 5 0 0 0 13 3l-1.5 1.5M14 11a5 5 0 0 0-7.5-.5l-3 3A5 5 0 0 0 11 21l1.5-1.5',
 settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10 M7 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M13 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 inbox:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',
 star:'m10 3 2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-6-2.5 6-2.5Z M19 2v6m-3-3h6',
 play:'M6 3v18l14-9Z',pause:'M7 5v14M17 5v14',stop:'M5 5h14v14H5Z',
 edit:'m15 5 4 4m-16 12 5-1L21 7a2 2 0 0 0-4-4L4 16Z',
 timer:'M21 13a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 8v5l3 2M9 1h6',
 fun:'M3 5h18v14H3Z M10 9v6l5-3Z',
 recording:'M3 6h12v12H3ZM15 10l6-4v12l-6-4',
 next:'M9 6l6 6-6 6',arrow:'M5 12h14m-6-6 6 6-6 6',send:'M12 20V4m-7 7 7-7 7 7',
 plus:'M12 5v14M5 12h14',out:'M6 18 18 6M7 6h11v11',
 code:'m7 6-6 6 6 6M17 6l6 6-6 6M14 3l-4 18',
 job:'M3 7h18v13H3zM8 7V4h8v3M3 12h18M12 12v3',
 check:'m5 12 4 4L19 6',delete:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 close:'M6 6l12 12M6 18 18 6',refresh:'M20 4v6h-6M4 20v-6h6M5 8a8 8 0 0 1 15 2M4 14a8 8 0 0 0 15 2',
 copy:'M8 8h12v13H8ZM4 15V3h11',shield:'M12 2 4 5v7q0 6 8 10 8-4 8-10V5ZM9 12l2 2 4-4',
 download:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',focus:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.01'
}
const ic=k=>k?'<svg aria-hidden="true" class="ic" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>':''
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
function btn(a,label,icon='',cl='secondary',v='',k='',disabled=false){
 return '<button type="button" class="'+cl+'" data-a="'+a+'" data-v="'+esc(v)+'" data-k="'+esc(k)+'" '+(disabled?'disabled ':'')+'aria-label="'+esc(label)+'" title="'+esc(label)+'">'+ic(icon)+(cl.includes('icon')?'':esc(label))+'</button>'
}
const tile=(icon,c='')=>'<span class="tile '+c+'">'+ic(icon)+'</span>'
const tag=x=>'<span class="tag">'+esc(x)+'</span>'
const duration=n=>n>=3600?Math.floor(n/3600)+'h '+Math.floor(n%3600/60)+'m':n>0&&n<60?'<1m':Math.floor(n/60)+'m'
const shortDate=d=>d.toLocaleDateString('en-IN',{day:'numeric',month:'short',weekday:'short'})
paths.studio='M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM17 14v7m-3.5-3.5h7'
const labels={studio:'Studio',today:'Today',chat:'Ask Maaya',plan:'Planner',insights:'Insights',accounts:'Accounts',memory:'Memory',inbox:'Inbox',settings:'Settings'}
const src={
 GitHub:['code','Public bio, repositories and followers.','',''],
 LinkedIn:['job','Public headline and preview when available.','','blue'],
 YouTube:['fun','Recent public video titles.','','amber'],
 LeetCode:['code','Solved totals, rank and recent accepted entries.','','amber'],
 GeeksforGeeks:['code','Public coding score and solves if verifiable.','','mint']
}
const starters=['JavaScript event bubbling ka ek hint do','Suggest 3 YouTube Shorts ideas for my channel','Draft a LinkedIn post about how I debug a JavaScript issue','next step']
let state,view='today',draft='',toastID,modalData,previous='',orb
const bridge=window.webkit?.messageHandlers?.desktop
function send(action,value='',key='',due=0){
 if(bridge)bridge.postMessage({action,value:String(value),key:String(key),due})
 else toast('Open the installed Mac app to use this control.')
}
function toast(text){
 clearTimeout(toastID);$('toast').textContent=text
 toastID=setTimeout(()=>$('toast').textContent='',4000)
}
function nav(k){
 return '<button type="button" class="nav" title="'+labels[k]+'" aria-label="'+labels[k]+'" data-a="go" data-v="'+k+'" '+(k===view?'aria-current="page"':'')+'>'+ic(k)+labels[k]+(k==='inbox'&&state.inbox.length?'<span class="right">'+tag(state.inbox.length)+'</span>':'')+'</button>'
}
function title(h,p='',extra=''){return '<div class="title"><div><h2>'+esc(h)+'</h2>'+(p?'<p>'+esc(p)+'</p>':'')+'</div>'+extra+'</div>'}
const panel=(html,c='')=>'<section class="panel '+c+'">'+html+'</section>'
function stat(icon,name,value,c,tab){
 return '<button class="panel stat" data-a="go" data-v="'+tab+'">'+tile(icon,c)+'<span><small>'+name+'</small><b>'+esc(value)+'</b></span>'+ic('out')+'</button>'
}
function stats(){
 const s=state,seen=s.focus+s.fun>0,empty=s.tracking?'No data':'Off'
 return '<div class="stats">'+stat('timer','Focus time',seen?duration(s.focus):empty,'','insights')+stat('fun','Entertainment',seen?duration(s.fun):empty,'amber','insights')+stat('recording','Recorded',s.files?duration(s.recording):'Off','mint','insights')+'</div>'
}
function row(icon,label,a,v='',color='',arrow='next'){
 return '<button class="quick" data-a="'+a+'" data-v="'+esc(v)+'">'+tile(icon,color)+esc(label)+ic(arrow)+'</button>'
}
function taskRow(t,short=false){
 return '<div class="task '+(t.done?'done':'')+'"><button aria-label="'+(t.done?'Reopen':'Complete')+' task" class="check" data-a="complete" data-k="'+esc(t.id)+'">'+(t.done?ic('check'):'')+'</button><div class="grow">'+esc(t.title)+(t.due&&!t.done?'<small>'+esc(new Date(t.due*1000).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'}))+'</small>':'')+'</div>'+btn('taskForm','Edit task','edit','compact icon','',t.id)+(short?'':btn('remove','Delete task','delete','compact icon','deleteTask',t.id))+'</div>'
}
function nextCard(){
 const [h,p]=state.next
 return '<div class="recommend"><div class="cap">Suggested practice</div><h3>'+esc(h)+'</h3><p>'+esc(p)+'</p>'+btn('addNext','Add to plan','plus','secondary compact')+'</div>'
}
function home(){
 const s=state,now=new Date().getHours(),time=now<5?'Up late':now<12?'Good morning':now<17?'Good afternoon':'Good evening'
 const pending=s.tasks.filter(t=>!t.done),due=s.tasks.filter(t=>t.done&&t.reviewAt>0&&t.reviewAt*1000<=Date.now())
 const focus=s.timer?'<button class="primary" data-a="timer" data-v="0">'+ic('stop')+'<span class="timer"></span> · End</button>':btn('timer','Start focus · 25 min','play','primary','25','',s.paused)
 const hero='<section class="hero"><canvas id="art" width="1000" height="510" aria-hidden="true"></canvas><div class="cap">'+ic('focus')+' Daily focus</div><h1>'+time+'<span>.</span></h1><button class="goal" data-a="goalForm" title="Edit daily goal"><span>'+esc(s.goal||'Set your main goal for today')+'</span>'+ic('edit')+'</button><div class="row">'+focus+btn('checkpoint','Save progress','memory','secondary')+'</div></section>'
 const plan=panel(title('My plan','',btn('taskForm','Add task','plus','link'))+(pending.length?pending.slice(0,3).map(t=>taskRow(t,true)).join('')+btn('go','All tasks ('+s.tasks.length+')','arrow','link','plan'):nextCard()))
 const quick=panel(title('Quick actions')+row('code','Code session · 25 min','routine','code','','out')+row('star','Review my code','section','code','blue')+row('recording','YouTube insights','section','creator','amber')+row('job','Track internships','section','career','mint'))
 return hero+checkpointCard()+(due.length?'<div class="notice row">Revision due · '+esc(due[0].title)+btn('go','Review','arrow','link right','plan')+'</div>':'')+stats()+'<div class="columns">'+plan+quick+'</div>'
}
function reviewRow(t){
 const next=t.reviewAt?new Date(t.reviewAt*1000):null
 const due=next&&next<=new Date()
 return '<div class="entry">'+taskRow(t)+'<div class="row wrap"><small class="grow">'+(due?'Revision due':next?'Next review · '+shortDate(next):'Revise this topic?')+'</small>'+btn('practice','Again · 1d','','compact secondary','again',t.id)+btn('practice','Got it · '+([3,7,14,30,30][t.level||0])+'d','','compact secondary','good',t.id)+(next?btn('practice','Stop reviews','close','icon compact','stop',t.id):'')+'</div></div>'
}
function planner(){
 const open=state.tasks.filter(t=>!t.done),done=state.tasks.filter(t=>t.done)
 const extra=state.timer?'<span class="timer tag"></span>'+btn('timer','End timer','stop','secondary','0'):'<select aria-label="Session length" id="length">'+[15,25,45,60].map(n=>'<option value="'+n+'" '+(n===25?'selected':'')+'>'+n+' min</option>').join('')+'</select>'+btn('start','Start','play','primary','','',state.paused)
 return panel('<div class="row wrap"><div class="grow"><div class="cap">Focus goal</div><h2>'+esc(state.goal||'Choose one priority')+'</h2></div>'+btn('goalForm','Edit goal','edit','icon')+extra+'</div>')+
 panel(title('Open tasks · '+open.length,'Reminders run while Maaya is open. Missed reminders return on resume.',btn('taskForm','Add task','plus','primary'))+(open.map(t=>taskRow(t)).join('')||'<p>Your plan is clear.</p>'))+
 (!open.find(t=>t.title===state.next[0])?nextCard():'')+
 (done.length?panel(title('Completed · '+done.length,'Use Again or Got it to schedule spaced practice. Reopen to work on the original task.')+done.slice().reverse().sort((a,b)=>(a.reviewAt||Infinity)-(b.reviewAt||Infinity)).map(reviewRow).join('')):'')
}
function insights(){
 const s=state,max=Math.max(1,...s.week.map(d=>d.seconds))
 const chart='<div class="chart">'+s.week.map(d=>{
  const val=d.seconds,day=new Date(...d.date.split('-').map((n,i)=>Number(n)-(i===1?1:0)))
  return '<div><small>'+esc(val<0?'—':duration(val))+'</small><div class="track"><i data-level="'+(val>0?Math.max(3,val/max*100):0)+'"></i></div><small>'+day.toLocaleDateString('en',{weekday:'short'})+'</small></div>'
 }).join('')+'</div>'
 return stats()+panel(title('Focus pattern',s.pattern||'Shown after 3 tracked days and 30 minutes in a recurring hour. Local estimates only.',btn('forget','Clear hourly history','delete','icon','hours')))+(s.tip?panel('<div class="cap">Personal insight</div><p>'+esc(s.tip)+'</p>'):'')+panel(title('Focus over seven days','Local screen estimates. A dash means there was no measurement.',btn('go','Tracking settings','settings','link','settings'))+chart)+
 panel(title('Daily review',shortDate(new Date()),btn('export','Export','download'))+'<div class="pre">'+esc(s.review)+'</div><div class="line"></div><p>Creator work is included in focus time. Its estimate today is '+esc(duration(s.creator))+'. Saved recordings are tracked separately.</p><p>'+esc(s.files?s.count+' saved files · '+s.unreadable+' unreadable'+(s.growing?' · Recording may be in progress':''):'Recording checks are off.')+'</p>')+
 panel(title('Last screen check')+'<p>'+esc(s.paused?'Paused':!s.tracking?'Disabled':!s.access?'Permission needed':s.category)+'</p>')
}
function chatView(){
 const s=state
 const bubbles=s.chat.map((m,i)=>m.role==='user'?'<div class="bubble me">'+esc(m.text)+'</div>':'<div class="row">'+tile('star')+'<div class="bubble ai">'+esc(m.text)+(m.sources?'<details class="sources"><summary>Context used</summary>'+esc(m.sources)+'</details>':'')+'</div><div class="stack tight">'+btn('copyChat','Copy response','copy','icon compact',i)+btn('pin','Remember part of reply','memory','icon compact',i)+'</div>'+'</div>').join('')
 return '<div class="chatlog stack">'+title('Ask Maaya',s.model+' · '+s.health+' · Replies can be wrong.',btn('remove','Clear chat','delete','secondary','clear'))+
 (bubbles||panel('<h2>What are you working on?</h2><p>Ask in Hinglish or English, paste your code or try a local command.</p><div class="line"></div>'+row('memory','Where did I stop?','ask','where was I?')+row('code','Explore event bubbling','draft',starters[0])+row('recording','Draft Shorts ideas','draft',starters[1])+row('job','Draft a LinkedIn post','draft',starters[2])+row('plan','Add a reminder','draft','Remind me in 30 min to revise event bubbling')+row('focus','Pick my next step','ask','next step')+row('today','Explain the last screen estimate','ask','screen check')+row('insights','Read my LeetCode stats','ask','LC stats')))+
 (s.busy?'<p role="status">'+esc(s.status)+'</p>':'')+
 (s.lc&&!s.busy?'<div class="row">'+btn('lc',s.lcSwitch,'refresh','secondary','toggle')+btn('lc','Refresh','refresh','secondary','refresh')+btn('lcOpen','Open profile','out')+'</div>':'')+'</div>'
}
function accounts(){
 return '<p>Add your usernames with the pencil icons. Public lookups run on request. Add a local snapshot for context you can’t get from a public page. No sign-in cookies or background sync.</p><div class="columns even">'+Object.keys(src).map(k=>{
 const [icon,info,,color]=src[k]
 return panel('<div class="row">'+tile(icon,color)+'<div class="grow"><h2>'+k+'</h2><small>'+(state.handles[k]?'@'+esc(state.handles[k]):'Add username')+'</small></div>'+btn('handleForm','Edit username','edit','icon','',k)+'</div><p>'+info+'</p><div class="tools">'+btn('lookup','Check','refresh','secondary','',k,!state.handles[k]||state.paused||state.busy)+btn('visit','Open','out','link','',k,!state.handles[k])+btn('snapshotForm',state.snapshots[k]?'Edit snapshot':'Add snapshot','','link','',k)+'</div>','account')
 }).join('')+panel(title('Developer shortcuts')+row('code','Open VS Code','launch','code','','out')+row('accounts','Open GitHub','launch','github','blue','out'))+'</div>'
}
function toggle(a,k,h,desc){
 return '<div class="switchline"><div class="grow"><h3>'+h+'</h3><p>'+esc(desc)+'</p></div><button class="switch" role="switch" aria-label="'+h+'" aria-checked="'+!!state[k]+'" data-a="'+a+'"></button></div>'
}
function memory(){
 return checkpointList()+preferencePanel()+panel(toggle('context','context','Personalize replies','Use my background, relevant notes and matching account snapshots with local AI. Switching clears chat.'))+
 panel(title('About me','Editable context on this Mac.',btn('personaForm','Edit','edit'))+'<p class="pre">'+esc(state.persona||'No background saved.')+'</p>')+
 panel(title('Saved notes · '+state.notes.length+'/30','Try “yaad rakho: Revise Java arrays on Sunday” in chat.',btn('noteForm','Add note','plus','primary'))+state.notes.map((n,i)=>'<div class="entry row"><span class="grow">'+esc(n)+'</span>'+btn('noteForm','Edit note','edit','icon compact','',i)+btn('remove','Remove note','delete','icon compact','removeNote',i)+'</div>').join('')+'<p>Keep passwords and personal secrets out of local notes and backups.</p>')
}
function settings(){
 const s=state
 const models=[...new Set([s.model,...s.models])].map(x=>'<option '+(x===s.model?'selected':'')+'>'+esc(x)+'</option>').join('')
 return panel(title('Local intelligence','Ollama on this Mac · '+s.health,btn('health','Check again','refresh'))+
 '<div class="row wrap"><select aria-label="Local model" data-setting="model" '+(s.busy?'disabled':'')+'>'+models+'</select>'+btn('launch','Open Ollama','out','secondary','startAI')+btn('launch','Get Ollama','out','link','ollama')+'</div><p class="sm">Use an installed local model. For the default, run ollama pull gemma3:4b in Terminal. Avoid cloud aliases.</p>')+
 panel(title('Model check',s.diagnostic||'No test yet',btn(s.diagnostic==='Testing…'?'stop':'diagnose',s.diagnostic==='Testing…'?'Cancel test':'Test reply','refresh','secondary','','',s.paused||(s.busy&&s.diagnostic!=='Testing…')))+
 '<p class="sm">Sends a fixed test phrase to Ollama. No notes, chat or screen content are included.</p>')+
 panel(title('Screen & focus')+toggle('eco','eco','Battery saver','Use keyword recall, reduce screen checks to ~50 seconds and skip AI screen classification. Also automatic in Low Power Mode.')+toggle('screen','tracking','Read front window',s.tracking&&!s.access?'Permission pending. Allow screen recording in System Settings and reopen Maaya.':'Local OCR every 30–50 seconds. No screenshots saved. Pause before private work.')+
 (s.tracking&&!s.access?btn('launch','Screen permissions','out','secondary','privacy'):'')+
 toggle('screenAI','screenAI','Classify unclear screens with Ollama','Pass filtered screen text to the local model for classification. Disabled in Low Power Mode.')+
 toggle('coach','coach','Proactive coaching','Repeated coding errors, distraction reminders, creator prompts and an 11 pm review.')+
 '<div class="switchline"><h3 class="grow">Distraction threshold</h3><select aria-label="Distraction threshold" data-setting="limit">'+[5,10,15,25,45].map(n=>'<option value="'+n+'" '+(n===s.limit?'selected':'')+'>'+n+' minutes</option>').join('')+'</select></div>')+
 panel(title('Recordings & alerts')+toggle('files','files','Estimate recording time','Look for saved media in Desktop and Movies. This does not measure livestreams.')+
 '<div class="row wrap"><small>Extra folder · '+esc(s.custom?s.folder:'None')+'</small>'+btn('folder','Choose folder')+(s.custom?btn('removeFolder','Remove folder','close','link'):'')+'</div><div class="line"></div>'+
 toggle('banners','banners','macOS banners',s.alerts?'Visible in screen shares. Inbox stays available with banners off.':'System permission has not been granted. Inbox still works.')+
 '<div class="row">'+btn('test','Allow & test','inbox','secondary','','',s.paused)+btn('quiet',s.quiet?'Resume coaching':'Quiet for 30 min','pause')+'</div>')+
 panel(title('Mac shortcuts','Launch only when you click. No generated shell commands.')+'<div class="row wrap">'+btn('launch','VS Code','code','secondary','code')+btn('launch','OBS','recording','secondary','obs')+btn('launch','YouTube Studio','out','secondary','studio')+btn('routine','Open OBS + Studio · quiet 30 min','recording','secondary','creator','',s.paused)+'</div>')+
 panel(title('Maaya 9.0 · Updates','Download and extract a newer release from the project repository. Select the trusted folder to check its version and open the installer.')+
 '<div class="row wrap">'+btn('launch','Open repository','out','secondary','repo')+btn('update','Choose update…','download')+btn('quit','Quit Maaya','','link right danger')+'</div>')
}
function inbox(){
 return panel(title('Inbox','Local reminders and coaching during this session.',btn('inboxClear','Clear','delete'))+(state.inbox.length?state.inbox.slice().reverse().map(x=>'<div class="entry"><div class="row"><h3>'+esc(x.title)+'</h3><small class="right">'+esc(x.time)+'</small></div><div class="pre">'+esc(x.body)+'</div>'+(x.title==='Focus check'?btn('checkpoint','Save progress','memory','link'):x.title==='Coding hint'?btn('section','Review code','code','link','code'):x.title==='Career follow-up'?btn('section','Open tracker','job','link','career'):'')+'</div>').join(''):'<p>You’re all caught up.</p>'))
}

// Render only when the native snapshot changes. Keep the editor independent of sensor ticks.
function render(moved=false){
 const s=state,sc=$('scroll'),old=sc.scrollTop,atEnd=sc.scrollHeight-old-sc.clientHeight<100
 const navs=['today','chat','studio','plan','insights']
 $('nav').innerHTML=navs.map(nav).join('')+'<div class="cap">Personal</div>'+['accounts','memory','inbox'].map(nav).join('')
 $('foot').innerHTML=nav('settings')+'<div class="user"><div class="avatar">M</div><div><b>Maaya</b><br><small>Personal workspace</small></div></div>'
 $('crumb').innerHTML=labels[view]+'<span>'+shortDate(new Date())+'</span>'
 $('controls').innerHTML=(s.timer&&view!=='today'&&view!=='plan'?'<button class="timer tag" data-a="go" data-v="plan"></button>':'')+(!s.paused&&(s.tracking||s.files)?'<button data-a="go" data-v="settings" class="tag" title="Monitoring controls">'+(s.tracking&&!s.access?'Permission needed':s.tracking?'Screen checks':'Recordings')+'</button>':'')+'<button class="pill" data-a="go" data-v="settings"><i class="dot '+(s.health==='Ready'?'on':'')+'"></i>'+esc(s.health==='Ready'?s.model:'AI · '+s.health)+'</button>'+btn('pause',s.paused?'Resume':'Pause',s.paused?'play':'pause','pill')+btn('go','Inbox','inbox','icon','inbox')
 const page=$('page')
 page.className='stack'
 page.innerHTML=(s.paused?'<div class="notice">Paused · Tracking, coaching, chat and reminders resume together.</div>':'')+({today:home,chat:chatView,studio,plan:planner,insights,accounts,memory,settings,inbox})[view]()
 wireStudio()
 if($('art'))drawOrb()
 document.querySelectorAll('[data-level]').forEach(el=>el.style.height=el.dataset.level+'%')
 const dock=$('dock')
 if(view==='chat'||view==='today'){
  if(!$('askbox')){
   dock.innerHTML='<form id="compose" class="composer">'+ic('star')+'<textarea id="askbox" rows="1" aria-label="Message Maaya" maxlength="3000" placeholder="Ask Maaya anything…"></textarea><kbd>⌘ K</kbd><div id="submitSlot"></div></form>'
   $('askbox').value=draft
   $('askbox').oninput=e=>{draft=e.target.value;fit()}
   $('askbox').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();askDraft()}}
   $('compose').onsubmit=e=>{e.preventDefault();askDraft()}
   fit()
  }
  $('askbox').disabled=s.paused
  $('submitSlot').innerHTML=s.busy?btn('stop','Stop request','stop','icon primary'):btn('submit','Send message','send','icon primary','','',s.paused)
 }else dock.innerHTML=''
 clock()
 sc.scrollTop=view==='chat'&&(atEnd||moved)?sc.scrollHeight:moved?0:old
}
function askDraft(){
 if(state.busy||state.paused||!draft.trim())return
 const q=draft.trim()
 draft='';$('askbox').value='';fit()
 send('ask',q)
}
function fit(){const f=$('askbox');if(f){f.style.height='auto';f.style.height=Math.min(130,f.scrollHeight+2)+'px'}}
function clock(){
 if(!state?.timer)return
 const n=Math.max(0,Math.ceil(state.timer-Date.now()/1000))
 document.querySelectorAll('.timer').forEach(el=>el.textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0'))
}
setInterval(clock,1000)
function go(key){
 if(!(key in labels)||!state)return
 view=key;render(true)
}
function dateInput(epoch){
 if(!epoch)return ''
 const d=new Date(epoch*1000)
 return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
function form(action,key,title,label,value='',limit=150){
 modalData={action,key}
 const field=limit>160?'<textarea rows="6" id="field" maxlength="'+limit+'">'+esc(value)+'</textarea>':'<input id="field" autocomplete="off" maxlength="'+limit+'" value="'+esc(value)+'">'
 const due=state.tasks.find(t=>t.id===key)?.due
 $('modal').innerHTML='<form id="editor" class="stack"><div class="row"><h2>'+esc(title)+'</h2>'+btn('cancel','Close','close','icon right')+'</div><label>'+esc(label)+field+'</label>'+
 (action==='task'?'<label>Reminder · optional, local time<input type="datetime-local" id="due" value="'+dateInput(due)+'"></label>':'')+
 (action==='snapshot'?'<p>Use text you own. Stored on this Mac and supplied to matching local AI prompts. Clear the text to remove it.</p>':'')+
 '<div class="row">'+btn('cancel','Cancel','','secondary right')+'<button type="submit" class="primary">Save</button></div></form>'
 $('editor').onsubmit=e=>{
  e.preventDefault()
  const v=$('field').value.trim()
  const epoch=$('due')?.value?new Date($('due').value).getTime()/1000:0
  if(epoch&&epoch<=Date.now()/1000){$('due').setCustomValidity('Choose a future time.');$('due').reportValidity();return}
  if(!v&&['task','note'].includes(action)){$('field').focus();return}
  send(action,v,key,epoch);$('modal').close()
 }
 if($('due'))$('due').oninput=()=>$('due').setCustomValidity('')
 $('modal').showModal();$('field').focus()
}
function confirmRemoval(a,k){
 modalData={action:a,key:k}
 $('modal').innerHTML='<div class="stack"><h2>'+({clear:'Clear this conversation?',deleteTask:'Delete this task?',removeNote:'Forget this note?'})[a]+'</h2><p>'+(a==='clear'?'Recent chat and previews will be cleared. Saved notes and tasks stay on this Mac.':'This will remove the item from this Mac.')+'</p><div class="row">'+btn('cancel','Cancel','','secondary right')+btn('confirm','Remove','','secondary danger')+'</div></div>'
 $('modal').showModal()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-a]');if(!b||b.disabled)return
 const {a,v='',k=''}=b.dataset
 if(workClick(a,v,k))return
 switch(a){
 case 'go':go(v);break
 case 'visit':send('visit','',k||v);break
 case 'submit':askDraft();break
 case 'routine':if(state.paused)toast('Resume Maaya first.');else send(a,v);break
 case 'draft':
  if(draft.trim()){toast('Send or clear your current draft first.');break}
  go('chat');draft=v;$('askbox').value=v;fit();$('askbox').focus();break
 case 'start':send('timer',$('length').value);break
 case 'goalForm':form('goal','','Daily focus','Your main goal',state.goal,160);break
 case 'taskForm':form('task',k,k?'Edit task':'Add task','What needs doing?',state.tasks.find(t=>t.id===k)?.title||'');break
 case 'addNext':send('task',state.next[0]);break
 case 'handleForm':form('handle',k,k,'Username only. Leave blank to remove it. Changes clear this snapshot and chat. Changing YouTube also clears its imported summary.',state.handles[k],80);break
 case 'snapshotForm':form('snapshot',k,k+' snapshot','Paste a public summary or selected analytics',state.snapshots[k],1500);break
 case 'noteForm':form('note',k,k?'Edit note':'Add note','What should Maaya remember?',state.notes[k],240);break
 case 'personaForm':form('persona','','About me','Background & preferences',state.persona,240);break
 case 'copyChat':send('copy',v);break
 case 'remove':confirmRemoval(v,k);break
 case 'confirm':send(modalData.action,modalData.value||'',modalData.key);$('modal').close();break
 case 'cancel':$('modal').close();break
 default:send(a,v,k)
 }
})
document.addEventListener('change',e=>{
 const setting=e.target.dataset.setting
 if(setting)send(setting,e.target.value)
})
document.addEventListener('keydown',e=>{
 if(!e.metaKey&&!e.ctrlKey||$('modal').open)return
 const k=e.key.toLowerCase()
 if(k==='k'){e.preventDefault();go('chat');$('askbox').focus()}
 if(k===','){e.preventDefault();go('settings')}
 if(k==='n'){e.preventDefault();form('task','','Add task','What needs doing?')}
})
window.maaya=(kind,data)=>{
 if(kind==='state'){
  const value=JSON.stringify(data,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(key=>[key,v[key]])):v)
  if(value===previous)return true
  if(state&&data.inbox.length>state.inbox.length&&!data.paused){const alert=data.inbox.at(-1);toast(alert.title+' · '+alert.body)}
  data.eco=data.work?.eco||false
  const first=!state
  previous=value;state=data
  render(first)
  if(data.test&&$('art')&&$('askbox')&&document.querySelectorAll('nav .nav').length===8&&newTests()&&$('page').getBoundingClientRect().width>400)send('tested')
 }else if(kind==='go')go(data)
 else if(kind==='toast'){if($('formWarning')&&$('modal').open)$('formWarning').textContent=data;else toast(data)}
 else if(kind==='draft'&&!draft){
  draft=data
  if($('askbox')){$('askbox').value=data;fit()}
 }
 else if(kind==='clear'){
  docs=[];reviewQuestion='';if(view==='studio'&&state)render()
  draft='';if($('askbox'))$('askbox').value=''
  if($('modal').open)$('modal').close()
 }
 workEvent(kind,data)
 return true
}
// Pre-render a luminous mesh once, without an animation loop or network assets.
function drawOrb(){
 const canvas=$('art'),c=canvas.getContext('2d')
 if(orb){c.drawImage(orb,0,0);return}
 const tau=Math.PI*2
 c.translate(563,254)
 let seed=3
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 function glow(x,y,r,clr){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,clr);g.addColorStop(1,'rgba(50,25,125,0)')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 glow(-30,10,390,'#7951ff63');glow(35,-45,238,'#9664fb5e')
 for(let i=0;i<310;i++){
  const x=rand()*960-480,y=rand()*510-255
  c.fillStyle='rgba(205,201,255,'+rand()*.65+')'
  c.beginPath();c.arc(x,y,rand()*1.65,0,tau);c.fill()
 }
 c.globalCompositeOperation='lighter'
 for(let j=0;j<3;j++){
  c.save();c.rotate([-.42,.83,1.92][j])
  for(let i=0;i<93;i++){
   const a=i/92
   c.beginPath()
   for(let n=0;n<=280;n++){
    const t=n*tau/280,r=181+19*Math.sin(3*t+a*3+j)+7*Math.cos(4*t-a*2)
    const x=r*Math.cos(t),y=r*Math.sin(t)*(.22+.72*a)+Math.sin(2*t+a*4)*34*(1-a)
    c.lineTo(x,y)
   }
   const color=['159,115,255','95,157,255','236,124,235'][j]
   c.strokeStyle='rgba('+color+','+(.09+.2*a*a)+')';c.lineWidth=1.25;c.stroke()
  }
  c.restore()
 }
 for(let i=0;i<2000;i++){
  const a=rand()*tau,r=192+Math.sin(3*a)*13+(rand()-.5)*63
  c.fillStyle='rgba(194,172,255,'+rand()*.63+')'
  c.fillRect(r*Math.cos(a),r*Math.sin(a),1.7,1.7)
 }
 orb=canvas
}
if(bridge)send('ready')
else $('page').innerHTML='<p>Open Maaya from your Applications folder to connect to the native controls.</p>'
