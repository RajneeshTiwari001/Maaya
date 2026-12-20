from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox'])
 pg=b.new_page()
 pg.set_default_timeout(2000)
 pg.add_init_script('window.calls=[];window.webkit={messageHandlers:{maaya:{postMessage:m=>calls.push(structuredClone(m))}}}')
 pg.goto((root/'Web/index.html').as_uri())
 pg.evaluate("""()=>{boot({started:true,name:'Original'});receive({app:'Code',visible:true,error:'',idle:0,status:'Tracking',live:[],events:[]})}""")
 def click(op): pg.locator('[data-do="'+op+'"]').first.click()
 click('Settings');pg.fill('[name=name]','Draft');click('Goals')
 assert pg.is_visible('dialog')
 click('cancel');assert pg.input_value('[name=name]')=='Draft'
 click('Goals');click('discard');click('Settings')
 assert pg.input_value('[name=name]')=='Original'
 pg.fill('[name=name]','New');pg.click('#prefs button[type=submit]')
 pg.evaluate('saveResult(saveRevision,false)')
 assert pg.is_visible('#saveWarning')
 click('retrySave')
 assert pg.evaluate("calls.at(-1).prefs.name")== 'New'
 pg.evaluate("saveResult(saveRevision-1,true)")
 assert pg.is_visible('#saveWarning')
 pg.evaluate("saveResult(saveRevision,true);saveResult(saveRevision-1,false)")
 assert not pg.is_visible('#saveWarning')
 click('Focus');pg.fill('#schedule','20:00');click('Goals');click('cancel')
 assert pg.input_value('#schedule')=='20:00'
 click('schedule');click('Goals');assert not pg.is_visible('dialog')
 print('Unsaved forms, discard, save failure, retry and stale acknowledgements passed with mock bridge')
 b.close()
