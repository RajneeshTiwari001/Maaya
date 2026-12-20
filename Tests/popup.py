from pathlib import Path
from playwright.sync_api import sync_playwright
import os
ext=Path(__file__).resolve().parents[1]/'BraveBlock'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox'])
 pg=b.new_page()
 pg.set_default_timeout(2500)
 pg.add_init_script("""(()=>{
 let dispatch,storage={}
 window.rules=[]
 const chrome=window.chrome=Object.assign(window.chrome||{},{
  runtime:{onMessage:{addListener:f=>dispatch=f},sendMessage:m=>new Promise(r=>dispatch(m,{},r)),onStartup:{addListener(){}}},
  alarms:{create:async()=>{},clear:async()=>{},onAlarm:{addListener(){}}},
  storage:{local:{set:async o=>Object.assign(storage,o),get:async()=>storage}},
  declarativeNetRequest:{getSessionRules:async()=>rules,updateSessionRules:async o=>window.rules=o.addRules}
 })
 """+(ext/'worker.js').read_text()+"\n})()")
 pg.goto((ext/'popup.html').as_uri())
 pg.fill('#domains','https://invalid.com');pg.click('#start')
 assert 'full domain' in pg.inner_text('#error') and not pg.evaluate('rules.length')
 pg.fill('#domains','EXAMPLE.com\nexample.com');pg.fill('#minutes','1');pg.click('#start')
 assert pg.input_value('#domains')=='example.com' and 'remaining' in pg.inner_text('#remaining')
 assert pg.evaluate('rules.length')==1
 pg.click('#stop')
 assert pg.inner_text('#status')=='No active blocks' and pg.evaluate('rules.length')==0
 pg.click('#start')
 pg.fill('#domains','next.example.com')
 pg.evaluate('()=>{const t=Date.now()+61000;Date.now=()=>t;refresh()}')
 pg.wait_for_function("document.querySelector('#status').textContent==='No active blocks'")
 assert pg.input_value('#domains')=='next.example.com' and not pg.evaluate('rules.length')
 print('Popup with simulated extension APIs passed validation, countdown, clear, expiry and draft preservation')
 b.close()
