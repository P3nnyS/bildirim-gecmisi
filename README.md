# Bildirim Geçmişi (iOS · v0.4.0 · %100 Yerel · Pil Dostu)

iPhone’da **Mac, bilgisayar, sunucu veya ücretli Apple Developer hesabı olmadan** bildirim geçmişini kaydetmeni, **sohbet sohbet** gruplamanı, anında aramanı ve **AES-256-GCM şifreli PIN** ile korumanı sağlayan %100 yerel, reklamsız ve ultra hafif uygulama (PWA).

> **Canlı Uygulama Adresi:** **https://p3nnys.github.io/bildirim-gecmisi/**
>
> **Önemli:** Ana ekrana eklerken bu **`github.io`** adresini kullan (`github.com/...` yalnızca kod sayfasıdır).

---

## v0.4.0 Yenilikler

- **Gerçek şifreleme & güçlü kilit:** PIN kilidi artık **PBKDF2-SHA256 (120.000 tur)** + **AES-256-GCM** ile IndexedDB’deki tüm mesaj içeriğini şifreler. Uygulama arka plana alınınca **gizlilik perdesi** ve ayarlanabilir **otomatik kilit**, 5 hatalı denemede artan **bekleme süresi (rate-limit)**, PIN değiştirme ve eski v0.3.x PIN’lerinden sorunsuz geçiş içerir.
- **Sağlam ayrıştırıcı & tarih motoru:**
  - Türkçe yazılı tarihler (`28 Ara 2026 14:10`), relatif ifadeler (`Bugün 14:10`, `Dün 09:05`), ISO 8601 ve Unix zaman damgaları desteklenir.
  - Tarihi eksik satırlar sabit anahtarla kaydedilir (her içe aktarmada kopya oluşmaz); aynı saniyedeki özdeş mesajlar sıra numarasıyla korunur (ikinci mesaj kaybolmaz).
  - Dosya başındaki veya ortasındaki bozuk JSONL satırları tüm içe aktarımı bozmaz; atlanan satır sayısı kullanıcıya bildirilir.
  - Kestirmeler’de *Metni Birleştir* adımı unutulursa oluşan satır satır Base64 çıktısı otomatik onarılır ve **`#import-gz=`** (gzip sıkıştırma) desteklenir.
- **Pano (PWA) senkronu + Scriptable köprüsü:** Safari ↔ Ana Ekran PWA depolama bölünmesini aşmak için **Pano (PWA)** güncelleme modu ve isteğe bağlı sıfır-dokunuş `bridge/scriptable-bridge.js` eklendi.
- **Gelişmiş OTP & sohbet gruplama:** Tireli/boşluklu kodlar (`482-913`) yakalanır, kart son 4 haneleri/tutarlar/yıllar elenir; **Signal, Slack, BiP, Viber, Element, LINE, WeChat, Skype, WhatsApp Business** eklendi ve grup başlığı sayaç ekleri temizlenir.
- **Arama vurgusu, tarih aralığı filtresi & iOS jestleri:** Türkçe büyük/küçük harf duyarlı `<mark>` arama vurgulama, açılır tarih aralığı paneli (`Bugün`, `Son 7 gün`, `Son 30 gün`, özel tarih), sohbet içi **50’şerli sayfalama** (kaydırma konumu korunarak eski mesaj yükleme), sol kenardan sağa kaydırarak geri dönme ve satırda sola kaydırıp hızlı **Okundu / Sabitle / Yıldızla / Sil**.
- **Çevrimdışı güvenli güncelleme:** Service Worker kontrollü `waiting → SKIP_WAITING` akışına alındı; çevrimdışıyken önbellek asla silinmez.
- **Modüler ES mimarisi & otomatik testler:** `app.js` monoliti sıfır bağımlılıklı native ES modüllerine (`js/`) bölündü ve `node --test` test paketi (`tests/`) eklendi.

---

## Kurulum

### 1. Uygulamayı iPhone Ana Ekranına Ekle
1. **Safari**’de **`https://p3nnys.github.io/bildirim-gecmisi/`** adresini aç.
2. **Paylaş → Ana Ekrana Ekle** (*Web Uygulaması Olarak Aç* açık) → **Ekle**.

### 2. Arka Plan Kayıt Kestirmesi (iOS 27+)
1. **Kestirmeler** → **`+`** → **Otomasyon → Bildirim**.
2. İstediğin uygulamaları seç, **Filtre Ekle** boş kalsın, **Otomasyon: Açık**, **Bildir: Kapalı**.
3. **Sözlük** işlemi ekle (*sol taraf düz yazı, sağ taraf mavi Bildirim değişkeni*):

| Sol (Anahtar) | Sağ (Değer) |
| --- | --- |
| `app` | **Bildirim → Uygulama → Paket Tanıtıcısı** *(Bundle Identifier)* |
| `name` | **Bildirim → Uygulama** |
| `title` | **Bildirim → Başlık** |
| `subtitle` | **Bildirim → Alt Başlık** |
| `body` | **Bildirim → Gövde** |
| `date` | **Bildirim → Tarih → Tarih Biçimi: Özel (`yyyy-MM-dd'T'HH:mm:ssZZZZZ`)** |

4. **Metin Dosyasına Ekle** → girdi olarak **Sözlük** → konum **`iPhone’umda → BildirimGecmisi → inbox.jsonl`**, **Yeni Satır Yap: Açık**.
5. Alt **`ⓘ` → Gizlilik → Kilitliyken Çalıştırmaya İzin Ver** seçeneğini **AÇ**.

### 3. Senkronizasyon Yöntemi Seç (Önerilen: Pano / Scriptable)

- **Yöntem A — Pano (PWA) *(Önerilen, Safari’ye geçmez)*:**
  1. Kestirmeler’de **Dosya Al** (`inbox.jsonl`) → **Panoya Kopyala** *(isteğe bağlı: dosyayı arşivle/boşalt)* kestirmesi oluştur.
  2. Uygulamada **Kurulum → Güncelle düğmesi modu → Pano (PWA)** seç.
  3. Ana Ekran uygulamasından **Panodan Al** düğmesine dokun — kayıtlar doğrudan PWA veritabanına işlenir.

- **Yöntem B — URL Kestirmesi (`#import=`):**
  1. **Dosya Al** → `iPhone’umda/BildirimGecmisi/inbox.jsonl`.
  2. **Metni Böl** (*Satırlar*) → **Son N Öğeyi Al** (ör. 80).
  3. **Metni Birleştir** (*Yeni Satırlar*) — *önemli: unutulursa Kestirmeler her satırı ayrı Base64’ler*.
  4. **Base64 Kodla** → *Satır Sonları: Yok*.
  5. **Metin**:
     ```text
     https://p3nnys.github.io/bildirim-gecmisi/#import=[Base64]
     ```
  6. **URL’yi Aç** → üstteki Metin’i bağla. *(Not: iOS bu bağlantıyı Safari’de açabilir; PWA’dan ayrı depolama kullanır.)*

- **Yöntem C — Sıfır Dokunuş Scriptable Köprüsü:**
  1. App Store’dan ücretsiz **Scriptable** uygulamasını indir.
  2. [bridge/scriptable-bridge.js](./bridge/scriptable-bridge.js) dosyasını Scriptable’a ekle ve `BildirimGecmisiInbox` yer imini (`inbox.jsonl`) tanımla.
  3. Scriptable kısayolunu Ana Ekran’a ekle — her açılışta `inbox.jsonl` otomatik okunup `window.bgBridgeImport` ile aktarılır ve temizlenir.

---

## Proje Yapısı & Testler

```text
index.html                  # Sabit PWA kabuğu ve erişilebilir UI
styles.css                  # OLED #000000 + Açık tema, jest ve filtre stilleri
sw.js                       # Kontrollü waiting / SKIP_WAITING çevrimdışı önbellek
js/
  config.js                 # Sabitler, genişletilmiş KNOWN_APPS ve SVG ikonları
  utils.js                  # Türkçe metin, OTP, medya, sohbet gruplama yardımcıları
  parser.js                 # Tarih çözücü, JSONL/blok/CSV ayrıştırıcı, Base64/Gzip
  crypto.js                 # PBKDF2-SHA256 + AES-256-GCM şifreleme katmanı
  db.js                     # IndexedDB + bellek yedeği + atomik yeniden şifreleme
  demo.js                   # Örnek bildirim verisi
  sw-client.js              # Çevrimdışı güvenli güncelleme yöneticisi
  ui.js                     # Güvenli DOM, <mark> arama vurgusu, kaydırma jestleri
  main.js                   # Durum yönetimi, seçici render, PIN/auto-lock ve akış
bridge/scriptable-bridge.js # İsteğe bağlı sıfır-dokunuş Scriptable köprüsü
tests/                      # Sıfır bağımlılıklı node --test test paketi
```

Otomatik testleri çalıştırmak için (Node.js 22+):

```bash
npm test
```

## Dürüst iOS Sınırları
- **Fotoğraf / çıkartma / sesli mesaj dosyaları gelmez:** iOS 27 bildirim tetikleyicisi medya dosyasını paylaşmaz; yalnızca düzenli medya etiketi gösterilir.
- **“Herkesten sil” etiketi düşmez:** Mesaj silindiğinde iOS tetikleyici başlatmaz (önceden geldiyse arşivde kalır).
- **Face ID ile kilitli uygulamalar:** Sistem kilidi açık uygulamaların bildirimleri Kestirmeler’e aktarılmaz.
- **Cihazlar arası senkron yok:** %100 yerel & sıfır backend tercih edildiği için veriler yalnızca bu iPhone’da tutulur (ayarlar dahil tam JSON yedek ve iOS Paylaşım Sayfası desteği mevcuttur).
