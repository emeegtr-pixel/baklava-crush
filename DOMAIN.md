# Alan Adı Kurulumu — www.baklavacrush.com

Domain TurkTicaret'te kayıtlı, ad sunucuları `ns1/ns2/ns3.turkticaret.net`.
Vercel'e eklendi, **tek eksik DNS kayıtları**.

---

## 1. TurkTicaret panelinde yapılacak (5 dakika)

Panel → **Alan Adları** → `baklavacrush.com` → **DNS Yönetimi**.

Mevcut `A` kaydını (`31.186.11.5`) **sil**, yerine şunları gir.
`www` CNAME'i şu an `baklavacrush.com`'a bakıyor; onu da değiştir:

| Tür | Ad / Host | Değer | TTL |
|---|---|---|---|
| A | `@` (boş bırakılabilir) | `216.198.79.1` | 3600 |
| A | `@` (boş bırakılabilir) | `64.29.17.1` | 3600 |
| CNAME | `www` | `af6b00eb82bc2338.vercel-dns-017.com` | 3600 |

> Değerler Vercel API'den okundu (`/v6/domains/<domain>/config`), rank-1 öneriler.
> Yedek değerler: A → `76.76.21.21`, CNAME → `cname.vercel-dns.com`.
>
> **`www` CNAME'ini "baklavacrush.com" olarak bırakmayın** — o durumda www,
> apex'e zincirlenir ve apex yanlış IP'ye gittiği sürece ikisi de açılmaz.
>
> **SPF kaydına dokunmayın** (`v=spf1 include:_spf.turkticaret.net ~all`).
> E-posta kullanmıyorsanız da kalsın, zararı yok.

Kaydettikten sonra yayılma genellikle **5–30 dakika** (en fazla 24 saat).

---

## 2. Vercel paneli — ✅ TAMAMLANDI

Vercel API ile ayarlandı (elle tıklamaya gerek yok):

| Domain | Durum |
|---|---|
| `www.baklavacrush.com` | **birincil** (yönlendirme yok) |
| `baklavacrush.com` | → `www.baklavacrush.com` **(308)** |
| `baklava-crush.vercel.app` | yönlendirme yok |

Kontrol:

```powershell
npx vercel domains verify www.baklavacrush.com
npx vercel domains verify baklavacrush.com
```

---

## 3. Doğrulama

DNS yayıldıktan sonra:

```powershell
# A kayıtları Vercel'e bakıyor mu?
Resolve-DnsName baklavacrush.com -Type A
# Beklenen: 216.198.79.1 ve 64.29.17.1

# www CNAME doğru mu?
Resolve-DnsName www.baklavacrush.com -Type CNAME
# Beklenen: af6b00eb82bc2338.vercel-dns-017.com

# Yönlendirme çalışıyor mu?
curl.exe -sSI https://baklavacrush.com/ | Select-String "HTTP/|location:"
# Beklenen: 308 + location: https://www.baklavacrush.com/

# Site açılıyor mu?
curl.exe -sSI https://www.baklavacrush.com/ | Select-String "HTTP/"
# Beklenen: 200
```

Vercel tarafında durum:

```powershell
npx vercel domains verify www.baklavacrush.com
npx vercel domains verify baklavacrush.com
```

`"misconfigured": false` ve `"verified": true` görünce iş tamamdır.

---

## 4. Kodda güncellenen yerler

Alan adı tüm yapılandırmada `www.baklavacrush.com` olarak ayarlandı:

| Dosya | Ne |
|---|---|
| `index.html` | `canonical`, `og:url`, `og:image`, `twitter:image`, JSON-LD `url` + `image` |
| `robots.txt` | `Sitemap:` satırı |
| `sitemap.xml` | `<loc>` satırları |
| `capacitor.config.json` | iOS `allowNavigation` |
| `dev/preflight.js` | alan adı tutarlılık denetimi (canonical/robots/sitemap aynı host) |

`npx vercel --prod` ile yayınlandı.

---

## 5. Yayın sonrası kontrol listesi

- [ ] TurkTicaret'te A + CNAME kayıtları girildi
- [ ] Vercel'de `baklavacrush.com` → `www` yönlendirmesi seçildi
- [ ] `https://www.baklavacrush.com` açılıyor (200)
- [ ] `https://baklavacrush.com` → `www`'ye yönleniyor (308)
- [ ] Kilit simgesi var (SSL otomatik)
- [ ] Telefonda "Ana ekrana ekle" → gerçek uygulama gibi açılıyor
- [ ] `https://www.baklavacrush.com/robots.txt` ve `/sitemap.xml` erişilebilir
- [ ] AdSense başvurusunda site adresi olarak `www.baklavacrush.com` kullanıldı
- [ ] App Store / Play Console "Destek URL" alanına `https://www.baklavacrush.com` yazıldı

---

## 6. Alternatif: nameserver devri (daha kolay, ama tüm DNS Vercel'e geçer)

DNS kayıtlarıyla uğraşmak istemezsen TurkTicaret panelinden ad sunucularını
şu ikisiyle değiştir:

```
ns1.vercel-dns.com
ns2.vercel-dns.com
```

**Artı:** Tek adım, Vercel her kaydı kendi yönetir, SSL anında.
**Eksi:** TurkTicaret'teki tüm DNS kayıtları (SPF dahil) devre dışı kalır.
İleride bu domaine e-posta kurarsan MX kayıtlarını Vercel panelinden girmen
gerekir. Şu an MX kaydı olmadığı için kayıp yok.
