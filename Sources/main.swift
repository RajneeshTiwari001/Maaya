import AppKit
import WebKit
import UserNotifications
import ServiceManagement

final class AppDelegate: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate, UNUserNotificationCenterDelegate {
    let tracker = Tracker()
    let testing = CommandLine.arguments.contains("--maaya-self-test")
    func finishTest(_ ok: Bool, _ reason: String) {
        if testing, let folder = tracker.store?.url.deletingLastPathComponent(), folder.lastPathComponent.hasPrefix("Maaya-test-") {
            try? FileManager.default.removeItem(at:folder)
        }
        print(reason)
        exit(ok ? 0 : 1)
    }
    var window: NSWindow!
    var web: WKWebView!
    var item: NSStatusItem!
    var ready = false, busy = false
    var cursor: Int64 = 0
    var iconsSent = Set<String>()
    var lastPush = Date.distantPast
    var lastStatus = ""
    func appIcons(_ rows: [[Any]]) -> [String:String] {
        var result = [String:String]()
        for row in rows {
            guard let id = row[1] as? String, !id.hasPrefix("site:"), !iconsSent.contains(id) else { continue }
            iconsSent.insert(id)
            guard let url = NSWorkspace.shared.urlForApplication(withBundleIdentifier:id) else { continue }
            let icon = NSWorkspace.shared.icon(forFile:url.path)
            let thumb = NSImage(size:NSSize(width:28,height:28))
            thumb.lockFocus()
            icon.draw(in:NSRect(x:0,y:0,width:28,height:28))
            thumb.unlockFocus()
            if let tiff = thumb.tiffRepresentation, let png = NSBitmapImageRep(data:tiff)?.representation(using:.png,properties:[:]) {
                result[id] = png.base64EncodedString()
            }
        }
        return result
    }
    var settings = [String:Any]()
    var message = ""
    var notificationStatus = "Checking permission…"
    func refreshPermission() {
        guard !testing else { return }
        center.getNotificationSettings { state in
            let label: String
            switch state.authorizationStatus {
            case .authorized: label = "Allowed"
            case .denied: label = "Blocked in System Settings → Notifications → Maaya"
            case .notDetermined: label = "Permission not requested yet"
            default: label = "Limited notification permission"
            }
            DispatchQueue.main.async { self.notificationStatus = label }
        }
    }
    func applicationDidBecomeActive(_ notification: Notification) { refreshPermission() }
    var day = ""
    var root: URL { URL(fileURLWithPath: tracker.databasePath).deletingLastPathComponent() }
    var state: URL { root.appendingPathComponent("planner.json") }
    let summary = NSMenuItem(title: "Starting", action: nil, keyEquivalent: "")
    let pause = NSMenuItem(title: "Pause", action: #selector(togglePause), keyEquivalent: "")
    let focus = NSMenuItem(title: "Start focus", action: #selector(startFocus), keyEquivalent: "")
    var center: UNUserNotificationCenter { UNUserNotificationCenter.current() }
    func applicationDidFinishLaunching(_ notification: Notification) {
        if NSRunningApplication.runningApplications(withBundleIdentifier: Bundle.main.bundleIdentifier ?? "").contains(where: { $0.processIdentifier != ProcessInfo.processInfo.processIdentifier }) {
            alert("Quit the other copy of Maaya first."); NSApp.terminate(nil); return
        }
        if !testing { center.delegate = self; refreshPermission() }
        if tracker.store != nil {
            do {
                if FileManager.default.fileExists(atPath: state.path) {
                    guard let json = try JSONSerialization.jsonObject(with: Data(contentsOf: state)) as? [String:Any] else { throw CocoaError(.fileReadCorruptFile) }
                    settings = json
                }
                apply()
                backup(false)
            } catch { alert("Cannot read planner. Restore a backup before reopening. " + error.localizedDescription); NSApp.terminate(nil); return }
        }
        if let url = Bundle.main.url(forResource:"Maaya",withExtension:"icns") { NSApp.applicationIconImage = NSImage(contentsOf:url) }
        let config = WKWebViewConfiguration()
        if #available(macOS 15.0, *) { config.preferences.inactiveSchedulingPolicy = .throttle }
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self, name:"maaya")
        web = WKWebView(frame:.zero,configuration:config)
        web.navigationDelegate = self
        window = NSWindow(contentRect:NSRect(x:0,y:0,width:1120,height:710),styleMask:[.titled,.closable,.miniaturizable,.resizable],backing:.buffered,defer:false)
        window.title = "Maaya"
        window.minSize = NSSize(width:820,height:540)
        window.appearance = NSAppearance(named:.darkAqua)
        window.isReleasedWhenClosed = false
        window.contentView = web
        window.center()
        item = NSStatusBar.system.statusItem(withLength:NSStatusItem.squareLength)
        item.button?.image = NSImage(systemSymbolName:"circle.hexagongrid.fill",accessibilityDescription:"Maaya")
        let menu = NSMenu()
        menu.addItem(summary)
        for entry in [NSMenuItem(title:"Open Maaya",action:#selector(openDashboard),keyEquivalent:""),pause,focus,NSMenuItem(title:"Quit Maaya",action:#selector(quitApp),keyEquivalent:"q")] {
            entry.target = self
            menu.addItem(entry)
        }
        item.menu = menu
        if testing {
            guard let store = tracker.store else { finishTest(false,"Temporary SQLite failed"); return }
            do {
                let end = Date()
                try store.append(appID:"test",name:"Fixture",start:end.addingTimeInterval(-15),end:end)
                let rows = try store.history(after:0)
                guard rows.count == 1 else { finishTest(false,"SQLite history failed"); return }
                settings = ["started":true, "name":"Test"]
                DispatchQueue.main.asyncAfter(deadline:.now()+35) { self.finishTest(false,"WebKit timed out") }
                load()
            } catch { finishTest(false,error.localizedDescription) }
            return
        }
        tracker.pulse = { [weak self] in self?.send() }
        if UserDefaults.standard.bool(forKey:"paused") { tracker.togglePause() }
        tracker.begin()
        load()
        openDashboard()
    }
    func load() {
        ready = false; busy = false; cursor = 0; iconsSent.removeAll()
        let directory = Bundle.main.resourceURL!.appendingPathComponent("Web")
        web.loadFileURL(directory.appendingPathComponent("index.html"),allowingReadAccessTo:directory)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { load() }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let allowed = action.request.url?.isFileURL == true && action.request.url?.standardizedFileURL.path == Bundle.main.resourceURL?.appendingPathComponent("Web/index.html").standardizedFileURL.path
        decisionHandler(allowed ? .allow : .cancel)
    }
    func apply() {
        let sites = settings["sites"] as? Bool ?? false
        if tracker.siteTracking != sites { tracker.resetSite(); tracker.siteStatus = "Waiting for Safari or Brave" }
        tracker.siteTracking = sites
        tracker.excluded = Set(settings["exclude"] as? [String] ?? [])
        tracker.idleLimit = max(30,min(900,settings["idle"] as? Double ?? 120))
    }
    func backup(_ manual: Bool) {
        guard let store = tracker.store else { return }
        let fm = FileManager.default
        let stamp = ISO8601DateFormatter().string(from:Date()).replacingOccurrences(of:":",with:"-")
        let key = String(stamp.prefix(10))
        let base = root.appendingPathComponent("Backups")
        let dest = base.appendingPathComponent(manual ? stamp : key)
        do {
            try fm.createDirectory(at:base,withIntermediateDirectories:true)
            if !fm.fileExists(atPath:dest.path) {
                let tmp = base.appendingPathComponent("." + UUID().uuidString)
                try fm.createDirectory(at:tmp,withIntermediateDirectories:true)
                defer { try? fm.removeItem(at:tmp) }
                try store.backup(to:tmp.appendingPathComponent("activity.sqlite3"))
                try JSONSerialization.data(withJSONObject:settings).write(to:tmp.appendingPathComponent("planner.json"),options:.atomic)
                try fm.moveItem(at:tmp,to:dest)
                let daily = try fm.contentsOfDirectory(atPath:base.path).filter { $0.range(of:"^[0-9]{4}-[0-9]{2}-[0-9]{2}$",options:.regularExpression) != nil }.sorted()
                for old in daily.dropLast(7) { try? fm.removeItem(at:base.appendingPathComponent(old)) }
            }
            if manual { NSWorkspace.shared.open(dest) }
            day = key
        } catch { message = "Backup failed. " + error.localizedDescription; day = key }
    }
    func send() {
        guard ready && !busy else { return }
        if !testing && !window.isVisible && Date().timeIntervalSince(lastPush) < 5 && lastStatus == tracker.status && cursor > 0 { return }
        lastPush = Date()
        lastStatus = tracker.status
        if String(ISO8601DateFormatter().string(from:Date()).prefix(10)) != day { backup(false) }
        do {
            let events: [[Any]] = try tracker.store?.history(after:cursor) ?? []
            let next = events.last?.first as? Int64 ?? cursor
            let payload: [String:Any] = ["icons":appIcons(events),"events":events,"live":tracker.live,"app":tracker.currentApp,"status":tracker.status,"idle":tracker.idleSeconds,"paused":tracker.paused,"error":tracker.failure ?? "","notice":message,"siteStatus":tracker.siteStatus,"notificationStatus":notificationStatus,"login":SMAppService.mainApp.status == .enabled,"more":events.count == 2000,"visible":testing || window.isVisible]
            message = ""
            busy = true
            web.callAsyncJavaScript("return window.receive(data)",arguments:["data":payload],in:nil,in:.page) { [weak self] result in
                guard let self else { return }
                self.busy = false
                switch result {
                case .success(let value):
                    if self.testing {
                        let probe = """
                        (() => {
                            if (document.querySelectorAll('nav button').length !== 7 ||
                                events.length !== 1 || !document.querySelector('#total')) return false
                            for (const tab of ['Activity','Goals','Focus','Insights','Review','Settings','Today']) {
                                go(tab)
                                if (!document.querySelector('#content').children.length) return false
                            }
                            return document.querySelector('#total') !== null
                        })()
                        """
                        self.web.evaluateJavaScript(probe) { result, error in
                            let ok = result as? Bool == true
                            guard ok else { self.finishTest(false,error?.localizedDescription ?? "Dashboard smoke check failed"); return }
                            self.checkGoalStorage()
                        }
                        return
                    }
                    self.cursor = next
                    if let label = value as? String { self.summary.title = label }
                    if events.count == 2000 { self.lastPush = .distantPast; self.send() }
                case .failure(let error):
                    if self.testing { self.finishTest(false,error.localizedDescription) }
                    self.summary.title = error.localizedDescription
                }
            }
            pause.title = tracker.paused ? "Resume tracking" : "Pause tracking"
            focus.title = settings["session"] is [String:Any] ? "Stop session" : "Start focus"
        } catch { message = error.localizedDescription; summary.title = message }
    }
    // Only runs in the isolated test bundle session with a temporary planner.
    private func checkGoalStorage() {
        guard testing, root.lastPathComponent.hasPrefix("Maaya-test-") else {
            finishTest(false,"Isolated test directory missing"); return
        }
        let goalProbe = """
        go('Goals')
        const original = window.saveResult
        async function verify(action) {
            await new Promise((resolve, reject) => {
                const wanted = saveRevision + 1
                const timeout = setTimeout(() => reject(Error("Goal write timed out")), 5000)
                window.saveResult = (revision, ok, reason) => {
                    original(revision, ok, reason)
                    if (revision !== wanted) return
                    clearTimeout(timeout)
                    window.saveResult = original
                    if (ok) resolve()
                    else reject(Error(reason || "Goal write failed"))
                }
                action()
            })
        }
        document.querySelector('#content [data-do="add"]').click()
        document.querySelector('#goal [name="title"]').value = "Maaya test goal"
        await verify(() => document.querySelector('#goal [data-do="saveEntry"]').click())
        await verify(() => document.querySelector('[data-do="toggleGoal"]').click())
        return document.querySelector('[data-task]').checked ? day(now) : ""
        """
        web.callAsyncJavaScript(goalProbe,arguments:[:],in:nil,in:.page) { result in
            switch result {
            case .failure(let error): self.finishTest(false,"Goal UI test failed. " + error.localizedDescription)
            case .success(let value):
                do {
                    let bytes = try Data(contentsOf:self.state)
                    guard let key = value as? String, !key.isEmpty,
                          let json = try JSONSerialization.jsonObject(with:bytes) as? [String:Any],
                          let goals = json["goals"] as? [[String:Any]], goals.count == 1,
                          goals[0]["title"] as? String == "Maaya test goal",
                          let done = goals[0]["done"] as? [String], done == [key] else {
                        self.finishTest(false,"Goal missing from temporary planner"); return
                    }
                    self.finishTest(true,"Native SQLite, WebKit and goal save + completion passed")
                } catch { self.finishTest(false,error.localizedDescription) }
            }
        }
    }
    func userContentController(_ userContentController: WKUserContentController,didReceive event: WKScriptMessage) {
        guard event.frameInfo.isMainFrame, let obj = event.body as? [String:Any], let op = obj["op"] as? String else { return }
        let text = obj["text"] as? String ?? ""
        switch op {
        case "ready":
            web.callAsyncJavaScript("window.boot(prefs)",arguments:["prefs":settings],in:nil,in:.page) { [weak self] result in
                if case .failure(let err) = result { if self?.testing == true { self?.finishTest(false,err.localizedDescription) }; self?.alert(err.localizedDescription); return }
                self?.ready = true; self?.send()
            }
        case "save":
            let revision = obj["revision"] as? Int ?? 0
            var saved = false
            var reason = "Storage unavailable."
            defer {
                web.callAsyncJavaScript("window.saveResult(revision, ok, reason)", arguments:["revision":revision, "ok":saved, "reason":reason], in:nil, in:.page) { _ in }
            }
            guard tracker.store != nil, let prefs = obj["prefs"] as? [String:Any] else { return }
            do {
                let bytes = try JSONSerialization.data(withJSONObject:prefs)
                try bytes.write(to:state,options:.atomic)
                if obj["verify"] as? Bool == true {
                    guard try Data(contentsOf:state) == bytes else {
                        reason = "Planner could not be verified."; return
                    }
                }
                settings = prefs; apply(); saved = true; reason = ""
            } catch { reason = "Save failed. " + error.localizedDescription }
        case "pause": togglePause()
        case "backup": backup(true)
        case "login":
            do {
                if SMAppService.mainApp.status == .enabled { try SMAppService.mainApp.unregister() }
                else { try SMAppService.mainApp.register() }
                if SMAppService.mainApp.status == .requiresApproval { SMAppService.openSystemSettingsLoginItems() }
            } catch { message = error.localizedDescription }
        case "permission":
            center.requestAuthorization(options:[.alert,.sound]) { ok,_ in
                DispatchQueue.main.async { self.refreshPermission(); self.message = ok ? "Notifications enabled" : "Check Notifications in System Settings" }
            }
        case "notify","testAlert":
            guard settings["alerts"] as? Bool == true, settings["dnd"] as? Bool != true, !tracker.paused, !tracker.locked else { return }
            let content = UNMutableNotificationContent()
            content.title = "Maaya"; content.body = op == "testAlert" ? "Test successful. Ab ek goal complete karo!" : text
            center.add(UNNotificationRequest(identifier:UUID().uuidString,content:content,trigger:nil)) { error in
                DispatchQueue.main.async {
                    if let error { self.message = error.localizedDescription }
                    else if op == "testAlert" { self.message = "Test request accepted. Check Notification Center." }
                    self.refreshPermission()
                }
            }
        case "csv","pdf":
            let panel = NSSavePanel()
            panel.nameFieldStringValue = "Maaya-report." + op
            guard panel.runModal() == .OK, let dest = panel.url else { return }
            if op == "csv" {
                do { try text.write(to:dest,atomically:true,encoding:.utf8) } catch { alert(error.localizedDescription) }
            } else {
                let report = NSTextView(frame:NSRect(x:0,y:0,width:560,height:770))
                report.string = text
                report.font = NSFont.systemFont(ofSize:13)
                report.textColor = .black; report.backgroundColor = .white
                let printInfo = NSPrintInfo.shared.copy() as! NSPrintInfo
                printInfo.jobDisposition = .save
                printInfo.dictionary()[NSPrintInfo.AttributeKey.jobSavingURL] = dest
                printInfo.horizontalPagination = .fit
                report.isVerticallyResizable = true
                report.sizeToFit()
                let job = NSPrintOperation(view:report, printInfo:printInfo)
                job.showsPrintPanel = false
                if !job.run() { message = "PDF export cancelled or failed" }
            }
        default: break
        }
    }
    func userNotificationCenter(_ center: UNUserNotificationCenter,willPresent notification: UNNotification,withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void) { completionHandler([.banner]) }
    func alert(_ text:String) { let a = NSAlert(); a.messageText = text; a.runModal() }
    @objc func startFocus() { openDashboard(); web.evaluateJavaScript("window.toggleFocus()") }
    @objc func openDashboard() { window?.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps:true); send() }
    @objc func togglePause() {
        tracker.togglePause()
        UserDefaults.standard.set(tracker.paused, forKey:"paused")
        send()
    }
    @objc func quitApp() { NSApp.terminate(nil) }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { false }
    func applicationShouldHandleReopen(_ sender: NSApplication,hasVisibleWindows flag: Bool) -> Bool { openDashboard(); return true }
    func applicationWillTerminate(_ notification: Notification) { tracker.finish() }
}
let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
let mainMenu = NSMenu()
let appMenuItem = NSMenuItem()
mainMenu.addItem(appMenuItem)
let appMenu = NSMenu()
appMenu.addItem(NSMenuItem(title:"Quit Maaya",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q"))
appMenuItem.submenu = appMenu
let edit = NSMenuItem()
mainMenu.addItem(edit)
let commands = NSMenu(title:"Edit")
for (name,action,key) in [("Copy","copy:","c"),("Cut","cut:","x"),("Paste","paste:","v"),("Select All","selectAll:","a")] {
    commands.addItem(NSMenuItem(title:name,action:NSSelectorFromString(action),keyEquivalent:key))
}
edit.submenu = commands
app.mainMenu = mainMenu
app.run()
