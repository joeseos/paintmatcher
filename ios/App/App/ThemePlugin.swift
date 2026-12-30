import UIKit
import Capacitor

/// Gives the app the theme chosen on the settings page (see src/lib/native.js).
@objc(ThemePlugin)
class ThemePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "ThemePlugin"
    let jsName = "Theme"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)
    ]

    @objc func set(_ call: CAPPluginCall) {
        // Remembered, so that the app opens with it, before the page is there.
        UserDefaults.standard.set(call.getString("theme"), forKey: "theme")
        DispatchQueue.main.async {
            Self.apply(to: self.bridge?.viewController?.view.window)
            call.resolve()
        }
    }

    static func apply(to window: UIWindow?) {
<<<<<<< HEAD
        switch UserDefaults.standard.string(forKey: "theme") {
        case "light": window?.overrideUserInterfaceStyle = .light
        case "dark": window?.overrideUserInterfaceStyle = .dark
        default: window?.overrideUserInterfaceStyle = .unspecified
=======
        window?.overrideUserInterfaceStyle = switch UserDefaults.standard.string(forKey: "theme") {
        case "light": .light
        case "dark": .dark
        default: .unspecified
>>>>>>> fix/theme-review
        }
    }
}
