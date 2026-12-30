import UIKit
import Capacitor

class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        // opened by a paintiano.app/play link (a painting, a Spolu invitation): the app starts right on it
        if let ua = connectionOptions.userActivities.first(where: { $0.activityType == NSUserActivityTypeBrowsingWeb }) {
            PfLink.pending = PfLink.query(ua.webpageURL)
        }

        window = UIWindow(windowScene: windowScene)
        // our subclass: the stock controller plus the local PfRefund plugin (see AppDelegate.swift)
        window?.rootViewController = PfBridgeViewController()
        window?.makeKeyAndVisible()

        SceneDelegateProxy.shared.scene(scene, willConnectTo: session, options: connectionOptions)
    }

    func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
        SceneDelegateProxy.shared.scene(scene, openURLContexts: URLContexts)
    }

    func scene(_ scene: UIScene, continue userActivity: NSUserActivity) {
        // a paintiano.app/play link while the app is already running: it opens there
        if userActivity.activityType == NSUserActivityTypeBrowsingWeb, let q = PfLink.query(userActivity.webpageURL) {
            (window?.rootViewController as? PfBridgeViewController)?.pfOpen(q)
        }
        SceneDelegateProxy.shared.scene(scene, continue: userActivity)
    }
}
