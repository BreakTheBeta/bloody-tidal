import Cocoa
import WebKit

// Only the bundled view has a message handler. TIDAL runs in a separate view.
@MainActor
final class Player: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKUIDelegate, WKNavigationDelegate {
    let resources = Bundle.main.resourceURL!
    var home: WKWebView!
    let tidal = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
    var library: NSWindow!
    var service: NSWindow!
    func window(_ title: String, _ content: WKWebView) -> NSWindow {
        let w = NSWindow(contentRect: NSRect(x: 0,y: 0,width: 1280,height: 820),
                         styleMask: [.titled,.closable,.resizable,.miniaturizable], backing: .buffered, defer: false)
        w.isReleasedWhenClosed = false
        w.title = title
        w.minSize = NSSize(width: 800, height: 550)
        w.contentView = content
        w.center()
        return w
    }
    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.preferences.isElementFullscreenEnabled = true
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "tidal")
        home = WKWebView(frame: .zero, configuration: config)
        home.uiDelegate = self
        home.navigationDelegate = self
        library = window("Bloody TIDAL",home)
        service = window("TIDAL",tidal)
        let menu = NSMenu()
        let appMenu = NSMenu()
        menu.addItem(withTitle: "Bloody TIDAL",action:nil,keyEquivalent:"").submenu = appMenu
        appMenu.addItem(withTitle: "Show library",action:#selector(showLibrary),keyEquivalent:"1").target = self
        appMenu.addItem(withTitle: "Quit Bloody TIDAL",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let edit = NSMenu()
        menu.addItem(withTitle: "Edit",action:nil,keyEquivalent:"").submenu = edit
        for (title,key) in [("Cut","x"),("Copy","c"),("Paste","v"),("Select All","a")] {
            edit.addItem(withTitle:title,action:NSSelectorFromString(key == "a" ? "selectAll:" : title.lowercased()+":"),keyEquivalent:key)
        }
        NSApp.mainMenu = menu
        home.loadFileURL(resources.appendingPathComponent("index.html"), allowingReadAccessTo:resources)
        showLibrary()
        NSApp.activate(ignoringOtherApps:true)
    }
    @objc func showLibrary() { library.makeKeyAndOrderFront(nil) }
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        showLibrary()
        return true
    }
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
    }
    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame, message.webView === home,
              let value = message.body as? String else { replyHandler(nil,"Invalid request"); return }
        if let url = URL(string:value), url.scheme == "https", url.host == "listen.tidal.com" {
            if tidal.url == nil || url.path != "/" { tidal.load(URLRequest(url:url)) }
            service.makeKeyAndOrderFront(nil)
            home.evaluateJavaScript("window.dispatchEvent(new Event('tidal-open'))")
            replyHandler(true,nil)
            return
        }
        guard tidal.url?.host == "listen.tidal.com",
              let script = try? String(contentsOf:resources.appendingPathComponent("remote.js"),encoding:.utf8)
        else { replyHandler(["error":"Open TIDAL and sign in first."],nil); return }
        tidal.callAsyncJavaScript(script + "\nreturn new Promise(resolve=>playerCommand(command,resolve))",
            arguments:["command":value], in:nil, in:.defaultClient) { result in
            switch result {
            case .success(let data): replyHandler(data,nil)
            case .failure(let error): replyHandler(nil,error.localizedDescription)
            }
        }
    }
    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let panel = NSOpenPanel()
        panel.allowsMultipleSelection = parameters.allowsMultipleSelection
        panel.canChooseDirectories = parameters.allowsDirectories
        panel.canChooseFiles = !parameters.allowsDirectories
        panel.beginSheetModal(for:library) { result in completionHandler(result == .OK ? panel.urls : nil) }
    }
    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String,
                 defaultText: String?, initiatedByFrame frame: WKFrameInfo,
                 completionHandler: @escaping (String?) -> Void) {
        let alert = NSAlert()
        alert.messageText = prompt
        let field = NSTextField(frame:NSRect(x:0,y:0,width:280,height:24))
        alert.accessoryView = field
        alert.addButton(withTitle:"Create")
        alert.addButton(withTitle:"Cancel")
        alert.beginSheetModal(for:library) { result in completionHandler(result == .alertFirstButtonReturn ? field.stringValue : nil) }
    }
}
let app = NSApplication.shared
let delegate = Player()
app.setActivationPolicy(.regular)
app.delegate = delegate
app.run()
