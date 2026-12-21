'use strict'
const $=q=>document.querySelector(q), esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const send=(op,data={})=>window.maayaDesktop ? window.maayaDesktop({op,...data}) : window.webkit?.messageHandlers?.maaya?.postMessage({op,...data})
const time=t=>new Date(t).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})
const fmt=value=>{
 let s=Math.max(0,Math.floor(value)),h=Math.floor(s/3600),m=Math.floor(s/60)%60
 if(h)return h+'h '+String(m).padStart(2,'0')+'m'
 if(m)return m+'m'+(s%60?' '+s%60+'s':'')
 return s===0&&value>0?'under 1s':s+'s'
}
const number=x=>String(x).padStart(2,'0'), average=v=>v===null?'—':v+'%',percent=(a,b)=>b?Math.round(100*a/b):0
const color=c=>({Productive:'var(--mint)',Distraction:'var(--pink)',Neutral:'var(--accent)',Unknown:'#88889f',Idle:'#88889f'})[c]
const btn=(text,op,cls='',id='')=>`<button data-do="${op}" data-id="${esc(id)}" class="${cls}">${esc(text)}</button>`
const metric=(label,value)=>`<div class="metric"><small>${esc(label)}</small><b>${esc(value)}</b></div>`
const bar=(a,b,c)=>`<div class="track"><i style="width:${Math.min(100,percent(a,b))}%;--c:${color(c)}"></i></div>`
const options=(values,current)=>values.map(x=>`<option ${x===current?'selected':''}>${esc(x)}</option>`).join('')
const empty=t=>`<div class="empty">${t}</div>`
const icons={Today:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',Activity:'M2 12h5l3-9 4 18 3-9h5',Goals:'M4 6l2 2 4-5M4 16l2 2 4-5M13 6h8M13 16h8',Focus:'M12 2v5M12 17v5M2 12h5M17 12h5M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',Insights:'M4 20V10M12 20V4M20 20V8',Review:'M5 3h14v18H5zM9 8h6M9 12h6M9 16h3',Settings:'M3 7h10M17 7h4M3 17h4M11 17h10M17 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0'}
const appIcons=new Map()
let dirty=false
let page='Today',data={},unit='Day',date='',search='',selected='',limit=50,toastTimer,lastDraw=0,loaded=false,oldKey='',recent='',statsToday,dayRows=[],lastEvents=-1
function toast(t){$('#toast').textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').textContent='',5200)}
let saveRevision=0,saveTimeout,confirmSave=false,saveNote=''
function save(){
 const revision=++saveRevision
 clearTimeout(saveTimeout)
 saveTimeout=setTimeout(()=>saveResult(revision,false),8000)
 try{send('save',{prefs:p,revision,verify:!!saveNote})}
 catch(error){saveResult(revision,false,String(error))}
}
function saveResult(revision,ok,reason=""){
 if(revision!==saveRevision)return
 clearTimeout(saveTimeout)
 const banner=$('#saveWarning')
 if(ok&&(!banner.hidden||confirmSave||saveNote))toast(saveNote||'Changes saved')
 if(ok){confirmSave=false;saveNote=''}
 else{
  $('#saveReason').textContent=reason||'No save confirmation from this device.'
  $('main').scrollTop=0
 }
 banner.hidden=ok
}
function boot(prefs){
 p={...JSON.parse(JSON.stringify(defaults)),...prefs}
 applyTheme()
}
function applyTheme(){
 let light=p.theme==='Light'||(p.theme==='System'&&matchMedia('(prefers-color-scheme: light)').matches)
 document.body.classList.toggle('light',light)
 let accent=['#b7a5ff','#7edcca','#f5abbd','#92c5ff'].indexOf(p.accent)
 document.body.style.setProperty('--accent',light?['#6542c1','#14736a','#ad3e66','#205bae'][Math.max(0,accent)]:p.accent)
}
function current(){
 if(recent!==day(now)){recent=day(now);lastEvents=0;dayRows=[]}
 if(lastEvents!==events.length){let boundary=midnight(now);dayRows=dayRows.concat(events.slice(Math.max(0,lastEvents)).filter(r=>r[4]>boundary));lastEvents=events.length}
 return stats(midnight(now),now,live.length?[...dayRows,live]:dayRows)
}
function receive(d){
 now=Date.now();data=d;live=d.live;for(let [id,png] of Object.entries(d.icons||{}))appIcons.set(id,png)
 ingest(d.events)
 if(d.more)return 'Loading history…'
 if(!loaded){loaded=true;if(!p.started)welcome()}
 statsToday=current()
 let t=statsToday
 $('#error').textContent=d.error
 if(d.notice)toast(d.notice)
 $('#status').textContent=d.status;$('#status').style.setProperty('--c',d.status==='Tracking'?'var(--mint)':'var(--pink)')
 $('#pause').textContent=d.paused?'Resume':'Pause'
 if(p.started)checkAlerts(t)
 let key=JSON.stringify([d.visible,d.status,d.app,d.platform,d.login,d.siteStatus,d.notificationStatus,day(now),receivedThrough,p.session?.end])
 if(!d.visible)oldKey=''
 if(d.visible&&!dirty&&(oldKey!==key||!lastDraw||((page==='Today'||page==='Focus')&&now-lastDraw>=15000))&&!['INPUT','SELECT'].includes(document.activeElement.tagName)){
   oldKey=key;render()
 }
 updateLive()
 return fmt(t.total)+' tracked · '+d.status
}
function updateLive(){
 if($('#total'))$('#total').textContent=fmt(statsToday.total)
 if($('#clock'))$('#clock').textContent=countdown()
 $('#mini').innerHTML=`<small>${p.session?esc(p.session.type):data.manual?'Manual activity':'In front'}</small><strong class="truncate">${p.session?countdown():esc(data.app||'—')}</strong><small>${data.manual?'No idle detection':fmt(data.idle)+' idle'}</small>`
}
function go(next){
 if(dirty){
  if(next!==page)modal(`<div class="stack"><h2>Unsaved changes</h2><p>Keep editing to save your changes before leaving.</p>${btn('Keep editing','cancel','primary')}${btn('Discard and leave','discard','danger',next)}</div>`)
  return
 }
 page=next;date='';search='';unit='Day';limit=50;selected='';render();$('main').scrollTop=0}
function tasksHTML(t,short=false){
 let list=tasks(t)
 if(!list.length)return `<div class="startGoals"><p>Choose a goal for ${day(t)===day(now)?'today':day(t)}.</p><div class="row">${btn('+ Study · 25m','preset','','Study')}${btn('+ Make a Short · 20m','preset','','Make a Short')}${btn('Custom goal','add','text')}</div></div>`
 const key=day(t)
 return list.slice(0,short?4:undefined).map(g=>{
  const done=g.done.includes(key),future=key>day(now)
  const otherDay=g.repeat==='Once'&&!done&&g.done.length>0
  const status=future?'Upcoming':otherDay?'Done on '+g.done[0]:done?'Completed':g.date<key&&g.repeat==='Once'?'Carried over':''
  return `<div class="line goalLine"><label class="task grow"><input type="checkbox" aria-label="Complete ${esc(g.title)}" data-task="${esc(g.id)}" data-day="${key}" ${future||otherDay?'disabled':''} ${done?'checked':''}><span><strong class="${done?'done':''}">${esc(g.title)}</strong><br><small>${['High','Medium','Low'][g.priority]} · ${g.minutes} min · ${esc(g.repeat)} ${g.repeat==='Habit'?'· '+streak(g)+' day streak':''}</small>${status?`<small class="goalStatus">${esc(status)}</small>`:''}</span></label>${future||otherDay?'':btn(done?'Undo':'Done','toggleGoal','',g.id)}${short?'':btn('Edit','edit','text',g.id)}</div>`
 }).join('')+(short&&list.length>4?btn('See all '+list.length+' goals','Goals','text'):'')
}
function changeGoal(id,key,checked){
 const g=p.goals.find(x=>x.id===id)
 if(!g||key>day(now)||!due(g,at(key))||(g.repeat==='Once'&&g.done.some(d=>d!==key))){
  toast('Open the scheduled day to update this goal.');render();return
 }
 g.done=g.done.filter(x=>x!==key)
 if(checked)g.done.push(key)
 saveNote=checked?'Goal complete · Saved':'Completion undone · Saved'
 save();render()
}
function newID(){
 try{if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID()}catch{}
 return Date.now()+'-'+Math.random().toString(36).slice(2)
}
function commitGoal(v){
 const g=p.goals.find(x=>x.id===v.id)
 if(g)Object.assign(g,v)
 else p.goals.push({...v,done:[]})
 if(page==='Goals'){
  if(!due(g||p.goals.at(-1),date?at(date):now))date=v.date
 }else if(v.date!==day(now)||tasks(now).findIndex(x=>x.id===v.id)>=4){
  page='Goals';date=v.date
 }
 saveNote='Goal saved · '+(date||day(now))
 save();render()
 const line=[...document.querySelectorAll('[data-task]')].find(x=>x.dataset.task===v.id)
 line?.closest('.goalLine')?.scrollIntoView({block:'nearest'})
}
function ring(t){
 let pos=0,arcs=cats.map(c=>{let a=pos;pos+=100*t.totals[c]/(t.total||1);return color(c)+' '+a+'% '+pos+'%'}).join(',')
 return `<div class="split"><div class="ring" style="background:${t.total?'conic-gradient('+arcs+')':'var(--field)'}"><div><b>${esc(scoreText(t.score))}</b><small>Productive</small></div></div><div class="stack grow">${cats.map(c=>`<div class="between"><small><i class="dot" style="--c:${color(c)}"></i>${c}</small><b>${fmt(t.totals[c])}</b></div>`).join('')}</div></div>`
}
function appIcon(a){
 let png=appIcons.get(a.id)
 return png?`<img width="28" height="28" alt="" src="data:image/png;base64,${png}">`:`<span class="glyph">${esc(a.name.slice(0,1).toUpperCase())}</span>`
}
function appRows(t,short){
 return t.apps.filter(a=>short||a.name.toLowerCase().includes(search.toLowerCase())).slice(0,short?5:limit).map(a=>`<div class="line">${appIcon(a)}<div class="grow"><div class="between"><strong class="truncate" title="${esc(a.name)}">${esc(a.name)}</strong><small>${fmt(a.seconds)}</small></div>${bar(a.seconds,t.total,a.cat)}${short?'':`<small>${a.visits} visits · ${esc(a.id)}</small>`}</div>${short?'':`<select aria-label="Category for ${esc(a.name)}" data-rule="${esc(a.id)}">${options(cats,a.cat)}</select>${btn('Exclude','exclude','text',a.id)}`}</div>`).join('')||empty('No matching activity yet.')
}
function timeline(t,start){
 const end=add(start,1),size=end-start
 const bins=Array.from({length:48},()=>({Productive:0,Distraction:0,Unknown:0,Neutral:0,Idle:0}))
 for(let span of t.segments){
   const left=Math.max(0,Math.floor((span.s-start)*48/size)),right=Math.min(48,Math.ceil((span.e-start)*48/size))
   for(let i=left;i<right;i++)bins[i][span.cat]+=Math.max(0,Math.min(start+(i+1)*size/48,span.e)-Math.max(start+i*size/48,span.s))
 }
 return `<section class="strip"><div class="between"><h2>Activity by time</h2>${btn('Timeline →','Activity','text')}</div><div class="bins">${bins.map((v,i)=>{
  let label=time(start+i*size/48)+' · '+(Object.entries(v).filter(([,v])=>v).map(([k,v])=>k+' '+fmt(v/1000)).join(', ')||'No activity')
  return `<div title="${label}">${cats.map(k=>`<i style="height:${100*v[k]*48/size}%;background:${color(k)}"></i>`).join('')}</div>`
 }).join('')}</div><div class="between">${[0,6,12,18,24].map(n=>`<small>${number(n)}:00</small>`).join('')}</div></section>`
}
function coverage(t){
 if(!t.total)return ''
 const unknown=t.totals.Unknown
 const pending=t.apps.filter(a=>a.cat==='Unknown')
 if(!pending.length)return ''
 const names=pending.slice(0,2).map(a=>esc(a.name)).join(' · ')
 const browser=pending.some(a=>['com.apple.Safari','com.brave.Browser'].includes(a.id))
 const hint=browser&&!p.sites?'Website tracking is off. Browser time alone cannot identify Shorts or Reels.':browser?'Browser time without a domain stays Unknown. Check website access in Settings.':'Choose a category to update your reports.'
 return `<section class="coverage"><div><strong>${fmt(unknown)} unclassified</strong> <small>· ${names}</small><p>${hint}</p></div><div class="row">${btn('Categorize','categorize','text')}${browser?btn('Website settings','webSettings'):''}</div></section>`
}
function today(t){
 let list=tasks(now),done=list.filter(g=>g.done.includes(day(now))).length
 return `<div class="grid"><section class="hero"><img src="Maaya.png" alt=""><div><small>Active time today</small><strong class="big" id="total">${fmt(t.total)}</strong><p>${t.apps.length} ${data.platform?"activities":"apps & sites"} · ${t.switches} switches</p><div class="row">${btn(p.session?'Open session':'Start focus',p.session?'Focus':'start','primary')}${btn('Add goal','add')}</div></div></section><section><h2>Time breakdown</h2>${ring(t)}</section></div>
 ${coverage(t)}${timeline(t,midnight(now))}<div class="grid"><section><div class="between"><h2>Most used</h2>${btn('All activity →','Activity','text')}</div>${appRows(t,true)}</section><div class="stack"><section><div class="between"><h2>Today’s goals</h2>${btn(list.length?done+' / '+list.length:'Plan today','Goals','text')}</div>${bar(done,list.length,'Productive')}${tasksHTML(now,true)}</section><section><h2>Next step</h2><p>${esc(advice(t))}</p></section></div></div>`
}
function advice(t){
 let next=tasks(now).find(g=>!g.done.includes(day(now)))
 if(p.session)return p.session.type==='Break'?'Break chal raha hai. Aaraam se wapas aao.':'Focus session chal raha hai. Ek kaam par dhyaan rakho.'
 if(t.totals.Distraction>=p.limit*60&&p.mode!=='Relax')return 'Entertainment limit ho gayi. '+(next?'Ab '+next.title+' shuru karo.':'Thoda break lo.')
 if(next)return next.title+' ke liye '+Math.min(25,next.minutes)+' min nikaalo.'
 return tasks(now).length?'Aaj ke saare goals complete. Ab araam kar lo.':'Aaj ka sabse important kaam choose karo.'
}
function picker(period=false){
 return `<div class="row">${period?`<select aria-label="Period" id="period">${options(['Day','Week','Month','Year'],unit)}</select>`:''}<input aria-label="Date" type="date" id="datePick" value="${date||day(now)}">${btn('Today','reset','text')}</div>`
}
function activity(t){
 let filtered=t.segments.filter(x=>!selected||x.id===selected),segments=filtered.slice(-limit).reverse()
 return picker()+`<div class="metrics">${metric('Active',fmt(t.total))}${metric('Idle',fmt(t.totals.Idle))}${metric('Switches',t.switches)}${data.platform?metric('Activities',t.apps.length):metric('Sites',t.apps.filter(a=>a.id.startsWith('site:')).length)}</div>
 <section><div class="between"><h2>${data.platform?'Recorded activities':'Apps & websites'}</h2><input id="search" aria-label="${data.platform?'Search activities':'Search apps'}" placeholder="${data.platform?'Search activities':'Search apps'}" value="${esc(search)}"></div><p>Categories apply across history. Exclude stops future recording. ${data.platform?(data.manual?'Stop each activity when you finish.':'Browser totals include this dashboard.'):'Maaya is excluded automatically.'}</p><div id="rows">${appRows(t,false)}</div></section>
 <section><div class="between"><h2>Timeline</h2><select id="filter" aria-label="Timeline app"><option value="">All activity</option>${t.apps.map(a=>`<option value="${esc(a.id)}" ${a.id===selected?'selected':''}>${esc(a.name)}</option>`).join('')}</select></div>${segments.map(x=>`<div class="line"><small>${time(x.s)} – ${time(x.e)}</small><div class="grow"><i class="dot" style="--c:${color(x.cat)}"></i>${esc(x.name)}</div><b>${fmt((x.e-x.s)/1000)}</b></div>`).join('')||empty('Nothing tracked this day.')}${filtered.length>limit?btn('Show more','more'):''}</section>`
}
function goals(t){
 return `<div class="between wrap">${picker()}<div class="row">${btn('Log offline','offline')}${btn('+ New goal','add','primary')}</div></div>
 <section><h2>Plan for ${day(t)}</h2>${tasksHTML(t)}</section><section><h2>Offline work</h2>${p.offline.filter(x=>x.date===day(t)).map(x=>`<div class="line"><strong>${esc(x.title)}</strong><small>${x.minutes} min</small>${btn('Remove','removeOffline','text',x.id)}</div>`).join('')||empty('Log notebook study or other offline work here.')}</section><section><h2>All goals & routines</h2>${p.goals.length?p.goals.map(g=>`<div class="line"><div>${esc(g.title)}<br><small>${g.date} · ${g.repeat}</small></div>${btn('Edit','edit','text',g.id)}</div>`).join(''):'<p>Saved goals and recurring habits will appear here.</p>'}</section>`
}
function countdown(){let s=p.session?Math.max(0,Math.ceil((p.session.end-now)/1000)):p.focusMinutes*60;return number(Math.floor(s/60))+':'+number(s%60)}
function focusPage(){return `<section class="center hero"><h2>${p.session?esc(p.session.type):'Focus session'}</h2><div class="clock" id="clock">${countdown()}</div><div class="row">${p.session?btn('End session','end'):['Pomodoro','Deep work','Exam','Break'].map(x=>btn(x+' · '+lengthOf(x)+'m','session',x==='Pomodoro'?'primary':'',x)).join('')}</div></section>
<section><h2>Daily focus schedule</h2><div class="row"><input type="time" aria-label="Schedule" id="schedule" value="${p.schedule}">${btn('Save time','schedule')}${btn('Clear','unschedule','text')}</div><p>Starts a Pomodoro if Maaya is running during this minute. Breaks and sessions follow wall time. During focus, routine reminders are muted.</p></section>
<section><h2>Website blocking</h2><p>In Brave, open Extensions → Developer mode → Load unpacked and select BraveBlock from this package. Use its toolbar button to set a timed block. It runs independently of this timer.</p></section>
<section><h2>Recent sessions</h2>${p.focusLog.slice(-10).reverse().map(x=>`<div class="line">${day(x.start)} · ${time(x.start)}<strong>${esc(x.type)}</strong>${fmt((x.end-x.start)/1000)} · ${x.complete?'Completed':'Stopped'}</div>`).join('')||empty('Your sessions will appear here.')}</section>`}
function lengthOf(x){return ({Pomodoro:p.focusMinutes,'Deep work':50,Exam:90,Break:5})[x]}
function start(x){if(p.session)return;now=Date.now();p.session={type:x,start:now,end:now+lengthOf(x)*60000};save()}
function stop(complete=false){if(!p.session)return;if(!complete)now=Date.now();p.focusLog.push({...p.session,end:Math.max(p.session.start,Math.min(now,p.session.end)),complete});p.session=null;save()}
function toggleFocus(){if(p.session)stop();else start('Pomodoro');go('Focus')}
function report(){
 let t=date?at(date):now,[a,b]=range(t,unit),[c]=range(t,unit,-1),rows=live.length?[...events,live]:events
 return {a,b,s:stats(a,b,rows),prior:stats(c,a,rows),g:goalStats(a,b)}
}
function reviewLines({a,b,s,prior,g}){
 let tomorrow=tasks(b).filter(x=>!x.done.includes(day(b))),today=tasks(Math.min(midnight(now),add(b,-1)))
 return ['Maaya · '+unit+' review · '+day(a)+' to '+day(add(b,-1)),
 'Active time '+fmt(s.total)+' · Previous full period '+fmt(prior.total),
 ...cats.map(c=>c+'  '+fmt(s.totals[c])),'Idle  '+fmt(s.totals.Idle),
 g.count?'Goals completed '+g.done+' of '+g.count:'No goals planned','Planned '+g.plan+' min · Productive screen time '+fmt(s.totals.Productive)+' · Offline '+g.actual+' min',
 'Longest productive session '+fmt(s.longest),'Productivity '+scoreText(s.score),
 'Next step · '+(s.totals.Unknown>s.total*.3?'Categorize your most-used unknown apps.':s.totals.Distraction>s.totals.Productive?'Schedule one distraction-free focus session.':'Protect your best focus time.'),
 'Completed on review day · '+(today.filter(x=>x.done.includes(day(Math.min(midnight(now),add(b,-1))))).map(x=>x.title).join(', ')||'None'),
 'Pending on review day · '+(today.filter(x=>!x.done.includes(day(Math.min(midnight(now),add(b,-1))))).map(x=>x.title).join(', ')||'None'),
 'Next period, first day · '+(tomorrow.map(x=>x.title).join(', ')||'No plans yet')]
}
function insights(review=false){
 let r=report(),{a,b,s,prior,g}=r
 let nav=`<div class="between wrap">${picker(true)}<div class="row">${btn('Export CSV','csv')}${btn(data.platform?'Print / PDF':'Save PDF','pdf')}</div></div><p>${day(a)} – ${day(add(b,-1))} · Previous full period ${fmt(prior.total)}</p>`
 if(review)return nav+`<div class="metrics">${metric('Active',fmt(s.total))}${metric('Goals done',g.count?g.done+' / '+g.count:'—')}${metric('Productivity',scoreText(s.score))}${metric('Offline',fmt(g.actual*60))}</div>${coverage(s)}<section><h2>${unit} review</h2>${reviewLines(r).slice(1).map(x=>`<div class="line">${esc(x)}</div>`).join('')}</section>${btn('Plan tomorrow','tomorrow','primary')}`
 let series=[],best=Object.entries(s.days).sort((a,b)=>b[1].productive-a[1].productive)[0]
 if(unit==='Day')series=s.hours.map((v,i)=>[number(i)+':00',v,day(a)])
 else for(let x=a;x<b;){
   let y=unit==='Year'?range(x,'Month')[1]:add(x,1),v=0
   for(let i=x;i<y;i=add(i,1))v+=s.days[day(i)]?.productive||0
   series.push([day(x),v,day(x)]);x=y
 }
 let max=Math.max(1,...series.map(x=>x[1])),heatEnd=Math.min(midnight(now),add(b,-1)),heatStart=add(heatEnd,-83),heat=stats(heatStart,add(heatEnd,1),live.length?[...events,live]:events)
 return nav+`<div class="metrics">${metric('Active',fmt(s.total))}${metric('Productivity',scoreText(s.score))}${metric('Discipline',g.count?percent(g.done,g.count)+'%':'—')}${metric('Focus estimate',s.totals.Productive>=60?percent(s.longest,s.totals.Productive)+'%':'—')}</div>
 ${coverage(s)}<section><div class="between"><h2>Productive time</h2><small>${fmt(s.totals.Productive)} · Peak hour ${s.peak===null?'—':number(s.peak)+':00'}</small></div>
 <div class="chart">${series.map(([name,v,date])=>`<button data-do="detail" data-id="${date}" title="${name} · ${fmt(v)}" aria-label="${name} ${fmt(v)}" style="height:${Math.max(2,v/max*100)}%;opacity:${v?1:.15}"></button>`).join('')}</div><div class="between"><small>${series[0][0]}</small><small>${series.at(-1)[0]}</small></div></section>
 <div class="metrics">${metric('Longest focus',fmt(s.longest))}${metric('Avg. recovery',s.recovery===null?'—':fmt(s.recovery))}${metric('App switches',s.switches)}${metric('Best day',best?.[1].productive?best[0].slice(5):'—')}</div>
 <section><h2>Last 12 weeks</h2><small>Productive hours · ${day(heatStart)} to ${day(heatEnd)}</small><div class="heat">${Array.from({length:84},(_,i)=>{let date=day(add(heatStart,i)),v=heat.days[date]?.productive||0;return `<button data-do="detail" data-id="${date}" aria-label="${date} productive time ${fmt(v)}" title="${date} · ${fmt(v)}" style="--level:${Math.min(100,100*v/14400)}%">${date.slice(8)}</button>`}).join('')}</div></section>
 <section><h2>How to read the numbers</h2><p>Productivity is the share of all active time marked Productive. Unknown time stays visible and does not count as Distraction. Idle and Maaya are excluded. Focus needs one minute of productive time. Discipline is completed goals divided by due goals. Focus estimates continuity using the longest productive stretch divided by total productive time. Recovery runs from the first distraction until productive work resumes. Idle, gaps and Maaya interrupt a stretch. These are estimates. Offline minutes are shown separately.</p></section>`
}
const field=(label,k,value,type='text',extra='')=>`<label>${label}<input name="${k}" type="${type}" value="${esc(value)}" ${extra}></label>`
const select=(label,k,opts,v)=>`<label>${label}<select name="${k}">${options(opts,v)}</select></label>`
const check=(label,k)=>`<label class="check"><input type="checkbox" name="${k}" ${p[k]?'checked':''}>${label}</label>`
function settings(){
 return `<form class="stack" id="prefs"><section class="stack"><h2>Appearance & routine</h2><div class="pair">${field('Your name','name',p.name,'text','maxlength="40" required')}${select('Appearance','theme',['Dark','Light','System'],p.theme)}
 <label>Accent<select name="accent">${['Lavender','Mint','Rose','Blue'].map((name,i)=>{let c=['#b7a5ff','#7edcca','#f5abbd','#92c5ff'][i];return `<option value="${c}" ${c===p.accent?'selected':''}>${name}</option>`}).join('')}</select></label>
 ${select('Reminder mode','mode',['Normal','Strict','Relax'],p.mode)}
 ${field('Daily distraction budget (min)','limit',p.limit,'number','required min=1 max=1440')}
 ${data.manual?'<input type="hidden" name="idle" value="120">':field('Idle threshold (seconds)','idle',p.idle,'number','required min=30 max=900')}
 ${field('Morning briefing','morning',p.morning,'time','required')}${field('Night review','night',p.night,'time','required')}
 ${field('Pomodoro length (min)','focusMinutes',p.focusMinutes,'number','required min=1 max=180')}</div>
 ${check('Carry unfinished one-time goals into today','roll')}${check('Hinglish reminders and daily reviews','alerts')}${check('Do not disturb','dnd')}
 <p>A review set after midnight includes the previous day and work since midnight. Strict repeats after 10 more distraction minutes. Normal reminds once. Relax skips distraction reminders.</p></section>
 <section class="stack"><h2>Tracking</h2>${data.platform?desktopNote():`${check('Read active Safari and Brave domains','sites')}
 <p>Optional Automation access reads the active URL, including private windows if exposed. Only the domain and Shorts/Reels label are saved. Other videos stay unclassified until you choose a category. ${p.sites?esc(data.siteStatus):''}</p>`}
 <button class="primary" type="submit">Save settings</button></section></form>
 <section class="stack"><h2>Reminder check</h2><p id="permissionStatus">${esc(!p.alerts?'Enable Hinglish reminders and save settings.':p.dnd?'Do not disturb is on.':data.notificationStatus||'Checking permission…')}</p><div class="row">${btn(data.platform?'Test in-app reminder':'Send test notification','testAlert')}</div></section>
 ${data.platform?`<section class="stack"><h2>Local backups</h2><div class="row">${btn('Back up now','backup')}${btn('Show welcome','welcome')}</div><small>Manual snapshots include your planner and activity. See the README for the Backups folder.</small></section>`:`<section class="stack"><h2>Mac & backups</h2><div class="row">${btn(data.login?'Disable launch at login':'Enable launch at login','login')}${btn('Back up now','backup')}${btn('Show welcome','welcome')}</div><small>Seven daily snapshots are kept on this Mac. Manual backups are retained separately.</small></section>`}
 <section><h2>Excluded from future recording</h2>${p.exclude.map(id=>`<div class="line">${esc(id)} ${btn('Allow','allow','text',id)}</div>`).join('')||empty('Use Activity to exclude an app or site.')}</section>`
}
function render(){
 lastDraw=now
 $('nav').innerHTML=Object.entries(icons).map(([k,d])=>`<button data-do="${k}" aria-current="${page===k?'page':'false'}" class="${page===k?'selected':''}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>${k}</button>`).join('')
 $('#title').textContent=page==='Today'?'Hello, '+p.name:page
 $('#date').textContent=new Date(now).toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
 let t=date?at(date):now
 $('#content').innerHTML=({Today:()=>today(statsToday),Goals:()=>goals(t),Activity:()=>activity(date?stats(...range(t)):statsToday),Focus:focusPage,Settings:settings,Insights:()=>insights(),Review:()=>insights(true)})[page]()
}
function modal(html){let d=$('dialog');d.innerHTML=html;if(!d.open)d.showModal()}
function desktopNote(){
 const how=data.manual?'Start activity records the label you enter until you stop it. Idle time is included.':'Start tracking records foreground application names and idle time on '+esc(data.platform)+'. Browser time includes this dashboard.'
 return `<p>${how} Data stays on this computer. Closing the tab leaves recording running. Use Quit to stop Maaya. Reminders appear in this tab only.</p>`
}
function welcome(){
 modal(`<div class="stack"><img width="76" src="Maaya.png" alt=""><h2>Welcome to Maaya</h2>${data.platform?desktopNote():`<p>App names and active time are saved on this Mac while tracking is on. Closing the window keeps tracking running. Quit stops it. Website tracking and alerts are optional.</p>`}<p>Start by setting one goal and categorizing your most-used apps.</p>${btn('Open dashboard','begin','primary')}</div>`)
}
function editor(id,offline=false){
 let g=p.goals.find(x=>x.id===id)||{title:'',date:date||day(now),minutes:25,repeat:'Once',priority:1}
 modal(`<form class="stack" novalidate id="${offline?'log':'goal'}" data-id="${esc(id)}"><h2>${offline?'Offline time':id?'Edit goal':'New goal'}</h2>
 ${field('What will you do?','title',g.title,'text','required maxlength=100 autofocus')}
 ${field('Date','date',g.date,'date',offline?'required max="'+day(now)+'"':'required')}
 ${field('Minutes','minutes',g.minutes,'number','required min=1 max=1440')}
 ${offline?'':select('Repeat','repeat',['Once','Daily','Weekly','Monthly','Yearly','Habit'],g.repeat)+select('Priority','priority',['High','Medium','Low'],['High','Medium','Low'][g.priority])}
 <p class="danger" id="formError" role="alert"></p>
 <div class="row"><button class="primary" type="submit" data-do="saveEntry">${offline?'Save time':'Save goal'}</button><button type="button" data-do="cancel">Cancel</button>${id?`<button type="button" class="danger" data-do="delete" data-id="${esc(id)}">Delete</button>`:''}</div></form>`)
}
function submitForm(f){
 const v=Object.fromEntries(new FormData(f)),id=f.dataset.id||newID()
 if(f.id==='prefs'){
  for(let k of ['roll','sites','alerts','dnd'])v[k]=!!v[k]
  for(let k of ['focusMinutes','limit','idle'])v[k]=Number(v[k])
  if(v.morning===v.night){toast('Choose different briefing and review times.');return}
  if(v.alerts&&!p.alerts)send('permission')
  if(v.limit!==p.limit)for(const key of Object.keys(p.sent))if(/^limit[0-9]+$/.test(key))delete p.sent[key]
  dirty=false;Object.assign(p,v);applyTheme();confirmSave=true
 }else{
  const invalid=(name,message)=>{$('#formError').textContent=message;f.elements.namedItem(name).focus()}
  if(!v.title.trim())return invalid('title','Enter a goal or activity name.')
  if(!v.date||!Number.isFinite(at(v.date))||day(at(v.date))!==v.date)return invalid('date','Choose a valid date.')
  if(f.id==='log'&&v.date>day(now))return invalid('date','Offline time cannot be in the future.')
  if(!Number.isInteger(Number(v.minutes))||Number(v.minutes)<1||Number(v.minutes)>1440)return invalid('minutes','Use a whole number from 1 to 1440 minutes.')
  v.title=v.title.trim();v.id=id;v.minutes=Number(v.minutes)
  $('dialog').close()
  if(f.id==='goal'){
    v.priority=['High','Medium','Low'].indexOf(v.priority)
    commitGoal(v);return
  }
  p.offline.push(v);date=v.date;saveNote='Offline time saved'
 }
 save();render()
}
document.addEventListener('submit',e=>{e.preventDefault();submitForm(e.target)})
$('dialog').addEventListener('cancel',e=>{if(!p.started)e.preventDefault()})
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-do]');if(!b)return
 e.preventDefault()
 let {do:op,id=''}=b.dataset
 if(Object.hasOwn(icons,op))return go(op)
 if(dirty&&['allow','welcome','session','end','start','backup'].includes(op)){toast('Save your changes first.');return}
 switch(op){
 case 'categorize':{
   let t=page==='Today'?statsToday:report().s
   let app=t.apps.find(a=>a.cat==='Unknown')
   if(!app)return
   modal(`<div class="stack"><h2>Categorize activity</h2><p>These rules apply to all dates. ${data.platform?'Choose the category for each activity.':'A browser rule only affects time without a site.'}</p>${t.apps.filter(a=>a.cat==='Unknown').map(a=>`<label>${esc(a.name)} · ${fmt(a.seconds)}<select data-assign="${esc(a.id)}">${options(cats,a.cat)}</select></label>`).join('')}${btn('Apply categories','applyCategories','primary')}${btn('Cancel','cancel')}</div>`)
   return
 }
 case 'applyCategories':
   for(const box of document.querySelectorAll('dialog [data-assign]'))if(box.value!=='Unknown')p.rules[box.dataset.assign]=box.value
   $('dialog').close();statsToday=current();confirmSave=true;break
 case 'webSettings':go('Settings');$('[name=sites]').scrollIntoView({block:'center'});$('[name=sites]').focus();return
 case 'testAlert':
   if(dirty||!p.alerts||p.dnd||(data.paused&&!data.manual)){toast(dirty?'Save settings first.':!p.alerts?'Enable reminders first.':p.dnd?'Turn off Do not disturb first.':'Resume tracking first.');return}
   if(data.notificationStatus?.startsWith('Blocked')){toast(data.notificationStatus);return}
   if(data.notificationStatus?.startsWith('Permission not requested')){send('permission');toast('Allow notifications and test again.');return}
   send('testAlert');return
 case 'retrySave':save();return
 case 'discard':$('dialog').close();dirty=false;go(id);return
 case 'pause':send('pause');return
 case 'welcome':welcome();return
 case 'begin':p.started=true;$('dialog').close();break
 case 'cancel':$('dialog').close();return
 case 'saveEntry':submitForm(b.closest('form'));return
 case 'toggleGoal':{
  const key=date||day(now),g=p.goals.find(x=>x.id===id)
  if(g)changeGoal(id,key,!g.done.includes(key))
  return
 }
 case 'preset':commitGoal({id:newID(),date:date||day(now),title:id,minutes:id==='Study'?25:20,priority:1,repeat:'Once'});return
 case 'add':case 'edit':case 'offline':editor(id,op==='offline');return
 case 'removeOffline':case 'delete':
   modal(`<div class="stack"><h2>Delete this ${op==='delete'?'goal and completion history':'offline entry'}?</h2>${btn('Delete permanently',op==='delete'?'dropGoal':'dropLog','danger',id)}${btn('Cancel','cancel')}</div>`);return
 case 'dropGoal':case 'dropLog':{let k=op==='dropGoal'?'goals':'offline';p[k]=p[k].filter(x=>x.id!==id);$('dialog').close();break}
 case 'detail':page='Activity';date=id;selected='';search='';$('main').scrollTop=0;break
 case 'tomorrow':go('Goals');date=day(add(now,1));render();return
 case 'more':limit+=100;break
 case 'reset':date='';selected='';search='';limit=50;render();return
 case 'start':toggleFocus();return
 case 'session':start(id);break
 case 'end':stop();break
 case 'schedule':if(p.schedule!==$('#schedule').value)delete p.sent.schedule;dirty=false;p.schedule=$('#schedule').value;confirmSave=true;break
 case 'unschedule':dirty=false;p.schedule='';delete p.sent.schedule;break
 case 'login':case 'backup':send(op);return
 case 'exclude':p.exclude=[...new Set([...p.exclude,id])];toast('Future recording excluded');break
 case 'allow':p.exclude=p.exclude.filter(x=>x!==id);break
 case 'pdf':send('pdf',{text:reviewLines(report()).join('\n\n')});return
 case 'csv':{let {s}=report();send('csv',{text:csv([['Name','Category','Seconds','Visits'],...s.apps.map(x=>[x.name,x.cat,Math.round(x.seconds),x.visits])])});return}
 }
 save();render()
})
document.addEventListener('input',e=>{if(e.target.closest('#prefs')||e.target.id==='schedule')dirty=true;if(e.target.id==='search'){search=e.target.value;$('#rows').innerHTML=appRows(date?stats(...range(at(date)),live.length?[...events,live]:events):statsToday,false)}})
document.addEventListener('change',e=>{
 let el=e.target,v=el.value
 if(el.closest('#prefs')||el.id==='schedule')dirty=true
 if(el.id==='datePick'){date=v;selected='';search='';limit=50}
 else if(el.id==='period')unit=v
 else if(el.id==='filter')selected=v
 else if(el.dataset.task)return changeGoal(el.dataset.task,el.dataset.day,el.checked)
 else if(el.dataset.rule)p.rules[el.dataset.rule]=v
 else return
 save();statsToday=current();render()
})
function nightSummary(t,overnight){
 const reference=overnight?add(midnight(now),-1):midnight(now)
 const summary=overnight?stats(reference,now,live.length?[...events,live]:events):t
 const goals=tasks(reference),done=goals.filter(g=>g.done.includes(day(reference))).length
 const bits=[overnight?'Kal se ab tak':'Aaj',fmt(summary.totals.Productive)+' productive',fmt(summary.totals.Distraction)+' distraction']
 if(goals.length)bits.push(done+'/'+goals.length+' goals complete')
 const prefix=new Date(reference).getDay()===0?'Sunday review. ':''
 const end=new Date(add(reference,1)).getDate()===1?' Monthly report bhi ready hai.':' Ab araam karo.'
 return prefix+bits.join(' · ')+'.'+end
}
function checkAlerts(t){
 const available=data.manual||(!data.paused&&data.status==='Tracking')
 let key=day(now),clock=time(now)
 if(p.sent.day!==key){p.sent={day:key,last:p.sent.last||0};save()}
 function fire(k,text,force=false){
  if(p.sent[k]||p.dnd||!p.alerts||!available||data.notificationStatus?.startsWith('Blocked')||data.notificationStatus?.startsWith('Permission not requested'))return
  if(!force&&(p.session||now-(p.sent.last||0)<600000))return
  p.sent[k]=true;p.sent.last=now;save();send('notify',{text});toast(text)
 }
 if(p.session&&now>=p.session.end){
  let type=p.session.type, late=now-p.session.end>120000
  stop(!late)
  if(!late){fire('session'+now,type+' complete. Ab thoda rest lo.',true);return}
 }
 if(p.schedule&&available&&clock===p.schedule&&!p.sent.schedule&&!p.session){p.sent.schedule=true;start('Pomodoro')}
 if(!p.alerts||p.dnd)return
 const overnight=p.night<p.morning
 const nightWindow=overnight?(clock>=p.night&&clock<p.morning):clock>=p.night
 if(nightWindow){
  const minutes=x=>Number(x.slice(0,2))*60+Number(x.slice(3))
  const id='review-'+day(overnight?add(midnight(now),-1):now)
  if(minutes(clock)-minutes(p.night)<=90&&!p.sent[id]&&available)fire(id,nightSummary(t,overnight),true)
  return
 }
 if(!overnight&&clock<p.morning)return
 if(overnight&&clock<p.morning&&clock<p.night&&p.mode==='Relax')return
 let distractions=t.totals.Distraction/60
 if(p.session&&p.session.type!=='Break'&&p.mode!=='Relax'&&t.segments.at(-1)?.cat==='Distraction'&&t.segments.at(-1)?.e>=now-2000&&now-Math.max(p.session.start,t.segments.at(-1).s)>30000){
  fire('focus'+p.session.start,'Focus session chal raha hai. Reels baad mein, abhi apna goal complete karo.',true)
 }
 if(!p.session&&p.mode!=='Relax'&&distractions>=p.limit&&t.segments.at(-1)?.cat==='Distraction'&&t.segments.at(-1)?.e>=now-2000){
  const level=p.mode==='Strict'?Math.floor((distractions-p.limit)/10):0
  // The first limit must not be suppressed by a morning briefing.
  fire('limit'+level,advice(t),true)
 }
 if(clock>=p.morning&&clock<'12:00')fire('morning','Good morning, '+p.name+'. '+advice(t))
 if(t.currentRun>=7200)fire('break','Do ghante ka focus complete. Thoda stretch kar lo.')
 let list=tasks(now),left=list.filter(x=>!x.done.includes(key))
 if(list.length&&!left.length)fire('done','Saare goals complete, '+p.name+'! Enjoy karo.')
 if(clock>=p.morning&&clock>='13:00'&&left.some(x=>/study|padhai|revision|exam|dsa/i.test(x.title)))fire('study','Padhai ka goal pending hai. 25 min ka focus session karo.')
 if(clock>=p.morning&&clock>='18:00'&&left.some(x=>/short|video|content|reel/i.test(x.title)))fire('create','Aaj ka content pending hai. Ek Short bana lo.')
 if(clock>=p.morning&&clock>='17:00'&&left.length)fire('pending','Abhi '+left[0].title+' baaki hai. 15 minute se shuru karo.')
}
matchMedia('(prefers-color-scheme: light)').addEventListener('change',applyTheme)
send('ready')
