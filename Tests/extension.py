import os,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
ext=str(Path(__file__).resolve().parents[1]/'BraveBlock')
with sync_playwright() as pw,tempfile.TemporaryDirectory() as root:
 ctx=pw.chromium.launch_persistent_context(root,executable_path=os.environ['CHROME'],headless=False,ignore_default_args=['--disable-extensions'],args=['--headless=new','--no-sandbox','--disable-extensions-except='+ext,'--load-extension='+ext])
 worker=ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker',timeout=5000)
 p=ctx.new_page()
 p.goto(worker.url.replace('worker.js','popup.html'))
 p.fill('#domains','example.com')
 p.click('#start')
 p.wait_for_function("document.getElementById('status').textContent.startsWith('Blocked')",timeout=3000)
 assert worker.evaluate('chrome.declarativeNetRequest.getSessionRules()')[0]['action']['type']=='block'
 p.click('#stop')
 p.wait_for_function("document.getElementById('status').textContent.startsWith('No active')",timeout=3000)
 assert worker.evaluate('chrome.declarativeNetRequest.getSessionRules()')==[]
 print('Real Chromium extension loaded and registered/cleared a session rule.')
 ctx.close()
