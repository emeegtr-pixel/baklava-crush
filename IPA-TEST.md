# Baklava Crush — test IPA'sı (Windows + ücretsiz Apple ID)

> **Tek cümle:** IPA'yı GitHub Actions üretir (macOS gerekmez), Windows'ta
> **Sideloadly** ücretsiz Apple kimliğinle imzalar ve iPhone'a kurar.
> Apple Developer üyeliği ($99/yıl) **gerekmez**.

---

## 0. Neden burada derleyemiyorum?

iOS uygulaması yalnızca **Xcode** ile derlenir; Xcode yalnızca macOS'ta
çalışır. Windows'ta Swift derleyicisi, iOS SDK'sı, kod imzalama araçları
(`codesign`, `xcodebuild`) yoktur — bu bir eksik kurulum değil, Apple'ın
kapalı platform kuralıdır.

Bu yüzden iki parçalı yol kullanılır:

| Adım | Nerede | Ücret |
|---|---|---|
| 1. Derleme (imzasız `.ipa`) | GitHub Actions — macOS koşucusu | Ücretsiz |
| 2. İmzalama + kurulum | Windows + Sideloadly + ücretsiz Apple ID | Ücretsiz |

---

## 1. IPA'yı üret (tek seferlik kurulum, ~5 dakika)

### 1.1 Depoyu GitHub'a koy

Proje klasöründe henüz uzak depo tanımlı değil:

```powershell
cd "C:\Users\ENES GEMCİ\Documents\Varsayılan Proje\baklava-crash"

# github.com'da boş bir depo aç (ör. baklava-crush), sonra:
git remote add origin https://github.com/<kullanici>/baklava-crush.git
git branch -M main
git push -u origin main
```

> Depo **public** olursa GitHub Actions dakikaları sınırsız/ücretsizdir.
> Private depoda ayda 2.000 dakika vardır; bu derleme ~10–15 dk sürer.

### 1.2 Hattı çalıştır

1. GitHub'da depo → **Actions** sekmesi
2. Sol listede **iOS — test IPA**
3. Sağda **Run workflow** → **Run workflow**
4. ~10–15 dakika bekle (ilk çalıştırmada CocoaPods indirmeleri uzun sürer)
5. Çalışma bitince sayfanın altındaki **Artifacts** → **BaklavaCrush-test-ipa**
   → ZIP indir → içinden `BaklavaCrush-test.ipa` çıkar

`.github/workflows/ios-ipa.yml` içinde ne oluyor:

```
npm ci → node dev/preflight.js → npm run build → npx cap sync ios → pod install
→ xcodebuild (Release, iphoneos, CODE_SIGNING_ALLOWED=NO)
→ Payload/App.app → BaklavaCrush-test.ipa → artifact (14 gün)
```

`main` dalına her push'ta da otomatik çalışır.

---

## 2. iPhone'a kur (Windows)

### 2.1 Gerekenler

| | |
|---|---|
| Windows PC | ✅ elinde var |
| iPhone | iOS 15 veya üzeri, USB kablosu |
| Apple ID | **ücretsiz** hesap yeterli (mevcut Apple kimliğin olabilir) |
| Sideloadly | https://sideloadly.io (ücretsiz) |
| iTunes | Microsoft Store sürümü — iPhone sürücüleri için |

> iTunes'u yalnızca sürücü/aygıt tanıma için kuruyoruz. **Microsoft Store**
> sürümünü kur; klasik masaüstü sürümü Sideloadly ile çakışabilir.

### 2.2 Adımlar

1. **Sideloadly**'yi kur, aç
2. iPhone'u USB ile bağla, kilidini aç, **"Bu bilgisayara güven"** → Güven
3. **IPA** alanına indirdiğin `BaklavaCrush-test.ipa` dosyasını sürükle
4. **Apple ID** alanına Apple kimliğini yaz
5. **Start** → şifreni gir (iki adımlı doğrulama varsa uygulama sana kod sorar)
6. "Done" yazınca iPhone'da:
   **Ayarlar → Genel → VPN ve Cihaz Yönetimi → [Apple ID] → Güven**
7. Ana ekranda **Baklava Crush** → aç

İlk açılışta Apple, geliştirici sertifikasını doğrulamak için internet ister;
sonrasında oyun tamamen çevrimdışı çalışır.

### 2.3 Sonraki kurulumlar

Aynı IPA'yı yeniden kurmak için Sideloadly'de **Apple ID'yi hatırla** işaretli
kalabilir; sadece **Start** demen yeterli (yeniden imzalar).

---

## 3. Ücretsiz Apple ID'nin sınırları

| Sınır | Sonuç |
|---|---|
| **7 gün geçerlilik** | Süre bitince uygulama açılmaz → IPA'yı yeniden imzala |
| **3 yan yükleme uygulaması** | Aynı anda en fazla 3 tane; başka bir sideload varsa birini sil |
| **10 yeni App ID / 7 gün** | Sık yeniden imzalama haftalık sınırı aşabilir |
| **Game Center kapalı** | Lider tablosu ve başarımlar çalışmaz (hata vermez, sessizce atlanır) |
| **iCloud senkronu kapalı** | Cihazlar arası iCloud eşitleme yok; **8 haneli oyun kodu** ile taşıma çalışır |
| **Push bildirimi yok** | Zaten kullanmıyoruz |

Bu yüzden hat, imzasız derlemede `CODE_SIGN_ENTITLEMENTS=""` verir: ücretsiz
profilin imzalayamayacağı yetkiler paketten çıkarılır, kurulum hata vermez.

---

## 4. Test IPA'sında ne çalışır?

| Özellik | Durum |
|---|---|
| 500 bölüm, eşleştirme, jokerler, harita | ✅ |
| Dokunmatik + kaydırma | ✅ |
| Ses, nidalar, efektler | ✅ |
| **Haptic titreşim** | ✅ (gerçek cihaz) |
| **Yerel bildirim** (can doldu) | ✅ |
| **AdMob ödüllü reklam** | ✅ — Google'ın **test** reklamları |
| **ATT izin penceresi** | ✅ |
| **UMP reklam tercihleri** | ✅ |
| Bulut kayıt (`/api/save`) | ✅ internet varsa |
| Çevrimdışı oynama | ✅ |
| Game Center lider tablosu | ❌ ücretsiz imza |
| iCloud cihazlar arası eşitleme | ❌ ücretsiz imza |

Test reklamları gerçek gelir yazmaz, hesabı riske atmaz — inceleme ve
TestFlight için de aynı güvenli varsayılan geçerli.

---

## 5. Sorun giderme

| Belirti | Çözüm |
|---|---|
| Sideloadly iPhone'u görmüyor | iTunes (Store sürümü) kur, kabloyu değiştir, "Bu bilgisayara güven" |
| "Unable to sign" / "App ID limit" | Başka sideload uygulaması sil; 7 gün bekle veya farklı Apple ID |
| "Geliştirici uygulaması güvenilir değil" | Ayarlar → Genel → VPN ve Cihaz Yönetimi → Güven |
| Açılışta hemen kapanıyor | iOS 15+ olmalı; cihazı yeniden başlat, IPA'yı yeniden imzala |
| 7 gün sonra açılmıyor | IPA'yı Sideloadly ile yeniden kur (ücretsiz hesap sınırı) |
| Actions'ta `pod install` hatası | Yeniden çalıştır; CocoaPods CDN geçici olarak yavaş olabilir |
| Actions'ta `preflight` kırmızı | Günlükteki maddeyi düzelt — yayına engel eksik var |

---

## 6. Bugün IPA beklemeden denemek (5 dakika)

iPhone'da **Safari** → https://baklavacrush.com → Paylaş → **Ana Ekrana Ekle**.
Tam ekran açılır, 500 bölüm oynanır, ilerleme kaydedilir. Haptic, native
reklam ve bildirim çalışmaz — onlar için gerçek IPA gerekir.

---

## 7. Üyeliği aldıktan sonra

$99/yıl Apple Developer üyeliğiyle bu hattın yerini
[`IOS-APPSTORE.md`](IOS-APPSTORE.md) §6'daki **TestFlight** yolu alır
(`codemagic.yaml` → `ios-testflight`): 365 gün geçerlilik, Game Center açık,
App Store'a gönderim. Sideloadly'ye gerek kalmaz.

Ayrıca `codemagic.yaml` içindeki **`ios-adhoc`** workflow'u, üyelik varsa
doğrudan cihaza kurulabilen imzalı IPA üretir (cihaz UDID'i profil içinde
kayıtlı olmalı).
