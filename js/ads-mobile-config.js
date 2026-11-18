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

   ŞU ANKİ DURUM (yayına hazır, güvenli varsayılan)
     enabled: true + testMode: true
     → Apple incelemesi ve TestFlight'ta reklamlar GERÇEKTEN çalışır,
       Google'ın test birimleri gösterilir. Gelir yazmaz, hesap askıya
       alınmaz, politika ihlali sayılmaz.

   GERÇEK GELİR İÇİN (AdMob hesabı onaylandıktan sonra)
     1) Aşağıya kendi appId + units değerlerini yaz
     2) ios/App/App/Info.plist → GADApplicationIdentifier'ı da güncelle
     3) testMode: false yap
     4) npm run ios:sync && npm run preflight
   ========================================================================== */
window.BAKLAVA_ADS_MOBILE = {
  enabled: true,

  /* AdMob → Uygulama kimliği (uygulama kimliği: ~ ile ayrılır).
     Boş bırakılırsa Info.plist'teki değer geçerlidir. */
  appId: '',

  units: {
    /* Ödüllü (Rewarded) — +1 can ve +3 hamle için */
    rewarded: '',
    /* Banner — harita ekranının altı */
    banner: '',
    /* Geçiş (Interstitial) — bölüm sonu (isteğe bağlı) */
    interstitial: ''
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

  testMode: true,

  /* reklamlar arası en az süre (saniye) — App Store spam kuralları için */
  minGapSeconds: 45
};
