// Exercise the shipped JS against the actual loopback API. DOM is simulated.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const link = new URL(fs.readFileSync(0,'utf8'))
const nodes = {}
function element() {
  return {style:{setProperty(){}},classList:{toggle(){}},append(){},addEventListener(){},
    showModal(){this.open=true},close(){this.open=false}, hidden:true,innerHTML:'',textContent:''}
}
const document = {
  querySelectorAll:()=>[],createElement:element,body:element(),activeElement:{tagName:'BODY'},
  querySelector:q => q.includes('[data-task') ? null : nodes[q] ??= element(),
  addEventListener(){}
}
const context = vm.createContext({document, location:link, sessionStorage:{setItem(){},removeItem(){}},
  addEventListener(){},history:{replaceState(){}},matchMedia:()=>element(),AbortSignal,
  setTimeout,clearTimeout,structuredClone,console,fetch:(path,options)=>fetch(new URL(path,link),
    {...options,headers:{...options.headers, Origin:link.origin}})})
context.window = context
const run = source => vm.runInContext(source,context)
async function test(){
  for(const file of ['engine.js','bridge.js','app.js']){
    const res = await fetch(new URL(file,link))
    assert.ok(res.ok)
    await run(await res.text())
  }
  assert.equal(nodes['#error'].textContent,'')
  assert.match(nodes.dialog.innerHTML,/Start activity/)
  assert.equal(nodes['#pause'].textContent,'Start activity')
  run("p.started=true;document.querySelector('dialog').close();commitGoal({id:'1',title:'Study',minutes:25,date:day(now),repeat:'Once',priority:1})")
  await run("send('snapshot')")
  run("changeGoal('1',day(now),true)")
  await run("send('snapshot')")
  assert.equal(run('p.goals[0].done.length'),1)
  for (const section of run('Object.keys(icons)')){
    run('go('+JSON.stringify(section)+')')
    assert.ok(nodes['#content'].innerHTML.length>50)
    assert.doesNotMatch(nodes['#content'].innerHTML,/Mac & backups|Read active Safari|launch at login/)
  }
  assert.match(nodes['#content'].innerHTML,/Local backups/)
  run("start('Pomodoro'); stop()")
  await run("send('snapshot')")
  assert.equal(run('p.focusLog.length'),1)
  assert.ok(nodes['#saveWarning'].hidden)
  assert.equal(nodes['#error'].textContent,'')
  assert.match(run('data={};settings()'),/Mac & backups/)
  console.log('Dashboard bridge, goal persistence, pages, focus, Mac settings passed (simulated DOM)')
}
test().then(()=>process.exit(0),e=>{console.error(e);process.exit(1)})
