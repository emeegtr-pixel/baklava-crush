# Yayın Kılavuzu — Vercel + AdSense

Bu dosya, Baklava Crush'u Vercel hesabından yayına almak ve Google AdSense
başvurusunu geçirmek için adım adım yolu verir. Kod tarafı hazırdır; sadece
**3 değer** girmen gerekir.

---

## 0. Ön koşullar

- Node.js 18+ (kurulu: v24)
- Vercel hesabı (ücretsiz plan yeterli)
- Bir Google AdSense hesabı
- Kendi alan adın ya da `*.vercel.app` adresi

---

## 1. Girmen gereken 3 değer

| Değer | Nerede | Ne yazacaksın |
|---|---|---|
| **Yayıncı ID** | `js/adsense-config.js` → `client` ve `ads.txt` | `ca-pub-` + 16 hane (AdSense → Hesap → Ayarlar) |
| **Ad slot** | `js/adsense-config.js` → `slots.banner` | Reklam birimi oluşturunca çıkan `data-ad-slot` numarası (yalnızca sayfa içi banner) |
| **E-posta** | `privacy.html` → bölüm 6 | Kendi iletişim adresin |

Örnek:

```js
// js/adsense-config.js
window.BAKLAVA_ADS = {
  client: 'ca-pub-1234567890123456',
  enabled: true,
  testMode: false,
  slots: { banner: '1234567890' }
};
```

```
# ads.txt
google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0
```

> `ads.txt` içindeki numara **pub-...** biçimindedir (ca- öneki yok), `client`
> ise **ca-pub-...** biçimindedir. İkisi aynı hesabın numarası olmalı.

---

## 2. Yayına alma (Vercel)

```powershell
cd "C:\Users\ENES GEMCİ\Documents\Varsayılan Proje\baklava-crash"

# tek seferlik giriş (tarayıcı açılır)
npx vercel login

# ilk yayın — sihirbaz çıkar
npx vercel --prod
```

Sihirbaz sorularına verilecek yanıtlar:

| Soru | Yanıt |
|---|---|
| Set up and deploy? | **Y** |
| Which scope? | kendi hesabın |
| Link to existing project? | **N** (yeni proje) |
| What's your project's name? | `baklava-crush` |
| In which directory is your code located? | **`./`** |
| Want to modify these settings? | **N** |

Sonraki yayınlar için tek komut yeterli:

```powershell
npx vercel --prod
```

Yayın adresi şöyle olur: `https://baklava-crush.vercel.app`
(Kullanılmışsa Vercel sonuna rastgele bir ek koyar; panelden değiştirebilirsin.)

### Yayın sonrası düzeltilecekler

Yayın adresin `baklava-crush.vercel.app` değilse şu üç dosyada alan adını güncelle:

- `robots.txt` → `Sitemap:` satırı
- `sitemap.xml` → `<loc>` satırları
- `js/adsense.js` → değişiklik yok (alan adına bağımlı değil)

---

## 3. Yayın öncesi doğrulama

```powershell
node dev/preflight.js
```

Kontrol ettikleri:

- Zorunlu dosyalar var mı (index.html, ads.txt, robots.txt, sitemap.xml, privacy.html, vercel.json)
- `ads.txt` ile `adsense-config.js` içindeki pub numarası **aynı mı**
- Şablon değerler (tümü sıfır pub, `ornek-alan.com`) kaldı mı
- `enabled`/`testMode` tutarlı mı (yayında `enabled:true`, `testMode:false`)
- JS dosyalarının sözdizimi sağlam mı
- Tatlı görsellerinin hepsi mevcut mu (7 adet)
- `dev/` ve `docs/` klasörleri robots'ta kapalı mı

Hatalı bir şey varsa kırmızı satır yazar ve çıkış kodu 1 olur.

---

## 4. AdSense başvurusu

AdSense, sitenin **canlı ve içerikli** olmasını ister. Bu oyun bunu karşılar
ama sırayı doğru kurmak önemlidir:

1. **Siteyi yayına al** (yukarıdaki `npx vercel --prod`).
2. AdSense → **Siteler** → *Site ekle* → `baklava-crush.vercel.app` (veya alan adın).
3. AdSense sana bir **doğrulama** yöntemi verir:
   - **ads.txt yöntemi** (önerilen): `ads.txt` zaten hazır; yayında
     `https://alan-adin/ads.txt` açılıp `google.com, pub-..., DIRECT, f08c47fec0942fa0`
     satırını gösteriyorsa doğrulama birkaç saat içinde geçer.
   - **Meta etiketi / HTML dosyası yöntemi** seçilirse AdSense'in verdiği kodu
     `index.html` `<head>` bölümüne ekle.
4. **İnceleme** 1–14 gün sürer. Onay e-postası gelince:
   - `js/adsense-config.js` → `enabled: true`, `testMode: false`
   - istersen `slots.banner` numarasını gir
   - `npx vercel --prod` ile yeniden yayınla

Onaya kadar `enabled: false` kalması **bilinçli**: Google, onaylanmamış bir
sitede reklam isteğini ihlal sayar. Kapalıyken oyun kendi "saray reklamı"
sahnesini oynatır, hiçbir şey bozulmaz.

### Onay şansını artıran noktalar

- ✅ `privacy.html` var (AdSense şartı)
- ✅ `ads.txt` var
- ✅ Ödüllü reklamın ödülü gerçekten veriliyor, ödül ekranı var
- ✅ İçerik özgün (oyun + tasarım dokümanı), kopya değil
- ⚠️ **Trafik**: başvurudan önce siteye birkaç gerçek ziyaretçi gelmesi iyi olur
  (sosyal medya, arkadaş çevresi). Sıfır trafikli siteler sık reddedilir.
- ⚠️ **Alan adı**: `*.vercel.app` alt alanıyla onay almak zordur; kendi alan
  adın varsa Vercel → Domains'ten bağla (ücretsiz SSL gelir).

---

## 5. Reklam akışı nasıl çalışıyor?

```
Oyuncu "Reklam İzle · +1 Can" der
        │
        ▼
js/ads.js  tryNetwork('life')
        │
        ├─ BaklavaAdNetwork.ready()?  ─── HAYIR ──► kendi sahnesi (30 sn, ödül gerçek)
        │                                            [öadevli sahne, kota işler]
        └─ EVET ─► ensureConsent()
                     ├─ onay yok → izin bandı, sahne oynatılır
                     └─ onay var → showReward()
                                     │
                                     ├─ adViewed   → ödül ver
                                     ├─ adDismissed→ ödül yok, uyarı
                                     └─ adBreakDone(viewed) → ödül ver
                                          │
                                          └─ hata/zaman aşımı (45 sn)
                                               ▼
                                        sahneye düş, oyun kilitlenmez
```

Önemli güvenlikler:

- **Ödül yalnızca** `adViewed` ya da `breakStatus: 'viewed'` geldiğinde verilir.
- Reklam kapatılırsa ödül verilmez, oyuncu bilgilendirilir.
- Ağ çökerse/zaman aşımı olursa oyun **kendi sahnesine düşer** — oyuncu
  asla kilitlenmez.
- 45 saniyelik emniyet zamanlayıcısı, geri çağrı gelmezse akışı serbest bırakır.

---

## 6. Gizlilik / onay (GDPR)

- Reklam betiği **yalnızca** kullanıcı izin bandından "Kabul et" derse yüklenir.
- Karar `localStorage['baklavaCrush.consent']` içinde tutulur (`granted`/`denied`).
- Onay verilmezse reklam istenmez; oyun kendi sahnesini gösterir.
- `privacy.html` iki dilli (TR/EN) ve Google/üçüncü taraf bağlantılarını içerir.

Gerçek bir CMP (ör. Google Funding Choices) gerekiyorsa `ensureConsent()`
fonksiyonunu CMP çağrısıyla değiştirmek yeterlidir; geri kalan akış aynı kalır.

---

## 7. Sık karşılaşılan sorunlar

| Belirti | Sebep / çözüm |
|---|---|
| `npx vercel` "not logged in" | `npx vercel login` çalıştır |
| Yayında reklam çıkmıyor | `enabled:true` + `testMode:false` + gerçek pub ID + onay bandında "Kabul et" |
| `ads.txt` "bulunamadı" | Dosya kökte mi? `https://alan-adin/ads.txt` doğrudan açılmalı |
| AdSense "içerik yetersiz" | Trafik artır, birkaç bölüm/SSS metni ekle, tekrar başvur |
| Konsolda `adsbygoogle.push` hatası | Reklam betiği yüklenmeden push ediliyor; sayfayı yenile (betik `onload` sonrası push ediyor) |
| Ödül gelmiyor ama reklam oynadı | `adViewed` gelmemiş; `BaklavaAdNetwork.status()` ile teşhis et |

Teşhis için tarayıcı konsolunda:

```js
BaklavaAdNetwork.status()
// { enabled, configured, testMode, active, script, consent, lastBreakAgoSec }
```

---

## 8. Yayın kontrol listesi

- [ ] `js/adsense-config.js` içinde gerçek `client`
- [ ] `ads.txt` içinde aynı `pub-` numarası
- [ ] `privacy.html` içinde gerçek e-posta
- [ ] `node dev/preflight.js` → tüm satırlar yeşil
- [ ] `npx vercel --prod` → yayın adresi alındı
- [ ] `https://.../ads.txt` ve `https://.../robots.txt` açılıyor
- [ ] Mobilde (telefon) bir bölüm oynandı, sesler çalışıyor
- [ ] AdSense'e site eklendi, doğrulama geçti
- [ ] Onay gelince `enabled:true`, `testMode:false`, yeniden yayın
