# Alan Adı Kurulumu — www.baklavacrush.com

## ✅ DURUM: TAMAMLANDI

| Kontrol | Durum |
|---|---|
| `A @` → `216.198.79.1` + `64.29.17.1` | ✅ TurkTicaret'te ayarlandı |
| `CNAME www` → `af6b00eb82bc2338.vercel-dns-017.com` | ✅ ayarlandı |
| Vercel: `www` birincil, apex → www (308) | ✅ API ile ayarlandı |
| Vercel `misconfigured` | ✅ `false` (her iki domain) |
| SSL sertifikası | ⏳ Vercel üretiyor (birkaç dakika) |
| MX / mail / SPF kayıtları | ✅ dokunulmadı, e-posta çalışıyor |

DNS anında yayıldı (TTL 3600 olmasına rağmen TurkTicaret değişikliği
hemen servis etti). SSL için 5–15 dakika beklemek normaldir.

Doğrulama:

```powershell
npm run domain:check
```

---

## Kayıtların tam listesi (mevcut durum)

| Tür | Ad | Değer | Not |
|---|---|---|---|
| A | `@` | `216.198.79.1` | Vercel |
| A | `@` | `64.29.17.1` | Vercel |
| CNAME | `www` | `af6b00eb82bc2338.vercel-dns-017.com` | Vercel |
| CNAME | `autodiscover` | `autodiscover.turkticaret.net` | e-posta, korundu |
| CNAME | `autoconfig` | `autoconfig.turkticaret.net` | e-posta, korundu |
| CNAME | `mail` | `webmail.turkticaret.net` | e-posta, korundu |
| MX | `@` | `mx.turkticaret.net` (10) | e-posta, korundu |
| SRV | `_autodiscover._tcp` | `10 443 autodiscover.turkticaret.net` | korundu |
| TXT | `@` | `v=spf1 include:_spf.turkticaret.net ~all` | SPF, korundu |

> Not: Bu domaine e-posta kullanmıyorsanız autodiscover/autoconfig/mail/MX
> kayıtlarını silebilirsiniz; site etkilenmez.

---

## Yapılan adımlar (kayıt için)

### 1. TurkTicaret DNS — ✅ tamamlandı

Panel → **Domain Yönetimi** → `baklavacrush.com` → **DNS Yönetimi**.

Yapılan değişiklikler:

| İşlem | Önce | Sonra |
|---|---|---|
| A kaydı düzenle | `31.186.11.5` | `216.198.79.1` |
| A kaydı ekle | — | `64.29.17.1` |
| CNAME `www` düzenle | `baklavacrush.com` | `af6b00eb82bc2338.vercel-dns-017.com` |

Dokunulmayanlar: MX, autodiscover/autoconfig/mail CNAME, SRV, SPF TXT.

### 2. Vercel — ✅ tamamlandı

| Domain | Durum |
|---|---|
| `www.baklavacrush.com` | **birincil** (yönlendirme yok) |
| `baklavacrush.com` | → `www.baklavacrush.com` **(308)** |
| `baklava-crush.vercel.app` | yönlendirme yok |

### 3. SSL

Vercel sertifikayı otomatik üretir (5–15 dk). Kontrol: `npm run domain:check`

---

Kontrol:

```powershell
npx vercel domains verify www.baklavacrush.com
npx vercel domains verify baklavacrush.com
```

---

## 3. Doğrulama

```powershell
npm run domain:check
```

Bu komut A/CNAME, HTTPS, apex→www yönlendirmesi, canonical ve sayfa
içeriğini birlikte denetler.

Tek tek kontrol:

```powershell
Resolve-DnsName baklavacrush.com -Type A
# Beklenen: 216.198.79.1 ve 64.29.17.1

Resolve-DnsName www.baklavacrush.com -Type CNAME
# Beklenen: af6b00eb82bc2338.vercel-dns-017.com

curl.exe -sSI https://baklavacrush.com/ | Select-String "HTTP/|location:"
# Beklenen: 308 + location: https://www.baklavacrush.com/

curl.exe -sSI https://www.baklavacrush.com/ | Select-String "HTTP/"
# Beklenen: 200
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
