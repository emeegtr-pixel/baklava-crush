# ============================================================================
# Baklava Crush — iOS Info.plist eklemeleri
# ============================================================================
# Capacitor ile `npx cap add ios` çalıştırdıktan sonra dosya şurada oluşur:
#
#     ios/App/App/Info.plist
#
# Aşağıdaki anahtarları o dosyaya, en dıştaki <dict> içine ekle.
# (Xcode → App → Info sekmesinden de girebilirsin.)
# ============================================================================

# --- ATT: Uygulama İzleme Şeffaflığı (iOS 14.5+ ZORUNLU) ---
# Bu metin, izin penceresinde kullanıcıya gösterilir. Kısa ve net olmalı.
# İzin verilmezse reklamlar kişiselleştirilmeden gösterilir; oyun çalışır.
NSUserTrackingUsageDescription = "Reklamları ilgi alanlarına göre göstermek ve oyunu ücretsiz tutmak için izin veriyor musun?"

# --- Reklam ağı kimliği (Google AdMob) ---
# Bu, reklamların uygulamaya ait olduğunu doğrular. AdMob uygulama kimliği
# biçimindedir: ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY
GADApplicationIdentifier = "ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"

# --- SKAdNetwork: reklam ölçümü (iOS 14+ zorunlu) ---
# Google AdMob'un kullandığı ağlar. Eksikse reklam geliri düşer.
SKAdNetworkItems = [
  { SKAdNetworkIdentifier = "cstr6suwn9.skadnetwork" },
  { SKAdNetworkIdentifier = "4fzdc2evr5.skadnetwork" },
  { SKAdNetworkIdentifier = "4pfyvq9l8r.skadnetwork" },
  { SKAdNetworkIdentifier = "2fnua5tdw4.skadnetwork" },
  { SKAdNetworkIdentifier = "ydx93a7ass.skadnetwork" },
  { SKAdNetworkIdentifier = "p78axxw29g.skadnetwork" },
  { SKAdNetworkIdentifier = "v72qych5uu.skadnetwork" },
  { SKAdNetworkIdentifier = "ludvb6z3bs.skadnetwork" },
  { SKAdNetworkIdentifier = "cp8zw746q7.skadnetwork" },
  { SKAdNetworkIdentifier = "3sh93aksqw.skadnetwork" },
  { SKAdNetworkIdentifier = "8124xzcgmo.skadnetwork" },
  { SKAdNetworkIdentifier = "9vgd9dn2s5.skadnetwork" },
  { SKAdNetworkIdentifier = "gta9lk7p23.skadnetwork" },
  { SKAdNetworkIdentifier = "v9wttpbfk9.skadnetwork" },
  { SKAdNetworkIdentifier = "n38lu8286q.skadnetwork" },
  { SKAdNetworkIdentifier = "47vhws6wlr.skadnetwork" },
  { SKAdNetworkIdentifier = "kbd757ywx3.skadnetwork" },
  { SKAdNetworkIdentifier = "9t245vhmpl.skadnetwork" },
  { SKAdNetworkIdentifier = "a2p9lx4jpn.skadnetwork" },
  { SKAdNetworkIdentifier = "22mmun2rn5.skadnetwork" },
  { SKAdNetworkIdentifier = "4468km3ulz.skadnetwork" },
  { SKAdNetworkIdentifier = "2u9pt9hc89.skadnetwork" },
  { SKAdNetworkIdentifier = "8s468mfl3y.skadnetwork" },
  { SKAdNetworkIdentifier = "klf5c3l5u5.skadnetwork" },
  { SKAdNetworkIdentifier = "ppxm28t8ap.skadnetwork" },
  { SKAdNetworkIdentifier = "424m5254lk.skadnetwork" },
  { SKAdNetworkIdentifier = "uw77j35x4d.skadnetwork" },
  { SKAdNetworkIdentifier = "578prtvx9j.skadnetwork" },
  { SKAdNetworkIdentifier = "4dzt52r2t5.skadnetwork" },
  { SKAdNetworkIdentifier = "e5fvkxwrpn.skadnetwork" },
  { SKAdNetworkIdentifier = "8c4e2ghe7u.skadnetwork" },
  { SKAdNetworkIdentifier = "zq492l623r.skadnetwork" },
  { SKAdNetworkIdentifier = "3rd42ekr43.skadnetwork" },
  { SKAdNetworkIdentifier = "3qcr597p9d.skadnetwork" }
]

# --- Yerel bildirimler (can dolduğunda) ---
# Ek izin metni gerekmez; izin çalışma anında istenir.

# --- Çevrimdışı oynanabilirlik / WebView ayarları ---
# Uygulama kendi dosyalarını yerelden yükler, ağ gerekmez.
# Capacitor bunu otomatik yönetir; ek anahtar gerekmez.

# --- Yönlendirme: yalnızca dikey ---
UISupportedInterfaceOrientations = [ UIInterfaceOrientationPortrait ]
UISupportedInterfaceOrientations~ipad = [
  UIInterfaceOrientationPortrait,
  UIInterfaceOrientationPortraitUpsideDown
]

# --- Durum çubuğu (açık tema ile uyumlu) ---
UIStatusBarStyle = UIStatusBarStyleDarkContent
UIViewControllerBasedStatusBarAppearance = true

# --- Güvenli alan (çentik) ---
# capacitor.config.json → ios.contentInset = "always" bunu sağlar.

# --- Ekran adı ---
CFBundleDisplayName = "Baklava Crush"
