import AppKit
import WebKit

// Mount the same offline desktop as the HTML distribution. Only the main
// document may propose a file export. All writes require a native Save panel.
@MainActor
final class Desktop: NSObject, NSApplicationDelegate, WKUIDelegate, WKNavigationDelegate, WKScriptMessageHandler, WKDownloadDelegate {
    let home = Bundle.main.url(forResource: "Cove", withExtension: "html")!
    let testing = CommandLine.arguments.contains("--smoke")
    var window: CoveWindow!
    var view: WKWebView!
    var browser: BrowserHost!

    func applicationDidFinishLaunching(_ note: Notification) {
        let config = WKWebViewConfiguration()
        if testing { config.websiteDataStore = .nonPersistent() }
        config.userContentController.add(self, name: "cove")
        view = WKWebView(frame: .zero, configuration: config)
        browser = BrowserHost(desktop: view)
        view.navigationDelegate = self
        view.uiDelegate = self
        view.allowsBackForwardNavigationGestures = false
        let screen = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1380, height: 910)
        let size = NSSize(width: min(1480, screen.width - 60), height: min(980, screen.height - 78))
        window = CoveWindow(contentRect: NSRect(origin: .zero, size: size),
                          styleMask: [.titled, .resizable, .closable, .miniaturizable],
                          backing: .buffered, defer: false)
        window.sites = browser
        window.title = "Cove"
        window.isReleasedWhenClosed = false
        window.contentMinSize = NSSize(width: 720, height: 515)
        window.contentView = view
        window.collectionBehavior = .fullScreenPrimary
        window.center()
        installMenus()
        if testing {
            DispatchQueue.main.asyncAfter(deadline: .now() + 20) { print("Timeout at startup"); exit(1) }
        } else {
            window.setFrameAutosaveName("Cove Desktop")
            window.makeKeyAndOrderFront(nil)
            NSApp.activate(ignoringOtherApps: true)
        }
        view.loadFileURL(home, allowingReadAccessTo: home)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
    func installMenus() {
        let main = NSMenu()
        NSApp.mainMenu = main
        func menu(_ title: String) -> NSMenu {
            let item = NSMenuItem()
            main.addItem(item)
            let m = NSMenu(title: title)
            item.submenu = m
            return m
        }
        func command(_ m: NSMenu, _ title: String, _ key: String, _ value: String) {
            let i = m.addItem(withTitle:title, action:#selector(invoke(_:)), keyEquivalent:key)
            i.target = self
            i.representedObject = value
        }
        let app = menu("Cove")
        command(app, "About Cove", "", "about")
        command(app, "Desktop Settings…", ",", "launch:settings")
        app.addItem(.separator())
        app.addItem(withTitle:"Hide Cove", action:#selector(NSApplication.hide(_:)), keyEquivalent:"h")
        app.addItem(withTitle:"Quit Cove", action:#selector(NSApplication.terminate(_:)), keyEquivalent:"q")
        let file = menu("File")
        command(file, "Open or Import…", "o", "import")
        command(file, "New", "n", "newFile")
        command(file, "New Window", "N", "newWindow")
        command(app, "App Store…", "", "launch:store")
        command(file, "New Document", "", "newOffice:writer")
        command(file, "New Spreadsheet", "", "newOffice:sheets")
        command(file, "New Note", "", "newnote")
        command(file, "Save or Export", "s", "exportActive")
        command(file, "Browse Versions…", "", "versions")
        command(file, "Storage and Backups…", "", "pref:storage")
        file.addItem(.separator())
        command(file, "Close Tab or Active App", "w", "closeCurrent")
        file.addItem(withTitle:"Close Desktop", action:#selector(NSWindow.performClose(_:)), keyEquivalent:"W")
        let edit = menu("Edit")
        edit.addItem(withTitle:"Undo", action:Selector(("undo:")), keyEquivalent:"z")
        edit.addItem(withTitle:"Redo", action:Selector(("redo:")), keyEquivalent:"Z")
        edit.addItem(.separator())
        edit.addItem(withTitle:"Cut", action:#selector(NSText.cut(_:)), keyEquivalent:"x")
        edit.addItem(withTitle:"Copy", action:#selector(NSText.copy(_:)), keyEquivalent:"c")
        edit.addItem(withTitle:"Paste", action:#selector(NSText.paste(_:)), keyEquivalent:"v")
        edit.addItem(withTitle:"Select All", action:#selector(NSText.selectAll(_:)), keyEquivalent:"a")
        let code = menu("Code")
        command(code, "Open Code", "", "launch:code")
        command(code, "Quick Open…", "p", "sourcePicker")
        command(code, "Run or Check", "", "codeRun")
        command(code, "Find and Replace", "", "codeFind")
        command(code, "Toggle Sidebar", "", "codeSide")
        command(code, "Toggle Terminal", "j", "codePanel")
        let browse = menu("Browser")
        command(browse, "New Tab", "t", "newTab")
        command(browse, "Open Location…", "l", "location")
        command(browse, "Close Tab", "", "webClose")
        command(browse, "Back", "[", "webBack")
        command(browse, "Forward", "]", "webForward")
        command(browse, "Reload", "r", "webReload")
        command(browse, "Bookmarks and History", "", "webLibrary")
        let desktop = menu("Desktop")
        command(desktop, "All Windows", "e", "overview")
        command(desktop, "Switch Apps…", "", "switcher")
        command(desktop, "Search…", "k", "spot")
        command(desktop, "Show or Restore Desktop", "d", "show")
        command(desktop, "Minimize Active App", "m", "mini")
        command(desktop, "Zoom Active App", "", "zoom")
        command(desktop, "Move & Resize…", "", "layouts")
        command(desktop, "Move Tab to New Window", "", "detach")
        command(desktop, "Save Window Layout…", "", "saveLayout")
        command(desktop, "Window Layouts…", "L", "layoutLibrary")
        command(desktop, "Keyboard Shortcuts…", "", "keyGuide")
        desktop.addItem(.separator())
        let full = desktop.addItem(withTitle:"Toggle Full Screen",action:#selector(NSWindow.toggleFullScreen(_:)),keyEquivalent:"f")
        full.keyEquivalentModifierMask = [.control,.command]
    }

    @objc func invoke(_ item: NSMenuItem) {
        guard let key = item.representedObject as? String else { return }
        _ = window.makeFirstResponder(view)
        view.evaluateJavaScript("window.coveCommand('\(key)')")
    }

    func webView(_ v: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = action.request.url else { decisionHandler(.cancel); return }
        if action.shouldPerformDownload && ["blob", "data"].contains(url.scheme) {
            decisionHandler(.download)
            return
        }
        let subframe = action.targetFrame?.isMainFrame == false && ["about:srcdoc","about:blank"].contains(url.absoluteString)
        decisionHandler(subframe || url.standardizedFileURL == home.standardizedFileURL ? .allow : .cancel)
    }
    func webView(_ v: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) {
        download.delegate = self
    }
    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String,
                  completionHandler: @escaping (URL?) -> Void) {
        let save = NSSavePanel()
        save.nameFieldStringValue = (suggestedFilename as NSString).lastPathComponent
        save.beginSheetModal(for: window) { completionHandler($0 == .OK ? save.url : nil) }
    }
    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        if (error as NSError).code != NSURLErrorCancelled { NSAlert(error:error).beginSheetModal(for:window) }
    }
    func webView(_ v: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.beginSheetModal(for:window) { completionHandler($0 == .OK ? panel.urls : nil) }
    }
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        if m.frameInfo.isMainFrame, m.webView === view, let msg = m.body as? [String: Any], msg["browser"] != nil {
            browser.handle(msg)
            return
        }
        if testing, m.frameInfo.isMainFrame, let result = m.body as? String {
            if result == "Site loaded" { browser.checkWebsite(); return }
            print(result)
            exit(result.hasPrefix("Passed") ? 0 : 1)
        }
        if !testing, m.frameInfo.isMainFrame, (m.body as? [String:Bool])?["full"] == true {
            window.toggleFullScreen(nil)
            return
        }
        guard !testing, m.frameInfo.isMainFrame, m.name == "cove",
              let b = m.body as? [String: Any], let name = b["name"] as? String, !name.contains("/"),
              let source = b["data"] as? String, let png = b["png"] as? Bool else { return }
        let prefix = "data:image/png;base64,"
        guard let data = png ? (source.hasPrefix(prefix) ? Data(base64Encoded: String(source.dropFirst(prefix.count))) : nil) : source.data(using: .utf8) else { return }
        let save = NSSavePanel()
        save.nameFieldStringValue = name
        save.beginSheetModal(for:window) { response in
            guard response == .OK, let target = save.url else { return }
            do { try data.write(to: target, options: .atomic) }
            catch { NSAlert(error:error).beginSheetModal(for:self.window) }
        }
    }

    func webView(_ v: WKWebView, didFinish navigation: WKNavigation!) {
        guard testing else { return }
        if CommandLine.arguments.contains("--live-browser") {
            v.evaluateJavaScript("""
              window.coveCommand('launch:browser')
              const field = document.querySelector('#webURL')
              field.value = 'blood-lang.org'
              field.form.requestSubmit()
              const poll = setInterval(() => {
                if (!document.querySelector('.webTab span')?.textContent.startsWith('Blood')
                    || document.querySelector('[data-do=webReload]').title !== 'Reload') return
                clearInterval(poll)
                window.coveCommand('newWindow:browser')
                window.coveCommand('pair:browser')
                setTimeout(() => window.webkit.messageHandlers.cove.postMessage('Site loaded'), 700)
              }, 100)
            """, completionHandler: nil)
            return
        }
        let check = """
        (() => {
          const run = window.coveCommand
          const $ = selector => document.querySelector(selector)
          const report = value => window.webkit.messageHandlers.cove.postMessage(value)
          run('launch:browser')
          run('webNew')
          if (document.querySelectorAll('.webTab').length !== 2) throw new Error('Tab creation')
          run('close')
          run('launch:browser')
          if (document.querySelectorAll('.webTab').length !== 2) throw new Error('Tab restore')
          run('detach')
          if (!$('#win-browser_2 .webTab') || document.querySelectorAll('#win-browser .webTab').length !== 1) throw new Error('Tab move')
          run('detach::browser')
          if ($('#win-browser_2') || document.querySelectorAll('#win-browser .webTab').length !== 2) throw new Error('Tab merge')
          run('close')
          run('launch:notes')
          run('versions')
          if (!$('#dialog.versions .timeline')) throw new Error('Versions')
          $('#dialog').close()
          run('saveLayout')
          $('#dialog form').requestSubmit()
          run('layoutLibrary')
          if (!$('#dialog .layoutCards section')) throw new Error('Window layout')
          $('#dialog').close()
          run('launch:calc')
          for (const key of ['7','×','6','=']) run('key:'+key)
          run('launch:finch')
          run('launch:writer')
          run('launch:sheets')
          run('launch:python')
          run('overview')
          if (document.body.dataset.ready !== 'yes' || !$('#noteText') || !$('#paper')
              || $('#result').textContent !== '42' || !$('#pages canvas')
              || $('[data-cell=D6]').textContent !== '5800'
              || document.querySelectorAll('#overview .preview').length !== 7) throw new Error('Desktop test failed')
          run('overview')
          run('runPy')
          run('launch:code')
          if (!$('#win-code .cm-editor')) throw new Error('Editor mount')
          run('codeRun')
          run('launch:store')
          run('install:convert')
          run('launch:convert')
          if (!$('.unitPad output').textContent.startsWith('0.621')) throw new Error('App Store install')
          run('launch:terminal')
          run('newWindow')
          if (!$('#terminal_2-shellInput')) throw new Error('Second terminal')
          run('pref:sound')
          if (!$('[data-p=volume]')) throw new Error('Missing volume')
          run('launch:contacts')
          run('launch:photos')
          run('launch:monitor')
          run('launch:stickies')
          if (!$('#win-contacts .directory') || !$('.gallery') || !$('.processes') ||
              !$('#win-stickies')) throw new Error('Utility apps')
          const probe=setInterval(()=>{
            if ($('#pyOutput').textContent === 'Running…' ||
                !$('#code-termLog').textContent.includes('step,sine,cosine'))return
            clearInterval(probe)
            report($('#pyPlot svg') ? 'Passed Mac desktop, versions, layouts, tab detachment, session restore, Code execution, App Store, multi-window Terminal, sound controls, utilities, overview, Finch, Writer, formulas and Python charts' : 'Python failed: '+$('#pyOutput').textContent.slice(0,300))
          },100)
        })()
        """
        v.evaluateJavaScript(check) { _, error in
            if let error { print("Startup failed", error); exit(1) }
        }
    }
}
@main struct Launch {
    @MainActor static func main() {
        let app = NSApplication.shared
        let desktop = Desktop()
        app.delegate = desktop
        app.setActivationPolicy(desktop.testing ? .accessory : .regular)
        withExtendedLifetime(desktop) { app.run() }
    }
}
