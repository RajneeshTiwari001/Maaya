// Stateless, data-only rules. The only native bridge is a list of pure named functions.
function norm(t) {
 return String(t||'').normalize('NFKC').toLowerCase().replace(/[\s\p{P}\p{S}]+/gu,' ').trim()
}
function safeWindow(app,title){
 const s=(app+' '+title).toLowerCase()
 return !/(private browsing|private window|incognito|inprivate|1password|bitwarden|keychain|passwords?|authenticator|one.time (?:password|code)|banking|\bbank\b|checkout|payments?|credit card|passcode|sign[ -]?in|log[ -]?in|\bupi\b|\botp\b|wallet|\bmail\b|gmail|outlook|whatsapp|telegram|messages|signal messenger|facetime|zoom.us|microsoft teams|meet.google|google meet|system settings|terminal|iterm|secure shell|मेरा पासवर्ड|पासवर्ड)/i.test(s)
}
function cleanScreen(text){
 const s=String(text||'')
 if(!safeWindow('',s)||/\b(?:api[ _-]?key|secret key|access token|bearer |sk-[a-z0-9]{10}|ghp_|BEGIN PRIVATE KEY|private tab|private mode)/i.test(s))return ''
 return s.replace(/https?:\/\/[^\s]+/gi,' ').replace(/[^\s]+@[^\s]+/g,' ').replace(/(?:\d[ -]*){7,}/g,' ').replace(/[\w-]{34,}/g,' ').slice(-2400).trim()
}
function projectType(t){
 const s=norm(t)
 let kind=''
 if(/youtube studio|video details|channel analytics/.test(s))kind='YouTube Studio'
 if(/davinci resolve|capcut|final cut|premiere pro|video editor|editing timeline/.test(s))kind='Video editing'
 if(/thumbnail design|edit thumbnail|make a thumbnail|थंबनेल बन/.test(s))kind='Thumbnail'
 if(/video script|youtube script|स्क्रिप्ट लिख/.test(s))kind='Video script'
 if(/obs studio|recording setup/.test(s))kind='Recording setup'
 if(!kind)return ''
 const topic=['javascript','leetcode','dsa','internship'].find(x=>s.includes(x))
 return topic?topic.toUpperCase()+' · '+kind:kind
}
function activity(t){
 const s=norm(t)
 if(projectType(t))return 'creator'
 if(/youtube studio|editing timeline|davinci resolve|final cut|obs studio|capcut|premiere pro|video editor|thumbnail design|make a thumbnail|video script|youtube script|youtube analytics|channel analytics|content creation|recording setup|स्क्रिप्ट लिख|वीडियो बनाना/.test(s))return 'creator'
 if(/geeksforgeeks|nullpointerexception|indexoutofboundsexception|stackoverflowerror|leetcode|typeerror|referenceerror|syntaxerror|stack overflow|github|visual studio code|xcode|tutorial|lecture|assignment|revision|student portal|coursework|programming|debugging|javascript|coding|internship|study plan|job application|डेटा स्ट्रक्चर|पढ़ाई/.test(s))return 'work'
 if(/(?:instagram|facebook) reels|reels instagram|youtube shorts|shorts youtube|swipe up for more|netflix watch|watch now netflix|trending memes|funny memes|celebrity gossip|time ?pass (?:kar|ke|jokes)|tell me (?:another |a )?(?:joke|funny story)|aur chutkule|और चुटकुले|चुटकुला सुनाओ|टाइम पास करो/.test(s))return 'fun'
 return 'unknown'
}
function advance(prev,seconds,label,now,muted,limit=25){
 const p={...prev}
 const dt=Math.max(0,Math.min(seconds,55))
 if(muted||label==='creator'||label==='work'||seconds>70||seconds<0){
   p.run=0;p.gap=0;return {...p,nudge:false}
 }
 if(label==='fun'){p.run+=dt;p.gap=0;p.fun+=dt}
 else {p.gap+=dt;if(p.gap>=90)p.run=0}
 p.nudge=p.run>=limit*60&&now>=p.until&&label==='fun'
 if(p.nudge){p.until=now+1800;p.run=0}
 return p
}
function recordingName(file) {
 return /^(?:screen ?recording|screenrecord|screen capture|movie recording|audio recording|new recording|obs[ _-]|recording[ _.-]|zoom_[0-9]|स्क्रीन रिकॉर्डिंग|\d{4}-\d\d-\d\d[ _]\d\d[-.]\d\d[-.]\d\d)/i.test(file)
}
function hint(t){
 const s=norm(t)
 if(/nullpointerexception/.test(s))return 'Stack trace mein apni pehli line dekho. Dot se pehle kaunsa reference null ho sakta hai?'
 if(/indexoutofboundsexception|index out of bounds/.test(s))return 'Last valid index aur loop ki stopping condition compare karo. Empty input par kya hoga?'
 if(/maximum call stack|stackoverflowerror/.test(s))return 'Base case likho. Har recursive call uske kareeb ja rahi hai?'
 if(/typeerror|cannot read properties/.test(s))return 'Error wali line se pehle value aur typeof check karo. Kya kisi step par undefined aa raha hai?'
 if(/referenceerror|is not defined/.test(s))return 'Variable ki spelling aur scope check karo. Jahan use hua hai, wahan declaration accessible hai?'
 if(/syntaxerror|unexpected token/.test(s))return 'Reported line ke just upar brackets aur quotes pair karke dekho.'
 if(/time limit exceeded/.test(s))return 'Worst case input par loop kitni baar chal raha hai? Repeated lookup ko map se replace kar sakte ho?'
 if(/wrong answer|test failed|assertionerror/.test(s))return 'Sabse chhota failing input lo. Har step par expected aur actual state compare karo.'
 return ''
}
function selfTest(){
 return directReply('Namaste! Test')==='Test' && !safeWindow('Safari','Private Browsing') && activity('YouTube Studio')==='creator' &&
  activity('YouTube Shorts')==='fun' && activity('ChatGPT')==='unknown' &&
  advance({run:1470,gap:0,fun:1470,until:0},30,'fun',5000,false).nudge && !!hint('TypeError')
}
if(typeof module!=='undefined')module.exports={directReply,safeWindow,cleanScreen,activity,advance,recordingName,projectType,hint,selfTest}

// Remove salutation prefixes only. Leave quoted examples and code alone.
function directReply(raw){
 let s=String(raw||'').trim().replace(/^(?:\*\*)?Maaya(?:\*\*)?\s*:\s*/i,'')
 const prefix=/^(?:\*{0,2})(?:namast[eéy]+|namaskar|नमस्ते|नमस्कार|hello|hey|hi)(?![\p{L}\p{M}\p{N}_])(?:\*{0,2})(?:[,\s]+(?:friend|दोस्त)(?:\s+ji)?(?![\p{L}\p{M}\p{N}_]))?[\s!,.।:–—*🙏👋😊\uFE0F]*/iu
 while(prefix.test(s)){
   const next=s.replace(prefix,'')
   if(/^(?:ka |ko |word |means |kaise |का |को |is |function |variable |world\b)/i.test(next))break
   s=next
 }
 return s.trim()
}

// AppKit uses a bottom-left origin, including on displays with negative origins.
function panelFrame(left,bottom,right,top,anchorX,buttonBottom){
 const gap=8
 const width=Math.min(400,right-left-2*gap)
 const ceiling=Math.min(top,buttonBottom)-gap
 const height=Math.min(550,ceiling-bottom-gap)
 if(width<=0||height<=0)return []
 return [Math.max(left+gap,Math.min(anchorX-width/2,right-gap-width)),ceiling-height,width,height]
}
if(typeof module!=='undefined')module.exports.panelFrame=panelFrame

// The normal conversation path gets no activity report or coaching instructions.
function chatMode(q){
 const t=norm(q)
 if(/\b(goal[s]?|productivity|productive|distraction[s]?|focus time|focus session|screen time|recording[s]?|task list|daily review|daily report|time waste|study plan|padhai ka plan|aaj kya karu[n]?|aaj kya kiya|kitna padha|kitni der padha)\b|लक्ष्य|कितना पढ़ा|आज क्या किया/.test(t))return 'progress'
 if(/\b(leetcode|gfg|geeksforgeeks|javascript|debug|typeerror|code snippet|syntax error|arrays?|recursion|coding hint|dsa|java|python|react|sql|css|html|bubbling|localstorage|exception|algorithm|linked list|complexity|code review|compiler|runtime error)\b/.test(t))return 'coding'
 return 'chat'
}
function unwantedRedirect(text){
 return /\b(let s focus|focus (?:kar|karo|karte|kare|karein|on|mode|session)|padhai (?:kar|karo|pe|par)|back to (?:work|study|studying)|apne goals? (?:pe|par)|task complete karo|stay productive)\b/i.test(norm(text))
}
if(typeof module!=='undefined')Object.assign(module.exports,{chatMode,unwantedRedirect})

function shortsCount(q){
 const t=norm(q)
 if(!/\b(shorts?|reels?|youtube|yt|videos?)\b/.test(t) || !/\b(ideas?|topics?|suggestions?|suggest|brainstorm|concepts?)\b/.test(t))return 0
 if(/\b(short story|short film|short term|short answer|short cut)\b/.test(t))return 0
 if(/\b(script|expand|detail|explain|improve|develop)\b/.test(t) && /\b(idea|number|option|first|second|third)\b/.test(t))return 0
 const count=t.match(/\b(\d+|one|two|three|four|five|ek|teen|paanch) (?:best |new |unique |youtube |yt |shorts? |reels? |video |content )*(?:ideas?|topics?|suggestions?|concepts?)\b/)
 if(!count)return /\b(?:one|ek|a) (?:shorts? |reel |video )?idea\b/.test(t)?1:3
 return Math.min(10,Number(count[1])||({one:1,two:2,three:3,four:4,five:5,ek:1,teen:3,paanch:5})[count[1]]||3)
}
function replyMode(q,last){
 if(shortsCount(q))return 'shorts'
 if((last==='shorts'||last==='creator') && /\b(script|hook|caption|second|first|third|idea|option|isko|uska|iska|expand|number|title|thumbnail)\b/.test(norm(q)))return 'creator'
 return chatMode(q)
}
function incomplete(q,s){
 const t=norm(s)
 if(!t || /^(?:(?:sure|ok|okay|haan|yes|bilkul|chalo|great|absolutely) )?(?:let s brainstorm(?: it| together| some ideas)?|lets brainstorm(?: it)?|brainstorm karte hain|let s get started|i can help(?: with that)?|let s discuss it)$/.test(t))return true
 const n=shortsCount(q)
 if(!n)return false
 const items=String(s).split(/^\s*(?:\*{0,2}\d+[.)\]:-]|\d+️⃣|[-•])\s*/gm).slice(1)
 const details=items.map(norm).filter(line=>line.split(' ').length>=7)
 return n===1 ? t.split(' ').length<7 : new Set(details).size<n
}
if(typeof module!=='undefined')Object.assign(module.exports,{shortsCount,replyMode,incomplete})

// Only typed URLs can trigger retrieval. Rebuild endpoints from validated identifiers.
function ytLink(q){
 const match=/(?:^|[\s(<\[])(?:https?:\/\/)?(?:(?:www|m|music)\.)?(youtube\.com|youtu\.be)\/([^\s<>()\]]+)/i.exec(q)
 if(!match)return null
 const question=(q.slice(0,match.index)+' '+q.slice(match.index+match[0].length)).replace(/^[\s),.?!\]>]+|[\s(<\[]+$/g,'').trim()
 const [path,query='']=match[2].replace(/[.,!]+$/,'').split(/[?#]/)
 const short=match[1].toLowerCase()==='youtu.be'
 const v=short?path.split('/')[0]:path==='watch'?((query.match(/(?:^|&)v=([^&]+)/)||[])[1]||''):((path.match(/^(?:shorts|live|embed)\/([^/]+)/)||[])[1]||'')
 if(/^[\w-]{11}$/.test(v))return {question,kind:'video',path:'oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D'+v}
 if(!short){
  const channel=path.match(/^(@[a-zA-Z0-9_.-]{1,40}|channel\/UC[\w-]{22})(?:\/(?:videos|shorts|streams|featured|about|playlists)?)?\/?$/)
  if(channel)return {question,kind:'channel',path:channel[1]+(path.endsWith('/streams')?'/streams':'/videos')}
 }
 return {kind:'unsupported'}
}
function ytClean(s){
 return String(s||'').replace(/&(?:amp|quot|apos|lt|gt|#39);/g,x=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'"})[x]).replace(/\s+/g,' ').trim().slice(0,150)
}
function ytPage(html){
 const id=(html.match(/"externalId"\s*:\s*"(UC[\w-]{22})"/)||html.match(/feeds\/videos\.xml\?channel_id=(UC[\w-]{22})/)||html.match(/itemprop="channelId"\s+content="(UC[\w-]{22})"/)||[])[1]||''
 const name=ytClean((html.match(/<meta\s+property="og:title"\s+content="([^"]+)"/i)||[])[1])
 const titles=[]
 const re=/"(?:videoRenderer|gridVideoRenderer|videoWithContextRenderer)"\s*:\s*\{/g
 let m
 while(titles.length<6 && (m=re.exec(html))){
  const hit=html.slice(m.index,m.index+12000).match(/"title"\s*:\s*\{\s*"(?:runs"\s*:\s*\[\s*\{\s*"text|simpleText)"\s*:\s*("(?:[^"\\]|\\.)*")/)
  if(hit)try{const title=ytClean(JSON.parse(hit[1]));if(title&&!titles.includes(title))titles.push(title)}catch{}
 }
 const locks=/"lockupMetadataViewModel"\s*:\s*\{\s*"title"\s*:\s*\{\s*"content"\s*:\s*("(?:[^"\\]|\\.)*")/g
 while(titles.length<6&&(m=locks.exec(html))){
  try{const title=ytClean(JSON.parse(m[1]));if(title&&!titles.includes(title))titles.push(title)}catch{}
 }
 return {id,name,titles}
}
function ytSummary(kind,body){
 if(kind==='video'){
  try{
   const obj=JSON.parse(body)
   return obj.title&&obj.author_name?'YouTube · '+ytClean(obj.author_name)+'\nVideo · '+ytClean(obj.title):''
  }catch{return ''}
 }
 let name,titles
 if(kind==='feed'){
  const items=body.split(/<entry\b[^>]*>/i)
  const title=s=>ytClean((s.match(/<title[^>]*>([^<]+)<\/title>/i)||[])[1])
  name=title(items.shift());titles=items.slice(0,6).map(title).filter(Boolean)
 }else{({name,titles}=ytPage(body))}
 if(!name||!titles.length)return ''
 return 'YouTube · '+name+'\n'+titles.map((t,i)=>(i+1)+'. '+t).join('\n')
}
if(typeof module!=='undefined')Object.assign(module.exports,{ytLink,ytPage,ytSummary})
function ytFollowup(q){
 return /\b(youtube|yt|channel|videos?|views?|shorts?|reels?|upload\w*|content|analytics|subscribers?|audience|thumbnail|titles?|feedback|review|improve|ideas?|script|hook|caption|suggestions?|streams?|viral|growth|grow|next topic|inpe|inko|iska|iske|ispe|isme|batao kya kami|kaisa hai)\b/.test(norm(q))
}
if(typeof module!=='undefined')module.exports.ytFollowup=ytFollowup

// Only a validated public resource path leaves the Mac. Ignore tracking queries.
function publicLink(q){
 const re=/(?:^|[\s(<\[])(?:https?:\/\/)?(?:www\.)?(github\.com|linkedin\.com|geeksforgeeks\.org)\/([^\s<>()\]]+)/ig
 const matches=Array.from(q.matchAll(re))
 const yt=ytLink(q)
 if(matches.length+(yt?1:0)>1)return {kind:'multiple'}
 if(!matches.length)return yt
 const m=matches[0]
 const question=(q.slice(0,m.index)+' '+q.slice(m.index+m[0].length)).replace(/^[\s),.?!\]>]+|[\s(<\[]+$/g,'').trim()
 if(m[2].split(/[?#]/)[0].split("/").some(x=>x==="."||x===".."))return {kind:"unsupported"}
 const path=m[2].split(/[?#]/)[0].replace(/[.,!]+$/,'').replace(/\/$/,'')
 if(m[1].toLowerCase()==='geeksforgeeks.org'){
  return /^(?:user|profile)\/[a-z0-9_-]{1,64}$/i.test(path)?{kind:'gfg',path:'profile/'+path.split('/')[1],question}:{kind:'unsupported'}
 }
 if(m[1].toLowerCase()==='github.com'){
  const g=/^([a-z\d][a-z\d-]{0,38})(?:\/([a-z\d_.-]{1,100}))?$/i.exec(path)
  if(!g || g[2]==='.' || g[2]==='..')return {kind:'badGit'}
  if(!g[2])return {kind:'profile',path:'users/'+g[1],question}
  const repo=g[2].replace(/\.git$/i,'')
  if(!repo||repo==='.'||repo==='..')return {kind:'badGit'}
  return {kind:'repo',path:'repos/'+g[1]+'/'+repo,question}
 }
 if(!/^(?:(?:in|company|posts)\/[a-zA-Z0-9_-]{1,250}|feed\/update\/urn:li:activity:\d{5,25})$/.test(path))return {kind:'badLinkedIn'}
 return {kind:'linkedin',path:path+'/',question}
}
function publicSummary(kind,body){
 if(kind==='repo'||kind==='profile'){
  try{
   const d=JSON.parse(body)
   if(kind==='repo'&&d.full_name&&d.private===false)return ['GitHub · '+ytClean(d.full_name),ytClean(d.description),'Language · '+(ytClean(d.language)||'Unknown'),'Stars · '+d.stargazers_count+'   Forks · '+d.forks_count,'Last push · '+String(d.pushed_at||'Unknown').slice(0,10)].filter(Boolean).join('\n')
   if(kind==='profile'&&d.login&&Number.isInteger(d.public_repos))return ['GitHub · @'+ytClean(d.login),ytClean(d.name),ytClean(d.bio),'Public repos · '+d.public_repos+'   Followers · '+d.followers].filter(Boolean).join('\n')
  }catch{}
  return ''
 }
 if(kind!=='linkedin')return ytSummary(kind,body)
 const head=body.slice(0,240000).split(/<\/head>/i)[0]
 const meta={}
 for(const tag of head.match(/<meta\b[^>]{1,5000}>/gi)||[]){
  const key=tag.match(/\b(?:property|name)\s*=\s*["'](og:title|og:description|description)["']/i)
  const val=tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
  if(key&&val)meta[key[1].toLowerCase()]=ytClean(val[1]||val[2])
 }
 const title=meta['og:title']||''
 const desc=meta['og:description']||meta.description||''
 if(!title||/sign in|log in|login|join linkedin|authwall|^linkedin$|security verification|access denied|page not found/i.test(title))return ''
 return 'LinkedIn · Public preview\n'+title+(desc?'\n'+desc:'')
}
function linkQuestion(q){
 return /\b(github|linkedin|profile|repo|repository|project|headline|post|bio|stars|forks|internship|feedback|review|suggest|suggestions?|improve|analysis|analyse|analyze|iska|isme|iske|ise|isko|kaisa|kaisi|about|caption|rewrite|better|rate|rating)\b/.test(norm(q))
}
if(typeof module!=='undefined')Object.assign(module.exports,{publicLink,publicSummary,linkQuestion})

// Explicit notes only. No automatic retention of transcripts or OCR.
function memoryCommand(input){
 const text=input.trim()
 if(/^(?:memory|show memory|kya yaad hai|tumhe kya yaad hai)\??$/i.test(text))return 'show'
 const m=text.match(/^(?:yaad rakho|remember)(?:\s*:\s*|\s+)(.+)$/is)
 if(!m)return ''
 const note=m[1].trim()
 if(!note||note.length>240||/https?:|password|passcode|\botp\b|api.?key|private key|token|secret|sk-|ghp_|(?:\d[ -]*){9,}/i.test(note))return 'skip'
 return 'add:'+note
}
function memoryTopic(s){
 const t=norm(s)
 if(/\b(leetcode|dsa|java|recursion|sorting|array|hashmap|two pointers)\b/.test(t))return 'DSA'
 if(/\b(js|javascript|dom|css|html|react|frontend|localstorage)\b/.test(t))return 'JS'
 if(/\b(youtube|shorts|recording|video|obs|channel|reel)\b/.test(t))return 'Creator'
 if(/\b(internship|lpa|career|resume|placement|job|linkedin|github)\b/.test(t))return 'Career'
 return ''
}
function relevantMemory(q,mode,notes){
 const topic=memoryTopic(q)
 return notes.filter(n=>mode==='progress'||(topic&&memoryTopic(n)===topic)).slice(-4).join('\n')
}
function coachingCue(hour,kind,recording,seen,goal,limit=25){
 if(kind==='fun' && hour>=0 && hour<5)return 'Late ho gaya hai. Scroll band karke kal ka pehla step likh dein?'
 if(kind==='fun')return goal?'Kareeb '+limit+' min entertainment dikha. Saved goal ka ek chhota step karein?':'Kareeb '+limit+' min entertainment dikha. Break aur chahiye ya 10 min focus karein?'
 if(kind==='recording'&&recording>=600&&!seen)return 'Aaj ki saved recordings 10 min cross kar gayi hain. Ek useful moment se Short banayein?'
 return ''
}
if(typeof module!=='undefined')Object.assign(module.exports,{memoryCommand,relevantMemory,coachingCue})

// Account numbers never come from a model. Only user-entered requests use this route.
function profileRoute(q,saved,previous){
 const t=norm(q), lc=/\b(?:leet ?code|lc)\b|लीटकोड/.test(t)
 const urls=q.match(/(?:^|[\s(<\[])(?:https?:\/\/)?(?:www\.)?leetcode\.com\/[^\s<>\])]+/gi)||[]
 if(urls.length){
  if(urls.length!==1 || publicLink(q))return 'multiple'
  const hit=urls[0].match(/leetcode\.com\/u\/([a-z0-9_-]{1,64})\/?(?:[?#].*)?$/i)
  if(hit)return 'lc:'+hit[1]
  if(!/leetcode\.com\/problems\//i.test(urls[0]))return 'invalid'
  return 'problem'
 }
 if(publicLink(q))return ''
 if(/\b(gfg|geeksforgeeks|geeks for geeks)\b/.test(t)&&/\b(solved|stats?|score|account|profile|kitne|check|rank|access|progress|data|total|how many)\b/.test(t))return lc?'multiple':'gfg'
 const numbers=/\b(solved|completed|attempted|stats?|statistics|rank(?:ing)?|submissions?|submitted|streak|accuracy|acceptance|active days?|badges?|rating|progress|performance|medium|hard|easy|kitn[aei]|count|how many|total|profile|account|data|score|access|records?|history)\b|कितने|सॉल्व|रैंक/.test(t)
 const practice=/\b(question do|problem do|question de|give me|sawal do|suggest|recommend|explain|samjha\w*|hint|solution|teach|practice|approach|dry run|complexity|how to solve|kaise solve|next problem|solve karu|solve karna)\b/.test(t)
 const facts=/\b(solved|completed|stats?|rank|ranking|submissions?|streak|profile|account|accuracy|progress)\b/.test(t)
 const other=/\b(followers?|subscribers?|commits?|repos?|views?|github|linkedin|youtube|instagram|codeforces|hackerrank)\b/.test(t)
 const implicit=/\b(how many|kitne|kitni|total)\b.*\b(problems?|questions?|ques|solve[ds]?|sawal|easy|medium|hard)\b/.test(t)
 const look=/\b(fetch|retrieve|read|connect|link|see|tell|details|latest|recent|check|show|open|dekh|dekho|bata|bta|batao|dikhao|kya kiya|aaj ka|today|refresh)\b/.test(t)
 const follow=previous&&!/\b(tasks?|project|study|focus|recording|screen|goals?|workout|college|javascript|video|assignment)\b/.test(t)&&(/^(?:refresh|retry|again|check again|aur|dobara|source|next|ab kya karu|what next|kya karu)$/.test(t)||numbers||recentIntent(q)&&/\b(accepted|solves?|problems?|latest|recent)\b/.test(t)||/^(?:aaj ka bata|aaj|today|yesterday|aur kal|kal ka bata|last week)$/.test(t))
 if(!other&&(lc||follow||implicit)&&(!practice||facts)&&(numbers||follow||implicit||look||/^(?:my |mera )?(?:lc|leet ?code)$/.test(t))){
  const mine=/\b(i|my|mera|meri|mere|maine|mene|i have)\b/.test(t)
  const handle=mine||!previous?saved:previous
  return /^[\w-]{1,64}$/.test(handle||'')?'lc:'+handle:'missing'
 }
 if(other&&!practice&&(numbers||look||/\b(followers?|subscribers?|commits?|repos?|views?)\b/.test(t)))return 'public'
 if(!lc&&!other&&/\b(my|meri|mera|mere)\b.*\b(rank|streak|accuracy|submissions|account access)\b/.test(t))return 'clarify'
 return ''
}
function lcRequest(handle){
 if(!/^[\w-]{1,64}$/.test(handle))return ''
 return JSON.stringify({query:'query MaayaPublic($username: String!) { matchedUser(username: $username) { username profile { ranking } submitStatsGlobal { acSubmissionNum { difficulty count } } } }',variables:{username:handle}})
}
function lcCard(raw,expected,question){
 try{
  const obj=JSON.parse(raw)
  if(obj.errors&&obj.errors.length)return ''
  const u=obj.data.matchedUser
  if(!/^[\w-]{1,64}$/.test(expected)||u.username.toLowerCase()!==expected.toLowerCase())return ''
  const rows=u.submitStatsGlobal.acSubmissionNum
  if(!Array.isArray(rows)||rows.length!==4)return ''
  const counts={}
  for(const {difficulty:k,count:n} of rows){
   if(!['All','Easy','Medium','Hard'].includes(k)||k in counts||!Number.isSafeInteger(n)||n<0)return ''
   counts[k]=n
  }
  const {All,Easy,Medium,Hard}=counts
  if(All!==Easy+Medium+Hard)return ''
  const lines=['LeetCode · @'+u.username,All+' solved · '+Easy+' Easy · '+Medium+' Medium · '+Hard+' Hard']
  const rank=u.profile&&u.profile.ranking
  lines.push(Number.isSafeInteger(rank)&&rank>0?'Profile rank · '+rank:'Profile rank verify nahi hui.')
  const t=norm(question)
  if(/\b(access|account|login|private)\b/.test(t))lines.push('Sirf public profile dikhti hai. Private account access nahi hai.')
  if(/\b(today|aaj|kal|week|month|year|yesterday|daily|recent|active days|streak|submissions?|submitted|accuracy|acceptance|badges?|rating|contest|last|history)\b/.test(t))lines.push('Ye all-time solved totals hain. Date-wise solves, submissions, streak, contest rating aur accuracy is lookup se verify nahi hote.')
  if(/\b(next|recommend|suggest|practice|improve|plan|karu|karein|advice)\b/.test(t))lines.push(Medium===0?'Suggestion · Ek Easy ko bina notes solve karo, phir usi pattern ka Medium try karo.':'Suggestion · Ek Medium ka dry run karo. Pehle brute force ki complexity likho, phir repeated work identify karo.')
  return lines.join('\n')
 }catch{return ''}
}
function unsupportedClaim(s){
 const t=norm(s)
 if(/\b(?:\d+ (?:problems? solved|followers|subscribers|views|public repos|commits|sawal solve|questions? solve)|(?:solved|rank|score|views|commits|subscribers|followers|public repos) (?:hai |is |of |are |ki |ke )?\d+)\b/.test(t))return true
 return /\b(i (?:have accessed|can view your|can access|have access|accessed|checked your|can see your|logged into)|maine (?:tumhara|aapka|tumhari|aapki) (?:account|profile|screen) (?:check|dekh)|(?:account|profile) (?:ka )?access hai|you (?:ve |have )?(?:completed|solved|submitted) \d+|you are (?:currently )?ranked|your (?:accuracy|rank|streak|rating|followers|subscribers|total submissions)\b|(?:tumne|aapne|tumhare|aapke) (?:ab tak |total )?\d+ (?:questions?|problems?|submissions?|sawaal|followers|subscribers)|(?:rank|accuracy|streak|followers|subscribers) (?:hai |is |of )?\d+)\b/.test(t)
}
if(typeof module!=='undefined')Object.assign(module.exports,{profileRoute,lcRequest,lcCard,unsupportedClaim})
function recentRequest(handle){
 if(!/^[\w-]{1,64}$/.test(handle))return ''
 return JSON.stringify({query:'query MaayaRecent($username: String!) { matchedUser(username:$username) { username } recentAcSubmissionList(username:$username,limit:15) { title titleSlug timestamp } }',variables:{username:handle}})
}
function recentCard(raw,expected,now){
 try{
  const obj=JSON.parse(raw),data=obj.data
  if(obj.errors?.length||data.matchedUser.username.toLowerCase()!==expected.toLowerCase()||!Array.isArray(data.recentAcSubmissionList))return ''
  const seen=new Set(),rows=[]
  const items=data.recentAcSubmissionList.slice(0,15)
  for(const item of items){
   if(typeof item.title!=='string'||!item.title.trim()||!/^[a-z0-9-]{1,180}$/.test(item.titleSlug)||!/^\d{9,10}$/.test(String(item.timestamp))||Number(item.timestamp)>now+60)return ''
  }
  items.sort((a,b)=>Number(b.timestamp)-Number(a.timestamp))
  for(const item of items){
   if(seen.has(item.titleSlug))continue
   seen.add(item.titleSlug)
   const d=new Date(Number(item.timestamp)*1000)
   rows.push([d.getDate(),d.getMonth()+1,d.getFullYear()].join('/')+' · '+ytClean(item.title))
  }
  if(!rows.length)return 'LeetCode · @'+expected+'\nPublic list mein recent accepted entries nahi mili.'
  return 'LeetCode · @'+expected+' · Recent accepted\n'+rows.slice(0,5).join('\n')+'\nRepeat problems ek baar dikhaye hain. Ye naye solves ka count nahi hai.'
 }catch{return ''}
}
function recentIntent(q){
 return /\b(recent|latest|last accepted|last solved|last problem|pichle|pichhle|aakhri|kya kiya|aaj ka bata|today|aaj|kal|yesterday)\b/.test(norm(q))
}
if(typeof module!=='undefined')Object.assign(module.exports,{recentRequest,recentCard,recentIntent})
function lcSelfTest(){
 const user='Sample'
 const rows=['All','Easy','Medium','Hard'].map((difficulty,i)=>({difficulty,count:[10,6,3,1][i]}))
 const body=()=>JSON.stringify({data:{matchedUser:{username:user,submitStatsGlobal:{acSubmissionNum:rows}}}})
 if(!lcCard(body(),user,'stats').includes('10 solved')||lcCard(body(),'Other','stats'))return false
 rows[0].count=9
 return !lcCard(body(),user,'stats')&&profileRoute('LeetCode 15 hint',user,'')===''&&unsupportedClaim('I can access the data for your LeetCode account.')
}

// The selected profile must match the response before quoting account information.
function checkedSummary(kind,body,path){
 if(kind==='gfg'){
  const name=path.split('/')[1]
  if(!/^[\w-]{1,64}$/.test(name||''))return ''
  const data=body.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i)
  if(!data){
   const canonical='https://www.geeksforgeeks.org/profile/'+name
   if(!body.includes('rel="canonical" href="'+canonical+'"'))return ''
   for(const row of body.matchAll(/<script[^>]*>self\.__next_f\.push\((\[.*?\])\)<\/script>/gs)){
    if(!row[1].includes('total_problems_solved'))continue
    try{
     const packet=JSON.parse(row[1])[1]
     const props=JSON.parse(packet.slice(packet.indexOf(':')+1))[3]
     if(props.username!==name||props.mentor.handle!==name)continue
     const {total_problems_solved:n,score}=props.articleCount
     if([n,score].every(v=>Number.isSafeInteger(v)&&v>=0))return 'GeeksforGeeks · @'+name+'\nProblems solved · '+n+'\nCoding score · '+score
    }catch{}
   }
   return ''
  }
  try{
   const page=JSON.parse(data[1]).props.pageProps
   const u=page.userInfo || page.userDetails
   if(!u||String(u.userHandle||u.username||'').toLowerCase()!==name.toLowerCase())return ''
   const lines=['GeeksforGeeks · @'+name]
   for(const [label,n] of [['Problems solved',u.totalProblemsSolved??u.total_problems_solved],['Coding score',u.codingScore??u.coding_score]]){
    if(Number.isSafeInteger(n)&&n>=0)lines.push(label+' · '+n)
   }
   return lines.length>1?lines.join('\n'):''
  }catch{return ''}
 }
 if(kind==='profile'||kind==='repo'){
  try{
   const d=JSON.parse(body)
   if(String(kind==='profile'?d.login:d.full_name).toLowerCase()!==path.split('/').slice(1).join('/').toLowerCase())return ''
   const valid=n=>Number.isSafeInteger(n)&&n>=0
   if(kind==='profile' ? !valid(d.public_repos)||!valid(d.followers) : !valid(d.stargazers_count)||!valid(d.forks_count))return ''
  }catch{return ''}
 }
 if(kind==='channel'&&!matchingChannel(body,path))return ''
 if(kind==='feed'&&!body.includes('<yt:channelId>'+path.split('=')[1]+'</yt:channelId>'))return ''
 return publicSummary(kind,body)
}
function nextStep(done){
 const steps=[
  ['JavaScript · Trace a click','Draw the flow from a click to a change on screen. Which variable holds the new value?'],
  ['JavaScript · Event bubbling','Log a click on a button and its parent element. Predict the order. When would stopPropagation() help?'],
  ['JavaScript · Test persistence','Save a preference with localStorage, refresh, then test a missing key and malformed JSON.'],
  ['Java · Two pointers','Dry-run 3Sum on [-1,0,1,2,-1,-4]. Which duplicate do you skip after a match? State the time complexity.'],
  ['Career · Show your work','Draft one LinkedIn post about a bug you fixed. Include the failing case, fix and what you verified.'],
  ['YouTube · Record a Short','Record 25 seconds for your channel. Show the bug, the state change, then the result after refresh.'],
  ['React · First component','Sketch the props for a counter. Which component should own its state, and why?']
 ]
 return steps.find(([title])=>!done.includes(title))||['Review · Pick a weak spot','Which exercise needed a hint? Try it again without notes, then add the next task.']
}
function fallbackHint(q){
 const s=norm(q)
 if(/\b(solution|full code|complete code)\b/.test(s))return ''
 if(hint(q))return hint(q)
 if(/bubbling|stoppropagation/.test(s))return 'Child button aur parent dono par click log lagao. Kaunsa handler pehle chalega? event.target aur currentTarget compare karo.'
 if(/localstorage/.test(s))return 'Refresh ke baad array kahan se aata hai? getItem ka return type aur JSON.parse ka output compare karo. Empty array par bhi test karo.'
 if(/3sum|two pointers/.test(s))return 'Sorted array mein ek value fix karo. Sum target se chhota hai toh kaunsa pointer move karoge? Duplicate values par dry run karo.'
 return ''
}
function deskCommand(input){
 const s=input.trim()
 const task=s.match(/^(?:add task|task|kaam)\s*:\s*(.{1,150})$/i)
 if(task)return 'task:'+task[1].trim()
 const focus=norm(s).match(/^(?:start focus|focus|timer)(?: (15|25|45|60)(?: min(?:utes?)?)?)?$/)
 if(focus)return 'timer:'+(focus[1]||25)
 const reminder=s.match(/^(?:remind me in|remind in|yaad dilana) (\d{1,4}) (?:min(?:ute)?s?|m)\s*[:,-]?\s+(.{1,150})$/i)
 if(reminder&&Number(reminder[1])>0)return 'due:'+reminder[1]+':'+reminder[2].trim()
 if(/^(?:next step|what next|aaj kya karu[n]?|next task)$/.test(norm(s)))return 'next'
 return ''
}
function modelList(raw){
 try{return JSON.parse(raw).models.filter(x=>!x.remote_model&&!x.remote_host).map(x=>x.name).filter(x=>typeof x==='string'&&/^[\w.\-/:]{1,120}$/.test(x)&&!/cloud/i.test(x)).slice(0,50)}catch{return []}
}
if(typeof module!=='undefined')Object.assign(module.exports,{checkedSummary,nextStep,fallbackHint,deskCommand,modelList})
function safeImport(text){
 return typeof text==='string'&&text.length<=1500&&!/password|passcode|\botp\b|api.?key|private key|\btoken\b|secret|bearer |sk-[\w-]{8}|gh[pousr]_|github_pat_|BEGIN [^\n]*KEY/i.test(text)
}
if(typeof module!=='undefined')module.exports.safeImport=safeImport

function matchingChannel(body,path){
  const expected=path.split('/')[0]
  const vanity=body.match(/"vanityChannelUrl"\s*:\s*"https?:\/\/www\.youtube\.com\/(@[\w.-]+)"/i)
  if(expected.startsWith('@')&&(!vanity||vanity[1].toLowerCase()!==expected.toLowerCase()))return false
  if(expected==='channel'&&ytPage(body).id!==path.split('/')[1])return false
  return true
}

// Space repeat practice using explicit user feedback. No skill level is inferred from screen time.
function reviewStep(previous,answer){
 const level=Number.isInteger(previous)&&previous>=0?Math.min(4,previous):0
 if(answer==='again')return {level:0,days:1}
 if(answer==='good'){const next=Math.min(level+1,4);return {level:next,days:[1,3,7,14,30][next]}}
 return null
}
function priorityTask(tasks,now){
 const pending=tasks.filter(t=>!t.done)
 const reminders=pending.filter(t=>t.due>0&&t.due<=now+3600).sort((a,b)=>a.due-b.due)
 const reviews=tasks.filter(t=>t.done&&t.reviewAt>0&&t.reviewAt<=now).sort((a,b)=>a.reviewAt-b.reviewAt)
 return reminders[0]||reviews[0]||pending[0]||null
}
function dailyTip(week,focus,fun,today){
 const history=week.slice(0,-1).map(d=>d.seconds).filter(s=>s>=0)
 if(fun>=1500&&fun>focus)return 'Try a 15-minute session with one tab open. Compare your focus and entertainment estimates afterwards.'
 if(today>0&&!focus&&!fun)return 'You checked off work today. Pick one task to revisit tomorrow without looking at your notes.'
 if(history.length>=2&&focus>0){
  const mean=history.reduce((a,b)=>a+b,0)/history.length
  const delta=Math.round((focus-mean)/60)
  if(delta>0)return 'Focus so far is '+delta+' min above the average of '+history.length+' earlier tracked days. Write down one thing that helped.'
  if(delta<0)return 'Focus so far is '+(-delta)+' min below the average of '+history.length+' earlier tracked days. Today is still in progress.'
 }
 return ''
}
if(typeof module!=='undefined')Object.assign(module.exports,{dailyTip,reviewStep,priorityTask})
function screenQuery(q){
 return /^(?:screen|screen check|screen hint|my screen|what (?:is|s) on my screen|what am i doing|what can you see|screen pe kya (?:hai|dikh raha hai)|screen par kya hai|abhi kya kar raha hu[n]?|meri screen dekho)$/.test(norm(q))
}
if(typeof module!=='undefined')module.exports.screenQuery=screenQuery
