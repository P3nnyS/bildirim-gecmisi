'use strict';

/*
 * Bildirim Geçmişi v0.2.0 — %100 Yerel, Sıfır Bağımlılıklı, Ultra Hafif iOS PWA
 * - Sohbet bazlı gruplama (grup sohbetleri + birebir mesajlar + uygulama akışları)
 * - #import= URL hash ile dosya seçmeden Kestirmeler senkronizasyonu
 * - Görünmez karakter temizleme & canonical uygulama birleştirme
 * - Okunmamış rozetleri, yıldızlı/favori, OTP kod yakalama, güvenli tıklanabilir linkler
 * - Özet bildirim gizleme, uygulama engelleme ve isteğe bağlı yerel SHA-256 PIN kilidi
 */

const DB_NAME = 'bildirim_gecmisi_v1';
const DB_VERSION = 1;
const STORE_NOTIFS = 'notifications';
const STORE_META = 'meta';
const PAGE_SIZE = 40;
const SEARCH_DEBOUNCE_MS = 140;

const KNOWN_APPS = Object.freeze({
  'net.whatsapp.whatsapp': { name: 'WhatsApp', color: '#1ea952', initials: 'WA', messaging: true },
  'com.burbn.instagram': { name: 'Instagram', color: '#d62976', initials: 'IG', messaging: true },
  'ph.telegra.telegraph': { name: 'Telegram', color: '#229ed9', initials: 'TG', messaging: true },
  'com.apple.mobilesms': { name: 'Mesajlar', color: '#28cd41', initials: 'MJ', messaging: true },
  'com.facebook.messenger': { name: 'Messenger', color: '#0084ff', initials: 'MS', messaging: true },
  'com.hammerandchisel.discord': { name: 'Discord', color: '#4752c4', initials: 'DC', messaging: true },
  'com.toyopagroup.picaboo': { name: 'Snapchat', color: '#c4a600', initials: 'SC', messaging: true },
  'com.microsoft.teams': { name: 'Teams', color: '#4b53bc', initials: 'TM', messaging: true },
  'com.apple.mobilemail': { name: 'Mail', color: '#0a84ff', initials: 'ML' },
  'com.apple.mobilephone': { name: 'Telefon', color: '#30d158', initials: 'TL' },
  'com.apple.facetime': { name: 'FaceTime', color: '#30d158', initials: 'FT' },
  'com.apple.findmy': { name: 'Bul', color: '#30d158', initials: 'BL' },
  'com.apple.passbook': { name: 'Cüzdan', color: '#1c1c1e', initials: 'CZ' },
  'com.apple.mobilenotes': { name: 'Notlar', color: '#d9a400', initials: 'NT' },
  'com.apple.reminders': { name: 'Anımsatıcılar', color: '#0a84ff', initials: 'AN' },
  'com.apple.mobilecal': { name: 'Takvim', color: '#e03a3e', initials: 'TK' },
  'com.apple.mobilesafari': { name: 'Safari', color: '#0a84ff', initials: 'SF' },
  'com.apple.news': { name: 'News', color: '#fa2d48', initials: 'NW' },
  'com.apple.shortcuts': { name: 'Kestirmeler', color: '#1f6feb', initials: 'KS' },
  'com.atebits.tweetie2': { name: 'X', color: '#2f3336', initials: 'X' },
  'com.google.gmail': { name: 'Gmail', color: '#d93025', initials: 'GM' },
  'com.google.ios.youtube': { name: 'YouTube', color: '#e52d27', initials: 'YT' },
  'com.google.maps': { name: 'Google Haritalar', color: '#1a73e8', initials: 'GH' },
  'com.google.authenticator': { name: 'Authenticator', color: '#2563eb', initials: 'AU' },
  'com.azure.authenticator': { name: 'Authenticator', color: '#0078d4', initials: 'AU' },
  'com.microsoft.skydrive': { name: 'OneDrive', color: '#0078d4', initials: 'OD' },
  'com.zhiliaoapp.musically': { name: 'TikTok', color: '#222428', initials: 'TT' },
  'com.spotify.client': { name: 'Spotify', color: '#1db954', initials: 'SP' },
  'com.linkedin.linkedin': { name: 'LinkedIn', color: '#0a66c2', initials: 'in' },
  'com.reddit.reddit': { name: 'Reddit', color: '#ff4500', initials: 'RD' },
  'com.facebook.facebook': { name: 'Facebook', color: '#1877f2', initials: 'FB' },
  'com.openai.chat': { name: 'ChatGPT', color: '#10a37f', initials: 'AI' },
  'com.xiaomi.mihome': { name: 'Xiaomi Home', color: '#00b386', initials: 'XH' },
  'com.valvesoftware.steam': { name: 'Steam', color: '#1b2838', initials: 'ST' },
  'com.riotgames.mobile.leagueconnect': { name: 'Riot Mobile', color: '#d13639', initials: 'RM' },
  'com.getmidas.app': { name: 'Midas', color: '#1d4ed8', initials: 'MD' },
  'tr.gov.saglik.enabiz': { name: 'e-Nabız', color: '#0284c7', initials: 'eN' },
  'com.dsm.trendyol': { name: 'Trendyol', color: '#f27a1a', initials: 'TY' },
  'com.trendyol.ty': { name: 'Trendyol', color: '#f27a1a', initials: 'TY' },
  'com.trendyol.trendyolgo': { name: 'Trendyol Go', color: '#f27a1a', initials: 'TG' },
  'com.hepsiburada.hepsiburada': { name: 'Hepsiburada', color: '#ff6000', initials: 'HB' },
  'com.getir.ios': { name: 'Getir', color: '#5d3ebc', initials: 'GT' },
  'com.yemeksepeti.ios': { name: 'Yemeksepeti', color: '#fa0050', initials: 'YS' },
  'com.sahibinden.sahibinden': { name: 'sahibinden', color: '#b59400', initials: 'SH' },
  'com.garanti.cepsube': { name: 'Garanti BBVA', color: '#008542', initials: 'GB' },
  'com.garantibbva.bonusflas': { name: 'BonusFlaş', color: '#008542', initials: 'BF' },
  'com.isbank.isbankcep': { name: 'İşCep', color: '#004b93', initials: 'İŞ' },
  'com.akbank.akbankdirekt': { name: 'Akbank', color: '#e30613', initials: 'AK' },
  'com.yapikredi.cep': { name: 'Yapı Kredi', color: '#004f9f', initials: 'YK' },
  'com.ziraatbank.ziraatmobil': { name: 'Ziraat Mobil', color: '#d71920', initials: 'ZM' },
  'com.enpara.enpara': { name: 'Enpara', color: '#0070ba', initials: 'EP' },
  'com.qnb.finansbank': { name: 'QNB', color: '#0a4a8f', initials: 'QN' },
  'com.denizbank.mobildeniz': { name: 'MobilDeniz', color: '#005691', initials: 'MD' },
  'com.papara.papara': { name: 'Papara', color: '#1b1b1d', initials: 'PP' },
  'tr.gov.turkiye.edevlet': { name: 'e-Devlet', color: '#d92626', initials: 'eD' },
  'com.turkcell.turkcell': { name: 'Turkcell', color: '#003a8f', initials: 'TC' },
  'com.vodafone.selfservis': { name: 'Vodafone', color: '#e60000', initials: 'VF' },
  'com.tt.oim': { name: 'Türk Telekom', color: '#0078c1', initials: 'TT' },
  'com.yurticikargo.mobil': { name: 'Yurtiçi Kargo', color: '#004e9e', initials: 'YK' },
  'com.aras.araskargo': { name: 'Aras Kargo', color: '#c8102e', initials: 'AK' },
  'com.mngkargo.mng': { name: 'MNG Kargo', color: '#f37021', initials: 'MK' },
  'com.github.stormbreaker.prod': { name: 'GitHub', color: '#24292f', initials: 'GH' }
});

const KNOWN_BY_NAME = (() => {
  const map = Object.create(null);
  for (const [bundleId, info] of Object.entries(KNOWN_APPS)) {
    const folded = info.name.toLocaleLowerCase('tr-TR').trim();
    if (!map[folded]) map[folded] = bundleId;
  }
  // Yaygın kısa eşleşmeler
  map['whatsapp business'] = 'net.whatsapp.whatsapp';
  map['mi home'] = 'com.xiaomi.mihome';
  map['microsoft teams'] = 'com.microsoft.teams';
  map['twitter'] = 'com.atebits.tweetie2';
  map['messages'] = 'com.apple.mobilesms';
  map['phone'] = 'com.apple.mobilephone';
  map['find my'] = 'com.apple.findmy';
  return map;
})();

const BADGE_PALETTE = [
  '#0a84ff', '#1f7a8c', '#2a9d8f', '#28a745', '#d97706',
  '#e05a2b', '#c2410c', '#0369a1', '#0f766e', '#dc2626', '#334155', '#0284c7'
];

const SENDER_COLORS = [
  '#5ac8fa', '#30d158', '#ffd60a', '#ff9f0a', '#64d2ff', '#ff6482', '#98d982', '#70a1ff'
];

// --- Yardımcı Fonksiyonlar ---

function stripInvisible(str) {
  return String(str || '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .trim();
}

function trFold(str) {
  return stripInvisible(str).toLocaleLowerCase('tr-TR');
}

function hashStr(input) {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function hashId(appId, tsSec, title, subtitle, body) {
  const input = `${appId}\x1f${tsSec}\x1f${title}\x1f${subtitle}\x1f${body}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return (h1 >>> 0).toString(36) + '-' + (h2 >>> 0).toString(36);
}

// Görünmez karakter, büyük/küçük harf ve iOS 27 `name`-bazlı ayrışmaları tek kimliğe indirger
function canonicalizeAppId(rawApp, rawName) {
  const cleanApp = stripInvisible(rawApp);
  const cleanName = stripInvisible(rawName);
  const appLower = cleanApp.toLowerCase();
  const nameFolded = trFold(cleanName);
  const appFolded = trFold(cleanApp);

  if (KNOWN_APPS[appLower]) return appLower;

  // Eğer rawName bilinen bir uygulama ise (ör. "WhatsApp"), rawApp'teki iOS 27 tuhaflığını yoksay
  if (nameFolded && KNOWN_BY_NAME[nameFolded]) return KNOWN_BY_NAME[nameFolded];
  if (appFolded && KNOWN_BY_NAME[appFolded]) return KNOWN_BY_NAME[appFolded];

  // Bundle ID öneki veya alt dize eşleşmesi
  if (appLower.includes('net.whatsapp') || appFolded.startsWith('whatsapp')) return 'net.whatsapp.whatsapp';
  if (appLower.includes('burbn.instagram') || appFolded === 'instagram') return 'com.burbn.instagram';
  if (appLower.includes('telegra.telegraph') || appFolded === 'telegram') return 'ph.telegra.telegraph';
  if (appLower.includes('xiaomi.mihome') || appLower.includes('xiaomi.smarthome') || appFolded.includes('xiaomi home')) return 'com.xiaomi.mihome';
  if (appLower.includes('mobilesms')) return 'com.apple.mobilesms';

  // Eğer cleanName geçerli ve kısa bir uygulama adıysa ama cleanApp yoksa veya gürültülü ise
  if (!cleanApp && cleanName) return cleanName;
  if (cleanApp) return cleanApp;
  if (cleanName) return cleanName;
  return 'bilinmeyen.uygulama';
}

function prettifyBundleId(bundleId) {
  const s = stripInvisible(bundleId);
  if (!s || s === 'bilinmeyen.uygulama') return 'Bilinmeyen Uygulama';
  if (!s.includes('.')) return s;
  const parts = s.split('.').filter(Boolean);
  const skip = new Set(['com', 'net', 'org', 'io', 'app', 'tr', 'gov', 'ios', 'mobile', 'prod', 'client']);
  let candidate = parts[parts.length - 1];
  if (candidate && skip.has(candidate.toLowerCase()) && parts.length > 1) {
    candidate = parts[parts.length - 2];
  }
  return candidate
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toLocaleUpperCase('tr-TR'));
}

function getAppMeta(appId, providedName) {
  const canonical = canonicalizeAppId(appId, providedName);
  const known = KNOWN_APPS[canonical];
  const alias = (typeof state !== 'undefined' && state.aliases)
    ? (state.aliases[canonical] || state.aliases[appId])
    : '';
  const cleanProvided = stripInvisible(providedName);
  const name = alias || (known ? known.name : (cleanProvided || prettifyBundleId(canonical)));

  let color = known ? known.color : '';
  if (!color) {
    color = BADGE_PALETTE[hashStr(trFold(name)) % BADGE_PALETTE.length];
  }

  let initials = '?';
  if (!alias && known && known.initials) {
    initials = known.initials;
  } else {
    const clean = stripInvisible(name);
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      initials = (Array.from(words[0])[0] + Array.from(words[1])[0]).toLocaleUpperCase('tr-TR');
    } else if (words.length === 1) {
      initials = Array.from(words[0]).slice(0, 2).join('').toLocaleUpperCase('tr-TR');
    }
  }

  return {
    appId: canonical,
    name,
    color,
    initials,
    messaging: Boolean(known && known.messaging)
  };
}

function getColorForLabel(label) {
  return BADGE_PALETTE[hashStr(trFold(label)) % BADGE_PALETTE.length];
}

function getSenderColor(label) {
  return SENDER_COLORS[hashStr(trFold(label)) % SENDER_COLORS.length];
}

function getInitials(label) {
  const clean = stripInvisible(label).replace(/^[^\p{L}\p{N}]+/gu, '');
  if (!clean) {
    const first = Array.from(stripInvisible(label))[0];
    return first || '#';
  }
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    const a = Array.from(words[0])[0] || '';
    const b = Array.from(words[1])[0] || '';
    return (a + b).toLocaleUpperCase('tr-TR');
  }
  return Array.from(words[0]).slice(0, 2).join('').toLocaleUpperCase('tr-TR');
}

function isSummaryNoise(rec) {
  const body = trFold(rec.body);
  if (!body) return false;
  return (
    /^\d+\s+(yeni\s+)?mesaj(\s+var)?$/.test(body) ||
    /^\d+\s+sohbetten\s+(\d+\s+)?(yeni\s+)?mesaj(lar)?$/.test(body) ||
    /^\d+\s+new\s+messages?$/.test(body) ||
    /^\d+\s+messages?\s+from\s+\d+\s+chats?$/.test(body)
  );
}

function extractOtpCode(bodyText, titleText = '') {
  const candidates = [stripInvisible(bodyText), stripInvisible(titleText)].filter(Boolean);
  const fullFolded = trFold(candidates.join(' '));
  const hasContext = /(kod|şifre|sifre|doğrulama|dogrulama|onay|otp|giriş|giris|parola|pin|code|verify|verification|one[- ]time)/.test(fullFolded);
  if (!hasContext) return '';
  for (const s of candidates) {
    const matches = s.match(/(?<!\d)\d{4,8}(?!\d)/g);
    if (!matches || matches.length === 0) continue;
    const nonYear = matches.filter((m) => !(m.length === 4 && Number(m) >= 2020 && Number(m) <= 2035));
    return (nonYear[0] || matches[0]);
  }
  return '';
}

function hasHttpUrl(text) {
  return /https?:\/\/[^\s<>"{}|\\^`[\]]+/i.test(String(text || ''));
}

// Sohbet / Grup anahtarı belirleme (Notisave benzeri gruplama!)
function getChatDescriptor(rec) {
  const meta = getAppMeta(rec.appId, rec.appName);
  const title = stripInvisible(rec.title);
  const subtitle = stripInvisible(rec.subtitle);

  if (meta.messaging) {
    if (subtitle) {
      return {
        chatKey: `${meta.appId}\x1fg\x1f${trFold(subtitle)}`,
        chatTitle: subtitle,
        isGroup: true,
        sender: title,
        meta
      };
    }
    if (title) {
      return {
        chatKey: `${meta.appId}\x1fd\x1f${trFold(title)}`,
        chatTitle: title,
        isGroup: false,
        sender: '',
        meta
      };
    }
  }

  return {
    chatKey: `${meta.appId}\x1fa`,
    chatTitle: meta.name,
    isGroup: false,
    sender: (title && trFold(title) !== trFold(meta.name)) ? title : '',
    meta
  };
}

function parseTimestamp(raw, fallbackTs) {
  if (raw === null || raw === undefined || raw === '') return fallbackTs;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw < 1e12 ? Math.round(raw * 1000) : Math.round(raw);
  }
  const s = stripInvisible(raw);
  if (!s) return fallbackTs;

  if (/^\d{10,13}$/.test(s)) {
    const n = Number(s);
    return s.length === 10 ? n * 1000 : n;
  }

  const direct = Date.parse(s);
  if (!Number.isNaN(direct)) return direct;

  const trMatch = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:[\sT]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (trMatch) {
    const [, d, m, y, hh = '0', mm = '0', ss = '0'] = trMatch;
    const dt = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }

  const months = {
    oca: 0, ocak: 0, şub: 1, sub: 1, şubat: 1, subat: 1,
    mar: 2, mart: 2, nis: 3, nisan: 3, may: 4, mayıs: 4, mayis: 4,
    haz: 5, haziran: 5, tem: 6, temmuz: 6, ağu: 7, agu: 7, ağustos: 7, agustos: 7,
    eyl: 8, eylül: 8, eylul: 8, eki: 9, ekim: 9, kas: 10, kasım: 10, kasim: 10,
    ara: 11, aralık: 11, aralik: 11
  };
  const mMatch = trFold(s).match(/(\d{1,2})\s+([a-zçğıöşü]+)\s+(\d{4})(?:.*?(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (mMatch && Object.prototype.hasOwnProperty.call(months, mMatch[2])) {
    const dt = new Date(
      Number(mMatch[3]),
      months[mMatch[2]],
      Number(mMatch[1]),
      Number(mMatch[4] || 0),
      Number(mMatch[5] || 0),
      Number(mMatch[6] || 0)
    );
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }

  return fallbackTs;
}

function startOfLocalDay(ts) {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

function formatFullDateTime(ts) {
  return new Date(ts).toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

function formatDayLabel(dayStartTs) {
  const todayStart = startOfLocalDay(Date.now());
  const diffDays = Math.round((todayStart - dayStartTs) / 86400000);
  if (diffDays === 0) return 'Bugün';
  if (diffDays === 1) return 'Dün';
  return new Date(dayStartTs).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: new Date(dayStartTs).getFullYear() === new Date().getFullYear() ? undefined : 'numeric',
    weekday: 'long'
  });
}

function formatRelativeShort(ts) {
  const todayStart = startOfLocalDay(Date.now());
  const dayTs = startOfLocalDay(ts);
  const diffDays = Math.round((todayStart - dayTs) / 86400000);
  if (diffDays === 0) return formatTime(ts);
  if (diffDays === 1) return 'Dün';
  return new Date(ts).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// --- Çoklu Format Ayrıştırıcı ---

function pickField(obj, keys) {
  const lowerMap = new Map();
  for (const k of Object.keys(obj)) {
    lowerMap.set(trFold(k), obj[k]);
  }
  for (const key of keys) {
    if (lowerMap.has(key)) {
      const v = lowerMap.get(key);
      if (v !== null && v !== undefined && stripInvisible(String(v)) !== '') {
        return v;
      }
    }
  }
  return '';
}

function objectToRecord(obj, fallbackTs, opts = {}) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  const rawAppObj = pickField(obj, ['app', 'bundleid', 'bundle_id', 'bundleidentifier', 'bundle', 'package', 'uygulama', 'app_id', 'appid']);
  let rawApp = '';
  let rawName = String(pickField(obj, ['name', 'appname', 'app_name', 'uygulama_adi', 'uygulamaadi']) || '');

  if (rawAppObj && typeof rawAppObj === 'object') {
    rawApp = String(rawAppObj.bundleIdentifier || rawAppObj.id || rawAppObj.bundle_id || '');
    if (!rawName && rawAppObj.name) rawName = String(rawAppObj.name);
  } else {
    rawApp = String(rawAppObj || '');
  }

  const title = stripInvisible(pickField(obj, ['title', 'baslik', 'başlık', 'sender', 'header']));
  const subtitle = stripInvisible(pickField(obj, ['subtitle', 'altbaslik', 'alt_baslik', 'alt başlık', 'group', 'grup']));
  const body = stripInvisible(pickField(obj, ['body', 'message', 'text', 'content', 'govde', 'gövde', 'mesaj', 'icerik', 'içerik']));
  const rawDate = pickField(obj, ['date', 'time', 'timestamp', 'ts', 'tarih', 'zaman', 'createdat', 'created_at']);

  if (!stripInvisible(rawApp) && !stripInvisible(rawName) && !title && !subtitle && !body) return null;

  const appId = canonicalizeAppId(rawApp, rawName);
  const ts = parseTimestamp(rawDate, fallbackTs);
  const id = hashId(appId, Math.floor(ts / 1000), title, subtitle, body);

  return {
    id,
    appId,
    appName: stripInvisible(rawName),
    title,
    subtitle,
    body,
    ts,
    demo: Boolean(opts.demo ?? obj.demo),
    unread: opts.unread !== undefined ? Boolean(opts.unread) : (obj.unread !== undefined ? Boolean(obj.unread) : true),
    starred: Boolean(obj.starred)
  };
}

function extractJsonObjects(text) {
  const objects = [];
  const len = text.length;
  let i = 0;

  while (i < len) {
    while (i < len && (text[i] === ' ' || text[i] === '\t' || text[i] === '\r' || text[i] === '\n' || text[i] === ',')) {
      i++;
    }
    if (i >= len) break;

    if (text[i] === '[') {
      try {
        const parsed = JSON.parse(text.slice(i));
        if (Array.isArray(parsed)) return parsed;
      } catch (_) {}
      i++;
      continue;
    }

    if (text[i] !== '{') {
      i++;
      continue;
    }

    const start = i;
    let depth = 0;
    let inString = false;
    let escaped = false;
    let end = -1;

    for (; i < len; i++) {
      const ch = text[i];
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"') inString = true;
      else if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          end = i + 1;
          i++;
          break;
        }
      }
    }

    if (end !== -1) {
      try {
        objects.push(JSON.parse(text.slice(start, end)));
      } catch (_) {}
    } else {
      break;
    }
  }
  return objects;
}

function parseBlockFormat(text, baseTs) {
  const chunks = text.split(/<<<\s*NG\s*>>>/i).slice(1);
  const records = [];
  chunks.forEach((chunk, idx) => {
    const lines = chunk.replace(/\r\n/g, '\n').split('\n');
    const obj = { app: '', name: '', title: '', subtitle: '', body: '', date: '' };
    let lastKey = '';

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (!lastKey && !line.trim()) continue;
      const m = line.match(/^(t|a|n|h|s|b|date|tarih|app|paket|name|uygulama|title|başlık|baslik|subtitle|altbaşlık|altbaslik|body|gövde|govde|mesaj)\s*:\s*(.*)$/i);
      if (m) {
        const k = trFold(m[1]);
        const v = m[2];
        if (k === 't' || k === 'date' || k === 'tarih') { obj.date = v; lastKey = 'date'; }
        else if (k === 'a' || k === 'app' || k === 'paket') { obj.app = v; lastKey = 'app'; }
        else if (k === 'n' || k === 'name' || k === 'uygulama') { obj.name = v; lastKey = 'name'; }
        else if (k === 'h' || k === 'title' || k === 'başlık' || k === 'baslik') { obj.title = v; lastKey = 'title'; }
        else if (k === 's' || k === 'subtitle' || k === 'altbaşlık' || k === 'altbaslik') { obj.subtitle = v; lastKey = 'subtitle'; }
        else if (k === 'b' || k === 'body' || k === 'gövde' || k === 'govde' || k === 'mesaj') { obj.body = v; lastKey = 'body'; }
      } else if (lastKey === 'body') {
        obj.body = obj.body ? `${obj.body}\n${line}` : line;
      }
    }

    const rec = objectToRecord(obj, baseTs - (chunks.length - idx) * 1000, { unread: true });
    if (rec) records.push(rec);
  });
  return records;
}

function parseDelimitedLine(line, delimiter) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') inQuotes = true;
    else if (ch === delimiter) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

function parseCsvOrTsv(text, baseTs) {
  const lines = text.replace(/\r\n/g, '\n').split('\n').filter((l) => l.trim() !== '');
  if (lines.length === 0) return [];
  const first = lines[0];
  const delimiter = first.includes('\t') ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
  const firstCols = parseDelimitedLine(first, delimiter).map((c) => trFold(c));

  const headerHints = new Set(['app', 'bundle', 'bundleid', 'bundle_id', 'uygulama', 'title', 'baslik', 'başlık', 'subtitle', 'body', 'message', 'mesaj', 'govde', 'gövde', 'date', 'tarih', 'time', 'timestamp', 'name', 'appname']);
  const hasHeader = firstCols.some((c) => headerHints.has(c));

  const records = [];
  const startIdx = hasHeader ? 1 : 0;
  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseDelimitedLine(lines[i], delimiter);
    if (cols.every((c) => !c.trim())) continue;
    let obj;
    if (hasHeader) {
      obj = {};
      firstCols.forEach((col, idx) => { if (col) obj[col] = cols[idx] || ''; });
    } else if (cols.length >= 4) {
      obj = {
        date: cols[0],
        app: cols[1],
        title: cols[2],
        body: cols.length >= 5 ? cols[4] : cols[3],
        subtitle: cols.length >= 5 ? cols[3] : ''
      };
    } else if (cols.length === 3) {
      obj = { app: cols[0], title: cols[1], body: cols[2] };
    } else continue;

    const rec = objectToRecord(obj, baseTs - (lines.length - i) * 1000, { unread: true });
    if (rec) records.push(rec);
  }
  return records;
}

function parseImportText(rawText) {
  const text = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!text) return [];
  const baseTs = Date.now();

  if (/<<<\s*NG\s*>>>/i.test(text)) {
    return parseBlockFormat(text, baseTs);
  }

  if (text[0] === '[' || text[0] === '{') {
    const objs = extractJsonObjects(text);
    const records = [];
    objs.forEach((obj, idx) => {
      const rec = objectToRecord(obj, baseTs - (objs.length - idx) * 1000, { unread: true });
      if (rec) records.push(rec);
    });
    if (records.length > 0) return records;
  }

  return parseCsvOrTsv(text, baseTs);
}

// Base64 UTF-8 güvenli çözümleyici (#import= URL hash için)
function decodeBase64Utf8(b64) {
  const normalized = String(b64 || '')
    .trim()
    .replace(/\s+/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  const binStr = typeof atob === 'function'
    ? atob(padded)
    : Buffer.from(padded, 'base64').toString('binary');
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

function decodeImportHash(hashStr) {
  const h = String(hashStr || '');
  if (h.startsWith('#import=')) {
    const raw = decodeURIComponent(h.slice('#import='.length));
    return decodeBase64Utf8(raw);
  }
  if (h.startsWith('#import-text=')) {
    return decodeURIComponent(h.slice('#import-text='.length));
  }
  return '';
}

// --- IndexedDB Katmanı ---

const memoryFallback = {
  notifs: new Map(),
  meta: new Map()
};

function openDb() {
  return new Promise((resolve) => {
    if (!('indexedDB' in window)) { resolve(null); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (ev) => {
      const db = ev.target.result;
      if (!db.objectStoreNames.contains(STORE_NOTIFS)) {
        const store = db.createObjectStore(STORE_NOTIFS, { keyPath: 'id' });
        store.createIndex('ts', 'ts', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function dbGetAllNotifs(db) {
  if (!db) return Array.from(memoryFallback.notifs.values());
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NOTIFS, 'readonly');
    const req = tx.objectStore(STORE_NOTIFS).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => resolve([]);
  });
}

async function dbPutNotifs(db, records) {
  if (!records.length) return;
  if (!db) { records.forEach((r) => memoryFallback.notifs.set(r.id, r)); return; }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTIFS, 'readwrite');
    const store = tx.objectStore(STORE_NOTIFS);
    for (const rec of records) store.put(rec);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDeleteNotifs(db, ids) {
  if (!ids.length) return;
  if (!db) { ids.forEach((id) => memoryFallback.notifs.delete(id)); return; }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTIFS, 'readwrite');
    const store = tx.objectStore(STORE_NOTIFS);
    for (const id of ids) store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbClearNotifs(db) {
  if (!db) { memoryFallback.notifs.clear(); return; }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTIFS, 'readwrite');
    tx.objectStore(STORE_NOTIFS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbGetMeta(db, key, fallback) {
  if (!db) return memoryFallback.meta.has(key) ? memoryFallback.meta.get(key) : fallback;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_META, 'readonly');
    const req = tx.objectStore(STORE_META).get(key);
    req.onsuccess = () => resolve(req.result ? req.result.value : fallback);
    req.onerror = () => resolve(fallback);
  });
}

async function dbSetMeta(db, key, value) {
  if (!db) { memoryFallback.meta.set(key, value); return; }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_META, 'readwrite');
    tx.objectStore(STORE_META).put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

// --- Uygulama Durumu ---

const state = {
  db: null,
  records: [],          // Yeni -> eski sıralı
  idSet: new Set(),
  aliases: {},
  blockedApps: [],      // Canonical appId listesi
  hideSummary: true,
  retentionDays: 0,
  theme: 'dark',
  shortcutName: '',
  lastSyncAt: 0,
  pinHash: '',
  pinSalt: '',
  unlocked: true,
  activeTab: 'chats',   // chats | timeline | apps | setup
  activeChatKey: '',
  chatSearchOpen: false,
  chatSearchQuery: '',
  searchQuery: '',
  catFilter: 'all',     // all | unread | starred | otp | links | today
  appFilter: '',
  displayLimit: PAGE_SIZE,
  chatsLimit: PAGE_SIZE,
  selectedRecord: null,
  aliasTargetAppId: '',
  pinMode: 'unlock',    // unlock | setup | disable
  pinBuffer: ''
};

let toastTimer = null;
let searchTimer = null;
const el = {};

function cacheElements() {
  const ids = [
    'metaThemeColor', 'appMain', 'pageTitle', 'pageSubtitle',
    'btnChatBack', 'headerActions', 'chatHeaderActions', 'updateBtnLabel',
    'searchWrap', 'filterBar', 'searchInput', 'btnClearSearch', 'filterChips', 'activeAppChip',
    'fileInput', 'tabBar', 'btnFabMarkRead', 'unreadTabDotChats', 'unreadTabDotTimeline',
    'viewChats', 'viewChatDetail', 'viewTimeline', 'viewApps', 'viewSetup',
    'chatsFilterBanner', 'chatsFilterBannerText', 'chatsList', 'chatsLoadMoreWrap', 'btnChatsLoadMore',
    'emptyChats', 'emptyChatsTitle', 'emptyChatsDesc',
    'chatMessagesContainer',
    'activeFilterBanner', 'filterBannerText', 'timelineContainer', 'loadMoreWrap', 'btnLoadMore',
    'emptyTimeline', 'emptyTitle', 'emptyDesc',
    'appsSummary', 'appsList', 'emptyApps',
    'lastSyncText', 'shortcutNameInput', 'toggleHideSummary', 'blockedCountSub',
    'pinSettingTitle', 'pinSettingSub',
    'statTotal', 'statChats', 'statSize', 'statTopApps', 'retentionSelect',
    'swStatus', 'importUrlTemplate', 'toast',
    'updateBackdrop', 'btnRunShortcutSync',
    'detailBackdrop', 'detailBadge', 'detailAppName', 'detailTime',
    'detailTitle', 'detailSubtitle', 'detailMessage', 'detailOtpBar', 'detailOtpValue',
    'detailBundleId', 'btnStarNotif',
    'chatOptionsBackdrop', 'chatOptionsTitle', 'btnChatBlockApp',
    'pasteBackdrop', 'pasteTextarea',
    'aliasBackdrop', 'aliasBundleCode', 'aliasInput',
    'blockedBackdrop', 'blockedAppsList',
    'pinOverlay', 'pinHeading', 'pinSub', 'pinDots', 'pinError'
  ];
  ids.forEach((id) => { el[id] = document.getElementById(id); });
}

// --- Kayıt İşleme & Migration ---

function enrichRecord(rec) {
  const chat = getChatDescriptor(rec);
  rec.appId = chat.meta.appId;
  rec._chatKey = chat.chatKey;
  rec._chatTitle = chat.chatTitle;
  rec._isGroup = chat.isGroup;
  rec._sender = chat.sender;
  rec._otp = extractOtpCode(rec.body, rec.title);
  rec._hasLink = hasHttpUrl(`${rec.title} ${rec.body}`);
  rec._isSummary = isSummaryNoise(rec);
  rec._search = trFold(`${chat.meta.name} ${chat.chatTitle} ${rec.appId} ${rec.title} ${rec.subtitle} ${rec.body}`);
  return rec;
}

function stripInternal(rec) {
  const { id, appId, appName, title, subtitle, body, ts, demo, unread, starred } = rec;
  return {
    id,
    appId,
    appName: appName || '',
    title: title || '',
    subtitle: subtitle || '',
    body: body || '',
    ts,
    demo: Boolean(demo),
    unread: Boolean(unread),
    starred: Boolean(starred)
  };
}

function sortRecords() {
  state.records.sort((a, b) => b.ts - a.ts);
}

function isBlocked(appId) {
  return state.blockedApps.includes(canonicalizeAppId(appId, ''));
}

function getVisibleBaseRecords() {
  return state.records.filter((r) => {
    if (state.hideSummary && r._isSummary) return false;
    if (isBlocked(r.appId)) return false;
    return true;
  });
}

function matchesCategoryAndSearch(rec, q) {
  if (state.appFilter && rec.appId !== state.appFilter) return false;
  if (state.catFilter === 'unread' && !rec.unread) return false;
  if (state.catFilter === 'starred' && !rec.starred) return false;
  if (state.catFilter === 'otp' && !rec._otp) return false;
  if (state.catFilter === 'links' && !rec._hasLink) return false;
  if (state.catFilter === 'today' && rec.ts < startOfLocalDay(Date.now())) return false;
  if (q && !rec._search.includes(q)) return false;
  return true;
}

async function addRecords(incoming, { silent = false, fromSync = false } = {}) {
  const uniqueNew = [];
  let dupes = 0;

  for (const raw of incoming) {
    if (!raw || !raw.id) continue;
    if (state.idSet.has(raw.id)) { dupes++; continue; }
    const clean = stripInternal(raw);
    clean.appId = canonicalizeAppId(clean.appId, clean.appName);
    state.idSet.add(clean.id);
    uniqueNew.push(clean);
  }

  if (uniqueNew.length > 0) {
    await dbPutNotifs(state.db, uniqueNew);
    for (const r of uniqueNew) {
      state.records.push(enrichRecord(r));
    }
    sortRecords();
    await applyRetention(true);
  }

  if (fromSync) {
    state.lastSyncAt = Date.now();
    await dbSetMeta(state.db, 'lastSyncAt', state.lastSyncAt);
  }

  render();

  if (!silent) {
    if (incoming.length === 0) {
      showToast('Geçerli bildirim kaydı bulunamadı.');
    } else if (uniqueNew.length === 0) {
      showToast(`Güncel — yeni kayıt yok (${dupes} mevcut).`);
    } else {
      showToast(dupes > 0
        ? `${uniqueNew.length} yeni bildirim eklendi (${dupes} tekrar atlandı).`
        : `${uniqueNew.length} yeni bildirim eklendi.`);
    }
  }
  return { added: uniqueNew.length, dupes };
}

async function applyRetention(skipRender = false) {
  if (!state.retentionDays || state.retentionDays <= 0) return 0;
  const cutoff = Date.now() - state.retentionDays * 86400000;
  const toDelete = [];
  const kept = [];
  for (const rec of state.records) {
    if (!rec.demo && rec.ts < cutoff) {
      toDelete.push(rec.id);
      state.idSet.delete(rec.id);
    } else {
      kept.push(rec);
    }
  }
  if (toDelete.length > 0) {
    state.records = kept;
    await dbDeleteNotifs(state.db, toDelete);
    if (!skipRender) render();
  }
  return toDelete.length;
}

// --- Güvenli DOM Metin + Link Oluşturucu (XSS-safe) ---

function appendTextWithSafeLinks(container, text) {
  const s = String(text || '');
  const regex = /(https?:\/\/[^\s<>"{}|\\^`[\]]+)/gi;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(s)) !== null) {
    if (match.index > lastIndex) {
      container.appendChild(document.createTextNode(s.slice(lastIndex, match.index)));
    }
    const rawUrl = match[1].replace(/[.,;:!?)]+$/, '');
    const trailing = match[1].slice(rawUrl.length);
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        const a = document.createElement('a');
        a.href = parsed.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = 'msg-link';
        a.textContent = rawUrl;
        a.addEventListener('click', (ev) => ev.stopPropagation());
        container.appendChild(a);
      } else {
        container.appendChild(document.createTextNode(rawUrl));
      }
    } catch (_) {
      container.appendChild(document.createTextNode(rawUrl));
    }
    if (trailing) container.appendChild(document.createTextNode(trailing));
    lastIndex = match.index + match[1].length;
  }
  if (lastIndex < s.length) {
    container.appendChild(document.createTextNode(s.slice(lastIndex)));
  }
}

function createBadge(meta) {
  const b = document.createElement('span');
  b.className = 'app-badge';
  b.style.backgroundColor = meta.color;
  b.textContent = meta.initials;
  b.setAttribute('aria-hidden', 'true');
  return b;
}

function createChatAvatar(chat) {
  const wrap = document.createElement('div');
  wrap.className = 'avatar-wrap';
  wrap.setAttribute('aria-hidden', 'true');

  const circle = document.createElement('span');
  circle.className = 'avatar-circle';
  circle.style.backgroundColor = chat.isGroup || chat.meta.messaging
    ? getColorForLabel(chat.chatTitle)
    : chat.meta.color;
  circle.textContent = chat.meta.messaging ? getInitials(chat.chatTitle) : chat.meta.initials;
  wrap.appendChild(circle);

  // Köşede küçük uygulama etiketi (hangi uygulamadan geldiği bir bakışta belli olsun)
  const pip = document.createElement('span');
  pip.className = 'avatar-app-pip';
  pip.style.backgroundColor = chat.meta.color;
  pip.textContent = chat.meta.initials;
  wrap.appendChild(pip);

  return wrap;
}

// --- Sohbetler Hesabı ---

function buildChatsFromRecords(records) {
  const map = new Map();
  for (const rec of records) {
    let chat = map.get(rec._chatKey);
    if (!chat) {
      chat = {
        chatKey: rec._chatKey,
        chatTitle: rec._chatTitle,
        isGroup: rec._isGroup,
        appId: rec.appId,
        meta: getAppMeta(rec.appId, rec.appName),
        messages: [],
        unreadCount: 0,
        hasStar: false,
        last: rec
      };
      map.set(rec._chatKey, chat);
    }
    chat.messages.push(rec);
    if (rec.unread) chat.unreadCount++;
    if (rec.starred) chat.hasStar = true;
    if (rec.ts > chat.last.ts) chat.last = rec;
  }
  const chats = Array.from(map.values());
  chats.sort((a, b) => b.last.ts - a.last.ts);
  return chats;
}

// --- Görünümleri Çiz ---

function renderChats() {
  const list = el.chatsList;
  list.textContent = '';

  const q = trFold(state.searchQuery);
  const filteredRecords = getVisibleBaseRecords().filter((r) => matchesCategoryAndSearch(r, q));
  const chats = buildChatsFromRecords(filteredRecords);

  if (state.appFilter) {
    const meta = getAppMeta(state.appFilter, '');
    el.activeAppChip.textContent = `${meta.name} ×`;
    el.activeAppChip.classList.remove('hidden');
    el.chatsFilterBanner.classList.remove('hidden');
    el.chatsFilterBannerText.textContent = `${meta.name} · ${chats.length} sohbet (${filteredRecords.length} mesaj)`;
  } else {
    el.activeAppChip.classList.add('hidden');
    el.chatsFilterBanner.classList.add('hidden');
  }

  if (chats.length === 0) {
    list.classList.add('hidden');
    el.chatsLoadMoreWrap.classList.add('hidden');
    el.emptyChats.classList.remove('hidden');
    if (state.records.length === 0) {
      el.emptyChatsTitle.textContent = 'Henüz sohbet yok';
      el.emptyChatsDesc.textContent = 'Üstteki Güncelle butonuna dokunup logs.txt dosyanı ekle; tüm grup ve birebir mesajların sohbet sohbet toplanır.';
    } else {
      el.emptyChatsTitle.textContent = 'Eşleşen sohbet yok';
      el.emptyChatsDesc.textContent = 'Arama kelimesini veya kategori filtresini değiştirebilirsin.';
    }
    return;
  }

  el.emptyChats.classList.add('hidden');
  list.classList.remove('hidden');

  const slice = chats.slice(0, state.chatsLimit);
  const frag = document.createDocumentFragment();

  for (const chat of slice) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'chat-row';
    row.addEventListener('click', () => openChat(chat.chatKey));

    const body = document.createElement('div');
    body.className = 'chat-row-body';

    const top = document.createElement('div');
    top.className = 'chat-row-top';
    const titleEl = document.createElement('span');
    titleEl.className = 'chat-row-title';
    titleEl.textContent = chat.chatTitle;
    const timeEl = document.createElement('span');
    timeEl.className = chat.unreadCount > 0 ? 'chat-row-time has-unread' : 'chat-row-time';
    timeEl.textContent = formatRelativeShort(chat.last.ts);
    top.append(titleEl, timeEl);

    const bottom = document.createElement('div');
    bottom.className = 'chat-row-bottom';
    const preview = document.createElement('span');
    preview.className = 'chat-row-preview';
    if (chat.last._sender) {
      const sStrong = document.createElement('strong');
      sStrong.textContent = `${chat.last._sender}: `;
      preview.appendChild(sStrong);
    }
    preview.appendChild(document.createTextNode(chat.last.body || chat.last.title || '(İçerik boş)'));

    const badges = document.createElement('span');
    badges.className = 'chat-row-badges';
    if (chat.hasStar) {
      const star = document.createElement('span');
      star.className = 'star-mark';
      star.textContent = '★';
      star.setAttribute('aria-label', 'Yıldızlı mesaj içerir');
      badges.appendChild(star);
    }
    if (chat.unreadCount > 0) {
      const u = document.createElement('span');
      u.className = 'unread-pill';
      u.textContent = String(chat.unreadCount);
      badges.appendChild(u);
    } else {
      const tot = document.createElement('span');
      tot.className = 'total-pill';
      tot.textContent = String(chat.messages.length);
      badges.appendChild(tot);
    }

    bottom.append(preview, badges);
    body.append(top, bottom);
    row.append(createChatAvatar(chat), body);
    frag.appendChild(row);
  }

  list.appendChild(frag);
  el.chatsLoadMoreWrap.classList.toggle('hidden', chats.length <= state.chatsLimit);
  el.btnChatsLoadMore.textContent = `Daha fazla sohbet (${chats.length - state.chatsLimit} kaldı)`;
}

function renderChatDetail() {
  const container = el.chatMessagesContainer;
  container.textContent = '';

  const q = trFold(state.chatSearchQuery);
  const msgs = state.records
    .filter((r) => r._chatKey === state.activeChatKey && !(state.hideSummary && r._isSummary))
    .filter((r) => !q || r._search.includes(q))
    .slice()
    .sort((a, b) => a.ts - b.ts); // Eskiden yeniye (WhatsApp / Notisave sohbet akışı!)

  if (msgs.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const p = document.createElement('p');
    p.className = 'empty-desc';
    p.textContent = q ? 'Bu sohbette aramayla eşleşen mesaj yok.' : 'Bu sohbette mesaj kalmadı.';
    empty.appendChild(p);
    container.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  let lastDay = -1;
  for (const rec of msgs) {
    const dayTs = startOfLocalDay(rec.ts);
    if (dayTs !== lastDay) {
      const sep = document.createElement('div');
      sep.className = 'chat-day-sep';
      sep.textContent = formatDayLabel(dayTs);
      frag.appendChild(sep);
      lastDay = dayTs;
    }

    const bubble = document.createElement('div');
    bubble.className = rec.starred ? 'msg-bubble starred' : 'msg-bubble';
    bubble.setAttribute('role', 'button');
    bubble.tabIndex = 0;
    bubble.addEventListener('click', () => openDetail(rec));
    bubble.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openDetail(rec); }
    });

    if (rec._sender) {
      const sender = document.createElement('div');
      sender.className = 'msg-sender';
      sender.style.color = getSenderColor(rec._sender);
      sender.textContent = rec._sender;
      bubble.appendChild(sender);
    }

    const textEl = document.createElement('div');
    textEl.className = 'msg-text';
    appendTextWithSafeLinks(textEl, rec.body || rec.title || '(Boş bildirim)');
    bubble.appendChild(textEl);

    if (rec._otp) {
      const otpBtn = document.createElement('button');
      otpBtn.type = 'button';
      otpBtn.className = 'msg-otp-chip';
      otpBtn.textContent = `Kodu kopyala: ${rec._otp}`;
      otpBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        copyText(rec._otp, `Kod kopyalandı: ${rec._otp}`);
      });
      bubble.appendChild(otpBtn);
    }

    const footer = document.createElement('div');
    footer.className = 'msg-footer';
    if (rec.starred) {
      const s = document.createElement('span');
      s.className = 'star-mark';
      s.textContent = '★';
      footer.appendChild(s);
    }
    const t = document.createElement('span');
    t.textContent = formatTime(rec.ts);
    footer.appendChild(t);
    bubble.appendChild(footer);

    frag.appendChild(bubble);
  }
  container.appendChild(frag);
}

function renderTimeline() {
  const container = el.timelineContainer;
  container.textContent = '';

  const q = trFold(state.searchQuery);
  const filtered = getVisibleBaseRecords().filter((r) => matchesCategoryAndSearch(r, q));

  if (state.appFilter) {
    const meta = getAppMeta(state.appFilter, '');
    el.activeAppChip.textContent = `${meta.name} ×`;
    el.activeAppChip.classList.remove('hidden');
    el.activeFilterBanner.classList.remove('hidden');
    el.filterBannerText.textContent = `${meta.name} · ${filtered.length} bildirim`;
  } else {
    el.activeAppChip.classList.add('hidden');
    el.activeFilterBanner.classList.add('hidden');
  }

  if (filtered.length === 0) {
    el.loadMoreWrap.classList.add('hidden');
    el.emptyTimeline.classList.remove('hidden');
    return;
  }

  el.emptyTimeline.classList.add('hidden');
  const slice = filtered.slice(0, state.displayLimit);

  const groups = [];
  let lastDayTs = -1;
  for (const rec of slice) {
    const dayTs = startOfLocalDay(rec.ts);
    if (dayTs !== lastDayTs) { groups.push({ dayTs, items: [] }); lastDayTs = dayTs; }
    groups[groups.length - 1].items.push(rec);
  }

  const frag = document.createDocumentFragment();
  for (const group of groups) {
    const section = document.createElement('div');
    section.className = 'day-group';
    const heading = document.createElement('div');
    heading.className = 'day-heading';
    const hLabel = document.createElement('span');
    hLabel.textContent = formatDayLabel(group.dayTs);
    const hCount = document.createElement('span');
    hCount.className = 'day-count';
    hCount.textContent = String(group.items.length);
    heading.append(hLabel, hCount);

    const list = document.createElement('div');
    list.className = 'day-list';

    for (const rec of group.items) {
      const meta = getAppMeta(rec.appId, rec.appName);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = rec.unread ? 'notif-row is-unread' : 'notif-row';
      row.addEventListener('click', () => openDetail(rec));

      const content = document.createElement('div');
      content.className = 'notif-content';
      const top = document.createElement('div');
      top.className = 'notif-top';
      const appSpan = document.createElement('span');
      appSpan.className = 'notif-app';
      appSpan.textContent = meta.name;
      if (rec.demo) {
        const tag = document.createElement('span');
        tag.className = 'demo-tag';
        tag.textContent = 'Örnek';
        appSpan.appendChild(tag);
      }
      const timeSpan = document.createElement('span');
      timeSpan.className = 'notif-time';
      timeSpan.textContent = (rec.starred ? '★ ' : '') + formatTime(rec.ts);
      top.append(appSpan, timeSpan);
      content.appendChild(top);

      if (rec.title) {
        const titleEl = document.createElement('div');
        titleEl.className = 'notif-title';
        titleEl.textContent = rec.title;
        content.appendChild(titleEl);
      }
      if (rec.subtitle) {
        const subEl = document.createElement('div');
        subEl.className = 'notif-subtitle';
        subEl.textContent = rec.subtitle;
        content.appendChild(subEl);
      }
      if (rec.body) {
        const bodyEl = document.createElement('div');
        bodyEl.className = 'notif-body';
        bodyEl.textContent = rec.body;
        content.appendChild(bodyEl);
      }
      if (rec._otp) {
        const tags = document.createElement('div');
        tags.className = 'inline-tags';
        const otpBtn = document.createElement('button');
        otpBtn.type = 'button';
        otpBtn.className = 'tag-otp';
        otpBtn.textContent = `Kodu kopyala: ${rec._otp}`;
        otpBtn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          copyText(rec._otp, `Kod kopyalandı: ${rec._otp}`);
        });
        tags.appendChild(otpBtn);
        content.appendChild(tags);
      }

      row.append(createBadge(meta), content);
      list.appendChild(row);
    }

    section.append(heading, list);
    frag.appendChild(section);
  }

  container.appendChild(frag);
  el.loadMoreWrap.classList.toggle('hidden', filtered.length <= state.displayLimit);
  el.btnLoadMore.textContent = `Daha fazla göster (${filtered.length - state.displayLimit} kaldı)`;
}

function renderApps() {
  const list = el.appsList;
  list.textContent = '';

  const q = trFold(state.searchQuery);
  const todayStart = startOfLocalDay(Date.now());
  const byApp = new Map();

  for (const rec of getVisibleBaseRecords()) {
    const meta = getAppMeta(rec.appId, rec.appName);
    let entry = byApp.get(meta.appId);
    if (!entry) {
      entry = { appId: meta.appId, meta, total: 0, today: 0, unread: 0, chats: new Set(), last: rec };
      byApp.set(meta.appId, entry);
    }
    entry.total++;
    entry.chats.add(rec._chatKey);
    if (rec.ts >= todayStart) entry.today++;
    if (rec.unread) entry.unread++;
    if (rec.ts > entry.last.ts) entry.last = rec;
  }

  let apps = Array.from(byApp.values());
  if (q) {
    apps = apps.filter((a) =>
      trFold(a.meta.name).includes(q) ||
      trFold(a.appId).includes(q) ||
      trFold(a.last.body).includes(q)
    );
  }
  apps.sort((a, b) => b.total - a.total || b.last.ts - a.last.ts);

  if (apps.length === 0) {
    el.appsSummary.classList.add('hidden');
    list.classList.add('hidden');
    el.emptyApps.classList.remove('hidden');
    return;
  }

  el.emptyApps.classList.add('hidden');
  list.classList.remove('hidden');
  el.appsSummary.classList.remove('hidden');
  const totalShown = apps.reduce((s, a) => s + a.total, 0);
  el.appsSummary.textContent = `${apps.length} uygulama · ${totalShown} toplam mesaj`;

  const frag = document.createDocumentFragment();
  for (const app of apps) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'app-row';
    row.addEventListener('click', () => {
      state.appFilter = app.appId;
      state.chatsLimit = PAGE_SIZE;
      switchTab('chats');
    });

    const body = document.createElement('div');
    body.className = 'app-row-body';
    const top = document.createElement('div');
    top.className = 'app-row-top';
    const nameEl = document.createElement('span');
    nameEl.className = 'app-row-name';
    nameEl.textContent = app.meta.name;
    const metaEl = document.createElement('span');
    metaEl.className = 'app-row-meta';
    metaEl.textContent = formatRelativeShort(app.last.ts);
    top.append(nameEl, metaEl);

    const preview = document.createElement('div');
    preview.className = 'app-row-preview';
    preview.textContent = `${app.chats.size} sohbet · ${app.last.body || app.last.title || app.appId}`;
    body.append(top, preview);

    const counts = document.createElement('div');
    counts.className = 'app-row-counts';
    const pill = document.createElement('span');
    pill.className = app.unread > 0 ? 'unread-pill' : 'count-pill';
    pill.textContent = app.unread > 0 ? `${app.unread}` : String(app.total);
    counts.appendChild(pill);
    if (app.today > 0) {
      const todayEl = document.createElement('span');
      todayEl.className = 'today-sub';
      todayEl.textContent = `${app.total} toplam`;
      counts.appendChild(todayEl);
    }

    row.append(createBadge(app.meta), body, counts);
    frag.appendChild(row);
  }
  list.appendChild(frag);
}

function renderStats() {
  const uniqueChats = new Set(getVisibleBaseRecords().map((r) => r._chatKey)).size;
  let bytes = 0;
  const counts = new Map();
  for (const r of state.records) {
    bytes += (r.id.length + r.appId.length + r.title.length + r.subtitle.length + r.body.length + 48) * 2;
    counts.set(r.appId, (counts.get(r.appId) || 0) + 1);
  }
  el.statTotal.textContent = String(state.records.length);
  el.statChats.textContent = String(uniqueChats);
  el.statSize.textContent = formatBytes(bytes);
  el.retentionSelect.value = String(state.retentionDays);
  el.toggleHideSummary.checked = state.hideSummary;
  el.shortcutNameInput.value = state.shortcutName || '';

  el.lastSyncText.textContent = state.lastSyncAt
    ? `Son güncelleme: ${formatRelativeShort(state.lastSyncAt)} (${new Date(state.lastSyncAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })})`
    : 'Henüz dosya içe aktarılmadı';

  el.blockedCountSub.textContent = state.blockedApps.length
    ? `${state.blockedApps.length} uygulama gizleniyor`
    : 'Hiçbir uygulama engellenmedi';

  el.pinSettingTitle.textContent = state.pinHash ? 'Uygulama kilidi açık (PIN)' : 'Uygulama kilidi (4 haneli PIN)';
  el.pinSettingSub.textContent = state.pinHash ? 'Kaldırmak için dokun' : 'Kapalı — yerel SHA-256 koruması';

  // En çok bildirim gönderen ilk 4 uygulama (saf CSS çubuk)
  const topBox = el.statTopApps;
  topBox.textContent = '';
  const top = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);
  if (top.length > 0) {
    const maxCount = top[0][1] || 1;
    for (const [appId, cnt] of top) {
      const meta = getAppMeta(appId, '');
      const item = document.createElement('div');
      item.className = 'mini-bar-item';
      const row = document.createElement('div');
      row.className = 'mini-bar-top';
      const nameS = document.createElement('span');
      nameS.textContent = meta.name;
      const numS = document.createElement('strong');
      numS.textContent = `${cnt}`;
      row.append(nameS, numS);
      const track = document.createElement('div');
      track.className = 'mini-bar-track';
      const fill = document.createElement('div');
      fill.className = 'mini-bar-fill';
      fill.style.width = `${Math.max(4, Math.round((cnt / maxCount) * 100))}%`;
      fill.style.backgroundColor = meta.color;
      track.appendChild(fill);
      item.append(row, track);
      topBox.appendChild(item);
    }
  }

  // Canlı URL şablonu (kullanıcının fork'unda da doğru çalışır!)
  const baseUrl = `${location.origin}${location.pathname}`;
  if (location.protocol.startsWith('http')) {
    el.importUrlTemplate.textContent = `${baseUrl}#import=[Base64]`;
  }
}

function renderUnreadIndicators() {
  const unreadTotal = getVisibleBaseRecords().reduce((acc, r) => acc + (r.unread ? 1 : 0), 0);
  el.unreadTabDotChats.classList.toggle('hidden', unreadTotal === 0);
  el.unreadTabDotTimeline.classList.toggle('hidden', unreadTotal === 0);
  const showFab = !state.activeChatKey && (state.activeTab === 'chats' || state.activeTab === 'timeline') && unreadTotal > 0;
  el.btnFabMarkRead.classList.toggle('hidden', !showFab);
}

function renderHeader() {
  const inChat = Boolean(state.activeChatKey);
  el.btnChatBack.classList.toggle('hidden', !inChat);
  el.headerActions.classList.toggle('hidden', inChat);
  el.chatHeaderActions.classList.toggle('hidden', !inChat);
  el.tabBar.classList.toggle('hidden', inChat);
  el.appMain.classList.toggle('in-chat', inChat);
  el.pageTitle.classList.toggle('chat-mode', inChat);

  if (inChat) {
    const msgs = state.records.filter((r) => r._chatKey === state.activeChatKey && !(state.hideSummary && r._isSummary));
    const sample = msgs[0];
    const meta = sample ? getAppMeta(sample.appId, sample.appName) : { name: 'Sohbet' };
    el.pageTitle.textContent = sample ? sample._chatTitle : 'Sohbet';
    el.pageSubtitle.textContent = `${meta.name} · ${msgs.length} mesaj`;
    el.searchWrap.classList.toggle('hidden', !state.chatSearchOpen);
    el.searchInput.placeholder = 'Bu sohbette ara…';
    el.filterBar.classList.add('hidden');
    return;
  }

  el.searchInput.placeholder = 'Sohbet, uygulama veya içerik ara…';
  const visible = getVisibleBaseRecords();
  const unread = visible.reduce((acc, r) => acc + (r.unread ? 1 : 0), 0);
  const syncPart = state.lastSyncAt ? ` · Son: ${formatTime(state.lastSyncAt)}` : '';

  if (state.activeTab === 'chats') {
    el.pageTitle.textContent = 'Sohbetler';
    el.pageSubtitle.textContent = visible.length
      ? `${unread > 0 ? `${unread} yeni · ` : ''}${visible.length} mesaj${syncPart}`
      : '%100 yerel · Cihaz içi arşiv';
    el.searchWrap.classList.remove('hidden');
    el.filterBar.classList.remove('hidden');
  } else if (state.activeTab === 'timeline') {
    el.pageTitle.textContent = 'Akış';
    el.pageSubtitle.textContent = visible.length ? `${visible.length} bildirim${syncPart}` : 'Henüz bildirim yok';
    el.searchWrap.classList.remove('hidden');
    el.filterBar.classList.remove('hidden');
  } else if (state.activeTab === 'apps') {
    el.pageTitle.textContent = 'Uygulamalar';
    const appCount = new Set(visible.map((r) => r.appId)).size;
    el.pageSubtitle.textContent = appCount ? `${appCount} farklı uygulama${syncPart}` : 'Henüz uygulama yok';
    el.searchWrap.classList.remove('hidden');
    el.filterBar.classList.add('hidden');
  } else {
    el.pageTitle.textContent = 'Kurulum';
    el.pageSubtitle.textContent = 'Güncelleme, filtre, PIN ve rehber';
    el.searchWrap.classList.add('hidden');
    el.filterBar.classList.add('hidden');
  }
}

function render() {
  renderHeader();
  if (state.activeChatKey) {
    renderChatDetail();
  } else if (state.activeTab === 'chats') {
    renderChats();
  } else if (state.activeTab === 'timeline') {
    renderTimeline();
  } else if (state.activeTab === 'apps') {
    renderApps();
  }
  renderStats();
  renderUnreadIndicators();
}

function switchTab(tab) {
  state.activeChatKey = '';
  state.chatSearchOpen = false;
  state.chatSearchQuery = '';
  state.activeTab = tab;
  el.searchInput.value = state.searchQuery;
  el.btnClearSearch.classList.toggle('hidden', !state.searchQuery);

  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });

  el.viewChats.classList.toggle('active', tab === 'chats');
  el.viewChatDetail.classList.remove('active');
  el.viewTimeline.classList.toggle('active', tab === 'timeline');
  el.viewApps.classList.toggle('active', tab === 'apps');
  el.viewSetup.classList.toggle('active', tab === 'setup');
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

async function openChat(chatKey) {
  state.activeChatKey = chatKey;
  state.chatSearchOpen = false;
  state.chatSearchQuery = '';
  el.searchInput.value = '';
  el.btnClearSearch.classList.add('hidden');

  // Sohbetteki okunmamışları otomatik okundu yap
  const changed = [];
  for (const r of state.records) {
    if (r._chatKey === chatKey && r.unread) {
      r.unread = false;
      changed.push(stripInternal(r));
    }
  }
  if (changed.length > 0) await dbPutNotifs(state.db, changed);

  el.viewChats.classList.remove('active');
  el.viewTimeline.classList.remove('active');
  el.viewApps.classList.remove('active');
  el.viewSetup.classList.remove('active');
  el.viewChatDetail.classList.add('active');
  render();
  // Sohbeti açınca en alttaki (en yeni) mesaja in
  requestAnimationFrame(() => window.scrollTo(0, document.body.scrollHeight));
}

function closeChat() {
  switchTab(state.activeTab === 'setup' ? 'chats' : state.activeTab);
}

async function markAllRead() {
  const changed = [];
  for (const r of state.records) {
    if (r.unread) {
      r.unread = false;
      changed.push(stripInternal(r));
    }
  }
  if (changed.length === 0) {
    showToast('Tüm bildirimler zaten okundu.');
    return;
  }
  await dbPutNotifs(state.db, changed);
  render();
  showToast(`${changed.length} bildirim okundu işaretlendi.`);
}

// --- Örnek Veri ---

function buildDemoRecords() {
  const now = Date.now();
  const min = 60000;
  const hr = 3600000;
  const samples = [
    { app: 'net.whatsapp.WhatsApp', title: 'Bro', subtitle: "Ankara'daki kardeşler", body: 'Monitör fiyatı düşmüş: https://www.akakce.com/monitor/', ts: now - 6 * min },
    { app: 'net.whatsapp.WhatsApp', title: 'Gizemimm ❤️', subtitle: 'Biz büyük bi ağaç dikmek istiyoruz', body: 'Harbi yaaaaa', ts: now - 14 * min },
    { app: 'net.whatsapp.WhatsApp', title: 'Zehracık', subtitle: 'Biz büyük bi ağaç dikmek istiyoruz', body: '14:30 da buluşuyoruz, unutmayın!', ts: now - 16 * min },
    { app: 'net.whatsapp.WhatsApp', title: 'Tubacık', subtitle: 'Biz büyük bi ağaç dikmek istiyoruz', body: 'Özlemden işte kafan gitmiş 😄', ts: now - 18 * min },
    { app: 'net.whatsapp.WhatsApp', title: 'Annem', subtitle: '', body: 'Pazar kahvaltıya bekliyoruz, eksikleri yaz.', ts: now - 42 * min },
    { app: 'com.xiaomi.mihome', title: 'Hareket algılandı', subtitle: '', body: 'Yatak odasında hareket tespit edildi.', ts: now - 48 * min },
    { app: 'com.apple.MobileSMS', title: '3499', subtitle: '', body: 'Tek kullanımlık doğrulama kodunuz: 482913. Kimseyle paylaşmayın.', ts: now - 2 * hr },
    { app: 'com.garanti.cepsube', title: 'Bonus Card', subtitle: '', body: '1245 ile biten kartınızdan 285,00 TL harcama yapılmıştır.', ts: now - 5 * hr },
    { app: 'ph.telegra.Telegraph', title: 'Yazılım Kanalı', subtitle: '', body: 'iOS 27 Kestirmeler #import tek dokunuş güncelleme rehberi yayında.', ts: now - 26 * hr },
    { app: 'com.trendyol.ty', title: 'Siparişin yolda!', subtitle: '', body: 'Sipariş #928471 kargoya verildi.', ts: now - 30 * hr },
    { app: 'net.whatsapp.WhatsApp', title: 'WhatsApp', subtitle: '', body: '5 sohbetten yeni mesajlar', ts: now - 3 * min } // Özet filtresi testi için
  ];
  return samples.map((s) => ({
    id: hashId(canonicalizeAppId(s.app, ''), Math.floor(s.ts / 1000), s.title, s.subtitle, s.body),
    appId: canonicalizeAppId(s.app, ''),
    appName: '',
    title: s.title,
    subtitle: s.subtitle,
    body: s.body,
    ts: s.ts,
    demo: true,
    unread: true,
    starred: false
  }));
}

// --- Tema / Toast / Pano ---

function applyTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  el.metaThemeColor.setAttribute('content', state.theme === 'light' ? '#f2f2f7' : '#000000');
}

async function toggleTheme() {
  const next = state.theme === 'light' ? 'dark' : 'light';
  applyTheme(next);
  await dbSetMeta(state.db, 'theme', next);
  showToast(next === 'dark' ? 'OLED siyah tema açıldı.' : 'Açık tema açıldı.');
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.toast.classList.add('hidden'); toastTimer = null; }, 2700);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg || 'Kopyalandı.');
  } catch (_) {
    showToast('Pano izni verilemedi.');
  }
}

// --- Güncelleme Akışı ---

function handleQuickUpdateClick() {
  if (state.shortcutName) {
    el.btnRunShortcutSync.textContent = `“${state.shortcutName}” ile Güncelle`;
    el.updateBackdrop.classList.remove('hidden');
  } else {
    el.fileInput.click();
  }
}

function runShortcutSync() {
  el.updateBackdrop.classList.add('hidden');
  const url = `shortcuts://run-shortcut?name=${encodeURIComponent(state.shortcutName)}`;
  window.location.href = url;
}

async function checkUrlImport() {
  const h = window.location.hash || '';
  if (!h.startsWith('#import=') && !h.startsWith('#import-text=')) return;
  try {
    const decoded = decodeImportHash(h);
    history.replaceState(null, '', location.pathname + location.search);
    if (!decoded) return;
    const recs = parseImportText(decoded);
    if (recs.length > 0) {
      await addRecords(recs, { fromSync: true });
      switchTab('chats');
    } else {
      showToast('Kestirmeden gelen veride geçerli kayıt yok.');
    }
  } catch (_) {
    history.replaceState(null, '', location.pathname + location.search);
    showToast('Kestirme verisi çözülemedi (Base64 kontrol et).');
  }
}

// --- Detay / Alias / Engel / Dışa Aktarma ---

function openDetail(rec) {
  state.selectedRecord = rec;
  if (rec.unread) {
    rec.unread = false;
    dbPutNotifs(state.db, [stripInternal(rec)]);
    renderUnreadIndicators();
  }
  const meta = getAppMeta(rec.appId, rec.appName);
  el.detailBadge.textContent = meta.initials;
  el.detailBadge.style.backgroundColor = meta.color;
  el.detailAppName.textContent = meta.name;
  el.detailTime.textContent = formatFullDateTime(rec.ts);
  el.detailTitle.textContent = rec.title || '(Başlık yok)';
  el.detailSubtitle.textContent = rec.subtitle || '';
  el.detailSubtitle.classList.toggle('hidden', !rec.subtitle);
  el.detailMessage.textContent = '';
  appendTextWithSafeLinks(el.detailMessage, rec.body || '(İçerik metni boş)');

  if (rec._otp) {
    el.detailOtpValue.textContent = rec._otp;
    el.detailOtpBar.classList.remove('hidden');
  } else {
    el.detailOtpBar.classList.add('hidden');
  }
  el.detailBundleId.textContent = rec.appId;
  el.btnStarNotif.textContent = rec.starred ? 'Yıldızı Kaldır' : 'Yıldızla';
  el.detailBackdrop.classList.remove('hidden');
}

function closeDetail() {
  el.detailBackdrop.classList.add('hidden');
  state.selectedRecord = null;
}

function openAliasSheet(appId) {
  state.aliasTargetAppId = canonicalizeAppId(appId, '');
  const meta = getAppMeta(state.aliasTargetAppId, '');
  el.aliasBundleCode.textContent = state.aliasTargetAppId;
  el.aliasInput.value = state.aliases[state.aliasTargetAppId] || meta.name;
  el.aliasBackdrop.classList.remove('hidden');
  el.aliasInput.focus();
}

function openBlockedSheet() {
  const list = el.blockedAppsList;
  list.textContent = '';
  const allAppIds = Array.from(new Set([
    ...state.records.map((r) => r.appId),
    ...state.blockedApps
  ]));
  allAppIds.sort((a, b) => getAppMeta(a, '').name.localeCompare(getAppMeta(b, '').name, 'tr-TR'));

  if (allAppIds.length === 0) {
    const row = document.createElement('div');
    row.className = 'cell-row';
    row.textContent = 'Henüz kayıtlı uygulama yok.';
    list.appendChild(row);
  } else {
    allAppIds.forEach((appId, idx) => {
      if (idx > 0) {
        const div = document.createElement('div');
        div.className = 'cell-divider';
        list.appendChild(div);
      }
      const meta = getAppMeta(appId, '');
      const row = document.createElement('div');
      row.className = 'cell-row';
      const body = document.createElement('div');
      body.className = 'cell-body';
      const title = document.createElement('div');
      title.className = 'cell-title';
      title.textContent = meta.name;
      const sub = document.createElement('div');
      sub.className = 'cell-sub';
      sub.textContent = appId;
      body.append(title, sub);

      const sw = document.createElement('input');
      sw.type = 'checkbox';
      sw.className = 'ios-switch';
      sw.checked = state.blockedApps.includes(appId);
      sw.setAttribute('aria-label', `${meta.name} gizle`);
      sw.addEventListener('change', async () => {
        if (sw.checked) {
          if (!state.blockedApps.includes(appId)) state.blockedApps.push(appId);
        } else {
          state.blockedApps = state.blockedApps.filter((x) => x !== appId);
        }
        await dbSetMeta(state.db, 'blockedApps', state.blockedApps);
        render();
      });

      row.append(createBadge(meta), body, sw);
      list.appendChild(row);
    });
  }
  el.blockedBackdrop.classList.remove('hidden');
}

function downloadFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeCsvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

function exportJson() {
  if (!state.records.length) { showToast('Dışa aktarılacak kayıt yok.'); return; }
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    aliases: state.aliases,
    blockedApps: state.blockedApps,
    notifications: state.records.map(stripInternal)
  };
  downloadFile(`bildirim-yedek-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  showToast('JSON yedek indirildi.');
}

function exportCsv() {
  if (!state.records.length) { showToast('Dışa aktarılacak kayıt yok.'); return; }
  const header = ['Tarih', 'Uygulama', 'PaketID', 'Baslik', 'AltBaslik', 'Icerik', 'Yildizli'].map(safeCsvCell).join(',');
  const rows = state.records.map((r) => {
    const meta = getAppMeta(r.appId, r.appName);
    return [new Date(r.ts).toISOString(), meta.name, r.appId, r.title, r.subtitle, r.body, r.starred ? '1' : '0'].map(safeCsvCell).join(',');
  });
  downloadFile(`bildirimler-${new Date().toISOString().slice(0, 10)}.csv`, '\uFEFF' + [header, ...rows].join('\n'), 'text/csv;charset=utf-8');
  showToast('CSV dosyası indirildi.');
}

function exportActiveChatTxt() {
  const msgs = state.records
    .filter((r) => r._chatKey === state.activeChatKey)
    .slice()
    .sort((a, b) => a.ts - b.ts);
  if (!msgs.length) return;
  const title = msgs[0]._chatTitle || 'sohbet';
  const lines = msgs.map((m) => `[${formatFullDateTime(m.ts)}] ${m._sender ? m._sender + ': ' : ''}${m.body || m.title}`);
  const safeName = trFold(title).replace(/[^a-z0-9çğıöşü]+/g, '-').replace(/^-|-$/g, '') || 'sohbet';
  downloadFile(`${safeName}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
  showToast('Sohbet metni indirildi.');
}

async function handleFileSelected(ev) {
  const file = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    const trimmed = text.replace(/^\uFEFF/, '').trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && Array.isArray(parsed.notifications)) {
          if (parsed.aliases && typeof parsed.aliases === 'object') {
            state.aliases = { ...state.aliases, ...parsed.aliases };
            await dbSetMeta(state.db, 'aliases', state.aliases);
          }
          if (Array.isArray(parsed.blockedApps)) {
            state.blockedApps = Array.from(new Set([...state.blockedApps, ...parsed.blockedApps]));
            await dbSetMeta(state.db, 'blockedApps', state.blockedApps);
          }
          const recs = parsed.notifications.map((o, idx) => objectToRecord(o, Date.now() - idx * 1000)).filter(Boolean);
          await addRecords(recs, { fromSync: true });
          if (recs.length && state.activeTab === 'setup') switchTab('chats');
          return;
        }
      } catch (_) {}
    }
    const records = parseImportText(text);
    await addRecords(records, { fromSync: true });
    if (records.length > 0 && state.activeTab === 'setup') switchTab('chats');
  } catch (_) {
    showToast('Dosya okunurken hata oluştu.');
  }
}

// --- Yerel SHA-256 PIN Kilidi ---

async function sha256Hex(str) {
  const buf = new TextEncoder().encode(str);
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function updatePinDots() {
  const spans = el.pinDots.querySelectorAll('span');
  spans.forEach((sp, i) => sp.classList.toggle('filled', i < state.pinBuffer.length));
}

function openPinOverlay(mode) {
  state.pinMode = mode;
  state.pinBuffer = '';
  el.pinError.classList.add('hidden');
  el.pinError.textContent = '';
  if (mode === 'unlock') {
    el.pinHeading.textContent = 'PIN Gir';
    el.pinSub.textContent = 'Bildirim arşivini açmak için 4 haneli şifreni gir.';
  } else if (mode === 'setup') {
    el.pinHeading.textContent = 'Yeni 4 Haneli PIN';
    el.pinSub.textContent = 'Bu cihazda yerel kilit olarak kaydedilir (unutursan site verilerini sıfırlaman gerekir).';
  } else {
    el.pinHeading.textContent = 'Kilidi Kaldır';
    el.pinSub.textContent = 'Kapatmak için mevcut PIN kodunu gir.';
  }
  const cancelBtn = el.pinOverlay.querySelector('[data-key="cancel"]');
  cancelBtn.classList.toggle('hidden', mode === 'unlock');
  updatePinDots();
  el.pinOverlay.classList.remove('hidden');
}

async function handlePinSubmit() {
  const pin = state.pinBuffer;
  if (state.pinMode === 'setup') {
    if (!state.pinSalt) {
      const arr = new Uint8Array(12);
      crypto.getRandomValues(arr);
      state.pinSalt = Array.from(arr).map((b) => b.toString(16).padStart(2, '0')).join('');
      await dbSetMeta(state.db, 'pinSalt', state.pinSalt);
    }
    state.pinHash = await sha256Hex(`${state.pinSalt}:${pin}`);
    await dbSetMeta(state.db, 'pinHash', state.pinHash);
    el.pinOverlay.classList.add('hidden');
    renderStats();
    showToast('4 haneli PIN kilidi açıldı.');
    return;
  }

  const attempt = await sha256Hex(`${state.pinSalt}:${pin}`);
  if (attempt !== state.pinHash) {
    state.pinBuffer = '';
    updatePinDots();
    el.pinError.textContent = 'Hatalı PIN, tekrar dene.';
    el.pinError.classList.remove('hidden');
    return;
  }

  if (state.pinMode === 'disable') {
    state.pinHash = '';
    await dbSetMeta(state.db, 'pinHash', '');
    el.pinOverlay.classList.add('hidden');
    renderStats();
    showToast('PIN kilidi kapatıldı.');
  } else {
    state.unlocked = true;
    el.pinOverlay.classList.add('hidden');
  }
}

// --- Olay Dinleyicileri ---

function bindEvents() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  el.btnChatBack.addEventListener('click', closeChat);
  document.getElementById('btnThemeToggle').addEventListener('click', toggleTheme);
  document.getElementById('btnQuickImport').addEventListener('click', handleQuickUpdateClick);
  document.getElementById('btnImportFile').addEventListener('click', () => el.fileInput.click());
  document.getElementById('btnEmptyImport').addEventListener('click', handleQuickUpdateClick);
  document.getElementById('btnTimelineImport').addEventListener('click', handleQuickUpdateClick);
  document.getElementById('btnAppsEmptyImport').addEventListener('click', handleQuickUpdateClick);
  el.fileInput.addEventListener('change', handleFileSelected);

  // Update sheet
  document.getElementById('btnCloseUpdate').addEventListener('click', () => el.updateBackdrop.classList.add('hidden'));
  el.updateBackdrop.addEventListener('click', (ev) => { if (ev.target === el.updateBackdrop) el.updateBackdrop.classList.add('hidden'); });
  el.btnRunShortcutSync.addEventListener('click', runShortcutSync);
  document.getElementById('btnPickFileFromSheet').addEventListener('click', () => { el.updateBackdrop.classList.add('hidden'); el.fileInput.click(); });
  document.getElementById('btnPasteFromSheet').addEventListener('click', () => { el.updateBackdrop.classList.add('hidden'); el.pasteBackdrop.classList.remove('hidden'); el.pasteTextarea.focus(); });

  // Shortcut name save
  document.getElementById('btnSaveShortcutName').addEventListener('click', async () => {
    state.shortcutName = el.shortcutNameInput.value.trim();
    await dbSetMeta(state.db, 'shortcutName', state.shortcutName);
    showToast(state.shortcutName ? `Güncelle tuşu “${state.shortcutName}” kestirmesine bağlandı.` : 'Dosya seçici moduna dönüldü.');
  });
  document.getElementById('btnClearShortcutName').addEventListener('click', async () => {
    state.shortcutName = '';
    el.shortcutNameInput.value = '';
    await dbSetMeta(state.db, 'shortcutName', '');
    showToast('Kestirme bağlantısı kaldırıldı.');
  });

  // Demo
  const loadDemo = async () => {
    const res = await addRecords(buildDemoRecords(), { silent: true });
    showToast(res.added > 0 ? `${res.added} örnek bildirim yüklendi.` : 'Örnek veriler zaten yüklü.');
    switchTab('chats');
  };
  document.getElementById('btnEmptyDemo').addEventListener('click', loadDemo);
  document.getElementById('btnLoadDemo').addEventListener('click', loadDemo);
  document.getElementById('btnEmptyGuide').addEventListener('click', () => {
    switchTab('setup');
    document.getElementById('iosGuideSection').scrollIntoView({ behavior: 'auto', block: 'start' });
  });

  // Search
  el.searchInput.addEventListener('input', () => {
    const val = el.searchInput.value;
    el.btnClearSearch.classList.toggle('hidden', !val);
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (state.activeChatKey) {
        state.chatSearchQuery = val;
        renderChatDetail();
      } else {
        state.searchQuery = val;
        state.displayLimit = PAGE_SIZE;
        state.chatsLimit = PAGE_SIZE;
        if (state.activeTab === 'chats') renderChats();
        else if (state.activeTab === 'timeline') renderTimeline();
        else if (state.activeTab === 'apps') renderApps();
      }
    }, SEARCH_DEBOUNCE_MS);
  });

  el.btnClearSearch.addEventListener('click', () => {
    el.searchInput.value = '';
    el.btnClearSearch.classList.add('hidden');
    if (state.activeChatKey) state.chatSearchQuery = '';
    else state.searchQuery = '';
    render();
    el.searchInput.focus();
  });

  // Chat header actions
  document.getElementById('btnChatSearchToggle').addEventListener('click', () => {
    state.chatSearchOpen = !state.chatSearchOpen;
    if (!state.chatSearchOpen) { state.chatSearchQuery = ''; el.searchInput.value = ''; }
    renderHeader();
    renderChatDetail();
    if (state.chatSearchOpen) el.searchInput.focus();
  });
  document.getElementById('btnChatOptions').addEventListener('click', () => {
    const sample = state.records.find((r) => r._chatKey === state.activeChatKey);
    if (!sample) return;
    el.chatOptionsTitle.textContent = sample._chatTitle;
    el.chatOptionsBackdrop.classList.remove('hidden');
  });
  document.getElementById('btnCloseChatOptions').addEventListener('click', () => el.chatOptionsBackdrop.classList.add('hidden'));
  el.chatOptionsBackdrop.addEventListener('click', (ev) => { if (ev.target === el.chatOptionsBackdrop) el.chatOptionsBackdrop.classList.add('hidden'); });
  document.getElementById('btnChatExportTxt').addEventListener('click', () => { el.chatOptionsBackdrop.classList.add('hidden'); exportActiveChatTxt(); });
  document.getElementById('btnChatRenameApp').addEventListener('click', () => {
    const sample = state.records.find((r) => r._chatKey === state.activeChatKey);
    el.chatOptionsBackdrop.classList.add('hidden');
    if (sample) openAliasSheet(sample.appId);
  });
  el.btnChatBlockApp.addEventListener('click', async () => {
    const sample = state.records.find((r) => r._chatKey === state.activeChatKey);
    el.chatOptionsBackdrop.classList.add('hidden');
    if (!sample) return;
    if (!state.blockedApps.includes(sample.appId)) {
      state.blockedApps.push(sample.appId);
      await dbSetMeta(state.db, 'blockedApps', state.blockedApps);
    }
    showToast(`${getAppMeta(sample.appId, '').name} gizlendi.`);
    closeChat();
  });
  document.getElementById('btnChatDeleteAll').addEventListener('click', async () => {
    const ids = state.records.filter((r) => r._chatKey === state.activeChatKey).map((r) => r.id);
    el.chatOptionsBackdrop.classList.add('hidden');
    if (!ids.length) return;
    if (!window.confirm(`Bu sohbetteki ${ids.length} mesaj kalıcı olarak silinsin mi?`)) return;
    await dbDeleteNotifs(state.db, ids);
    ids.forEach((id) => state.idSet.delete(id));
    state.records = state.records.filter((r) => r._chatKey !== state.activeChatKey);
    showToast(`${ids.length} mesaj silindi.`);
    closeChat();
  });

  // Filter chips
  el.filterChips.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.chip');
    if (!btn) return;
    if (btn.id === 'activeAppChip') {
      state.appFilter = '';
      render();
      return;
    }
    if (!btn.dataset.cat) return;
    state.catFilter = btn.dataset.cat;
    state.displayLimit = PAGE_SIZE;
    state.chatsLimit = PAGE_SIZE;
    el.filterChips.querySelectorAll('.chip[data-cat]').forEach((c) => {
      c.classList.toggle('active', c.dataset.cat === state.catFilter);
    });
    if (state.activeTab === 'chats') renderChats();
    else if (state.activeTab === 'timeline') renderTimeline();
  });

  const clearAppFilter = () => { state.appFilter = ''; render(); };
  document.getElementById('btnClearAppFilter').addEventListener('click', clearAppFilter);
  document.getElementById('btnClearAppFilterChats').addEventListener('click', clearAppFilter);

  el.btnLoadMore.addEventListener('click', () => { state.displayLimit += PAGE_SIZE; renderTimeline(); });
  el.btnChatsLoadMore.addEventListener('click', () => { state.chatsLimit += PAGE_SIZE; renderChats(); });

  // Mark all read
  el.btnFabMarkRead.addEventListener('click', markAllRead);
  document.getElementById('btnMarkAllReadSettings').addEventListener('click', markAllRead);

  // Hide summary toggle
  el.toggleHideSummary.addEventListener('change', async () => {
    state.hideSummary = el.toggleHideSummary.checked;
    await dbSetMeta(state.db, 'hideSummary', state.hideSummary);
    render();
    showToast(state.hideSummary ? 'Özet bildirimler gizlendi.' : 'Özet bildirimler gösteriliyor.');
  });

  // Blocked sheet
  document.getElementById('btnOpenBlocked').addEventListener('click', openBlockedSheet);
  document.getElementById('btnCloseBlocked').addEventListener('click', () => el.blockedBackdrop.classList.add('hidden'));
  el.blockedBackdrop.addEventListener('click', (ev) => { if (ev.target === el.blockedBackdrop) el.blockedBackdrop.classList.add('hidden'); });

  // PIN lock
  document.getElementById('btnTogglePin').addEventListener('click', () => {
    if (!window.crypto || !crypto.subtle) {
      showToast('PIN kilidi yalnızca HTTPS üzerinde desteklenir.');
      return;
    }
    openPinOverlay(state.pinHash ? 'disable' : 'setup');
  });
  document.getElementById('pinPad').addEventListener('click', (ev) => {
    const btn = ev.target.closest('button[data-key]');
    if (!btn) return;
    const key = btn.dataset.key;
    if (key === 'cancel') { el.pinOverlay.classList.add('hidden'); return; }
    if (key === 'del') { state.pinBuffer = state.pinBuffer.slice(0, -1); updatePinDots(); return; }
    if (/^\d$/.test(key) && state.pinBuffer.length < 4) {
      state.pinBuffer += key;
      updatePinDots();
      if (state.pinBuffer.length === 4) handlePinSubmit();
    }
  });

  // Retention / Export / Delete
  el.retentionSelect.addEventListener('change', async () => {
    state.retentionDays = Number(el.retentionSelect.value) || 0;
    await dbSetMeta(state.db, 'retentionDays', state.retentionDays);
    const removed = await applyRetention(false);
    showToast(removed > 0 ? `Süre güncellendi (${removed} eski kayıt silindi).` : 'Saklama süresi güncellendi.');
  });
  document.getElementById('btnExportJson').addEventListener('click', exportJson);
  document.getElementById('btnExportCsv').addEventListener('click', exportCsv);
  document.getElementById('btnDeleteDemo').addEventListener('click', async () => {
    const demoIds = state.records.filter((r) => r.demo).map((r) => r.id);
    if (!demoIds.length) { showToast('Silinecek örnek veri yok.'); return; }
    await dbDeleteNotifs(state.db, demoIds);
    demoIds.forEach((id) => state.idSet.delete(id));
    state.records = state.records.filter((r) => !r.demo);
    render();
    showToast(`${demoIds.length} örnek kayıt silindi.`);
  });
  document.getElementById('btnClearAll').addEventListener('click', async () => {
    if (!state.records.length) { showToast('Arşiv zaten boş.'); return; }
    if (!window.confirm('Cihazdaki tüm bildirim kayıtları kalıcı olarak silinecek. Devam edilsin mi?')) return;
    await dbClearNotifs(state.db);
    state.records = [];
    state.idSet.clear();
    state.appFilter = '';
    state.activeChatKey = '';
    render();
    showToast('Tüm yerel arşiv temizlendi.');
  });

  // Copy import URL template
  document.getElementById('btnCopyImportUrl').addEventListener('click', () => {
    copyText(el.importUrlTemplate.textContent, 'URL şablonu kopyalandı.');
  });

  // Detail sheet
  document.getElementById('btnCloseDetail').addEventListener('click', closeDetail);
  el.detailBackdrop.addEventListener('click', (ev) => { if (ev.target === el.detailBackdrop) closeDetail(); });
  document.getElementById('btnCopyOtp').addEventListener('click', () => {
    if (state.selectedRecord && state.selectedRecord._otp) copyText(state.selectedRecord._otp, `Kod kopyalandı: ${state.selectedRecord._otp}`);
  });
  el.btnStarNotif.addEventListener('click', async () => {
    const rec = state.selectedRecord;
    if (!rec) return;
    rec.starred = !rec.starred;
    await dbPutNotifs(state.db, [stripInternal(rec)]);
    el.btnStarNotif.textContent = rec.starred ? 'Yıldızı Kaldır' : 'Yıldızla';
    render();
    showToast(rec.starred ? 'Yıldızlandı.' : 'Yıldız kaldırıldı.');
  });
  document.getElementById('btnCopyNotif').addEventListener('click', () => {
    const rec = state.selectedRecord;
    if (!rec) return;
    const meta = getAppMeta(rec.appId, rec.appName);
    copyText([meta.name, rec.title, rec.subtitle, rec.body, formatFullDateTime(rec.ts)].filter(Boolean).join('\n'), 'Bildirim metni kopyalandı.');
  });
  document.getElementById('btnRenameApp').addEventListener('click', () => {
    const rec = state.selectedRecord;
    if (!rec) return;
    const appId = rec.appId;
    closeDetail();
    openAliasSheet(appId);
  });
  document.getElementById('btnDeleteNotif').addEventListener('click', async () => {
    const rec = state.selectedRecord;
    if (!rec) return;
    await dbDeleteNotifs(state.db, [rec.id]);
    state.idSet.delete(rec.id);
    state.records = state.records.filter((r) => r.id !== rec.id);
    closeDetail();
    render();
    showToast('Kayıt silindi.');
  });

  // Paste sheet
  document.getElementById('btnOpenPaste').addEventListener('click', () => {
    el.pasteBackdrop.classList.remove('hidden');
    el.pasteTextarea.focus();
  });
  const closePaste = () => el.pasteBackdrop.classList.add('hidden');
  document.getElementById('btnClosePaste').addEventListener('click', closePaste);
  document.getElementById('btnCancelPaste').addEventListener('click', closePaste);
  el.pasteBackdrop.addEventListener('click', (ev) => { if (ev.target === el.pasteBackdrop) closePaste(); });
  document.getElementById('btnConfirmPaste').addEventListener('click', async () => {
    const res = await addRecords(parseImportText(el.pasteTextarea.value), { fromSync: true });
    if (res.added > 0) {
      el.pasteTextarea.value = '';
      closePaste();
      switchTab('chats');
    }
  });

  // Alias sheet
  document.getElementById('btnCloseAlias').addEventListener('click', () => el.aliasBackdrop.classList.add('hidden'));
  el.aliasBackdrop.addEventListener('click', (ev) => { if (ev.target === el.aliasBackdrop) el.aliasBackdrop.classList.add('hidden'); });
  document.getElementById('btnSaveAlias').addEventListener('click', async () => {
    const appId = state.aliasTargetAppId;
    const newName = el.aliasInput.value.trim();
    if (!appId) return;
    if (newName) state.aliases[appId] = newName;
    else delete state.aliases[appId];
    await dbSetMeta(state.db, 'aliases', state.aliases);
    state.records.forEach((r) => { if (r.appId === appId) enrichRecord(r); });
    el.aliasBackdrop.classList.add('hidden');
    render();
    showToast('Uygulama adı güncellendi.');
  });
  document.getElementById('btnClearAppLogs').addEventListener('click', async () => {
    const appId = state.aliasTargetAppId;
    if (!appId) return;
    const ids = state.records.filter((r) => r.appId === appId).map((r) => r.id);
    if (!ids.length) { el.aliasBackdrop.classList.add('hidden'); return; }
    if (!window.confirm(`${getAppMeta(appId, '').name} uygulamasına ait ${ids.length} kayıt silinecek. Devam edilsin mi?`)) return;
    await dbDeleteNotifs(state.db, ids);
    ids.forEach((id) => state.idSet.delete(id));
    state.records = state.records.filter((r) => r.appId !== appId);
    if (state.appFilter === appId) state.appFilter = '';
    el.aliasBackdrop.classList.add('hidden');
    if (state.activeChatKey) closeChat(); else render();
    showToast(`${ids.length} kayıt silindi.`);
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (!el.detailBackdrop.classList.contains('hidden')) closeDetail();
    else if (!el.updateBackdrop.classList.contains('hidden')) el.updateBackdrop.classList.add('hidden');
    else if (!el.chatOptionsBackdrop.classList.contains('hidden')) el.chatOptionsBackdrop.classList.add('hidden');
    else if (!el.pasteBackdrop.classList.contains('hidden')) el.pasteBackdrop.classList.add('hidden');
    else if (!el.aliasBackdrop.classList.contains('hidden')) el.aliasBackdrop.classList.add('hidden');
    else if (!el.blockedBackdrop.classList.contains('hidden')) el.blockedBackdrop.classList.add('hidden');
  });

  window.addEventListener('hashchange', checkUrlImport);
}

// --- Service Worker ---

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    el.swStatus.textContent = 'Bu tarayıcı çevrimdışı önbelleği desteklemiyor.';
    return;
  }
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    el.swStatus.textContent = 'Çevrimdışı mod HTTPS / GitHub Pages üzerinde aktif olur.';
    return;
  }
  navigator.serviceWorker.register('./sw.js', { scope: './' })
    .then((reg) => {
      reg.update().catch(() => {});
      el.swStatus.textContent = 'Çevrimdışı önbellek aktif (v0.2.0) · İnternetsiz çalışır.';
    })
    .catch(() => {
      el.swStatus.textContent = 'Çevrimdışı önbellek kaydedilemedi.';
    });
}

// --- Başlatma & Otomatik Kayıt Migration ---

async function init() {
  cacheElements();
  bindEvents();

  state.db = await openDb();
  state.theme = await dbGetMeta(state.db, 'theme', 'dark');
  state.aliases = await dbGetMeta(state.db, 'aliases', {});
  state.blockedApps = await dbGetMeta(state.db, 'blockedApps', []);
  state.hideSummary = Boolean(await dbGetMeta(state.db, 'hideSummary', true));
  state.retentionDays = Number(await dbGetMeta(state.db, 'retentionDays', 0));
  state.shortcutName = String(await dbGetMeta(state.db, 'shortcutName', '') || '');
  state.lastSyncAt = Number(await dbGetMeta(state.db, 'lastSyncAt', 0));
  state.pinSalt = String(await dbGetMeta(state.db, 'pinSalt', '') || '');
  state.pinHash = String(await dbGetMeta(state.db, 'pinHash', '') || '');
  applyTheme(state.theme);

  const stored = await dbGetAllNotifs(state.db);
  const migrated = [];
  state.records = stored.map((r) => {
    const oldApp = r.appId;
    if (r.unread === undefined) r.unread = false;
    if (r.starred === undefined) r.starred = false;
    r.appId = canonicalizeAppId(r.appId, r.appName);
    if (r.appId !== oldApp) migrated.push(stripInternal(r));
    state.idSet.add(r.id);
    return enrichRecord(r);
  });
  if (migrated.length > 0) await dbPutNotifs(state.db, migrated);

  sortRecords();
  await applyRetention(true);

  if (state.pinHash) {
    state.unlocked = false;
    openPinOverlay('unlock');
  }

  render();
  await checkUrlImport();
  registerServiceWorker();
}

// Test / CLI doğrulaması
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    parseImportText,
    canonicalizeAppId,
    getChatDescriptor,
    getAppMeta,
    extractOtpCode,
    isSummaryNoise,
    decodeImportHash,
    hashId
  };
} else if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
