"""Exercise startup and migration in JavaScriptCore with a small DOM/bridge shim."""
import ctypes as C, pathlib, json, plistlib
lib=C.CDLL("libjavascriptcoregtk-4.1.so.0")
ptr=C.c_void_p
def declare(name,args,out):
 f=getattr(lib,name);f.argtypes=args;f.restype=out;return f
ctx=declare('JSGlobalContextCreate',[ptr],ptr)(None)
jsstr=declare('JSStringCreateWithUTF8CString',[C.c_char_p],ptr)
evaljs=declare('JSEvaluateScript',[ptr,ptr,ptr,ptr,C.c_int,C.POINTER(ptr)],ptr)
stringify=declare('JSValueToStringCopy',[ptr,ptr,ptr],ptr)
getstr=declare('JSStringGetUTF8CString',[ptr,C.c_char_p,C.c_size_t],C.c_size_t)
def run(script):
 err=ptr()
 result=evaljs(ctx,jsstr(script.encode('utf-8')),None,None,1,C.byref(err))
 out=C.create_string_buffer(550000)
 getstr(stringify(ctx,err if err.value else result,None),out,len(out))
 if err.value:raise RuntimeError(out.value.decode())
 return out.value.decode()
Path=pathlib.Path
run(Path('Rules.js').read_text())
assert run("selfTest()")=='true'
print('JavaScriptCore passed')
assert run('JSON.stringify(panelFrame(0,0,1470,924,1460,924))')=='[1062,366,400,550]'
assert run("chatMode('I love u')")=='chat'
assert run("unwantedRedirect('Let’s focus')")=='true'
assert run("chatMode('Mera goal kya hai?')")=='progress'
assert run("replyMode('suggest me some short idea','chat')")=='shorts'
assert run("incomplete('suggest me some short idea','Let’s brainstorm it')")=='true'
assert run("ytLink('https://www.youtube.com/@SampleChannel').path")=='@SampleChannel/videos'
assert run("ytLink('I love u')===null")=='true'
assert run("ytFollowup('channel kaisa hai?')")=='true'
assert run("ytFollowup('I love u')")=='false'
assert run("publicLink('https://github.com/ExampleUser/demo').kind")=='repo'
assert run("publicLink('https://www.linkedin.com/in/exampleuser/').kind")=='linkedin'
assert run("publicSummary('linkedin','Sign in')")==''
assert run("memoryCommand('yaad rakho: JS arrays')")=='add:JS arrays'
assert run("relevantMemory('JavaScript','coding',['JS arrays','DSA'])")=='JS arrays'
assert run("profileRoute('Can you access my LeetCode account?', 'Sample','')")=='lc:Sample'
assert run("profileRoute('aur rank?', 'Sample','Sample')")=='lc:Sample'
assert run("unsupportedClaim('You have completed 15 problems.')")=='true'
assert run("lcCard('not json','Sample','stats')")==''
assert run("JSON.parse(lcRequest('Sample')).variables.username")=='Sample'
assert run("recentCard('{}','Sample',1800000000)")==''
print('JavaScriptCore profile routing and failure checks passed')
assert run('lcSelfTest()')=='true'
assert run("JSON.stringify(nextStep([])).includes('JavaScript')")=='true'
assert run("deskCommand('task: Java')")=='task:Java'
assert run("publicLink('www.geeksforgeeks.org/user/test/').path")=='profile/test'
assert run("modelList('not json').length")=='0'
assert run("fallbackHint('event bubbling').length>0")=='true'
print('JavaScriptCore desktop checks passed')
run(Path('Intelligence.js').read_text())
assert run("newTests()")=='true'
assert run("deskIntent('aaj ka plan')")=='brief'
assert run("excerpt(inspectSource('a.js','x.sort()'),1).trim()")=='1  x.sort()'
print('Studio logic loaded in JavaScriptCore')
