# Baklava Crush 👑

**Sarayın Büyülü Lezzetleri** — Türk tatlıları temalı, 500 bölümlük bir
"üç eşleştir" (match-3) bulmaca oyunu. Beyaz mermer, gümüş ve altın işlemeli
saray estetiği; gerçek 3D tatlı render'ları; ödüllü reklam ekonomisi.

![masaüstü harita](docs/desktop-map.png)
![oyun ekranı](docs/desktop-game.png)

## Nasıl açılır

Tamamen çevrimdışı çalışır; kurulum gerekmez.

```powershell
# Seçenek 1: index.html'e çift tıkla

# Seçenek 2: yerel sunucu (önerilir)
python -m http.server 8765
# ya da Node ile
npx serve .
```

Ardından tarayıcıda `http://localhost:8765` adresini aç.

## Yeni kimlik: Altın & Gümüş İhtişam

- **Zemin:** parlak beyaz / kırık beyaz, hafif dokulu mermer + ince altın
  damask kabartması.
- **Çerçeveler:** tahta çerçevesi gümüş tabanlı, altın işlemeli çift kenarlı;
  HUD ve cüzdan kartları gümüş zemin üzerine altın yazı.
- **Tatlılar:** asil açık zemin üzerinde parlak, "mücevher gibi" öne çıkar.
- Uçuşan **altın varak ve gümüş toz** arka planı canlandırır.

## Can ve reklam stratejisi

| Öğe | Kural |
|---|---|
| Can | 5 kalp; her kayıpta −1; cüzdanda kalp dizisi olarak görünür |
| Yenilenme | 30 dakikada 1 kalp, geri sayımlı |
| **Canın Tükendi!** | can 0 olunca altın-gümüş işlemeli pencere: *Sarayın kapıları kapanıyor!* |
| **Reklamla +1 can** | 30 sn ödüllü reklam sonunda anında 1 kalp (günde 10 hak) |
| **Reklamla +3 hamle** | hamle bitince "Oyun Bitti" demeden önce, bölüm başına 1 kez |
| Alternatif | 200 altın → 5 can, 60 altın → 1 can |

![can penceresi](docs/ads-lives.png)

Reklam sahnesi gerçek bir ağ olmadan çalışır (saray temalı yaratıcı + sayaç +
altın ilerleme çubuğu). Gerçek bir SDK bağlamak için tek giriş noktası:
`js/ads.js` → `play()`. Test için adres çubuğuna `?adSecs=5` ekleyebilirsin.

## Öne çıkanlar

- **500 bölüm, 5 bölge:** Saray Bahçesi (1–50) → Şerbet Odası (51–120) →
  Baklava Atölyesi (121–220) → Kervansaray Yolu (221–350) → Sultanın
  Sofrası (351–500). Her 10. bölüm kurukafalı, 500. bölüm "Son Ziyafet".
- **Hikâye — "Sarayın Büyülü Lezzetleri":** Yüzyıl Şöleni'ne on gün kala
  Tarçın Rüzgârı sarayın on tarif parşömenini diyarlara savurur. Oyuncu,
  Başşerbetçi Nida'nın rehberliğinde Sarayın yeni Tatlı Ustası olarak altın
  yoldan geçer. İlk açılışta üç sayfalık önsöz; her diyara girişte o diyarın
  perdesi (parşömen + Nida'nın öğüdü); diyarın son bölümünü bitirince
  "parşömen toplandı" töreni; haritadaki **Hikâye** düğmesiyle 10 parşömen,
  karakterler ve ilerleme gösterilen **Hikâye Defteri** (`js/story.js`).
  Her yüzeyin kendi tasarımı var: önsöz gece kadifesi masal kitabı (illüstrasyonlu
  sayfalar), diyarda ahşap rulolu parşömen + o diyarın tablosu + perdeye özel
  renk ve mühür (10 farklı renk/amblem), kapanışta renkli berat (finalde altın
  ışınlar), defterde deri kaplı kitap + parşömen rafı + renkli portreler.
- **Bölüm 1 — eğitim bölümü (`js/tutorial.js`):** İlk oynayışta 1. bölüm
  sabit 7×7 tahtayla açılır ve tahtanın üstündeki koç kartı üç hedefi
  öğretir: **Eşleştir** → **Dörtlü Yap** (dörtlü sıra Şerbet Fıskiyesi doğurur)
  → **Özel Tatlıyı Kullan** (satırı süpürür). Her adımda doğru iki karo altın
  kesikli halkayla ışıldar; oyuncu başka geçerli bir hamle yapsa da ilerleme
  sayılır, tahtada dörtlü kuracak hamle kalmazsa koda ekilir; "Atla" ile
  geçilebilir. Bölüm penceresinde başlangıç jokeri seçimi gizlenir, "Eğitim"
  rozeti görünür. Eğitim bir kez bitince (ya da bölüm kazanılınca) kaydedilir.
- **Şenlik çarpanı (ilk 20 bölüm):** Puanlar ve bölüm hedefleri birlikte
  katlanır — 1–3. bölüm ×2,5, 4–6 ×2, 7–10 ×1,6, 11–20 ×1,3; 1. bölüm ayrıca
  cömert hedefli (11.400, ×2,5; 3★ eşiği 16.500 — ipucuyla oynayan bot bile
  19.350 yapar). Puan bandında "×2,5 ŞENLİK"
  rozeti görünür, puan baloncukları kehribar tonunda gelir; zorluk (hedef ÷
  çarpan) korunur. Bonus bölümler ve Günün Meydan Okuması çarpansızdır.
- **Gaza getirme (oyuncuyu içeride tutma):**
  - **Şenlik Ateşi** — puan bandının altındaki bar temizlenen karolarla
    dolar (özel tatlı +3, kombo bonusu); dolunca **3 hamle boyunca puanlar ×2**
    (şenlik çarpanıyla üst üste: 1–3. bölümde ×5). Ateşi yakan hamle sayılmaz,
    geri al barı sıfırlar; bar dolarken/yanarken metin ve ışıma değişir.
  - **Kazanma serisi** — art arda galibiyet "Seri ×N" çipiyle kazanma
    penceresinde görünür ve her adımda altın bonusu verir (+5, +10, …, en çok
    +30); kaybedince sıfırlanır, en iyi seri kayıtta kalır.
  - **YENİ REKOR!** — bölümün önceki en iyi puanı geçilince fark ile birlikte
    altın şerit; **yıldız kutlaması** — 2★/3★ eşikleri aşılınca zıplayan yıldız
    işareti + "İkinci/Üçüncü yıldız!" bildirimi.
  - **"Az kaldı!" teşviki** — kayıp penceresinde hedefin %80+'ine ulaşıldıysa
    ya da 1–3 parça kaldıysa (sipariş dahil) "Bir hamlede daha sürer!" notu.
- **7 tatlı (yalnızca senin render'ların), 8 tahta şekli**, bölgeye göre
  5–7 tatlı türü: baklava, fıstıklı lokum, fıstık ezmesi, künefe, kestane,
  tulumba, revani.
- **Özel taşlar (tatlı komboları):** 4'lü sıra → **Şerbet Fıskiyesi** (satır
  ya da sütun), 2×2 kare → **Kare Baklava** (5×5), L/T 5'li → **Közde Künefe**
  (3×3 iki kez), düz 5'li → **Altın Tepsi** (o türün tamamı). İki özel taş
  birleşince: Şerbet Kavşağı, Çifte Şerbet, Közde Şölen (5×5), Baklava
  Sofrası (7×7), Şerbet Fışkırması (üç hat), Baklava Fıskiyesi, Saray
  Ziyafeti ve Sultan Sofrası (iki Altın Tepsi → tüm tahta).
- **4 engel:** buzlu tatlı (ince/kalın buz; eşleşince buz çözülür), tarihi
  zincir (köşe menteşeli gümüş halka çerçeve), karamel barikat (sınırlı
  yayılma), kaya şekeri (2 vuruş).
- **4 hedef türü:** puan, engel temizleme, kaymak düşürme, zamana karşı.
- **6 joker:** Saray Merdanesi, Közde Kahve, Şerbet Yağmuru, Altın Tepsi,
  Fıstık Havanı, Ekstra Hamle Kahvesi.
- **Denge, veriyle:** tüm seviyeler otomatik oyuncu simülasyonuyla kalibre
  edildi (bkz. `DESIGN.md` §9).
- **Gizli "Sultan Sevgisi" bonus bölümleri:** 50, 100, 200, 350 ve 500.
  bölümü **3 yıldızla** bitirince açılan ödül bölümleri (bol hamle, cömert
  yıldız, 120–240 altın).
- **"Altın Sultanlık" etiketi:** 3 yıldızlı bölümler haritada altın madalyon
  ve parlayan taç rozetiyle işaretlenir.
- **10 dünyalı kıvrımlı Saray Haritası:** her dünyaya özgü mimari sahne,
  altın mermer yol, sabit üst menü, bölüm başlangıç penceresi.

## Efektler ve ses

- **Efekt reformu:** her eşleşmede altın/gümüş yıldız simleri ve ışık
  hüzmeleri; şerbetli patlamada altın dalga + gümüş çekirdek; künefe
  bombasında fırın buharı, közler ve fıstık tozu; zincirde gümüş halka
  kırıkları; buzlu tatlıda buz kırığı; büyük komboda varak konfeti, havai fişek ve
  tüm tahtayı yıkayan altın ışık.

  ![kombo efekti](docs/fx-combo.png)

- **Ses paketi:** tamamı Web Audio ile sentezlenir — tatlı dokusuna göre
  çıtırtı/puf/şangır, darbuka-tef-kanun zafer, portamento'lu hüzünlü ney.
- **Nida sesleri:** konuşan anlatıcı yok — her pazarda aynı okunan, **sözsüz,
  tok erkek vokal nidaları** (Hah! / Ohh! / Aha! / Hmm…, zaferde "Ha-ha-haa!").
  Tamamı Web Audio ile sentezlenir; göğüs rezonanslı, hafif saray yankılı.
  Cüzdandaki 🗣 düğmesiyle açılıp kapanır. Tek tek dinlemek için
  `dev/nida.html` laboratuvarını aç.

- **Hesap ve bulut kayıt:** profil rozetinden hesap aç → 8 haneli oyun kodu →
  yeni cihazda kod ile aynı ilerlemeye dön. Çakışmada **hiçbir ilerleme
  kaybolmaz** (seviye/yıldız/joker maksimumla birleşir). Ayrıntı: `ACCOUNT.md`
- **Game Center (iOS):** Apple kimliğiyle otomatik eşitleme (iCloud
  anahtar-değer deposu) + lider tablosu. Xcode yetkileri hazır.

## Mobil (App Store / AdMob)

Oyun iOS ve Android kabuğunda tam ekran bir uygulama gibi çalışacak şekilde
hazırlanmıştır:

```powershell
npm install
npm run check          # yayın öncesi doğrulama (preflight + native duman testi)
npm run ios:assets     # simge + mağaza görselleri + www → public senkronu
npm run ios:open       # Xcode'da aç (Mac gerekir)
```

- **iPhone düzeni:** tek ekrana sığan Candy Crush benzeri akış — hamle/puan
  şeridi, hedefler, tahta, bölge levhası, joker iskelesi. Çentik ve Home
  göstergesi için gerçek güvenli alan boşlukları kullanılır
  (`css/ios.css`, yalnızca native kabukta devreye girer — web etkilenmez).
- **Bölge sahnesi:** uzun telefonlarda tahtanın çevresi o bölgenin saray
  resmiyle dolar; ekran "boş" durmaz.
- **Reklam zinciri:** native AdMob → web AdSense → saray sahnesi (biri yoksa
  sonrakine düşer, oyun asla kilitlenmez)
- **ATT** (iOS 14.5+ izin), **Google UMP** (AB rızası), **Privacy Manifest**,
  **SKAdNetwork** ve **app-ads.txt** hazır
- **Banner yalnızca haritada** — oyun sırasında tahtayı kapatmaz (App Store 3.2.2)
- **Çevrimdışı oynanabilirlik** — App Store 4.2 reddini önleyen kanıt
- **Native his:** dokunsal titreşim (haptic), can dolunca yerel bildirim,
  durum çubuğu ve güvenli alan uyumu
- **Game Center** lider tablosu + iCloud ile cihazlar arası eşitleme
- **Bulut kayıt** native kabukta mutlak adres + CORS ile çalışır

AdMob kimlikleri: `js/ads-mobile-config.js` (Google test kimlikleri hazır;
`testMode:true` iken inceleme ve TestFlight'ta reklamlar gerçekten çalışır).

**Test IPA'sı (ücretsiz, Mac gerekmez):** [`IPA-TEST.md`](IPA-TEST.md) —
GitHub Actions imzasız IPA üretir, Windows'ta Sideloadly ücretsiz Apple ID ile
imzalar. Tek seferlik kurulum, sonra her sürümde tek tık.

**Tam yayın kılavuzu: [`IOS-APPSTORE.md`](IOS-APPSTORE.md)** — düzeltilen
hatalar, App Store Connect alanları, inceleme notu, test listesi.

## Yayın (Vercel + AdSense)

Proje Vercel'e olduğu gibi yayınlanabilir (statik site, derleme gerekmez).

```powershell
npx vercel login          # tek seferlik
npx vercel --prod         # yayınla
```

Yayından önce **tek bir dosyayı** düzenle: `js/adsense-config.js` (yayıncı ID).
`ads.txt` içindeki `pub-` numarası da aynı olmalı. Ardından doğrula:

```powershell
node dev/preflight.js
```

**Bulut kayıt için** (isteğe bağlı, oyun hafızası): Upstash Redis kurup
`UPSTASH_REDIS_REST_URL` ve `UPSTASH_REDIS_REST_TOKEN` ortam değişkenlerini
Vercel'e ekle — ayrıntı `ACCOUNT.md`. Eklenmezse oyun yerel kayda düşer.

AdSense onayına kadar `enabled: false` bırakılır; bu sırada oyun kendi
"saray reklamı" sahnesini oynatır. Onay gelince `enabled: true` +
`testMode: false` yapıp yeniden yayınla.

Ayrıntılı adım adım kılavuz: [`DEPLOY.md`](DEPLOY.md).

## Hesap ve bulut kayıt

Oyun hafızası üç katmanlıdır — en alt katman her zaman çalışır:

| Katman | Nerede | Ne zaman |
|---|---|---|
| **Yerel** | `localStorage` | Her zaman, çevrimdışı |
| **Bulut** | `/api/save` + Upstash Redis | Hesap açıldıysa |
| **Game Center** | iOS: iCloud anahtar-değer deposu | Apple kimliğiyle giriş |

**Kullanım:** sağ üstteki profil rozetine dokun → *Bulut Kaydı Başlat* → ad gir
→ 8 haneli **oyun kodu** al. Yeni cihazda *Kod ile Bağlan* → ilerleme geri gelir.

**Çakışma çözümü:** iki cihaz farklı ilerlemedeyse hiçbiri ezilmez; seviye,
yıldız, altın, joker ve bonuslar **maksimumla birleştirilir**.

**İnternet gerekmez:** *Kayıt Kodu ile Taşı* uzun bir metin kodu üretir,
yeni cihazda yapıştırınca aynı ilerleme yüklenir.

### Bulut sunucusunu açmak (ücretsiz)

1. [upstash.com](https://upstash.com) → Redis → Create Database (ücretsiz katman)
2. REST API sekmesinden iki değeri kopyala
3. Vercel → Settings → Environment Variables:
   ```
   UPSTASH_REDIS_REST_URL   = https://xxx.upstash.io
   UPSTASH_REDIS_REST_TOKEN = AXxx...
   ```
4. Yeniden yayınla → `npx vercel --prod`

Değişkenler yoksa `/api/save` 503 döner ve oyun yerel kayda düşer —
hiçbir şey bozulmaz.

Ayrıntılar: [`ACCOUNT.md`](ACCOUNT.md)

## Nasıl oynanır

Aynı tatlıdan üç veya daha fazlasını yan yana getir — dokun, kaydır ya da
iki komşu tatlıyı sırayla seç. Klavyeyle de oynanır (yön tuşları + Enter).

- **Buzlu tatlı** (jöle) ince buz içindedir; o kare eşleşince buz çözülür,
  kalın buzlu kareler iki eşleşme ister; **zincirli** tatlı kaymaz; **kaya**
  sadece komşu patlamalarla kırılır; **karamel** iki turda bir yayılır
  (başlangıç sayısını aşamaz).
- **Kaymak** gibi malzemeleri en alttan çıkar — yana kaydırıp uygun sütuna
  taşıyabilirsin; altı boşalan kaymak momentumla akar.
- Süreli bölümlerde (351+, her 7. bölüm) hamle sınırsızdır, saat işler.

## Test komutları

```
npm run verify        # eslint + vitest (64 birim testi)
npm run e2e           # dev/e2e.js — 80 uçtan uca kontrol (sunucu 8788 açık olmalı)
npm run e2e:ads       # dev/e2e-ads.js — 7 kontrol: AdMob gerçek kimlikleri, ödüllü→sahne
                      #   düşüşü, geçiş reklamı (her 3. galibiyet, native taklit)
npm run ads:compat    # dev/ads-compat.js — 79 uyumluluk kontrolü: v7 eklenti API/olay/enum/
                      #   seçenek alanları, Info.plist↔config↔app-ads.txt↔PrivacyInfo↔Podfile↔
                      #   www/ios kopyaları + sahte native eklentiyle ATT/UMP/banner/ödüllü/
                      #   geçiş reklamı yaşam döngüsü
node dev/ads-setup.js --app=... --rewarded=... --banner=... --interstitial=...
                      # AdMob kimliklerini config + Info.plist + app-ads.txt'ye yazar
npm run e2e:hype      # dev/e2e-hype.js — 31 kontrol: Şenlik Ateşi barı (dol/yan/sön/geri al),
                      #   kazanma serisi, yeni rekor, yıldız kutlaması, "Az kaldı!"
npm run e2e:deep      # dev/e2e-deep.js — 49 derin kontrol: Bölüm 1 gerçek oynanış,
                      #   atla/geri al/karıştır, kayıt göçü, çarpan kademeleri,
                      #   klavye + sürükle-bırak, süreli bölüm, axe + 320×568
node dev/playtest.js  # gerçek DOM'a dokunuşlarla otomatik oynatma
node dev/sweep.js     # 500 bölüm arayüzde açılıyor mu
node dev/tune.js · dev/trivial.js · dev/balance.js   # denge
node dev/perf.js      # kare süresi / bellek bütçesi
node dev/preflight.js · dev/smoke-native.js · dev/text-audit.js
```

`e2e.js` kapsamı: ilk açılış/önsöz/harita/Hikâye Defteri, Bölüm 1 eğitimi
(koç kartı 1/3 → 3/3, ışıldayan hamleler, ×2,5 puan) ve şenlik rozeti, oynanış (hamle,
geçersiz hamle, geri al, karıştır, joker, mega kombo, Altın Tepsi), kaybetme/
kazanma/parşömen töreni/kalıcılık, meta pencereler, 6 ekran boyutu, axe-core
WCAG AA (harita/oyun/defter/ayarlar), konsol/ağ ve service worker + çevrimdışı
açılış.

## Geliştirici notları

```
index.html     ekran iskeleti          js/data.js    veri + 500 bölüm üreteci
js/board.js    oyun motoru             js/render.js  sprite üretimi
js/fx.js       efekt motoru            js/ads.js     ödüllü reklamlar
js/story.js    hikâye anlatısı          js/meta.js    takvim/şölen/albüm
js/app.js      UI + ses + anlatıcı     js/map.js     Saray Haritası
js/map-layout.js  harita eğrisi        js/map-props.js  yol kenarı süsleri
js/game.js     akış + joker + ekonomi  css/style.css tema
assets/sweets/ tatlı PNG'leri          dev/          simülatör + galeriler
docs/          ekran görüntüleri
```

**iPhone / uygulama dosyaları:**

```
css/ios.css                    tam ekran uygulama katmanı (yalnızca native)
js/ads-mobile.js · -config.js  AdMob köprüsü + birim kimlikleri
js/native.js                   haptic · bildirim · güvenli alan · banner
ios/App/                       Xcode projesi (iPhone-only, iOS 15)
assets/appstore/               simge + mağaza ekran görüntüleri
dev/make-ios-icons.ps1         simge + açılış ekranı üretimi
dev/appstore-shots.js          10 mağaza ekran görüntüsü
dev/smoke-native.js            native kabuk duman testi
```

- **Tasarım dokümanı:** [`DESIGN.md`](DESIGN.md) — mekanikler, ilk 50 bölümün
  şablon tablosu, hamle bütçesi modeli, düşme dengesi, joker mimarisi,
  **reklam mimarisi**, **efekt/ses kataloğu** ve simülasyon sonuçları.
- **Dengeyi ölçmek için:** `npm run balance` (`node dev/balance.js`)
  → 500 bölümü başsız oynatır; kazanma oranı, yıldız dağılımı, dünya bazında
  zorluk ve "hiç kazanılamayan bölüm" listesi.
- **Zorluğu kalibre etmek için:** `npm run tune` (`node dev/tune.js`)
  → daha güçlü bir referans oyuncu; her bölümün gerçekten kaç hamle istediğini
  ölçer (`--all`, `--report=dev/tune-report.json`).
- **Şablon tablosunu üretmek için:** `node dev/gen-template-table.js`
- **Seviye JSON'larını dışa aktarmak için:** `node dev/export-levels.js`
  → `levels-1-50.json` (117 KB) ve `levels-500.json` (1.2 MB); her bölümün
  tahta maskesi, hedefleri, engelleri, yıldız eşikleri ve tohumu.
- **Türkçe metin bozulursa:** `npm run fix-encoding` — PowerShell'in
  `Get-Content | Set-Content` zinciri UTF-8 dosyayı CP1254 ile yeniden yazıp
  Türkçe harfleri iki baytlık çöp dizilerine çevirebiliyor. Araç bunu satır
  satır algılayıp geri alır (bozulmuş dosyada `--write` ile).

## Motor garanti listesi (v1.2)

Bu sürümde motor, denge ve oyuncu deneyimi tarafında kapatılan gerçek hatalar:

| Sorun | Etkisi | Çözüm |
|---|---|---|
| Jöle tatlıyla birlikte kayıyordu | Jöle hedefi kendiliğinden düşüyor, çift kat jöle tek vuruşta yok oluyordu | Jöle artık **tahta konumuna** bağlı (`jellyMap`), yerçekimi sonrası yeniden yansıtılıyor |
| Karamel hedefi "kalan blok" idi | Karamel yeniden yayıldıkça hedef asla sıfırlanmıyordu → bölüm bitmiyordu | Hedef "kırılan blok" sayısı (`caramelLeft`) |
| Ölü kilit denetimi yanlıştı | Renk bombası tek başına "hamle var" sayılıyor, malzeme kaydırması atlanıyordu | Tek kaynak: `canSwap` (oyun kurallarıyla birebir) |
| Karıştırma hamlesiz tahta bırakabiliyordu | Oyuncu kilitleniyordu | Karıştırma artık **hamle zengini** tahta arar (`minMoves`, 200 deneme + yapıcı yedek) |
| Bölüm kurulumu düz tahta üretebiliyordu | 52 hücrede 9 hamle: oyuncu sıkışıyor | Kurulumda en az 6–12 geçerli hamle garantisi |
| `kahve` jokeri boşa gidiyordu | Eşleşmeyen takas geri alınıyor, joker tükeniyordu | Bedava hamlede takas kalıcı |
| `tepsi` oyuncunun seçimini yok sayıyordu | Rastgele hücreye bomba konuyordu | Seçilen tatlıya konur |
| `serbet` açıklaması yanlıştı | "Satır **veya** sütun" yazıyordu, ikisini de siliyor | Metin koda uyduruldu, `tepsi`/`kahve` açıklamaları da |
| Gizli zorunlu puan hedefi | Tüm jöleler bitse de bölüm kaybediliyordu (sebebi görünmüyordu) | Puan hedefi yalnızca HUD'da görünüyorsa zorunlu |
| Bölüm adı dünyayla çelişiyordu | "Bölüm 132 · Baklava Sofrası" ama altında "Künefe Bahçesi" | Ad havuzu dünyaya göre |
| 5–10. dünyaların fonu yoktu | Oyunun yarısı düz SVG siluet | 6 fon, mevcut boyalı sahnelerden renk derecelendirmesiyle türetildi |
| Yıldızlar hep 1'de kalıyordu | Hedef dolunca bölüm bittiği için skor hedefe eşitti; 3 yıldız imkânsızdı | Kalan hamle/süre ödülü (hamle × 160, saniye × 25) |
| Jöle/zincir alt sıralara konuyordu | Alt sıralar yerçekimi yüzünden neredeyse hiç eşleşmiyor | Hedefler yalnızca eşleşebilir, alt iki sıra dışı hücrelere |
| `towers` maskesi 2 sütunluk şeritti | Yatay eşleşme kurulamıyordu | Her kule en az 3 sütun |
| Parçacık sayısı sınırsızdı | Büyük kombolar telefonu ısıtıyordu | 420 parçacık / 64 halka tavanı + gradyan sprite önbelleği |
| Günlük görevler kariyer istatistiğiydi | "Bugünün Hedefleri" hiç sıfırlanmıyordu | Gerçek günlük görevler: 3 görev, gece yarısı yenilenir, altın ödüllü |
| Kaskad temposu ağırdı | Her kaskad adımı sabit 600 ms; 3 adımlı kaskad 1.8 s → hamle 1.0–1.3 s | Adım ~420 ms (ölçüldü: hamle 0.80 s, kareler 60 fps) |
| Yeni engel hiç anlatılmıyordu | Oyuncu zincirin kaydırılamadığını deneyerek öğreniyordu | İlk karşılaşmada tanıtım kartı (5 engel, bir kez, kayda yazılır) |
| Bölüm adları 10'da bir tekrar ediyordu | 50 bölümde aynı 10 ad | Dünya başına 20 benzersiz ad |
| Ekran okuyucu sessizdi | VoiceOver kullanıcısı puan/hedef/kombo değişimini duyamıyordu | `aria-live` duyuru bölgesi + ilerleme çubuğu rolü |
| Toplama bölümleri 2 hamlede bitebiliyordu | 4 jöle hedefi olan bölüm (58/132/470) 2–6 dokunuşta bitiyordu | Asgari jöle dünyayla artar (6→7) ve hedefler kompakt küme olarak yerleşir |
| Toplama bölümlerinde 0 yıldız | Jöleyi bitiren oyuncu yıldız alamıyordu | Yıldız eşiği toplama bölümlerinde hedefin %62'sinden başlar |
| Hedefi düşen engelin kendisi tahtada kalıyordu | Karamel/zincir hedefi bütçeye sığmayınca hedef siliniyor ama engel kalıyor; tahta tıkanıyor, bölüm bitmiyordu (towers) | `fitGoals` hedefle birlikte engeli de kaldırır |
| Malzeme düşemeyecek sütuna konuyordu | Ring/donut/gates tahtalarında sütunun altında delik olabiliyor: malzeme hiç inmiyor, hedef imkânsızlaşıyordu. Hatta bazı bölümlerde malzeme **hiç yerleşmiyordu** (hedef 1, tahtada 0) | `canFall`: sütunun en alt oynanabilir satırına kadar yol açık olmalı; ayrıca satırda ≥5 açık hücre |
| Jöle/zincir dağınık yerleşiyordu | Bir hedef hücresini vurabilmek ~14 hamle sürüyordu | Hedefler kompakt küme (`_blobCells`), açık ve merkeze yakın bölgede |
| `towers` maskesi 2–3 sütunluk şeritti | Yatay eşleşme kurulamıyordu, bölüm bitmiyordu | İki kule, aralarında tek sütun: 4+4 |
| Denetim botu yanlış ölçüyordu | "Bitmeyen bölüm" sandığımız 200+ bölüm aslında bitiyordu; bot puanı jöleden üstün tutuyordu | Bot ödülü jöle *katmanı* farkına ve jöle komşuluğuna göre veriyor; ölçüm `dev/tune.js` |

Testler: `npm run verify` (53 test) · gerçek arayüzde oynatma: `npm run playtest` ·
native kabuk: `npm run smoke` · yayın öncesi: `npm run preflight`.

### Denge ölçümü (son durum)

| Ölçüt | Sonuç |
|---|---|
| Referans oyuncu (tam kaskad simülasyonu), 500 bölüm | **500 / 500** |
| 3 hamlede veya kısa biten bölüm | %9.0 (öncesi %24.6) |
| Hamle sayısı | 19–46, medyan 32 |
| Puan hedefi | Hamle × 700 (+800) — ölçülen üretim ~1000/hamle |
| Yıldız ortalaması (hedef odaklı bot) | 2.4 / 3 |
| Yapısal imkânsızlık | 0 — tasarımla ve testle engellendi |

Ölçüm araçları: `npm run tune` (bölüm bitiyor mu), `npm run trivial`
(çok kolay bölümler), `npm run score-model` (puan/hamle ölçümü),
`npm run calibrate` (hedef türü başına gerçek maliyet).

### Dört katmanlı doğrulama

| Katman | Araç | Ne ölçer |
|---|---|---|
| Kural | `npm run verify` | Motor sözleşmeleri + UX: eşleşme, jöle/karamel sayaçları, ölü kilit, kayıt birleştirme, erişilebilirlik, tanıtım kartları (45 test) |
| Denge | `npm run balance` / `npm run tune` | 500 bölüm başsız oynanır: kazanma oranı, gerçek hamle ihtiyacı |
| Arayüz | `npm run playtest` | Chrome'da gerçek DOM'a dokunur: pointer olayları, busy kilidi, joker, bölüm sonu penceresi |
| Performans | `npm run perf` | Gerçek kare süreleri (hedef p95 < 22 ms), kurulum ve hamle süresi, DOM düğüm sayısı |
| Tarama | `npm run sweep` | 500 bölümün hepsi gerçek arayüzde açılıyor mu (karo/maske/hedef çipleri tutarlı mı) |

Hepsi birden: `npm run test:all`

Tatlı görselleri yalnızca masaüstündeki `Tatlı` klasöründeki 7 render'dan
(`1.jpeg`–`7.jpeg`) işlendi: damalı zemin temizliği, kenar yumuşatma ve
256 px şeffaf PNG. Oyunun kullandığı başka hiçbir taş/görsel yoktur.