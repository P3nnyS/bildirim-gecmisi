import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTimestampDetailed,
  parseImportDetailed,
  decodeBase64Utf8,
  encodeGzipBase64Url,
  decodeImportHash
} from '../js/parser.js';

const FIXED_NOW = Date.parse('2026-12-29T18:00:00+03:00');

test('parseTimestampDetailed: ISO, TR numeric, localized TR, relative and invalid dates', () => {
  const iso = parseTimestampDetailed('2026-12-28T14:10:05+03:00', FIXED_NOW);
  assert.equal(iso.valid, true);
  assert.equal(iso.ts, Date.parse('2026-12-28T14:10:05+03:00'));

  const isoSpace = parseTimestampDetailed('2026-12-28 14:10:05', FIXED_NOW);
  assert.equal(isoSpace.valid, true);

  const trNum = parseTimestampDetailed('28.12.2026 14:10:30', FIXED_NOW);
  assert.equal(trNum.valid, true);
  assert.equal(new Date(trNum.ts).getDate(), 28);
  assert.equal(new Date(trNum.ts).getMonth(), 11);

  const badNum = parseTimestampDetailed('32.13.2026 10:00', FIXED_NOW);
  assert.equal(badNum.valid, false);

  const trWord = parseTimestampDetailed('28 Aralık 2026, saat 14:10:05', FIXED_NOW);
  assert.equal(trWord.valid, true);
  assert.equal(new Date(trWord.ts).getFullYear(), 2026);
  assert.equal(new Date(trWord.ts).getMonth(), 11);
  assert.equal(new Date(trWord.ts).getDate(), 28);

  const trAbbr = parseTimestampDetailed('Pzt 28 Ara 2026 14:10', FIXED_NOW);
  assert.equal(trAbbr.valid, true);
  assert.equal(new Date(trAbbr.ts).getDate(), 28);

  const today = parseTimestampDetailed('Bugün 09:15', FIXED_NOW);
  assert.equal(today.valid, true);
  assert.equal(new Date(today.ts).getHours(), 9);
  assert.equal(new Date(today.ts).getMinutes(), 15);

  const yesterday = parseTimestampDetailed('Dün 22:30', FIXED_NOW);
  assert.equal(yesterday.valid, true);
  assert.equal(new Date(yesterday.ts).getDate(), new Date(FIXED_NOW - 86400000).getDate());

  const unixSec = parseTimestampDetailed('1766931000', FIXED_NOW);
  assert.equal(unixSec.valid, true);
  assert.equal(unixSec.ts, 1766931000000);
});

test('parseImportDetailed: dateless records stay idempotent across different import times', () => {
  const sample = '{"app":"net.whatsapp.WhatsApp","title":"Ali","body":"Selam"}';
  const r1 = parseImportDetailed(sample, { nowTs: FIXED_NOW });
  const r2 = parseImportDetailed(sample, { nowTs: FIXED_NOW + 600000 });
  assert.equal(r1.records.length, 1);
  assert.equal(r1.records[0].tsMissing, true);
  assert.equal(r1.records[0].id, r2.records[0].id);
});

test('parseImportDetailed: identical same-second messages get distinct IDs and remain idempotent', () => {
  const lines = [
    '{"app":"net.whatsapp.WhatsApp","title":"Bro","body":"tamam","date":"2026-12-28T14:10:00+03:00"}',
    '{"app":"net.whatsapp.WhatsApp","title":"Bro","body":"tamam","date":"2026-12-28T14:10:00+03:00"}'
  ].join('\n');
  const first = parseImportDetailed(lines, { nowTs: FIXED_NOW });
  const second = parseImportDetailed(lines, { nowTs: FIXED_NOW });
  assert.equal(first.records.length, 2);
  assert.notEqual(first.records[0].id, first.records[1].id);
  assert.equal(first.records[0].id, second.records[0].id);
  assert.equal(first.records[1].id, second.records[1].id);
});

test('parseImportDetailed: tolerates corrupt leading and middle JSONL lines and counts skippedLines', () => {
  const noisy = [
    '--- bozuk baslik satiri ---',
    '{"app":"net.whatsapp.WhatsApp","title":"A","body":"ilk","date":"2026-12-28T10:00:00Z"}',
    '{bozuk json satir',
    '{"app":"ph.telegra.Telegraph","title":"B","body":"ikinci","date":"2026-12-28T10:01:00Z"}'
  ].join('\n');
  const res = parseImportDetailed(noisy, { nowTs: FIXED_NOW });
  assert.equal(res.format, 'json');
  assert.equal(res.records.length, 2);
  assert.equal(res.skippedLines, 2);
});

test('parseImportDetailed: supports <<<NG>>> block format and CSV/TSV', () => {
  const block = [
    '<<<NG>>>',
    'a: net.whatsapp.WhatsApp',
    'h: Ayşe',
    's: Aile Grubu',
    'b: İlk satır',
    'İkinci satır',
    't: 2026-12-28T12:00:00+03:00'
  ].join('\n');
  const bRes = parseImportDetailed(block, { nowTs: FIXED_NOW });
  assert.equal(bRes.format, 'block');
  assert.equal(bRes.records.length, 1);
  assert.equal(bRes.records[0].body, 'İlk satır\nİkinci satır');

  const csv = 'date,app,title,body\n2026-12-28T12:00:00Z,com.google.gmail,Ekip,"Merhaba, dünya"';
  const cRes = parseImportDetailed(csv, { nowTs: FIXED_NOW });
  assert.equal(cRes.format, 'csv');
  assert.equal(cRes.records.length, 1);
  assert.equal(cRes.records[0].body, 'Merhaba, dünya');
});

test('decodeBase64Utf8 repairs Shortcuts per-line Base64 output', () => {
  const l1 = '{"app":"net.whatsapp.WhatsApp","title":"Ali","body":"Merhaba"}';
  const l2 = '{"app":"ph.telegra.Telegraph","title":"Veli","body":"Görüşürüz çğıöşü"}';
  const perLineB64 = `${Buffer.from(l1).toString('base64')}\n${Buffer.from(l2).toString('base64')}`;
  const decoded = decodeBase64Utf8(perLineB64);
  const parsed = parseImportDetailed(decoded, { nowTs: FIXED_NOW });
  assert.equal(parsed.records.length, 2);
  assert.equal(parsed.records[1].body, 'Görüşürüz çğıöşü');
});

test('decodeImportHash supports #import-gz= round-trip and #import-text=', async () => {
  const text = '{"app":"net.whatsapp.WhatsApp","title":"Test","body":"Türkçe içerik ğüşiöç"}';
  const gz = await encodeGzipBase64Url(text);
  const roundtrip = await decodeImportHash(`#import-gz=${gz}`);
  assert.equal(roundtrip, text);

  const plainHash = `#import-text=${encodeURIComponent(text)}`;
  assert.equal(await decodeImportHash(plainHash), text);
});
