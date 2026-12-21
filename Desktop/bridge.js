'use strict'
// The native WebKit build never loads this file.
window.maayaDesktop = (() => {
  let token = location.hash.slice(1)
  try {
    token ||= sessionStorage.getItem('maaya-session')
    if (token) sessionStorage.setItem('maaya-session', token)
    history.replaceState(null, '', '/')
  } catch { /* Storage disabled. Reload using the original private link. */ }
  let version, timer, stopped = false, pending = 0, queue = Promise.resolve()
  const quit = document.createElement('button')
  quit.textContent = 'Quit'
  document.querySelector('header .row').append(quit)
  quit.onclick = () => {
    if (dirty || !$('#saveWarning').hidden || pending) return toast('Save your changes before quitting.')
    enqueue({op:'quit'})
  }
  window.addEventListener('beforeunload', e => {
    if (!stopped && (pending || dirty || !$('#saveWarning').hidden)) {
      e.preventDefault()
      e.returnValue = true
    }
  })

  async function api(body) {
    const response = await fetch('/api', {
      method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer '+token},
      body:JSON.stringify(body), signal:AbortSignal.timeout(10000)
    })
    if (!response.ok) throw new Error(response.status === 413 ? 'Planner too large to save.' :
      'Check that the Maaya launcher is running and reopen its private link.')
    return response.json()
  }

  function download(text) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff', text], {type:'text/csv;charset=utf-8'}))
    a.download = 'Maaya-' + day(Date.now()) + '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }

  function printReport(text) {
    const sheet = document.createElement('pre')
    sheet.style.cssText = 'white-space:pre-wrap;font:14px/1.5 system-ui;color:black;background:white'
    sheet.textContent = text
    const style = document.createElement('style')
    style.textContent = '@media print {body>*:not(pre){display:none!important}body{background:white}}'
    document.body.append(sheet, style)
    window.print()
    sheet.remove()
    style.remove()
  }

  async function dispatch(msg) {
    if (stopped) return
    if (msg.op === 'ready') {
      const init = await api(msg)
      version = init.version
      boot(init.prefs)
      msg = {op:'snapshot'}
    }
    if (msg.op === 'save') {
      const result = await api({...msg, version})
      if (result.conflict) throw new Error('Planner changed in another tab. Copy unsaved edits and reload.')
      version = result.version
      saveResult(msg.revision, true)
      return
    }
    if (msg.op === 'backup') return toast('Saved in Backups · ' + (await api(msg)).file)
    if (msg.op === 'quit') {
      await api(msg)
      stopped = true
      try { sessionStorage.removeItem('maaya-session') } catch {}
      document.body.textContent = 'Maaya has stopped. You can close this tab.'
      return
    }
    clearTimeout(timer)
    let snapshot
    do {
      snapshot = await api({...msg, after:receivedThrough})
      receive(snapshot)
      msg = {op:'snapshot'}
    } while (snapshot.more)
    $('#pause').textContent = snapshot.manual ? (snapshot.paused ? 'Start activity' : 'Stop activity')
      : (snapshot.paused ? 'Start tracking' : 'Pause')
    $('#status').textContent = snapshot.manual ? (snapshot.paused ? 'Manual' : 'Recording') : snapshot.status
    timer = setTimeout(() => enqueue({op:'snapshot'}), 1000)
  }

  function enqueue(msg) {
    if (msg.op === 'save') pending++
    queue = queue.then(() => dispatch(msg)).catch(error => {
      if (msg.op === 'save') saveResult(msg.revision, false, error.message)
      else {
        $('#error').textContent = error.message
        if (msg.op === 'snapshot' || msg.op === 'pause') {
          clearTimeout(timer)
          timer = setTimeout(() => enqueue({op:'snapshot'}), 3000)
        }
      }
    }).finally(() => { if (msg.op === 'save') pending-- })
    return queue
  }

  return msg => {
    if (msg.op === 'permission' || msg.op === 'notify') return // checkAlerts displays the message.
    if (msg.op === 'testAlert') return toast('Maaya · Reminders are working in this tab.')
    if (msg.op === 'csv') return download(msg.text)
    if (msg.op === 'pdf') return printReport(msg.text)
    if (msg.op === 'pause' && data.manual && data.paused) {
      const label = window.prompt('Activity name (up to 80 characters), for example Study or Editing')?.trim()
      if (!label) return
      if (label.length > 80) return toast('Use 80 characters or fewer.')
      if (p.exclude.includes('manual:' + label.toLowerCase())) return toast('Allow this activity in Settings first.')
      msg.label = label
    }
    return enqueue(structuredClone(msg))
  }
})()
