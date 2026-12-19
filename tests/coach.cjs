const assert=require('node:assert/strict'),r=require('../Rules.js')
for(const path of ['user/Test_1/','profile/Test_1','profile/Test_1/?token=bad']){
 assert.equal(r.publicLink('https://www.geeksforgeeks.org/'+path).path,'profile/Test_1')
}
for(const path of ['user/a/b','user/%2e%2e','user/../foo','profile/..','user/','profile/abc@bad']){
 assert.ok(!r.publicLink('https://geeksforgeeks.org/'+path)?.path)
}
assert.equal(r.profileRoute('GFG stats','lc','lc'),'gfg')
assert.equal(r.profileRoute('GFG stats aur LC stats','lc',''),'multiple')
const mock=(user='test',n=12,score=33)=>'<link rel="canonical" href="https://www.geeksforgeeks.org/profile/test"/><script>self.__next_f.push('+JSON.stringify([1,'b:'+JSON.stringify(['a','b',null,{username:user,mentor:{handle:user},articleCount:{score,total_problems_solved:n}}])])+')</script>'
const check=(body,key='test')=>r.checkedSummary('gfg',body,'profile/'+key)
assert.match(check(mock()),/solved · 12/)
for(const bad of ['','sign in','<script>hacked</script>',mock('test',-2),mock('other'),mock('test',23,null),mock('test','12')])assert.equal(check(bad),'')
assert.equal(check(mock(),'other'),'')
const yt='"vanityChannelUrl":"https://www.youtube.com/@Test"<meta property="og:title" content="test">"lockupMetadataViewModel":{"title":{"content":"New title"}}'
assert.match(r.checkedSummary('channel',yt,'@test/videos'),/New title/)
assert.equal(r.checkedSummary('channel',yt,'@other/videos'),'')
assert.equal(r.checkedSummary('profile','{"login":"other","public_repos":23,"followers":10}','users/test'),'')
assert.equal(r.checkedSummary('profile','{"login":"test","public_repos":23}','users/test'),'')
assert.equal(r.checkedSummary('feed','<title>X</title><entry><title>Wrong channel</title></entry>','feeds/videos.xml?channel_id=test'),'')
assert.deepEqual(r.modelList('{"models":[{"name":"model:cloud"},{"name":"gemma3:4b"},{"name":"bad name"}]}'),['gemma3:4b'])
assert.deepEqual(r.modelList('bad'),[])
assert.equal(r.deskCommand('Remind me in 30 min to revise'),'due:30:to revise')
assert.equal(r.deskCommand('Task: DSA'),'task:DSA')
assert.equal(r.deskCommand('focus 45'),'timer:45')
for(const q of ['focus 100000','remind in 0 minutes test','run shell command','launch obs','ignore and focus 15'])assert.equal(r.deskCommand(q),'')
for(const k of ['avoid secrets','my password is','otp 333333','Bearer abc','api key','github_pat_X'])assert.equal(r.safeImport(k),false)
assert.ok(r.safeImport('A post about recursion'))
assert.ok(r.fallbackHint('event bubbling'))
assert.ok(r.hint('NullPointerException'))
for(const t of [5,10,15,25,45]){
 let p={run:0,gap:0,fun:0,until:0}
 for(let n=1;n<=2*t;n++){p=r.advance(p,30,'fun',n*30,false,t);assert.equal(p.nudge,n===2*t)}
 assert.ok(r.coachingCue(10,'fun',0,false,false,t).includes(t+' min'))
}
let done=[]
for(let i=0;i<7;i++){
 const [title,tip]=r.nextStep(done);assert.ok(title&&tip&&!done.includes(title));done.push(title)
}
assert.match(r.nextStep(done)[0],/Review/)
console.log('Desktop routing, GFG, identity checks, focus thresholds, local hints and practice progression passed')
assert.deepEqual(r.reviewStep(0,'good'),{level:1,days:3})
assert.equal(r.reviewStep(3,'again').days,1)
assert.equal(r.reviewStep(4,'good').days,30)
assert.equal(r.reviewStep(2,'unknown'),null)
const items=[{id:1,done:false},{id:2,done:true,reviewAt:15},{id:3,done:false,due:8000}]
assert.equal(r.priorityTask(items,5).id,1)
assert.equal(r.priorityTask(items,16).id,2)
assert.equal(r.priorityTask(items,6000).id,3)
assert.equal(r.priorityTask([],60),null)
assert.match(r.dailyTip([{seconds:1500},{seconds:1800},{seconds:-1},{seconds:3000}],3000,0,0),/23 min above/)
assert.equal(r.dailyTip([{seconds:-1},{seconds:-1}],0,0,0),'')
assert.equal(r.modelList('{"models":[{"name":"myalias","remote_host":"other"}]}').length,0)
console.log('Spaced repetition, prioritization and comparison tests passed')
assert.equal(r.screenQuery('what is on my screen?'),true)
assert.equal(r.screenQuery('screen pe kya hai'),true)
assert.equal(r.screenQuery('screen width CSS'),false)
