import AppKit

/// His speech bubble. It is white with a dark line, so it reads on any window.
final class Bubble {
    let layer = CALayer()
    private var drawn = "", shown = ""
    private static let ink = NSColor(srgbRed: 0.07, green: 0.05, blue: 0.03, alpha: 1), tail: CGFloat = 9, pad = CGSize(width: 11, height: 7)
    private static let font: NSFont = { let f = NSFont.systemFont(ofSize: 13, weight: .semibold); return f.fontDescriptor.withDesign(.rounded).flatMap { NSFont(descriptor: $0, size: 13) } ?? f }()

    init() { layer.opacity = 0; layer.anchorPoint = .zero }

    /// `point` is where the tail ends. `way` is where the bubble goes from there: up, down, left (and up) or right (and up).
    func show(_ text: String, at point: CGPoint, _ way: String, in room: CGSize, _ dots: CGFloat) {
        guard !text.isEmpty else {
            if !shown.isEmpty { shown = ""; let fade = CABasicAnimation(keyPath: "opacity"); fade.fromValue = 1; fade.duration = 0.18; still { layer.opacity = 0 }; layer.add(fade, forKey: "fade") }
            return
        }
        let words = NSAttributedString(string: text, attributes: [.font: Self.font, .foregroundColor: Self.ink])
        let size = words.boundingRect(with: CGSize(width: 190, height: 200), options: [.usesLineFragmentOrigin, .usesFontLeading]).size
        let w = ceil(size.width) + 2 * Self.pad.width, h = ceil(size.height) + 2 * Self.pad.height, below = way == "down"
        let wish = way == "left" ? point.x - w + 21 : way == "right" ? point.x - 21 : point.x - w / 2
        let x = max(4, min(room.width - w - 4, wish)).rounded(), y = max(4, min(room.height - h - Self.tail - 4, below ? point.y - h - Self.tail : point.y)).rounded()
        let tip = max(21, min(w - 21, point.x - x)).rounded(), key = "\(text)|\(tip)|\(below)|\(dots)"
        if key != drawn {
            drawn = key
            // Two points of room on every side for the line.
            let whole = CGSize(width: w + 4, height: h + Self.tail + 4)
            guard let g = Pet.canvas(whole, dots) else { return }
            g.scaleBy(x: dots, y: dots)
            let body = CGRect(x: 2, y: below ? 2 : 2 + Self.tail, width: w, height: h), r = min(13, h / 2), p = CGMutablePath(), base = below ? body.maxY : body.minY, end = below ? base + Self.tail : base - Self.tail, c = tip + 2
            p.addRoundedRect(in: body, cornerWidth: r, cornerHeight: r)
            let point = CGMutablePath(); point.move(to: CGPoint(x: c - 7, y: below ? base - 2 : base + 2)); point.addLine(to: CGPoint(x: c, y: end)); point.addLine(to: CGPoint(x: c + 7, y: below ? base - 2 : base + 2)); point.closeSubpath()
            let shape = p.union(point)
            g.addPath(shape); g.setFillColor(.white); g.fillPath(); g.addPath(shape); g.setStrokeColor(Self.ink.cgColor); g.setLineWidth(1.8); g.setLineJoin(.round); g.strokePath()
            NSGraphicsContext.saveGraphicsState(); NSGraphicsContext.current = NSGraphicsContext(cgContext: g, flipped: false)
            words.draw(with: CGRect(x: body.minX + Self.pad.width, y: body.minY + Self.pad.height, width: ceil(size.width), height: ceil(size.height)), options: [.usesLineFragmentOrigin, .usesFontLeading])
            NSGraphicsContext.restoreGraphicsState()
            still { layer.bounds = CGRect(origin: .zero, size: whole); layer.contentsScale = dots; layer.contents = g.makeImage() }
        }
        still { layer.position = CGPoint(x: x - 2, y: y - 2); layer.opacity = 1 }
        if shown != text {
            shown = text
            let pop = CASpringAnimation(keyPath: "transform"), away = CGPoint(x: tip, y: below ? h + Self.tail : 0)
            pop.fromValue = CATransform3DTranslate(CATransform3DScale(CATransform3DMakeTranslation(away.x, away.y, 0), 0.5, 0.5, 1), -away.x, -away.y, 0); pop.toValue = CATransform3DIdentity; pop.damping = 14; pop.stiffness = 320; pop.duration = pop.settlingDuration
            layer.add(pop, forKey: "pop")
        }
    }
    private func still(_ change: () -> Void) { CATransaction.begin(); CATransaction.setDisableActions(true); change(); CATransaction.commit() }
}
