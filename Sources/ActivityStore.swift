import Foundation
import SQLite3

struct ActivityRow: Identifiable {
    let id: String
    let name: String
    let seconds: Double
}

final class ActivityStore {
    private var db: OpaquePointer?
    let url: URL
    private let transient = unsafeBitCast(-1, to: sqlite3_destructor_type.self)

    static let schema = """
        CREATE TABLE IF NOT EXISTS activity (
            id INTEGER PRIMARY KEY,
            app_id TEXT NOT NULL,
            app_name TEXT NOT NULL,
            started REAL NOT NULL,
            ended REAL NOT NULL CHECK(ended > started)
        );
        CREATE INDEX IF NOT EXISTS activity_time ON activity(started, ended);
        """

    init() throws {
        let support = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            .appendingPathComponent("Maaya-Discipline", isDirectory: true)
        let root = CommandLine.arguments.contains("--maaya-self-test") ? FileManager.default.temporaryDirectory.appendingPathComponent("Maaya-test-" + UUID().uuidString) : support
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
        url = root.appendingPathComponent("activity.sqlite3")
        guard sqlite3_open_v2(url.path, &db, SQLITE_OPEN_READWRITE | SQLITE_OPEN_CREATE | SQLITE_OPEN_FULLMUTEX, nil) == SQLITE_OK else {
            let failure = error()
            if let db { sqlite3_close(db) }
            db = nil
            throw failure
        }
        do {
            try execute("PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;")
            try execute(Self.schema)
        } catch {
            if let db { sqlite3_close(db) }
            db = nil
            throw error
        }
    }

    deinit { if let db { sqlite3_close(db) } }

    private func error() -> NSError {
        NSError(domain: "Maaya.SQLite", code: Int(sqlite3_errcode(db)), userInfo: [
            NSLocalizedDescriptionKey: String(cString: sqlite3_errmsg(db))
        ])
    }

    private func execute(_ sql: String) throws {
        guard sqlite3_exec(db, sql, nil, nil, nil) == SQLITE_OK else { throw error() }
    }

    func append(appID: String, name: String, start: Date, end: Date) throws {
        guard end > start else { return }
        var stmt: OpaquePointer?
        guard sqlite3_prepare_v2(db, "INSERT INTO activity(app_id, app_name, started, ended) VALUES(?,?,?,?)", -1, &stmt, nil) == SQLITE_OK else { throw error() }
        defer { sqlite3_finalize(stmt) }
        guard sqlite3_bind_text(stmt, 1, appID, -1, transient) == SQLITE_OK,
              sqlite3_bind_text(stmt, 2, name, -1, transient) == SQLITE_OK,
              sqlite3_bind_double(stmt, 3, start.timeIntervalSince1970) == SQLITE_OK,
              sqlite3_bind_double(stmt, 4, end.timeIntervalSince1970) == SQLITE_OK,
              sqlite3_step(stmt) == SQLITE_DONE else { throw error() }
    }

    func today(now: Date = Date()) throws -> [ActivityRow] {
        let start = Calendar.current.startOfDay(for: now)
        let end = Calendar.current.date(byAdding: .day, value: 1, to: start)!
        let sql = """
            SELECT app_id, MAX(app_name), SUM(MIN(ended, ?2) - MAX(started, ?1))
            FROM activity WHERE ended > ?1 AND started < ?2
            GROUP BY app_id ORDER BY 3 DESC, app_id
            """
        var stmt: OpaquePointer?
        guard sqlite3_prepare_v2(db, sql, -1, &stmt, nil) == SQLITE_OK else { throw error() }
        defer { sqlite3_finalize(stmt) }
        guard sqlite3_bind_double(stmt, 1, start.timeIntervalSince1970) == SQLITE_OK,
              sqlite3_bind_double(stmt, 2, min(end, now).timeIntervalSince1970) == SQLITE_OK else { throw error() }
        var result: [ActivityRow] = []
        while true {
            let status = sqlite3_step(stmt)
            if status == SQLITE_DONE { return result }
            guard status == SQLITE_ROW else { throw error() }
            guard let id = sqlite3_column_text(stmt, 0), let name = sqlite3_column_text(stmt, 1) else { continue }
            result.append(ActivityRow(id: String(cString: id), name: String(cString: name), seconds: sqlite3_column_double(stmt, 2)))
        }
    }

    func history(after id: Int64) throws -> [[Any]] {
        var stmt: OpaquePointer?
        let query = "SELECT id,app_id,app_name,started,ended FROM activity WHERE id>? ORDER BY id LIMIT 2000"
        guard sqlite3_prepare_v2(db, query, -1, &stmt, nil) == SQLITE_OK else { throw error() }
        defer { sqlite3_finalize(stmt) }
        sqlite3_bind_int64(stmt, 1, id)
        var rows = [[Any]]()
        while true {
            let rc = sqlite3_step(stmt)
            if rc == SQLITE_DONE { return rows }
            guard rc == SQLITE_ROW else { throw error() }
            rows.append([sqlite3_column_int64(stmt,0),String(cString: sqlite3_column_text(stmt,1)),String(cString: sqlite3_column_text(stmt,2)),sqlite3_column_double(stmt,3)*1000,sqlite3_column_double(stmt,4)*1000])
        }
    }
    func backup(to path: URL) throws {
        let safe = path.path.replacingOccurrences(of: "'", with: "''")
        try execute("VACUUM INTO '" + safe + "'")
    }
}
