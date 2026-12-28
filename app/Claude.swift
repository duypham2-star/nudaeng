import Foundation

/// Reads what Claude Code already leaves on this Mac and says what he should do. It only reads.
/// Events: ~/Library/Application Support/Blobkin/events/<day>.jsonl, written by the helper of Blobkin. Subagents and interruptions: ~/.claude/projects.
final class Claude {
    private struct Session { var name = "", since: Double?, needs = false, tool = "", toolAt = 0.0, seen = 0.0, file: URL?, looked = false, size: UInt64 = 0, interrupted = false }
    private let events = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/Blobkin/events"), projects = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".claude/projects")
    private var sessions: [String: Session] = [:], day = "", place: UInt64 = 0, rest = Data()
    private var cheer = 0.0, failed = 0.0, limited = 0.0, compacted = 0.0, shown = "idle", shownAt = 0.0
    private static let search: Set<String> = ["Grep", "Glob", "WebSearch", "WebFetch", "ToolSearch", "Read"]
    private let days: DateFormatter = { let f = DateFormatter(); f.dateFormat = "yyyy-MM-dd"; f.locale = Locale(identifier: "en_US_POSIX"); return f }()

    /// Lines that he should say at once, each with the seconds it stays.
    var news: [(String, Double)] = []
    /// Stays until you have answered.
    private(set) var must = ""

    var hasEvents: Bool { FileManager.default.fileExists(atPath: events.path) }

    /// Called about once a second.
    func state() -> String {
        let now = Date().timeIntervalSince1970
        readEvents(now); lookAtTranscripts(now)
        let wanted = pick(now), asking = sessions.values.filter(\.needs)
        must = asking.count > 1 ? "\(asking.count) sessions need your answer" : asking.first.map { "\($0.name) needs your answer" } ?? ""
        // A short state stays a moment, so he does not flicker. What needs you comes through at once.
        if wanted != shown, ["wave", "debug", "cheer", "idle", "nap"].contains(wanted) || now - shownAt > 6 { shown = wanted; shownAt = now }
        return shown
    }

    private func pick(_ now: Double) -> String {
        let all = sessions.values, working = all.filter { $0.since != nil && !$0.interrupted }
        if all.contains(where: \.needs) { return "wave" }
        if now - failed < 90 { return "debug" }
        if now - cheer < 8 { return "cheer" }
        if working.isEmpty { return now - limited < 3600 ? "nap" : "idle" }
        if now - compacted < 10 { return "sweep" }
        let last = working.max { $0.toolAt < $1.toolAt }!, quiet = now - last.toolAt, helpers = working.reduce(0) { $0 + subagents($1, now) }
        if last.tool == "EnterWorktree", quiet < 15 { return "carry" }
        if helpers > 0 { return helpers > 1 ? "juggle" : "helper" }
        if working.count >= 3 { return "build" }
        if working.contains(where: { now - $0.since! > 600 }) { return "toilet" }
        if quiet > 45 { return "think" }
        return Self.search.contains(last.tool) ? "dig" : "focus"
    }

    /// What he says about the state that he shows now.
    func line() -> String? {
        let now = Date().timeIntervalSince1970, working = sessions.values.filter { $0.since != nil && !$0.interrupted }
        guard let last = working.max(by: { $0.toolAt < $1.toolAt }) else { return nil }
        let helpers = working.reduce(0) { $0 + subagents($1, now) }, longest = working.compactMap(\.since).min().map { Int((now - $0) / 60) } ?? 0
        switch shown {
        case "think": return "Thinking about \(last.name)..."
        case "focus": return ["Edit", "Write", "NotebookEdit"].contains(last.tool) ? "Writing in \(last.name)" : last.tool == "Bash" ? "Running commands in \(last.name)" : "Working on \(last.name)"
        case "dig": return last.tool.hasPrefix("Web") ? "Searching the web for \(last.name)" : "Looking through \(last.name)"
        case "toilet": return "This takes a while. \(longest) minutes so far."
        case "build": return "\(working.count) sessions at work: " + Set(working.map(\.name)).sorted().prefix(3).joined(separator: ", ")
        case "helper": return "A helper is working on \(last.name)"
        case "juggle": return "\(helpers) helpers are running"
        case "sweep": return "Tidying up the conversation"
        case "carry": return "Moving to a new worktree"
        default: return nil
        }
    }

    private func readEvents(_ now: Double) {
        let today = days.string(from: Date()), first = day.isEmpty
        if today != day { day = today; place = 0; rest = Data() }
        guard let f = try? FileHandle(forReadingFrom: events.appendingPathComponent("\(day).jsonl")) else { return }
        defer { try? f.close() }
        let end = (try? f.seekToEnd()) ?? 0
        if first, end > 400_000 { place = end - 400_000 }
        if end < place { place = 0; rest = Data() }
        guard end > place, (try? f.seek(toOffset: place)) != nil, let new = try? f.readToEnd() else { return }
        place += UInt64(new.count); rest.append(new)
        var lines = rest.split(separator: 10, omittingEmptySubsequences: false); rest = Data(lines.removeLast())
        for line in lines { if let e = (try? JSONSerialization.jsonObject(with: line)) as? [String: Any] { take(e) } }
        // A window that was closed without a word.
        sessions = sessions.filter { now - $0.value.seen < 6 * 3600 }
    }

    private func take(_ e: [String: Any]) {
        guard let kind = e["e"] as? String, let id = e["s"] as? String, let ms = e["t"] as? Double else { return }
        let t = ms / 1000, tool = e["tool"] as? String ?? ""; var s = sessions[id] ?? Session()
        s.seen = t; if let p = e["p"] as? String, !p.isEmpty { s.name = p } else if s.name.isEmpty { s.name = "Claude" }
        let fresh = Date().timeIntervalSince1970 - t < 15, took = Int(((t - (s.since ?? t)) / 60).rounded())
        switch kind {
        case "UserPromptSubmit": if fresh { news.append(("On it!", 2.5)) }; s.since = t; s.needs = false; s.tool = ""; s.toolAt = 0; s.interrupted = false; failed = 0; limited = 0
        case "PostToolUse", "PostToolUseFailure": s.since = s.since ?? t; s.needs = false; s.tool = tool; s.toolAt = t; s.interrupted = false
        case "PreToolUse", "PermissionRequest": s.needs = true
        case "Notification": if (e["nt"] as? String)?.contains("permission") == true { s.needs = true }
        case "Stop": if fresh { news.append(("\(s.name) is done" + (took > 1 ? ", after \(took) minutes" : "!"), 8)) }; s.since = nil; s.needs = false; cheer = t
        case "StopFailure": if fresh { news.append(((e["err"] as? String) == "rate_limit" ? "Out of cookies. The limit is used up." : "\(s.name) stopped with an error", 15)) }; s.since = nil; s.needs = false; if (e["err"] as? String) == "rate_limit" { limited = t } else { failed = t }
        case "SessionEnd": sessions[id] = nil; return
        default: break
        }
        sessions[id] = s
    }

    private func lookAtTranscripts(_ now: Double) {
        for (id, session) in sessions where session.since != nil || session.needs {
            var s = session; defer { sessions[id] = s }
            if !s.looked {
                s.looked = true
                s.file = (try? FileManager.default.contentsOfDirectory(at: projects, includingPropertiesForKeys: nil))?.map { $0.appendingPathComponent("\(id).jsonl") }.first { FileManager.default.fileExists(atPath: $0.path) }
            }
            guard let file = s.file, let about = try? FileManager.default.attributesOfItem(atPath: file.path), let size = (about[.size] as? NSNumber)?.uint64Value, let changed = (about[.modificationDate] as? Date)?.timeIntervalSince1970 else { continue }
            if now - max(changed, s.seen) > 1800 { s.since = nil; s.needs = false; continue }
            guard size != s.size, let f = try? FileHandle(forReadingFrom: file) else { continue }
            let from = s.size == 0 || size < s.size || size - s.size > 60_000 ? size - min(size, 60_000) : s.size, first = s.size == 0; s.size = size
            defer { try? f.close() }
            guard (try? f.seek(toOffset: from)) != nil, let tail = try? f.readToEnd() else { continue }
            for line in tail.split(separator: 10) {
                guard let e = (try? JSONSerialization.jsonObject(with: line)) as? [String: Any] else { continue }
                if e["subtype"] as? String == "compact_boundary", !first { compacted = now }
                guard e["type"] as? String == "user", let message = e["message"] as? [String: Any] else { continue }
                let words = (message["content"] as? String) ?? (message["content"] as? [[String: Any]])?.compactMap { $0["text"] as? String }.first ?? ""
                if words.hasPrefix("[Request interrupted by user") { s.interrupted = true; s.needs = false } else if !words.isEmpty { s.interrupted = false }
            }
        }
    }

    /// A subagent counts as running while its own file keeps growing.
    private func subagents(_ s: Session, _ now: Double) -> Int {
        guard let folder = s.file?.deletingPathExtension().appendingPathComponent("subagents"), let list = try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: [.contentModificationDateKey]) else { return 0 }
        return list.filter { $0.pathExtension == "jsonl" && now - ((try? $0.resourceValues(forKeys: [.contentModificationDateKey]))?.contentModificationDate?.timeIntervalSince1970 ?? 0) < 30 }.count
    }
}
