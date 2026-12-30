import test from 'node:test';
import assert from 'node:assert/strict';
import { computeArchiveStats, findCleanupCandidates } from '../js/stats.js';
import { resolveMergedChatKey, startOfLocalDay } from '../js/utils.js';

test('computeArchiveStats aggregates 7-day buckets, hourly counts, peak hour and quick badges', () => {
  const baseDay = startOfLocalDay(new Date(2026, 11, 30, 12, 0, 0).getTime());
  const now = baseDay + 14 * 3600000;

  const records = [
    {
      id: '1',
      ts: baseDay + 9 * 3600000,
      tsMissing: false,
      unread: true,
      starred: true,
      _otp: '123456',
      _media: null,
      _hasLink: false
    },
    {
      id: '2',
      ts: baseDay + 9 * 3600000 + 300000,
      tsMissing: false,
      unread: false,
      starred: false,
      _otp: '',
      _media: { kind: 'photo' },
      _hasLink: true
    },
    {
      id: '3',
      ts: startOfLocalDay(baseDay - 2 * 86400000 + 43200000) + 18 * 3600000,
      tsMissing: false,
      unread: true,
      starred: false,
      _otp: '',
      _media: null,
      _hasLink: false
    },
    {
      id: '4',
      ts: baseDay - 10 * 86400000,
      tsMissing: false,
      unread: false,
      starred: true,
      _otp: '',
      _media: null,
      _hasLink: true
    },
    {
      id: '5',
      ts: baseDay + 21 * 3600000,
      tsMissing: true,
      unread: false,
      starred: false,
      _otp: '',
      _media: { kind: 'sticker' },
      _hasLink: false
    }
  ];

  const stats = computeArchiveStats(records, now);
  assert.equal(stats.total, 5);
  assert.equal(stats.timedCount, 4);
  assert.equal(stats.unread, 2);
  assert.equal(stats.starred, 2);
  assert.equal(stats.otp, 1);
  assert.equal(stats.media, 2);
  assert.equal(stats.links, 2);

  assert.equal(stats.daily.length, 7);
  assert.equal(stats.daily[6].isToday, true);
  assert.equal(stats.daily[6].label, 'Bugün');
  assert.equal(stats.daily[6].count, 2);
  assert.equal(stats.daily[4].count, 1);
  assert.equal(stats.maxDaily, 2);

  assert.equal(stats.hourly[9], 2);
  assert.equal(stats.hourly[18], 1);
  assert.equal(stats.hourly[21], 0); // tsMissing ignored in time charts
  assert.equal(stats.maxHourly, 2);
  assert.equal(stats.peakHour, 9);
});

test('computeArchiveStats handles empty archive safely', () => {
  const stats = computeArchiveStats([], Date.now());
  assert.equal(stats.total, 0);
  assert.equal(stats.timedCount, 0);
  assert.equal(stats.daily.length, 7);
  assert.equal(stats.maxDaily, 0);
  assert.equal(stats.maxHourly, 0);
  assert.equal(stats.peakHour, -1);
});

test('findCleanupCandidates identifies summary noise and empty records while preserving real messages', () => {
  const records = [
    { id: 'ok-1', title: 'Ahmet', subtitle: '', body: 'Selam, nasılsın?', _isSummary: false },
    { id: 'sum-1', title: 'WhatsApp', subtitle: '', body: '5 sohbetten yeni mesajlar', _isSummary: true },
    { id: 'emp-1', title: '   ', subtitle: '\u200B', body: '', _isSummary: false },
    { id: 'ok-2', title: '', subtitle: '', body: 'Tek başına gövde metni', _isSummary: false }
  ];

  const res = findCleanupCandidates(records);
  assert.deepEqual(res.ids, ['sum-1', 'emp-1']);
  assert.equal(res.summaryCount, 1);
  assert.equal(res.emptyCount, 1);
});

test('resolveMergedChatKey resolves direct merges, chains and terminates safely on cycles', () => {
  assert.equal(resolveMergedChatKey('a', {}), 'a');
  assert.equal(resolveMergedChatKey('a', { a: 'b' }), 'b');
  assert.equal(resolveMergedChatKey('a', { a: 'b', b: 'c' }), 'c');
  assert.equal(resolveMergedChatKey('c', { a: 'b', b: 'c' }), 'c');
  assert.equal(resolveMergedChatKey('a', { a: 'b', b: 'a' }), 'b');
  assert.equal(resolveMergedChatKey('a', { a: 'a' }), 'a');
  assert.equal(resolveMergedChatKey('', { a: 'b' }), '');
  assert.equal(resolveMergedChatKey('a', null), 'a');

  // Derin zincir (12+ adım) sonsuz döngüye girmez
  const deep = {};
  for (let i = 0; i < 20; i++) deep[`k${i}`] = `k${i + 1}`;
  assert.equal(resolveMergedChatKey('k0', deep), 'k12');
});
