# Bildirim Geçmişi (iOS · %100 Yerel · Pil Dostu)

iPhone’da **Mac, bilgisayar, sunucu veya ücretli Apple Developer hesabı olmadan** bildirim geçmişini kaydetmeni, uygulama uygulama gruplamanı ve anında aramanı sağlayan %100 yerel ve ultra hafif uygulama (PWA).

> **Canlı Uygulama Adresi:** **https://p3nnys.github.io/bildirim-gecmisi/**
>
> **Önemli:** Ana ekrana eklerken bu **`github.io`** adresini kullan. `github.com/...` sayfası yalnızca kaynak kodunu gösterir; oradan *Ana Ekrana Ekle* dersen GitHub kısayolu eklenir.

---

## Gereksinimler

- **iPhone (iOS 27 veya üzeri)** — *Ayarlar → Genel → Hakkında* bölümünden kontrol et.
  - Apple, **iOS 26 ve öncesinde** başka uygulamaların bildirimlerini okumaya izin vermez.
  - Bu uygulama, **iOS 27** ile **Kestirmeler (Shortcuts)** uygulamasına gelen resmi **Bildirim Otomasyonu**nu kullanır.
- Ücretsiz, reklamsız, hesapsız ve %100 cihaz içi çalışır.

---

## Kurulum (Toplam ~2 Dakika)

### Adım 1 — Uygulamayı iPhone Ana Ekranına Ekle

1. iPhone’da **Safari**’yi aç ve şu adrese git:
   **`https://p3nnys.github.io/bildirim-gecmisi/`**
2. Alttaki **Paylaş** simgesine dokun → **Ana Ekrana Ekle**.
3. **Web Uygulaması Olarak Aç** seçeneğinin açık olduğundan emin ol → **Ekle**.
4. Ana ekranda **Bildirimler** ikonu oluşur. İlk açılışta dosyalar önbelleğe alınır; sonrasında **internet olmadan da** tam ekran açılır.

---

### Adım 2 — iOS 27 Kestirmeler Otomasyonunu Kur (Arka Plan Kaydı)

Bu adım, bildirim geldiği an iPhone’un kendi içinde (arka planda çalışan hiçbir uygulama olmadan) tek bir kayıt satırını yerel dosyaya eklemesini sağlar.

1. **Kestirmeler** uygulamasını aç ve sağ üstten **`+`** ile yeni bir kestirme oluştur.
2. **Otomasyon tetikleyicisini ekle:**
   - **Düzenle / Ekle → Otomasyon → Bildirim** seç.
   - Kaydetmek istediğin uygulamaları işaretle *(WhatsApp, Telegram, Gmail, Mesajlar, banka uygulamaları, kargo vb.)*.
   - **Filtre Ekle** kısmını **boş bırak** *(tüm bildirimlerin kaydedilmesi için)*.
   - **Otomasyon** anahtarını **AÇIK** yap.
   - **Bildir** anahtarını **KAPALI** yap *(her bildirimde ikinci bir Kestirmeler uyarısı çıkmasın)*.
3. **Sözlük (Dictionary) işlemi ekle:**
   - Alttaki **Arayın** kutusuna **`Sözlük`** yaz ve ekle.
   - **Yeni Öğe Ekle** ile şu **6 metin öğesini** oluştur:

   | Anahtar (küçük harf) | Değer (Bildirim değişkeninden seç) |
   | --- | --- |
   | `app` | **Bildirim → Uygulama → Paket Tanıtıcısı** *(Bundle Identifier)* |
   | `name` | **Bildirim → Uygulama** |
   | `title` | **Bildirim → Başlık** |
   | `subtitle` | **Bildirim → Alt Başlık** |
   | `body` | **Bildirim → Gövde** |
   | `date` | **Bildirim → Tarih** |

   > **Neden `app` için Paket Tanıtıcısı?** iOS 27’de üçüncü taraf uygulamalarda (ör. WhatsApp) uygulama adı boş gelebilir; *Paket Tanıtıcısı* (`net.whatsapp.WhatsApp` gibi) güvenilir gelir. Bu uygulama bilinen uygulamaları otomatik olarak düzgün isme çevirir; tanımadıklarını da uygulama içinden yeniden adlandırabilirsin.
   >
   > **Neden Sözlük?** Mesajın içinde tırnak işareti (`"`), emoji veya alt satır olsa bile kayıt dosyasının bozulmamasını sağlar.

4. **Dosyaya ekleme işlemini ekle:**
   - Alttaki **Arayın** kutusuna **`Metin Dosyasına Ekle`** *(Append to Text File)* yaz ve ekle.
   - **Metin** alanına bir üstteki **Sözlük** çıktısını bağla.
   - **Dosya Yolu** olarak **iPhone’umda** altında **`BildirimGecmisi/logs.txt`** seç *(klasör yoksa Dosyalar uygulamasında **iPhone’umda** içine `BildirimGecmisi` klasörü oluştur)*.
   - **Yeni Satır Oluştur** açık kalsın.

   > **Pil İpucu:** `iCloud Drive` yerine **iPhone’umda** seçmek her bildirimde internet/senkronizasyon kullanımını sıfırlar ve pili korur.

5. **Kilitliyken sessiz çalışmayı aç:**
   - Kestirmenin sağ üstündeki **ayar simgesi → Gizlilik** (veya bilgi **`ⓘ`**) içine gir.
   - **Kilitliyken Çalıştırmaya İzin Ver** seçeneğini **AÇ**.
   - İlk gerçek bildirim geldiğinde iOS bir kez dosya erişim izni sorarsa **Her Zaman İzin Ver** seç.

6. **İsteğe bağlı — Hızlı test:** Kendine (veya başka bir cihazdan) bir WhatsApp mesajı/SMS gönder. Ardından **Dosyalar → iPhone’umda → BildirimGecmisi → `logs.txt`** dosyasını açıp yeni satırın yazıldığını kontrol et.

#### Alternatif Düz Metin Şablonu (Sözlük Kullanmak İstemezsen)

**Sözlük** yerine **Metin** işlemi ekleyip aşağıdaki şablonu yapıştırarak **Metin Dosyasına Ekle**ye bağlayabilirsin:

```text
<<<NG>>>
t: [Tarih]
a: [Paket Tanıtıcısı]
n: [Uygulama]
h: [Başlık]
s: [Alt Başlık]
b: [Gövde]
```

*(Uygulama hem tek/çok satırlı JSON Sözlük çıktısını, hem `<<<NG>>>` bloklarını, hem de CSV/TSV ve JSON yedeklerini otomatik algılar.)*

---

### Adım 3 — Bildirim Geçmişini Aç ve Güncelle

1. Ana ekrandaki **Bildirimler** uygulamasını aç.
2. Sağ üstteki **İçe Aktar (yukarı ok)** simgesine dokun (veya **Kurulum → Kayıt dosyasından güncelle**).
3. **`iPhone’umda → BildirimGecmisi → logs.txt`** dosyasını seç.
4. Tüm bildirimler gün gün **Akış** sekmesine ve uygulama bazlı olarak **Uygulamalar** sekmesine eklenir.

- **Tekrar eden kayıt olmaz:** FNV-1a özeti sayesinde aynı büyüyen `logs.txt` dosyasını her gün tekrar içe aktarsan bile yalnızca **yeni** bildirimler eklenir.
- **Uygulama adı düzenleme:** Bir bildirime dokun → **Uygulama Adı** ile herhangi bir paket kimliğine özel isim verebilir veya sadece o uygulamanın loglarını silebilirsin.
- **Yedek & temizlik:** **Kurulum** sekmesinden JSON/CSV dışa aktarabilir, otomatik eski kayıt temizleme süresi belirleyebilir (varsayılan: *Sınırsız*) veya tek tıkla örnek/tüm verileri silebilirsin.

---

## Optimizasyon ve Gizlilik

- **%100 yerel & sıfır backend:** Hiçbir bildirim telefonunun dışına çıkmaz.
- **Sıfır arka plan tüketimi:** Arka plan servisi, `setInterval`, polling, WebSocket veya sürekli çalışan animasyon yoktur.
- **Sıfır dış ağ isteği:** Dış font, CDN veya analitik kullanılmaz; katı `Content-Security-Policy` (`connect-src 'self'`) uygulanır.
- **OLED pil dostu tema:** Varsayılan saf `#000000` siyah arka plan (açık tema da mevcuttur).
- **Hafif arayüz:** `content-visibility: auto`, 40’lı sayfalama, ağır `backdrop-filter` yok, ~27 KB gzip toplam boyut.
- **Güvenli metin işleme:** Bildirim içerikleri yalnızca `textContent` ile basılır (XSS korumalı).

---

## Sık Sorulan Sorular

**Ana Ekrana Ekle deyince GitHub simgesi ekleniyor, neden?**
`github.com/P3nnyS/bildirim-gecmisi` adresini eklediğinde iOS doğal olarak GitHub sayfasını kısayol yapar. Uygulamayı **`https://p3nnys.github.io/bildirim-gecmisi/`** adresinden eklemelisin.

**Neden tüm bildirimler otomatik uygulamanın içine düşmüyor?**
iPhone’da bir web uygulaması (PWA) arka planda telefonun dosya sistemini izleyemez. Bu yüzden pil harcamamak adına kayıtları iOS 27 Kestirmeler yerel dosyaya ekler; sen de uygulamayı açtığında tek dokunuşla `logs.txt` dosyasını yenilersin.

**Hangi bildirimler kaydedilmez? (iOS 27 sınırları)**
- **Fotoğraf / medya ekleri:** Otomasyon tetikleyicisi yalnızca metin alanlarını verir.
- **“Herkesten sil”:** Mesaj silindiğinde yeni bir tetikleyici çalışmaz; ancak mesaj geldiği an kaydedildiyse arşivde kalır.
- **Face ID ile kilitli uygulamalar:** iOS sistem kilidi (*Face ID İste*) açık olan uygulamaların bildirimleri Kestirmeler’e aktarılmaz.
- **iOS 26 ve öncesi:** Apple bildirim tetikleyicisini yalnızca iOS 27 ile eklemiştir.

**Aynı Kestirmeyi başkalarıyla paylaşırken dikkat:**
Kestirmeler dosyası/iCloud bağlantısı paylaşıldığında **Otomasyon** anahtarı güvenlik nedeniyle kapalı gelir. Alan kişilerin yalnızca tetikleyiciyi açıp kendi uygulamalarını seçmesi gerekir.

---

## Kendi Kopyanı Yayınlamak (İsteğe Bağlı)

1. Bu depoyu kendi GitHub hesabına **Fork** et.
2. Kendi deponda **Settings → Pages → Build and deployment** altında kaynak dalını ve `/ (root)` klasörünü seçip **Save** de.
3. Oluşan `https://<kullanici-adin>.github.io/<repo-adin>/` adresini iPhone Safari’den açıp **Ana Ekrana Ekle**.
   *(Tüm dosya yolları göreceli `./` olduğu için alt klasörde sorunsuz çalışır.)*
