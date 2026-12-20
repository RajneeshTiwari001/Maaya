import os
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--no-sandbox'])
 page=b.new_page(timezone_id="Asia/Kolkata")
 page.add_init_script("window.calls=[];window.webkit={messageHandlers:{maaya:{postMessage:m=>calls.push(structuredClone(m))}}}")
 page.goto((root/'Web/index.html').as_uri())
 page.evaluate("""()=>{
 boot({alerts:true,started:true,night:'01:00',morning:'08:00'})
 const z=at('2026-12-21')
 data={status:'Tracking',paused:false}
 const notes=()=>calls.filter(x=>x.op==='notify')
 function tick(t){now=t;checkAlerts(current())}
 ingest([[1,'com.microsoft.VSCode','Code',z-3600000,z],[2,'site:youtube.com / Shorts','Shorts',z,z+1200000]])
 tick(z-600000)
 if(notes().length)throw Error('Early night alert')
 tick(z+3600000)
 tick(z+3602000)
 if(notes().length!==1||!notes()[0].text.includes('1h 00m')||!notes()[0].text.includes('20m'))throw Error('Incorrect cross-midnight review '+JSON.stringify(notes()))
 if(!notes()[0].text.includes('Sunday'))throw Error('Missed weekly review')
 tick(z+7000000)
 if(notes().length!==1)throw Error('Duplicate night alert')
 p.sent={day:day(now)}
 tick(z+28740000)
 if(notes().length!==1)throw Error('Stale bedtime alert at breakfast')
 tick(z+28800000)
 if(notes().length!==2||!notes().at(-1).text.includes('Good morning'))throw Error('Morning lost')
 p.night='22:30'
 data.paused=true;tick(z+81000000)
 if(notes().length!==2)throw Error('Pause ignored')
 data.paused=false;tick(z+81200000)
 if(notes().length!==3)throw Error('Resume missed review')
 tick(z+86400000)
 if(notes().length!==3)throw Error('Midnight repeat')
 }""")
 print('Night review, after-midnight schedule, Sunday, duplicate suppression, pause and next morning passed')
 b.close()
