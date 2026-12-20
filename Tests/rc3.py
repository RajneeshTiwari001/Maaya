"""Recreate the reported score, common navigation and notification cases."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox'])
 pg=b.new_page(viewport={'width':1120,'height':710},timezone_id='Asia/Kolkata')
 pg.set_default_timeout(2200)
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 pg.add_init_script("""window.calls=[];window.webkit={messageHandlers:{maaya:{postMessage:m=>{calls.push(structuredClone(m));if(m.op==='save')queueMicrotask(()=>saveResult(m.revision,true))}}}}
 window.tick=new Date(2026,11,20,10,24,20).getTime()
 Date.now=()=>window.tick""")
 pg.goto((root/'Web/index.html').as_uri())
 pg.evaluate("""()=>{
 boot({started:true,accent:'#7edcca'})
 let s=Date.now()-369200
 window.snap={status:'Tracking',app:'Maaya',idle:0,visible:true,error:'',paused:false,live:[],events:[
 ['com.apple.Safari','Safari',280300],['com.brave.Browser','Brave Browser',73100],['com.apple.Terminal','Terminal',11500],['net.whatsapp.WhatsApp','WhatsApp',2500],['com.apple.finder','Finder',1100],['com.microsoft.VSCode','Code',700]
 ].map(([id,n,d],i)=>[i+1,id,n,s,s+=d])}
 receive(snap)
 }""")
 def click(op):pg.locator('[data-do="'+op+'"]').first.click()
 def shot(name):
  if os.environ.get('SHOTS'):pg.screenshot(path='/tmp/m3-'+name+'.png')
 shot('today')
 ring=pg.inner_text('.ring b')
 click('Review')
 shot('review')
 line=pg.evaluate("reviewLines(report()).find(x=>x.startsWith('Productivity'))")
 print('Screenshot fixture',ring,line)
 assert ring in line and '100%' not in line
 click('Insights')
 assert ring in pg.inner_text('.metrics')
 click('Activity')
 pg.fill('#search','safari')
 click('Today');click('Activity')
 assert pg.input_value('#search')==''
 pg.select_option('[data-rule="com.apple.Safari"]','Productive')
 click('Today');assert pg.inner_text('.ring b')=='76%'
 click('Review');assert 'Productivity 76%' in pg.inner_text('#content')
 click('pdf');assert pg.evaluate("calls.at(-1).text.includes('Productivity 76%')")
 click('tomorrow')
 assert pg.input_value('#datePick')=='2026-12-21' and pg.evaluate("document.querySelector('main').scrollTop")==0
 click('add');pg.fill('dialog [name=title]','Study Java');pg.click('dialog [type=submit]')
 assert pg.is_disabled('[data-task]')
 click('reset')
 click('add');pg.fill('dialog [name=title]','Record a Short');pg.click('dialog [type=submit]')
 pg.check('[data-task]');click('Review')
 assert 'Goals completed 1 of 1' in pg.inner_text('#content')
 click('Goals');click('edit');pg.fill('dialog [name=title]','Edit video');pg.click('dialog [type=submit]')
 assert pg.is_checked('[data-task]') and 'Edit video' in pg.inner_text('#content')
 click('offline');pg.fill('dialog [name=title]','Notebook');pg.click('dialog [type=submit]')
 assert 'Notebook' in pg.inner_text('#content')
 click('removeOffline');click('dropLog');assert 'Notebook' not in pg.inner_text('#content')
 assert not errors,errors
 print('Consistent score, category edits, PDF input, search reset, future goals, goal edit and offline entry passed')
 b.close()
