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
- **7 tatlı (yalnızca senin render'ların), 8 tahta şekli**, bölgeye göre
  5–7 tatlı türü: baklava, fıstıklı lokum, fıstık ezmesi, künefe, kestane,
  tulumba, revani.
- **Özel taşlar:** 4'lü → şerbetli tatlı, L/T 5'li → sıcak künefe (3×3 iki
  kez), düz 5'li → altın tepsi (renk bombası).
- **4 engel:** pudra şekeri (çift katlı), tarihi zincir, karamel barikat
  (sınırlı yayılma), kaya şekeri (2 vuruş).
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
  kırıkları; pudrada toz bulutu; büyük komboda varak konfeti, havai fişek ve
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

- **Pudra şekeri** altındaki tatlı eşleşince kırılır; **zincirli** tatlı
  kaymaz; **kaya** sadece komşu patlamalarla kırılır; **karamel** iki turda
  bir yayılır (başlangıç sayısını aşamaz).
- **Kaymak** gibi malzemeleri en alttan çıkar — yana kaydırıp uygun sütuna
  taşıyabilirsin; altı boşalan kaymak momentumla akar.
- Süreli bölümlerde (351+, her 7. bölüm) hamle sınırsızdır, saat işler.

## Geliştirici notları

```
index.html     ekran iskeleti          js/data.js    veri + 500 bölüm üreteci
js/board.js    oyun motoru             js/render.js  sprite üretimi
js/fx.js       efekt motoru            js/ads.js     ödüllü reklamlar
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
- **Dengeyi ölçmek için:** `node dev/sim.js 100 1 50 120 220 500`
- **Şablon tablosunu üretmek için:** `node dev/gen-template-table.js`
- **Seviye JSON'larını dışa aktarmak için:** `node dev/export-levels.js`
  → `levels-1-50.json` (117 KB) ve `levels-500.json` (1.2 MB); her bölümün
  tahta maskesi, hedefleri, engelleri, yıldız eşikleri ve tohumu.

Tatlı görselleri yalnızca masaüstündeki `Tatlı` klasöründeki 7 render'dan
(`1.jpeg`–`7.jpeg`) işlendi: damalı zemin temizliği, kenar yumuşatma ve
256 px şeffaf PNG. Oyunun kullandığı başka hiçbir taş/görsel yoktur.