import UIKit
import WebKit

/// Shows the game, which is bundled in the app. Nothing is loaded from the internet.
final class Game: UIViewController, WKNavigationDelegate, WKScriptMessageHandler, WKURLSchemeHandler {
  private static let home = URL(string: "lowtide://game/index.html")!
  private static let types = ["html": "text/html", "js": "text/javascript", "woff2": "font/woff2"]
  private let store = UserDefaults.standard
  private let buzzer = Buzzer()
  private var web: WKWebView!

  override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

  override func loadView() {
    let c = WKWebViewConfiguration()
    c.setURLSchemeHandler(self, forURLScheme: "lowtide")
    c.mediaTypesRequiringUserActionForPlayback = []
    c.preferences.isTextInteractionEnabled = false
    for name in ["save", "buzz"] { c.userContentController.add(self, name: name) }
    web = WKWebView(frame: .zero, configuration: c)
    web.navigationDelegate = self
    web.isOpaque = false
    web.backgroundColor = UIColor(named: "Base")
    web.scrollView.backgroundColor = web.backgroundColor
    web.scrollView.contentInsetAdjustmentBehavior = .never
    web.scrollView.isScrollEnabled = false
    web.allowsLinkPreview = false
    #if DEBUG
    web.isInspectable = true
    #endif
    view = web
    web.load(URLRequest(url: Self.home))
  }

  /// A call or Siri interrupts the page's sound, and WebKit does not always start it again.
  func wakeSound() {
    web?.evaluateJavaScript("{const s=window.LTG?.snd;if(s?.on&&s.x&&s.x.state!=='running')s.x.resume()}")
  }

  // MARK: the game's files

  func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
    let url = task.request.url!, name = url.lastPathComponent
    var data: Data?
    if url.host == Self.home.host, Self.types[url.pathExtension] != nil, let www = Bundle.main.resourceURL?.appendingPathComponent("www") {
      data = try? Data(contentsOf: www.appendingPathComponent(name))
    }
    if name == "app.js", let js = data.map({ String(decoding: $0, as: UTF8.self) }) { data = Data(fill(js).utf8) }
    let head = ["Content-Type": (Self.types[url.pathExtension] ?? "text/plain") + "; charset=utf-8", "Cache-Control": "no-store"]
    task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: head)!)
    task.didReceive(data ?? Data())
    task.didFinish()
  }

  func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}

  private func fill(_ js: String) -> String {
    let save = store.string(forKey: "save") ?? "{}"
    let quoted = (try? JSONEncoder().encode(save)).map { String(decoding: $0, as: UTF8.self) } ?? "\"{}\""
    let text = Int(100 * min(1.15, max(1, UIFontMetrics.default.scaledValue(for: 100) / 100)))
    return js.replacingOccurrences(of: "= SAVE;", with: "= \(quoted);").replacingOccurrences(of: "= TEXT ", with: "= \(text) ")
  }

  // MARK: what the page asks of the phone

  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
    guard let text = m.body as? String else { return }
    if m.name == "save" { store.set(text, forKey: "save") } else { buzzer.play(text) }
  }

  func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
    decisionHandler(action.request.url?.scheme == Self.home.scheme ? .allow : .cancel)
  }

  /// iOS may stop the page's process to free memory. The game in progress is saved, so open it again.
  func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { webView.load(URLRequest(url: Self.home)) }
}
