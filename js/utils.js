/* Bildirim Geçmişi v0.4.0 — Saf yardımcı fonksiyonlar, OTP, medya ve sohbet gruplama */

import { KNOWN_APPS, KNOWN_BY_NAME, BADGE_PALETTE, SENDER_COLORS } from './config.js';

export function stripInvisible(str) {
  return String(str ?? '')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .replace(/\u00A0/g, ' ')
    .trim();
}

export function trFold(str) {
  return stripInvisible(str).toLocaleLowerCase('tr-TR');
}

// Telefon / FaceTime bildirimlerinde emoji seçici (\uFE0F) veya boşluk farkıyla oluşan "Kişi: Kişi" tekrarını engeller
export function isDuplicateSenderBody(sender, body) {
  if (!sender || !body) return false;
  const norm = (s) => trFold(s)
    .replace(/[\uFE0E\uFE0F\u200D]/g, '')
    .replace(/\s+/g, ' ')
    .replace(/[:\-–—.,!?]+$/g, '')
    .trim();
  const ns = norm(sender);
  const nb = norm(body);
  if (!ns || !nb) return false;
  return ns === nb;
}

export function hashStr(input) {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function hashId(appId, tsKey, title, subtitle, body, seq = 0) {
  const suffix = seq > 0 ? `\x1f#${seq}` : '';
  const input = `${appId}\x1f${tsKey}\x1f${title}\x1f${subtitle}\x1f${body}${suffix}`;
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

export function compareSemver(a, b) {
  const pa = String(a || '0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '0').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export function canonicalizeAppId(rawApp, rawName) {
  const cleanApp = stripInvisible(rawApp);
  const cleanName = stripInvisible(rawName);
  const appLower = cleanApp.toLowerCase();
  const nameFolded = trFold(cleanName);
  const appFolded = trFold(cleanApp);

  if (KNOWN_APPS[appLower]) return appLower;
  if (nameFolded && KNOWN_BY_NAME[nameFolded]) return KNOWN_BY_NAME[nameFolded];
  if (appFolded && KNOWN_BY_NAME[appFolded]) return KNOWN_BY_NAME[appFolded];

  if (appLower.includes('whatsappbusiness') || appFolded.includes('whatsapp business')) return 'net.whatsapp.whatsappbusiness';
  if (appLower.includes('net.whatsapp') || appFolded.startsWith('whatsapp')) return 'net.whatsapp.whatsapp';
  if (appLower.includes('burbn.instagram') || appFolded === 'instagram') return 'com.burbn.instagram';
  if (appLower.includes('telegra.telegraph') || appFolded === 'telegram') return 'ph.telegra.telegraph';
  if (appLower.includes('xiaomi.mihome') || appLower.includes('xiaomi.smarthome') || appFolded.includes('xiaomi home')) return 'com.xiaomi.mihome';
  if (appLower.includes('mobilesms')) return 'com.apple.mobilesms';
  if (appLower.includes('whispersystems.signal')) return 'org.whispersystems.signal';
  if (appLower.includes('tinyspeck.chatlyio') || appFolded === 'slack') return 'com.tinyspeck.chatlyio';
  if (appLower.includes('turkcell.bip') || appFolded === 'bip') return 'com.turkcell.bip';
  if (appFolded === 'antigravity' || appLower.includes('antigravity')) return 'com.google.antigravity';

  if (!cleanApp && cleanName) return cleanName;
  if (cleanApp) return cleanApp;
  if (cleanName) return cleanName;
  return 'bilinmeyen.uygulama';
}

export function prettifyBundleId(bundleId) {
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

export function getAppMeta(appId, providedName, aliases = {}) {
  const canonical = canonicalizeAppId(appId, providedName);
  const known = KNOWN_APPS[canonical];
  const alias = aliases ? (aliases[canonical] || aliases[appId]) : '';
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
    icon: known ? known.icon : '',
    messaging: Boolean(known && known.messaging)
  };
}

export function getColorForLabel(label) {
  return BADGE_PALETTE[hashStr(trFold(label)) % BADGE_PALETTE.length];
}

export function getSenderColor(label) {
  return SENDER_COLORS[hashStr(trFold(label)) % SENDER_COLORS.length];
}

export function getInitials(label) {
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

export function isSummaryNoise(rec) {
  const body = trFold(rec.body);
  if (!body) return false;
  return (
    /^\d+\s+(yeni\s+)?mesaj(\s+var)?$/.test(body) ||
    /^\d+\s+sohbetten\s+(\d+\s+)?(yeni\s+)?mesaj(lar)?$/.test(body) ||
    /^\d+\s+new\s+messages?$/.test(body) ||
    /^\d+\s+messages?\s+from\s+\d+\s+chats?$/.test(body)
  );
}

// Medya bildirim algılayıcı (fotoğraf / çıkartma / video / sesli mesaj / arama / konum / belge)
export function detectMediaInfo(bodyText) {
  const raw = stripInvisible(bodyText);
  if (!raw) return null;
  const f = trFold(raw);

  if (/(bir çıkartma gönderdi|çıkartma gönderdi|^çıkartma$|sent a sticker|^sticker$)/.test(f) || f.includes('bir çıkartma')) {
    return { kind: 'sticker', icon: 'sticker', label: 'Çıkartma', tone: 'tone-amber', note: 'iOS çıkartma görselini paylaşmaz' };
  }
  if (/(bir fotoğraf gönderdi|fotoğraf gönderdi|^fotoğraf$|^foto$|sent a photo|^photo$)/.test(f) || /^[\p{Emoji}\s]*fotoğraf$/u.test(f)) {
    return { kind: 'photo', icon: 'photo', label: 'Fotoğraf', tone: '', note: 'iOS fotoğraf önizlemesini paylaşmaz' };
  }
  if (/(bir video gönderdi|video gönderdi|^video$|sent a video)/.test(f) || /^[\p{Emoji}\s]*video$/u.test(f)) {
    return { kind: 'video', icon: 'video', label: 'Video', tone: '', note: 'iOS video dosyasını paylaşmaz' };
  }
  if (/(sesli mesaj|voice message|sent a voice)/.test(f)) {
    return { kind: 'voice', icon: 'mic', label: 'Sesli mesaj', tone: 'tone-green', note: 'iOS ses kaydını paylaşmaz' };
  }
  if (/(cevapsız.*arama|missed.*call|görüntülü arama|sesli arama)/.test(f)) {
    return { kind: 'call', icon: 'phone', label: raw.length <= 36 ? raw : 'Arama', tone: 'tone-danger', note: '' };
  }
  if (/(konum paylaştı|^konum$|shared a location|^location$)/.test(f)) {
    return { kind: 'location', icon: 'pin', label: 'Konum', tone: 'tone-green', note: '' };
  }
  if (/(bir belge gönderdi|belge gönderdi|sent a document)/.test(f)) {
    return { kind: 'document', icon: 'doc', label: 'Belge', tone: '', note: 'iOS dosya ekini paylaşmaz' };
  }
  if (/^[\p{Emoji}\s]*gif$/u.test(f) || f.includes('bir gif gönderdi')) {
    return { kind: 'gif', icon: 'photo', label: 'GIF', tone: 'tone-amber', note: 'iOS medya dosyasını paylaşmaz' };
  }
  return null;
}

const OTP_KEYWORDS = [
  'doğrulama kodu', 'dogrulama kodu', 'onay kodu', 'giriş kodu', 'giris kodu',
  'tek kullanımlık', 'tek kullanimlik', 'güvenlik kodu', 'guvenlik kodu',
  'verification code', 'security code', 'one-time password', 'one time code',
  'otp', 'kodunuz', 'kodun', 'kod:', 'kod ', 'şifre', 'sifre', 'parola', 'pin', 'verify', 'code'
];

// Gelişmiş OTP algılayıcı:
// - Tireli veya boşluklu kodları yakalar (ör. 123-456, 123 456)
// - "1245 ile biten kartınız" gibi kart hanelerini, para tutarlarını ve yılları eler
// - Anahtar kelimeye en yakın ve 6 haneli adayları önceliklendirir
export function extractOtpCode(bodyText, titleText = '') {
  const candidates = [stripInvisible(bodyText), stripInvisible(titleText)].filter(Boolean);
  if (candidates.length === 0) return '';
  const fullFolded = trFold(candidates.join(' '));
  const hasContext = /(kod|şifre|sifre|doğrulama|dogrulama|onay|otp|giriş|giris|parola|pin|code|verify|verification|one[- ]time)/.test(fullFolded);
  if (!hasContext) return '';

  // Kart son 4 hane, tutar ve saat gibi bağlamları yakalayıp elemek için
  const nonOtpFollowing = /^\s*(?:ile\s+biten|sonlu|nolu|no'lu|numaralı|numarali|tl|try|usd|eur|₺|\$|€|kr|puan|adet|sipariş|siparis|dk|dakika|saniye|sn|saat)\b/i;
  const nonOtpPreceding = /(?:tutar|harcama|bakiye|limit|fatura|kart|hesap|iban|sipariş|siparis|₺|\$|€)\s*[:\-]?\s*$/i;
  const tokenRegex = /(?<![\d.,])(\d{3}[-\s]\d{3}|\d{4}[-\s]\d{4}|\d{4,8})(?![\d])/g;

  const scored = [];
  for (let ci = 0; ci < candidates.length; ci++) {
    const raw = candidates[ci];
    const folded = trFold(raw);
    const kwPositions = [];
    for (const kw of OTP_KEYWORDS) {
      let idx = folded.indexOf(kw);
      while (idx !== -1) {
        kwPositions.push(idx + kw.length / 2);
        idx = folded.indexOf(kw, idx + kw.length);
      }
    }

    let match;
    tokenRegex.lastIndex = 0;
    while ((match = tokenRegex.exec(raw)) !== null) {
      const matched = match[1];
      const start = match.index;
      const end = start + matched.length;
      const normalized = matched.replace(/[-\s]/g, '');
      const len = normalized.length;

      // Tekrarlayan tarih aralığındaki yılları ele (ör. 2020-2035)
      if (len === 4 && Number(normalized) >= 2020 && Number(normalized) <= 2035) continue;

      const before = trFold(raw.slice(Math.max(0, start - 20), start));
      const after = trFold(raw.slice(end, Math.min(raw.length, end + 24)));
      if (nonOtpFollowing.test(after)) continue;
      if (/\b(?:ile\s+biten|no'lu|numaralı|numarali)\b/.test(after.slice(0, 18))) continue;
      if (nonOtpPreceding.test(before)) continue;

      // Mesafe ve uzunluk skoru
      const center = start + matched.length / 2;
      let minDist = 120;
      for (const kp of kwPositions) {
        const d = Math.abs(center - kp);
        if (d < minDist) minDist = d;
      }

      let score = 0;
      if (ci === 0) score += 20; // body öncelikli
      if (len === 6) score += 35;
      else if (len === 5 || len === 7 || len === 8) score += 20;
      else score += 10; // 4 haneli
      if (/[- ]/.test(matched)) score += 8; // 123-456 gibi gruplama OTP için güçlü sinyal
      score -= Math.min(minDist, 120) * 0.6;

      // Hemen öncesinde "kod/otp/code" varsa ekstra puan
      if (/(?:kod[a-zçğıöşü]*|code|otp|şifre|sifre|pin)\s*[:=\-]?\s*(?:is|dir)?\s*$/i.test(before)) {
        score += 45;
      }

      scored.push({ normalized, score });
    }
  }

  if (scored.length === 0) return '';
  scored.sort((a, b) => b.score - a.score);
  return scored[0].normalized;
}

export function hasHttpUrl(text) {
  return /https?:\/\/[^\s<>"{}|\\^`[\]]+/i.test(String(text || ''));
}

// Grup başlıklarının sonundaki "(3 mesaj)" / "(2 yeni mesaj)" gibi sayaç eklerini temizler
export function cleanGroupTitle(raw) {
  return stripInvisible(raw)
    .replace(/\s*\(\d+\s+(?:yeni\s+)?(?:mesaj|okunmamış|message|messages|unread)\)\s*$/i, '')
    .trim();
}

export function getChatDescriptor(rec, aliases = {}) {
  const meta = getAppMeta(rec.appId, rec.appName, aliases);
  const title = stripInvisible(rec.title);
  const subtitle = cleanGroupTitle(rec.subtitle);

  if (meta.messaging) {
    // Discord: "Sunucu • #kanal" veya "Gönderen (#kanal)" kalıbı
    if (meta.appId === 'com.hammerandchisel.discord') {
      if (title && subtitle) {
        // Discord iOS bildirimlerinde title genelde "Kanal (Sunucu)" ya da sunucu adı, subtitle gönderen veya tersi olabilir
        const titleLooksLikeChannel = title.includes('#') || /\([^)]+\)/.test(title);
        if (titleLooksLikeChannel && !subtitle.includes('#')) {
          return {
            chatKey: `${meta.appId}\x1fg\x1f${trFold(title)}`,
            chatTitle: cleanGroupTitle(title),
            isGroup: true,
            sender: subtitle,
            meta
          };
        }
        return {
          chatKey: `${meta.appId}\x1fg\x1f${trFold(subtitle)}`,
          chatTitle: subtitle,
          isGroup: true,
          sender: title,
          meta
        };
      }
    }

    // "Grup Adı: Gönderen" veya "Gönderen @ Grup" kalıbı (subtitle boşsa)
    if (!subtitle && title) {
      const atMatch = title.match(/^(.+?)\s+@\s+(.+)$/);
      if (atMatch) {
        const sender = atMatch[1].trim();
        const grp = cleanGroupTitle(atMatch[2]);
        return {
          chatKey: `${meta.appId}\x1fg\x1f${trFold(grp)}`,
          chatTitle: grp,
          isGroup: true,
          sender,
          meta
        };
      }
      // WhatsApp / Slack bazen "Grup: Gönderen" gönderebilir
      const waGroupMatch = title.match(/^([^:]{2,48}):\s+([^:]{2,36})$/);
      if (waGroupMatch && (meta.appId.startsWith('net.whatsapp.') || meta.appId === 'com.tinyspeck.chatlyio')) {
        const grp = cleanGroupTitle(waGroupMatch[1]);
        const sender = waGroupMatch[2].trim();
        return {
          chatKey: `${meta.appId}\x1fg\x1f${trFold(grp)}`,
          chatTitle: grp,
          isGroup: true,
          sender,
          meta
        };
      }
    }

    if (subtitle) {
      // Instagram/WhatsApp nadiren subtitle'da gönderen yerine uygulama/kanal adı ("DM", "Yeni mesaj") gönderebilir
      const subFold = trFold(subtitle);
      if (subFold === 'direct' || subFold === 'dm' || subFold === trFold(meta.name)) {
        const dmTitle = cleanGroupTitle(title) || meta.name;
        return {
          chatKey: `${meta.appId}\x1fd\x1f${trFold(dmTitle)}`,
          chatTitle: dmTitle,
          isGroup: false,
          sender: '',
          meta
        };
      }
      return {
        chatKey: `${meta.appId}\x1fg\x1f${trFold(subtitle)}`,
        chatTitle: subtitle,
        isGroup: true,
        sender: title,
        meta
      };
    }

    if (title) {
      const dmTitle = cleanGroupTitle(title);
      return {
        chatKey: `${meta.appId}\x1fd\x1f${trFold(dmTitle)}`,
        chatTitle: dmTitle,
        isGroup: false,
        sender: '',
        meta
      };
    }
  }

  // Telefon / FaceTime'da "Annem: Annem" tekrarını engelle
  const cleanSender = (title && trFold(title) !== trFold(meta.name)) ? title : '';
  return {
    chatKey: `${meta.appId}\x1fa`,
    chatTitle: meta.name,
    isGroup: false,
    sender: cleanSender,
    meta
  };
}

// Zincirleme sohbet birleştirmelerini döngü korumasıyla çözer (A -> B -> C)
export function resolveMergedChatKey(rawKey, chatMerges = {}) {
  let key = rawKey;
  if (!key || !chatMerges || typeof chatMerges !== 'object') return key;
  const seen = new Set([key]);
  for (let i = 0; i < 12; i++) {
    const next = chatMerges[key];
    if (!next || typeof next !== 'string' || seen.has(next)) break;
    seen.add(next);
    key = next;
  }
  return key;
}

export function startOfLocalDay(ts) {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function endOfLocalDay(ts) {
  const d = new Date(ts);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime();
}

export function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
}

export function formatFullDateTime(ts) {
  return new Date(ts).toLocaleString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

export function formatDayLabel(dayStartTs) {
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

export function formatRelativeShort(ts) {
  const todayStart = startOfLocalDay(Date.now());
  const dayTs = startOfLocalDay(ts);
  const diffDays = Math.round((todayStart - dayTs) / 86400000);
  if (diffDays === 0) return formatTime(ts);
  if (diffDays === 1) return 'Dün';
  return new Date(ts).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function safeCsvCell(value) {
  let s = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export function getLocalIsoDate(ts) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
