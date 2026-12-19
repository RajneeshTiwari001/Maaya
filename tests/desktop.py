"""Real browser rendering with an instrumented WK message transport. No account requests."""
import sys, pathlib,os
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]
url=(root/'Desktop.html').as_uri()
bootstrap="""
window.calls=[];
window.webkit={messageHandlers:{desktop:{postMessage(m){calls.push(m)}}}};
"""
fixture="""() => {
window.fixture={
 busy:false,status:'',chat:[],inbox:[],model:'gemma3:4b',health:'Ready',models:['gemma3:4b','test:8b'],paused:false,
 context:true,persona:'Test user',notes:[],handles:Object.fromEntries(Object.keys(src).map(k=>[k,src[k][2]])),snapshots:{},tasks:[],goal:'',
 next:['JavaScript · Trace a click','Draw the flow from a click to a change on screen. Which variable holds the new value?'],
 timer:0,quiet:false,tracking:false,access:false,category:'Waiting',screenAI:false,alerts:false,banners:true,coach:true,limit:25,
 files:false,folder:'',custom:false,lc:'',lcSwitch:'Recent accepted',week:Array.from({length:7},(_,i)=>({date:'2026-12-'+(13+i),seconds:-1})),
 focus:0,fun:0,creator:0,recording:0,count:0,growing:false,unreadable:0,day:'2026-12-19',test:true,review:'No measurement yet.'
};maaya('state',fixture)
}"""
def run(browser,engine):
 p=browser.new_page(viewport={'width':1180,'height':780})
 errors=[]
 p.on('pageerror',lambda x:errors.append(str(x)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.set_default_timeout(2500)
 p.add_init_script(bootstrap)
 p.goto(url)
 def cmd(act):
  m=p.evaluate("calls.at(-1)")
  assert m['action']==act,(m,act)
  return m
 def click(a):p.locator('[data-a="'+a+'"]').first.click()
 def update(s):p.evaluate("patch=>maaya('state',Object.assign(fixture,patch))",s)
 def tab(key):p.locator('aside [data-v="'+key+'"]').click()
 def snap(name):
  if os.getenv('MAAYA_QA') and engine=='chromium':p.screenshot(path='/tmp/'+engine+name+'.png')
 cmd('ready');p.evaluate(fixture);cmd('tested')
 snap('home')
 click('goalForm');p.fill('#field','Test focus');p.locator('#editor [type=submit]').click()
 assert cmd('goal')['value']=='Test focus'
 click('timer');assert cmd('timer')['value']=='25'
 click('routine');assert cmd('routine')['value']=='code'
 click('addNext');assert cmd('task')['value'].startswith('JavaScript')
 click('taskForm');p.fill('#field','Revise arrays');p.locator('#editor [type=submit]').click()
 assert cmd('task')['value']=='Revise arrays'
 sample={'title':'Revise arrays','id':'t1','done':False,'due':0}
 update({'tasks':[sample],'goal':'Work on Java arrays','tracking':True,'access':True,'files':True,'focus':5500,'fun':465,'recording':2100})
 click('complete');assert cmd('complete')['key']=='t1'
 tab('plan');click('start');cmd('timer');click('remove');click('confirm');cmd('deleteTask')
 update({'tasks':[dict(sample,done=True,reviewAt=1)]})
 click('practice');assert cmd('practice')['value']=='again'
 p.locator('[data-a=practice][data-v=good]').click();assert cmd('practice')['key']=='t1'
 update({'tasks':[sample]})
 tab('chat');p.fill('#askbox','Array hint');p.press('#askbox','Shift+Enter');p.type('#askbox','please');p.press('#askbox','Enter')
 assert cmd('ask')['value']=='Array hint\nplease'
 attack='<img src=x onerror="alert(1)"> & 🧠'
 update({'chat':[{'role':'assistant','text':attack}],'lc':'test'})
 assert p.locator('.bubble').text_content()==attack and p.locator('img').count()==0
 click('lc');cmd('lc');click('lcOpen');cmd('lcOpen')
 p.fill('#askbox','keep my draft');update({'fun':600})
 assert p.input_value('#askbox')=='keep my draft'
 tab('accounts');snap('accounts')
 assert p.locator('.account [data-a=lookup]:disabled').count()==5
 click('handleForm');p.fill('#field','ExampleUser');p.locator('#editor [type=submit]').click()
 assert cmd('handle')['value']=='ExampleUser'
 update({'handles':dict.fromkeys(['GitHub','YouTube','LinkedIn','LeetCode','GeeksforGeeks'],'ExampleUser')})
 click('handleForm');p.fill('#field','');p.locator('#editor [type=submit]').click()
 assert cmd('handle')['value']==''
 for k in ['GitHub','YouTube','LinkedIn','LeetCode','GeeksforGeeks']:
  p.locator('[data-a=lookup][data-k="'+k+'"]').click()
  assert cmd('lookup')['key']==k
 click('snapshotForm');p.fill('#field',attack);p.locator('#editor [type=submit]').click();cmd('snapshot')
 tab('memory');click('noteForm');p.fill('#field','Practice arrays');p.locator('#editor [type=submit]').click()
 assert cmd('note')['value']=='Practice arrays'
 update({'notes':[attack],'persona':attack});click('noteForm')
 click('cancel');click('remove');click('confirm');assert cmd('removeNote')['key']=='0'
 tab('settings');snap('settings')
 for a in ['screen','coach','files','banners','screenAI','health','folder','update','pause']:
  click(a);cmd(a)
 p.select_option('[data-setting=limit]','15');assert cmd('limit')['value']=='15'
 p.select_option('[data-setting=model]','test:8b');assert cmd('model')['value']=='test:8b'
 update({'paused':True,'health':'Offline'})
 tab('today');assert p.locator('#askbox').is_disabled()
 update({'paused':False,'health':'Ready','week':[{'date':'2026-12-'+str(i+13),'seconds':i*100} for i in range(7)]})
 tab('insights');assert p.locator('[data-level]').last.evaluate('e=>e.style.height')=='100%'
 tab('today');snap('active')
 for width,height in [(810,570),(950,670),(1180,780),(1440,900)]:
  p.set_viewport_size({'width':width,'height':height})
  for name in ['chat','insights','inbox','settings','accounts','memory','plan','today']:
   tab(name)
   assert p.evaluate("['scroll','page','dock'].every(k=>$(k).scrollWidth<=$(k).clientWidth+1)"),(width,name)
  if width==810:snap('compact')
 work={'sessions':[],'jobs':[],'analytics':{},'style':'Balanced','language':'Hinglish','eco':False}
 update({'work':work,'chat':[{'role':'assistant','text':attack,'sources':'Test · Java'}]})
 tab('chat');click('pin')
 assert p.input_value('#field')==attack
 click('cancel')
 tab('today');click('checkpoint')
 for key,value in {'topic':'Java','progress':'Fixed two indices','blocker':'Duplicates','next':'Trace all equal input'}.items():p.fill('[name='+key+']',value)
 p.locator('#workForm [type=submit]').click()
 session=cmd('saveSession')['fields']
 assert session['next']=='Trace all equal input'
 p.evaluate("maaya('saved','saveSession')")
 work['sessions']=[dict(session,id='sample',at=1780000000)]
 update({'work':work});click('continue');assert cmd('resumeSession')['key']=='sample'
 tab('memory')
 p.select_option('[data-setting=style]','Interview');assert cmd('style')['value']=='Interview'
 p.select_option('[data-setting=language]','English');assert cmd('language')['value']=='English'
 tab('settings');click('eco');cmd('eco');click('diagnose');cmd('diagnose')
 tab('studio');click('chooseCode');cmd('chooseCode')
 p.evaluate("""maaya('documents',[inspectSource('Sum.java','class Sum {\\n int total = a[i]+a[j];\\n while(left < right) {}\\n}'),inspectSource('main.js','let text = "<img src=x>"')])""")
 assert p.locator('.finding').count()==2
 assert p.locator('#preview .chosen').text_content().strip().startswith('2 ')
 p.fill('#reviewQ','Which type is used?')
 p.locator('[data-a=reviewLine]').last.click()
 click('inspectLine');mc=cmd('inspectLine');assert mc['fields']['line']==3 and mc['value']=='Which type is used?'
 snap('code')
 p.locator('[data-a=switchFile]').last.click()
 assert '<img' in p.locator('#preview').text_content() and p.locator('img').count()==0
 click('discardCode');cmd('discardCode');p.evaluate("maaya('documents',[])")
 assert p.locator('#preview').count()==0
 def section(name):p.locator('[data-a=section][data-v="'+name+'"]').click()
 section('career');click('jobForm')
 for key,value in {'company':'Example','role':'Web developer','skills':'JavaScript, SQL, SQL'}.items():p.fill('[name='+key+']',value)
 p.locator('#workForm [type=submit]').click()
 job=cmd('saveJob')['fields'];assert job['due']==0
 p.evaluate("maaya('saved','saveJob')")
 work['jobs']=[dict(job,id='abc')];update({'work':work})
 assert p.locator('[data-a=skill]').count()==2
 click('jobPrep');assert cmd('jobPrep')['key']=='abc'
 snap('career');click('forget');click('confirm');assert cmd('erase')['value']=='job'
 section('creator');click('chooseAnalytics');cmd('chooseAnalytics')
 work['analytics']={'views':110,'count':2,'hours':3,'subs':2,'subsLabel':'Net subscribers','at':1780000000,'leaders':[{'title':attack,'views':89},{'title':'JS practice','views':21}],'advice':'Try another opening.'}
 update({'work':work});assert p.locator('progress').count()==2 and not p.locator('img').count()
 click('creatorPrep');cmd('creatorPrep');snap('creator')
 section('routines');click('runRoutine');assert cmd('runRoutine')['value']=='study'
 for width,height in [(810,570),(950,670),(1180,780),(1440,900)]:
  p.set_viewport_size({'width':width,'height':height})
  for k in ['routines','creator','career','code']:
   section(k)
   if k=='code':p.evaluate("""maaya('documents',[inspectSource('LongFilename123.java','class Sum {\\n int total = a[i]+a[j];\\n while(left < right) {}\\n}')])""")
   assert p.evaluate("['scroll','page'].every(k=>$(k).scrollWidth<=$(k).clientWidth+1)"),(width,k)
 p.evaluate("maaya('clear','')")
 assert p.locator('#preview').count()==0
 assert not errors,errors
 print(engine,'passed 48 view/size combinations, command routing, escaping, timers, tasks, chat, settings and forms')
 p.close()
with sync_playwright() as pw:
 for engine in (sys.argv[1:] or ['chromium','webkit']):
  exe=os.getenv('TEST_CHROMIUM');args={'executable_path':exe} if engine=='chromium' and exe else {}
  b=getattr(pw,engine).launch(**args)
  run(b,engine);b.close()
