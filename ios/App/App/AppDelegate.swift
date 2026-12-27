import UIKit
import Capacitor
import StoreKit
import WebKit
import AVFoundation
import CoreMIDI

@UIApplicationMain
class AppDelegate: UIResponder, UIApplicationDelegate {

    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Override point for customization after application launch.
        return true
    }

    func applicationWillResignActive(_ application: UIApplication) {
        // Sent when the application is about to move from active to inactive state. This can occur for certain types of temporary interruptions (such as an incoming phone call or SMS message) or when the user quits the application and it begins the transition to the background state.
        // Use this method to pause ongoing tasks, disable timers, and invalidate graphics rendering callbacks. Games should use this method to pause the game.
    }

    func applicationDidEnterBackground(_ application: UIApplication) {
        // Use this method to release shared resources, save user data, invalidate timers, and store enough application state information to restore your application to its current state in case it is terminated later.
        // If your application supports background execution, this method is called instead of applicationWillTerminate: when the user quits.
    }

    func applicationWillEnterForeground(_ application: UIApplication) {
        // Called as part of the transition from the background to the active state; here you can undo many of the changes made on entering the background.
    }

    func applicationDidBecomeActive(_ application: UIApplication) {
        // Restart any tasks that were paused (or not yet started) while the application was inactive. If the application was previously in the background, optionally refresh the user interface.
    }

    func applicationWillTerminate(_ application: UIApplication) {
        // Called when the application is about to terminate. Save data if appropriate. See also applicationDidEnterBackground:.
    }

    func application(_ application: UIApplication,
                     configurationForConnecting connectingSceneSession: UISceneSession,
                     options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let config = UISceneConfiguration(name: "Default Configuration",
                                          sessionRole: connectingSceneSession.role)
        config.delegateClass = SceneDelegate.self
        return config
    }
}

// The app's own view controller: the stock Capacitor one plus our small local plugin.
class PfBridgeViewController: CAPBridgeViewController {
    private var pfObservers: [NSObjectProtocol] = []

    // A TestFlight (or Xcode) build tells the page so before it loads: window.PF_TESTFLIGHT = true. Paintiano passes it on to
    // Battle (tf=1), so Battle's TEST position shows only in TestFlight, never in the App Store build (see 05-main.jsx).
    // (Here and not in webViewConfiguration: Capacitor swaps in its own script controller after that one, before the web view is made.)
    override open func webView(with frame: CGRect, configuration: WKWebViewConfiguration) -> WKWebView {
        if PfBuild.isTest {
            configuration.userContentController.addUserScript(WKUserScript(source: "window.PF_TESTFLIGHT = true;", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        return super.webView(with: frame, configuration: configuration)
    }

    // A paintiano.app/play link (universal link, see paintiano.app/.well-known/apple-app-site-association) opens the same
    // address in the app: the page reads its painting, or its Spolu invitation, from the query, as on the web.
    override open func viewDidLoad() {
        super.viewDidLoad()
        if let q = PfLink.pending { PfLink.pending = nil; pfOpen(q) }
    }

    func pfOpen(_ q: String) {
        guard !q.isEmpty, let base = bridge?.config.serverURL ?? URL(string: "capacitor://localhost"),
              var c = URLComponents(url: base, resolvingAgainstBaseURL: false) else { return }
        c.path = "/"; c.percentEncodedQuery = q
        if let u = c.url { webView?.load(URLRequest(url: u)) }
    }

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(PfRefundPlugin())
        bridge?.registerPluginInstance(PfAudioInPlugin())
        bridge?.registerPluginInstance(PfMidiInPlugin())
        // The moment the app stops being the active one (the swipe home, the app switcher, the lock button) the page hears
        // "pfresign" and hushes its sound at once, instead of waiting for the later "hidden" while the last notes ring on;
        // active again ("pfactive"), it gives the sound back if it never left (see 05-main.jsx).
        let nc = NotificationCenter.default
        pfObservers.append(nc.addObserver(forName: UIApplication.willResignActiveNotification, object: nil, queue: .main) { [weak self] _ in
            self?.bridge?.triggerWindowJSEvent(eventName: "pfresign")
        })
        pfObservers.append(nc.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in
            self?.bridge?.triggerWindowJSEvent(eventName: "pfactive")
        })
    }

    deinit {
        pfObservers.forEach { NotificationCenter.default.removeObserver($0) }
    }
}

// A paintiano.app/play link → its query (the painting, the Spolu invitation); nil for any other address.
enum PfLink {
    static var pending: String?
    static func query(_ u: URL?) -> String? {
        guard let u = u, let h = u.host?.lowercased(), h == "paintiano.app" || h == "www.paintiano.app", u.path.hasPrefix("/play") else { return nil }
        return URLComponents(url: u, resolvingAgainstBaseURL: false)?.percentEncodedQuery ?? ""
    }
}

// Which build runs: Xcode (DEBUG) or TestFlight (its receipt is the sandbox one) = test; the App Store build = live.
enum PfBuild {
    static let isTest: Bool = {
        #if DEBUG
        return true
        #else
        return Bundle.main.appStoreReceiptURL?.lastPathComponent == "sandboxReceipt"
        #endif
    }()
}

// PfRefund.request({ transactionId }) opens Apple's refund request sheet for one purchase.
// Resolves { status: "requested" | "cancelled" | "unknown" }. Apple decides; the server hears of a refund from Apple.
@objc(PfRefundPlugin)
public class PfRefundPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PfRefundPlugin"
    public let jsName = "PfRefund"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise)
    ]

    @objc func request(_ call: CAPPluginCall) {
        let idText = call.getString("transactionId") ?? ""
        let productId = call.getString("productId") ?? ""
        Task { @MainActor in
            let active = UIApplication.shared.connectedScenes.first { $0.activationState == .foregroundActive } as? UIWindowScene
            guard let scene = self.bridge?.viewController?.view.window?.windowScene ?? active else {
                call.reject("no_scene")
                return
            }
            // The purchase itself, looked up among what this Apple ID holds (by id, else by product).
            var found: Transaction?
            for await result in Transaction.currentEntitlements {
                guard case .verified(let t) = result else { continue }
                if String(t.id) == idText { found = t; break }
                if !productId.isEmpty && t.productID == productId && found == nil { found = t }
            }
            do {
                let status: Transaction.RefundRequestStatus
                if let t = found {
                    status = try await t.beginRefundRequest(in: scene)
                } else if let id = UInt64(idText) {
                    status = try await Transaction.beginRefundRequest(for: id, in: scene)
                } else {
                    call.reject("no_transaction")
                    return
                }
                switch status {
                case .success: call.resolve(["status": "requested"])
                case .userCancelled: call.resolve(["status": "cancelled"])
                @unknown default: call.resolve(["status": "unknown"])
                }
            } catch {
                call.reject("refund: " + String(describing: error))
            }
        }
    }
}

// PfAudioIn: the sound of an adapter or a microphone on the phone's socket (a guitar's USB interface, a USB-C microphone, any make)
// straight to the page's Mic. The web view itself often stays on the built-in microphone (WebKit bug 211192).
//   available() → { ok }                 is such an input connected?
//   start()     → { ok, rate, name }     the page then gets window.__pfIn(base64) about 25 times a second: 16-bit mono samples
//   stop()
//   awake({ on })                        the screen does not go dark while the Mic listens
// The page hears "pfaudioroute" when something is plugged in or out. Nothing is recorded or sent anywhere.
@objc(PfAudioInPlugin)
public class PfAudioInPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PfAudioInPlugin"
    public let jsName = "PfAudioIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "available", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "awake", returnType: CAPPluginReturnPromise)
    ]
    private typealias Kept = (category: AVAudioSession.Category, mode: AVAudioSession.Mode, options: AVAudioSession.CategoryOptions)
    private var engine: AVAudioEngine?
    private var timer: Timer?
    private var kept: Kept?
    private var ask = 0   // each start and stop counts up: an older start still waiting for the permission then gives way

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(routeChanged(_:)), name: AVAudioSession.routeChangeNotification, object: nil)
    }
    deinit { NotificationCenter.default.removeObserver(self) }

    @objc private func routeChanged(_ n: Notification) {
        let raw = n.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt ?? 0
        let reason = AVAudioSession.RouteChangeReason(rawValue: raw)
        guard reason == .newDeviceAvailable || reason == .oldDeviceUnavailable else { return }
        DispatchQueue.main.async { [weak self] in self?.bridge?.triggerWindowJSEvent(eventName: "pfaudioroute") }
    }

    private static func isLine(_ p: AVAudioSessionPortDescription) -> Bool { p.portType == .usbAudio || p.portType == .lineIn }

    // The inputs are listed only while the session may record. The session is not made active for that, so nothing is heard of it.
    private func openCategory() throws {
        let s = AVAudioSession.sharedInstance()
        if kept == nil { kept = (s.category, s.mode, s.categoryOptions) }
        try s.setCategory(.playAndRecord, mode: .default, options: [.mixWithOthers, .defaultToSpeaker, .allowBluetoothA2DP])
    }
    private func giveBackCategory() {
        guard let k = kept else { return }
        kept = nil
        try? AVAudioSession.sharedInstance().setCategory(k.category, mode: k.mode, options: k.options)
    }
    private func close() {
        ask += 1
        timer?.invalidate(); timer = nil
        guard let e = engine else { giveBackCategory(); return }
        engine = nil
        e.stop()
        let s = AVAudioSession.sharedInstance()
        try? s.setPreferredInput(nil)
        try? s.setActive(false, options: .notifyOthersOnDeactivation)
        giveBackCategory()   // left in record mode, the app's own playing would be quieter
    }

    @objc func available(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let s = AVAudioSession.sharedInstance()
            if self.engine != nil { call.resolve(["ok": s.currentRoute.inputs.contains(where: Self.isLine)]); return }
            try? self.openCategory()
            let ok = s.availableInputs?.contains(where: Self.isLine) ?? false
            self.giveBackCategory()
            call.resolve(["ok": ok])
        }
    }

    @objc func awake(_ call: CAPPluginCall) {
        let on = call.getBool("on") ?? false
        DispatchQueue.main.async { UIApplication.shared.isIdleTimerDisabled = on; call.resolve() }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.close(); call.resolve() }
    }

    @objc func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.close()
            let mine = self.ask
            AVAudioSession.sharedInstance().requestRecordPermission { granted in
                DispatchQueue.main.async {
                    guard granted, mine == self.ask else { call.resolve(["ok": false]); return }
                    do {
                        guard let got = try self.open() else { self.close(); call.resolve(["ok": false]); return }
                        call.resolve(["ok": true, "rate": got.rate, "name": got.name])
                    } catch {
                        self.close()
                        call.resolve(["ok": false, "why": String(describing: error)])
                    }
                }
            }
        }
    }

    private func open() throws -> (rate: Double, name: String)? {
        let s = AVAudioSession.sharedInstance()
        try openCategory()
        guard let first = s.availableInputs?.first(where: Self.isLine) else { return nil }
        try s.setActive(true)
        let port = s.currentRoute.inputs.first(where: Self.isLine) ?? first   // two connected: the one the phone itself chose
        let e = AVAudioEngine()
        engine = e   // from here close() also lets the session go
        try s.setPreferredInput(port)
        // an interface may have the guitar on its second socket: take all its channels (up to 8), they are added together
        let most = min(s.maximumInputNumberOfChannels, 8)
        if most > 1 { try? s.setPreferredInputNumberOfChannels(most) }
        guard s.currentRoute.inputs.contains(where: Self.isLine) else { return nil }

        let input = e.inputNode
        let f = input.outputFormat(forBus: 0), hw = input.inputFormat(forBus: 0)
        guard f.sampleRate > 0, f.channelCount > 0, hw.sampleRate == f.sampleRate else { return nil }
        let step = max(1, Int((f.sampleRate / 48000).rounded(.down)))   // 96 and 192 kHz interfaces: brought down to about 48
        let ring = PfRing(step: step)
        let sink = AVAudioSinkNode { _, frames, list -> OSStatus in
            ring.write(list, Int(frames))
            return noErr
        }
        e.attach(sink)
        e.connect(input, to: sink, format: f)
        e.prepare()
        try e.start()
        let t = Timer(timeInterval: 0.04, repeats: true) { [weak self] _ in
            guard let self = self, self.engine === e else { return }
            let d = ring.take()
            guard !d.isEmpty else { return }
            self.bridge?.webView?.evaluateJavaScript("window.__pfIn&&window.__pfIn('" + d.base64EncodedString() + "')", completionHandler: nil)
        }
        RunLoop.main.add(t, forMode: .common)
        timer = t
        return (f.sampleRate / Double(step), port.portName)
    }
}

// The samples between the sound's own thread (writes) and the main one (takes them). Memory is set aside once; the lock is held for a copy only.
private final class PfRing {
    private let size = 16384
    private let mem: UnsafeMutablePointer<Int16>
    private let lock: UnsafeMutablePointer<os_unfair_lock>
    private let step: Int
    private var count = 0, sum: Float = 0, n = 0
    init(step: Int) {
        self.step = step
        mem = .allocate(capacity: size); mem.initialize(repeating: 0, count: size)
        lock = .allocate(capacity: 1); lock.initialize(to: os_unfair_lock())
    }
    deinit { mem.deallocate(); lock.deallocate() }

    func write(_ list: UnsafePointer<AudioBufferList>, _ frames: Int) {
        let bufs = UnsafeMutableAudioBufferListPointer(UnsafeMutablePointer(mutating: list))
        os_unfair_lock_lock(lock)
        for i in 0..<frames {
            for b in bufs {   // one buffer per channel, or all channels in one buffer
                guard let p = b.mData?.assumingMemoryBound(to: Float.self) else { continue }
                let ch = max(1, Int(b.mNumberChannels))
                guard (i + 1) * ch * MemoryLayout<Float>.size <= Int(b.mDataByteSize) else { continue }
                for c in 0..<ch { sum += p[i * ch + c] }
            }
            n += 1
            if n == step {
                let v = sum / Float(step)
                if count < size { mem[count] = Int16(max(-1, min(1, v.isFinite ? v : 0)) * 32767); count += 1 }
                sum = 0; n = 0
            }
        }
        os_unfair_lock_unlock(lock)
    }

    func take() -> Data {
        os_unfair_lock_lock(lock)
        let d = Data(bytes: mem, count: count * MemoryLayout<Int16>.size)
        count = 0
        os_unfair_lock_unlock(lock)
        return d
    }
}

// PfMidiIn: the keys of a MIDI keyboard (a digital piano by USB, or Bluetooth once it is paired) for the page's Mic.
// start(): the page gets window.__pfMidi([bytes…]) as they are played, and window.__pfMidi([]) when no instrument is left. stop().
@objc(PfMidiInPlugin)
public class PfMidiInPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PfMidiInPlugin"
    public let jsName = "PfMidiIn"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise)
    ]
    private var client = MIDIClientRef()
    private var port = MIDIPortRef()
    private var on = false
    private var linked = Set<MIDIEndpointRef>()

    @objc func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.client == 0 {
                MIDIClientCreateWithBlock("Paintiano" as CFString, &self.client) { [weak self] note in
                    guard note.pointee.messageID == .msgSetupChanged else { return }
                    DispatchQueue.main.async { self?.link() }   // plugged in or out
                }
            }
            if self.port == 0 && self.client != 0 {
                MIDIInputPortCreateWithBlock(self.client, "Keys" as CFString, &self.port) { [weak self] list, _ in
                    var bytes: [UInt8] = []
                    for p in list.unsafeSequence() {
                        let n = Int(p.pointee.length)
                        let at = UnsafeRawPointer(p).advanced(by: MemoryLayout<MIDIPacket>.offset(of: \MIDIPacket.data)!)
                        bytes.append(contentsOf: UnsafeRawBufferPointer(start: at, count: n))
                    }
                    guard bytes.contains(where: { $0 < 0xF8 }) else { return }   // only the clock: not worth a call
                    DispatchQueue.main.async { self?.send(bytes) }
                }
            }
            self.on = true
            self.link()
            call.resolve(["ok": self.port != 0, "count": self.linked.count])
        }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.on = false
            for s in self.linked { MIDIPortDisconnectSource(self.port, s) }
            self.linked.removeAll()
            call.resolve()
        }
    }

    // every instrument that is there now; the ones that are gone are let go
    private func link() {
        guard on, port != 0 else { return }
        var now = Set<MIDIEndpointRef>()
        for i in 0..<MIDIGetNumberOfSources() { let s = MIDIGetSource(i); if s != 0 { now.insert(s) } }
        for s in linked.subtracting(now) { MIDIPortDisconnectSource(port, s) }
        for s in now.subtracting(linked) { MIDIPortConnectSource(port, s, nil) }
        let fewer = !linked.subtracting(now).isEmpty
        linked = now
        if fewer { send([]) }
    }

    private func send(_ bytes: [UInt8]) {
        guard on else { return }
        bridge?.webView?.evaluateJavaScript("window.__pfMidi&&window.__pfMidi([" + bytes.map { String($0) }.joined(separator: ",") + "])", completionHandler: nil)
    }
}
