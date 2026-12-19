import Cocoa
import WebKit

// Only the bundled page can send a command. Model output and remote previews are text.
extension Maaya: WKScriptMessageHandler, WKNavigationDelegate {
    func setupWindow(){
        let menu=NSMenu()
        func group(_ name:String,_ commands:[(String,String,String)]) {
            let item=NSMenuItem()
            let items=NSMenu(title:name)
            for (title,selector,key) in commands {
                items.addItem(withTitle:title,action:NSSelectorFromString(selector),keyEquivalent:key)
            }
            menu.addItem(item)
            item.submenu=items
        }
        group("Maaya",[("Hide Maaya","hide:","h"),("Quit Maaya","terminate:","q")])
        group("Edit",[("Undo","undo:","z"),("Redo","redo:","Z"),("Cut","cut:","x"),("Copy","copy:","c"),("Paste","paste:","v"),("Select All","selectAll:","a")])
        group("Window",[("Minimize","performMiniaturize:","m"),("Close","performClose:","w")])
        NSApp.mainMenu=menu
        pop.title="Maaya"
        pop.isReleasedWhenClosed=false
        pop.contentMinSize=NSSize(width:810,height:570)
        pop.appearance=NSAppearance(named:.darkAqua)
        if let screen=NSScreen.main {
            let f=screen.visibleFrame
            pop.setContentSize(NSSize(width:min(1180,f.width-36),height:min(780,f.height-60)))
        }
        pop.center()
        if !selfTest {pop.setFrameAutosaveName("Maaya Desktop")}
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self,name:"desktop")
        let view=WKWebView(frame:NSRect(x:0,y:0,width:1000,height:650),configuration:config)
        web=view
        view.navigationDelegate=self
        view.underPageBackgroundColor=NSColor(white:0.06,alpha:1)
        pop.contentView=view
        loadPage()
    }
    func loadPage(){
        ready=false
        guard let url=Bundle.main.url(forResource:"Desktop",withExtension:"html") else {fatalError("Missing desktop")}
        web.loadFileURL(url,allowingReadAccessTo:url.deletingLastPathComponent())
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){loadPage()}
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
        let page=Bundle.main.url(forResource:"Desktop",withExtension:"html")
        let allowed=action.targetFrame?.isMainFrame==true && action.request.url?.standardizedFileURL==page?.standardizedFileURL
        decisionHandler(allowed ? .allow : .cancel)
    }
    func sendUI(_ event:String,_ payload:Any){
        guard ready else{return}
        web.callAsyncJavaScript("return window.maaya(kind, data)",arguments:["kind":event,"data":payload],in:nil,in:.page){result in
            if case .failure(let e)=result {NSLog("Desktop message error: %@",e.localizedDescription)}
        }
    }
    func queueSync(){
        guard ready,!needsSync else{return}
        needsSync=true
        DispatchQueue.main.async { [weak self] in
            guard let self=self else{return}
            self.needsSync=false
            if self.awaiting && !self.busy {
                self.awaiting=false
                self.chat.append(["role":"assistant","text":self.note,"sources":self.sources.joined(separator:"\n")])
                self.sources=[]
                self.chat=Array(self.chat.suffix(40))
            }
            self.sendUI("state",self.state())
        }
    }
    func state()->[String:Any] {
        let d=selfTest ? Day() : journal.totals
        let days=prefs.dictionary(forKey:"focusDays7") ?? [:]
        var week=[[String:Any]]()
        for offset in -6...0 {
            if let date=Calendar.current.date(byAdding:.day,value:offset,to:Date()){
                let key=dayKey(date)
                week.append(["date":key,"seconds":days[key] ?? -1])
            }
        }
        let suggestion=nextSuggestion()
        var data:[String:Any]=[
            "busy":busy,"status":busy ? note : "","chat":chat,"inbox":inbox,
            "model":model,"health":health,"models":available,"paused":paused,
            "context":contextOn,"persona":persona,"notes":memories,"handles":handles,
            "snapshots":snapshots,"tasks":tasks,"goal":goal,"next":suggestion,
            "timer":reminder?.timeIntervalSince1970 ?? 0,"quiet":quiet>Date(),
            "tracking":tracking,"access":access,"category":lastSample(),"screenAI":useModelForScreen,
            "alerts":alerts,"banners":banners,"coach":coach,"limit":limit,
            "files":files,"folder":folderName,"custom":journal.folder != nil,
            "lc":checkedHandle,"lcSwitch":statsButton,"week":week,
            "focus":d.focus ?? 0,"fun":d.fun,"creator":d.projects,
            "recording":d.recording,"count":d.files.count,"growing":journal.activeOutput,
            "unreadable":journal.missed,"day":d.date,"test":selfTest
        ]
        let finished=tasks.filter{$0["finished"] as? String==d.date}.count
        data["work"]=work.payload
        data["pattern"]=journal.hours.insight()
        data["energySaving"]=energySaving
        data["recallStatus"]=recallStatus
        data["diagnostic"]=diagnostic
        data["tip"]=rules.call("dailyTip",[week,d.focus ?? 0,d.fun,finished]).toString() ?? ""
        data["review"]=selfTest ? "Offline test" : review()
        return data
    }
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
        guard message.frameInfo.isMainFrame,message.name=="desktop",
              let body=message.body as? [String:Any],let action=body["action"] as? String else{return}
        if action=="ready" {ready=true;queueSync();if !documents.isEmpty{sendUI("documents",documents)};return}
        if selfTest {
            if action=="tested" {print("Maaya desktop and native bridge passed");exit(0)}
            return
        }
        guard ready,!sleeping,!locked else{return}
        let value=(body["value"] as? String ?? "").trimmingCharacters(in:.whitespacesAndNewlines)
        let key=body["key"] as? String ?? ""
        let due=(body["due"] as? NSNumber)?.doubleValue ?? 0
        guard value.count<=3000,key.count<=100 else{return}
        defer {queueSync()}
        switch action {
        case "pause":pause();sendUI("clear","")
        case "quiet":
            if quiet>Date(){quiet = .distantPast;prefs.removeObject(forKey:"quiet7")}else{snooze()}
        case "quit":NSApp.terminate(nil)
        case "clear":let alertsToKeep=inbox;reset();inbox=alertsToKeep;sendUI("clear","")
        case "inboxClear":inbox=[];center.removeAllDeliveredNotifications()
        case "stop":
            if diagnostic=="Testing…"{diagnostic="Test stopped"}
            sources=[];turn+=1;links.cancel();brain.cancel();busy=false;note="Request stopped."
        case "ask":submit(value)
        case "copy":
            guard let i=Int(value),chat.indices.contains(i),let text=chat[i]["text"] else{return}
            NSPasteboard.general.clearContents();NSPasteboard.general.setString(text,forType:.string);toast("Copied")
        case "goal":goal=String(value.prefix(160));toast("Goal saved")
        case "timer":
            if value=="0" {reminder=nil}
            else if let n=Int(value),[15,25,45,60].contains(n),!stopped{reminder=Date().addingTimeInterval(Double(n)*60)}
        case "task":toast(saveTask(value,key,due))
        case "practice":
            guard let i=tasks.firstIndex(where:{$0["id"] as? String==key}),tasks[i]["done"] as? Bool==true else{return}
            if value=="stop" {tasks[i].removeValue(forKey:"reviewAt");tasks[i].removeValue(forKey:"level");return}
            let previous=tasks[i]["level"] as? Int ?? 0
            guard let result=rules.call("reviewStep",[previous,value]).toDictionary() as? [String:Int],
                  let level=result["level"],let days=result["days"],let dueDate=Calendar.current.date(byAdding:.day,value:days,to:Date()) else{return}
            tasks[i]["level"]=level;tasks[i]["reviewAt"]=dueDate.timeIntervalSince1970
            toast("Practice scheduled in "+String(days)+(days==1 ? " day" : " days"))
        case "routine":
            guard !stopped,["code","creator"].contains(value) else{return}
            if value=="creator" {snooze();launch("obs");launch("studio");toast("Coaching quiet for 30 minutes. Recording stays manual.")}
            else {if reminder==nil {reminder=Date().addingTimeInterval(1500)};launch("code");toast("Focus timer running")}
        case "complete","deleteTask":
            guard let i=tasks.firstIndex(where:{$0["id"] as? String==key}) else{return}
            if action=="deleteTask" {tasks.remove(at:i)}
            else {
                let done=tasks[i]["done"] as? Bool != true
                tasks[i]["done"]=done
                tasks[i]["finished"]=done ? dayKey() : ""
                if !done {tasks[i].removeValue(forKey:"reviewAt");tasks[i].removeValue(forKey:"level")}
            }
        case "note":
            guard !busy else{toast("Stop the current request first.");return}
            toast(saveNote(value,index:Int(key)))
        case "removeNote":if !busy,let i=Int(key){removeNote(i);toast("Note removed")}else{toast("Stop the current reply first.")}
        case "persona":
            guard value.isEmpty || rules.string("memoryCommand","remember: "+value).hasPrefix("add:") else{toast("Remove sensitive text or links.");return}
            prefs.set(value,forKey:"persona8");dialogue=[];toast("Background saved on this Mac")
        case "context":prefs.set(contextOn,forKey:"contextOff8");reset();sendUI("clear","")
        case "handle":
            guard handles[key] != nil else{return}
            let old=handles[key]
            handles[key]=value
            if !value.isEmpty && profile(key)==nil {handles[key]=old;toast("Enter a valid username only.");return}
            if old != value {if key=="YouTube"{work.delete("analytics","")};snapshots.removeValue(forKey:key);reset();sendUI("clear","")}
            toast(value.isEmpty ? "Username removed" : "Profile saved")
        case "snapshot":
            guard handles[key] != nil,value.count<=1500 else{return}
            if value.isEmpty {snapshots.removeValue(forKey:key);toast("Snapshot removed")}
            else {
                guard rules.call("safeImport",[value]).toBool() else{toast("Remove credentials or sensitive information first.");return}
                snapshots[key]=value;toast("Snapshot saved locally")
            }
            dialogue=[]
        case "lookup","visit":
            guard let path=profile(key) else{toast("Add a valid username in Accounts first.");return}
            if action=="lookup" {submit(path)} else{openLink(path)}
        case "lcOpen":visitStats()
        case "lc":if !busy && !stopped && !checkedHandle.isEmpty {
            awaiting=true
            if value=="refresh" {refreshStats()}else{switchStats()}
        }
        case "screen":enableScreen();sendUI("clear","")
        case "files":recordings()
        case "folder":folder()
        case "removeFolder":journal.select(nil);refresh()
        case "banners":prefs.set(banners,forKey:"bannersOff8")
        case "test":prefs.set(false,forKey:"bannersOff8");test()
        case "coach":prefs.set(coach,forKey:"coachOff8")
        case "screenAI":prefs.set(!useModelForScreen,forKey:"screenAI8");scan+=1;brain.cancelScreen()
        case "limit":if let n=Int(value),[5,10,15,25,45].contains(n){prefs.set(n,forKey:"limit8");journal.resetRun()}
        case "model":if !busy,available.contains(value){prefs.set(value,forKey:"model8");dialogue=[];diagnostic="No generation test yet";checkModel()}
        case "health":refresh();checkModel()
        case "launch":launch(value)
        case "update":chooseUpdate()
        case "export":exportReview()
        default:routeWorkspace(action,value,key,body)
        }
    }
    func toast(_ value:String){sendUI("toast",value)}
    func submit(_ q:String){
        guard !busy,!awaiting,!stopped,!q.isEmpty else{toast("Resume Maaya or finish the current request.");return}
        awaiting=true;sources=[]
        chat.append(["role":"user","text":q])
        message=q
        sendUI("go","chat")
        ask()
    }
    func handleLocal(_ q:String)->Bool {
        let command=rules.string("deskCommand",q)
        if command=="next" {
            let result=rules.call("priorityTask",[tasks,Date().timeIntervalSince1970])
            let open=result.isObject ? result.toDictionary() as? [String:Any] : nil
            if let title=open?["title"] as? String {note=(open?["done"] as? Bool==true ? "Review · " : "Next · ")+title}
            else{note=nextSuggestion().joined(separator:"\n")}
        }else if command.hasPrefix("task:"){note=saveTask(String(command.dropFirst(5)),"",0)}
        else if command.hasPrefix("timer:"),let n=Double(command.dropFirst(6)){
            if reminder==nil {reminder=Date().addingTimeInterval(n*60);note="Focus timer started · "+String(Int(n))+" min"}
            else {note="A focus timer is already running."}
        }else if command.hasPrefix("due:"){
            let pieces=command.split(separator:":",maxSplits:2)
            guard pieces.count==3,let n=Double(pieces[1]) else{return false}
            note=saveTask(String(pieces[2]),"",Date().timeIntervalSince1970+n*60)
        }else{return false}
        return true
    }
    func nextSuggestion()->[String] {
        let done=tasks.filter{$0["done"] as? Bool==true}.compactMap{$0["title"] as? String}
        return rules.call("nextStep",[done]).toArray() as? [String] ?? []
    }
    func saveTask(_ value:String,_ id:String,_ due:Double)->String{
        guard !value.isEmpty,value.count<=150,due.isFinite,due>=0,due<32503680000 else{return "Check the title and reminder date."}
        let now=Date().timeIntervalSince1970
        if due>0 && due<=now {return "Choose a future reminder."}
        if let i=tasks.firstIndex(where:{$0["id"] as? String==id}) {
            tasks[i]["title"]=value;tasks[i]["due"]=due
        }else{
            guard id.isEmpty,tasks.count<200 else{return "Remove an old task first."}
            tasks.append(["title":value,"id":UUID().uuidString,"due":due,"done":false,"finished":""])
        }
        return due>0 ? "Task and reminder saved" : "Task saved"
    }
    func fireTasks(_ now:Date){
        for i in tasks.indices {
            if let at=tasks[i]["reviewAt"] as? Double,at>0,at<=now.timeIntervalSince1970,tasks[i]["done"] as? Bool==true,tasks[i]["notifiedAt"] as? Double != at {
                tasks[i]["notifiedAt"]=at
                notify("Try without notes · "+(tasks[i]["title"] as? String ?? "Practice"),"Revision due")
            }
            guard tasks[i]["done"] as? Bool==false,let due=tasks[i]["due"] as? Double,due>0,due<=now.timeIntervalSince1970 else{continue}
            tasks[i]["due"]=0.0
            notify(tasks[i]["title"] as? String ?? "Check your plan","Task reminder")
        }
    }
    func taskSummary()->String{
        let n=tasks.filter{$0["finished"] as? String==dayKey()}.count
        let pending=tasks.filter{$0["done"] as? Bool==false}.compactMap{$0["title"] as? String}
        let next=pending.first.map{" Next · "+$0} ?? ""
        return "Today · \(n) done, \(pending.count) pending."+next
    }
    func importContext(_ q:String,_ mode:String)->String {
        let lower=q.lowercased()
        var keys=handles.keys.filter{lower.contains($0.lowercased())}
        if mode=="creator" || mode=="shorts" {keys.append("YouTube")}
        if lower.contains("gfg"){keys.append("GeeksforGeeks")}
        if lower.contains("internship"){keys.append(contentsOf:["LinkedIn","GitHub"])}
        let material=Set(keys).sorted().compactMap{key in snapshots[key].map{key+" · "+String($0.prefix(700))}}
        return String(material.joined(separator:"\n").prefix(1400))
    }
    func checkModel(){
        healthRevision+=1
        let id=healthRevision
        health="Checking"
        brain.tags{[weak self] raw in
            guard let self=self,self.healthRevision==id else{return}
            self.available=self.rules.call("modelList",[raw ?? ""]).toArray() as? [String] ?? []
            self.health=raw==nil ? "Offline" : (self.available.contains(self.model) ? "Ready" : "Model missing")
            self.queueSync()
        }
    }
    func openLink(_ path:String){
        if let url=URL(string:path),!NSWorkspace.shared.open(url){toast("Could not open this link.")}
    }
    func launch(_ key:String){
        let repo="https://github.com/RajneeshTiwari001/"
        let links=["repo":repo+"Maaya","jobs":"https://www.linkedin.com/jobs/","practice":"https://leetcode.com/problemset/","github":"https://github.com/","studio":"https://studio.youtube.com/","ollama":"https://ollama.com/download/mac","privacy":"x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture"]
        if let url=links[key]{openLink(url);return}
        let ids=["code":"com.microsoft.VSCode","obs":"com.obsproject.obs-studio","startAI":"com.electron.ollama"]
        if let id=ids[key],let url=NSWorkspace.shared.urlForApplication(withBundleIdentifier:id){
            NSWorkspace.shared.openApplication(at:url,configuration:NSWorkspace.OpenConfiguration()){_,error in
                DispatchQueue.main.asyncAfter(deadline:.now()+2){
                    if error != nil {self.toast("Could not open the selected app.")}
                    if key=="startAI"{self.checkModel()}
                }
            }
        }else {toast("App not found. Start it manually if installed elsewhere.")}
    }
    func exportReview(){
        let panel=NSSavePanel()
        panel.nameFieldStringValue="Maaya-"+dayKey()+".txt"
        guard panel.runModal() == .OK,let u=panel.url else{return}
        do{
            try ("Maaya · "+dayKey()+"\n"+goal+"\n"+review()+"\n").write(to:u,atomically:true,encoding:.utf8)
            toast("Review exported")
        }catch{toast("Could not save the review.")}
    }
    func chooseUpdate(){
        let panel=NSOpenPanel()
        panel.canChooseDirectories=true;panel.canChooseFiles=false;panel.allowsMultipleSelection=false
        panel.message="Choose a newer extracted Maaya folder from a trusted source."
        guard panel.runModal() == .OK,let folder=panel.url else{return}
        let file=folder.appendingPathComponent("Install.command")
        let info=folder.appendingPathComponent("Info.plist")
        guard let data=try? Data(contentsOf:info),let metadata=try? PropertyListDecoder().decode(UpdateInfo.self,from:data),
              metadata.CFBundleIdentifier=="io.github.maaya.desktop",let version=Int(metadata.CFBundleVersion),
              let current=Bundle.main.infoDictionary?["CFBundleVersion"] as? String,let build=Int(current),version>build,
              FileManager.default.isExecutableFile(atPath:file.path),
              (try? file.resourceValues(forKeys:[.isSymbolicLinkKey]).isSymbolicLink)==false else{
            toast("Select a newer extracted Maaya release with an executable Install.command.");return
        }
        let confirm=NSAlert()
        confirm.messageText="Quit and run installer for build \(version)?"
        confirm.informativeText="This runs local code from \(folder.path). The source is not authenticated. Continue only if you trust it and have reviewed it."
        confirm.addButton(withTitle:"Cancel");confirm.addButton(withTitle:"Run installer")
        guard confirm.runModal() == .alertSecondButtonReturn else{return}
        if NSWorkspace.shared.open(file){NSApp.terminate(nil)}else{toast("macOS did not open the installer.")}
    }
}
private struct UpdateInfo:Decodable {
    let CFBundleIdentifier:String
    let CFBundleVersion:String
}
