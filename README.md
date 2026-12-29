# Bildirim Geçmişi (iOS · v0.4.1 · %100 Yerel · Pil Dostu)

iPhone’da **Mac, bilgisayar, sunucu veya ücretli Apple Developer hesabı olmadan** bildirim geçmişini kaydetmeni, **sohbet sohbet** gruplamanı, anında aramanı ve **AES-256-GCM şifreli PIN** ile korumanı sağlayan %100 yerel, reklamsız ve ultra hafif uygulama.

> **Canlı Uygulama Adresi:** **https://p3nnys.github.io/bildirim-gecmisi/**
>
> **Önemli:** Ana ekrana eklerken bu **`github.io`** adresini kullan (`github.com/...` yalnızca kod sayfasıdır).

---

## v0.4.1 Yenilikler

- **Canlı Scriptable Köprüsü (`logs.txt`, sıfır uygulama değiştirme):**
  - [bridge/scriptable-bridge.js](./bridge/scriptable-bridge.js) artık çalışan **`logs.txt`** dosyanı (ve yedek olarak `inbox.txt` / `inbox.jsonl`) doğrudan okur ve **güvenlik için asla silmez**.
  - Uygulama açılışında **ve** içerideki **`Güncelle`** düğmesine bastığında `bg-bridge://sync` kancasıyla **hiçbir başka uygulamaya atmadan, ekrandan çıkmadan** canlı yeniler.
  - `BildirimGecmisi`, `Bildirim Geçmişi` ve `BildirimGecmisiInbox` yer imi adlarını otomatik tanır.
- **Doğrulanmış Türkçe iOS 27 Kestirmeler Rehberi:** Gerçek Türkçe iOS 27 sırası (`[Klasör] Sonuna Ekle : [Sözlük]`), `ISO 8601` + `ISO 8601 Saati` ve `logs.txt` adımlarıyla güncellendi.
- **v0.4.0 temel özellikleri:** Modüler ES mimarisi (`js/`), PBKDF2 + AES-256-GCM şifreli PIN kilidi, Türkçe `<mark>` arama vurgusu ve akıllı önizleme penceresi, `Tarih ▾` filtresi, sohbet içi 50’şerli sayfalama, kenardan geri kaydırma / satır kaydırma jestleri, Signal/Slack/BiP/WhatsApp Business ikonları ve çevrimdışı güvenli Service Worker.

---

## Kurulum

### 1. Arka Plan Kayıt Otomasyonu (iOS 27+)
1. **Kestirmeler** → **`+`** → **Otomasyon → Bildirim**.
2. İstediğin uygulamaları seç, **Anında Çalıştır**, **Bildir: Kapalı**.
3. **Sözlük** işlemi ekle (*sol taraf düz yazı, sağ taraf mavi Bildirim değişkeni*):

| Sol (Anahtar) | Sağ (Değer) |
| --- | --- |
| `app` | **Bildirim → Uygulama** |
| `name` | **Bildirim → Uygulama** |
| `title` | **Bildirim → Başlık** |
| `subtitle` | **Bildirim → Alt Başlık** |
| `body` | **Bildirim → Gövde** |
| `date` | **Bildirim → Tarih** (*Tarih Biçimi: **`ISO 8601`** + **`ISO 8601 Saati: Açık`**) |

4. **Metin Dosyasına Ekle** işlemi ekle (Türkçe iOS 27 sırası):
   - **`Sonuna Ekle` öncesi:** **`iPhone’umda → Bildirim Geçmişi`** *(klasör)*
   - **`:` sonrası:** **`Sözlük`**
   - **`Dosya Yolu`:** **`logs.txt`**
   - **`Yeni Satır Yap`:** **Açık**
5. Alt **`ⓘ` → Gizlilik → Kilitliyken Çalıştırmaya İzin Ver** seçeneğini **AÇ**.

### 2. Başka Uygulamaya Atmadan Kullanım (Önerilen: Ücretsiz Scriptable Köprüsü)
1. App Store’dan ücretsiz **Scriptable** uygulamasını kur.
2. [bridge/scriptable-bridge.js](./bridge/scriptable-bridge.js) dosyasının ham kodunu kopyalayıp Scriptable’da yeni bir scripte yapıştır (adı: **`Bildirim Geçmişi`**):
   - Ham kod linki: https://raw.githubusercontent.com/P3nnyS/bildirim-gecmisi/backup-v0.1.0-test/bridge/scriptable-bridge.js
3. Scriptable → **Ayarlar (sol üst çark) → File Bookmarks → `+`** → **`BildirimGecmisi`** adıyla **`iPhone’umda → Bildirim Geçmişi`** klasörünü (veya doğrudan `logs.txt`) ekle.
4. Artık scripti çalıştırdığında (veya Kestirmeler üzerinden Ana Ekran ikonu yaptığında):
   - Başka uygulamaya atmaz, dosya seçtirmez, sunucu kullanmaz (**%100 ücretsiz & yerel**).
   - Açılışta **ve** içerideki **`Güncelle`** düğmesinde `logs.txt` canlı okunur.

### 3. Alternatif (Scriptable olmadan PWA)
- Safari’de **`https://p3nnys.github.io/bildirim-gecmisi/`** aç → **Paylaş → Ana Ekrana Ekle**.
- Dosya seçerek (`logs.txt`), **Pano (PWA)** moduyla veya **URL Kestirmesi** (`#import=`, *Base64 Kodla* öncesinde **Metni Birleştir (Yeni Satırlar)** ekleyerek) kullanabilirsin.

---

## Testler

```bash
npm test
```

## Dürüst iOS Sınırları
- **Fotoğraf / çıkartma / sesli mesaj dosyaları gelmez:** iOS 27 bildirim tetikleyicisi medya dosyasını paylaşmaz; yalnızca düzenli medya etiketi gösterilir.
- **“Herkesten sil” etiketi düşmez:** Mesaj silindiğinde iOS tetikleyici başlatmaz (önceden geldiyse arşivde kalır).
- **Face ID ile kilitli uygulamalar:** Sistem kilidi açık uygulamaların bildirimleri Kestirmeler’e aktarılmaz.
- **İlk yükleme:** Arayüz GitHub Pages’ten ilk açılışta (ve güncellemelerde) internetle yüklenir; bildirim verilerin cihazından asla dışarı çıkmaz.
