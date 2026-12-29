/* Bildirim Geçmişi v0.4.0 — PBKDF2-SHA256 + AES-256-GCM yerel şifreleme katmanı */

import { PIN_PBKDF2_ITERATIONS, PIN_CHECK_SENTINEL } from './config.js';

export function isCryptoAvailable() {
  return Boolean(globalThis.crypto && globalThis.crypto.subtle);
}

export function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return typeof btoa === 'function' ? btoa(binary) : Buffer.from(binary, 'binary').toString('base64');
}

export function base64ToBytes(b64) {
  const binStr = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
  return bytes;
}

export function bytesToHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex) {
  const clean = String(hex || '');
  const len = Math.floor(clean.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return out;
}

export function generateSaltHex(byteLen = 16) {
  const arr = new Uint8Array(byteLen);
  globalThis.crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

// Eski v0.3.x tekil SHA-256 PIN doğrulayıcısı (sorunsuz geçiş / yükseltme için)
export async function hashPinLegacy(salt, pin) {
  const buf = new TextEncoder().encode(`${salt}:${pin}`);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', buf);
  return bytesToHex(new Uint8Array(digest));
}

// PBKDF2-SHA256 ile non-extractable AES-256-GCM anahtar türetir
export async function deriveAesKeyFromPin(saltHex, pin, iterations = PIN_PBKDF2_ITERATIONS) {
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(String(pin)),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  const saltBytes = hexToBytes(saltHex);
  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function encryptJson(key, obj) {
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);
  const plaintext = new TextEncoder().encode(JSON.stringify(obj));
  const ctBuf = await globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plaintext);
  return {
    v: 1,
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(ctBuf))
  };
}

async function decryptJson(key, enc) {
  const iv = base64ToBytes(enc.iv);
  const ct = base64ToBytes(enc.ct);
  const ptBuf = await globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return JSON.parse(new TextDecoder().decode(new Uint8Array(ptBuf)));
}

export async function createPinCheckToken(key) {
  return encryptJson(key, { ok: PIN_CHECK_SENTINEL });
}

export async function verifyPinCheckToken(key, token) {
  if (!key || !token || !token.iv || !token.ct) return false;
  try {
    const data = await decryptJson(key, token);
    return Boolean(data && data.ok === PIN_CHECK_SENTINEL);
  } catch (_) {
    return false;
  }
}

export async function encryptRecordForStorage(key, plainRecord) {
  const secretFields = {
    appId: plainRecord.appId,
    appName: plainRecord.appName || '',
    title: plainRecord.title || '',
    subtitle: plainRecord.subtitle || '',
    body: plainRecord.body || '',
    tsMissing: Boolean(plainRecord.tsMissing),
    demo: Boolean(plainRecord.demo),
    unread: Boolean(plainRecord.unread),
    starred: Boolean(plainRecord.starred)
  };
  const enc = await encryptJson(key, secretFields);
  return {
    id: plainRecord.id,
    ts: plainRecord.ts,
    enc
  };
}

export async function decryptRecordFromStorage(key, storedRecord) {
  if (!storedRecord) return null;
  if (!storedRecord.enc) return { ...storedRecord };
  if (!key) throw new Error('Şifreli kayıt için anahtar gerekli.');
  const fields = await decryptJson(key, storedRecord.enc);
  return {
    id: storedRecord.id,
    ts: storedRecord.ts,
    ...fields
  };
}
