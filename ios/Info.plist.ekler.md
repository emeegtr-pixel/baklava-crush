# ============================================================================
# Baklava Crush — iOS Info.plist eklemeleri (REFERANS)
# ============================================================================
# ⚠️ Bu dosya artık YALNIZCA belgedir; gerçek anahtarlar şuraya uygulandı:
#        ios/App/App/Info.plist
#
# Uygulanan anahtarlar:
#   • NSUserTrackingUsageDescription  → ATT izin metni (iOS 14.5+ zorunlu)
#   • GADApplicationIdentifier        → AdMob uygulama kimliği
#   • SKAdNetworkItems                → 34 reklam ağı (ölçüm)
#   • UIRequiredDeviceCapabilities     → armv7 yerine arm64
#   • UISupportedInterfaceOrientations → yalnızca dikey (oyun için)
#   • UIStatusBarStyle                → açık tema ile uyumlu koyu içerik
#
# Yapılacak tek şey: GADApplicationIdentifier'ı kendi AdMob uygulama
# kimliğinle değiştirmek (js/ads-mobile-config.js → appId ile AYNI olmalı).
# ============================================================================
