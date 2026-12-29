/* Bildirim Geçmişi v0.4.0 — Örnek veri üretici */

import { APP_VERSION } from './config.js';
import { canonicalizeAppId, hashId } from './utils.js';

export function buildDemoRecords(now = Date.now()) {
  const min = 60000;
  const hr = 3600000;
  const samples = [
    { app: 'net.whatsapp.WhatsApp', title: 'Bro', subtitle: '', body: 'Bir çıkartma gönderdi', ts: now - 4 * min },
    { app: 'net.whatsapp.WhatsApp', title: 'Bro', subtitle: '', body: 'Bir fotoğraf gönderdi', ts: now - 4 * min + 5000 },
    { app: 'net.whatsapp.WhatsApp', title: 'Bro', subtitle: "Ankara'daki kardeşler", body: 'Monitör fiyatı düşmüş: https://www.akakce.com/monitor/', ts: now - 8 * min },
    { app: 'net.whatsapp.WhatsApp', title: 'Gizemimm ❤️', subtitle: 'Biz büyük bi ağaç dikmek istiyoruz', body: 'Harbi yaaaaa', ts: now - 14 * min },
    { app: 'net.whatsapp.WhatsApp', title: 'Zehracık', subtitle: 'Biz büyük bi ağaç dikmek istiyoruz', body: '14:30 da buluşuyoruz, unutmayın!', ts: now - 16 * min },
    { app: 'net.whatsapp.WhatsApp', title: 'Tubacık', subtitle: 'Biz büyük bi ağaç dikmek istiyoruz', body: 'Özlemden işte kafan gitmiş 😄', ts: now - 18 * min },
    { app: 'com.xiaomi.mihome', title: 'Hareket algılandı', subtitle: '', body: 'Yatak odasında hareket tespit edildi.', ts: now - 32 * min },
    { app: 'com.apple.mobilephone', title: 'Annem', subtitle: '', body: 'Annem', ts: now - 48 * min },
    { app: 'com.apple.MobileSMS', title: '3499', subtitle: '', body: '1245 ile biten kartınız için tek kullanımlık doğrulama kodunuz: 482-913. Kimseyle paylaşmayın.', ts: now - 2 * hr },
    { app: 'com.garanti.cepsube', title: 'Bonus Card', subtitle: '', body: '1245 ile biten kartınızdan 285,00 TL harcama yapılmıştır.', ts: now - 5 * hr },
    { app: 'com.google.antigravity', title: 'Antigravity', subtitle: '', body: `v${APP_VERSION} güncellemesi hazırlandı: AES-GCM şifreli PIN ve pano senkronu aktif.`, ts: now - 26 * hr },
    { app: 'net.whatsapp.WhatsApp', title: 'WhatsApp', subtitle: '', body: '5 sohbetten yeni mesajlar', ts: now - 2 * min }
  ];

  return samples.map((s) => {
    const appId = canonicalizeAppId(s.app, '');
    return {
      id: hashId(appId, Math.floor(s.ts / 1000), s.title, s.subtitle, s.body),
      appId,
      appName: '',
      title: s.title,
      subtitle: s.subtitle,
      body: s.body,
      ts: s.ts,
      tsMissing: false,
      demo: true,
      unread: true,
      starred: false
    };
  });
}
