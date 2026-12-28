import AppKit
import JavaScriptCore

/// Nudaeng on the desktop: pet.js decides and draws, this file shows the picture and passes the pointer on.
final class Panel: NSPanel { override var canBecomeKey: Bool { false } }

final class Stage: NSView {
    var pressed: (NSPoint) -> Void = { _ in }, released: () -> Void = {}, asked: (NSEvent) -> Void = { _ in }
    override func acceptsFirstMouse(for event: NSEvent?) -> Bool { true }
    override func mouseDown(with event: NSEvent) { if event.modifierFlags.contains(.control) { asked(event) } else { pressed(NSEvent.mouseLocation) } }
    override func mouseUp(with event: NSEvent) { released() }
    override func rightMouseDown(with event: NSEvent) { asked(event) }
}

final class Pet: NSObject, NSApplicationDelegate, NSMenuDelegate {
    private let js = JSContext()!, claude = Claude(), bubble = Bubble(), save = UserDefaults.standard, sizes: [(String, CGFloat)] = [("Small", 0.176), ("Medium", 0.238), ("Large", 0.319), ("Extra large", 0.396)]
    private var panel: Panel!, stage: Stage!, art = CALayer(), status: NSStatusItem!, timer: Timer?, screen = NSScreen.main!
    private var tick: JSValue!, send: JSValue!, pet: JSValue!, settings: JSValue!
    private var pixels: CGContext?, frame = CGRect.zero, last = "", pointer = NSPoint.zero, down = false, clock = 0.0, before = CACurrentMediaTime(), checked = 0.0, spoke = 0.0, topic = "", calm = 0, asleep = false
    private var scale: CGFloat { sizes[save.integer(forKey: "size")].1 }
    private var talks: Bool { !save.bool(forKey: "quiet") }
    private var follows: Bool { !save.bool(forKey: "alone") }

    func applicationDidFinishLaunching(_ note: Notification) {
        save.register(defaults: ["size": 1, "place": "edge right"])
        panel = Panel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel], backing: .buffered, defer: false)
        panel.isOpaque = false; panel.backgroundColor = .clear; panel.hasShadow = false; panel.level = .statusBar; panel.ignoresMouseEvents = true; panel.hidesOnDeactivate = false; panel.isReleasedWhenClosed = false; panel.animationBehavior = .none
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]
        stage = Stage(); stage.layer = CALayer(); stage.wantsLayer = true; stage.layer!.addSublayer(art); stage.layer!.addSublayer(bubble.layer); art.anchorPoint = .zero; panel.contentView = stage
        stage.pressed = { [unowned self] p in down = true; say("pointerdown", p) }
        stage.released = { [unowned self] in lift() }
        stage.asked = { [unowned self] e in let m = NSMenu(); fill(m); NSMenu.popUpContextMenu(m, with: e, for: stage) }

        js.exceptionHandler = { _, e in NSLog("Nudaeng: %@", e?.toString() ?? "?") }
        js.evaluateScript("globalThis.PET = { desk: true, width: 1000, height: 700, room: 2000, floorRoom: 4, away: 180 }")
        settings = js.objectForKeyedSubscript("PET"); fit()
        guard let file = Bundle.main.url(forResource: "pet", withExtension: "js"), let code = try? String(contentsOf: file, encoding: .utf8) else { NSLog("Nudaeng: pet.js is missing"); exit(1) }
        js.evaluateScript(code)
        tick = js.objectForKeyedSubscript("tick"); send = js.objectForKeyedSubscript("send"); pet = js.objectForKeyedSubscript("nudaeng")

        status = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength); status.button?.image = face(); status.button?.toolTip = "Nudaeng"
        let menu = NSMenu(); menu.delegate = self; status.menu = menu
        step(); if let edge = save.string(forKey: "place"), edge.hasPrefix("edge ") { pet.invokeMethod("stick", withArguments: [String(edge.dropFirst(5))]) }
        panel.orderFrontRegardless(); run(30); talk("Hi, I am Nudaeng!", 4)

        NotificationCenter.default.addObserver(forName: NSApplication.didChangeScreenParametersNotification, object: nil, queue: .main) { [unowned self] _ in screen = NSScreen.screens.first { $0 == self.screen } ?? NSScreen.main ?? screen; settle() }
        for (name, off) in [(NSWorkspace.screensDidSleepNotification, true), (NSWorkspace.screensDidWakeNotification, false)] {
            NSWorkspace.shared.notificationCenter.addObserver(forName: name, object: nil, queue: .main) { [unowned self] _ in asleep = off; off ? timer?.invalidate() : run(30) }
        }
    }

    // MARK: Place

    private func fit() {
        let r = screen.visibleFrame
        if panel.frame != r { panel.setFrame(r, display: false) }
        for (key, value) in ["width": r.width, "height": r.height, "room": r.height / scale, "reach": 26 / scale, "slack": 5 / scale] { settings.setObject(value, forKeyedSubscript: key as NSString) }
    }
    /// After a new size or a new screen he goes back to the edge he was holding.
    private func settle() {
        let was = now; fit(); pet.invokeMethod("moved", withArguments: [])
        if was.hasPrefix("edge ") { pet.invokeMethod("stick", withArguments: [String(was.dropFirst(5))]) }
    }
    private var now: String { pet.invokeMethod("now", withArguments: []).toString() }
    private func say(_ kind: String, _ p: NSPoint) { let r = panel.frame; send.call(withArguments: [kind, p.x - r.minX, r.maxY - p.y]) }
    private func lift() { guard down else { return }; down = false; say("pointerup", NSEvent.mouseLocation); save.set(now, forKey: "place") }

    // MARK: Time

    private func run(_ rate: Double) {
        timer?.invalidate(); before = CACurrentMediaTime()
        timer = Timer(timeInterval: 1 / rate, repeats: true) { [unowned self] _ in step() }; timer!.tolerance = 0.2 / rate; RunLoop.main.add(timer!, forMode: .common)
    }

    private func step() {
        let t = CACurrentMediaTime(); clock += (t - before) * 1000; before = t
        let p = NSEvent.mouseLocation, moved = p != pointer; pointer = p
        if down, NSEvent.pressedMouseButtons & 1 == 0 { lift() }
        if moved {
            if down, !NSMouseInRect(p, screen.frame, false), let other = NSScreen.screens.first(where: { NSMouseInRect(p, $0.frame, false) }), pet.invokeMethod("held", withArguments: []).toBool() {
                screen = other; fit(); pet.invokeMethod("moved", withArguments: []); say("pointermove", p); pet.invokeMethod("moved", withArguments: [])
            } else { say("pointermove", p) }
        }
        if follows, t - checked > 1 { checked = t; listen(t) }
        paint(tick.call(withArguments: [clock]).toString()); speak()
        let ignore = !down && !touches(p); if panel.ignoresMouseEvents != ignore { panel.ignoresMouseEvents = ignore }
        // Fewer pictures while he only breathes and the pointer is far away.
        let near = frame.insetBy(dx: -160, dy: -160).contains(NSPoint(x: p.x - panel.frame.minX, y: p.y - panel.frame.minY))
        calm = down || (moved && near) || pet.invokeMethod("busy", withArguments: []).toBool() ? 0 : calm + 1
        let rate = calm > 40 ? 15.0 : 30; if let now = timer, abs(now.timeInterval - 1 / rate) > 0.001 { run(rate) }
    }

    // MARK: Words

    private func talk(_ text: String, _ seconds: Double) { pet.invokeMethod("talk", withArguments: [text, seconds]) }
    /// News comes at once. Lines about ordinary work come at most every 25 seconds, and once in 90 seconds while nothing changes.
    private func listen(_ t: Double) {
        let state = claude.state(); pet.invokeMethod("work", withArguments: [state]); pet.invokeMethod("must", withArguments: [claude.must])
        if let (text, seconds) = claude.news.last { claude.news = []; talk(text, seconds); spoke = t; return }
        guard t - spoke > (state == topic ? 90 : 25) else { return }
        if let text = claude.line() { talk(text, 5); topic = state; spoke = t }
        else if t - spoke > 400 { talk(["Nothing to do. Pet me?", "Is it cookie time?", "It is quiet today.", "Drag me to an edge. I hold on."].randomElement()!, 4); topic = state; spoke = t }
    }
    private func speak() {
        let text = talks ? pet.invokeMethod("says", withArguments: []).toString() ?? "" : "", at = pet.invokeMethod("mouth", withArguments: []).toArray() ?? []
        guard at.count == 3, let x = at[0] as? Double, let y = at[1] as? Double, let way = at[2] as? String else { return }
        let k = panel.frame.width / CGFloat(js.objectForKeyedSubscript("unitsAcross").call(withArguments: []).toDouble())
        bubble.show(text, at: CGPoint(x: x * k, y: panel.frame.height - y * k), way, in: panel.frame.size, screen.backingScaleFactor)
    }

    // MARK: Picture

    private func paint(_ svg: String) {
        guard svg != last else { return }; last = svg
        let picture = Picture(svg), dots = screen.backingScaleFactor, k = panel.frame.width / CGFloat(js.objectForKeyedSubscript("unitsAcross").call(withArguments: []).toDouble())
        let whole = CGRect(origin: .zero, size: panel.frame.size), box = picture.bounds.applying(CGAffineTransform(scaleX: k, y: k)).insetBy(dx: -2, dy: -2).intersection(whole).integral
        CATransaction.begin(); CATransaction.setDisableActions(true); defer { CATransaction.commit() }
        guard !box.isEmpty, let g = Self.canvas(box.size, dots) else { art.contents = nil; pixels = nil; frame = .zero; return }
        g.translateBy(x: 0, y: box.height * dots); g.scaleBy(x: k * dots, y: -k * dots); g.translateBy(x: -box.minX / k, y: -box.minY / k)
        picture.draw(in: g); pixels = g
        frame = CGRect(x: box.minX, y: whole.height - box.maxY, width: box.width, height: box.height)
        art.frame = frame; art.contentsScale = dots; art.contents = g.makeImage()
    }
    static func canvas(_ size: CGSize, _ dots: CGFloat) -> CGContext? {
        CGContext(data: nil, width: Int(size.width * dots), height: Int(size.height * dots), bitsPerComponent: 8, bytesPerRow: 0, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedFirst.rawValue | CGBitmapInfo.byteOrder32Little.rawValue)
    }
    /// Is this point on him? Clicks beside him go to the window behind.
    private func touches(_ p: NSPoint) -> Bool {
        let x = p.x - panel.frame.minX - frame.minX, y = p.y - panel.frame.minY - frame.minY
        guard let g = pixels, let data = g.data, x >= 0, y >= 0, x < frame.width, y < frame.height else { return false }
        let dots = screen.backingScaleFactor, column = min(g.width - 1, Int(x * dots)), row = min(g.height - 1, Int((frame.height - y) * dots))
        return data.load(fromByteOffset: row * g.bytesPerRow + column * 4 + 3, as: UInt8.self) > 90
    }
    private func face() -> NSImage {
        let picture = Picture(js.evaluateScript("inside('idle', 1)").toString())
        return NSImage(size: NSSize(width: 20, height: 18), flipped: true) { _ in
            guard let g = NSGraphicsContext.current?.cgContext else { return false }
            g.scaleBy(x: 0.074, y: 0.074); g.translateBy(x: -70, y: -34); g.clip(to: CGRect(x: 60, y: 30, width: 300, height: 205)); picture.draw(in: g); return true
        }
    }

    // MARK: Menu

    func menuNeedsUpdate(_ menu: NSMenu) { menu.removeAllItems(); fill(menu) }
    private func fill(_ menu: NSMenu) {
        menu.addItem(Item("Come here") { [unowned self] in pet.invokeMethod("call", withArguments: [panel.frame.width / 2]); save.set("ground", forKey: "place") })
        menu.addItem(Item("Give him a cookie") { [unowned self] in pet.invokeMethod("feed", withArguments: []) })
        let edges = NSMenu(); for edge in ["left", "right", "top", "bottom"] { edges.addItem(Item(edge.capitalized, on: now == "edge \(edge)") { [unowned self] in pet.invokeMethod("stick", withArguments: [edge]); save.set("edge \(edge)", forKey: "place") }) }
        add(edges, "Hold an edge", to: menu)
        let show = NSMenu()
        for group in pet.objectForKeyedSubscript("groups").toArray() as? [[String: Any]] ?? [] {
            show.addItem(.sectionHeader(title: group["title"] as? String ?? ""))
            for (name, title) in zip(group["names"] as? [String] ?? [], group["titles"] as? [String] ?? []) { show.addItem(Item(title) { [unowned self] in pet.invokeMethod("play", withArguments: [name]) }) }
        }
        add(show, "Show me", to: menu); menu.addItem(.separator())
        let follow = Item("Follow Claude", on: follows) { [unowned self] in save.set(follows, forKey: "alone"); checked = 0; if !follows { pet.invokeMethod("work", withArguments: ["idle"]) } }
        if !claude.hasEvents { follow.title = "Follow Claude (no events found)" }
        menu.addItem(follow); menu.addItem(Item("Talk", on: talks) { [unowned self] in save.set(talks, forKey: "quiet") })
        let size = NSMenu(); for (i, s) in sizes.enumerated() { size.addItem(Item(s.0, on: save.integer(forKey: "size") == i) { [unowned self] in save.set(i, forKey: "size"); settle() }) }
        add(size, "Size", to: menu); menu.addItem(.separator())
        menu.addItem(Item("Quit Nudaeng") { NSApp.terminate(nil) })
    }
    private func add(_ sub: NSMenu, _ title: String, to menu: NSMenu) { let item = NSMenuItem(title: title, action: nil, keyEquivalent: ""); item.submenu = sub; menu.addItem(item) }
}

final class Item: NSMenuItem {
    private let work: () -> Void
    init(_ title: String, on: Bool = false, _ work: @escaping () -> Void) { self.work = work; super.init(title: title, action: #selector(go), keyEquivalent: ""); target = self; state = on ? .on : .off }
    required init(coder: NSCoder) { fatalError() }
    @objc private func go() { work() }
}

// "Nudaeng --check <svg> <png> <width>" draws one file, to compare it with another renderer.
if CommandLine.arguments.count == 5, CommandLine.arguments[1] == "--check" {
    let a = CommandLine.arguments, size = CGFloat(Double(a[4])!), k = size / 624, g = Pet.canvas(CGSize(width: size, height: size), 1)!
    g.translateBy(x: 0, y: size); g.scaleBy(x: k, y: -k); Picture(try! String(contentsOfFile: a[2], encoding: .utf8)).draw(in: g)
    try! NSBitmapImageRep(cgImage: g.makeImage()!).representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[3])); exit(0)
}
let app = NSApplication.shared, delegate = Pet()
app.delegate = delegate; app.setActivationPolicy(.accessory); app.run()
