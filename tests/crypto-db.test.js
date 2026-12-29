import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSaltHex,
  hashPinLegacy,
  deriveAesKeyFromPin,
  createPinCheckToken,
  verifyPinCheckToken,
  encryptRecordForStorage,
  decryptRecordFromStorage
} from '../js/crypto.js';
import {
  memoryFallback,
  dbPutNotifs,
  dbGetAllRawNotifs,
  dbGetAllNotifs,
  dbReencryptAll,
  dbClearNotifs
} from '../js/db.js';

const FAST_ITERS = 10000; // Test hızı için düşük tur; üretimde PIN_PBKDF2_ITERATIONS (120000) kullanılır

test('PBKDF2 + AES-256-GCM pin verification & legacy hash check', async () => {
  const salt = generateSaltHex(16);
  const key = await deriveAesKeyFromPin(salt, '1923', FAST_ITERS);
  const wrongKey = await deriveAesKeyFromPin(salt, '0000', FAST_ITERS);
  const token = await createPinCheckToken(key);

  assert.equal(await verifyPinCheckToken(key, token), true);
  assert.equal(await verifyPinCheckToken(wrongKey, token), false);

  const legHash = await hashPinLegacy('abc123', '4321');
  assert.equal(legHash.length, 64);
  assert.equal(legHash, await hashPinLegacy('abc123', '4321'));
});

test('encryptRecordForStorage hides sensitive fields on disk and decrypts accurately', async () => {
  const salt = generateSaltHex(16);
  const key = await deriveAesKeyFromPin(salt, '2468', FAST_ITERS);
  const sample = {
    id: 'r1',
    ts: 1766931000000,
    appId: 'net.whatsapp.whatsapp',
    appName: 'WhatsApp',
    title: 'Gizli Kişi',
    subtitle: 'Özel Grup',
    body: 'Bu mesaj IndexedDB üzerinde düz metin olmamalı',
    tsMissing: false,
    demo: false,
    unread: true,
    starred: true
  };

  const encrypted = await encryptRecordForStorage(key, sample);
  assert.equal(encrypted.id, 'r1');
  assert.equal(encrypted.ts, sample.ts);
  assert.equal(encrypted.body, undefined);
  assert.equal(encrypted.title, undefined);
  assert.equal(encrypted.appId, undefined);
  assert.ok(encrypted.enc && encrypted.enc.iv && encrypted.enc.ct);
  assert.equal(JSON.stringify(encrypted).includes('Gizli'), false);

  const decrypted = await decryptRecordFromStorage(key, encrypted);
  assert.deepEqual(decrypted, sample);
});

test('dbReencryptAll atomically migrates plain -> encrypted -> new key -> plain', async () => {
  memoryFallback.notifs.clear();
  const sample = {
    id: 'm1',
    ts: 1766932000000,
    appId: 'com.apple.mobilesms',
    appName: 'Mesajlar',
    title: 'Banka',
    subtitle: '',
    body: 'Kodunuz: 112233',
    tsMissing: false,
    demo: false,
    unread: true,
    starred: false
  };

  await dbPutNotifs(null, [sample], null);
  assert.equal((await dbGetAllRawNotifs(null))[0].body, 'Kodunuz: 112233');

  const key1 = await deriveAesKeyFromPin(generateSaltHex(16), '1111', FAST_ITERS);
  await dbReencryptAll(null, [sample], key1);
  assert.equal((await dbGetAllRawNotifs(null))[0].body, undefined);
  assert.equal((await dbGetAllNotifs(null, null)).length, 0);
  assert.equal((await dbGetAllNotifs(null, key1))[0].body, 'Kodunuz: 112233');

  const key2 = await deriveAesKeyFromPin(generateSaltHex(16), '2222', FAST_ITERS);
  await dbReencryptAll(null, [sample], key2);
  assert.equal((await dbGetAllNotifs(null, key1)).length, 0);
  assert.equal((await dbGetAllNotifs(null, key2))[0].body, 'Kodunuz: 112233');

  await dbReencryptAll(null, [sample], null);
  assert.equal((await dbGetAllRawNotifs(null))[0].body, 'Kodunuz: 112233');

  await dbClearNotifs(null);
  assert.equal((await dbGetAllRawNotifs(null)).length, 0);
});
