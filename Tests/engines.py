import ctypes as c,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]
code=(root/'Web/engine.js').read_text()+'\n'+(root/'Tests/regression.js').read_text()
r=subprocess.run(['node','-p',code],capture_output=True,text=True)
print('Node:',r.stdout or r.stderr[:350])
lib=c.CDLL('libjavascriptcoregtk-4.1.so.0')
ptr=c.c_void_p
def fun(name,result,*args):
 f=getattr(lib,name);f.argtypes=args;f.restype=result;return f
ctx=fun('jsc_context_new',ptr)()
v=fun('jsc_context_evaluate',ptr,ptr,c.c_char_p,c.c_ssize_t)(ctx,code.encode(),-1)
ex=fun('jsc_context_get_exception',ptr,ptr)(ctx)
if ex:raise AssertionError(fun('jsc_exception_to_string',c.c_char_p,ptr)(ex))
n=fun('jsc_value_to_int32',c.c_int,ptr)(v)
print('JavaScriptCore:',n)
assert n==20 and int(r.stdout)==20
