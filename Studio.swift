import Cocoa
import JavaScriptCore
import UniformTypeIdentifiers

extension Maaya {
    var energySaving:Bool {work.eco || ProcessInfo.processInfo.isLowPowerModeEnabled}
    func routeWorkspace(_ action:String,_ value:String,_ key:String,_ body:[String:Any]) {
        let fields=body["fields"] as? [String:Any] ?? [:]
        switch action {
        case "resumeSession":
            guard !stopped,reminder==nil,let item=work.sessions.first(where:{$0["id"] as? String==key}),
                  let next=item["next"] as? String else{return}
            goal=next;reminder=Date().addingTimeInterval(1500);sendUI("go","today");toast("25 min started · Daily goal updated")
        case "saveSession","saveJob":
            let text=fields.values.compactMap{$0 as? String}.joined(separator:" ")
            guard rules.call("safeImport",[text]).toBool(),!rules.call("hasSensitiveSource",[text]).toBool() else{
                toast("Remove sensitive data before saving.");return
            }
            let isJob=action=="saveJob"
            let ok=isJob ? work.saveJob(fields,key) : work.saveSession(fields,key)
            guard ok else{toast("Check all fields, lengths and workspace capacity.");return}
            recall.clear();dialogue=[]
            sendUI("saved",action)
            toast(isJob ? "Opportunity saved" : "Checkpoint saved. Find your next step on Today.")
        case "erase":
            guard ["job","session","analytics","hours"].contains(value) else{return}
            if value=="hours"{journal.hours.clear()}else{work.delete(value,key)}
            recall.clear();dialogue=[]
            toast("Removed from this Mac’s active workspace")
        case "style":
            work.setStyle(value);toast("Reply preference · "+work.style)
        case "language":
            work.setLanguage(value);toast("Reply language · "+work.language)
        case "eco":
            work.setEco(!work.eco);scan+=1;brain.cancelScreen();reader.cancel();journal.resetRun()
        case "chooseCode","chooseAnalytics":
            guard !stopped,!busy else{toast("Resume Maaya and finish the current request first.");return}
            importLocal(table:action=="chooseAnalytics")
        case "discardCode":
            documents=[];sendUI("documents",documents)
            if busy && lastMode=="source" {turn+=1;brain.cancel();busy=false;note="Review cancelled."}
            if lastMode=="source"{dialogue=[];lastMode=""}
            toast("File excerpts removed. Clear chat to remove review replies.")
        case "inspectLine":
            guard let index=Int(key),documents.indices.contains(index),
                  let line=(fields["line"] as? NSNumber)?.intValue,(1...5000).contains(line) else{return}
            let doc=documents[index],name=doc["name"] as? String ?? "Source"
            let sample=rules.call("excerpt",[doc,line]).toString() ?? ""
            guard !sample.isEmpty else{return}
            let q=String(value.prefix(450))
            studioAsk(label:"Review · "+name+" · L"+String(line)+(q.isEmpty ? "" : "\n"+q),
                      mode:"source",material:sample,
                      instruction:StudioPrompt.review(line,q),line:line)
        case "jobPrep":
            guard let job=work.jobs.first(where:{$0["id"] as? String==key}) else{return}
            let company=job["company"] as? String ?? "",role=job["role"] as? String ?? ""
            studioAsk(label:"Prepare · "+company+" · "+role,mode:"career",material:[company,role,job["skills"] as? String ?? ""].joined(separator:"\n"),
                      instruction:"Use only the supplied role and skills. Ask one realistic mock interview question. Suggest a 30-minute exercise to uncover gaps. Do not claim a specific company asks this or invent experience.")
        case "creatorPrep":
            guard !work.analytics.isEmpty else{return}
            let summary=rules.call("studioReport",[work.analytics]).toString() ?? ""
            studioAsk(label:"Plan my next video from my saved export",mode:"studio",material:summary,
                      instruction:"Use the top titles in this user-provided export. Propose one related low-editing video and a hook. Identify one assumption to test. Do not quote account numbers or imply that correlation proves causation.")
        case "diagnose":
            guard !busy,!stopped else{toast("Resume Maaya and finish the current reply first.");return}
            guard health=="Ready" else{checkModel();toast("Checking local models. Retry after selecting an installed chat model.");return}
            turn+=1;let id=turn
            busy=true;note="Testing local generation…";diagnostic="Testing…"
            let start=Date()
            brain.ask("Return only the one word READY.","READY"){[weak self] reply in
                guard let self=self,self.turn==id,!self.stopped else{return}
                self.busy=false
                if let answer=reply,!answer.isEmpty {
                    let seconds=String(format:"%.1f",Date().timeIntervalSince(start))
                    self.diagnostic=(answer.uppercased().trimmingCharacters(in:.punctuationCharacters)=="READY" ? "Generation passed" : "Reply received, format differed")+" · "+seconds+" s"
                }else{self.diagnostic="No reply. Check Ollama and the selected model."}
                self.toast(self.diagnostic);self.queueSync()
            }
        case "runRoutine":
            guard !stopped,!busy else{toast("Resume and finish your request first.");return}
            let specs:[String:(Int,[String])]=["study":(45,["code","practice"]),"career":(25,["jobs"]),"creator":(0,["obs","studio"])]
            guard let (duration,steps)=specs[value] else{return}
            if duration==0 {snooze()}
            else if reminder==nil {reminder=Date().addingTimeInterval(Double(duration)*60)}
            for step in steps {
                if let link=profile(step){openLink(link)}else{launch(step)}
            }
        default:break
        }
    }
    func importLocal(table:Bool){
        let panel=NSOpenPanel()
        panel.canChooseDirectories=false
        panel.canChooseFiles=true
        panel.allowsMultipleSelection = !table
        panel.resolvesAliases=false
        if table {panel.allowedContentTypes=[.commaSeparatedText]}
        panel.message=table ? "Choose an English YouTube Studio data CSV. Saves a local summary, including top titles." : "Choose up to five small source files. They stay in this session. Review the visible excerpt before asking Ollama."
        let revision=turn
        guard panel.runModal() == .OK,!stopped,revision==turn else{return}
        guard !panel.urls.isEmpty,panel.urls.count<=5 else{toast("Choose 1–5 files.");return}
        var selected=[[String:Any]]()
        do {
            for url in panel.urls {
                let content=try LocalWorkspace.read(url,table:table)
                let result=table ? rules.call("studioStats",[content]) : rules.call("inspectSource",[url.lastPathComponent,content])
                guard let info=result.toDictionary() as? [String:Any] else{toast("Could not parse this file.");return}
                if let error=info["error"] as? String {toast(error);return}
                if table {
                    // Remove JS nulls before the preferences write.
                    let safe=stripNulls(info)
                    work.saveAnalytics(safe)
                    toast("Saved summary for your imported video rows.")
                    return
                }
                selected.append(info)
            }
            documents=selected
            sendUI("documents",documents)
        }catch{toast(table ? "Choose a readable UTF-8 CSV under 1.5 MB." : "Choose supported UTF-8 source files under 120 KB each. No links or hidden files.")}
    }
    func studioAsk(label:String,mode:String,material:String,instruction:String,line:Int=0){
        guard !busy,!awaiting,!stopped else{toast("Finish the current request or resume Maaya.");return}
        guard health=="Ready" else{checkModel();toast("Check Ollama in Settings. Offline review is still available.");return}
        turn+=1;let id=turn
        awaiting=true;busy=true;checkedHandle="";dialogue=[];youtubeData="";socialData="";lastMode=mode
        chat.append(["role":"user","text":label]);sendUI("go","chat")
        note="Reviewing with "+model+"…"
        sources=[label]
        let system=StudioPrompt.system(work.language,work.style,instruction)
        brain.ask(system,"BEGIN MATERIAL\n"+material+"\nEND MATERIAL",format:mode=="source" ? StudioPrompt.schema : nil){[weak self] reply in
            guard let self=self,self.turn==id,!self.stopped else{return}
            self.busy=false
            guard let reply=reply,!reply.isEmpty else{self.note="No local response. Check Ollama in Settings.";return}
            if self.rules.call("unsupportedClaim",[reply]).toBool(){self.note="Unverified account claim withheld. Check the source directly.";return}
            if mode=="source" {
                guard let text=StudioPrompt.render(reply,line:line,sample:material) else{
                    self.note="I couldn't verify the review. Try another model or use the offline questions in Studio."
                    return
                }
                self.note=text
            }else{self.note=reply}
            self.dialogue=[["role":"user","content":label],["role":"assistant","content":String(self.note.prefix(1200))]]
        }
    }
    func recallAndReply(_ question:String,_ mode:String,_ id:Int){
        let candidates=Array(memories.reversed())+work.sessionTexts
        guard contextOn,!candidates.isEmpty,mode != "social" else{respond(question,mode,id,retry:false);return}
        recall.match(question,candidates,semantic:!energySaving){[weak self] hits,semantic in
            guard let self=self,self.turn==id,!self.stopped else{return}
            self.recallStatus=semantic ? "Semantic + keyword" : "Keyword"
            self.sources=hits
            self.respond(question,mode,id,retry:false)
        }
    }
}
