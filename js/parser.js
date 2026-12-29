/* Bildirim Geçmişi v0.4.0 — Çoklu format ayrıştırıcı, sağlam tarih çözücü ve Base64/Gzip destekli import */

import { stripInvisible, trFold, hashId, canonicalizeAppId } from './utils.js';

const TR_MONTHS = Object.freeze({
  oca: 0, ocak: 0, jan: 0, january: 0,
  şub: 1, sub: 1, şubat: 1, subat: 1, feb: 1, february: 1,
  mar: 2, mart: 2, march: 2,
  nis: 3, nisan: 3, apr: 3, april: 3,
  may: 4, mayıs: 4, mayis: 4,
  haz: 5, haziran: 5, jun: 5, june: 5,
  tem: 6, temmuz: 6, jul: 6, july: 6,
  ağu: 7, agu: 7, ağustos: 7, agustos: 7, aug: 7, august: 7,
  eyl: 8, eylül: 8, eylul: 8, sep: 8, sept: 8, september: 8,
  eki: 9, ekim: 9, oct: 9, october: 9,
  kas: 10, kasım: 10, kasim: 10, nov: 10, november: 10,
  ara: 11, aralık: 11, aralik: 11, dec: 11, december: 11
});

export function parseTimestampDetailed(raw, nowTs = Date.now()) {
  if (raw === null || raw === undefined || raw === '') return { ts: null, valid: false };
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const ts = raw < 1e12 ? Math.round(raw * 1000) : Math.round(raw);
    return { ts, valid: true };
  }

  const s = stripInvisible(raw);
  if (!s) return { ts: null, valid: false };

  // Unix saniye / milisaniye (string)
  if (/^\d{10,13}$/.test(s)) {
    const n = Number(s);
    return { ts: s.length === 10 ? n * 1000 : n, valid: true };
  }

  // Relatif ifadeler: "Bugün 14:10", "Dün 09:05:12", "Today at 14:10", "Yesterday, 09:05"
  const relMatch = trFold(s).match(/^(bugün|bugun|dün|dun|today|yesterday)(?:\s*(?:,|saat|at)?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (relMatch) {
    const d = new Date(nowTs);
    if (relMatch[1] === 'dün' || relMatch[1] === 'dun' || relMatch[1] === 'yesterday') {
      d.setDate(d.getDate() - 1);
    }
    d.setHours(Number(relMatch[2] || 0), Number(relMatch[3] || 0), Number(relMatch[4] || 0), 0);
    return { ts: d.getTime(), valid: true };
  }

  // ISO 8601 (boşluk veya T ayırıcılı, kesirli saniyeli ve opsiyonel saat dilimli)
  const isoCandidate = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s) ? s.replace(' ', 'T') : s;
  if (/^\d{4}-\d{2}-\d{2}/.test(isoCandidate)) {
    const parsedIso = Date.parse(isoCandidate);
    if (!Number.isNaN(parsedIso)) return { ts: parsedIso, valid: true };
  }

  // Türkçe sayısal tarih: dd.MM.yyyy HH:mm[:ss] veya dd/MM/yyyy
  const trMatch = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:[\sT,]+(?:saat\s+)?(\d{1,2}):(\d{2})(?::(\d{2}))?)?/i);
  if (trMatch) {
    const [, d, m, y, hh = '0', mm = '0', ss = '0'] = trMatch;
    const day = Number(d);
    const mon = Number(m);
    if (mon >= 1 && mon <= 12 && day >= 1 && day <= 31) {
      const dt = new Date(Number(y), mon - 1, day, Number(hh), Number(mm), Number(ss));
      if (!Number.isNaN(dt.getTime()) && dt.getMonth() === mon - 1 && dt.getDate() === day) {
        return { ts: dt.getTime(), valid: true };
      }
    }
  }

  // Türkçe / İngilizce yazılı ay: "28 Ara 2026 14:10", "28 Aralık 2026, saat 14:10:05", "Pzt 28 Ara 2026 14:10"
  const folded = trFold(s).replace(/([a-zçğıöşü]+)\./g, '$1');
  const mMatch = folded.match(/(\d{1,2})\s+([a-zçğıöşü]+)\s+(\d{4})(?:.*?(?:saat\s+|at\s+)?(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (mMatch && Object.prototype.hasOwnProperty.call(TR_MONTHS, mMatch[2])) {
    const dt = new Date(
      Number(mMatch[3]),
      TR_MONTHS[mMatch[2]],
      Number(mMatch[1]),
      Number(mMatch[4] || 0),
      Number(mMatch[5] || 0),
      Number(mMatch[6] || 0)
    );
    if (!Number.isNaN(dt.getTime())) return { ts: dt.getTime(), valid: true };
  }

  // Son çare: standart Date.parse (RFC 2822 vb.)
  const direct = Date.parse(s);
  if (!Number.isNaN(direct)) return { ts: direct, valid: true };

  return { ts: null, valid: false };
}

export function parseTimestamp(raw, fallbackTs, opts = {}) {
  const res = parseTimestampDetailed(raw, opts.nowTs);
  return res.valid ? res.ts : fallbackTs;
}

export function pickField(obj, keys) {
  const lowerMap = new Map();
  for (const k of Object.keys(obj)) lowerMap.set(trFold(k), obj[k]);
  for (const key of keys) {
    if (lowerMap.has(key)) {
      const v = lowerMap.get(key);
      if (v !== null && v !== undefined && stripInvisible(String(v)) !== '') return v;
    }
  }
  return '';
}

function makeDedupBucketKey(appId, tsKey, title, subtitle, body) {
  return `${appId}\x1f${tsKey}\x1f${title}\x1f${subtitle}\x1f${body}`;
}

export function objectToRecord(obj, fallbackTs, opts = {}) {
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
  const parsedDate = parseTimestampDetailed(rawDate, opts.nowTs ?? fallbackTs);
  const tsMissing = obj.tsMissing !== undefined ? Boolean(obj.tsMissing) : !parsedDate.valid;
  const ts = parsedDate.valid ? parsedDate.ts : fallbackTs;
  // Tarihi eksik kayıtlar her içe aktarmada Date.now() değiştiği için tekrar eklenmesin diye sabit anahtar kullanılır
  const tsKey = tsMissing ? 'nodate' : String(Math.floor(ts / 1000));

  let seq = 0;
  if (opts.seqMap instanceof Map) {
    const bKey = makeDedupBucketKey(appId, tsKey, title, subtitle, body);
    seq = opts.seqMap.get(bKey) || 0;
    opts.seqMap.set(bKey, seq + 1);
  }

  const id = hashId(appId, tsKey, title, subtitle, body, seq);

  return {
    id,
    appId,
    appName: stripInvisible(rawName),
    title,
    subtitle,
    body,
    ts,
    tsMissing,
    demo: Boolean(opts.demo ?? obj.demo),
    unread: opts.unread !== undefined ? Boolean(opts.unread) : (obj.unread !== undefined ? Boolean(obj.unread) : true),
    starred: Boolean(obj.starred)
  };
}

// Bozuk satırları atlayarak JSON dizisi, ardışık nesneler veya JSONL ayrıştırır
export function extractJsonObjectsDetailed(text) {
  const objects = [];
  let skippedLines = 0;
  const trimmed = String(text || '').trim();
  if (!trimmed) return { objects, skippedLines };

  // Önce tüm metin tek bir JSON dizisi mi dene
  if (trimmed[0] === '[') {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return {
          objects: parsed.filter((x) => x && typeof x === 'object' && !Array.isArray(x)),
          skippedLines: parsed.filter((x) => !x || typeof x !== 'object' || Array.isArray(x)).length
        };
      }
    } catch (_) {
      // Kısmen bozuksa satır/nesne taramasına düş
    }
  }

  // Çok satırlı veya tek satırlı nesne tarayıcı (baştaki bozuk/çöp satırları güvenle atlar)
  const len = trimmed.length;
  let i = 0;
  while (i < len) {
    while (i < len && (trimmed[i] === ' ' || trimmed[i] === '\t' || trimmed[i] === '\r' || trimmed[i] === '\n' || trimmed[i] === ',')) i++;
    if (i >= len) break;

    if (trimmed[i] !== '{') {
      // Bu bozuk satırın sonuna atla ve atlanan satır olarak say
      const nl = trimmed.indexOf('\n', i);
      const lineText = (nl === -1 ? trimmed.slice(i) : trimmed.slice(i, nl)).trim();
      if (lineText && lineText !== '[' && lineText !== ']') skippedLines++;
      i = nl === -1 ? len : nl + 1;
      continue;
    }

    const start = i;
    let depth = 0;
    let inString = false;
    let escaped = false;
    let end = -1;

    for (; i < len; i++) {
      const ch = trimmed[i];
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
        if (depth === 0) { end = i + 1; i++; break; }
      }
    }

    if (end !== -1) {
      try {
        const parsed = JSON.parse(trimmed.slice(start, end));
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) objects.push(parsed);
        else skippedLines++;
      } catch (_) {
        skippedLines++;
      }
    } else {
      // Kapanmamış '{' satırını atla ve geri kalan satırlarda geçerli JSONL var mı kontrol et
      const nl = trimmed.indexOf('\n', start);
      skippedLines++;
      if (nl === -1) break;
      i = nl + 1;
    }
  }

  return { objects, skippedLines };
}

export function extractJsonObjects(text) {
  return extractJsonObjectsDetailed(text).objects;
}

export function parseBlockFormat(text, baseTs) {
  const chunks = text.split(/<<<\s*NG\s*>>>/i).slice(1);
  const records = [];
  const seqMap = new Map();
  let skippedLines = 0;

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

    const rec = objectToRecord(obj, baseTs - (chunks.length - idx) * 1000, { unread: true, seqMap, nowTs: baseTs });
    if (rec) records.push(rec);
    else skippedLines++;
  });

  return { records, skippedLines, format: 'block' };
}

export function parseDelimitedLine(line, delimiter) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') { cur += '"'; i++; }
        else inQuotes = false;
      } else cur += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === delimiter) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

export function parseCsvOrTsv(text, baseTs) {
  const lines = text.replace(/\r\n/g, '\n').split('\n').filter((l) => l.trim() !== '');
  if (lines.length === 0) return { records: [], skippedLines: 0, format: 'csv' };

  const first = lines[0];
  const delimiter = first.includes('\t') ? '\t' : (first.split(';').length > first.split(',').length ? ';' : ',');
  const firstCols = parseDelimitedLine(first, delimiter).map((c) => trFold(c));

  const headerHints = new Set(['app', 'bundle', 'bundleid', 'bundle_id', 'uygulama', 'title', 'baslik', 'başlık', 'subtitle', 'body', 'message', 'mesaj', 'govde', 'gövde', 'date', 'tarih', 'time', 'timestamp', 'name', 'appname']);
  const hasHeader = firstCols.some((c) => headerHints.has(c));

  const records = [];
  const seqMap = new Map();
  let skippedLines = 0;

  for (let i = hasHeader ? 1 : 0; i < lines.length; i++) {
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
    } else {
      skippedLines++;
      continue;
    }

    const rec = objectToRecord(obj, baseTs - (lines.length - i) * 1000, { unread: true, seqMap, nowTs: baseTs });
    if (rec) records.push(rec);
    else skippedLines++;
  }

  return { records, skippedLines, format: delimiter === '\t' ? 'tsv' : 'csv' };
}

export function parseImportDetailed(rawText, { nowTs = Date.now() } = {}) {
  const text = String(rawText || '').replace(/^\uFEFF/, '').trim();
  if (!text) return { records: [], skippedLines: 0, format: 'empty' };

  if (/<<<\s*NG\s*>>>/i.test(text)) {
    return parseBlockFormat(text, nowTs);
  }

  // Başında bozuk/çöp satır olsa bile JSONL veya JSON nesnesi içeriyorsa JSON ayrıştırıcısını dene
  const looksLikeJson = text[0] === '[' || text[0] === '{' || /(?:^|\n)\s*\{/.test(text);
  if (looksLikeJson) {
    const { objects, skippedLines } = extractJsonObjectsDetailed(text);
    const records = [];
    const seqMap = new Map();
    objects.forEach((obj, idx) => {
      const rec = objectToRecord(obj, nowTs - (objects.length - idx) * 1000, { unread: true, seqMap, nowTs });
      if (rec) records.push(rec);
    });
    if (records.length > 0) {
      return {
        records,
        skippedLines: skippedLines + (objects.length - records.length),
        format: 'json'
      };
    }
  }

  return parseCsvOrTsv(text, nowTs);
}

export function parseImportText(rawText, opts = {}) {
  return parseImportDetailed(rawText, opts).records;
}

// --- Base64 / Çok satırlı Base64 onarımı / Gzip ---

function decodeSingleBase64ToBytes(chunk) {
  const normalized = String(chunk || '')
    .trim()
    .replace(/[\r\n\t]+/g, '')
    .replace(/ /g, '+')
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .replace(/[^A-Za-z0-9+/=]/g, '');
  if (!normalized) return new Uint8Array(0);
  const unpadded = normalized.replace(/=+$/g, '');
  const padded = unpadded + '='.repeat((4 - (unpadded.length % 4)) % 4);
  const binStr = typeof atob === 'function' ? atob(padded) : Buffer.from(padded, 'base64').toString('binary');
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
  return bytes;
}

export function decodeBase64ToBytes(b64) {
  return decodeSingleBase64ToBytes(b64);
}

function bytesToUtf8(bytes) {
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

function tryDecodeLineByLineBase64(raw) {
  const chunks = raw
    .split(/[\r\n]+|\s+/)
    .map((c) => c.trim())
    .filter(Boolean);
  if (chunks.length < 2) return '';
  const decodedParts = [];
  for (const chunk of chunks) {
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(decodeSingleBase64ToBytes(chunk));
      if (!text.trim()) continue;
      decodedParts.push(text.trim());
    } catch (_) {
      return '';
    }
  }
  const joined = decodedParts.join('\n');
  // Anlamlı bir bildirim/JSON/blok çıktısına benziyor mu?
  if (decodedParts.some((p) => p.startsWith('{') || p.includes('<<<NG>>>') || /[,;\t]/.test(p))) {
    return joined;
  }
  return '';
}

export function decodeBase64Utf8(b64) {
  const raw = String(b64 || '').trim();
  if (!raw) return '';

  // Kestirmeler listeyi "Metni Birleştir" olmadan Base64 kodlarsa her satır ayrı ayrı kodlanır
  // (ortada "=" dolgusu veya boşluk/satır sonuyla ayrılmış bağımsız JSON Base64 blokları)
  const hasInternalPadding = /=[A-Za-z0-9+/_\s-]/.test(raw.replace(/=+$/, ''));
  const hasMultipleChunks = /[\r\n]/.test(raw) || /\s/.test(raw);
  if (hasInternalPadding || hasMultipleChunks) {
    const lineJoined = tryDecodeLineByLineBase64(raw);
    if (lineJoined) return lineJoined;
  }

  try {
    const bytes = decodeSingleBase64ToBytes(raw);
    const decoded = bytesToUtf8(bytes);
    if (decoded.includes('\uFFFD') && hasMultipleChunks) {
      const lineJoined = tryDecodeLineByLineBase64(raw);
      if (lineJoined) return lineJoined;
    }
    return decoded;
  } catch (err) {
    if (hasMultipleChunks) {
      const lineJoined = tryDecodeLineByLineBase64(raw);
      if (lineJoined) return lineJoined;
    }
    throw err;
  }
}

export async function encodeGzipBase64Url(text) {
  if (typeof CompressionStream === 'undefined') {
    throw new Error('Bu ortam CompressionStream desteklemiyor.');
  }
  const inputBytes = new TextEncoder().encode(String(text || ''));
  const cs = new CompressionStream('gzip');
  const writer = cs.writable.getWriter();
  writer.write(inputBytes);
  writer.close();
  const res = new Response(cs.readable);
  const buf = new Uint8Array(await res.arrayBuffer());
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < buf.length; i += chunkSize) {
    binary += String.fromCharCode(...buf.subarray(i, i + chunkSize));
  }
  const b64 = typeof btoa === 'function' ? btoa(binary) : Buffer.from(binary, 'binary').toString('base64');
  return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

async function decodeGzipBase64Url(b64url) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Bu tarayıcı gzip (#import-gz=) açmayı desteklemiyor.');
  }
  const bytes = decodeSingleBase64ToBytes(b64url);
  const ds = new DecompressionStream('gzip');
  const writer = ds.writable.getWriter();
  writer.write(bytes);
  writer.close();
  const res = new Response(ds.readable);
  return await res.text();
}

export async function decodeImportHash(hashStr) {
  const h = String(hashStr || '');
  if (h.startsWith('#import-gz=')) {
    const raw = h.slice('#import-gz='.length);
    let safe = raw;
    try { safe = decodeURIComponent(raw); } catch (_) { safe = raw; }
    return await decodeGzipBase64Url(safe);
  }
  if (h.startsWith('#import=')) {
    const raw = h.slice('#import='.length);
    let safe = raw;
    try { safe = decodeURIComponent(raw); } catch (_) {
      safe = raw.replace(/%20/gi, '+').replace(/%2B/gi, '+').replace(/%2F/gi, '/').replace(/%3D/gi, '=');
    }
    return decodeBase64Utf8(safe);
  }
  if (h.startsWith('#import-text=')) {
    const raw = h.slice('#import-text='.length);
    try { return decodeURIComponent(raw); } catch (_) { return raw; }
  }
  return '';
}
