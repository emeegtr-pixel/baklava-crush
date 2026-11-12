/* ==========================================================================
   Baklava Crush — hesap / bulut kayıt yapılandırması
   ---------------------------------------------------------------------------
   TEK DÜZENLENECEK DOSYA.

   endpoint : Bulut kayıt sunucusu. Vercel'de /api/save hazır gelir.
              Kendi sunucunu kullanacaksan tam adresi yaz.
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
window.BAKLAVA_SAVE = {
  enabled: true,
  endpoint: '/api/save',

  gameCenter: {
    enabled: true,
    leaderboardId: 'baklava_crush_total_score'
  },

  /* otomatik eşitleme sıklığı (ms) */
  autoSyncMs: 60000
};
