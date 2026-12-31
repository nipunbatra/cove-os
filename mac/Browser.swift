import AppKit
import WebKit

/// Only the trusted desktop calls handle. Web content uses a different
/// configuration, an ephemeral cookie store and no script message handlers.
@MainActor
final class BrowserHost: NSObject, WKNavigationDelegate, WKUIDelegate {
    private unowned let desktop: WKWebView
    private let store = WKWebsiteDataStore.nonPersistent()
    private var tabs: [Int: WKWebView] = [:]
    private var observations: [Int: [NSKeyValueObservation]] = [:]
    private var visible: Int?

    init(desktop: WKWebView) {
        self.desktop = desktop
    }

    private func allowed(_ url: URL?) -> Bool {
        guard let url, url.scheme?.lowercased() == "https", url.host != nil,
              url.user == nil, url.password == nil else { return false }
        return true
    }

    func handle(_ message: [String: Any]) {
        guard let action = message["browser"] as? String else { return }
        if action == "hide" {
            if let id = visible { tabs[id]?.isHidden = true }
            visible = nil
            return
        }
        guard let id = message["id"] as? Int else { return }
        if action == "open" || action == "external" {
            guard let address = message["url"] as? String, let url = URL(string: address),
                  allowed(url) else { return }
            if action == "external" { NSWorkspace.shared.open(url); return }
            let config = WKWebViewConfiguration()
            config.websiteDataStore = store
            let web = WKWebView(frame: .zero, configuration: config)
            web.navigationDelegate = self
            web.uiDelegate = self
            web.allowsBackForwardNavigationGestures = true
            tabs[id] = web
            web.isHidden = true
            desktop.addSubview(web)
            observations[id] = [
                web.observe(\.url, options: [.new]) { [weak self] v, _ in MainActor.assumeIsolated { self?.update(v) } },
                web.observe(\.title, options: [.new]) { [weak self] v, _ in MainActor.assumeIsolated { self?.update(v) } },
                web.observe(\.isLoading, options: [.new]) { [weak self] v, _ in MainActor.assumeIsolated { self?.update(v) } }
            ]
            web.load(URLRequest(url: url))
            return
        }
        guard let web = tabs[id] else { return }
        switch action {
        case "show":
            guard let x = message["x"] as? Double, let y = message["y"] as? Double,
                  let w = message["width"] as? Double, let h = message["height"] as? Double else { return }
            if let previous = visible, id != previous { tabs[previous]?.isHidden = true }
            visible = id
            let top = desktop.isFlipped ? y : desktop.bounds.height - y - h
            web.frame = NSRect(x: x, y: top, width: w, height: h).integral.intersection(desktop.bounds)
            web.isHidden = false
        case "close":
            if visible == id { visible = nil }
            observations[id] = nil
            tabs[id] = nil
            web.stopLoading()
            web.removeFromSuperview()
        case "back": web.goBack()
        case "forward": web.goForward()
        case "reload": web.reload()
        case "stop": web.stopLoading()
        default: break
        }
    }

    private func update(_ web: WKWebView, extra: [String: Any] = [:]) {
        guard let id = tabs.first(where: { $0.value === web })?.key else { return }
        var state: [String: Any] = [
            "id": id, "url": web.url?.absoluteString ?? "", "title": web.title ?? "",
            "loading": web.isLoading, "back": web.canGoBack, "forward": web.canGoForward
        ]
        state.merge(extra) { _, new in new }
        desktop.callAsyncJavaScript("window.coveBrowserEvent?.(state)", arguments: ["state": state],
                                   in: nil, in: .page, completionHandler: nil)
    }

    func webView(_ v: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        if action.targetFrame?.isMainFrame == false, ["about","blob","data"].contains(url?.scheme) {
            decisionHandler(.allow)
            return
        }
        guard allowed(url) else {
            decisionHandler(.cancel)
            if action.targetFrame?.isMainFrame == true && action.navigationType == .linkActivated {
                update(v, extra: ["error": "Cove Browser opens HTTPS pages only."])
            }
            return
        }
        if action.targetFrame == nil {
            if action.navigationType == .linkActivated, let url {
                update(v, extra: ["newTab": url.absoluteString])
            }
            decisionHandler(.cancel)
        } else { decisionHandler(.allow) }
    }

    func webView(_ v: WKWebView, didFinish navigation: WKNavigation!) {
        update(v)
    }
    func webView(_ v: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        if (error as NSError).code != NSURLErrorCancelled {
            update(v, extra: ["error": error.localizedDescription])
        }
    }
    func webView(_ v: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        webView(v, didFail: navigation, withError: error)
    }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        update(webView, extra: ["error": "The page stopped responding. Try reloading it."])
    }

    func checkWebsite() {
        guard let id = visible, let web = tabs[id], !web.isHidden, web.bounds.width > 300 else {
            print("No visible website", visible ?? -1, tabs.count, desktop.bounds, tabs.values.first?.frame ?? .zero); exit(1)
        }
        web.evaluateJavaScript("""
          document.title.startsWith('Blood') && document.body.innerText.length > 100
          && !window.webkit?.messageHandlers?.cove
        """) { result, error in
            if (result as? Bool) == true { print("Passed live HTTPS page and remote bridge isolation"); exit(0) }
            print("Browser check failed", error?.localizedDescription ?? ""); exit(1)
        }
    }
}
