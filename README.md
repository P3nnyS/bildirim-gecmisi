# Bildirim Geçmişi (iOS · v0.2.0 · %100 Yerel · Pil Dostu)

iPhone’da **Mac, bilgisayar, sunucu veya ücretli Apple Developer hesabı olmadan** bildirim geçmişini kaydetmeni, **sohbet sohbet** gruplamanı ve anında aramanı sağlayan %100 yerel, reklamsız ve ultra hafif uygulama (PWA).

> **Canlı Uygulama Adresi:** **https://p3nnys.github.io/bildirim-gecmisi/**
>
> **Önemli:** Ana ekrana eklerken bu **`github.io`** adresini kullan (`github.com/...` yalnızca kod sayfasıdır).

---

## v0.2.0 Yenilikler (Notisave’den İlham Alındı — Reklamsız & OLED)

- **Sohbetler sekmesi (grup & birebir gruplama):** WhatsApp, Telegram, Instagram, Mesajlar, Discord, Teams vb. mesajları artık tek tek dağınık değil, **gerçek sohbet ve grup adlarına göre** toplar. Bir sohbete dokunduğunda eskiden yeniye mesaj balonu görünümü açılır.
- **Okunmamış takibi + Tek tıkla tümünü okundu işaretle (`✓`):** Yeni gelen bildirimler yeşil rozetle işaretlenir; sohbeti açınca otomatik okundu olur.
- **Belirgin `Güncelle` butonu + Dosya seçmeden güncelleme (`#import=`):**
  - Doğrudan `logs.txt` seçebilir, **ya da** bir kere kuracağın **“Bildirimleri Aç”** kestirmesiyle hiç dosya seçmeden tek dokunuşta yeni mesajları içeri aktarabilirsin.
- **Akıllı filtreler:** `Okunmamış`, `Yıldızlı`, `Kodlar` (OTP doğrulama kodunu otomatik tespit edip tek tıkla kopyalar), `Linkler` (tıklanabilir güvenli `https://` bağlantılar), `Bugün`.
- **Gürültülü özet bildirimleri gizle:** `"2 yeni mesaj"`, `"5 sohbetten yeni mesajlar"` gibi boş özet satırları otomatik saklanır.
- **Uygulama birleştirme & engelleme:** Görünmez karakter/isim farklarından dolayı aynı uygulamanın ayrı ayrı listelenmesi düzeltildi. İstediğin uygulamayı gizleyebilir veya adını özelleştirebilirsin.
- **İsteğe bağlı 4 haneli yerel PIN kilidi:** `SHA-256` özetli, %100 cihaz içi arayüz kilidi.
- **Hafif istatistikler & dışa aktarma:** En çok bildirim gönderen uygulamalar çubukları, sohbeti `.txt` indirme, JSON/CSV yedek.

---

## Neden Android Notisave Gibi Arka Planda Kendi İçeri Düşmüyor?

Android’de Notisave `NotificationListenerService` kullandığı için bildirimler doğrudan uygulamanın içine düşer. **iOS’ta Apple, bir web uygulamasının (PWA) arka planda dosya izlemesine izin vermez.**

Bu yüzden pil tüketmeden iPhone’da mümkün olan en pratik ve ücretsiz mimari:
1. **iOS 27 Kestirmeler** bildirim geldiği an arka planda `iPhone’umda/BildirimGecmisi/logs.txt` dosyasına yazar.
2. **“Bildirimleri Aç”** kestirmesi (veya üstteki **`Güncelle`** butonu) tek dokunuşla dosya seçmeden yeni kayıtları uygulamaya aktarır.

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
| `date` | **Bildirim → Tarih** |

4. **Metin Dosyasına Ekle** (*Append to Text File*) ekle → girdi olarak **Sözlük** seç → konum **`iPhone’umda → BildirimGecmisi → logs.txt`**, **Yeni Satır Yap: Açık**.
5. Alt **`ⓘ` → Gizlilik → Kilitliyken Çalıştırmaya İzin Ver** seçeneğini **AÇ**.

### 3. Dosya Seçmeden Güncelleme Kestirmesi (“Bildirimleri Aç” — Önerilir)
1. Kestirmeler’de yeni kestirme oluştur, adını **`Bildirimleri Aç`** yap.
2. **Dosya Al** → `iPhone’umda/BildirimGecmisi/logs.txt`.
3. **Metni Böl** (*Satırlar* veya JSON bloğuysa son **80** satır — URL çok uzamasın diye önerilir).
4. **Base64 Kodla** → *Satır Sonları: Yok*.
5. **Metin**:
   ```text
   https://p3nnys.github.io/bildirim-gecmisi/#import=[Base64]
   ```
6. **URL’yi Aç** → üstteki Metin’i bağla.
7. İstersen bu kestirmeyi **Ana Ekrana Ekle** (tek ikonla hem günceller hem açar!) ve uygulamanın **Kurulum → Tek Dokunuşla Güncelleme Kestirmesi** kutusuna `Bildirimleri Aç` yazıp kaydet.

*(Not: Dosya çok büyükse `logs.txt` dosyasını zaman zaman **Güncelle → Dosyadan seç** ile de aktarabilirsin; FNV-1a tekrar eleme sayesinde aynı mesajlar asla iki kez eklenmez.)*

---

## Bilinen iOS 27 Sınırları
- **Fotoğraf / medya ekleri** otomasyon tetikleyicisine verilmez.
- **“Herkesten sil”** yeni bir tetikleyici başlatmaz (önceki kayıt arşivde kalır).
- **Face ID İste** ile kilitlenen uygulamaların bildirimleri Kestirmeler’e aktarılmaz.
- **iOS 26 ve öncesinde** Apple bildirim tetikleyicisini desteklemez.

## Gizlilik & Optimizasyon
- %100 cihaz içi, sıfır sunucu, sıfır reklam, sıfır analitik.
- Katı `Content-Security-Policy` (`connect-src 'self'`).
- OLED saf `#000000` tema, sıfır `backdrop-filter`, `content-visibility: auto`, 40’lı sayfalama, sıfır zamanlayıcı/polling.
