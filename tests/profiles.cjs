const a=require('node:assert/strict'), r=require('../Rules.js')
const user='Test_User', route=(q,prev='')=>r.profileRoute(q,user,prev)
const payload={data:{matchedUser:{username:user,profile:{ranking:3409447},submitStatsGlobal:{acSubmissionNum:['All','Easy','Medium','Hard'].map((difficulty,i)=>({difficulty,count:[37,26,10,1][i]}))}}}}
const card=(data,q='stats')=>r.lcCard(JSON.stringify(data),user,q)
for(const q of ['Can you access my LeetCode account?','mera leetcode data','LC stats','how many questions have I solved','leetcode pe kitne solve kiye','mera leet code rank','LeetCode progress batao','मेरे लीटकोड पे कितने सॉल्व हुए','how many problems did I solve today?'])a.equal(route(q),'lc:'+user,q)
for(const q of ['and rank?','aur hard?','accuracy?','streak','next','aaj kitne','refresh'])a.equal(route(q,'Other'),'lc:Other',q)
for(const q of ['LeetCode 15 3Sum hint do','explain LeetCode 1','recommend an easy LeetCode problem','I love u','JavaScript kaise karu','YouTube Shorts ideas'])a.equal(route(q,user),'',q)
a.equal(route('https://leetcode.com/u/Another_1/?utm=1'),'lc:Another_1')
a.equal(route('https://leetcode.com/u/../'),'invalid')
a.equal(route('https://leetcode.com/problems/two-sum/'),'problem')
a.equal(route('https://leetcode.com/u/a/ github.com/b'),'multiple')
a.equal(route('my github followers',user),'public')
a.equal(r.profileRoute('leetcode stats','',''),'missing')
a.equal(r.lcRequest('x/../'),'')
a.deepEqual(JSON.parse(r.lcRequest(user)).variables,{username:user})
a.match(card(payload),/37 solved · 26 Easy · 10 Medium · 1 Hard/)
a.match(card(payload),/3409447/)
a.match(card(payload,'my accuracy?'),/verify nahi/)
a.match(card(payload,'account access?'),/Private account access nahi/)
a.match(card(payload,'what next?'),/Suggestion/)
a.equal(r.lcCard(JSON.stringify(payload),'Other',''), '')
for(const bad of ['',null,'<html>blocked</html>',{}, {errors:[{}],...payload},{data:{matchedUser:null}}])a.equal(card(bad),'')
for(const n of [-1,0,2,NaN,'1',null,1.5]){
 const changed=structuredClone(payload)
 changed.data.matchedUser.submitStatsGlobal.acSubmissionNum[3].count=n
 a.equal(card(changed),'')
}
for(const s of ['I can access the data for your LeetCode account.','Currently, you have completed 15 problems','Your accuracy rate is 78%','You are currently ranked 32,489 in your group.','Tumne 15 problems solve kiye.'])a.ok(r.unsupportedClaim(s),s)
for(const s of ['LeetCode 15 mein duplicates skip karo.','Aaj 2 questions try karo.'])a.ok(!r.unsupportedClaim(s))
console.log('Profile regression suite passed')
for(const t of ['can you check my leetcode','can u open my leetcode','mera leetcode dekh','kitne ques kiye maine','how many easy did I do','aaj leetcode pe kya kiya'])a.equal(route(t),'lc:'+user,t)
a.equal(route('mujhe ek medium leetcode question do',user),'')
a.equal(route('aaj ka bata',user),'lc:'+user)
a.equal(route('mere kitne subscribers hain',user),'public')
a.equal(route('how many did I solve?','Other'),'lc:'+user)
a.equal(route('check my github'),'public')
const one={title:'Two Sum',titleSlug:'two-sum',timestamp:'1700000000'}
const two={title:'3Sum',titleSlug:'3sum',timestamp:'1700000123'}
function recent(list){return r.recentCard(JSON.stringify({data:{matchedUser:{username:user},recentAcSubmissionList:list}}),user,1800000000)}
const output=recent([one,two,one])
a.equal(output.split('Two Sum').length,2)
a.ok(output.indexOf('3Sum')<output.indexOf('Two Sum'))
a.equal(recent([{...one,timestamp:'9999999999'}]),'')
a.equal(recent(null),'')
a.match(recent([]),/nahi mili/)
a.ok(r.recentIntent('aaj kya kiya'))
a.equal(JSON.parse(r.recentRequest(user)).variables.username,user)
a.equal(route('leetcode recent accepted'),'lc:'+user)
a.equal(route('recent accepted',user),'lc:'+user)
a.equal(route('aaj ka task kya hai',user),'')
for(let j=0;j<100;j++){
 const clone=structuredClone(payload)
 const rows=clone.data.matchedUser.submitStatsGlobal.acSubmissionNum
 rows[0].count=j*6;rows[1].count=j;rows[2].count=2*j;rows[3].count=3*j
 rows.reverse()
 a.ok(card(clone).includes(j*6+' solved'))
 rows[0].count++
 a.equal(card(clone),'')
}
console.log('Recent accepted entries and 200 varied total checks passed')
for(const q of ['how much progress on JavaScript','mera focus time kitna hai','kitni recording hui','aaj ka study goal kya hai'])a.equal(route(q,user),'',q)
for(const q of ['can you see my leetcode','fetch my lc','leetcode details'])a.equal(route(q),'lc:'+user,q)
