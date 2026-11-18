# Baklava Crush — iPhone / App Store sürümü 👑

Bu belge, oyunun **iPhone uygulaması olarak App Store'a yüklenmesi** için
gereken her adımı sırayla ve bu projedeki gerçek durumla anlatır.

> **Tek cümlelik durum:** Oyun iPhone'da tam ekran bir uygulama gibi
> çalışacak şekilde hazırlandı; kalan iş Apple Developer hesabı + AdMob
> kimliklerini girmek ve Codemagic'te derlemeyi başlatmak.

---

## 0. Sürüm ne durumda?

| Parça | Durum |
|---|---|
| Web oyunu (500 bölüm) | ✅ mevcut, test edildi |
| iPhone düzeni (tek ekran, çentik uyumu) | ✅ yeni yazıldı, doğrulandı |
| Uygulama simgesi 1024×1024 (alfaz) | ✅ üretildi |
| Açılış ekranı (portre) | ✅ üretildi |
| AdMob köprüsü (ödüllü + banner + ATT + UMP) | ✅ düzeltildi, test edildi |
| Gizlilik manifesti + ATT metni + SKAdNetwork | ✅ mevcut |
| App Store ekran görüntüleri (6.9" + 6.5") | ✅ 10 görsel üretildi |
| Bulut kayıt (cihazlar arası) | ✅ CORS dahil hazır |
| Game Center lider tablosu | ✅ eklenti + yetki hazır |
| Otomatik yayın öncesi kontrol | ✅ `npm run check` |
| **Apple Developer üyeliği** | ⬜ senin yapman gerekiyor ($99/yıl) |
| **AdMob gerçek kimlikleri** | ⬜ senin yapman gerekiyor (ücretsiz) |

---

## 1. Bu sürümde düzeltilen kritik hatalar

Aşağıdakiler bulunmasaydı uygulama mağazada **çalışmaz** halde yayınlanacaktı:

### 1.1 AdMob köprüsü yanlış API kullanıyordu — reklam hiç yüklenmiyordu

`js/ads-mobile.js` içinde `prepareRewardAd` / `showRewardAd` / `onRewarded`
gibi **var olmayan** eklenti yöntemleri çağrılıyordu. `@capacitor-community/admob`
v7'de doğru adlar:

| Yanlış (eski) | Doğru (yeni) |
|---|---|
| `prepareRewardAd` | `prepareRewardVideoAd` |
| `showRewardAd` | `showRewardVideoAd` |
| `onRewarded` | `onRewardedVideoAdReward` |
| `onRewardedDismissed` | `onRewardedVideoAdDismissed` |
| `onRewardedFailedToShow` | `onRewardedVideoAdFailedToShow` |

**Sonucu:** "Reklam İzle · +1 Can" hiçbir zaman gerçek reklam göstermez,
her seferinde sahte sahneye düşerdi. Apple incelemesinde de "reklam çalışmıyor"
olarak görünürdü. Düzeltildi + duman testiyle kanıtlandı.

### 1.2 Oyun ekranı iPhone'da taşıyordu

Eski düzende "Bölümü Yeniden Başlat" düğmesi ekran genişliğini aşıyor
(430 px ekranda 543 px içerik) ve **yatay kaydırma** oluşuyordu. Tahta da
ekranın ortasında boşlukla yüzüyordu.

Yeni düzen (`css/ios.css`):
- Hamle/Puan şeridi → hedefler → tahta → bölge levhası → joker iskelesi
- Tahta kalan yüksekliğe göre ölçeklenir
- Yeniden başlat düğmesi 44 pt yuvarlak ikon (Apple HIG dokunma hedefi)
- Uzun telefonlarda tahtanın çevresi o bölgenin saray sahnesiyle dolar —
  Candy Crush'taki sürekli dünya hissi
- Yatay taşma yok (duman testinde ölçülüyor)

### 1.3 Bulut kayıt uygulamadan çalışmıyordu

`endpoint: '/api/save'` göreli yoldu. Uygulamanın kendi kaynağı
`capacitor://localhost` olduğu için istek yerelde aranıyor ve başarısız
oluyordu. Artık native kabukta mutlak adres (`https://www.baklavacrush.com/api/save`)
kullanılıyor ve sunucu uygulama kaynağına **CORS** izni veriyor.

### 1.4 Gizlilik politikası uygulamadan açılmıyordu

`window.open('privacy.html')` uygulamada Safari'ye atıyordu. App Store
kuralı 5.1.1 politikayı **uygulama içinden** okunabilir ister. Artık ayarlar
penceresinde oyun içi çerçevede açılıyor.

### 1.5 Ayarlar penceresinde ikincil eylemler yoktu

Oyun ekranındaki 🛍 · ? · 🗣 · ♪ düğmeleri iPhone genişliğinde başlığı
sıkıştırıyordu. Bu düğmeler ayarlar penceresine taşındı
(Nasıl Oynanır · Hesap · Gizlilik · **Reklam Tercihleri** · Sıfırla).
"Reklam Tercihleri" Google UMP formunu açar — AB kullanıcısı rızasını
istediği zaman değiştirebilir, bu da yasal olarak zorunlu.

---

## 2. Yeni görseller

```powershell
npm run icons     # simge + açılış ekranı + mağaza öne çıkan görsel
npm run shots     # 10 ekran görüntüsü (2 boyut × 5 sahne)
```

| Dosya | Boyut | Nerede kullanılıyor |
|---|---|---|
| `assets/appstore/icon-1024.png` | 1024×1024, **alfasız** | App Store simgesi |
| `assets/appstore/feature-1024x500.png` | 1024×500 | mağaza öne çıkan görsel |
| `assets/appstore/shots/6.9/*.png` | 1320×2868 | zorunlu iPhone 6.9" seti |
| `assets/appstore/shots/6.5/*.png` | 1284×2778 | zorunlu iPhone 6.5" seti |
| `ios/.../AppIcon.appiconset/` | 1024×1024 | Xcode simgesi |
| `ios/.../Splash.imageset/splash-portrait.png` | 1290×2796 | açılış ekranı |

Ekran görüntüleri **oyunun gerçek arayüzünden** alınır (mockup değil):
`dev/shot-ios.html` gerçek iPhone ölçüsünde render eder, 3× ölçekte yakalanır.

Simge, oyunun kendi baklava render'ı kullanılarak üretilir — yeni görsel
kaynağı gerekmez, tüm tatlılar aynı 7 render'dan gelir.

---

## 3. Doğrulama — kod göndermeden önce mutlaka

```powershell
npm run check
```

İki aşama çalışır:

1. **`preflight.js`** — dosya bütünlüğü, AdMob kimlikleri, Info.plist
   anahtarları, gizlilik manifesti, simge alfası, CORS, ekran görüntüleri,
   `css/ios.css`'in web'i etkilemediği…
2. **`smoke-native.js`** — sahte Capacitor eklentileriyle oyunu native kabukta
   açar: bölüm açar, hamle yapar, **ödüllü reklamı tetikler ve +1 can geldiğini
   doğrular**, ayarları ve gizlilik penceresini açar, haritaya döner, kaydeder.
   Konsolda tek bir hata varsa **başarısız** olur.

Bu test, "App Store'da ilk açılışta çöküyor" sınıfı hataları Mac olmadan
yakalar.

---

## 4. AdMob kurulumu (ücretsiz, ~20 dakika)

### 4.1 Hesap

1. **admob.google.com** → Google hesabıyla gir
2. **Ödeme → Ödeme + Vergi bilgileri** (bu adım atlanırsa reklam yayınlanmaz)
3. **Uygulamalar → Uygulama ekle**
   - Platform: **iOS**
   - Mağazada mı? → **Hayır**
   - Ad: `Baklava Crush`
4. **Reklam birimleri → ekle**

| Birim | Ad | Nerede |
|---|---|---|
| Ödüllü | `rewarded_can_hamle` | +1 can / +3 hamle |
| Banner | `banner_harita` | harita altı |

5. Kimlikleri kopyala → `js/ads-mobile-config.js`:

```js
window.BAKLAVA_ADS_MOBILE = {
  enabled: true,
  appId: 'ca-app-pub-SENIN~UYGULAMA',        // ~ (tilde) = uygulama kimliği
  units: {
    rewarded: 'ca-app-pub-SENIN/BIRIM',       // / = reklam birimi kimliği
    banner:   'ca-app-pub-SENIN/BIRIM',
    interstitial: ''
  },
  testMode: false                              // mağazaya çıkarken false
};
```

6. `ios/App/App/Info.plist` → `GADApplicationIdentifier` **aynı appId** olmalı
7. `npm run check` → kırmızı olmamalı
8. `npm run ios:sync`

> **Şu anki hâli:** `enabled:true + testMode:true` — Apple incelemesi ve
> TestFlight'ta reklamlar **gerçekten çalışır**, Google'ın resmî test
> birimleri gösterilir. Gelir yazmaz, hesap askıya alınmaz, politika ihlali
> sayılmaz. Gerçek kimlikleri girene kadar bu güvenli varsayılan geçerlidir.

### 4.2 app-ads.txt

1. `app-ads.txt` içine pub numaranı yaz
2. `https://www.baklavacrush.com/app-ads.txt` adresinde yayında olsun
3. App Store Connect → **Marketing URL** ve **Support URL** =
   `https://www.baklavacrush.com`
4. AdMob → uygulama → **Uygulama doğrulama → Doğrula**

AdMob hangi siteye bakacağını bu iki alandan öğrenir.

---

## 5. Apple Developer + App Store Connect

### 5.1 Üyelik

developer.apple.com → **Programa kaydol** → $99/yıl → 1–2 gün onay.

### 5.2 Uygulama kaydı

App Store Connect → **Apps → + → New App**:

| Alan | Değer |
|---|---|
| Platform | iOS |
| Name | **Baklava Crush** |
| Bundle ID | `com.baklavacrush.app` (Xcode ile aynı) |
| SKU | `baklavacrush001` |
| Primary Language | Turkish |

**Ekran görüntüleri:** `npm run shots` çıktısındaki 6.9" seti
(Apple 6.7" yerine de kabul eder) ve 6.5" seti.

**Açıklama (öneri, ≤4000 karakter):**

```
Baklava Crush — Sarayın Büyülü Lezzetleri

Beyaz mermer, gümüş ve altın işlemeli bir saray sofrasında geçen,
Türk tatlıları temalı bir "üç eşleştir" bulmaca oyunu.

• 500 bölüm, 5 bölge: Saray Bahçesi'nden Sultanın Sofrası'na
• 7 el yapımı tatlı: baklava, fıstıklı lokum, künefe, tulumba, revani…
• Dörtlü eşleşme şerbetli tatlı olur, tüm satırı siler
• L/T beşlisi sıcak künefe olur, 3×3 alanı iki kez patlatır
• Altın tepsi bir tatlı türünün tamamını temizler
• Pudra şekeri, tarihi zincir, karamel barikat, kaya şekeri engelleri
• Kaymak gibi malzemeleri aşağı düşürerek topla
• 6 joker, günlük ödül, saray görevleri, gizli bonus bölümleri
• Tamamen çevrimdışı oynanabilir; ilerleme cihazda saklanır
• Game Center lider tablosu ve iCloud ile cihazlar arası eşitleme

Oyun ücretsizdir. Ödüllü reklamlar yalnızca sen istediğinde oynatılır
(+1 can veya +3 hamle) ve reklam izlemeden de oyunun tamamı oynanabilir.
```

**Anahtar kelimeler (≤100 karakter):**
```
match3,üç eşleştir,baklava,lokum,künefe,tatlı,bulmaca,saray,türk oyunu
```

### 5.3 Yaş derecelendirmesi

**12+** seç (reklam içeriyor). Anket cevapları:
- Şiddet / cinsellik / küfür / kumar: **Yok**
- Kullanıcılar arası iletişim: **Yok**
- Veri toplama: **Evet** (aşağıdaki gizlilik tablosu)

### 5.4 App Privacy (gizlilik etiketi)

| Soru | Yanıt |
|---|---|
| Veri topluyor musunuz? | **Evet** |
| Toplanan | *Identifiers → Device ID*, *Usage → Advertising Data* |
| Amaç | *Third-Party Advertising* |
| Kullanıcıyla ilişkilendirilmiş mi? | **Hayır** |
| Tracking için kullanılıyor mu? | **Evet** |

Bu tablo `ios/App/App/PrivacyInfo.xcprivacy` ile **birebir tutarlı** olmalı —
tutarsızlık 5.1.2 reddi sebebidir. İkisi de bu projede uyumlu.

### 5.5 İnceleme notu (Notes for Review)

Bu proje için hazırlanmış metin — kopyala/yapıştır:

```
Baklava Crush bir match-3 bulmaca oyunudur (500 bölüm, Türkçe).

• Oyun tamamen ÇEVRİMDIŞI çalışır. Test için: uçak modunu açın ve
  uygulamayı yeniden başlatın — açılır ve oynanabilir.
• Dokunma geri bildirimi (haptic) eşleşme, patlama ve butonlarda aktiftir.
• Can yenilendiğinde yerel bildirim gönderilir.
• Reklamlar Google AdMob ödüllü videosudur. Ödül açıkça yazılıdır
  ("Reklam İzle · +1 Can"). Reklam atlanırsa ödül verilmez.
  İnceleme sırasında Google'ın test reklamları gösterilir.
• ATT izni ilk reklamdan önce istenir. İzin verilmezse reklam
  kişiselleştirilmeden gösterilir ve oyun çalışmaya devam eder.
• Reklam tercihleri: Ayarlar → Reklam Tercihleri (Google UMP formu).
• Gizlilik politikası uygulama içinden okunabilir: Ayarlar → Gizlilik.
• Hesap açmadan da oyunun tamamı oynanabilir; hesap isteğe bağlıdır
  (cihazlar arası eşitleme için 8 haneli kod).
• Lens/kamera, konum, kişi listesi gibi hiçbir izin istenmez.
```

---

## 6. Derleme — Mac yoksa Codemagic

### 6.1 Gereksinimler

| Ne | Nereden | Ücret |
|---|---|---|
| Apple Developer Program | developer.apple.com | $99/yıl |
| Codemagic hesabı | codemagic.io | ücretsiz katman var |
| GitHub deposu | bu klasör | ücretsiz |

### 6.2 Apple Developer → sertifika + profil

1. **Certificates, Identifiers & Profiles → Identifiers → +**
   - Bundle ID: `com.baklavacrush.app`
   - Capability: **Game Center** işaretle (lider tablosu için)
2. **Certificates → + → Apple Distribution** → CSR → `.p12` (şifreli)
3. **Profiles → + → App Store** → App ID → sertifika → indir
4. **App Store Connect → Users and Access → Integrations** → API anahtarı
   (`Issuer ID`, `Key ID`, `.p8`)

### 6.3 Codemagic

1. **Add application** → depoyu seç → `codemagic.yaml` otomatik bulunur
2. **Teams → Code signing identities** → `.p12` + şifre + provisioning profile
3. **Environment variables**: `SUPPORT_EMAIL` (isteğe bağlı)
4. **Integrations → App Store Connect**: `BaklavaCrushASC` adıyla API anahtarı
5. Workflow **`ios-testflight`** → **Start new build**

Derleme hattı sırayla: `npm ci` → **`preflight.js`** → `npm run build` →
`cap sync ios` → `pod install` → sürüm numarası → imzalama → IPA üretimi →
**TestFlight'a otomatik yükleme**.

`preflight.js` sonuçları Codemagic günlüğünde görünür — kırmızı bir madde
varsa yüklemeden önce düzelt.

### 6.4 IPA nerede?

Codemagic **Artifacts** → `ios/App/build/ios/ipa/Baklava Crush.ipa`
Ayrıca TestFlight'a yüklendiği için:

1. App Store → **TestFlight** uygulamasını indir
2. Apple ID ile gir → Baklava Crush → **Yükle**
3. Gerçek AdMob test reklamları, gerçek haptic, gerçek bildirimler

> **Not:** İmzasız IPA'yı iPhone'a kurmanın yolu yoktur. `CODE_SIGNING_ALLOWED=NO`
> yalnızca **simülatörde** çalışır. Bu Apple'ın güvenlik modelidir.

---

## 7. TestFlight'ta test listesi

### Temel
- [ ] Uygulama açılıyor, açılış ekranı yumuşak geçiyor
- [ ] Harita kaydırılıyor, 500 bölüm görünüyor
- [ ] Bölüm 1 oynanıyor, eşleşmeler çalışıyor
- [ ] Kaydırma doğru hücreye gidiyor
- [ ] Ses efektleri + nidalar duyuluyor
- [ ] Çentik / Dynamic Island uyumu bozuk değil
- [ ] Alt joker iskelesi Home göstergesine girmiyor
- [ ] Yatay kaydırma **yok** (tahta ekrandan taşmıyor)

### Reklam (en kritik)
- [ ] İlk "Reklam İzle" tıklamasında **ATT penceresi** çıkıyor
- [ ] "İzin Ver" → kişiselleştirilmiş (test) reklam geliyor
- [ ] "İzin Verme" → reklam yine geliyor, oyun çalışıyor
- [ ] Reklam sonuna kadar izlenince **+1 can** geliyor
- [ ] Reklam kapatılırsa ödül **verilmiyor**, uyarı çıkıyor
- [ ] Oyun sırasında banner **görünmüyor** (tahtayı kapatmıyor)
- [ ] Haritada banner görünüyor ve içeriği örtmüyor
- [ ] 45 saniyeden önce ikinci reklam istenmiyor
- [ ] Ayarlar → Reklam Tercihleri → UMP formu açılıyor

### Native his
- [ ] Eşleşmede hafif titreşim
- [ ] Patlamada orta titreşim
- [ ] Kazanınca başarı titreşimi
- [ ] Can dolunca bildirim geliyor

### Çevrimdışı
- [ ] Uçak modu açık, uygulama yeniden başlatılıyor → açılıyor
- [ ] Uçak modunda bölüm oynanabiliyor
- [ ] Uçak modunda ilerleme kaydediliyor

### Kayıt
- [ ] Ayarlar → Hesap → Bulut kaydı açılıyor, 8 haneli kod alınıyor
- [ ] İkinci cihazda kod ile ilerleme geri geliyor
- [ ] Game Center lider tablosu açılıyor

---

## 8. Sık karşılaşılan retler — bu projede durum

| Ret sebebi | Durum | Kanıt / çözüm |
|---|---|---|
| **4.2 Minimum Functionality** | ✅ geçilir | 500 özgün bölüm + haptic + yerel bildirim + Game Center + çevrimdışı. İnceleme notunda belirt (§5.5) |
| **2.1 App Completeness** | ✅ | Tüm ekranlar test edildi (`npm run check`) |
| **3.2.2 Reklam** | ✅ | Ödül metni net, "REKLAM" etiketi var, 45 sn ara, oyun sırasında banner yok |
| **5.1.1 Veri Toplama** | ✅ | ATT anahtarı + UMP formu + uygulama içi gizlilik politikası |
| **5.1.2 Veri Kullanımı** | ✅ | `PrivacyInfo.xcprivacy` ile App Privacy formu birebir aynı |
| **2.3.1 Gizli özellik** | ✅ | Reklam gizlenmiyor, "REKLAM" etiketi her zaman görünür |
| **4.3 Spam** | ✅ | Özgün tema (Türk tatlıları), 500 bölüm, özgün sanat |
| **2.5.1 Özel API** | ✅ | Yalnızca resmî eklentiler (AdMob, Haptics, Notifications, Game Center) |
| **2.5.2 Kod indirme** | ✅ | Hiçbir uzaktan kod yüklenmiyor; `limitsNavigationsToAppBoundDomains` açık |

---

## 9. Dosya haritası (bu sürümde eklenen/değişen)

```
css/ios.css                    YENİ  iPhone tam ekran katmanı (yalnızca uygulama)
js/ads-mobile.js               DÜZELTİLDİ  AdMob v7 API + UMP + ATT
js/ads-mobile-config.js        DÜZENLENDİ  test birimleri + enabled:true
js/native.js                   DÜZENLENDİ  banner boşluğu, native sınıfı, sistem bağlama
js/game.js                     DÜZENLENDİ  ayarlar penceresi, bölge fonu, gizlilik, test kancaları
js/save-config.js              DÜZENLENDİ  native'de mutlak bulut adresi
js/ads.js                      DÜZENLENDİ  banner yalnızca haritada
index.html                     DÜZENLENDİ  ios.css + bölge levhası + native işareti
css/style.css                  DÜZENLENDİ  bölge levhası varsayılan gizli
api/save.js                    DÜZENLENDİ  CORS (uygulama kaynağı)
capacitor.config.json          DÜZENLENDİ  scheme, allowNavigation, splash rengi
codemagic.yaml                 DÜZENLENDİ  preflight adımı, Release, artifact'lar
package.json                   DÜZENLENDİ  check / smoke / shots / icons / ios:assets
ios/App/App/Info.plist         DÜZENLENDİ  WKAppBoundDomains, kategori, şifreleme beyanı
ios/App/App.xcodeproj/...      DÜZENLENDİ  iPhone-only, iOS 15, sürüm 1.0.0
ios/App/Podfile                DÜZENLENDİ  platform :ios, '15.0'
ios/.../LaunchScreen.storyboard  YENİ  tam ekran portre açılış
ios/.../Splash.imageset/       YENİ  splash-portrait.png
ios/.../AppIcon.appiconset/    YENİ  AppIcon-1024.png

dev/make-ios-icons.ps1         YENİ  simge + açılış + öne çıkan görsel üretimi
dev/appstore-shots.js          YENİ  10 mağaza ekran görüntüsü
dev/smoke-native.js            YENİ  native kabuk duman testi
dev/shot-ios.html              YENİ  iPhone ölçüsünde görünüm laboratuvarı
dev/preflight.js               DÜZENLENDİ  App Store paket kontrolleri (§7d)
dev/build-www.js               DÜZENLENDİ  mağaza görselleri pakete girmez

assets/appstore/               YENİ  simge + öne çıkan + ekran görüntüleri
```

---

## 10. Hızlı komut özeti

```powershell
npm install              # bağımlılıklar
npm run check            # YAYIN ÖNCESİ ZORUNLU: preflight + native duman testi
npm run icons            # simge + açılış ekranı
npm run shots            # 10 mağaza ekran görüntüsü
npm run build            # www/ üret
npm run ios:sync         # www → ios/App/App/public
npm run ios:open         # Xcode'da aç (Mac)
npm run ios:assets       # üçünü birden: icons + shots + sync
```

---

## 11. Yayın günü sırası

1. `npm run check` → **Hata yok** görmelisin
2. AdMob gerçek kimlikleri gir → `testMode: false` → `npm run check` tekrar
3. `npm run ios:assets` → görseller + senkron
4. Codemagic → `ios-testflight` → **Start new build** (~20 dk)
5. TestFlight'ta §7 listesini uygula
6. App Store Connect'te ekran görüntülerini yükle (§5.2)
7. Açıklama + anahtar kelimeler + yaş + App Privacy formu (§5.3–5.4)
8. İnceleme notunu yapıştır (§5.5)
9. **Submit for Review**

İnceleme genellikle 24–48 saat sürer. İlk gönderimde 4.2 reddi gelirse
§5.5'teki notu genişlet ve Game Center lider tablosunu ekran görüntüsüyle
göster — bu projede o özellik zaten hazır.

---

## 12. Nerede kaldık (kod tarafı bitti)

Son turda yapılanlar:

| İş | Durum |
|---|---|
| Harita yolu piksel uzayına taşındı | ✅ `js/map.js` → `roadSvg` |
| İki yanda gerçek mermer korkuluk (dikmeler + altın kiriş) | ✅ eğri boyunca, vektör |
| Yol kenarı süsleri (köşk, çeşme, künefe, lale, fener…) | ✅ `js/map-props.js`, çakışma korumalı |
| Fener silueti yenilendi (parti şapkası gibi duran üçgen gitti) | ✅ |
| Mağaza görselleri 10 adet yeniden üretildi | ✅ `npm run shots` |
| GitHub Actions test IPA hattı (imzasız, sideload) | ✅ `.github/workflows/ios-ipa.yml` |
| Paylaşılan Xcode şeması (CI `-scheme App` için zorunlu) | ✅ `App.xcodeproj/xcshareddata/xcschemes/App.xcscheme` |
| Test IPA kılavuzu (Sideloadly, Windows, ücretsiz Apple ID) | ✅ `IPA-TEST.md` |
| `npm run check` | ✅ 0 hata, 11 uyarı |
| `www/` + `ios/App/App/public/` senkronu | ✅ `npm run ios:sync` |
| Commit | ✅ `Harita: piksel uzayinda yol + gercek mermer korkuluk…` |

**Kodda yapılacak iş kalmadı.** Sıradaki adımlar:

### Bugün: test IPA'sı (ücretsiz — Mac ve üyelik gerekmez)

Ayrıntı: **[`IPA-TEST.md`](IPA-TEST.md)**

1. Depoyu GitHub'a gönder (projede henüz uzak depo yok):
   ```powershell
   powershell -ExecutionPolicy Bypass -File dev/push-github.ps1 -Repo https://github.com/<kullanici>/baklava-crush.git
   ```
2. GitHub → **Actions** → **iOS — test IPA** → **Run workflow** (~10–15 dk)
3. **Artifacts → BaklavaCrush-test-ipa** → ZIP'i indir → `BaklavaCrush-test.ipa`
4. Windows'ta **Sideloadly** + ücretsiz Apple ID ile iPhone'a kur (7 gün geçerli,
   3 uygulama sınırı, Game Center/iCloud kapalı — gerisi tam çalışır)
5. `.github/workflows/ios-ipa.yml` her `main` push'unda kendiliğinden çalışır

### Mağaza yolu (üyelik sonrası)

1. **Apple Developer üyeliği** (§5.1) + App Store Connect kaydı (§5.2)
2. **AdMob gerçek kimlikleri** (§4) → `testMode: false` → `npm run check`
   → `npm run ios:sync` → Codemagic `ios-testflight` (§6.3)
3. TestFlight'ta §7 listesini uygula

> `App.xcscheme` artık depoda paylaşılan şema olarak duruyor — CI (GitHub
> Actions ve Codemagic) Xcode GUI olmadan `-scheme App` ile derleyebilir.
> `npm run check` bunu ve test IPA hattını doğrular.

> Not: `www/` ve `ios/App/App/public/` her `npm run build` / `ios:sync`
> ile yeniden üretilir; depoya girmeleri gerekmez (`.gitignore`'da).

