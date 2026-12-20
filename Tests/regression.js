function regression(){
 let passed=0
 function eq(a,b,label){if(a!==b)throw Error(label+' got '+a+', expected '+b);passed++}
 now=at('2026-12-20')+36000000
 const z=midnight(now),goal={date:'2026-12-18',repeat:'Once',done:[],minutes:30}
 p.goals=[goal]
 eq(tasks(now).length,1,'carry unfinished')
 eq(goalStats(...range(now,'Week')).count,1,'avoid duplicate rolled goals')
 goal.done=[day(now)]
 eq(goalStats(...range(now,'Week')).done,1,'completed after carry')
 now=add(now,1)
 eq(goalStats(z,add(z,1)).done,1,'historical completion')
 eq(tasks(now).length,0,'finished goal stays finished')
 const code='com.microsoft.VSCode',short='site:youtube.com / Shorts'
 let rows=[[1,short,'Reels',z,z+3000],[2,selfID,'Maaya',z+3000,z+4000],[3,code,'Code',z+4000,z+9000]]
 eq(stats(z,now,rows).recovery,null,'excluded gap resets recovery')
 eq(stats(z,now,rows).total,8,'excluded duration')
 eq(stats(z,now,rows).currentRun,5,'current stretch')
 eq(stats(z,now,[...rows,[4,idleID,'Idle',z+9000,z+9900]]).currentRun,0,'idle ends stretch')
 eq(stats(z,now,[[1,code,'Code',z,z+60000],[2,code,'Code',z+90000,z+93000]]).longest,60,'pause breaks streak')
 eq(stats(z,now,[[1,code,'Code',z+3000,z+5000],[2,code,'Code',z,z+3000]]).total,5,'out of order arrival')
 eq(stats(z,now,[[1,code,'Code',z,z+8000],[2,code,'Code',z+1000,z+5000]]).total,8,'overlap')
 let leap={repeat:'Yearly',date:'2024-02-29',done:[]}
 eq(due(leap,at('2025-02-28')),true,'leap birthday')
 eq(due(leap,at('2025-03-01')),false,'after leap birthday')
 let hourRows=[[1,code,'Code',z+3599000,z+3602000]]
 eq(stats(z,now,hourRows).hours[0],1,'hour split left')
 eq(stats(z,now,hourRows).hours[1],2,'hour split right')
 eq(classify('site:youtube.com / Shorts'),'Distraction','short')
 eq(classify('site:youtube.com'),'Unknown','neutral video')
 eq(classify('site:youtube.com.example.org'),'Unknown','other domains')
 eq(csv([['+1','a"b']]),'"\'+1","a""b"','csv')
 return passed
}
regression()
