import UIKit
import Capacitor

/* ==========================================================================
   MainViewController — Baklava Crush
   --------------------------------------------------------------------------
   Capacitor 7, eklentileri yalnızca `capacitor.config.json` içindeki
   `packageClassList` üzerinden otomatik kaydeder. Bu liste `npx cap sync`
   tarafından node_modules'taki paketlerden üretilir; uygulama içinde
   yaşayan yerel eklentimiz (GameCenterPlugin) orada yer almaz.

   Bu yüzden Game Center eklentisini köprü hazır olduğunda ELLE kaydediyoruz.
   Aksi halde `Capacitor.Plugins.GameCenter` tanımsız kalır ve lider tablosu
   ile iCloud eşitlemesi sessizce çalışmaz.
   ========================================================================== */
class MainViewController: CAPBridgeViewController {

    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(GameCenterPlugin())
    }

    /* Oyun dikey tasarlandı: yatayda da aynı düzeni koru (Info.plist zaten
       yalnızca dikeye izin verir; bu yalnızca güvenlik ağı). */
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask {
        return .portrait
    }

    /* Durum çubuğu: açık tema, koyu içerik */
    override var preferredStatusBarStyle: UIStatusBarStyle {
        return .darkContent
    }
}
