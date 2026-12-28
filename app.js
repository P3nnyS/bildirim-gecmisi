'use strict';

/*
 * Bildirim Geçmişi — %100 Yerel, Sıfır Bağımlılıklı, Ultra Hafif iOS PWA
 * - Sıfır ağ isteği, sıfır arka plan servisi, sıfır polling
 * - IndexedDB yerel arşiv + FNV-1a tekrar eleme
 * - Çoklu format ayrıştırıcı (JSON/JSONL/Shortcuts Sözlük, <<<NG>>>, CSV/TSV)
 */

const DB_NAME = 'bildirim_gecmisi_v1';
const DB_VERSION = 1;
const STORE_NOTIFS = 'notifications';
const STORE_META = 'meta';
const PAGE_SIZE = 40;
const SEARCH_DEBOUNCE_MS = 140;

const KNOWN_APPS = Object.freeze({
  'net.whatsapp.whatsapp': { name: 'WhatsApp', color: '#1ea952', initials: 'WA' },
  'com.burbn.instagram': { name: 'Instagram', color: '#d62976', initials: 'IG' },
  'ph.telegra.telegraph': { name: 'Telegram', color: '#229ed9', initials: 'TG' },
  'com.apple.mobilesms': { name: 'Mesajlar', color: '#28cd41', initials: 'MJ' },
  'com.apple.mobilemail': { name: 'Mail', color: '#0a84ff', initials: 'ML' },
  'com.apple.mobilephone': { name: 'Telefon', color: '#30d158', initials: 'TL' },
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
  'com.zhiliaoapp.musically': { name: 'TikTok', color: '#222428', initials: 'TT' },
  'com.spotify.client': { name: 'Spotify', color: '#1db954', initials: 'SP' },
  'com.hammerandchisel.discord': { name: 'Discord', color: '#4752c4', initials: 'DC' },
  'com.toyopagroup.picaboo': { name: 'Snapchat', color: '#c4a600', initials: 'SC' },
  'com.linkedin.linkedin': { name: 'LinkedIn', color: '#0a66c2', initials: 'in' },
  'com.reddit.reddit': { name: 'Reddit', color: '#ff4500', initials: 'RD' },
  'com.facebook.messenger': { name: 'Messenger', color: '#0084ff', initials: 'MS' },
  'com.facebook.facebook': { name: 'Facebook', color: '#1877f2', initials: 'FB' },
  'com.openai.chat': { name: 'ChatGPT', color: '#10a37f', initials: 'AI' },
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

const BADGE_PALETTE = [
  '#0a84ff', '#1f7a8c', '#2a9d8f', '#28a745', '#d97706',
  '#e05a2b', '#c2410c', '#b45309', '#0369a1', '#0f766e',
  '#dc2626', '#334155', '#4b5563', '#0284c7'
];

// --- Yardımcı fonksiyonlar ---

function trFold(str) {
  return String(str || '').toLocaleLowerCase('tr-TR').trim();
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
  return ((h1 >>> 0).toString(36)) + '-' + ((h2 >>> 0).toString(36));
}

function normalizeBundleId(rawApp, rawName) {
  const a = String(rawApp || '').trim();
  const n = String(rawName || '').trim();
  if (a) return a;
  if (n) return n;
  return 'bilinmeyen.uygulama';
}

function prettifyBundleId(bundleId) {
  const s = String(bundleId || '').trim();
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
  const key = String(appId || '').toLowerCase();
  const alias = state.aliases[appId] || state.aliases[key];
  const known = KNOWN_APPS[key];
  const name = alias || providedName || (known ? known.name : prettifyBundleId(appId));

  let color = known ? known.color : '';
  if (!color) {
    let h = 0;
    for (let i = 0; i < key.length; i++) {
      h = Math.imul(31, h) + key.charCodeAt(i);
    }
    color = BADGE_PALETTE[Math.abs(h) % BADGE_PALETTE.length];
  }

  let initials = '?';
  if (!alias && !providedName && known && known.initials) {
    initials = known.initials;
  } else {
    const words = name.trim().split(/\s+/).filter(Boolean);
    if (words.length >= 2) {
      initials = (words[0][0] + words[1][0]).toLocaleUpperCase('tr-TR');
    } else if (words.length === 1) {
      initials = words[0].slice(0, 2).toLocaleUpperCase('tr-TR');
    }
  }

  return { name, color, initials };
}

function parseTimestamp(raw, fallbackTs) {
  if (raw === null || raw === undefined || raw === '') return fallbackTs;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw < 1e12 ? Math.round(raw * 1000) : Math.round(raw);
  }
  const s = String(raw).trim();
  if (!s) return fallbackTs;

  // Numeric string epoch
  if (/^\d{10,13}$/.test(s)) {
    const n = Number(s);
    return s.length === 10 ? n * 1000 : n;
  }

  // Native ISO / RFC parsing
  const direct = Date.parse(s);
  if (!Number.isNaN(direct)) return direct;

  // Turkish DD.MM.YYYY HH:mm(:ss)
  const trMatch = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:[\sT]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (trMatch) {
    const [, d, m, y, hh = '0', mm = '0', ss = '0'] = trMatch;
    const dt = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    if (!Number.isNaN(dt.getTime())) return dt.getTime();
  }

  // Turkish localized month e.g. "28 Ara 2026 14:22"
  const months = {
    oca: 0, ocak: 0, şub: 1, sub: 1, şubat: 1, subat: 1,
    mar: 2, mart: 2, nis: 3, nisan: 3, may: 4, mayıs: 4, mayis: 4,
    haz: 5, haziran: 5, tem: 6, temmuz: 6, ağu: 7, agu: 7, ağustos: 7, agustos: 7,
    eyl: 8, eylül: 8, eylul: 8, eki: 9, ekim: 9, kas: 10, kasım: 10, kasim: 10,
    ara: 11, aralık: 11, aralik: 11
  };
  const mMatch = trFold(s).match(/(\d{1,2})\s+([a-zçğıöşü]+)\s+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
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

// --- Çoklu Format Ayrıştırıcı (JSON/JSONL/Pretty JSON, <<<NG>>>, CSV/TSV) ---

function pickField(obj, keys) {
  const lowerMap = new Map();
  for (const k of Object.keys(obj)) {
    lowerMap.set(trFold(k), obj[k]);
  }
  for (const key of keys) {
    if (lowerMap.has(key)) {
      const v = lowerMap.get(key);
      if (v !== null && v !== undefined && String(v).trim() !== '') {
        return v;
      }
    }
  }
  return '';
}

function objectToRecord(obj, fallbackTs, isDemo = false) {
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

  const title = String(pickField(obj, ['title', 'baslik', 'başlık', 'sender', 'header']) || '').trim();
  const subtitle = String(pickField(obj, ['subtitle', 'altbaslik', 'alt_baslik', 'alt başlık', 'group', 'grup']) || '').trim();
  const body = String(pickField(obj, ['body', 'message', 'text', 'content', 'govde', 'gövde', 'mesaj', 'icerik', 'içerik']) || '').trim();
  const rawDate = pickField(obj, ['date', 'time', 'timestamp', 'ts', 'tarih', 'zaman', 'createdat', 'created_at']);

  if (!rawApp && !rawName && !title && !subtitle && !body) return null;

  const appId = normalizeBundleId(rawApp, rawName);
  const ts = parseTimestamp(rawDate, fallbackTs);
  const id = hashId(appId, Math.floor(ts / 1000), title, subtitle, body);

  return {
    id,
    appId,
    appName: rawName.trim(),
    title,
    subtitle,
    body,
    ts,
    demo: Boolean(isDemo)
  };
}

function extractJsonObjects(text) {
  const objects = [];
  const len = text.length;
  let i = 0;

  while (i < len) {
    // Skip whitespace and separators
    while (i < len && (text[i] === ' ' || text[i] === '\t' || text[i] === '\r' || text[i] === '\n' || text[i] === ',')) {
      i++;
    }
    if (i >= len) break;

    if (text[i] === '[') {
      try {
        const parsed = JSON.parse(text.slice(i));
        if (Array.isArray(parsed)) return parsed;
      } catch (_) {
        // Fall through to object scan
      }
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
        if (escaped) {
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === '"') {
          inString = false;
        }
        continue;
      }
      if (ch === '"') {
        inString = true;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
        if (depth === 0) {
          end = i + 1;
          i++;
          break;
        }
      }
    }

    if (end !== -1) {
      const chunk = text.slice(start, end);
      try {
        objects.push(JSON.parse(chunk));
      } catch (_) {
        // Ignore malformed chunk cleanly
      }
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

    const rec = objectToRecord(obj, baseTs - (chunks.length - idx) * 1000);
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
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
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
      firstCols.forEach((col, idx) => {
        if (col) obj[col] = cols[idx] || '';
      });
    } else if (cols.length >= 4) {
      // Varsayılan sıra: tarih, uygulama, başlık, gövde (ve isteğe bağlı alt başlık)
      obj = {
        date: cols[0],
        app: cols[1],
        title: cols[2],
        body: cols.length >= 5 ? cols[4] : cols[3],
        subtitle: cols.length >= 5 ? cols[3] : ''
      };
    } else if (cols.length === 3) {
      obj = { app: cols[0], title: cols[1], body: cols[2] };
    } else {
      continue;
    }
    const rec = objectToRecord(obj, baseTs - (lines.length - i) * 1000);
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

  // Try JSON array or concatenated JSON objects (including multi-line Shortcuts Dictionary output)
  const firstNonWs = text[0];
  if (firstNonWs === '[' || firstNonWs === '{') {
    const objs = extractJsonObjects(text);
    const records = [];
    objs.forEach((obj, idx) => {
      const rec = objectToRecord(obj, baseTs - (objs.length - idx) * 1000);
      if (rec) records.push(rec);
    });
    if (records.length > 0) return records;
  }

  // Fallback CSV/TSV
  return parseCsvOrTsv(text, baseTs);
}

// --- IndexedDB Katmanı ---

const memoryFallback = {
  notifs: new Map(),
  meta: new Map()
};

function openDb() {
  return new Promise((resolve) => {
    if (!('indexedDB' in window)) {
      resolve(null);
      return;
    }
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
  if (!db) {
    records.forEach((r) => memoryFallback.notifs.set(r.id, r));
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTIFS, 'readwrite');
    const store = tx.objectStore(STORE_NOTIFS);
    for (const rec of records) {
      store.put(rec);
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbDeleteNotifs(db, ids) {
  if (!ids.length) return;
  if (!db) {
    ids.forEach((id) => memoryFallback.notifs.delete(id));
    return;
  }
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NOTIFS, 'readwrite');
    const store = tx.objectStore(STORE_NOTIFS);
    for (const id of ids) store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function dbClearNotifs(db) {
  if (!db) {
    memoryFallback.notifs.clear();
    return;
  }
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
  if (!db) {
    memoryFallback.meta.set(key, value);
    return;
  }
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
  records: [],       // Yeni -> eski sıralı
  idSet: new Set(),  // O(1) tekrar kontrolü
  aliases: {},       // appId -> özel ad
  retentionDays: 0,
  theme: 'dark',
  activeTab: 'timeline',
  searchQuery: '',
  rangeFilter: 'all', // all | today | 7d | 30d
  appFilter: '',
  displayLimit: PAGE_SIZE,
  selectedRecord: null,
  aliasTargetAppId: ''
};

let toastTimer = null;
let searchTimer = null;

// --- DOM Referansları ---

const el = {};
function cacheElements() {
  const ids = [
    'metaThemeColor', 'pageTitle', 'pageSubtitle', 'searchWrap', 'filterBar',
    'searchInput', 'btnClearSearch', 'dateChips', 'activeAppChip',
    'activeFilterBanner', 'filterBannerText', 'btnClearAppFilter',
    'fileInput', 'viewTimeline', 'viewApps', 'viewSetup',
    'timelineContainer', 'loadMoreWrap', 'btnLoadMore', 'emptyTimeline', 'emptyTitle', 'emptyDesc',
    'appsSummary', 'appsList', 'emptyApps',
    'statTotal', 'statApps', 'statSize', 'retentionSelect',
    'swStatus', 'toast',
    'detailBackdrop', 'detailBadge', 'detailAppName', 'detailTime',
    'detailTitle', 'detailSubtitle', 'detailMessage', 'detailBundleId',
    'pasteBackdrop', 'pasteTextarea',
    'aliasBackdrop', 'aliasBundleCode', 'aliasInput',
    'shortcutTemplate'
  ];
  ids.forEach((id) => { el[id] = document.getElementById(id); });
}

// --- Arama İndeksi & Kayıt İşlemleri ---

function attachSearchKey(rec) {
  const meta = getAppMeta(rec.appId, rec.appName);
  rec._search = trFold(`${meta.name} ${rec.appId} ${rec.title} ${rec.subtitle} ${rec.body}`);
  return rec;
}

function stripInternal(rec) {
  const { id, appId, appName, title, subtitle, body, ts, demo } = rec;
  return { id, appId, appName, title, subtitle, body, ts, demo: Boolean(demo) };
}

function sortRecords() {
  state.records.sort((a, b) => b.ts - a.ts);
}

async function addRecords(incoming, { label = 'İçe aktarım', silent = false } = {}) {
  const uniqueNew = [];
  let dupes = 0;

  for (const raw of incoming) {
    if (!raw || !raw.id) continue;
    if (state.idSet.has(raw.id)) {
      dupes++;
      continue;
    }
    const clean = stripInternal(raw);
    state.idSet.add(clean.id);
    uniqueNew.push(clean);
  }

  if (uniqueNew.length > 0) {
    await dbPutNotifs(state.db, uniqueNew);
    for (const r of uniqueNew) {
      state.records.push(attachSearchKey(r));
    }
    sortRecords();
    await applyRetention(true);
    render();
  }

  if (!silent) {
    if (incoming.length === 0) {
      showToast('Geçerli bildirim kaydı bulunamadı.');
    } else if (uniqueNew.length === 0) {
      showToast(`Yeni kayıt yok (${dupes} zaten mevcut).`);
    } else {
      const msg = dupes > 0
        ? `${uniqueNew.length} yeni kayıt eklendi (${dupes} tekrar atlandı).`
        : `${uniqueNew.length} yeni bildirim eklendi.`;
      showToast(msg);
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

// --- Örnek Veri ---

function buildDemoRecords() {
  const now = Date.now();
  const min = 60000;
  const hr = 3600000;
  const samples = [
    { app: 'net.whatsapp.WhatsApp', title: 'Deniz Kaya', subtitle: '', body: 'Akşam 8 gibi buluşalım mı? Ben biraz erken çıkacağım.', ts: now - 11 * min },
    { app: 'com.garanti.cepsube', title: 'Garanti BBVA', subtitle: 'Bonus Card', body: '1245 ile biten kartınızdan 285,00 TL harcama yapılmıştır. Yer: Kahve Dünyası.', ts: now - 38 * min },
    { app: 'com.yurticikargo.mobil', title: 'Kargonuz dağıtıma çıktı', subtitle: '', body: 'YK-482910482 numaralı gönderiniz bugün adresinize teslim edilecektir.', ts: now - 1 * hr - 12 * min },
    { app: 'com.burbn.instagram', title: 'Instagram', subtitle: '', body: 'mert.yilmaz gönderini beğendi ve yorum yaptı: "Çok iyi çıkmış!"', ts: now - 2 * hr - 20 * min },
    { app: 'net.whatsapp.WhatsApp', title: 'Aile Grubu', subtitle: 'Annem', body: 'Pazar kahvaltıya bekliyoruz, eksikleri yazmayı unutmayın.', ts: now - 4 * hr },
    { app: 'com.apple.MobileSMS', title: '3499', subtitle: '', body: 'Tek kullanımlık doğrulama kodunuz: 482913. Bu kodu kimseyle paylaşmayın.', ts: now - 6 * hr },
    { app: 'ph.telegra.Telegraph', title: 'Yazılım Kanalı', subtitle: '', body: 'iOS 27 Kestirmeler otomasyon güncellemeleri ve pil optimizasyonu notları paylaşıldı.', ts: now - 26 * hr },
    { app: 'com.trendyol.ty', title: 'Siparişin yolda!', subtitle: '', body: 'Sipariş #928471 kargoya verildi. Tahmini teslimat yarın.', ts: now - 29 * hr },
    { app: 'com.github.stormbreaker.prod', title: 'P3nnyS/bildirim-gecmisi', subtitle: 'GitHub Pages', body: 'Sayfa yayını başarıyla tamamlandı.', ts: now - 52 * hr },
    { app: 'com.spotify.client', title: 'Yeni Albüm', subtitle: '', body: 'Takip ettiğin sanatçının yeni teklisi yayında.', ts: now - 120 * hr }
  ];

  return samples.map((s) => ({
    id: hashId(s.app, Math.floor(s.ts / 1000), s.title, s.subtitle, s.body),
    appId: s.app,
    appName: '',
    title: s.title,
    subtitle: s.subtitle,
    body: s.body,
    ts: s.ts,
    demo: true
  }));
}

// --- Filtreleme ---

function getFilteredRecords() {
  const q = trFold(state.searchQuery);
  const now = Date.now();
  const todayStart = startOfLocalDay(now);
  let minTs = 0;
  if (state.rangeFilter === 'today') minTs = todayStart;
  else if (state.rangeFilter === '7d') minTs = todayStart - 6 * 86400000;
  else if (state.rangeFilter === '30d') minTs = todayStart - 29 * 86400000;

  return state.records.filter((r) => {
    if (state.appFilter && r.appId !== state.appFilter) return false;
    if (minTs && r.ts < minTs) return false;
    if (q && !r._search.includes(q)) return false;
    return true;
  });
}

// --- DOM Üreticileri (XSS-güvenli, sıfır innerHTML enjeksiyonu) ---

function createBadge(meta) {
  const badge = document.createElement('span');
  badge.className = 'app-badge';
  badge.style.backgroundColor = meta.color;
  badge.textContent = meta.initials;
  badge.setAttribute('aria-hidden', 'true');
  return badge;
}

function renderTimeline() {
  const container = el.timelineContainer;
  container.textContent = '';

  const filtered = getFilteredRecords();

  // Aktif uygulama filtresi şeridi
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
    if (state.records.length === 0) {
      el.emptyTitle.textContent = 'Henüz kayıtlı bildirim yok';
      el.emptyDesc.textContent = 'iOS 27 Kestirmeler otomasyonuyla telefonunda oluşan yerel kayıt dosyasını içe aktar veya arayüzü görmek için örnek veri yükle.';
    } else {
      el.emptyTitle.textContent = 'Eşleşen bildirim yok';
      el.emptyDesc.textContent = 'Arama kelimesini veya tarih/uygulama filtresini değiştirip tekrar dene.';
    }
    return;
  }

  el.emptyTimeline.classList.add('hidden');
  const slice = filtered.slice(0, state.displayLimit);

  // Gün bazlı grupla
  const groups = [];
  let lastDayTs = -1;
  for (const rec of slice) {
    const dayTs = startOfLocalDay(rec.ts);
    if (dayTs !== lastDayTs) {
      groups.push({ dayTs, items: [] });
      lastDayTs = dayTs;
    }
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
    hCount.textContent = `${group.items.length}`;
    heading.append(hLabel, hCount);

    const list = document.createElement('div');
    list.className = 'day-list';

    for (const rec of group.items) {
      const meta = getAppMeta(rec.appId, rec.appName);
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'notif-row';
      row.addEventListener('click', () => openDetail(rec));

      const badge = createBadge(meta);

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
      timeSpan.textContent = formatTime(rec.ts);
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

      row.append(badge, content);
      list.appendChild(row);
    }

    section.append(heading, list);
    frag.appendChild(section);
  }

  container.appendChild(frag);

  if (filtered.length > state.displayLimit) {
    el.loadMoreWrap.classList.remove('hidden');
    el.btnLoadMore.textContent = `Daha fazla göster (${filtered.length - state.displayLimit} kaldı)`;
  } else {
    el.loadMoreWrap.classList.add('hidden');
  }
}

function renderApps() {
  const list = el.appsList;
  list.textContent = '';

  const q = trFold(state.searchQuery);
  const todayStart = startOfLocalDay(Date.now());
  const byApp = new Map();

  for (const rec of state.records) {
    let entry = byApp.get(rec.appId);
    if (!entry) {
      entry = {
        appId: rec.appId,
        appName: rec.appName,
        total: 0,
        today: 0,
        last: rec
      };
      byApp.set(rec.appId, entry);
    }
    entry.total++;
    if (rec.ts >= todayStart) entry.today++;
    if (rec.ts > entry.last.ts) entry.last = rec;
  }

  let apps = Array.from(byApp.values()).map((entry) => {
    const meta = getAppMeta(entry.appId, entry.appName);
    return { ...entry, meta };
  });

  if (q) {
    apps = apps.filter((a) =>
      trFold(a.meta.name).includes(q) ||
      trFold(a.appId).includes(q) ||
      trFold(a.last.title).includes(q) ||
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
  el.appsSummary.textContent = `${apps.length} uygulama · ${state.records.length} toplam bildirim`;

  const frag = document.createDocumentFragment();
  for (const app of apps) {
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'app-row';
    row.addEventListener('click', () => {
      state.appFilter = app.appId;
      state.displayLimit = PAGE_SIZE;
      switchTab('timeline');
    });

    const badge = createBadge(app.meta);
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
    preview.textContent = [app.last.title, app.last.body].filter(Boolean).join(' · ') || app.appId;

    body.append(top, preview);

    const counts = document.createElement('div');
    counts.className = 'app-row-counts';
    const pill = document.createElement('span');
    pill.className = 'count-pill';
    pill.textContent = String(app.total);
    counts.appendChild(pill);
    if (app.today > 0) {
      const todayEl = document.createElement('span');
      todayEl.className = 'today-sub';
      todayEl.textContent = `+${app.today} bugün`;
      counts.appendChild(todayEl);
    }

    row.append(badge, body, counts);
    frag.appendChild(row);
  }
  list.appendChild(frag);
}

function renderStats() {
  const uniqueApps = new Set(state.records.map((r) => r.appId)).size;
  let bytes = 0;
  for (const r of state.records) {
    bytes += (r.id.length + r.appId.length + r.title.length + r.subtitle.length + r.body.length + 40) * 2;
  }
  el.statTotal.textContent = String(state.records.length);
  el.statApps.textContent = String(uniqueApps);
  el.statSize.textContent = formatBytes(bytes);
  el.retentionSelect.value = String(state.retentionDays);
}

function renderHeader() {
  const todayStart = startOfLocalDay(Date.now());
  const todayCount = state.records.reduce((acc, r) => acc + (r.ts >= todayStart ? 1 : 0), 0);

  if (state.activeTab === 'timeline') {
    el.pageTitle.textContent = 'Bildirimler';
    el.pageSubtitle.textContent = state.records.length
      ? `${state.records.length} kayıt · Bugün ${todayCount}`
      : 'Yerel arşiv hazır · %100 cihaz içi';
    el.searchWrap.classList.remove('hidden');
    el.filterBar.classList.remove('hidden');
  } else if (state.activeTab === 'apps') {
    el.pageTitle.textContent = 'Uygulamalar';
    const appCount = new Set(state.records.map((r) => r.appId)).size;
    el.pageSubtitle.textContent = appCount ? `${appCount} farklı kaynaktan bildirim` : 'Henüz uygulama kaydı yok';
    el.searchWrap.classList.remove('hidden');
    el.filterBar.classList.add('hidden');
  } else {
    el.pageTitle.textContent = 'Kurulum';
    el.pageSubtitle.textContent = 'İçe aktar, yedekle ve iOS 27 otomasyonu';
    el.searchWrap.classList.add('hidden');
    el.filterBar.classList.add('hidden');
  }
}

function render() {
  renderHeader();
  if (state.activeTab === 'timeline') renderTimeline();
  else if (state.activeTab === 'apps') renderApps();
  renderStats();
}

function switchTab(tab) {
  state.activeTab = tab;
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
  el.viewTimeline.classList.toggle('active', tab === 'timeline');
  el.viewApps.classList.toggle('active', tab === 'apps');
  el.viewSetup.classList.toggle('active', tab === 'setup');
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

// --- Tema Yönetimi ---

function applyTheme(theme) {
  state.theme = theme;
  document.documentElement.setAttribute('data-theme', theme);
  const isLight = theme === 'light' || (theme === 'auto' && window.matchMedia('(prefers-color-scheme: light)').matches);
  el.metaThemeColor.setAttribute('content', isLight ? '#f2f2f7' : '#000000');
}

async function toggleTheme() {
  const isCurrentlyLight = state.theme === 'light' || (state.theme === 'auto' && window.matchMedia('(prefers-color-scheme: light)').matches);
  const next = isCurrentlyLight ? 'dark' : 'light';
  applyTheme(next);
  await dbSetMeta(state.db, 'theme', next);
  showToast(next === 'dark' ? 'OLED siyah tema açıldı.' : 'Açık tema açıldı.');
}

// --- Detay / Yapıştır / Takma Ad Pencereleri ---

function openDetail(rec) {
  state.selectedRecord = rec;
  const meta = getAppMeta(rec.appId, rec.appName);
  el.detailBadge.textContent = meta.initials;
  el.detailBadge.style.backgroundColor = meta.color;
  el.detailAppName.textContent = meta.name;
  el.detailTime.textContent = formatFullDateTime(rec.ts);
  el.detailTitle.textContent = rec.title || '(Başlık yok)';
  if (rec.subtitle) {
    el.detailSubtitle.textContent = rec.subtitle;
    el.detailSubtitle.classList.remove('hidden');
  } else {
    el.detailSubtitle.classList.add('hidden');
  }
  el.detailMessage.textContent = rec.body || '(İçerik metni boş)';
  el.detailBundleId.textContent = rec.appId;
  el.detailBackdrop.classList.remove('hidden');
}

function closeDetail() {
  el.detailBackdrop.classList.add('hidden');
  state.selectedRecord = null;
}

function openAliasSheet(appId) {
  state.aliasTargetAppId = appId;
  const meta = getAppMeta(appId, '');
  el.aliasBundleCode.textContent = appId;
  el.aliasInput.value = state.aliases[appId] || meta.name;
  el.aliasBackdrop.classList.remove('hidden');
  el.aliasInput.focus();
}

function closeAliasSheet() {
  el.aliasBackdrop.classList.add('hidden');
  state.aliasTargetAppId = '';
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.add('hidden');
    toastTimer = null;
  }, 2800);
}

// --- Dosya Dışa Aktarma ---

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
  if (state.records.length === 0) {
    showToast('Dışa aktarılacak kayıt yok.');
    return;
  }
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    aliases: state.aliases,
    notifications: state.records.map(stripInternal)
  };
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadFile(`bildirim-yedek-${dateStr}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  showToast('JSON yedek indirildi.');
}

function exportCsv() {
  if (state.records.length === 0) {
    showToast('Dışa aktarılacak kayıt yok.');
    return;
  }
  const header = ['Tarih', 'Uygulama', 'PaketID', 'Baslik', 'AltBaslik', 'Icerik'].map(safeCsvCell).join(',');
  const rows = state.records.map((r) => {
    const meta = getAppMeta(r.appId, r.appName);
    return [
      new Date(r.ts).toISOString(),
      meta.name,
      r.appId,
      r.title,
      r.subtitle,
      r.body
    ].map(safeCsvCell).join(',');
  });
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadFile(`bildirimler-${dateStr}.csv`, '\uFEFF' + [header, ...rows].join('\n'), 'text/csv;charset=utf-8');
  showToast('CSV dosyası indirildi.');
}

// --- Dosya İçe Aktarma ---

async function handleFileSelected(ev) {
  const file = ev.target.files && ev.target.files[0];
  ev.target.value = '';
  if (!file) return;
  try {
    const text = await file.text();
    // Eğer yedek JSON dosyasıysa { aliases, notifications } yapısını da destekle
    const trimmed = text.replace(/^\uFEFF/, '').trim();
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && Array.isArray(parsed.notifications)) {
          if (parsed.aliases && typeof parsed.aliases === 'object') {
            state.aliases = { ...state.aliases, ...parsed.aliases };
            await dbSetMeta(state.db, 'aliases', state.aliases);
          }
          const recs = parsed.notifications.map((o, idx) => objectToRecord(o, Date.now() - idx * 1000, Boolean(o.demo))).filter(Boolean);
          await addRecords(recs);
          return;
        }
      } catch (_) {
        // Concatenated JSON olabilir, normal parser devam etsin
      }
    }
    const records = parseImportText(text);
    await addRecords(records);
    if (records.length > 0 && state.activeTab === 'setup') {
      switchTab('timeline');
    }
  } catch (err) {
    showToast('Dosya okunurken hata oluştu.');
  }
}

// --- Olay Dinleyicileri ---

function bindEvents() {
  // Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Theme
  document.getElementById('btnThemeToggle').addEventListener('click', toggleTheme);

  // Import buttons
  const triggerImport = () => el.fileInput.click();
  document.getElementById('btnQuickImport').addEventListener('click', triggerImport);
  document.getElementById('btnImportFile').addEventListener('click', triggerImport);
  document.getElementById('btnEmptyImport').addEventListener('click', triggerImport);
  document.getElementById('btnAppsEmptyImport').addEventListener('click', triggerImport);
  el.fileInput.addEventListener('change', handleFileSelected);

  // Demo buttons
  const loadDemo = async () => {
    const res = await addRecords(buildDemoRecords(), { silent: true });
    if (res.added > 0) showToast(`${res.added} örnek bildirim yüklendi.`);
    else showToast('Örnek bildirimler zaten yüklü.');
    switchTab('timeline');
  };
  document.getElementById('btnEmptyDemo').addEventListener('click', loadDemo);
  document.getElementById('btnLoadDemo').addEventListener('click', loadDemo);

  document.getElementById('btnEmptyGuide').addEventListener('click', () => {
    switchTab('setup');
    document.getElementById('iosGuideSection').scrollIntoView({ behavior: 'auto', block: 'start' });
  });

  // Search (debounced)
  el.searchInput.addEventListener('input', () => {
    const val = el.searchInput.value;
    el.btnClearSearch.classList.toggle('hidden', !val);
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.searchQuery = val;
      state.displayLimit = PAGE_SIZE;
      if (state.activeTab === 'timeline') renderTimeline();
      else if (state.activeTab === 'apps') renderApps();
    }, SEARCH_DEBOUNCE_MS);
  });

  el.btnClearSearch.addEventListener('click', () => {
    el.searchInput.value = '';
    state.searchQuery = '';
    el.btnClearSearch.classList.add('hidden');
    state.displayLimit = PAGE_SIZE;
    render();
    el.searchInput.focus();
  });

  // Date chips
  el.dateChips.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.chip');
    if (!btn) return;
    if (btn.id === 'activeAppChip') {
      state.appFilter = '';
      state.displayLimit = PAGE_SIZE;
      renderTimeline();
      return;
    }
    if (!btn.dataset.range) return;
    state.rangeFilter = btn.dataset.range;
    state.displayLimit = PAGE_SIZE;
    el.dateChips.querySelectorAll('.chip[data-range]').forEach((c) => {
      c.classList.toggle('active', c.dataset.range === state.rangeFilter);
    });
    renderTimeline();
  });

  el.btnClearAppFilter.addEventListener('click', () => {
    state.appFilter = '';
    state.displayLimit = PAGE_SIZE;
    renderTimeline();
  });

  // Load more
  el.btnLoadMore.addEventListener('click', () => {
    state.displayLimit += PAGE_SIZE;
    renderTimeline();
  });

  // Retention
  el.retentionSelect.addEventListener('change', async () => {
    state.retentionDays = Number(el.retentionSelect.value) || 0;
    await dbSetMeta(state.db, 'retentionDays', state.retentionDays);
    const removed = await applyRetention(false);
    showToast(removed > 0 ? `Süre güncellendi (${removed} eski kayıt silindi).` : 'Saklama süresi güncellendi.');
  });

  // Export & Delete
  document.getElementById('btnExportJson').addEventListener('click', exportJson);
  document.getElementById('btnExportCsv').addEventListener('click', exportCsv);

  document.getElementById('btnDeleteDemo').addEventListener('click', async () => {
    const demoIds = state.records.filter((r) => r.demo).map((r) => r.id);
    if (demoIds.length === 0) {
      showToast('Silinecek örnek veri yok.');
      return;
    }
    await dbDeleteNotifs(state.db, demoIds);
    demoIds.forEach((id) => state.idSet.delete(id));
    state.records = state.records.filter((r) => !r.demo);
    render();
    showToast(`${demoIds.length} örnek kayıt silindi.`);
  });

  document.getElementById('btnClearAll').addEventListener('click', async () => {
    if (state.records.length === 0) {
      showToast('Arşiv zaten boş.');
      return;
    }
    if (!window.confirm('Cihazdaki tüm bildirim kayıtları kalıcı olarak silinecek. Devam edilsin mi?')) return;
    await dbClearNotifs(state.db);
    state.records = [];
    state.idSet.clear();
    state.appFilter = '';
    render();
    showToast('Tüm yerel arşiv temizlendi.');
  });

  // Copy Shortcuts template
  document.getElementById('btnCopyTemplate').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(el.shortcutTemplate.textContent);
      showToast('Şablon panoya kopyalandı.');
    } catch (_) {
      showToast('Kopyalanamadı, metni seçerek kopyala.');
    }
  });

  // Detail sheet actions
  document.getElementById('btnCloseDetail').addEventListener('click', closeDetail);
  el.detailBackdrop.addEventListener('click', (ev) => {
    if (ev.target === el.detailBackdrop) closeDetail();
  });

  document.getElementById('btnCopyNotif').addEventListener('click', async () => {
    const rec = state.selectedRecord;
    if (!rec) return;
    const meta = getAppMeta(rec.appId, rec.appName);
    const fullText = [meta.name, rec.title, rec.subtitle, rec.body, formatFullDateTime(rec.ts)].filter(Boolean).join('\n');
    try {
      await navigator.clipboard.writeText(fullText);
      showToast('Bildirim metni kopyalandı.');
    } catch (_) {
      showToast('Pano izni verilemedi.');
    }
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
  el.pasteBackdrop.addEventListener('click', (ev) => {
    if (ev.target === el.pasteBackdrop) closePaste();
  });
  document.getElementById('btnConfirmPaste').addEventListener('click', async () => {
    const text = el.pasteTextarea.value;
    const recs = parseImportText(text);
    const res = await addRecords(recs);
    if (res.added > 0) {
      el.pasteTextarea.value = '';
      closePaste();
      switchTab('timeline');
    }
  });

  // Alias sheet
  document.getElementById('btnCloseAlias').addEventListener('click', closeAliasSheet);
  el.aliasBackdrop.addEventListener('click', (ev) => {
    if (ev.target === el.aliasBackdrop) closeAliasSheet();
  });
  document.getElementById('btnSaveAlias').addEventListener('click', async () => {
    const appId = state.aliasTargetAppId;
    const newName = el.aliasInput.value.trim();
    if (!appId) return;
    if (newName) state.aliases[appId] = newName;
    else delete state.aliases[appId];
    await dbSetMeta(state.db, 'aliases', state.aliases);
    state.records.forEach((r) => {
      if (r.appId === appId) attachSearchKey(r);
    });
    closeAliasSheet();
    render();
    showToast('Uygulama adı güncellendi.');
  });
  document.getElementById('btnClearAppLogs').addEventListener('click', async () => {
    const appId = state.aliasTargetAppId;
    if (!appId) return;
    const ids = state.records.filter((r) => r.appId === appId).map((r) => r.id);
    if (!ids.length) { closeAliasSheet(); return; }
    if (!window.confirm(`${getAppMeta(appId, '').name} uygulamasına ait ${ids.length} kayıt silinecek. Devam edilsin mi?`)) return;
    await dbDeleteNotifs(state.db, ids);
    ids.forEach((id) => state.idSet.delete(id));
    state.records = state.records.filter((r) => r.appId !== appId);
    if (state.appFilter === appId) state.appFilter = '';
    closeAliasSheet();
    render();
    showToast(`${ids.length} kayıt silindi.`);
  });

  // Esc key closes sheets
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (!el.detailBackdrop.classList.contains('hidden')) closeDetail();
    else if (!el.pasteBackdrop.classList.contains('hidden')) el.pasteBackdrop.classList.add('hidden');
    else if (!el.aliasBackdrop.classList.contains('hidden')) closeAliasSheet();
  });
}

// --- Service Worker Kaydı (Çevrimdışı Çalışma) ---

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
    .then(() => {
      el.swStatus.textContent = 'Çevrimdışı önbellek aktif · İnternetsiz çalışır.';
    })
    .catch(() => {
      el.swStatus.textContent = 'Çevrimdışı önbellek kaydedilemedi.';
    });
}

// --- Başlatma ---

async function init() {
  cacheElements();
  bindEvents();

  state.db = await openDb();
  state.theme = await dbGetMeta(state.db, 'theme', 'auto');
  state.aliases = await dbGetMeta(state.db, 'aliases', {});
  state.retentionDays = Number(await dbGetMeta(state.db, 'retentionDays', 0));
  applyTheme(state.theme);

  const stored = await dbGetAllNotifs(state.db);
  state.records = stored.map((r) => {
    state.idSet.add(r.id);
    return attachSearchKey(r);
  });
  sortRecords();
  await applyRetention(true);

  render();
  registerServiceWorker();
}

// Test / CLI doğrulaması için Node ortamında parser dışa aktarımı
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { parseImportText, hashId, prettifyBundleId };
} else if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
