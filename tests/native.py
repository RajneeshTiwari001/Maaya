"""Compile portable production Swift methods, with in-memory notification and JS test doubles."""
from pathlib import Path
import subprocess,tempfile
main=Path('main.swift').read_text()
desk=Path('Desktop.swift').read_text()
mon=Path('Monitor.swift').read_text()
common=Path('Common.swift').read_text()
def section(text,a,b):
 return text[text.index(a):text.index(b,text.index(a))]
src="""import Foundation
#if canImport(FoundationNetworking)
import FoundationNetworking
#endif
"""
src+=section(main,'func minutes','final class Maaya')+section(mon,'func dayKey','func digest')+section(mon,'struct Day','final class Journal')+mon[mon.index('func containerDuration'):]
src+=common[common.index('final class Brain'):]
src+="""
final class Maaya {
 let prefs=UserDefaults(suiteName:"maaya-fixture-"+UUID().uuidString)!
 var sent=[String]()
 func notify(_ text:String,_ title:String){sent.append(text)}
 var tasks=[[String:Any]](){didSet{prefs.set(tasks,forKey:"tasks")}}
 var snapshots=["YouTube":"videos","LinkedIn":"bio","GitHub":"repos","GeeksforGeeks":"practice"]
 var handles=profileDefaults(["GitHub":"mine"])
"""
src+=section(main,'    func profile(','    func saveNote(')
src+=section(desk,'    func saveTask','    func checkModel')
src+="""
}
let m=Maaya()
let now=Date().timeIntervalSince1970
precondition(m.saveTask("DSA","",now+300).contains("reminder"))
precondition(m.tasks.count==1)
let id=m.tasks[0]["id"] as! String
precondition(m.saveTask("Revise","bad",0).contains("Remove"))
precondition(m.saveTask("Revise",id,now-30).contains("future"))
precondition(m.saveTask("Revise",id,now+400).contains("reminder"))
precondition(m.taskSummary().contains("Next · Revise"))
m.fireTasks(Date())
precondition(m.sent.isEmpty)
m.tasks=m.prefs.array(forKey:"tasks") as! [[String:Any]]
m.fireTasks(Date(timeIntervalSince1970:now+500))
m.fireTasks(Date(timeIntervalSince1970:now+600))
precondition(m.sent==["Revise"])
m.tasks[0]["done"]=true
m.tasks[0]["due"]=now+100
m.tasks[0]["finished"]=dayKey()
m.fireTasks(Date(timeIntervalSince1970:now+600))
precondition(m.sent.count==1 && m.taskSummary().contains("1 done, 0 pending"))
m.tasks[0]["reviewAt"]=now-360
m.fireTasks(Date());m.fireTasks(Date())
precondition(m.sent.count==2 && m.sent[1].contains("Revise"))
precondition(m.profile("GitHub")=="https://github.com/mine")
m.handles["GitHub"]="../attacker"
precondition(m.profile("GitHub")==nil)
precondition(m.importContext("internship","chat").contains("bio"))
precondition(!m.importContext("internship","chat").contains("videos"))
precondition(m.importContext("short","shorts").contains("videos"))
precondition(minutes(3661)=="1h 1m")
let file=URL(fileURLWithPath:CommandLine.arguments[1]).appendingPathComponent("clip.mkv")
let bytes:[UInt8]=[0x1a,0x45,0xdf,0xa3,0x15,0x49,0xa9,0x66,0x87,0x44,0x89,0x84,0x44,0x7a,0,0]
try Data(bytes).write(to:file)
precondition(containerDuration(file)==1)
for n in 0..<bytes.count{
 try Data(bytes.prefix(n)).write(to:file)
 precondition(containerDuration(file)==0)
}
print("Swift reminder persistence, deduplication, summaries, profile routing and MKV truncation tests passed")
"""
with tempfile.TemporaryDirectory() as temp:
 p=Path(temp)
 f=p/'main.swift';f.write_text(src)
 subprocess.run(['swiftc','-swift-version','5',str(f),'-o',str(p/'test')],check=True)
 subprocess.run([str(p/'test'),temp],check=True)
