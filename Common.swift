import Cocoa
import JavaScriptCore
final class Rules {
    private let context = JSContext()!
    init(){
        guard let file=Bundle.main.url(forResource:"Rules",withExtension:"js"),let script=try? String(contentsOf:file,encoding:.utf8) else {fatalError("Rules.js missing")}
        context.evaluateScript(script)
        guard let url=Bundle.main.url(forResource:"Intelligence",withExtension:"js"),
              let intelligence=try? String(contentsOf:url,encoding:.utf8) else{fatalError("Missing intelligence rules")}
        context.evaluateScript(intelligence)
    }
    func call(_ key:String,_ args:[Any])->JSValue {
        context.objectForKeyedSubscript(key)!.call(withArguments:args)!
    }
    func string(_ key:String,_ arg:String)->String{call(key,[arg]).toString() ?? ""}
}
final class Brain:NSObject,URLSessionTaskDelegate,@unchecked Sendable {
    private lazy var local:URLSession = {
        let config=URLSessionConfiguration.ephemeral
        config.connectionProxyDictionary=[:];config.httpShouldSetCookies=false;config.httpCookieStorage=nil;config.urlCredentialStorage=nil
        config.urlCache=nil;config.timeoutIntervalForRequest=90;config.timeoutIntervalForResource=110
        return URLSession(configuration:config,delegate:self,delegateQueue:nil)
    }()
    func urlSession(_ session:URLSession,task:URLSessionTask,willPerformHTTPRedirection response:HTTPURLResponse,newRequest request:URLRequest,completionHandler:@escaping(URLRequest?)->Void){completionHandler(nil)}
    private var job:URLSessionDataTask?
    private var screenJob:URLSessionDataTask?
    func tags(_ done:@escaping(String?)->Void){
        let url=URL(string:"http://127.0.0.1:11434/api/tags")!
        local.dataTask(with:URLRequest(url:url,timeoutInterval:4)){data,response,_ in
            let ok=(response as? HTTPURLResponse)?.statusCode==200
            let raw=ok ? data.flatMap{String(data:$0,encoding:.utf8)} : nil
            DispatchQueue.main.async {done(raw)}
        }.resume()
    }
    func cancelScreen(){screenJob?.cancel();screenJob=nil}
    func cancel(){job?.cancel();job=nil;cancelScreen()}
    func ask(_ instructions:String,_ data:String,history:[[String:String]] = [],background:Bool=false,format:[String:Any]?=nil,done:@escaping(String?)->Void){
        var req=URLRequest(url:URL(string:"http://127.0.0.1:11434/api/chat")!)
        req.httpMethod="POST";req.setValue("application/json",forHTTPHeaderField:"Content-Type")
        // Changing the context size between modes causes Ollama to reload the model.
        let contextSize=6144
        let opts:[String:Any]=["num_ctx":contextSize,"temperature":background ? 0.0 : 0.42,"num_predict":background ? 7 : 900]
        // Keep whole user/assistant pairs, dropping old ones before the current question.
        var prior=[[String:String]]()
        var remaining=max(0,11000-instructions.count-data.count)
        for offset in stride(from:history.count-2,through:0,by:-2){
            let pair=history[offset...offset+1]
            let size=pair.reduce(0){$0+($1["content"]?.count ?? 0)}
            guard size<=remaining else{break}
            remaining-=size;prior.insert(contentsOf:pair,at:0)
        }
        let messages=[["role":"system","content":instructions]] + prior + [["role":"user","content":data]]
        var payload:[String:Any]=["model":UserDefaults.standard.string(forKey:"model8") ?? "gemma3:4b","stream":false,"keep_alive":UserDefaults.standard.bool(forKey:"eco9") ? "1m" : "5m","messages":messages,"options":opts]
        if let format=format {
            payload["format"]=format
            payload["options"]=["num_ctx":contextSize,"num_predict":300,"temperature":0.1]
        }
        req.httpBody=try? JSONSerialization.data(withJSONObject:payload)
        let work=local.dataTask(with:req){data,response,error in
            var answer:String?
            if error==nil,(response as? HTTPURLResponse)?.statusCode==200,let d=data,d.count<500000,let obj=try? JSONSerialization.jsonObject(with:d) as? [String:Any],obj["error"]==nil,let msg=obj["message"] as? [String:Any],msg["role"] as? String=="assistant"{answer=msg["content"] as? String}
            let result=answer?.trimmingCharacters(in:.whitespacesAndNewlines)
            DispatchQueue.main.async {done(result)}
        }
        cancelScreen()
        if background {screenJob=work} else {job?.cancel();job=work}
        work.resume()
    }
}

// Separate, cookie-free session. Never send prompts, screen samples or chat history.
final class PublicLinkReader:NSObject,URLSessionTaskDelegate,@unchecked Sendable {
    private var job:URLSessionDataTask?
    private lazy var session:URLSession = {
        let c=URLSessionConfiguration.ephemeral
        c.httpShouldSetCookies=false
        c.httpCookieStorage=nil
        c.urlCredentialStorage=nil
        c.urlCache=nil
        c.timeoutIntervalForRequest=12
        c.timeoutIntervalForResource=18
        return URLSession(configuration:c,delegate:self,delegateQueue:nil)
    }()
    func urlSession(_ session:URLSession,task:URLSessionTask,willPerformHTTPRedirection response:HTTPURLResponse,newRequest request:URLRequest,completionHandler:@escaping(URLRequest?)->Void){completionHandler(nil)}
    func cancel(){job?.cancel();job=nil}
    func get(_ path:String,kind:String,payload:String?=nil,done:@escaping(String,String)->Void){
        cancel()
        let host:String
        switch kind {
        case "gfg":host="www.geeksforgeeks.org"
        case "leetcode":host="leetcode.com"
        case "repo","profile":host="api.github.com"
        case "linkedin":host="www.linkedin.com"
        case "channel","feed","video":host="www.youtube.com"
        default:done("","Unsupported link");return
        }
        guard let u=URL(string:"https://"+host+"/"+path),u.host==host else{done("","Invalid link");return}
        var request=URLRequest(url:u)
        if kind=="leetcode" {
            guard path=="graphql/",let body=payload else{done("","Invalid query");return}
            request.httpMethod="POST"
            request.setValue("application/json",forHTTPHeaderField:"Content-Type")
            request.httpBody=Data(body.utf8)
        }
        request.setValue("Maaya/9.0",forHTTPHeaderField:"User-Agent")
        let task=session.dataTask(with:request){data,response,error in
            let code=(response as? HTTPURLResponse)?.statusCode ?? 0
            let body=code==200 ? data.flatMap{$0.count<=8000000 ? String(data:$0,encoding:.utf8) : nil} : nil
            let reason=error != nil ? "Network issue" : (code==200 ? "Public preview unavailable" : "HTTP "+String(code))
            DispatchQueue.main.async {done(body ?? "",reason)}
        }
        job=task
        task.resume()
    }
}
