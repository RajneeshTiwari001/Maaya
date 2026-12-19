"""Run the Swift model client against a local protocol fixture or an existing Ollama instance."""
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
import tempfile,threading,subprocess,sys,json
live='--live' in sys.argv
seen=[]
class Fixture(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def respond(self,obj,status=200):
  self.send_response(status)
  if status==307:self.send_header('Location','/unexpected')
  self.end_headers()
  self.wfile.write(json.dumps(obj).encode())
 def do_GET(self):
  assert self.path=='/api/tags'
  self.respond({'models':[{'name':'gemma3:4b'}]})
 def do_POST(self):
  seen.append(self.path)
  assert self.path=='/api/chat'
  obj=json.loads(self.rfile.read(int(self.headers['Content-Length'])))
  assert obj['stream']==False and self.headers.get('Cookie') is None
  q=obj['messages'][-1]['content']
  if q=='history':
   assert len(obj['messages'])==4
   assert obj['messages'][1]['content']=='new'
  assert obj['options']['num_ctx']==6144
  if q=='classify':assert obj['options']['num_predict']==7
  response={'message':{'role':'assistant','content':' READY '}}
  if q=='invalid':self.respond({'message':{'role':'user','content':'wrong'}})
  elif q=='badstatus':self.respond(response,503)
  elif q=='redirect':self.respond(response,307)
  else:self.respond(response)
server=None
if not live:
 server=ThreadingHTTPServer(('127.0.0.1',0),Fixture)
 threading.Thread(target=server.serve_forever,daemon=True).start()
common=Path('Common.swift').read_text()
native='''import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
'''+common[common.index('final class Brain'):common.index('// Separate, cookie-free')]
prompts=Path('Personal.swift').read_text()
native+=prompts[prompts.index("enum StudioPrompt"): ]
if server:native=native.replace('127.0.0.1:11434','127.0.0.1:'+str(server.server_port))
native+='''let client=Brain()
func check(_ question:String,_ expect:Bool=true,_ done:@escaping()->Void){
 let old=String(repeating:"X",count:12000)
 let pairs=[["role":"user","content":old],["role":"assistant","content":"old reply"],["role":"user","content":"new"],["role":"assistant","content":"new reply"]]
 client.ask("Return only the one word READY.",question,history:question=="history" ? pairs : [],background:question=="classify"){answer in
    precondition((answer=="READY")==expect)
    if !expect {precondition(answer==nil)}
    done()
 }
}
client.tags { body in
 guard let body=body,body.contains("gemma3:4b") else{exit(2)}
 check("READY"){
'''
if live:
 native+='''
 print("Real Ollama diagnostic passed")
 let sample="  1  int[] nums = {2, 4, 5};\\n  2  for(int i=0;i<=nums.length;i++){\\n  3      System.out.println(nums[i]);\\n  4  }"
 let sys=StudioPrompt.system("Hinglish","Balanced",StudioPrompt.review(2,""))
 client.ask(sys,"BEGIN MATERIAL\\n"+sample+"\\nEND MATERIAL",format:StudioPrompt.schema){reply in
 guard let answer=reply,!answer.isEmpty else{exit(3)}
 guard let text=StudioPrompt.render(answer,line:2,sample:sample) else{print(answer.prefix(850));exit(4)}
 print(text)
 exit(0)
 }
'''
else:
 native+='''
 check("history"){check("classify"){check("invalid",false){check("badstatus",false){check("redirect",false){
 print("Local Swift inference transport, history budget, failure and redirect tests passed")
 exit(0)
 }}}}}
'''
native+='''}
}
dispatchMain()
'''
try:
 with tempfile.TemporaryDirectory() as t:
  m=Path(t)/'main.swift';m.write_text(native)
  exe=Path(t)/'brain'
  subprocess.run(['swiftc','-swift-version','5',str(m),'-o',str(exe)],check=True)
  subprocess.run([str(exe)],timeout=240 if live else 15,check=True)
 if server:assert seen==['/api/chat']*6
finally:
 if server:server.shutdown()
