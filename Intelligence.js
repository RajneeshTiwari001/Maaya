// Shared offline rules, also loaded in JavaScriptCore. No network, DOM or model calls.
'use strict'
function normalWords(text) {
 return String(text||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()
}
function studioStats(source) {
 const fail=error=>({error})
 if(!source||source.length>1500000)return fail('Choose a Studio Table data CSV under 1.5 MB.')
 const rows=[]
 let row=[],field='',quoted=false,closed=false
 const csv=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')+'\n'
 for(let i=0;i<csv.length;i++){
  const c=csv[i]
  if(quoted){
   if(c!=='"')field+=c
   else if(csv[i+1]==='"'){field+='"';i++}
   else{quoted=false;closed=true}
  }else if(c===','||c==='\n'){
   row.push(field.trim());field='';closed=false
   if(row.length>150||rows.length>10000)return fail('Too many rows or columns.')
   if(c==='\n'){if(row.some(Boolean))rows.push(row);row=[]}
  }else if(c==='"'&&!field&&!closed)quoted=true
  else if(closed||c==='"')return fail('Unexpected quotes in this CSV.')
  else field+=c
 }
 if(quoted||rows.length<2)return fail('The table is empty or incomplete.')
 const headers=rows.shift().map(normalWords)
 const find=(...names)=>headers.findIndex(x=>names.includes(x))
 const title=find('video title','content title'),views=find('views')
 const id=find('content','video id'),hours=find('watch time hours'),subs=find('subscribers','subscribers gained')
 if(title<0||views<0||headers.filter(x=>x==='views').length!==1)return fail('Use the English, comma-separated Content table with Video title and Views columns.')
 const videos=[],seen=new Set()
 const number=(text,signed=false)=>{
  if(!text||!/^[-+]?(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]+)?$/.test(text))return null
  const n=Number(text.replace(/,/g,''))
  return Number.isFinite(n)&&Math.abs(n)<1e12&&(signed||n>=0)?n:null
 }
 for(const cells of rows){
  if(cells.length!==headers.length)return fail('Inconsistent column count. Export the table again.')
  const label=cells[title],videoID=id>=0?cells[id]:''
  if(/^total$/i.test(videoID)||(!videoID&&/^total$/i.test(label)))continue
  const v=number(cells[views]),h=number(cells[hours]),s=number(cells[subs],true)
  if(!label||!Number.isSafeInteger(v))return fail('A video title or view count is missing or invalid.')
  if(videoID&&seen.has(videoID))return fail('Duplicate content ID. Use one row per video.')
  if(videoID)seen.add(videoID)
  videos.push({title:label.replace(/\s+/g,' ').slice(0,160),views:v,hours:h,subs:Number.isInteger(s)?s:null})
 }
 if(!videos.length)return fail('No individual videos were found.')
 const total=k=>videos.every(v=>v[k]!==null)?videos.reduce((a,v)=>a+v[k],0):null
 const all=total('views'),time=total('hours'),followers=total('subs')
 if(!Number.isSafeInteger(all))return fail('View total is too large.')
 const ranked=videos.slice().sort((a,b)=>b.views-a.views)
 const bestTime=time===null?null:videos.slice().sort((a,b)=>b.hours-a.hours)[0]
 const advice=all===0?'There are no views in these rows yet. Check the date range before choosing a topic.':
   time>0&&bestTime!==ranked[0]?'The leaders for views and watch time differ. Try the opening from the top-viewed video with the topic of the watch-time leader.':
   'Try a follow-up on the most-viewed topic. Change just the opening and compare the same number of days after publication.'
 return {count:videos.length,views:all,hours:time===null?null:Number(time.toFixed(2)),subs:followers,
  subsLabel:headers[subs]==='subscribers gained'?'Subscribers gained':'Net subscribers',leaders:ranked.slice(0,5),
  timeLeader:time>0?bestTime.title:'',advice}
}
function studioReport(s){
 if(!s?.count)return 'No Studio export saved. Open Studio → YouTube to import your table.'
 return ['Your saved CSV · '+s.count+' video rows · '+s.views+' views',
  s.hours==null?'Watch time unavailable':s.hours+' watch hours',
  s.subs==null?'Subscriber change unavailable':s.subsLabel+' · '+s.subs,
  ...s.leaders.map((v,i)=>(i+1)+'. '+v.title+' · '+v.views+' views'),s.advice].join('\n')
}
function hasSensitiveSource(s){
 return /-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:gh[pousr]_|github_pat_|sk-(?:proj-)?[\w-]{10,}|AKIA[A-Z0-9]{16}|AIza[\w-]{20,}|xox[baprs]-|Bearer\s+\S+)|(?:password|passwd|api[_-]?key|access[_-]?token|client[_-]?secret|private[_-]?key|authorization|auth[_-]?token|refresh[_-]?token|database_url|cookie|secret)["']?\s*[:=]\s*["'\x60]?[^\s"';,]{3,}|\b\w+:\/\/[^\s/]+:[^\s/]+@/i.test(s)
}
// Only report review prompts, never an assertion that the code failed.
function inspectSource(name,source){
 if(!source||source.length>120000||source.includes('\0')||hasSensitiveSource(source))return {error:'Empty, too large, binary, or possible credentials. Choose a smaller, sanitized source file.'}
 const lines=source.replace(/\r\n?/g,'\n').split('\n'),findings=[]
 if(lines.some(l=>l.length>1600)||lines.length>5000)return {error:'Pick readable source under 5,000 lines, without minified lines.'}
 const java=/\.java$/i.test(name),js=/\.[mc]?[jt]sx?$/i.test(name),py=/\.py$/i.test(name)
 const rules=[
  [true,/\b(?:for|while)\s*\([^)]*<=\s*\w+\.length\b/,'Boundary check','When the index equals length, what happens on the very next array access? Test one element.'],
  [java,/\b(?:int|long)\s+\w+\s*=\s*\w+\[[^\]]+\]\s*\+\s*\w+\[/,'Integer range','Try values near Integer.MAX_VALUE. Which type evaluates the first addition before assignment?'],
  [java,/\b(?:\w+)\s*(?:==|!=)\s*"[^"]*"/,'String comparison','Do two separately constructed strings with the same text share a reference?'],
  [java,/\b(?:left|low)\s*<\s*(?:right|high)\b/,'Pointer progress','Trace the equality branch with four equal elements. Does every path advance a pointer or exit?'],
  [js,/\.forEach\s*\(\s*async\b/,'Async ordering','What is complete when forEach returns? Try logging before and after the first await.'],
  [js,/\.sort\s*\(\s*\)/,'Default ordering','If these are numbers, predict the order of [2, 10, 1] before running the sort.'],
  [js,/\bJSON\.parse\s*\(/,'Stored data','Try malformed JSON and a missing key. Which path recovers safely?'],
  [js,/\.addEventListener\s*\(/,'Listener lifetime','If this setup runs twice, can one click trigger two handlers? Trace the node lifetime.'],
  [py,/^\s*def\s+.*=\s*(?:\[\]|\{\})/,'Shared default','Call the function twice without this argument. Is the same object reused?'],
  [true,/\b(?:TODO|FIXME)\b/,'Open item','What minimal input would demonstrate that this item is resolved?']
 ]
 for(let i=0;i<lines.length&&findings.length<14;i++){
  const line=lines[i]
  for(const [enabled,pattern,title,question] of rules){
   if(!enabled||!pattern.test(line))continue
   if(title!=='Open item'&&/^\s*(?:\/\/|\*|#)/.test(line))continue
   findings.push({line:i+1,title,question});break
  }
 }
 return {name,lines,findings}
}
function excerpt(doc,line){
 if(!doc?.lines?.length||!Number.isInteger(line)||line<1||line>doc.lines.length)return ''
 const fmt=i=>String(i+1).padStart(3,' ')+'  '+doc.lines[i]
 let start=line-1,end=start,size=fmt(start).length
 for(let i=1;i<=15;i++){
  for(const n of [line-1-i,line-1+i]){
   if(n<0||n>=doc.lines.length||n<start-1||n>end+1)continue
   const cost=fmt(n).length+1
   if(size+cost>3600)continue
   size+=cost;start=Math.min(start,n);end=Math.max(end,n)
  }
 }
 return doc.lines.slice(start,end+1).map((_,i)=>fmt(i+start)).join('\n')
}
function deskIntent(q){
 const s=normalWords(q)
 if(/^(?:where (?:was i|did i (?:stop|leave off))|resume(?: work)?|continue session|last session|kal kaha[n]? (?:tha|ruka tha|chhoda tha)|last checkpoint|kaha[n]? (?:tak|se) (?:kiya tha|karna hai|pahuncha tha))$/.test(s))return 'resume'
 if(/^(?:brief|briefing|morning brief|daily brief|aaj ka plan|plan my day|aaj kya karna hai)$/.test(s))return 'brief'
 if(/^(?:my )?(?:internships?|applications?|job tracker|career)(?: stats| status| tracker| follow ups)?$/.test(s))return 'jobs'
 if(/^(?:my |meri |mere )?(?:youtube|yt|studio|channel)(?: studio)? (?:analytics|stats|views|report|performance|watch time|ka data|ka report|kitne views)(?: batao)?$/.test(s))return 'analytics'
 return ''
}
function buildBrief(items,work,goal,now,mode){
 const latest=work.sessions[0]
 const resume=latest?'Last checkpoint · '+latest.topic+'\nProgress · '+latest.progress+(latest.blocker?'\nBlocked on · '+latest.blocker:'')+'\nNext · '+latest.next:''
 if(mode==='resume')return resume||'Save a checkpoint under Memory to continue a session later.'
 const open=work.jobs.filter(j=>!['Offer','Closed'].includes(j.stage))
 const follow=open.filter(j=>j.due&&j.due<=now).sort((a,b)=>a.due-b.due)
 if(mode==='jobs')return [work.jobs.length+' opportunities · '+open.length+' active · '+follow.length+' follow-ups due',
 ...open.slice(0,8).map(j=>j.company+' · '+j.role+' · '+j.stage)].join('\n')
 if(mode==='analytics')return studioReport(work.analytics)
 const reviews=items.filter(t=>t.done&&t.reviewAt>0&&t.reviewAt<=now)
 const pending=items.filter(t=>!t.done).sort((a,b)=>(a.due||Infinity)-(b.due||Infinity))
 const lines=[goal?'Goal · '+goal:'',follow[0]?'Follow up · '+follow[0].company+' · '+follow[0].role:'',
 reviews[0]?'Revise · '+reviews[0].title:'',resume,pending.length?'Plan · '+pending.slice(0,3).map(x=>x.title).join(' → '):''].filter(Boolean)
 return lines.join('\n')||'No open plan yet. Add a task or save your first checkpoint.'
}
function newTests(){
 const doc=inspectSource('Demo.java','int sum = nums[i] + nums[j];')
 return doc.findings?.[0]?.line===1&&studioStats('Video title,Views\nDemo,12').views===12&&deskIntent('where was I?')==='resume'
}
if(typeof module!=='undefined')module.exports={normalWords,studioStats,studioReport,inspectSource,excerpt,hasSensitiveSource,deskIntent,buildBrief,newTests}
function isContinuation(q){
 return /^(?:next|ok|why|how|kyu|kyun|kaise|phir|fir|aur|samajh|samjha|iska|ye|that|it|what about|can you|give me|explain|again|hint|more|simpler|example|dry run|detail|in detail|ab kya|another|try|nahi|show me|i think|because|yes|no)\b/.test(normalWords(q))
}
if(typeof module!=='undefined')module.exports.isContinuation=isContinuation
