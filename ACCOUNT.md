# Hesap ve Bulut Kayıt — Baklava Crush

Oyun hafızası üç katmanlıdır. **Hiçbiri zorunlu değildir**; en alt katman
(localStorage) her zaman çalışır.

```
1) YEREL        localStorage            → her cihazda, çevrimdışı
2) BULUT        /api/save + Redis       → hesap kodu ile cihazlar arası
3) GAME CENTER  iOS: GKLocalPlayer +
                iCloud KV store         → Apple kimliğiyle otomatik
```

---

## 1. Kullanıcı deneyimi

### Hesap açma
Haritadaki **profil rozetine** (sağ üstteki yuvarlak simge) dokun.

- **Bulut Kaydı Başlat** → ad gir → hesap açılır, 8 haneli **oyun kodu** üretilir
- **Kod ile Bağlan** → yeni cihazda kodu gir → ilerleme indirilir
- **Kayıt Kodu ile Taşı** → internet gerekmez; uzun base64 kodu kopyala/yapıştır

Hesap açmadan da oynanabilir; o zaman yalnızca cihazda saklanır.

### Otomatik eşitleme
- Her `A.save()` sonrası 2.5 sn gecikmeyle sessizce buluta itilir
- 60 saniyede bir, sekme görünürken tam eşitleme (pull + merge + push)
- Sekme kapanırken son bir itme
- Profil rozetinde renkli nokta: **yeşil** = eşitlendi, **sarı** = çalışıyor,
  **kırmızı** = çevrimdışı

### Çakışma çözümü — "daha çok ilerleme kazanır"
İki cihaz farklı ilerlemedeyse **hiçbiri ezilmez**:

| Alan | Kural |
|---|---|
| `level`, `unlocked` | **maks** |
| `stars`, `best`, `bonusStars` | seviye bazında **maks** (birleşim) |
| `coins` | **maks** |
| `inventory` | joker bazında **maks** |
| `bonusUnlocked` | **birleşim** |
| `lives`, `lastLifeAt`, `adDaily`, `dailyGift`, ses tercihleri | **en yeni** kayıttan |

Örnek: A cihazı 40. bölümde 20 yıldız, B cihazı 60. bölümde 8 yıldız →
sonuç **60. bölüm + 28 yıldız**.

---

## 2. Bulut sunucusu (Vercel + Redis)

### Ortam değişkenleri
Vercel → Project → Settings → Environment Variables:

```
UPSTASH_REDIS_REST_URL   = https://xxx.upstash.io
UPSTASH_REDIS_REST_TOKEN = AXxx...
```

Ücretsiz katman: [upstash.com](https://upstash.com) → Redis → Create Database
→ REST API sekmesinden iki değeri kopyala.

**Değişkenler yoksa** `/api/save` 503 döner; oyun yerel kayda düşer,
hiçbir şey bozulmaz.

### API
| İstek | Yanıt |
|---|---|
| `GET /api/save?action=load&id=<32hex>` | `{ ok, snapshot, code }` |
| `POST /api/save?action=save&id=<32hex>` + `{snapshot}` | `{ ok, code }` |
| `GET /api/save?action=resolve&code=<CODE>` | `{ ok, id, name }` |

Kimlik modeli: `playerId` = istemcide üretilen 32 haneli rastgele anahtar
(parola yok). 8 haneli **oyun kodu** ikinci cihazda bu kimliğe eşlenir.
Kayıt boyutu sınırı 200 KB.

### Yerel test
```powershell
node dev/server.js 8766
```
`/api/save` bellekte taklit edilir — Mac/Vercel gerekmez.

---

## 3. Game Center ve iCloud (iOS)

### Ne yapar
| Eklenti metodu | İşlev |
|---|---|
| `authenticate()` | Game Center oturumu (görünen ad, oyuncu kimliği) |
| `load()` | iCloud anahtar-değer deposundan snapshot okur |
| `save(snapshot)` | aynı depoya yazar (1 MB sınırı, Apple'ın önerdiği yol) |
| `submitScore(n)` | lider tablosuna toplam puan gönderir |
| `showBoard()` | Game Center lider tablosunu açar |

Akış: uygulama açılır → `authenticate` → iCloud'dan oku → **birleştir** →
iCloud'a yaz. Oyuncu cihaz değiştirse de Apple kimliğiyle aynı ilerlemeye döner.

Puan formülü (kazanınca gönderilir):
`toplamYıldız × 1000 + açılanBölüm × 100 + puan/10`

### Xcode ayarları (zorunlu)

1. **Signing & Capabilities** → **+ Capability**:
   - `Game Center`
   - `iCloud` → *Key-value storage* işaretli
2. `CODE_SIGN_ENTITLEMENTS = App/App.entitlements` (projede hazır)
3. **App Store Connect → Game Center**:
   - Lider tablosu oluştur, kimliği `baklava_crush_total_score` yap
     (değiştirirsen `js/save-config.js` → `gameCenter.leaderboardId`)
   - Puan formatı: Integer, sıralama: Yüksekten alçağa
4. **Apple Developer → Identifiers** → App ID:
   - `Game Center` ve `iCloud` yetkilerini işaretle

### Dosyalar
```
ios/App/App/GameCenterPlugin.swift   native eklenti
ios/App/App/GameCenterPlugin.m       Capacitor köprüsü (CAP_PLUGIN)
ios/App/App/App.entitlements         game-center + ubiquity-kvstore
js/gamecenter.js                     JS köprüsü (web'de sessiz)
```

---

## 4. App Store gizlilik beyanı

`PrivacyInfo.xcprivacy` içine eklendi:

| Veri | İlişkili | İzleme | Amaç |
|---|---|---|---|
| Gameplay Content | ✅ | ❌ | Uygulama işlevi |
| User ID | ✅ | ❌ | Uygulama işlevi |
| Device ID | ❌ | ✅ | Üçüncü taraf reklam |
| Advertising Data | ❌ | ✅ | Üçüncü taraf reklam |
| Product Interaction | ❌ | ❌ | Analitik |
| Crash Data | ❌ | ❌ | Uygulama işlevi |

App Store Connect'teki **App Privacy** formunu bu tabloyla aynı doldur.

Ayrıca `privacy.html` sayfasına bulut kayıt bölümü eklenmiştir: hesap
açıldığında hangi verinin (oyun ilerlemesi, görünen ad) sunucuya gittiği,
nasıl silineceği ve Game Center'ın Apple tarafından yönetildiği yazar.

---

## 5. Teşhis

Tarayıcı konsolunda:

```js
BaklavaSave.status()
// { signedIn, code, name, cloudConfigured, cloud, gamecenter, lastSyncAt, error }

BaklavaSave.sync()          // elle eşitle
BaklavaSave.exportCode()    // çevrimdışı taşıma kodu
BaklavaGameCenter.available()   // native kabukta mı
BaklavaGameCenter.user()        // Game Center oyuncusu
```

| Belirti | Sebep |
|---|---|
| `cloud: "offline"`, `error: "HTTP 503"` | Redis ortam değişkenleri yok |
| `cloud: "offline"`, `error: "Kod bulunamadı"` | Kod yanlış veya hesap hiç kaydedilmemiş |
| `gamecenter: "off"` | Web'de normal; iOS'ta Game Center capability eksik |
| Kod boş görünüyor | Sunucuya hiç ulaşılamadı — geçici kod gösterilir, bağlanınca kalıcı olur |
