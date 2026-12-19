from pathlib import Path
import tree_sitter_swift
from tree_sitter import Language,Parser
parser=Parser(Language(tree_sitter_swift.language()))
def check(n):
 if n.is_error or n.is_missing:
  print(file,n.start_point,n.end_point,n.text[:100])
 for c in n.children:
  if c.has_error:check(c)
fail=False
for file in Path('.').glob('*.swift'):
 root=parser.parse(file.read_bytes()).root_node
 if root.has_error:fail=True;check(root)
 else: print(file,'parsed')
assert not fail
panel=Path('main.swift').read_text()
bridge=Path("Desktop.swift").read_text()
assert "setupWindow()" in panel and ".regular" in panel and "NSStatusBar" not in panel
assert "message.frameInfo.isMainFrame" in bridge and "nonPersistent()" in bridge
assert "loadFileURL" in bridge and "standardizedFileURL" in bridge and "callAsyncJavaScript" in bridge
assert "action.request.url?.standardizedFileURL" in bridge and "eval(" not in Path('Desktop.js').read_text()
assert 'case "update":chooseUpdate()' in bridge and 'confirm.runModal()' in bridge
assert '"Maaya"' in bridge
worker=Path('Monitor.swift').read_text().split('Task.detached(priority:.utility) {',1)[1].split('}.value',1)[0]
assert 'w.title' not in worker and 'self.' not in worker
print('Desktop bridge and window title capture checks passed')
assert 'pop=NSWindow' in panel and '.titled,.closable' in panel
assert 'didResignKeyNotification' not in panel and 'guard placePanel()' not in panel
assert 'opened7' not in panel and 'pop.makeKeyAndOrderFront(nil)' in panel
print('Window launch and fallback source checks passed')
stats=panel.split('private func publicStats',1)[1].split('func refreshStats',1)[0]
assert 'brain.ask' not in stats and 'lcCard' in stats and 'recentCard' in stats
assert 'id==self.turn' in stats and '!self.stopped' in stats
assert 'profileRoute' in panel and panel.index('profileRoute',panel.index('func ask()'))<panel.index('beginReply(q,id)')
print('Verified stats bypass model and ignore cancelled requests in source')
