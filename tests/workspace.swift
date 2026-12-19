import Foundation
func dayKey(_ date:Date)->String{
    let p=Calendar.current.dateComponents([.year,.month,.day],from:date)
    return "\(p.year ?? 0)-\(p.month ?? 0)-\(p.day ?? 0)"
}
@main
struct Tests {
    static func main() throws {
        let suite="local.maaya.fixture."+UUID().uuidString
        let defaults=UserDefaults(suiteName:suite)!
        defer{defaults.removePersistentDomain(forName:suite)}
        var w=LocalWorkspace(defaults)
        let row:[String:Any]=["topic":"Hashing","progress":"A","blocker":"B","next":"C"]
        precondition(!w.saveSession([:],""))
        for i in 1...45{precondition(w.saveSession(row,"",at:Date(timeIntervalSince1970:Double(i))))}
        precondition(w.sessions.count==40 && w.sessions[0]["at"] as? Double==45)
        let id=w.sessions[0]["id"] as! String
        w.delete("session",id)
        precondition(!w.saveSession(row,id))
        precondition(LocalWorkspace(defaults).sessions.count==39)
        var job:[String:Any]=["role":"Frontend","company":"Example","stage":"Applied","due":100.0,"skills":"JS"]
        precondition(w.saveJob(job,""))
        let jid=w.jobs[0]["id"] as! String
        let early=Date(timeIntervalSince1970:90),late=Date(timeIntervalSince1970:120)
        precondition(w.takeDue(early).isEmpty)
        precondition(w.takeDue(late).count==1)
        w=LocalWorkspace(defaults)
        precondition(w.takeDue(late).isEmpty)
        precondition(w.saveJob(job,jid));precondition(w.takeDue(late).isEmpty)
        job["due"]=110;precondition(w.saveJob(job,jid));precondition(w.takeDue(late).count==1)
        job["stage"]="Closed";precondition(w.saveJob(job,jid));precondition(w.jobs[0]["due"] as? Double==0)
        job["stage"]="Unknown";precondition(!w.saveJob(job,jid))
        w.delete("job",jid);precondition(w.jobs.isEmpty)
        w.saveAnalytics(stripNulls(["count":1,"hours":NSNull(),"leaders":[["title":"A","hours":NSNull()]]]))
        w.setLanguage("English");w.setStyle("Detailed");w.setEco(true);w.setLanguage("Other")
        w=LocalWorkspace(defaults)
        precondition(w.analytics["count"] as? Int==1 && w.analytics["hours"]==nil)
        precondition(w.style=="Detailed" && w.language=="English" && w.eco)
        precondition(JSONSerialization.isValidJSONObject(w.payload))
        let source=["Java basics","Arrays in Java","Frontend internships"]
        precondition(RecallEngine.rank("Java array",source,[]).first==source[1])
        precondition(RecallEngine.rank("opportunities",source,[0.1,0.2,0.9]).first==source[2])
        precondition(RecallEngine.rank("unrelated",source,[]).isEmpty)
        precondition(abs(RecallEngine.similarity([1,2],[2,4])-1)<0.0001)
        precondition(RecallEngine.similarity([1],[0])==0)
        var hours=FocusHistory(defaults)
        let sample=Calendar.current.startOfDay(for:Date()).addingTimeInterval(12*3600)
        for day in (0..<3).reversed() {
            let date=Calendar.current.date(byAdding:.day,value: -day,to:sample)!
            for _ in 0..<20{hours.add(45,now:date)}
        }
        precondition(hours.insight(sample).contains("45 min"))
        let expired=Calendar.current.date(byAdding:.day,value:9,to:sample)!
        precondition(hours.insight(expired).isEmpty)
        hours=FocusHistory(defaults)
        precondition(hours.insight(sample).contains("45 min"))
        hours.clear();precondition(hours.insight(sample).isEmpty)
        let excerpt=" 21  x\n 22  y"
        precondition(StudioPrompt.validReview("L21 check this.",excerpt))
        precondition(!StudioPrompt.validReview("Line 22 and L23",excerpt))
        precondition(!StudioPrompt.validReview("No references",excerpt))
        let reply=#"{"hint":"Check the bound","test":"Try [5]","question":"Last valid index?"}"#
        precondition(StudioPrompt.render(reply,line:21,sample:excerpt)?.contains("Try [5]")==true)
        precondition(StudioPrompt.render(reply,line:23,sample:excerpt)==nil)
        precondition(StudioPrompt.render("{}",line:21,sample:excerpt)==nil)
        precondition(StudioPrompt.render("malformed",line:21,sample:excerpt)==nil)
        precondition(StudioPrompt.render(reply.replacingOccurrences(of:"Try [5]",with:"L50"),line:21,sample:excerpt)==nil)
        let folder=FileManager.default.temporaryDirectory.appendingPathComponent(suite)
        try FileManager.default.createDirectory(at:folder,withIntermediateDirectories:true)
        defer{try? FileManager.default.removeItem(at:folder)}
        let file=folder.appendingPathComponent("Test.java")
        let alias=folder.appendingPathComponent("Link.java")
        try "class X {}".write(to:file,atomically:true,encoding:.utf8)
        let text=try LocalWorkspace.read(file,table:false)
        precondition(text=="class X {}")
        try FileManager.default.createSymbolicLink(at:alias,withDestinationURL:file)
        precondition((try? LocalWorkspace.read(alias,table:false))==nil)
        precondition((try? LocalWorkspace.read(file,table:true))==nil)
        for d in [Data([0,1,2]),Data(repeating:65,count:120001),Data([0xff])]{
            try d.write(to:file)
            precondition((try? LocalWorkspace.read(file,table:false))==nil)
        }
        print("Workspace persistence, deduplication, recall, file limits and symlink rejection passed")
    }
}
