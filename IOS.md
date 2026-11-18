# iOS / App Store Kılavuzu — Baklava Crush

> **Bu belge artık bir özettir.** Yayın için tek kaynak:
> **[`IOS-APPSTORE.md`](IOS-APPSTORE.md)** — iPhone düzeni, düzeltilen
> hatalar, App Store Connect alanları, inceleme notu ve test listesi orada.
>
> Aşağıdaki bölümler AdMob/ATT mimarisini anlatmaya devam eder.

Bu dosya, oyunu **App Store'da yayınlamak** ve **AdMob reklam onayını almak**
için gereken her şeyi sırayla anlatır.

> ⚠️ Web sitesindeki AdSense, App Store için geçerli **değildir**. iOS
> uygulamasında **Google AdMob** kullanılır. İkisi ayrı süreçlerdir; oyun
> ikisini aynı anda destekler (bkz. §6).

---

## 0. Ön koşullar

| Gereksinim | Not |
|---|---|
| **Mac + Xcode 16+** | iOS derlemesi için zorunlu. Mac yoksa §7'deki bulut derleme |
| **Apple Developer Program** | **$99/yıl** — başvuru 1–2 gün sürer |
| Node.js 18+ | ✅ kurulu (v24) |
| AdMob hesabı | admob.google.com (AdSense'ten ayrı ürün) |
| App Store Connect kaydı | developer.apple.com → App Store Connect |

---

## 1. Projeyi hazırla

```powershell
cd "C:\Users\ENES GEMCİ\Documents\Varsayılan Proje\baklava-crash"

npm install                # Capacitor + eklentiler (~1-2 dk)
npm run check              # yayın öncesi doğrulama (preflight + native duman testi)
npm run build              # www/ çıktısını üretir
npm run ios:sync           # www → ios/App/App/public
npm run ios:assets         # simge + mağaza görselleri + senkron (tek komut)
```

`npm run build` yalnızca gerekli dosyaları `www/` içine kopyalar
(`dev/build-www.js`). `node_modules`, `dev/`, `docs/`, `assets/appstore/`
pakete girmez.

---

## 2. Zorunlu iOS dosyaları

### 2.1 Privacy Manifest — **zorunlu**

Dosya hazır: `ios/App/App/PrivacyInfo.xcprivacy`

`npx cap add ios` sonrası bu dosyayı Xcode'da hedefe ekle:

1. Xcode → proje gezgini → **App** klasörüne sağ tık → *Add Files to "App"*
2. `ios/App/App/PrivacyInfo.xcprivacy` seç
3. **App** target → *Build Phases* → *Copy Bundle Resources* içinde göründüğünü doğrula

Bu dosya olmadan App Store yüklemesi **reddedilir** (Mayıs 2024'ten beri).

### 2.2 Info.plist eklemeleri

`ios/Info.plist.ekler.md` dosyasındaki anahtarları
`ios/App/App/Info.plist` içine ekle. En kritik üçü:

| Anahtar | Neden |
|---|---|
| `NSUserTrackingUsageDescription` | ATT izin penceresi metni — iOS 14.5+ **zorunlu** |
| `GADApplicationIdentifier` | AdMob uygulama kimliği |
| `SKAdNetworkItems` | Reklam ölçümü — eksikse gelir düşer |

ATT metni önerisi (dosyada hazır):
> "Reklamları ilgi alanlarına göre göstermek ve oyunu ücretsiz tutmak için izin veriyor musun?"

### 2.3 Uygulama kimliği

`capacitor.config.json` → `appId: "com.baklavacrush.app"`

App Store Connect'teki Bundle ID ile **aynı olmalı**.

---

## 3. AdMob kurulumu (reklam onayı)

### 3.1 AdMob hesabı

1. **admob.google.com** → Google hesabıyla giriş
2. **Ödeme → Ödeme bilgileri + Vergi bilgileri** doldur
   ⚠️ Bu adım tamamlanmazsa **reklam yayınlanmaz**, hesap onaylanmaz
3. **Uygulamalar → Uygulama ekle**:
   - Platform: **iOS**
   - Uygulama mağazada mı? → **Hayır** (henüz yayında değil)
   - Ad: `Baklava Crush`
4. **Reklam birimleri → Reklam birimi ekle**:

| Birim tipi | Ad | Nerede kullanılıyor |
|---|---|---|
| **Ödüllü** | `rewarded_can_hamle` | +1 can / +3 hamle |
| **Banner** | `banner_harita` | harita ve oyun ekranı altı |
| **Geçiş** | `interstitial_bolum` | bölüm sonu (isteğe bağlı) |

5. Her birimin **kimliğini** kopyala → `js/ads-mobile-config.js`

### 3.2 Kimlikleri gir

`js/ads-mobile-config.js` dosyasında:

```js
window.BAKLAVA_ADS_MOBILE = {
  enabled: true,                                    // AdMob hazır olunca
  appId: 'ca-app-pub-XXXXXXXXXXXXXXXX~YYYYYYYYYY',  // UYGULAMA kimliği (~ ile)
  units: {
    rewarded: 'ca-app-pub-XXXXXXXXXXXXXXXX/AAAAAAAAAA',  // BİRİM kimliği (/ ile)
    banner: 'ca-app-pub-XXXXXXXXXXXXXXXX/BBBBBBBBBB',
    interstitial: 'ca-app-pub-XXXXXXXXXXXXXXXX/CCCCCCCCCC'
  },
  testMode: false,        // mağazaya çıkarken false
  minGapSeconds: 45
};
```

> **Kimlik biçimleri karıştırılmasın:**
> - Uygulama kimliği: `ca-app-pub-1111111111111111~2222222222` (tilde)
> - Reklam birimi: `ca-app-pub-1111111111111111/3333333333` (slash)

Geliştirme sırasında Google'ın **test kimlikleri** zaten dosyada hazır
(`testUnits`). Gerçek kimlikleri girmeden de tüm akışı test edebilirsin —
test reklamı gösterir, gelir yazmaz, hesap askıya alınmaz.

### 3.3 app-ads.txt — AdMob doğrulaması

AdMob, uygulamanın sana ait olduğunu `app-ads.txt` ile doğrular:

1. `app-ads.txt` dosyasına **pub numaranı** yaz:
   ```
   google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
   ```
2. Web sitende kökte yayınla → `https://baklava-crush.vercel.app/app-ads.txt`
3. **App Store Connect** → uygulama → *App Information* →
   **Marketing URL** ve **Support URL** alanlarına `https://baklava-crush.vercel.app` yaz
   ⚠️ AdMob hangi siteye bakacağını bu alanlardan öğrenir
4. AdMob → **Uygulamalar → uygulama → Uygulama doğrulama** → *Doğrula*

---

## 4. ATT (App Tracking Transparency)

iOS 14.5+ için zorunlu. Kod tarafı **hazır** (`js/ads-mobile.js` →
`requestTracking()`), ilk reklamdan önce bir kez çağrılıyor.

Akış:
```
Oyun açılır
   ↓
İlk "Reklam İzle" tıklaması
   ↓
requestTrackingAuthorization()
   ↓
┌──────────────────┬──────────────────────────┐
│ Kullanıcı İZİN   │ Kullanıcı İZİN VERMEDİ   │
│ verdi            │                          │
├──────────────────┼──────────────────────────┤
│ Kişiselleştirilmiş│ Kişiselleştirilmemiş     │
│ reklam (yüksek   │ reklam (düşük CPM ama    │
│ CPM)             │ oyun çalışır, ödül gelir)│
└──────────────────┴──────────────────────────┘
```

App Store incelemesi bu pencereyi **test eder**. İzin penceresi görünmüyorsa
veya izin verilmeden uygulama çöküyorsa ret alırsın.

---

## 5. App Store incelemesi — kritik kurallar

### 5.1 Guideline 4.2 "Minimum Functionality" 🚨

Apple, **sadece web sitesini saran** uygulamaları reddeder. Bu kararı geçmek
için kodda **şunlar hazır**:

| Özellik | Dosya | Durum |
|---|---|---|
| **Çevrimdışı oynanabilirlik** | `sw.js` | ✅ test edildi: ağ kapalıyken 64/64 görsel yüklendi |
| **Haptic geri bildirim** | `js/native.js` | ✅ eşleşme/patlama/buton titreşimleri |
| **Yerel bildirim** | `js/native.js` | ✅ "Canların doldu!" bildirimi |
| **Durum çubuğu / güvenli alan** | `js/native.js` + config | ✅ |
| **Android geri tuşu** | `js/native.js` | ✅ |

Bunların en az 3'ü inceleme notunda belirtilmeli (bkz. §5.3).

### 5.2 Guideline 3.2.2 — reklam kuralları

| Kural | Sende |
|---|---|
| Reklam kapatılabilir olmalı | ✅ |
| Ödüllü reklamda ödül açıkça yazmalı | ✅ "Reklam İzle · +1 Can" |
| Reklam "REKLAM" olarak etiketlenmeli | ✅ |
| Reklam oyunu engellememeli | ✅ ağ yoksa sahneye düşer |
| Reklamlar arası makul süre | ✅ `minGapSeconds: 45` |
| Çocuklara yönelikse reklam kısıtı | ⚠️ yaş derecelendirmesi 12+ seç |

### 5.3 İnceleme notu (App Review Notes)

App Store Connect'te "Notes for Review" alanına şunu yaz:

```
Baklava Crush bir match-3 bulmaca oyunudur (500 bölüm).

İnceleme için notlar:
• Oyun tamamen ÇEVRİMDÖŞI çalışır (service worker ile önbelleğe alınmış).
  Ağ kapalıyken bile açılır ve oynanabilir — test etmek için uçak modunu
  açıp uygulamayı yeniden başlatın.
• Dokunma geri bildirimi (haptic) eşleşme, patlama ve butonlarda aktiftir.
• Can yenilendiğinde yerel bildirim gönderilir.
• Reklamlar Google AdMob ödüllü videodur. Ödül açıkça yazılıdır
  ("Reklam İzle · +1 Can"). Reklam atlanırsa ödül verilmez.
• ATT izni ilk reklamdan önce istenir; izin verilmezse
  kişiselleştirilmemiş reklam gösterilir.
• Uygulama hiçbir kişisel veri toplamaz; ilerleme yalnızca cihazda saklanır.

İletişim: <e-posta adresin>
```

### 5.4 App Privacy (gizlilik etiketi)

App Store Connect'te doldur:

| Soru | Yanıt |
|---|---|
| Veri topluyor musunuz? | **Evet** |
| Kullanılan veriler | *Identifiers → Device ID*, *Usage Data → Advertising Data* |
| Kullanım amacı | *Third-Party Advertising* |
| Kullanıcıyla ilişkilendirilmiş mi? | **Hayır** |
| İzleme (tracking) için kullanılıyor mu? | **Evet** |

---

## 6. Reklam önceliği (kod nasıl çalışıyor?)

`js/ads.js` üç katmanı sırayla dener — biri çalışmazsa sonrakine düşer:

```
"Reklam İzle" tıklandı
        │
        ▼
1) BaklavaAdMob (native iOS/Android)   ← App Store sürümünde bu
        │  yok / hazır değil
        ▼
2) BaklavaAdNetwork (web AdSense)      ← web sürümünde bu
        │  yok / onay yok
        ▼
3) Saray sahnesi (js/ads.js)           ← her zaman çalışan yedek
```

Yani:
- **Web sitesi** → AdSense (veya sahne)
- **App Store uygulaması** → AdMob (veya sahne)
- **Hiçbiri yoksa** → sahne. Oyun asla kilitlenmez.

Teşhis:
```js
BaklavaAdMob.status()      // native durumu
BaklavaAdNetwork.status()  // web durumu
BaklavaNative.isNative()   // kabukta mıyız
```

---

## 7. Mac yoksa: bulut derleme

| Yöntem | Ücret | Not |
|---|---|---|
| **Codemagic** | ücretsiz katman var | iOS imzalama otomatik, en kolay |
| **EAS Build (Expo)** | ~$0–30/ay | Capacitor ile de çalışır |
| **GitHub Actions + macOS runner** | ~$0.08/dk | En esnek, en çok kurulum |
| **Kiralık Mac (MacStadium)** | ~$50/ay | Tam kontrol |

Codemagic ile örnek akış:
1. Projeyi GitHub'a bağla
2. `codemagic.yaml` ekle (Capacitor iOS iş akışı)
3. App Store Connect API anahtarını yükle
4. Derle → otomatik TestFlight'a yükle

---

## 8. Yayın kontrol listesi

### Kod
- [ ] `npm install` çalıştı
- [ ] `npm run build` → `www/` 30 dosya
- [ ] `npx cap add ios` → `ios/` oluştu
- [ ] `npm run ios:sync`
- [ ] PrivacyInfo.xcprivacy Xcode'da hedefe eklendi
- [ ] Info.plist: ATT + GADApplicationIdentifier + SKAdNetwork
- [ ] Bundle ID `com.baklavacrush.app` ile App Store Connect eşleşiyor

### AdMob
- [ ] Ödeme + vergi bilgileri dolduruldu
- [ ] iOS uygulaması eklendi
- [ ] Ödüllü + banner birimleri oluşturuldu
- [ ] Kimlikler `js/ads-mobile-config.js` içinde
- [ ] `app-ads.txt` yayında + App Store Connect URL'leri girildi
- [ ] AdMob doğrulaması "Doğrulandı" durumda

### App Store
- [ ] Ekran görüntüleri: 6.7" (1290×2796) ve 6.1" (1179×2556) zorunlu
- [ ] Uygulama simgesi 1024×1024 (alfa kanalı **olmadan**)
- [ ] Açıklama + anahtar kelimeler
- [ ] Gizlilik Politikası URL: `https://baklava-crush.vercel.app/privacy`
- [ ] Yaş derecelendirmesi 12+ (reklam içeriyor)
- [ ] App Privacy formu dolduruldu
- [ ] İnceleme notu yazıldı (§5.3)
- [ ] TestFlight'ta gerçek cihazda test edildi

### Test edilecekler (gerçek cihazda)
- [ ] ATT penceresi ilk reklamda çıkıyor
- [ ] İzin verilince kişiselleştirilmiş reklam geliyor
- [ ] İzin verilmeyince oyun çalışmaya devam ediyor
- [ ] Ödüllü reklam sonunda +1 can geliyor
- [ ] Reklam kapatılırsa ödül verilmiyor, uyarı çıkıyor
- [ ] Uçak modunda oyun açılıyor ve oynanabiliyor
- [ ] Haptic titreşimler çalışıyor
- [ ] Can dolunca bildirim geliyor

---

## 9. Sık karşılaşılan retler ve çözümleri

| Ret sebebi | Çözüm |
|---|---|
| **4.2 Minimum Functionality** | Çevrimdışı + haptic + bildirim zaten var; inceleme notunda **kanıtla** belirt (§5.3). Ekstra: Game Center skor tablosu ekle |
| **2.1 App Completeness** | TestFlight'ta eksik ekran/kırık bağlantı bırakma |
| **3.2.2 Reklam** | Ödül metni net, "REKLAM" etiketi var, 45 sn ara var — yeterli |
| **5.1.1 Veri Toplama** | ATT penceresi görünmüyorsa ret. Info.plist anahtarını kontrol et |
| **5.1.2 Veri Kullanımı** | App Privacy formu ile PrivacyInfo.xcprivacy **tutarlı** olmalı |
| **2.3.1 Gizli özellik** | Reklamı gizleme; "REKLAM" etiketi her zaman görünsün |
| **4.3 Spam** | Kopya oyun değilsin; özgün tema + 500 bölüm var |

---

## 10. Dosya haritası (mobil)

```
package.json                      Capacitor bağımlılıkları + npm scriptleri
capacitor.config.json             native kabuk ayarları
manifest.webmanifest              PWA manifesti
sw.js                             çevrimdışı service worker
app-ads.txt                       AdMob uygulama doğrulaması
js/ads-mobile-config.js           AdMob kimlikleri  ← DÜZENLENECEK
js/ads-mobile.js                  AdMob köprüsü (ATT + ödüllü + banner)
js/native.js                      haptic, bildirim, durum çubuğu, geri tuşu
js/ads.js                         üç katmanlı reklam zinciri
ios/App/App/PrivacyInfo.xcprivacy gizlilik bildirimi (zorunlu)
ios/Info.plist.ekler.md           ATT + SKAdNetwork anahtarları
dev/build-www.js                  www/ çıktısı üreticisi
dev/preflight.js                  yayın öncesi doğrulama
```

---

## 11. Hızlı komut özeti

```powershell
npm install                 # bağımlılıklar
npm run build               # www/ üret
npx cap add ios             # ilk sefer
npm run ios:open            # Xcode'da aç
npm run preflight           # doğrulama
```
