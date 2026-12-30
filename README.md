# Bildirim Geçmişi (iOS · v0.5.0 · %100 Yerel · Pil Dostu)

iPhone’da **Mac, bilgisayar, sunucu veya ücretli Apple Developer hesabı olmadan** bildirim geçmişini kaydetmeni, **sohbet sohbet** gruplamanı, anında aramanı ve **AES-256-GCM şifreli PIN** ile korumanı sağlayan %100 yerel, reklamsız ve ultra hafif uygulama.

> **Canlı Uygulama Adresi:** **https://p3nnys.github.io/bildirim-gecmisi/**
>
> **Önemli:** Ana ekrana eklerken bu **`github.io`** adresini kullan (`github.com/...` yalnızca kod sayfasıdır).

---

## v0.5.0 Yenilikler

- **Yerel SVG istatistik grafikleri ve özet rozetler:** **Kurulum** sekmesinde sıfır bağımlılıklı **Son 7 Gün** çubuk grafiği, **Saatlik Dağılım (00–23)** yoğunluk grafiği, en yoğun saat notu ve hızlı sayaç rozetleri (`Okunmamış`, `Yıldızlı`, `OTP Kodu`, `Medya`, `Link`) eklendi.
- **Sohbet adını değiştirme ve sohbet birleştirme:** Sohbet içi **`⋮`** menüsünden kalıcı **özel sohbet adı** verebilir veya farklı başlıklara bölünmüş sohbetleri tek sohbette (döngü korumalı, geri alınabilir ve **Yedek JSON v5** uyumlu olarak) birleştirebilirsin.
- **Arşiv bakım temizliği:** Gürültülü özet bildirimleri (`5 sohbetten yeni mesajlar`) ve tamamen boş kayıtları tek dokunuşla temizleyen bakım satırı ile sohbet adı/birleştirme sıfırlama kontrolü eklendi.
- **Katlanabilir görsel kurulum rehberi:** 4 adet sıfır kişisel verili SVG şema artık **Kurulum** sekmesinde düzenli akordeon (`<details>`) bölümler içinde açılıp kapanır; sayfa çok daha kompakt ve taranabilir.

---

## Görselli Kurulum Rehberi

### 1. Arka Plan Kayıt Kestirmesi (iOS 27 Türkçe + `logs.txt`)

![iOS 27 Türkçe Kestirmeler bildirim otomasyonu ve Sözlük kurulum şeması](./docs/guides/01-shortcuts-automation.svg)

1. **Kestirmeler → `+` → Otomasyon → Bildirim** seç. İstediğin uygulamaları işaretle. **Anında Çalıştır**, **Bildir: Kapalı**.
2. **Sözlük** işlemi ekle (*sol taraf düz yazı, sağ taraf mavi Bildirim değişkeni*):

| Sol (Anahtar) | Sağ (Değer) |
| --- | --- |
| `app` | **Bildirim → Uygulama** *(veya Ad)* |
| `name` | **Bildirim → Uygulama** |
| `title` | **Bildirim → Başlık** |
| `subtitle` | **Bildirim → Alt Başlık** |
| `body` | **Bildirim → Gövde** |
| `date` | **Bildirim → Tarih** (*Tarih Biçimi: **`ISO 8601`** + **`ISO 8601 Saati: Açık`**) |

![Bildirim Tarih değişkeni ISO 8601 ve ISO 8601 Saati ayar şeması](./docs/guides/02-date-iso8601.svg)

3. **Metin Dosyasına Ekle** ekle (Türkçe iOS 27’de doğru sıra):
   - **`Sonuna Ekle` öncesi:** **`iPhone’umda → Bildirim Geçmişi`** *(klasör)*
   - **`:` sonrası:** **`Sözlük`**
   - **`Dosya Yolu`:** **`logs.txt`**
   - **`Yeni Satır Yap`:** **Açık**
4. Alt **`ⓘ` → Gizlilik → Kilitliyken Çalıştırmaya İzin Ver** seçeneğini **AÇ**.

---

### 2. İsteğe Bağlı (%100 Yerel): Scriptable Canlı Köprüsü

![Scriptable 3 adımlık yerel köprü kurulum şeması](./docs/guides/03-scriptable-setup.svg)

Başka uygulamaya atmadan, dosya seçtirmeden ve sunucu olmadan `logs.txt` okur (**dosyayı asla silmez**).

1. App Store’dan ücretsiz **Scriptable** uygulamasını kur.
2. Uygulama içi **`Kurulum → Scriptable Kodunu Kopyala`** düğmesine bas *(veya ham link: https://raw.githubusercontent.com/P3nnyS/bildirim-gecmisi/backup-v0.1.0-test/bridge/scriptable-bridge.js)*.
3. Scriptable → alt ortadaki **`+`** → kodu yapıştır → script adını **`BildirimGecmisi`** yap.
4. Scriptable → sağ üst **ayarlar (iki çizgi) → File Bookmarks → `+`** → **`BildirimGecmisi`** adıyla *`iPhone’umda → Bildirim Geçmişi`* klasörünü (veya `logs.txt`) ekle.

#### Dynamic Island & Hata Olmadan Ana Ekran İkonu

![Run saved script yerine URL'yi Aç kullanarak Dynamic Island bekleyişini kaldırma şeması](./docs/guides/04-homescreen-launcher.svg)

1. **Kestirmeler → `+`** → **`URL’yi Aç`** işlemini ekle.
2. Adres olarak şunu yaz (*script adıyla birebir aynı olmalı*):
   ```text
   scriptable:///run/BildirimGecmisi
   ```
   *(Örn. Türkçe karakterli/boşluklu **`Bildirim geçmişi`** adını verdiysen kodlanmış hâlini yaz: `scriptable:///run/Bildirim%20ge%C3%A7mi%C5%9Fi`.)*
3. **Paylaş → Ana Ekrana Ekle** → adını **`Bildirimler`** yap ve ekle!

> **Not:** `Run saved script` kullanırsan Kestirmeler, Scriptable kapanana kadar Dynamic Island’da bekler ve süre dolunca *“iptal edildi”* hatası verir. `URL’yi Aç` ise 0.1 saniyede kapanıp sıfır hatayla açar.

---

### 3. Alternatif: Saf PWA (Ek Uygulama Olmadan)
- Safari’de **`https://p3nnys.github.io/bildirim-gecmisi/`** aç → **Paylaş → Ana Ekrana Ekle**.
- **Dosya Seç** (`logs.txt`), **Pano (PWA)** veya **URL Kestirmesi** (`#import=`, *Base64 Kodla* öncesinde **Metni Birleştir (Yeni Satırlar)** ekleyerek) kullanabilirsin.

---

## Proje Yapısı & Testler

```text
index.html                  # Sabit PWA kabuğu, görsel rehber ve erişilebilir UI
styles.css                  # OLED #000000 + Açık tema, jest, filtre ve şema stilleri
sw.js                       # Kontrollü waiting / SKIP_WAITING çevrimdışı önbellek (v9)
js/                         # Sıfır bağımlılıklı ES modülleri (config/utils/parser/crypto/db/stats/ui/main)
bridge/scriptable-bridge.js # %100 yerel ve canlı Scriptable köprüsü
docs/guides/*.svg           # Kişisel veri içermeyen vektör kurulum diyagramları
tests/                      # node --test test paketi
```

```bash
npm test
```

## Dürüst iOS Sınırları
- **Fotoğraf / çıkartma / sesli mesaj dosyaları gelmez:** iOS 27 bildirim tetikleyicisi medya dosyasını paylaşmaz; yalnızca düzenli medya etiketi gösterilir.
- **“Herkesten sil” etiketi düşmez:** Mesaj silindiğinde iOS tetikleyici başlatmaz (önceden geldiyse arşivde kalır).
- **Face ID ile kilitli uygulamalar:** Sistem kilidi açık uygulamaların bildirimleri Kestirmeler’e aktarılmaz.
- **İlk yükleme:** Arayüz GitHub Pages’ten ilk açılışta (ve güncellemelerde) internetle yüklenir; bildirim verilerin cihazından asla dışarı çıkmaz.
