/* ==========================================================================
   Baklava Crush — AdMob birim kimlikleri (uygulama / mağaza sürümü)
   ---------------------------------------------------------------------------
   TEK DÜZENLENECEK DOSYA (mobil için).

   admob.google.com → Uygulamalar → Uygulama ekle (iOS) → Reklam birimleri.

   1) enabled  : Reklam istekleri açık/kapalı. Açıkken hata olursa oyun
                 kendi sahnesine düşer; akış asla kilitlenmez.
   2) appId    : Uygulama kimliği. Biçim "ca-app-pub-XXXX~YYYY"
                 (sondaki ayırıcı "~" — bu UYGULAMA kimliği).
                 ios/App/App/Info.plist → GADApplicationIdentifier ile AYNI
                 olmak ZORUNDA.
   3) units    : Reklam BİRİMİ kimlikleri. Biçim "ca-app-pub-XXXX/YYYY"
                 (sondaki ayırıcı "/" — bu BİRİM kimliği).
   4) testMode : true → Google'ın resmî test birimleri kullanılır.

   ŞU ANKİ DURUM (canlı — gerçek AdMob hesabı, 22.12.2026)
     enabled: true + testMode: false
     → Yayın kimliği ca-app-pub-1349632164694020~2392235638
       Ödüllü:       ca-app-pub-1349632164694020/1889672752
       Banner:       ca-app-pub-1349632164694020/2631395434
       Geçiş:        ca-app-pub-1349632164694020/1572455478
     Bunlar dev/ads-setup.js ile yazıldı (Info.plist + app-ads.txt dahil).

   DİKKAT — TEST REKLAM UYARISI
     testMode: false iken Google, test cihazı tanımlanmamış gerçek
     gösterimlerde politika ihlali sayabilir (kendi reklamına tıklama).
     Geliştirme/TestFlight cihazını AdMob → Uygulama ayarları → Test
     cihazları'na ekle ya da test sırasında `testingDevices` listesine
     cihaz kimliğini yaz; mağaza incelemesi için testMode: false kalmalı.
   ========================================================================== */
window.BAKLAVA_ADS_MOBILE = {
  enabled: true,

  /* AdMob → Uygulama kimliği (uygulama kimliği: ~ ile ayrılır).
     Boş bırakılırsa Info.plist'teki değer geçerlidir. */
  appId: 'ca-app-pub-1349632164694020~2392235638',

  units: {
    /* Ödüllü (Rewarded) — +1 can ve +3 hamle için */
    rewarded: 'ca-app-pub-1349632164694020/1889672752',
    /* Banner — harita ekranının altı */
    banner: 'ca-app-pub-1349632164694020/2631395434',
    /* Geçiş (Interstitial) — bölüm sonu (isteğe bağlı) */
    interstitial: 'ca-app-pub-1349632164694020/1572455478'
  },

  /* Google'ın resmî TEST birimleri — testMode veya boş birimde kullanılır */
  testUnits: {
    ios: {
      appId: 'ca-app-pub-3940256099942544~1458002511',
      rewarded: 'ca-app-pub-3940256099942544/1712485313',
      banner: 'ca-app-pub-3940256099942544/2934735716',
      interstitial: 'ca-app-pub-3940256099942544/4411468910'
    },
    android: {
      appId: 'ca-app-pub-3940256099942544~3347511713',
      rewarded: 'ca-app-pub-3940256099942544/5224354917',
      banner: 'ca-app-pub-3940256099942544/6300978111',
      interstitial: 'ca-app-pub-3940256099942544/1033173712'
    }
  },

  testMode: false,

  /* reklamlar arası en az süre (saniye) — App Store spam kuralları için */
  minGapSeconds: 45
};
