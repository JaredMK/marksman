import UIKit
import Capacitor
import WebKit
import AuthenticationServices
import CryptoKit
import UserNotifications

// The game page's native hooks (see play/index.html):
//   - window.webkit.messageHandlers.appleSignIn.postMessage({}) runs Sign in with Apple here, then calls
//     window.turkeyBowlAppleToken(identityToken, rawNonce) in the page.
//   - turkeyBowlRequestPush requests notification permission from the Your games screen.
//   - AppDelegate sends registration results to turkeyBowlPushToken or turkeyBowlPushStatus
//     and notification taps to turkeyBowlOpenGames.
// Haptics, Preferences and the status bar stay with Capacitor's plugins (src/app.js).

/// Hands JavaScript calls to the page, waiting until the game script has defined the function it calls.
final class NativeBridge {
    static let shared = NativeBridge()
    weak var webView: WKWebView?

    /// Calls window[fn](...args) once it exists, checking every second for up to two minutes.
    func call(_ fn: String, _ args: [String], attempt: Int = 0) {
        guard attempt < 120 else { print("NativeBridge: gave up calling \(fn)"); return }
        let retry = { DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.call(fn, args, attempt: attempt + 1) } }
        guard let webView = webView else { retry(); return }
        let argList = args.map(NativeBridge.jsString).joined(separator: ",")
        let js = "(typeof window.\(fn) === 'function') ? (window.\(fn)(\(argList)), true) : false"
        webView.evaluateJavaScript(js) { result, _ in
            if (result as? Bool) != true { retry() }
        }
    }

    func setPushToken(_ hex: String) {
        call("turkeyBowlPushToken", [hex])
    }

    /// Permission for alerts, sounds and badges, then the APNs registration that gives a device token.
    func requestPush() {
        UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound, .badge]) { granted, error in
            DispatchQueue.main.async {
                if granted {
                    UIApplication.shared.registerForRemoteNotifications()
                } else {
                    let message = error == nil
                        ? "Notifications are off. You can enable them in iPhone Settings."
                        : "Could not request notification permission. Try again."
                    self.call("turkeyBowlPushStatus", [message])
                }
            }
        }
    }

    /// At launch: register again only if the player already allowed notifications.
    func registerIfAuthorized() {
        UNUserNotificationCenter.current().getNotificationSettings { settings in
            let ok: [UNAuthorizationStatus] = [.authorized, .provisional, .ephemeral]
            if ok.contains(settings.authorizationStatus) {
                DispatchQueue.main.async { UIApplication.shared.registerForRemoteNotifications() }
            }
        }
    }

    static func jsString(_ s: String) -> String {
        let data = try? JSONSerialization.data(withJSONObject: [s])
        let arr = data.flatMap { String(data: $0, encoding: .utf8) } ?? "[\"\"]"
        return String(arr.dropFirst().dropLast())   // a JSON string literal, safe in JavaScript
    }
}

/// Avoids WKUserContentController holding the view controller strongly.
private final class WeakMessageHandler: NSObject, WKScriptMessageHandler {
    weak var target: WKScriptMessageHandler?
    init(_ target: WKScriptMessageHandler) { self.target = target }
    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        target?.userContentController(c, didReceive: message)
    }
}

/// The Capacitor bridge view controller, plus the appleSignIn message handler.
class GameViewController: CAPBridgeViewController, WKScriptMessageHandler,
                          ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    private var rawNonce: String?

    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        guard let webView = webView else { return }
        NativeBridge.shared.webView = webView
        let ucc = webView.configuration.userContentController
        for name in ["appleSignIn", "turkeyBowlRequestPush"] {
            ucc.removeScriptMessageHandler(forName: name)
            ucc.add(WeakMessageHandler(self), name: name)
        }
    }

    func userContentController(_ c: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame else { return }
        switch message.name {
        case "appleSignIn": startAppleSignIn()
        case "turkeyBowlRequestPush": NativeBridge.shared.requestPush()
        default: break
        }
    }

    private func startAppleSignIn() {
        let nonce = Self.randomNonce()
        rawNonce = nonce
        let request = ASAuthorizationAppleIDProvider().createRequest()
        request.requestedScopes = []
        request.nonce = SHA256.hash(data: Data(nonce.utf8)).map { String(format: "%02x", $0) }.joined()
        let controller = ASAuthorizationController(authorizationRequests: [request])
        controller.delegate = self
        controller.presentationContextProvider = self
        controller.performRequests()
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        view.window ?? UIWindow()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = credential.identityToken,
              let token = String(data: tokenData, encoding: .utf8),
              let nonce = rawNonce else {
            print("Sign in with Apple: no identity token")
            return
        }
        rawNonce = nil
        NativeBridge.shared.call("turkeyBowlAppleToken", [token, nonce])
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        rawNonce = nil
        print("Sign in with Apple ended: \(error.localizedDescription)")   // includes the player cancelling
    }

    private static func randomNonce(length: Int = 32) -> String {
        let chars = Array("0123456789ABCDEFGHIJKLMNOPQRSTUVXYZabcdefghijklmnopqrstuvwxyz-._")
        var bytes = [UInt8](repeating: 0, count: length)
        if SecRandomCopyBytes(kSecRandomDefault, length, &bytes) != errSecSuccess {
            return UUID().uuidString + UUID().uuidString
        }
        return String(bytes.map { chars[Int($0) % chars.count] })
    }
}
