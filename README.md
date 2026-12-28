# Bildirim Geçmişi (iOS · %100 Yerel · Ultra Hafif PWA)

iPhone’da pil tüketmeden, sunucu veya ücretli geliştirici hesabı gerektirmeden bildirim geçmişini saklamak, uygulama uygulama gruplamak ve anında aramak için tasarlanmış **sıfır bağımlılıklı** yerel PWA.

## Neden iPhone’larda Varsayılan Bildirim Geçmişi Yok ve Bu Nasıl Çalışır?

Apple gizlilik/sandbox modeli nedeniyle iOS 26 ve öncesinde hiçbir uygulamanın (App Store’dakiler dahil) diğer uygulamaların bildirimlerini okumasına izin vermiyordu.

**iOS 27** ile birlikte Apple, **Kestirmeler (Shortcuts)** uygulamasına yeni **Bildirim (Notification) otomasyon tetikleyicisini** ekledi. Bu mimari iki parçadan oluşur:

1. **Kayıt Motoru (iOS 27 Kestirmeler):** Sıfır arka plan uygulaması, sıfır RAM beklemesi, sıfır ağ isteği. Yalnızca bildirim geldiği an iOS’un kendisi uyanır ve `iPhone’umda/BildirimGecmisi/logs.txt` dosyasına tek bir kayıt ekler.
2. **Görüntüleyici (Bu PWA):** GitHub Pages üzerinden bir kez açıp **Paylaş → Ana Ekrana Ekle** ile kurulur. Sonrasında tamamen çevrimdışı çalışır.

## Optimizasyon ve Güvenlik Özellikleri

- **Sıfır arka plan tüketimi:** `setInterval`, polling, WebSocket, animasyon döngüsü veya arka plan servisi yok.
- **Sıfır dış ağ isteği:** Dış font, CDN, ikon veya analitik yok. Katı `Content-Security-Policy` ile korunur.
- **OLED pil dostu tema:** Varsayılan saf `#000000` siyah arka plan (iPhone 17 OLED ekranda enerji tasarrufu).
- **Sıfır GPU bulanıklık yükü:** Ağır `backdrop-filter` katmanları yok.
- **Hafif DOM ve bellek:** `content-visibility: auto`, 40’lı sayfalama ve asenkron `IndexedDB` depolama.
- **Akıllı tekrar eleme:** FNV-1a özeti sayesinde büyüyen aynı `logs.txt` dosyasını her içe aktardığında yalnızca yeni bildirimler eklenir.
- **XSS koruması:** Bildirim içerikleri yalnızca güvenli metin düğümleriyle (`textContent`) basılır.
- **Çoklu format desteği:**
  - Kestirmeler **Sözlük (Dictionary)** çıktısı (tek satır veya çok satırlı ardışık JSON)
  - JSON dizisi / JSON yedek dosyası
  - `<<<NG>>>` düz metin blok şablonu
  - CSV / TSV (Türkçe & İngilizce başlık algılama)

## iPhone’da Kurulum (iOS 27+)

1. *Ayarlar → Genel → Hakkında* bölümünde **iOS 27 veya üzeri** olduğundan emin ol.
2. *Kestirmeler* uygulamasını aç → **+** → **Düzenle → Otomasyon → Bildirim**.
3. Kaydetmek istediğin uygulamaları seç (filtre bırakma).
4. **Sözlük (Dictionary)** işlemi ekle:
   - `app` → Bildirim → Uygulama → **Paket Tanıtıcısı** (*Bundle Identifier*)
   - `name` → Bildirim → Uygulama
   - `title` → Bildirim → Başlık
   - `subtitle` → Bildirim → Alt Başlık
   - `body` → Bildirim → Gövde
   - `date` → Bildirim → Tarih
5. **Metin Dosyasına Ekle (Append to Text File)** işlemi ekle → girdi olarak Sözlük çıktısını ver → konum olarak **iPhone’umda → BildirimGecmisi → `logs.txt`** seç. *(iCloud Drive yerine **iPhone’umda** seçmek ağ ve pil tüketimini sıfırlar.)*
6. *Çalıştırmadan Önce Sor* kapalı, *Bilgi (ⓘ) → Gizlilik → Kilitliyken Çalıştırmaya İzin Ver* açık olsun.
7. Bu uygulamayı Safari’de aç → **Paylaş → Ana Ekrana Ekle**.
8. Uygulamadaki **İçe Aktar** simgesiyle `logs.txt` dosyasını seçerek arşivi dilediğin an güncelle.

## Bilinen iOS 27 Sınırları

- Fotoğraf ve medya ekleri bildirim otomasyonuna verilmez, yalnızca metin gelir.
- Silinen ("Herkesten sil") bildirimler tetikleyici çalıştırmaz (önceden geldiyse arşivde kalır).
- iOS sistem kilidi (*Face ID İste*) etkin uygulamaların bildirimleri Kestirmeler’e aktarılmaz.
- Dosyadan içe aktarma elle tetiklenir; PWA doğrudan dosya sistemini arka planda izleyemez.

## GitHub Pages ile Yayınlama

1. Bu klasörü bir GitHub deposuna yükle.
2. **Settings → Pages → Build and deployment** altında `main` dalını ve `/ (root)` klasörünü seç.
3. Oluşan `https://<kullanici>.github.io/<repo>/` bağlantısını iPhone Safari’de açıp **Ana Ekrana Ekle** de.
4. Tüm yollar göreceli (`./`) olduğu için alt klasörde sorunsuz çalışır.
