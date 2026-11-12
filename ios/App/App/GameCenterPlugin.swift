import Foundation
import UIKit
import Capacitor
import GameKit

/* ==========================================================================
   GameCenterPlugin — Baklava Crush
   --------------------------------------------------------------------------
   • authenticate : Game Center oturumu açar (oyuncu kimliği + görünen ad)
   • save         : iCloud anahtar-değer deposuna ilerlemeyi yazar
   • load         : aynı depodan okur
   • submitScore  : lider tablosuna toplam puan gönderir
   • showBoard    : Game Center lider tablosunu açar

   Kayıt verisi NSUbiquitousKeyValueStore (iCloud KV, 1 MB) üzerinde tutulur —
   Apple'ın küçük oyun kayıtları için önerdiği yol. Böylece oyuncu cihaz
   değiştirdiğinde Apple kimliğiyle aynı ilerlemeye döner.
   ========================================================================== */

@objc(GameCenterPlugin)
public class GameCenterPlugin: CAPPlugin, CAPBridgedPlugin {

    public let identifier = "GameCenterPlugin"
    public let jsName = "GameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "authenticate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "submitScore", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showBoard", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "isAuthenticated", returnType: CAPPluginReturnPromise)
    ]

    private let saveKey = "baklava_crush_save_v2"
    private var authContinuation: CAPPluginCall?

    /* ------------------------------------------------------------ kimlik */
    @objc func authenticate(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let player = GKLocalPlayer.local
            if player.isAuthenticated {
                call.resolve(self.playerInfo(player, authenticated: true))
                return
            }

            self.authContinuation = call
            player.authenticateHandler = { viewController, error in
                if let vc = viewController {
                    self.bridge?.viewController?.present(vc, animated: true)
                    return
                }
                let c = self.authContinuation
                self.authContinuation = nil
                if player.isAuthenticated {
                    c?.resolve(self.playerInfo(player, authenticated: true))
                } else {
                    c?.resolve(["authenticated": false,
                                "displayName": "",
                                "playerID": "",
                                "error": error?.localizedDescription ?? ""])
                }
            }
        }
    }

    private func playerInfo(_ player: GKLocalPlayer, authenticated: Bool) -> [String: Any] {
        return [
            "authenticated": authenticated,
            "displayName": player.displayName,
            "playerID": player.gamePlayerID,
            "alias": player.alias
        ]
    }

    @objc func isAuthenticated(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["authenticated": GKLocalPlayer.local.isAuthenticated])
        }
    }

    /* -------------------------------------------------------------- kayıt */
    @objc func save(_ call: CAPPluginCall) {
        guard let snapshot = call.getString("snapshot") else {
            call.reject("snapshot eksik")
            return
        }
        if snapshot.utf8.count > 900_000 {
            call.reject("kayıt çok büyük")
            return
        }
        let store = NSUbiquitousKeyValueStore.default
        store.set(snapshot, forKey: saveKey)
        let ok = store.synchronize()
        call.resolve(["saved": ok,
                      "bytes": snapshot.utf8.count])
    }

    @objc func load(_ call: CAPPluginCall) {
        let store = NSUbiquitousKeyValueStore.default
        if let raw = store.string(forKey: saveKey) {
            call.resolve(["snapshot": raw])
        } else {
            call.resolve(["snapshot": NSNull()])
        }
    }

    /* -------------------------------------------------------- lider tablosu */
    @objc func submitScore(_ call: CAPPluginCall) {
        let score = call.getInt("score") ?? 0
        let board = call.getString("leaderboardId") ?? "baklava_crush_total_score"

        DispatchQueue.main.async {
            guard GKLocalPlayer.local.isAuthenticated else {
                call.resolve(["submitted": false, "reason": "not-authenticated"])
                return
            }
            GKLeaderboard.submitScore(score,
                                      context: 0,
                                      player: GKLocalPlayer.local,
                                      leaderboardIDs: [board]) { error in
                call.resolve([
                    "submitted": error == nil,
                    "reason": error?.localizedDescription ?? ""
                ])
            }
        }
    }

    @objc func showBoard(_ call: CAPPluginCall) {
        let board = call.getString("leaderboardId") ?? "baklava_crush_total_score"
        DispatchQueue.main.async {
            guard GKLocalPlayer.local.isAuthenticated else {
                call.resolve(["shown": false, "reason": "not-authenticated"])
                return
            }
            let vc = GKGameCenterViewController(leaderboardID: board,
                                               playerScope: .global,
                                               timeScope: .allTime)
            vc.gameCenterDelegate = self
            self.bridge?.viewController?.present(vc, animated: true)
            call.resolve(["shown": true])
        }
    }

    /* iCloud değişikliği geldiğinde web'e haber ver */
    override public func load() {
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(cloudChanged),
            name: NSUbiquitousKeyValueStore.didChangeExternallyNotification,
            object: NSUbiquitousKeyValueStore.default
        )
    }

    @objc private func cloudChanged(_ note: Notification) {
        notifyListeners("cloudChanged", data: ["key": saveKey])
    }
}

extension GameCenterPlugin: GKGameCenterControllerDelegate {
    public func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true)
    }
}
