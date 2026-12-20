'use strict';
const selfID='com.maaya.discipline.prototype',idleID='maaya.idle'
const defaults={name:'Friend',theme:'Dark',accent:'#b7a5ff',mode:'Normal',limit:30,idle:120,morning:'08:00',night:'22:30',schedule:'',sites:false,alerts:false,dnd:false,exclude:[],rules:{},goals:[],offline:[],sent:{},session:null,focusLog:[],started:false,roll:true,block:[],focusMinutes:25}
let p=JSON.parse(JSON.stringify(defaults)), events=[], live=[], now=Date.now()
function day(t){let d=new Date(t);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
function midnight(t){let d=new Date(t);return d.setHours(0,0,0,0)}
function add(t,n){let d=new Date(t);return d.setDate(d.getDate()+n)}
function at(s){return new Date(s+'T00:00:00').getTime()}
function range(t,unit='Day',n=0){
 let d=new Date(midnight(t))
 if(unit==='Week')d.setDate(d.getDate()-(d.getDay()+6)%7+n*7)
 else if(unit==='Month')d.setMonth(d.getMonth()+n,1)
 else if(unit==='Year')d.setFullYear(d.getFullYear()+n,0,1)
 else d.setDate(d.getDate()+n)
 let end=new Date(d)
 if(unit==='Month')end.setMonth(end.getMonth()+1)
 else if(unit==='Year')end.setFullYear(end.getFullYear()+1)
 else end.setDate(end.getDate()+(unit==='Week'?7:1))
 return [+d,+end]
}
const cats=['Productive','Distraction','Neutral','Unknown']
function scoreText(score){
 if(score===null)return '—'
 if(score>0&&score<1)return '<1%'
 if(score>99&&score<100)return '>99%'
 return Math.round(score)+'%'
}
function classify(id,name){
 if(id===idleID)return 'Idle'
 if(id===selfID)return 'Excluded'
 if(cats.includes(p.rules[id]))return p.rules[id]
 if(id.startsWith('site:')){
  let host=id.slice(5)
  if(/ \/ (Shorts|Reels)$/.test(host))return 'Distraction'
  if(/(^|\.)(leetcode\.com|developer\.apple\.com|developer\.mozilla\.org|geeksforgeeks\.org)$/.test(host))return 'Productive'
  return 'Unknown'
 }
 if(/^(com\.microsoft\.VSCode|com\.apple\.dt\.Xcode|com\.jetbrains\.intellij|com\.apple\.FinalCut)$/i.test(id))return 'Productive'
 if(['com.apple.finder','com.apple.systempreferences'].includes(id))return 'Neutral'
 return 'Unknown'
}
function due(g,t){
 let date=day(t)
 if(date<g.date)return false
 if(g.repeat==='Once')return date===g.date||g.done.includes(date)||(p.roll&&date>g.date&&!g.done.some(x=>x<date)&&date===day(now))
 if(g.repeat==='Habit'||g.repeat==='Daily')return true
 if(g.repeat==='Weekly')return new Date(t).getDay()===new Date(at(g.date)).getDay()
 let d=new Date(t),a=new Date(at(g.date))
 return (g.repeat==='Monthly'||d.getMonth()===a.getMonth())&&d.getDate()===Math.min(a.getDate(),new Date(d.getFullYear(),d.getMonth()+1,0).getDate())
}
function tasks(t){return p.goals.filter(g=>due(g,t)).sort((a,b)=>a.priority-b.priority)}
function goalStats(start,end){
 let count=0,done=0,plan=0,actual=0
 const seen=new Set()
 for(let t=start;t<Math.min(now+1,end);t=add(t,1)){
  for(let g of tasks(t)){
   if(g.repeat==='Once'){
    if(seen.has(g))continue
    seen.add(g)
    done+=Number(g.done.some(x=>x>=day(start)&&x<day(end)&&x<=day(now)))
   }else done+=Number(g.done.includes(day(t)))
   count++;plan+=g.minutes
  }
 }
 for(let item of p.offline)if(at(item.date)>=start&&at(item.date)<end)actual+=item.minutes
 return {count,done,plan,actual}
}
function stats(start,end,rows=events){
 let totals={Productive:0,Distraction:0,Neutral:0,Unknown:0,Idle:0},apps=new Map(),hours=Array(24).fill(0),days={},switches=0,longest=0,run=0,last=0,prev='',recovery=[],lost=0,segments=[],visits=0
 if(rows.some((r,i)=>i>0&&rows[i-1][3]>r[3]))rows=rows.slice().sort((a,b)=>a[3]-b[3])
 for(const [,id,name,a,b] of rows){
  if(a>=end)break
  if(b<=start||!(b>a))continue
  let s=Math.max(start,a,last),e=Math.min(end,b,now)
  if(e<=s)continue
  let cat=classify(id,name)
  if(cat==='Excluded'){run=0;lost=0;prev='';last=e;continue}
  let dur=(e-s)/1000
  totals[cat]+=dur
  if(s-last>2000||cat==='Idle'){run=0;prev='';lost=0}
  if(cat!=='Idle'){
    let row=apps.get(id)||{id,name,seconds:0,cat,visits:0}
    row.seconds+=dur
    if(prev!==id){row.visits++;visits++;if(prev)switches++}
    apps.set(id,row);prev=id
  }
  if(cat==='Distraction'&&!lost)lost=s
  if(cat==='Productive'){
    if(lost){recovery.push((s-lost)/1000);lost=0}
    run+=dur;longest=Math.max(run,longest)
  }else run=0
  let prior=segments.at(-1)
  if(prior&&prior.id===id&&Math.abs(prior.e-s)<1)prior.e=e
  else segments.push({s,e,id,name,cat})
  for(let x=s;x<e;){
    let d=new Date(x),y=Math.min(e,x+(3600-d.getMinutes()*60-d.getSeconds())*1000-d.getMilliseconds())
    let key=day(x),slot=days[key]??={active:0,productive:0}
    if(cat!=='Idle')slot.active+=(y-x)/1000
    if(cat==='Productive'){hours[d.getHours()]+=(y-x)/1000;slot.productive+=(y-x)/1000}
    x=y
  }
  last=e
 }
 let total=cats.reduce((v,k)=>v+totals[k],0)
 return {currentRun:run,totals,total,apps:[...apps.values()].sort((a,b)=>b.seconds-a.seconds),days,hours,longest,switches,segments,recovery:recovery.length?recovery.reduce((a,b)=>a+b,0)/recovery.length:null,score:total?totals.Productive/total*100:null,peak:Math.max(...hours)?hours.indexOf(Math.max(...hours)):null}
}
function streak(g){
 let n=0
 for(let t=midnight(now);t>=at(g.date);t=add(t,-1)){
  if(!due(g,t))continue
  if(g.done.includes(day(t)))n++
  else if(day(t)!==day(now))break
 }
 return n
}
function csv(rows){
 return rows.map(r=>r.map(x=>{let s=String(x);return '"'+(/^\s*[=+\-@]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'}).join(',')).join('\r\n')
}

// Checkpoints for a continuous session can share one in-memory interval.
// SQLite retains every checkpoint. Never join across a pause, switch or local day.
let receivedThrough = 0
function ingest(batch){
 for(const row of batch){
  if(row[0]<=receivedThrough)continue
  if(!Number.isSafeInteger(row[0])||typeof row[1]!=='string'||typeof row[2]!=='string'||!Number.isFinite(row[3])||!Number.isFinite(row[4])||row[4]<=row[3])continue
  let last=events.at(-1)
  if(last&&row[1]===last[1]&&row[2]===last[2]&&last[4]===row[3]&&day(last[3])===day(Math.ceil(row[4])-1)){
   last[4]=row[4]
  }else events.push(row.slice())
  receivedThrough=row[0]
 }
}
