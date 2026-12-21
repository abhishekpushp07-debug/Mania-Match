import Foundation
import WebKit

final class GameStorage: NSObject, WKScriptMessageHandler {
    static let messageName = "saveGameStorage"
    private let file = URL.applicationSupportDirectory.appending(path: "ManiaMatchProgress.json")

    var initialScript: WKUserScript {
        let saved = (try? Data(contentsOf: file)) ?? Data("{}".utf8)
        // A local origin and native backing keep saves stable across WebKit process restarts and app updates.
        let source = """
        (() => {
          const bytes = Uint8Array.from(atob('\(saved.base64EncodedString())'), c => c.charCodeAt(0));
          let saved = {};
          try { saved = JSON.parse(new TextDecoder().decode(bytes)); } catch {}
          const entries = new Map(Object.entries(saved ?? {}));
          const persist = () => window.webkit.messageHandlers.\(Self.messageName).postMessage(
            Object.fromEntries(entries)
          );
          Object.defineProperty(window, 'localStorage', { value: Object.freeze({
            get length() { return entries.size; },
            key(index) { return Array.from(entries.keys())[index] ?? null; },
            getItem(key) { return entries.get(String(key)) ?? null; },
            setItem(key, value) { entries.set(String(key), String(value)); persist(); },
            removeItem(key) { if (entries.delete(String(key))) persist(); },
            clear() { entries.clear(); persist(); }
          }) });
        })();
        """
        return WKUserScript(source: source, injectionTime: .atDocumentStart, forMainFrameOnly: true)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.name == Self.messageName, message.frameInfo.isMainFrame,
              let entries = message.body as? [String: String] else { return }
        do {
            let data = try JSONEncoder().encode(entries)
            try FileManager.default.createDirectory(at: file.deletingLastPathComponent(), withIntermediateDirectories: true)
            try data.write(to: file, options: .atomic)
        } catch {
            NSLog("BollyPop could not save progress.")
        }
    }
}
