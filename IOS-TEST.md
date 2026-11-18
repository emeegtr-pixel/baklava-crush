# iOS test kılavuzu — IPA olmadan bugün denemek

> **Not:** Bu belge 2024 sürümünden kalmıştır; yeni iPhone sürümü için
> **[`IOS-APPSTORE.md`](IOS-APPSTORE.md)** §7 ve §11'i kullan.
>
> Tarayıcıda uygulama görünümünü **artık** şu adresten deneyebilirsin:
> `http://localhost:8765/?nativePreview=1` (yalnızca yerel adreste çalışır)

Windows'ta IPA üretilemez (Apple'ın derleyicisi macOS'a bağlı). Ama üç yolla
**bugün** test edebilirsin. Üçüncü yol (PWA) gerçek iPhone deneyimine en
yakınıdır ve 5 dakikada kurulur.

---

## ⚡ Yol 1 — Hemen, telefonda (PWA) · IPA gerekmez

Oyun zaten PWA olarak yayınlandı. iPhone'da:

1. **Safari** ile aç → https://baklava-crush.vercel.app
2. Alt ortadaki **Paylaş** düğmesi (□↑)
3. **Ana Ekrana Ekle** → *Ekle*
4. Ana ekranda **Baklava Crush** simgesi görünür
5. Aç → tam ekran, tarayıcı çubuğu yok, uygulama gibi

**Ne test edebilirsin:**

| Özellik | PWA'da çalışır mı |
|---|---|
| Oyunun tamamı (500 bölüm) | ✅ |
| Dokunmatik kontrol, kaydırma | ✅ |
| Ses efektleri + nidalar | ✅ |
| Çevrimdışı oynama | ✅ (service worker) |
| İlerleme kaydı | ✅ |
| Tam ekran, çentik uyumu | ✅ |
| **Haptic titreşim** | ❌ (yalnızca native) |
| **AdMob reklamı** | ❌ (yalnızca native) |
| **Yerel bildirim** | ❌ (yalnızca native) |

> ⚠️ iOS'ta 7 gün kullanılmayan PWA önbelleği temizlenebilir; bu bir Apple
> kısıtıdır ve native uygulamada yoktur.

---

## ⚡ Yol 2 — Simülatörde (Mac varsa, 10 dakika)

```bash
npm ci
npm run build
npx cap sync ios
cd ios/App && pod install --repo-update
npx cap open ios          # Xcode açılır
```
Xcode'da üstte bir iPhone simülatörü seç → **⌘R** (Run).

Simülatörde AdMob **test reklamları** çalışır (gerçek gelir yazmaz).

---

## ⚡ Yol 3 — Gerçek IPA (bulut derleme, ~20 dakika)

Mac gerekmez; Codemagic bulutta derler.

### 3.1 Gerekenler

| Ne | Nereden | Ücret |
|---|---|---|
| Apple Developer Program | developer.apple.com | **$99/yıl** |
| Codemagic hesabı | codemagic.io | ücretsiz katman var |
| GitHub deposu | projeyi push et | ücretsiz |

### 3.2 Apple Developer → sertifika + profil

1. **developer.apple.com** → *Certificates, Identifiers & Profiles*
2. **Identifiers** → `+` → App ID:
   - Bundle ID: `com.baklavacrush.app`
   - Capability: *Push Notifications* gerekmez, *In-App Purchase* gerekmez
3. **Certificates** → `+` → **Apple Distribution**
   - CSR oluştur, sertifikayı indir → `.p12` olarak dışa aktar (şifre koy)
4. **Profiles** → `+` → **App Store** → App ID `com.baklavacrush.app` → sertifika → **Download**
5. **App Store Connect** → *Apps* → `+` → New App:
   - Platform: iOS
   - Name: Baklava Crush
   - Bundle ID: `com.baklavacrush.app`
   - SKU: `baklavacrush001`

### 3.3 Codemagic kurulumu

1. **codemagic.io** → GitHub ile giriş
2. **Add application** → depoyu seç → *codemagic.yaml* dosyasını otomatik bulur
3. **Teams → Code signing identities** → yükle:
   - Apple Distribution `.p12` + şifresi
   - Provisioning profile
4. **Environment variables** → `SUPPORT_EMAIL` = e-posta adresin
5. **Integrations → App Store Connect** → API anahtarı:
   - App Store Connect → *Users and Access* → *Integrations* → App Store Connect API
   - `Issuer ID`, `Key ID`, `.p8` anahtarı indir
   - Codemagic'e yükle, adı: `BaklavaCrushASC`
6. Workflow seç → **ios-testflight** → **Start new build**

### 3.4 IPA nerede?

Derleme bitince Codemagic **Artifacts** bölümünde:

```
ios/App/build/ios/ipa/Baklava Crush.ipa
```

Ayrıca `submit_to_testflight: true` olduğu için IPA otomatik **TestFlight**'a
yüklenir. TestFlight'tan telefonuna kurup gerçek cihazda test edebilirsin:

1. App Store → **TestFlight** uygulamasını indir
2. Apple ID ile giriş
3. Baklava Crush'u **Yükle**
4. Aç — gerçek AdMob test reklamları, gerçek haptic, gerçek bildirimler

> 💡 **Hızlı alternatif:** `ios-adhoc` workflow'u ile üretilen IPA'yı
> [Diawi](https://www.diawi.com) gibi bir servise yükleyip link olarak
> telefonuna gönderebilirsin. Ancak cihazının UDID'i provisioning profile
> içinde kayıtlı olmalı.

---

## 3.5 İmzasız IPA'yı cihaza kurmanın yolu YOK

Apple, imzasız hiçbir uygulamayı çalıştırmaz. `CODE_SIGNING_ALLOWED=NO` ile
üretilen `.app` yalnızca **simülatörde** çalışır, telefonda çalışmaz.

Bu yüzden gerçek cihaz testi için **mutlaka** Apple Developer Program üyeliği
gerekir ($99/yıl). Bu bir kod kısıtı değil, Apple'ın güvenlik modelidir.

---

## Ne test edilmeli (gerçek cihazda)

### Temel
- [ ] Uygulama açılıyor, açılış ekranı yumuşak geçiş yapıyor
- [ ] Harita 500 bölüm kaydırılıyor
- [ ] Bölüm 1 oynanıyor, eşleşmeler çalışıyor
- [ ] Kaydırma ve dokunma doğru hücreye gidiyor
- [ ] Ses efektleri + nidalar duyuluyor
- [ ] 🗣 düğmesi nidayı kapatıyor
- [ ] Çentik/ada uyumu bozuk değil

### Reklam (en kritik)
- [ ] İlk "Reklam İzle" tıklamasında **ATT penceresi** çıkıyor
- [ ] "İzin Ver" → kişiselleştirilmiş test reklamı geliyor
- [ ] "İzin Verme" → reklam yine geliyor, oyun çalışıyor
- [ ] Reklam sonuna kadar izlenince **+1 can** geliyor
- [ ] Reklam kapatılırsa ödül **verilmiyor**, uyarı çıkıyor
- [ ] 45 saniyeden önce ikinci reklam istenmiyor

### Native his
- [ ] Eşleşmede hafif titreşim
- [ ] Patlamada orta titreşim
- [ ] Kazanınca başarı titreşimi
- [ ] Can dolunca bildirim geliyor

### Çevrimdışı
- [ ] Uçak modu açık, uygulama yeniden başlatılıyor → açılıyor
- [ ] Uçak modunda bölüm oynanabiliyor

---

## Durum özeti

| Test yolu | Süre | Gereken | Bugün mümkün? |
|---|---|---|---|
| **PWA (Safari → Ana Ekrana Ekle)** | 5 dk | iPhone | ✅ **Evet** |
| Simülatör | 15 dk | Mac + Xcode | Mac varsa |
| Codemagic → TestFlight | ~1 gün kurulum + 20 dk derleme | $99/yıl + GitHub | Üyelik sonrası |
| Codemagic → ad-hoc IPA | aynı | $99/yıl + UDID | Üyelik sonrası |
