/* ==========================================================================
   Baklava Crush — AdSense / reklam yapılandırması
   ---------------------------------------------------------------------------
   TEK DÜZENLENECEK DOSYA BURASI.

   1) client  : AdSense → Hesap → Ayarlar → Hesap bilgileri'ndeki yayıncı kimliği.
                Örnek: 'ca-pub-1234567890123456'
                (ads.txt içindeki pub- numarasıyla AYNI olmalı.)

   2) enabled : false → oyun kendi "saray reklamı" sahnesini oynatır (test/çevrimdışı).
                true  → gerçek reklam ağı denenir; ağ yoksa otomatik sahneye düşer.

   3) testMode: Yayına alırken false yap. true iken reklam istenmez (yalnızca
                ağ hazırlığı doğrulanır).
   ========================================================================== */
window.BAKLAVA_ADS = {
  client: 'ca-pub-0000000000000000',   /* ← BURAYA KENDİ PUB ID'Nİ YAZ */
  enabled: false,                      /* ← AdSense onayından sonra true */
  testMode: true,                      /* ← Yayında false */
  frequencyHint: '45s',                /* reklamlar arası en az süre */
  useOnPageSlots: true,                /* harita/oyun ekranındaki banner alanları */
  slots: {
    /* AdSense → Reklamlar → Reklam birimi oluştur → data-ad-slot numarası.
       Boş bırakılırsa o alan hiç gösterilmez (sayfa bozulmaz). */
    banner: ''
  }
};
