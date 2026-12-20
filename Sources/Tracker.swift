import AppKit
import CoreGraphics
import Combine
import Foundation

private struct AppIdentity: Equatable {
    let id: String
    let name: String
    init(id: String, name: String) { self.id = id; self.name = name }
    init?(_ app: NSRunningApplication?) {
        guard let app, let id = app.bundleIdentifier else { return nil }
        self.id = id
        self.name = app.localizedName ?? id
    }
}

final class Tracker: NSObject, ObservableObject {
    @Published private(set) var currentApp = "—"
    @Published private(set) var status = "Starting"
    @Published private(set) var idleSeconds = 0
    @Published private(set) var paused = false
    @Published private(set) var failure: String?
    @Published private(set) var lastSaved: Date?
    let databasePath: String
    var idleLimit: Double = 120
    var excluded = Set<String>()
    var siteTracking = false
    var siteStatus = "Waiting for Safari or Brave"
    var locked = false
    var pulse: (() -> Void)?
    private var reading = false
    private var nextRead = Date.distantPast
    private var siteReadAt = Date.distantPast
    private var site: AppIdentity?
    private var browserID: String?
    private var generation = 0
    var live: [Any] {
        guard let active, let start, let lastSample else { return [] }
        return [0, active.id, active.name, start.timeIntervalSince1970*1000, lastSample.timeIntervalSince1970*1000]
    }
    func resetSite() {
        generation += 1
        site = nil
        browserID = nil
        nextRead = .distantPast
    }
    private func browser(_ app: AppIdentity, _ now: Date) -> AppIdentity {
        if browserID != app.id { resetSite(); browserID = app.id }
        if !reading && now >= nextRead {
            nextRead = now.addingTimeInterval(6)
            reading = true
            let token = generation
            let safari = app.id == "com.apple.Safari"
            let command = safari ? "tell application id \"com.apple.Safari\" to get URL of current tab of front window" : "tell application id \"com.brave.Browser\" to get URL of active tab of front window"
            DispatchQueue.global(qos: .utility).async { [weak self] in
                let task = Process()
                task.executableURL = URL(fileURLWithPath: "/usr/bin/osascript")
                task.arguments = ["-e","try","-e","with timeout of 4 seconds","-e","set activeURL to missing value","-e",command,"-e","set activeURL to result","-e","return activeURL","-e","end timeout","-e","on error errText number errNum","-e","return errNum as text","-e","end try"]
                let output = Pipe()
                task.standardOutput = output
                task.standardError = FileHandle.nullDevice
                var found: AppIdentity?
                var status = "Could not read the browser tab."
                do {
                    try task.run()
                    let bytes = output.fileHandleForReading.readDataToEndOfFile()
                    task.waitUntilExit()
                    let value = String(decoding: bytes,as: UTF8.self).trimmingCharacters(in:.whitespacesAndNewlines)
                    if value == "-1743" {
                        status = "Access denied. Check System Settings → Privacy & Security → Automation."
                    } else if value == "-1712" {
                        status = "Browser timed out. Return to the active tab to retry."
                    } else if task.terminationStatus == 0, let link = URL(string:value),
                       ["https","http"].contains(link.scheme ?? ""), var host = link.host?.lowercased() {
                        if host.hasPrefix("www.") { host.removeFirst(4) }
                        let route = link.path.split(separator:"/").first?.lowercased()
                        var kind = ""
                        if (host == "youtube.com" || host.hasSuffix(".youtube.com")) && route == "shorts" { kind = " / Shorts" }
                        if (host == "instagram.com" || host.hasSuffix(".instagram.com")) && (route == "reel" || route == "reels") { kind = " / Reels" }
                        found = AppIdentity(id: "site:" + host + kind, name: host + kind)
                        status = "Domain detected. See Activity for details."
                    } else if task.terminationStatus == 0 {
                        status = "No web page detected. Switch to an http or https tab."
                    }
                } catch {}
                let result = found
                let label = (safari ? "Safari" : "Brave") + " · " + status
                DispatchQueue.main.async {
                    guard let self else { return }
                    self.reading = false
                    guard self.generation == token && self.siteTracking && !self.paused else { return }
                    self.site = result
                    self.siteReadAt = Date()
                    self.siteStatus = label
                    if result == nil && label.contains("Access denied") { self.nextRead = Date().addingTimeInterval(30) }
                }
            }
        }
        return now.timeIntervalSince(siteReadAt) <= 10 ? (site ?? app) : app
    }
    private(set) var store: ActivityStore?
    private var timer: Timer?
    private var observers: [NSObjectProtocol] = []
    private var active: AppIdentity?
    private var start: Date?
    private var lastSample: Date?
    private var systemSleeping = false
    private var displaySleeping = false
    private var sessionInactive = false
    private var day = Calendar.current.startOfDay(for: Date())
    private let center = NSWorkspace.shared.notificationCenter

    override init() {
        var initialFailure: String? = nil
        do {
            let store = try ActivityStore()
            self.store = store
            databasePath = store.url.path
        } catch {
            databasePath = "Unavailable"
            initialFailure = error.localizedDescription
        }
        super.init()
        failure = initialFailure

    }

    private var lockObservers = [NSObjectProtocol]()
    func begin() {
        observers = [
            center.addObserver(forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main) { [weak self] in self?.appActivated($0) },
            center.addObserver(forName: NSWorkspace.willSleepNotification, object: nil, queue: .main) { [weak self] in self?.willSleep($0) },
            center.addObserver(forName: NSWorkspace.didWakeNotification, object: nil, queue: .main) { [weak self] in self?.didWake($0) },
            center.addObserver(forName: NSWorkspace.screensDidSleepNotification, object: nil, queue: .main) { [weak self] in self?.displaySleep($0) },
            center.addObserver(forName: NSWorkspace.screensDidWakeNotification, object: nil, queue: .main) { [weak self] in self?.displayWake($0) },
            center.addObserver(forName: NSWorkspace.sessionDidResignActiveNotification, object: nil, queue: .main) { [weak self] in self?.sessionResigned($0) },
            center.addObserver(forName: NSWorkspace.sessionDidBecomeActiveNotification, object: nil, queue: .main) { [weak self] in self?.sessionActive($0) }
        ]
        for key in ["com.apple.screenIsLocked","com.apple.screenIsUnlocked"] {
            let token = DistributedNotificationCenter.default().addObserver(forName: Notification.Name(key), object: nil, queue: .main) { [weak self] _ in
                self?.locked = key.hasSuffix("IsLocked")
                self?.sample()
            }
            lockObservers.append(token)
        }
        let timer = Timer(timeInterval: 1, target: self, selector: #selector(tick(_:)), userInfo: nil, repeats: true)
        RunLoop.main.add(timer, forMode: .common)
        timer.tolerance = 0.25
        self.timer = timer
        sample()
    }

    @objc private func tick(_ timer: Timer) { sample(); pulse?() }
    @objc private func appActivated(_ note: Notification) {
        sample(override: AppIdentity(note.userInfo?[NSWorkspace.applicationUserInfoKey] as? NSRunningApplication))
    }
    @objc private func willSleep(_ note: Notification) { stopSegment(at: Date()); systemSleeping = true; sample() }
    @objc private func didWake(_ note: Notification) { systemSleeping = false; sample() }
    @objc private func displaySleep(_ note: Notification) { stopSegment(at: Date()); displaySleeping = true; sample() }
    @objc private func displayWake(_ note: Notification) { displaySleeping = false; sample() }
    @objc private func sessionResigned(_ note: Notification) { stopSegment(at: Date()); sessionInactive = true; sample() }
    @objc private func sessionActive(_ note: Notification) { sessionInactive = false; sample() }

    func togglePause() {
        if !paused { stopSegment(at: Date()) }
        paused.toggle()
        sample()
    }

    func finish() {
        timer?.invalidate()
        timer = nil
        observers.forEach { center.removeObserver($0) }
        observers.removeAll()
        lockObservers.forEach { DistributedNotificationCenter.default().removeObserver($0) }
        stopSegment(at: Date())
    }

    // Prevent counting long gaps (sleep, timer stall or changed system clock).
    private func safeEnd(_ now: Date) -> Date? {
        guard let previous = lastSample else { return nil }
        let gap = now.timeIntervalSince(previous)
        return (gap >= 0 && gap <= 5) ? now : previous
    }

    private func stopSegment(at now: Date) {
        if let active, let start, let end = safeEnd(now), end > start {
            do {
                guard let store else { throw NSError(domain: "Maaya", code: 1, userInfo: [NSLocalizedDescriptionKey: "Storage unavailable"]) }
                try store.append(appID: active.id, name: active.name, start: start, end: end)
                lastSaved = Date()
            } catch {
                failure = error.localizedDescription
            }
        }
        active = nil
        start = nil
        lastSample = nil

    }

    private func sample(override appOverride: AppIdentity? = nil) {
        let now = Date()
        let detected = appOverride ?? AppIdentity(NSWorkspace.shared.frontmostApplication)
        currentApp = detected?.name ?? "Unknown"
        guard let input = CGEventType(rawValue: UInt32.max) else {
            stopSegment(at: now)
            status = "Input unavailable"
            return
        }
        let idle = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: input)
        idleSeconds = idle.isFinite && idle >= 0 ? Int(min(idle, 86400)) : 0
        let newDay = Calendar.current.startOfDay(for: now)
        let dayChanged = day != newDay
        day = newDay
        var desired = detected
        if failure != nil { status = "Storage error"; desired = nil }
        else if paused { status = "Paused"; desired = nil }
        else if locked || systemSleeping || displaySleeping || sessionInactive { status = "Sleeping / inactive"; desired = nil }
        else if !idle.isFinite || idle < 0 { status = "Input unavailable"; desired = nil }
        else if idle >= idleLimit { status = "Idle"; desired = nil }
        else if detected == nil { status = "No active app"; desired = nil }
        else if let app = detected, excluded.contains(app.id) { status = "Excluded"; desired = nil }
        else {
            status = "Tracking"
            if let app = detected, siteTracking, ["com.apple.Safari","com.brave.Browser"].contains(app.id) {
                desired = browser(app, now)
            }
        }
        if browserID != nil && (desired == nil || !siteTracking || detected?.id != browserID) { resetSite() }
        if let item = desired, excluded.contains(item.id) { desired = nil; status = "Excluded" }
        if let target = desired { currentApp = target.name }
        else if paused || locked || systemSleeping || sessionInactive || displaySleeping || status == "Excluded" { currentApp = "—" }
        if status == "Idle" { desired = AppIdentity(id: "maaya.idle", name: "Idle") }

        let gap = lastSample.map { now.timeIntervalSince($0) } ?? 0
        let checkpoint = start.map { now.timeIntervalSince($0) >= 30 } ?? false
        if active != desired || gap > 5 || gap < 0 || checkpoint || dayChanged {
            stopSegment(at: now)
        }
        if active == nil, failure == nil, let desired {
            active = desired
            start = now
        }
        lastSample = now
        // Database totals include committed spans only; current span is displayed separately.
    }

}
