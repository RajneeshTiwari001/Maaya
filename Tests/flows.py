import os
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox'])
 pg=b.new_page(viewport={'width':820,'height':520})
 pg.set_default_timeout(2500)
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.add_init_script('window.calls=[];window.webkit={messageHandlers:{maaya:{postMessage:m=>calls.push(structuredClone(m))}}}')
 pg.goto((base/'Web/index.html').as_uri())
 pg.evaluate("""()=>{
 boot({started:true,name:'Long name '.repeat(4),alerts:true})
 const nowMs=Date.now(),s=nowMs-60000
 window.snap={app:'Test',visible:true,error:'',idle:0,status:'Tracking',live:[],events:[[1,'abc','<script>alert(1)</script>',s,nowMs]]}
 receive(snap);receive(snap)
 if(events.length!==1)throw Error('duplicate events')
 if(document.querySelector('#rows script, #content script'))throw Error('unescaped name')
 if(document.querySelectorAll('.bins>div').length!==48)throw Error('timeline')
 }""")
 probe=(base/"Sources/main.swift").read_text().split("let probe = ",1)[1].split(chr(34)*3)[1].strip()
 assert pg.evaluate(probe)
 def click(op):pg.locator('[data-do="'+op+'"]').first.click()
 for theme in ['Dark','Light','System']:
  click('Settings');pg.select_option('[name=theme]',theme);pg.click('#prefs button[type=submit]')
  for name in ['Today','Activity','Goals','Focus','Insights','Review','Settings']:
   click(name)
   assert pg.evaluate("document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth+1"),(theme,name)
 click('Goals');click('add');pg.fill('dialog [name=title]','Study 25 minutes')
 pg.select_option('dialog [name=repeat]','Habit');pg.click('dialog button[type=submit]')
 pg.check('[data-task]')
 pg.evaluate("""()=>{
 const saved=calls.filter(x=>x.op==='save').at(-1).prefs
 boot(saved)
 if(!tasks(now)[0].done.includes(day(now)))throw Error('reload lost habit')
 now=at('2026-12-20')+13*3600000
 p.sent={day:day(now)};p.alerts=true;p.dnd=false;p.mode='Strict'
 p.session={start:now-90000,end:now+60000,type:'Pomodoro'}
 const t=stats(midnight(now),now,[[2,'site:youtube.com / Shorts','shorts',now-55000,now]])
 calls=[];checkAlerts(t);checkAlerts(t)
 if(calls.filter(x=>x.op==='notify').length!==1)throw Error('session nudge')
 now+=600000;checkAlerts(t)
 if(p.focusLog.at(-1).complete)throw Error('late session incorrectly counted')
 }""")
 assert not errors,errors
 print('Small-window checks in 3 themes, replay, escaped names, goals reload, focus nudge & late timer passed')
 b.close()
