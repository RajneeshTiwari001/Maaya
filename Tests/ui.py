from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/chromium"),args=['--no-sandbox'])
 page=b.new_page(viewport={"width":1120,"height":680})
 page.set_default_timeout(2000)
 errors=[]
 page.on("pageerror",lambda e: errors.append(str(e)))
 page.add_init_script('Date.now=()=>new Date(2026,11,20,16,0).getTime();window.out=[];window.webkit={messageHandlers:{maaya:{postMessage:m=>out.push(m)}}}')
 page.goto((Path(__file__).resolve().parents[1]/'Web/index.html').as_uri())
 page.evaluate("""()=>{boot({});let s=Date.now()-12000000;window.dataTest={status:'Tracking',app:'Maaya',idle:0,visible:true,live:[],events:[['com.microsoft.VSCode','Visual Studio Code',5400],['site:leetcode.com','leetcode.com',2400],['site:youtube.com / Shorts','youtube.com / Shorts',1200],['com.apple.finder','Finder',900],['safari','Safari',600]].map(([id,n,d],i)=>[i+1,id,n,s,s+=d*1000])};receive(dataTest)}""")
 def click(x):page.locator('[data-do="'+x+'"]').first.click()
 click('begin');click('add')
 page.fill('[name=title]','Finish revision <test>');page.click('dialog button[type=submit]')
 page.check('[data-task]')
 assert page.locator('[data-task]').is_checked()
 page.wait_for_timeout(490);page.screenshot(path='/tmp/home.png')
 for w in [820,1120]:
  page.set_viewport_size({"width":w,"height":620})
  for tab in ['Today','Goals','Insights','Review','Activity','Focus','Settings']:
   click(tab)
   assert page.evaluate("document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth+2"),tab
 click("Activity");page.fill('#search','safari');assert page.locator('#rows .line').count()==1
 page.select_option('[data-rule]','Productive');click("exclude");click("Settings");click("allow")
 page.select_option('[name=theme]','Light');page.click('#prefs button[type=submit]')
 click("Focus");click("session");click("end")
 click('Goals');click('offline');page.fill('dialog [name=title]','Reading');page.click('dialog button[type=submit]')
 click("Review");click("csv");click("pdf")
 assert page.evaluate("out.some(x=>x.op==='csv'&&x.text.includes('Safari'))&&out.some(x=>x.op==='pdf')")
 click('Insights')
 for u in ['Week','Month','Year','Day']:page.select_option('#period',u)
 click('Today');page.wait_for_timeout(490);page.screenshot(path='/tmp/light.png')
 page.evaluate("""()=>{
 let clock=at('2026-12-20')+15*3600000;now=clock;p.alerts=true;p.dnd=false;p.sent={day:day(now),morning:true};p.mode='Normal';p.limit=5
 let sample=stats(midnight(now),now,[[100,'site:youtube.com / Shorts','Shorts',now-600000,now]])
 out.length=0;checkAlerts(sample);checkAlerts(sample)
 if(out.filter(x=>x.op==='notify').length!==1)throw Error('duplicate or missed nudge')
 p.dnd=true;now+=3600000;p.sent={day:day(now)};out.length=0;checkAlerts(sample)
 if(out.some(x=>x.op==='notify'))throw Error('DND')
 p.dnd=false;p.session={start:now-60000,end:now-1000,type:'Pomodoro'};checkAlerts(sample)
 if(p.session||!p.focusLog.at(-1).complete)throw Error('focus timer')
 }""")
 click("Settings");page.fill('[name=name]','Unsaved edit')
 page.evaluate("receive({...dataTest,app:'Finder',events:[]})")
 assert page.input_value('[name=name]')=='Unsaved edit'
 assert not errors,errors
 print('UI flows, exports bridge payload, 7 views at 2 widths passed')
 b.close()
