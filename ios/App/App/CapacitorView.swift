import SwiftUI
import Capacitor

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        ViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

class ViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ThemePlugin())
        // Until the page is there. By itself it would be white or black.
        webView?.backgroundColor = UIColor(named: "Background")
        webView?.scrollView.backgroundColor = UIColor(named: "Background")
    }

    override func viewIsAppearing(_ animated: Bool) {
        super.viewIsAppearing(animated)
        ThemePlugin.apply(to: view.window)
    }
}
