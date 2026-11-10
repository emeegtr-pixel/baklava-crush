/* ==========================================================================
   Baklava Crush — AdMob birim kimlikleri (uygulama/mağaza sürümü)
   ---------------------------------------------------------------------------
   TEK DÜZENLENECEK DOSYA (mobil için).

   admob.google.com → Uygulamalar → Uygulama ekle (iOS) → Reklam birimleri.

   1) appId  : Uygulama kimliği. Biçim "ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY"
               (dikkat: sonda "~" var, "-" değil — bu UYGULAMA kimliği)
   2) units  : Reklam BİRİMİ kimlikleri. Biçim "ca-app-pub-XXXX/YYYY"
               (sonda "/" var — bu BİRİM kimliği)
   3) enabled: AdMob hesabı hazır olunca true
   4) testMode: Mağazaya çıkarken false

   Google'ın resmî TEST kimlikleri aşağıda hazır; gerçek kimlikleri alana kadar
   bunlarla güvenle geliştirebilirsin (test reklamı gösterir, gelir yazmaz).
   ========================================================================== */
window.BAKLAVA_ADS_MOBILE = {
  enabled: false,

  /* AdMob → Uygulama kimliği (uygulama kimliği: ~ ile ayrılır) */
  appId: '',

  units: {
    /* Ödüllü (Rewarded) — can ve +3 hamle için */
    rewarded: '',
    /* Banner — harita altı / oyun altı */
    banner: '',
    /* Geçiş (Interstitial) — bölüm sonu (isteğe bağlı) */
    interstitial: ''
  },

  /* Google'ın test birimleri — geliştirme sırasında bunları kullan */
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
