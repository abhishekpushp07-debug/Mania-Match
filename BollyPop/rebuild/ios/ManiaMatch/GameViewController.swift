import UIKit
import WebKit

final class GameViewController: UIViewController, WKNavigationDelegate {
    private let background = UIColor(named: "GameBackground") ?? .white

    override var preferredStatusBarStyle: UIStatusBarStyle { .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = background
        guard let asset = Bundle.main.url(forResource: "Mania-Match", withExtension: "html"),
              let html = try? Data(contentsOf: asset) else {
            showUnavailable()
            return
        }

        let storage = GameStorage()
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .nonPersistent()
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false
        configuration.userContentController.add(storage, name: GameStorage.messageName)
        configuration.userContentController.addUserScript(storage.initialScript)
        configuration.setURLSchemeHandler(OfflineGame(html: html), forURLScheme: OfflineGame.scheme)

        let game = WKWebView(frame: .zero, configuration: configuration)
        game.navigationDelegate = self
        game.allowsLinkPreview = false
        game.isOpaque = false
        game.backgroundColor = background
        game.scrollView.backgroundColor = background
        game.scrollView.contentInsetAdjustmentBehavior = .never
        game.scrollView.bounces = false
        place(game)
        game.load(URLRequest(url: OfflineGame.url))
    }

    func webView(
        _ webView: WKWebView,
        decidePolicyFor action: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        if action.targetFrame?.isMainFrame == true,
           let target = action.request.url, target.fragment == "friends",
           target.path == "/", target.query == nil, target.user == nil,
           target.host != nil, ["https", "http"].contains(target.scheme ?? "") {
            decisionHandler(.cancel)
            UIApplication.shared.open(target)
            return
        }
        let localGame = action.targetFrame?.isMainFrame == true && action.request.url == OfflineGame.url
        decisionHandler(localGame && !action.shouldPerformDownload ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        webView.removeFromSuperview()
        showUnavailable()
    }

    private func place(_ content: UIView) {
        view.addSubview(content)
        content.translatesAutoresizingMaskIntoConstraints = false
        let area = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            content.leadingAnchor.constraint(equalTo: area.leadingAnchor),
            content.trailingAnchor.constraint(equalTo: area.trailingAnchor),
            content.topAnchor.constraint(equalTo: area.topAnchor),
            content.bottomAnchor.constraint(equalTo: area.bottomAnchor),
        ])
    }

    private func showUnavailable() {
        let label = UILabel()
        label.text = "The game couldn’t load. Reopen BollyPop to try again."
        label.textColor = .black
        label.textAlignment = .center
        label.numberOfLines = 0
        label.font = .preferredFont(forTextStyle: .body)
        label.adjustsFontForContentSizeCategory = true
        place(label)
    }
}

private final class OfflineGame: NSObject, WKURLSchemeHandler {
    static let scheme = "mania-match"
    static let url = URL(string: "mania-match://offline/index.html")!
    private let html: Data

    init(html: Data) {
        self.html = html
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url, url == Self.url else {
            urlSchemeTask.didFailWithError(URLError(.resourceUnavailable))
            return
        }
        urlSchemeTask.didReceive(URLResponse(
            url: url,
            mimeType: "text/html",
            expectedContentLength: html.count,
            textEncodingName: "UTF-8"
        ))
        urlSchemeTask.didReceive(html)
        urlSchemeTask.didFinish()
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {}
}
