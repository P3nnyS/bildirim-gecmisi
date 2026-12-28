# Bildirim Geçmişi (iOS · v0.3.0 · %100 Yerel · Pil Dostu)

iPhone’da **Mac, bilgisayar, sunucu veya ücretli Apple Developer hesabı olmadan** bildirim geçmişini kaydetmeni, **sohbet sohbet** gruplamanı ve anında aramanı sağlayan %100 yerel, reklamsız ve ultra hafif uygulama (PWA).

> **Canlı Uygulama Adresi:** **https://p3nnys.github.io/bildirim-gecmisi/**
>
> **Önemli:** Ana ekrana eklerken bu **`github.io`** adresini kullan (`github.com/...` yalnızca kod sayfasıdır).

---

## v0.3.0 Yenilikler

- **Sabit üst ve alt çubuk:** Uzun sohbetlerde veya geçmişte aşağı/yukarı kaydırırken üst başlık (`← Geri`, arama, seçenekler) ve alt sekmeler artık **asla kaybolmaz** (iOS WebKit sticky hatası düzeltildi).
- **Uygulama içi yeni sürüm bildirimi:** `./version.json` ve Service Worker algılamasıyla yeni bir sürüm yayınlandığında üstte **`Yeni sürüm hazır · Yenile`** şeridi çıkar (sıfır polling, yalnızca açılışta tek kontrol).
- **Yerel vektör (SVG) uygulama logoları:** `WA`, `TL`, `XH`, `ML` gibi harfler yerine WhatsApp, Telegram, Instagram, Mesajlar, Telefon, Mail, Xiaomi Home, Bankalar, Kargo, Alışveriş, Spotify, YouTube, Steam, Midas, Antigravity vb. için **%100 yerel, dış ağ isteksiz SVG ikonlar**.
- **Medya kartları + `Medya` filtresi:** “Bir çıkartma gönderdi”, “Bir fotoğraf gönderdi”, “Video”, “Sesli mesaj”, “Cevapsız arama”, “Konum” ve “Belge” bildirimleri özel medya kartlarıyla gösterilir ve tek dokunuşla filtrelenir.
- **Sabitlenmiş (Pinned) sohbetler:** Sohbet içi `⋮` menüsünden önemli sohbetleri en üste sabitle.
- **Sohbet cilası:** Ardışık aynı dakikalık mesajlar sıkılaştırıldı, sohbet içinde **en alta in (`↓`)** butonu ve başlıkta sohbet ikonu eklendi, `Telefon → Annem: Annem` tekrarı temizlendi.
- **Gerçek 1-dokunuş `Güncelle`:** `Kurulum`da kestirme adı tanımlıysa üstteki **`Güncelle`** butonu ara pencere açmadan doğrudan kestirmeyi çalıştırır.

---

## Dürüst Eksiler ve iOS Sınırları

- **Arka planda sıfır dokunuşla içeri düşme yok:** Android’de `NotificationListenerService` doğrudan uygulamanın içine yazar. Apple iOS’ta bir PWA’nın arka planda `logs.txt` izlemesine izin vermez; bu yüzden **Kestirme + tek dokunuş `Güncelle`** kullanılır.
- **Fotoğraf / çıkartma / sesli mesaj dosyaları gelmez:** iOS 27 Kestirmeler bildirim tetikleyicisi medya görselini paylaşmaz; yalnızca metin / medya türü etiketi gelir.
- **“Herkesten sil” etiketi düşmez:** Mesaj silindiğinde iOS tetikleyici başlatmaz (daha önce geldiyse arşivde kalır).
- **Face ID ile kilitli uygulamalar:** Sistem kilidi açık uygulamaların bildirimleri Kestirmeler’e aktarılmaz.
- **Cihazlar arası senkron yok:** %100 yerel & sıfır backend tercih edildiği için veriler yalnızca bu iPhone’da tutulur (JSON/CSV yedek mevcuttur).
- **`logs.txt` büyümesi:** Ayda bir `logs.txt` dosyasını boşaltmak Kestirmeler’i hızlandırır (uygulama içindeki IndexedDB arşivi silinmez).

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

4. **Metin Dosyasına Ekle** → girdi olarak **Sözlük** → konum **`iPhone’umda → BildirimGecmisi → logs.txt`**, **Yeni Satır Yap: Açık**.
5. Alt **`ⓘ` → Gizlilik → Kilitliyken Çalıştırmaya İzin Ver** seçeneğini **AÇ**.

### 3. Dosya Seçmeden Güncelleme (“Bildirimleri Aç” — Önerilir)
1. Kestirmeler’de yeni kestirme oluştur, adını **`Bildirimleri Aç`** yap.
2. **Dosya Al** → `iPhone’umda/BildirimGecmisi/logs.txt`.
3. **Metni Böl** (*Satırlar*) → URL çok uzamasın diye **Son N Öğeyi Al** (ör. 80).
4. **Base64 Kodla** → *Satır Sonları: Yok*.
5. **Metin**:
   ```text
   https://p3nnys.github.io/bildirim-gecmisi/#import=[Base64]
   ```
6. **URL’yi Aç** → üstteki Metin’i bağla.
7. Uygulamanın **Kurulum → Tek Dokunuşla Güncelleme Kestirmesi** kutusuna `Bildirimleri Aç` yazıp **Kaydet**’e bas! Artık **`Güncelle`** tuşu dosya seçtirmeden doğrudan çalıştırır.

## Gizlilik & Optimizasyon
- %100 cihaz içi, sıfır sunucu, sıfır reklam, sıfır analitik.
- Katı `Content-Security-Policy` (`connect-src 'self'`).
- OLED saf `#000000` tema, sıfır `backdrop-filter`, `content-visibility: auto`, 40’lı sayfalama, sıfır zamanlayıcı/polling.
