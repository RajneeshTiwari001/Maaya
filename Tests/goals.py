from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,tempfile
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw,tempfile.TemporaryDirectory() as folder:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox'])
 pg=b.new_page(viewport={'width':840,'height':540},timezone_id='Asia/Kolkata')
 pg.set_default_timeout(2500)
 errors=[]
 pg.on('pageerror',lambda e:errors.append(str(e)))
 disk=Path(folder)/'planner.json'
 def persist(v):
  disk.write_text(json.dumps(v))
  return json.loads(disk.read_text())==v
 pg.expose_function('persist',persist)
 pg.add_init_script("""window.testClock=new Date(2026,11,20,13,0).getTime();Date.now=()=>testClock;
 window.webkit={messageHandlers:{maaya:{postMessage(m){if(m.op==='save'){
 const {revision,prefs}=structuredClone(m)
 if(window.fail)return queueMicrotask(()=>window.saveResult(revision,false,"Disk full"))
 window.readyWrite=persist(prefs).then(ok=>window.saveResult(revision,ok,""))
 }}}}}""")
 def boot():
  pg.goto((root/'Web/index.html').as_uri())
  pg.evaluate("""prefs=>{boot(prefs);window.snap={idle:0,status:'Tracking',paused:false,app:'Maaya',events:[],live:[],visible:true,error:''};receive(snap)}""",json.loads(disk.read_text()) if disk.exists() else {'started':True})
  pg.evaluate("window.readyWrite")
 def click(op):
  pg.locator('[data-do="'+op+'"]').first.click()
  pg.evaluate('window.readyWrite')
 boot()
 script=(root/'Sources/main.swift').read_text().split('let goalProbe = ',1)[1].split('"""')[1]
 assert pg.evaluate('async()=>{'+script+'}')=='2026-12-20'
 pg.reload();boot()
 assert pg.is_checked('[data-task]')
 click('Goals');click('toggleGoal');assert not pg.is_checked('[data-task]')
 click('add');click('saveEntry')
 assert pg.is_visible('#formError') and 'name' in pg.inner_text('#formError')
 pg.fill('#goal [name=title]','Goal 2')
 pg.fill('#goal [name=minutes]','0');click('saveEntry')
 assert '1440' in pg.inner_text('#formError')
 pg.fill('#goal [name=minutes]','20')
 pg.press('#goal [name=title]','Enter');pg.evaluate('window.readyWrite')
 assert pg.locator('[data-task]').count()==2
 for n in (3,4,5):
  click('Today');click('add');pg.fill('#goal [name=title]','Goal '+str(n));click('saveEntry')
 assert pg.inner_text('#title')=='Goals' and pg.locator('[data-task]').count()==5
 pg.evaluate('window.fail=true')
 click('toggleGoal')
 assert 'Disk full' in pg.inner_text('#saveWarning')
 pg.evaluate('window.fail=false');click('retrySave')
 assert not pg.is_visible('#saveWarning')
 pg.reload();boot();click('Goals')
 assert pg.is_checked('[data-task]') and pg.locator('[data-task]').count()==5
 click('add');pg.fill('#goal [name=title]','Next week');pg.fill('#goal [name=date]','2026-12-27');click('saveEntry')
 assert pg.input_value('#datePick')=='2026-12-27' and pg.is_disabled('[data-task]')
 click('edit');click('delete');click('dropGoal')
 click('preset');assert 'Study' in pg.inner_text('#content')
 assert not errors,errors
 print('Goal startup probe JS, disk roundtrip via mock bridge, undo, input errors, Enter, fifth goal, retry, reload, dates, delete and presets passed')
 b.close()
