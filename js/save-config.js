/* ==========================================================================
   Baklava Crush — hesap / bulut kayıt yapılandırması
   ---------------------------------------------------------------------------
   TEK DÜZENLENECEK DOSYA.

   endpoint : Bulut kayıt sunucusu. Vercel'de /api/save hazır gelir.
              Web'de göreli yol (aynı alan adı), iOS/Android uygulamasında
              tam adres kullanılır — uygulamanın kendi kaynağı
              (kapacitor://localhost) bir sunucu değildir.
   origin   : Uygulama içinden buluta erişirken kullanılan alan adı.
   enabled  : false → yalnızca cihaz içi kayıt + kayıt kodu (tamamen çevrimdışı).

   Sunucu için gerekli ortam değişkenleri (Vercel → Settings → Environment):
     UPSTASH_REDIS_REST_URL
     UPSTASH_REDIS_REST_TOKEN
   Bunlar tanımlı değilse sunucu 503 döner; oyun yerel kayda düşer,
   hiçbir şey bozulmaz.

   gameCenter : iOS uygulamasında Game Center kimliği + iCloud anahtar-değer
                deposu ile eşitleme.
     leaderboardId : App Store Connect → Game Center → Leaderboards kimliği
   ========================================================================== */
(function (global) {
  'use strict';

  var native = !!(global.Capacitor &&
    typeof global.Capacitor.isNativePlatform === 'function' &&
    global.Capacitor.isNativePlatform());

  var ORIGIN = 'https://www.baklavacrush.com';

  global.BAKLAVA_SAVE = {
    enabled: true,
    /* native kabukta mutlak adres; web'de göreli yol */
    endpoint: native ? ORIGIN + '/api/save' : '/api/save',
    origin: ORIGIN,

    /* gizlilik politikası ve destek adresleri (App Store Connect ile aynı) */
    privacyUrl: ORIGIN + '/privacy.html',
    supportUrl: ORIGIN,

    gameCenter: {
      enabled: true,
      leaderboardId: 'baklava_crush_total_score'
    },

    /* otomatik eşitleme sıklığı (ms) */
    autoSyncMs: 60000
  };
})(window);
