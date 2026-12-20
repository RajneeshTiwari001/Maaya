from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox'])
 pg=b.new_page(timezone_id='Asia/Kolkata')
 pg.set_default_timeout(2300)
 pg.add_init_script("window.calls=[];window.webkit={messageHandlers:{maaya:{postMessage:m=>calls.push(structuredClone(m))}}}")
 pg.goto((root/'Web/index.html').as_uri())
 pg.evaluate("""()=>{
 boot({alerts:true,started:true,limit:1,mode:'Strict'})
 window.snap={status:'Tracking',visible:true,paused:false,app:'Safari',idle:0,live:[],events:[],error:'',notificationStatus:'Allowed'}
 const z=at('2026-12-20')+10*3600000
 Date.now=()=>z
 receive(snap)
 function notes(){return calls.filter(m=>m.op==='notify')}
 if(notes().length!==1)throw Error('morning')
 function tick(seconds,host='youtube.com / Shorts'){
  now=z+seconds*1000
  checkAlerts(stats(z,now,[[1,'site:'+host,'Test',z,now]]))
 }
 tick(59);tick(60,'youtube.com')
 if(notes().length!==1)throw Error('ordinary YouTube tagged')
 tick(60);tick(61)
 if(notes().length!==2||!notes()[1].text.includes('limit'))throw Error('budget after greeting')
 tick(660,'instagram.com / Reels');tick(662)
 if(notes().length!==3)throw Error('strict repeat')
 p.dnd=true;tick(1260);p.dnd=false
 data.paused=true;tick(1261);data.paused=false
 data.notificationStatus='Blocked';tick(1262)
 if(notes().length!==3)throw Error('suppression')
 data.notificationStatus='Allowed';tick(1263)
 if(notes().length!==4)throw Error('recovery')
 go('Settings')
 }""")
 pg.click('[data-do=testAlert]')
 assert pg.evaluate('calls.at(-1).op')=='testAlert'
 pg.evaluate("""()=>{calls=[];receive({...snap,notificationStatus:'Blocked in System Settings'})}""")
 pg.click('[data-do=testAlert]')
 assert pg.evaluate("!calls.some(x=>x.op==='testAlert')")
 print('One-minute limit after greeting, Shorts vs ordinary YouTube, Reels, strict repeats, DND, pause and permission feedback passed')
 b.close()
