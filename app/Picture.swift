import AppKit

/// Draws the small part of SVG that nudaeng.mjs writes: path (M L C Q Z, absolute), ellipse, circle, rect, text, g and nested svg.
struct Picture {
    private struct Shape { var path: CGPath, fill: CGColor?, stroke: CGColor?, width: CGFloat, round: Bool, clip: CGRect?, evenOdd = false }
    private struct Level { var t: CGAffineTransform, alpha: CGFloat, clip: CGRect? }
    private var shapes: [Shape] = []
    /// In the units of the picture.
    private(set) var bounds = CGRect.null

    init(_ svg: String) {
        var levels = [Level(t: .identity, alpha: 1, clip: nil)]
        var text: (at: CGPoint, size: CGFloat, level: Level)?
        let bytes = Array(svg.utf8); var i = 0
        while i < bytes.count {
            guard bytes[i] == 60 else {
                let start = i; while i < bytes.count, bytes[i] != 60 { i += 1 }
                if let t = text { write(String(decoding: bytes[start..<i], as: UTF8.self), t.at, t.size, t.level) }
                continue
            }
            i += 1
            if bytes[i] == 47 { let name = bytes[i + 1]; while bytes[i] != 62 { i += 1 }; i += 1; if name == 116 { text = nil } else { levels.removeLast() }; continue }
            let nameStart = i; while bytes[i] != 32, bytes[i] != 62, bytes[i] != 47 { i += 1 }
            let name = String(decoding: bytes[nameStart..<i], as: UTF8.self)
            var a: [String: ArraySlice<UInt8>] = [:]
            while bytes[i] != 62, bytes[i] != 47 {
                if bytes[i] == 32 { i += 1; continue }
                let k = i; while bytes[i] != 61 { i += 1 }
                let key = String(decoding: bytes[k..<i], as: UTF8.self); i += 2
                let v = i; while bytes[i] != 34 { i += 1 }
                a[key] = bytes[v..<i]; i += 1
            }
            let closed = bytes[i] == 47; i += closed ? 2 : 1
            var level = levels.last!
            func n(_ key: String, _ other: CGFloat = 0) -> CGFloat { a[key].flatMap { Self.numbers($0).first } ?? other }
            if let t = a["transform"] { level.t = Self.transform(t).concatenating(level.t) }
            level.alpha *= n("opacity", 1)
            switch name {
            case "g": if !closed { levels.append(level) }
            case "svg":
                let v = a["viewBox"].map(Self.numbers) ?? [0, 0, 1, 1], box = CGRect(x: n("x"), y: n("y"), width: n("width"), height: n("height"))
                let clip = box.applying(level.t)
                level.clip = level.clip.map { $0.intersection(clip) } ?? clip
                level.t = CGAffineTransform(a: box.width / v[2], b: 0, c: 0, d: box.height / v[3], tx: box.minX - v[0] * box.width / v[2], ty: box.minY - v[1] * box.height / v[3]).concatenating(level.t)
                if !closed { levels.append(level) }
            case "text": text = (CGPoint(x: n("x"), y: n("y")), n("font-size", 16), level)
            default:
                let path: CGPath
                switch name {
                case "path": path = Self.path(a["d"] ?? [], level.t)
                case "circle", "ellipse":
                    let rx = max(0, n("rx", n("r"))), ry = max(0, n("ry", n("r"))); var t = level.t
                    path = CGPath(ellipseIn: CGRect(x: n("cx") - rx, y: n("cy") - ry, width: 2 * rx, height: 2 * ry), transform: &t)
                case "rect": var t = level.t; path = CGPath(rect: CGRect(x: n("x"), y: n("y"), width: n("width"), height: n("height")), transform: &t)
                default: continue
                }
                let scale = sqrt(abs(level.t.a * level.t.d - level.t.b * level.t.c))
                add(Shape(path: path, fill: Self.color(a["fill"], level.alpha * n("fill-opacity", 1), normally: true), stroke: Self.color(a["stroke"], level.alpha, normally: false), width: n("stroke-width", 1) * scale, round: a["stroke-linecap"]?.first == 114, clip: level.clip))
            }
        }
    }

    private mutating func add(_ s: Shape) {
        guard !s.path.isEmpty else { return }
        var b = s.path.boundingBoxOfPath.insetBy(dx: s.stroke == nil ? 0 : -s.width, dy: s.stroke == nil ? 0 : -s.width)
        if let c = s.clip { b = b.intersection(c) }
        guard !b.isNull else { return }
        bounds = bounds.union(b); shapes.append(s)
    }

    private mutating func write(_ words: String, _ at: CGPoint, _ size: CGFloat, _ level: Level) {
        let font = CTFontCreateWithName("Helvetica-Bold" as CFString, size, nil), line = CTLineCreateWithAttributedString(NSAttributedString(string: words, attributes: [.font: font]))
        let whole = CGMutablePath(), left = at.x - CTLineGetTypographicBounds(line, nil, nil, nil) / 2
        for run in CTLineGetGlyphRuns(line) as! [CTRun] {
            for k in 0..<CTRunGetGlyphCount(run) {
                var glyph = CGGlyph(), p = CGPoint.zero
                CTRunGetGlyphs(run, CFRange(location: k, length: 1), &glyph); CTRunGetPositions(run, CFRange(location: k, length: 1), &p)
                if let g = CTFontCreatePathForGlyph(font, glyph, nil) { whole.addPath(g, transform: CGAffineTransform(a: 1, b: 0, c: 0, d: -1, tx: left + p.x, ty: at.y).concatenating(level.t)) }
            }
        }
        add(Shape(path: whole, fill: CGColor(srgbRed: 0.07, green: 0.05, blue: 0.03, alpha: level.alpha), stroke: nil, width: 0, round: false, clip: level.clip))
    }

    func draw(in g: CGContext) {
        for s in shapes {
            if let c = s.clip { g.saveGState(); g.clip(to: c) }
            if let f = s.fill { g.addPath(s.path); g.setFillColor(f); g.fillPath() }
            if let k = s.stroke { g.addPath(s.path); g.setStrokeColor(k); g.setLineWidth(s.width); g.setLineCap(s.round ? .round : .butt); g.setLineJoin(.round); g.strokePath() }
            if s.clip != nil { g.restoreGState() }
        }
    }

    // MARK: Reading

    /// Reads one number and moves past it. Numbers may touch: "1.5-2".
    private static func number(_ b: ArraySlice<UInt8>, _ i: inout Int) -> CGFloat? {
        while i < b.endIndex, b[i] == 32 || b[i] == 44 { i += 1 }
        guard i < b.endIndex else { return nil }
        var sign: CGFloat = 1, value: CGFloat = 0, seen = false; let start = i
        if b[i] == 45 { sign = -1; i += 1 }
        while i < b.endIndex, b[i] >= 48, b[i] <= 57 { value = value * 10 + CGFloat(b[i] - 48); i += 1; seen = true }
        if i < b.endIndex, b[i] == 46 { i += 1; var unit: CGFloat = 0.1; while i < b.endIndex, b[i] >= 48, b[i] <= 57 { value += CGFloat(b[i] - 48) * unit; unit /= 10; i += 1; seen = true } }
        // Very small numbers come out of JavaScript as 1.2e-15.
        if seen, i < b.endIndex, b[i] == 101 { i += 1; let e = number(b, &i) ?? 0; value *= pow(10, e) }
        if !seen { i = start; return nil }
        return sign * value
    }
    private static func numbers(_ b: ArraySlice<UInt8>) -> [CGFloat] { var i = b.startIndex, out: [CGFloat] = []; while let v = number(b, &i) { out.append(v) }; return out }

    private static func transform(_ b: ArraySlice<UInt8>) -> CGAffineTransform {
        var t = CGAffineTransform.identity
        for part in b.split(separator: 41) {
            guard let open = part.firstIndex(of: 40) else { continue }
            let v = numbers(part[(open + 1)...]), kind = part[..<open].last { $0 != 32 }
            guard let x = v.first else { continue }
            // The last letter tells them apart: rotate and translate end in "e", so the length decides those.
            let word = part[..<open].filter { $0 != 32 }.count
            switch (kind, word) {
            case (_, 5): t = CGAffineTransform(scaleX: x, y: v.count > 1 ? v[1] : x).concatenating(t)
            case (_, 6):
                let p = v.count > 2 ? CGPoint(x: v[1], y: v[2]) : .zero
                t = CGAffineTransform(translationX: -p.x, y: -p.y).concatenating(CGAffineTransform(rotationAngle: x * .pi / 180)).concatenating(CGAffineTransform(translationX: p.x, y: p.y)).concatenating(t)
            default: t = CGAffineTransform(translationX: x, y: v.count > 1 ? v[1] : 0).concatenating(t)
            }
        }
        return t
    }

    private static func path(_ b: ArraySlice<UInt8>, _ t: CGAffineTransform) -> CGPath {
        let p = CGMutablePath(); var i = b.startIndex, command: UInt8 = 77
        func point() -> CGPoint? { guard let x = number(b, &i), let y = number(b, &i) else { return nil }; return CGPoint(x: x, y: y) }
        while i < b.endIndex {
            if b[i] == 32 || b[i] == 44 { i += 1; continue }
            if b[i] >= 65, b[i] <= 90 { command = b[i]; i += 1; if command == 90 { p.closeSubpath() }; continue }
            guard let one = point() else { break }
            switch command {
            case 77: p.move(to: one, transform: t); command = 76
            case 76: p.addLine(to: one, transform: t)
            case 81: guard let end = point() else { return p }; p.addQuadCurve(to: end, control: one, transform: t)
            case 67: guard let two = point(), let end = point() else { return p }; p.addCurve(to: end, control1: one, control2: two, transform: t)
            default: return p
            }
        }
        return p
    }

    private static func color(_ b: ArraySlice<UInt8>?, _ alpha: CGFloat, normally: Bool) -> CGColor? {
        guard let b else { return normally ? CGColor(srgbRed: 0, green: 0, blue: 0, alpha: alpha) : nil }
        if b.first == 35 {
            let v = b.dropFirst().compactMap { c -> CGFloat? in c >= 97 ? CGFloat(c - 87) : c >= 65 ? CGFloat(c - 55) : CGFloat(c) - 48 }
            if v.count == 3 { return CGColor(srgbRed: v[0] / 15, green: v[1] / 15, blue: v[2] / 15, alpha: alpha) }
            return v.count == 6 ? CGColor(srgbRed: (v[0] * 16 + v[1]) / 255, green: (v[2] * 16 + v[3]) / 255, blue: (v[4] * 16 + v[5]) / 255, alpha: alpha) : nil
        }
        guard let open = b.firstIndex(of: 40) else { return nil }
        let v = numbers(b[(open + 1)...]); return v.count == 4 ? CGColor(srgbRed: v[0] / 255, green: v[1] / 255, blue: v[2] / 255, alpha: v[3] * alpha) : nil
    }
}
