import Cocoa
import Vision
import ScreenCaptureKit
import AVFoundation
import CryptoKit

struct Snapshot {
    let pid:pid_t
    let text:String
    let changed:Bool
}
final class ScreenReader {
    private let rules:Rules
    private var version=0
    private var grid=[UInt8]()
    private var previousWindow:CGWindowID=0
    private func moving(_ image:CGImage,_ window:CGWindowID)->Bool{
        var luma=[UInt8](repeating:0,count:140)
        let ok=luma.withUnsafeMutableBytes { buf -> Bool in
            guard let ctx=CGContext(data:buf.baseAddress,width:14,height:10,bitsPerComponent:8,bytesPerRow:14,space:CGColorSpaceCreateDeviceGray(),bitmapInfo:CGImageAlphaInfo.none.rawValue) else{return false}
            ctx.interpolationQuality = .medium
            ctx.draw(image,in:CGRect(x:0,y:0,width:14,height:10))
            return true
        }
        guard ok else{return false}
        let moved=zip(luma,grid).filter{abs(Int($0.0)-Int($0.1))>16}.count
        let same=window==previousWindow
        grid=luma;previousWindow=window
        return same && moved>=22
    }
    func clear(){cancel();grid.removeAll();previousWindow=0}
    init(_ rules:Rules){self.rules=rules}
    func cancel(){version+=1}
    func read(_ callback:@escaping (Snapshot?)->Void){
        cancel();let id=version
        guard CGPreflightScreenCaptureAccess(),let app=NSWorkspace.shared.frontmostApplication,
              let name=app.localizedName,app.processIdentifier != ProcessInfo.processInfo.processIdentifier,
              rules.call("safeWindow",[name,""]).toBool() else {callback(nil);return}
        let pid=app.processIdentifier
        func finish(_ snap:Snapshot?){
            guard id==self.version else{return}
            self.version+=1
            callback(NSWorkspace.shared.frontmostApplication?.processIdentifier==pid ? snap : nil)
        }
        DispatchQueue.main.asyncAfter(deadline:.now()+5){finish(nil)}
        Task { @MainActor in
            do {
                let content=try await SCShareableContent.excludingDesktopWindows(true,onScreenWindowsOnly:true)
                guard id==self.version else {return}
                // Only capture a single unambiguous window belonging to the foreground process.
                let list=content.windows.filter{$0.owningApplication?.processID==pid && $0.windowLayer==0 && $0.frame.width>300 && $0.frame.height>185}
                guard list.count==1,let w=list.first,app.isActive,
                      self.rules.call("safeWindow",[name,w.title ?? ""]).toBool() else {finish(nil);return}
                let config=SCStreamConfiguration()
                let scale:CGFloat=min(1.5,1330/w.frame.width,1150/w.frame.height)
                config.width=Int(w.frame.width*scale);config.height=Int(w.frame.height*scale)
                config.showsCursor=false
                let image=try await SCScreenshotManager.captureImage(contentFilter:SCContentFilter(desktopIndependentWindow:w),configuration:config)
                guard id==self.version,app.isActive else {finish(nil);return}
                let changed=self.moving(image,w.windowID)
                let windowTitle=w.title ?? ""
                let raw=await Task.detached(priority:.utility) {
                    let req=VNRecognizeTextRequest()
                    req.recognitionLevel = .accurate;req.usesLanguageCorrection=false;req.automaticallyDetectsLanguage=true
                    let handler=VNImageRequestHandler(cgImage:image,options:[:])
                    try? handler.perform([req])
                    return (req.results ?? []).compactMap{$0.topCandidates(1).first?.string}.joined(separator:"\n")
                }.value
                guard id==self.version,app.isActive else {return}
                let clean=self.rules.string("cleanScreen",name+"\n"+windowTitle+"\n"+raw)
                finish(clean.isEmpty ? nil : Snapshot(pid:pid,text:clean,changed:changed))
            } catch {finish(nil)}
        }
    }
}

func dayKey(_ date:Date=Date())->String{
    let p=Calendar.current.dateComponents([.year,.month,.day],from:date)
    return "\(p.year ?? 0)-\(p.month ?? 0)-\(p.day ?? 0)"
}
func digest(_ s:String)->String {
    SHA256.hash(data:Data(s.utf8)).map{String(format:"%02x",$0)}.joined()
}
struct Day:Codable {
    var date=dayKey()
    var files=[String:Double]()
    var focus:Double?
    var projects=0.0
    var categories=[String:Int]()
    var fun=0.0
    var recording:Double {files.values.reduce(0,+)}
}
final class Journal {
    private let rules:Rules
    private var day=Day()
    private let prefs=UserDefaults.standard
    var hours=FocusHistory()
    private var advancing:[String:Any]=["run":0,"gap":0,"fun":0,"until":0]
    private var previous=Date()
    private var lastLabel="unknown"
    private var scanID=0
    private var lastFiles=[String:Int]()
    private var scanning=false
    private var latest=Date.distantPast
    private(set) var activeOutput=false
    private(set) var missed=0
    var folder:URL? {prefs.url(forKey:"recordingFolder")}
    func select(_ u:URL?){
        if let u=u {prefs.set(u,forKey:"recordingFolder")}else{prefs.removeObject(forKey:"recordingFolder")}
        invalidate()
    }
    init(_ rules:Rules){
        self.rules=rules
        if let d=prefs.data(forKey:"todayV6"),let stored=try? JSONDecoder().decode(Day.self,from:d),stored.date==day.date {day=stored}
        advancing["fun"]=day.fun
    }
    func invalidate(){
        scanID+=1;scanning=false;latest = .distantPast;lastFiles.removeAll();activeOutput=false
        resetRun()
    }
    // Retain only aggregate seconds across days, never screen text or filenames.
    func save(){
        if let d=try? JSONEncoder().encode(day){prefs.set(d,forKey:"todayV6")}
        if (day.focus ?? 0)+day.fun>0 {
            var sums=prefs.dictionary(forKey:"focusDays7") as? [String:Double] ?? [:]
            sums[day.date]=day.focus ?? 0
            let keys=Set((0..<7).compactMap{Calendar.current.date(byAdding:.day,value: -$0,to:Date()).map(dayKey)})
            prefs.set(sums.filter{keys.contains($0.key)},forKey:"focusDays7")
        }
    }
    var trend:String {
        let sums=prefs.dictionary(forKey:"focusDays7") as? [String:Double] ?? [:]
        let values=(0..<7).compactMap{Calendar.current.date(byAdding:.day,value: -$0,to:Date()).map(dayKey)}.compactMap{sums[$0]}
        guard values.count>1 else{return ""}
        return " Pichhle 7 din mein " + String(values.count) + " tracked days ka avg focus " + minutes(values.reduce(0,+)/Double(values.count)) + "."
    }
    func rollover(){
        if day.date != dayKey() {
            day=Day();invalidate();advancing["until"]=0;save()
        }
    }
    func resetRun(){previous=Date();lastLabel="unknown";advancing["run"]=0;advancing["gap"]=0}
    func snooze(){resetRun()}
    func log(_ label:String,skip:Bool,project:String)->Bool {
        rollover()
        let now=Date(),delta=now.timeIntervalSince(previous)
        previous=now
        let dt=delta>0 && delta<=70 ? min(55,delta) : 0
        if !skip && label==lastLabel && label=="creator" {day.projects+=dt;if !project.isEmpty {day.categories[project,default:0]+=1}}
        if !skip && label==lastLabel && (label=="work" || label=="creator") {day.focus=(day.focus ?? 0)+dt;hours.add(dt,now:now)}
        advancing["fun"]=day.fun
        let result=rules.call("advance",[advancing,dt,label,now.timeIntervalSince1970,skip || dt==0,max(1,prefs.object(forKey:"limit8") as? Int ?? 25)])
        if let dict=result.toDictionary() as? [String:Any]{advancing=dict}
        lastLabel=label;day.fun=(advancing["fun"] as? NSNumber)?.doubleValue ?? day.fun
        save()
        return (advancing["nudge"] as? Bool)==true
    }
    var totals:Day {rollover();return day}
    func inspect(){
        rollover()
        guard !scanning,Date().timeIntervalSince(latest)>18 else {return}
        scanning=true;latest=Date()
        let id=scanID,dayID=day.date,custom=folder?.standardizedFileURL
        // Only look at metadata of today's likely recording files. No uploads or indexing.
        let home=FileManager.default.homeDirectoryForCurrentUser
        var roots=Set([home.appendingPathComponent("Desktop",isDirectory:true),home.appendingPathComponent("Movies",isDirectory:true)])
        if let url=custom {roots.insert(url)}
        Task { @MainActor in
            defer {if id==self.scanID {self.scanning=false}}
            var sizes=[String:Int](),growing=false,unreadable=0
            for root in roots {
                guard id==self.scanID else {return}
                let keys:[URLResourceKey]=[.creationDateKey,.contentModificationDateKey,.fileSizeKey,.isRegularFileKey,.isSymbolicLinkKey,.fileResourceIdentifierKey]
                guard let all=try? FileManager.default.contentsOfDirectory(at:root,includingPropertiesForKeys:keys,options:[.skipsHiddenFiles]) else {continue}
                for file in all {
                    guard id==self.scanID,dayID==dayKey() else {return}
                    guard ["mov","mp4","m4v","mkv","webm","m4a","wav","aac","flac","mp3"].contains(file.pathExtension.lowercased()),
                          (custom==root || self.rules.call("recordingName",[file.lastPathComponent]).toBool()),
                          let meta=try? file.resourceValues(forKeys:Set(keys)),meta.isRegularFile==true,meta.isSymbolicLink != true,
                          let created=meta.creationDate,dayKey(created)==dayID,let size=meta.fileSize,
                          let modified=meta.contentModificationDate else {continue}
                    let attrs=try? FileManager.default.attributesOfItem(atPath:file.path)
                    let node=(attrs?[.systemFileNumber] as? NSNumber)?.stringValue ?? file.path
                    let hash=digest(node+"|"+String(Int(created.timeIntervalSince1970)))
                    sizes[hash]=size
                    if Date().timeIntervalSince(modified)<6 || (self.lastFiles[hash] != nil && self.lastFiles[hash] != size){
                        growing=true;continue
                    }
                    if self.day.files[hash] != nil && self.lastFiles[hash]==size {continue}
                    let asset=AVURLAsset(url:file)
                    let duration=try? await asset.load(.duration)
                    guard id==self.scanID,dayID==dayKey() else {return}
                    var sec=duration?.seconds ?? 0
                    if !sec.isFinite || sec<=0 {sec=containerDuration(file)}
                    if sec.isFinite,sec>0,sec<86400 {self.day.files[hash]=sec}else {unreadable+=1}
                }
            }
            if id==self.scanID {self.lastFiles=sizes;self.activeOutput=growing;self.missed=unreadable;self.save()}
        }
    }
}

// Matroska / WebM Info timing fields, for OBS files unsupported by AVFoundation.
func containerDuration(_ file:URL)->Double{
    guard ["mkv","webm"].contains(file.pathExtension.lowercased()),let handle=try? FileHandle(forReadingFrom:file) else{return 0}
    defer {try? handle.close()}
    guard let data=try? handle.read(upToCount:262144),data.starts(with:[0x1a,0x45,0xdf,0xa3]),
          let info=data.range(of:Data([0x15,0x49,0xa9,0x66])) else {return 0}
    var i=info.upperBound
    func readNumber(_ size:Bool)->UInt64? {
        guard i<data.count,data[i] != 0 else {return nil}
        let n=data[i].leadingZeroBitCount+1
        guard n<=8,i+n<=data.count else {return nil}
        var v=UInt64(data[i]);i+=1
        if size {v &= (1 << (8-n))-1}
        for _ in 1..<n {v=(v<<8)|UInt64(data[i]);i+=1}
        return v
    }
    guard let size=readNumber(true),size<262145 else {return 0}
    let end=min(data.count,i+Int(size))
    var scale=1000000.0,duration=0.0
    while i<end {
        guard let key=readNumber(false),let length=readNumber(true),length<=262144,i+Int(length)<=end else {break}
        let stop=i+Int(length)
        if length<=8 {
            let v=data[i..<stop].reduce(UInt64(0)){($0<<8)|UInt64($1)}
            if key==0x2ad7b1 {scale=Double(v)}
            if key==0x4489 {
                if length==4 {duration=Double(Float(bitPattern:UInt32(v)))}
                if length==8 {duration=Double(bitPattern:v)}
            }
        }
        i=stop
    }
    return duration*scale/1e9
}
