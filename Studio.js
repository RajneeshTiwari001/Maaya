'use strict'
let workspaceTab='code', docs=[],selectedDoc=0,selectedLine=1,reviewQuestion='',editKind=''
const workplace=()=>state.work||{sessions:[],jobs:[],analytics:{},style:'Balanced',language:'Hinglish',eco:false}
const studioTabs={code:['Code','code'],career:['Internships','job'],creator:['YouTube','recording'],routines:['Routines','settings']}
const silentTime=t=>new Date(t*1000).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})
function studio(){
 const bar='<div class="subnav" role="group" aria-label="Studio view">'+Object.entries(studioTabs).map(([k,[name,icon]])=>btn('section',name,icon,k===workspaceTab?'selected':'',k)).join('')+'</div>'
 return bar+({code:codeStudio,career:careerStudio,creator:creatorStudio,routines:routinesStudio})[workspaceTab]()
}
function jumpStudio(tab){
 workspaceTab=tab;go('studio')
}
function checkpointCard(){
 const recent=workplace().sessions[0]
 if(!recent)return ''
 return panel('<div class="row wrap">'+tile('focus')+'<div class="grow"><div class="cap">Continue · '+esc(silentTime(recent.at))+'</div><h3>'+esc(recent.topic)+'</h3><p>'+esc(recent.next)+'</p></div>'+btn('ask','Recap','chat','secondary','where was I?','',state.paused||state.busy)+btn('continue','Start 25 min','play','primary',recent.id,'',state.paused||!!state.timer)+'</div>','resume')
}
function checkpointList(){
 const items=workplace().sessions
 const cards=items.map((s,i)=>'<details class="checkpoint" '+(i===0?'open':'')+'><summary>'+esc(s.topic)+' <small>'+esc(silentTime(s.at))+'</small></summary><p><b>Progress</b> · '+esc(s.progress)+'</p>'+(s.blocker?'<p><b>Blocker</b> · '+esc(s.blocker)+'</p>':'')+'<p><b>Next</b> · '+esc(s.next)+'</p><div class="row wrap">'+btn('continue','Resume · 25 min','play','secondary',s.id,'',state.paused||!!state.timer)+btn('checkpoint','Edit','edit','link',s.id)+btn('forget','Delete checkpoint','delete','icon compact right','session',s.id)+'</div></details>').join('')
 return panel(title('Session checkpoints','Save where you stopped. The latest 40 stay on this Mac.',btn('checkpoint','Save progress','plus','secondary'))+cards)
}
function preferencePanel(){
 function select(k,caption,choices){
  return '<label class="grow">'+caption+'<select data-setting="'+k+'">'+choices.map(v=>'<option '+(v===workplace()[k]?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
 }
 return panel(title('Coaching preferences','Current recall mode · '+(state.recallStatus||'Automatic'))+'<div class="row">'+select('language','AI reply language',['Hinglish','English','Hindi'])+select('style','Teaching style',['Balanced','Short hints','Detailed','Interview'])+'</div>')
}
function codeStudio(){
 const paused=state.paused, doc=docs[selectedDoc]
 const heading=title('Code review','Select up to five source files. Code stays in memory for this session.',btn('chooseCode',doc?'Replace files':'Choose files','code','primary','','',paused||state.busy))
 if(!doc)return panel(heading+'<div class="empty"><div class="glyph">'+ic('code')+'</div><h2>Bring a problem you’re stuck on.</h2><p>Start with a local check, pick a line and ask for one hint. Maaya never runs or edits your code.</p><div class="row wrap">'+['Java','JavaScript','TypeScript','Python','Swift','C / C++'].map(tag).join('')+'</div></div><p class="sm">UTF-8 · 120 KB per file. Remove private data and credentials first. Checks for common patterns work offline.</p>')
 const files=docs.map((d,i)=>btn('switchFile',d.name,'',i===selectedDoc?'secondary activefile':'link',i)).join('')
 const options=doc.findings.map(h=>'<button class="finding '+(h.line===selectedLine?'current':'')+'" data-a="reviewLine" data-v="'+h.line+'"><span class="cap">L'+h.line+'</span><b>'+esc(h.title)+'</b><small>'+esc(h.question)+'</small></button>').join('')
 const goto='<form id="jumpLine" class="row"><label for="jump">Go to line</label><input id="jump" type="number" min="1" max="'+doc.lines.length+'" value="'+selectedLine+'" required><button class="secondary compact">Go</button></form>'
 const sample=excerpt(doc,selectedLine).split('\n').map(line=>'<span class="'+(parseInt(line,10)===selectedLine?'chosen':'')+'">'+esc(line)+'</span>').join('\n')
 return panel(heading+'<div class="row wrap">'+files+btn('discardCode','Remove files','close','link right')+'</div>')+
 '<div class="review-grid"><div class="panel review-notes"><h3>Things to check</h3><p class="sm">Hints, not confirmed errors</p>'+(options||'<p>No matching patterns. Pick a line to investigate.</p>')+'</div>'+
 panel('<div class="row wrap"><h3 class="grow">'+esc(doc.name)+'</h3>'+goto+'</div><pre id="preview">'+sample+'</pre><p class="sm">Ask for a hint sends this excerpt and your question to the local model. Review the text before sharing.</p><div class="row review-input"><input id="reviewQ" aria-label="Review question" maxlength="450" value="'+esc(reviewQuestion)+'" placeholder="What should I trace here?">'+btn('inspectLine','Ask for a hint','star','primary','','',state.busy||paused)+'</div>')+'</div>'
}
function careerStudio(){
 const jobs=workplace().jobs,stages=['Saved','Applied','Interview','Offer','Closed']
 const active=jobs.filter(j=>!['Closed','Offer'].includes(j.stage))
 const due=j=>j.due>0&&j.due<=Date.now()/1000
 const sorted=jobs.slice().sort((a,b)=>(a.due||Infinity)-(b.due||Infinity))
 const gaps=new Map()
 for(const j of active)for(const skill of new Set(j.skills.split(',').map(s=>s.toLowerCase().trim()).filter(Boolean)))gaps.set(skill,(gaps.get(skill)||0)+1)
 const common=[...gaps].sort((a,b)=>b[1]-a[1]).slice(0,6)
 return panel(title('Internships','Track opportunities and schedule follow-ups. Nothing gets sent automatically.',btn('jobForm','Add role','plus','primary'))+
 '<div class="funnel">'+stages.map(s=>'<div><small>'+s+'</small><strong>'+jobs.filter(j=>j.stage===s).length+'</strong></div>').join('')+'</div>')+
 (common.length?panel(title('Skills in active roles','Select a skill to add a practice task. Counts come from your entries.')+'<div class="row wrap">'+common.map(([k,n])=>btn('skill',k+' · '+n,'plus','pill',k)).join('')+'</div>'):'')+
 (jobs.length?sorted.map(j=>panel('<div class="row wrap">'+tile('job','blue')+'<div class="grow"><h2>'+esc(j.company)+'</h2><p>'+esc(j.role)+'</p></div>'+tag(j.stage)+btn('jobForm','Edit opportunity','edit','icon',j.id)+btn('forget','Delete opportunity','delete','icon','job',j.id)+'</div><div class="line"></div><div class="row wrap"><div class="grow"><small class="'+(due(j)?'overdue':'')+'">'+(j.due?(due(j)?'Follow-up due · ':'Follow up · ')+esc(silentTime(j.due)):'No follow-up set')+'</small><p>'+esc(j.skills)+'</p></div>'+btn('jobPrep','Practice interview','chat','secondary','',j.id,state.busy||state.paused)+'</div>')).join(''):
 panel('<div class="empty">'+tile('job','blue')+'<h2>Which role are you aiming for?</h2><p>Add a company, stage and required skills. Then practise a role-specific question or schedule your next follow-up.</p>'+btn('jobForm','Add your first role','plus')+'</div>'))
}
function creatorStudio(){
 const s=workplace().analytics
 const head=panel(title('YouTube Studio','Import an English, per-video Table data CSV. Only a summary and top titles are saved.',btn('chooseAnalytics',s.count?'Replace CSV':'Import CSV','download','primary','','',state.busy||state.paused))+
 '<div class="row wrap">'+btn('launch','Open Studio','out','link','studio')+btn('lookup','Public titles','refresh','link','','YouTube',state.busy||state.paused)+(s.count?btn('forget','Remove summary','delete','link right','analytics'):'')+'</div>')
 if(!s.count)return head+panel('<div class="empty">'+tile('recording','amber')+'<h2>Compare your videos</h2><p>Choose a date range in Studio and export the content table. Unzip it first. The CSV must include Video title and Views.</p><p>Watch time (hours) and Subscribers are optional.</p></div>')
 const metric=(name,value)=>panel('<small>'+name+'</small><h2>'+(value==null?'Unavailable':Number(value).toLocaleString('en-IN'))+'</h2>')
 const ranked=s.leaders.map((x,i)=>'<div class="ranking"><div class="row"><div class="grow">'+(i+1)+'. '+esc(x.title)+'</div><b>'+Number(x.views).toLocaleString('en-IN')+'</b></div><progress max="'+Math.max(1,s.leaders[0].views)+'" value="'+x.views+'"></progress></div>').join('')
 return head+'<div class="stats">'+metric('Views',s.views)+metric('Watch hours',s.hours)+metric(s.subsLabel,s.subs)+'</div>'+
 panel(title('Top videos by views','Imported '+silentTime(s.at)+' · '+s.count+' video rows · totals exclude the summary row')+ranked)+
 panel(title('Next experiment',s.timeLeader?'Watch time leader · '+s.timeLeader:'',btn('creatorPrep','Plan a video','star','secondary','','',state.paused||state.busy))+'<p>'+esc(s.advice)+'</p>')
}
function routinesStudio(){
 const choices=[['study','code','Coding practice','Open VS Code and LeetCode. Start a 45-minute timer.',''],['career','job','Internship session','Open LinkedIn Jobs. Start a 25-minute timer.','blue'],['creator','recording','Recording setup','Open OBS and YouTube Studio. Mute coaching for 30 minutes. Start recording manually.','amber']]
 return panel(title('Mac routines','One click runs the listed steps. Existing timers stay active. No generated scripts.')+choices.map(([v,icon,h,p,color])=>'<div class="switchline">'+tile(icon,color)+'<div class="grow"><h3>'+h+'</h3><p>'+p+'</p></div>'+btn('runRoutine','Run','play','secondary',v,'',state.paused||state.busy)+'</div>').join(''))+
 panel(title('Daily briefing','Read your goal, last checkpoint, upcoming work, overdue reviews and career follow-ups together.',btn('ask','Show briefing','chat','primary','briefing','',state.busy||state.paused)))
}
function workForm(kind,id=''){
 const session=kind==='saveSession'
 const item=(session?workplace().sessions:workplace().jobs).find(x=>x.id===id)||{}
 const input=(name,label,max,placeholder='',required=true)=>'<label>'+label+'<input name="'+name+'" maxlength="'+max+'" value="'+esc(item[name]??'')+'" placeholder="'+esc(placeholder)+'" '+(required?'required':'')+'></label>'
 const fields=session?input('topic','Topic',70,'Java · 4Sum')+input('progress','Where did you stop?',240,'Sorted input and fixed the first two pointers')+input('blocker','Blocker · optional',180,'Duplicates after a match',false)+input('next','First step when you return',150,'Trace [2, 2, 2, 2, 2] by hand'):
 input('company','Company',70)+input('role','Role',90,'Frontend intern')+'<label>Stage<select name="stage">'+['Saved','Applied','Interview','Offer','Closed'].map(s=>'<option '+(item.stage===s?'selected':'')+'>'+s+'</option>').join('')+'</select></label>'+input('skills','Required skills · optional',200,'JavaScript, CSS, React',false)+'<label>Follow up · optional, local time<input type="datetime-local" name="date" value="'+dateInput(item.due)+'"></label><small>Offer and Closed stages clear the reminder.</small>'
 $('modal').innerHTML='<form id="workForm" class="stack"><h2>'+(session?'Session checkpoint':'Internship opportunity')+'</h2>'+fields+'<div id="formWarning" role="status"></div><div class="row">'+btn('cancel','Cancel','','secondary right')+'<button type="submit" class="primary">Save</button></div></form>'
 editKind=kind
 $('workForm').onsubmit=e=>{
  e.preventDefault()
  const fields=Object.fromEntries(new FormData(e.target))
  if(!session){fields.due=fields.date?new Date(fields.date).getTime()/1000:0;delete fields.date}
  bridge?.postMessage({action:kind,key:id,fields})
 }
 $('modal').showModal()
}
function workClick(a,v,k){
 switch(a){
 case 'section':jumpStudio(v);break
 case 'jobForm':workForm('saveJob',v);break
 case 'checkpoint':workForm('saveSession',v);break
 case 'continue':send('resumeSession','',v);break
 case 'skill':send('task','Practise '+v.slice(0,125)+' for an internship');break
 case 'forget':
  modalData={action:'erase',value:v,key:k}
  $('modal').innerHTML='<div class="stack"><h2>Remove '+({session:'checkpoint',job:'opportunity',analytics:'imported summary',hours:'focus pattern history'})[v]+'?</h2><p>This removes the saved item. Existing messages and backups may still contain a copy.</p><div class="row">'+btn('cancel','Cancel','','secondary right')+btn('confirm','Remove','','secondary danger')+'</div></div>'
  $('modal').showModal();break
 case 'reviewLine':selectedLine=Number(v);render();break
 case 'switchFile':selectedDoc=Number(v);selectedLine=docs[selectedDoc]?.findings[0]?.line||1;render();break
 case 'inspectLine':bridge?.postMessage({action:a,value:reviewQuestion,key:String(selectedDoc),fields:{line:selectedLine}});break
 case 'pin':form('note','','Keep a note','Review and edit before saving',state.chat[Number(v)].text.slice(0,240),240);break
 default:return false
 }
 return true
}
function workEvent(kind,data){
 if(kind==='documents'){
  docs=data;selectedDoc=0;selectedLine=docs[0]?.findings[0]?.line||1;reviewQuestion=''
  if(state&&view==='studio')render()
 }else if(kind==='saved'&&editKind===data&&$('modal').open){$('modal').close()}
}
function wireStudio(){
 if($('jumpLine')){
  $('jumpLine').onsubmit=e=>{e.preventDefault();selectedLine=Number($('jump').value);render()}
  $('reviewQ').oninput=e=>reviewQuestion=e.target.value
  const active=$('preview').querySelector('.chosen')
  if(active)$('preview').scrollTop=active.offsetTop-$('preview').clientHeight/2
 }
}
