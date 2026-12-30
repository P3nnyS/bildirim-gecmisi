/* Bildirim Geçmişi v0.4.0 — Ana uygulama orkestratörü (ES Module) */

import {
  APP_VERSION,
  PAGE_SIZE,
  CHAT_PAGE_SIZE,
  SEARCH_DEBOUNCE_MS,
  PIN_PBKDF2_ITERATIONS,
  PIN_MAX_ATTEMPTS,
  PIN_LOCKOUT_BASE_SEC,
  PIN_LOCKOUT_MAX_SEC
} from './config.js';
import {
  trFold,
  isDuplicateSenderBody,
  getAppMeta,
  getSenderColor,
  isSummaryNoise,
  detectMediaInfo,
  extractOtpCode,
  hasHttpUrl,
  getChatDescriptor,
  resolveMergedChatKey,
  startOfLocalDay,
  endOfLocalDay,
  formatTime,
  formatFullDateTime,
  formatDayLabel,
  formatRelativeShort,
  formatBytes,
  safeCsvCell,
  getLocalIsoDate
} from './utils.js';
import {
  computeArchiveStats,
  findCleanupCandidates,
  renderWeeklyBarChartSvg,
  renderHourlyChartSvg
} from './stats.js';
import { parseImportDetailed, objectToRecord, decodeImportHash } from './parser.js';
import {
  isCryptoAvailable,
  generateSaltHex,
  hashPinLegacy,
  deriveAesKeyFromPin,
  createPinCheckToken,
  verifyPinCheckToken
} from './crypto.js';
import {
  openDb,
  dbGetAllNotifs,
  dbPutNotifs,
  dbReencryptAll,
  dbDeleteNotifs,
  dbClearNotifs,
  dbGetMeta,
  dbSetMeta,
  requestPersistentStorage
} from './db.js';
import { buildDemoRecords } from './demo.js';
import { registerServiceWorker, checkForAppUpdate, applyAppUpdate } from './sw-client.js';
import {
  createSvgGlyph,
  appendHighlightedText,
  buildMatchSnippet,
  appendTextWithSafeLinks,
  createBadge,
  createChatAvatar,
  createMediaCardElement,
  formatPreviewBody,
  attachEdgeSwipeBack,
  createSwipeableRow,
  closeAnyOpenSwipe,
  shareOrDownloadFile
} from './ui.js';

// --- Durum ---

const state = {
  db: null,
  records: [],
  idSet: new Set(),
  aliases: {},
  chatAliases: {},
  chatMerges: {},
  blockedApps: [],
  pinnedChats: [],
  hideSummary: true,
  retentionDays: 0,
  theme: 'dark',
  shortcutName: '',
  syncMode: 'file', // 'file' | 'shortcut-url' | 'shortcut-clipboard'
  lastSyncAt: 0,
  storagePersisted: null, // true | false | null
  isScriptableBridge: Boolean(window.bgIsScriptableBridge),

  // Güvenlik / PIN / AES-GCM
  pinMeta: null, // { version: 2, salt, checkToken, iterations }
  pinSalt: '',   // v0.3.x legacy
  pinHash: '',   // v0.3.x legacy
  cryptoKey: null,
  locked: false,
  autoLockSec: 60, // 0=hemen, 60=1dk, 300=5dk, -1=kapalı
  hiddenAt: 0,
  pinFailCount: 0,
  pinLockUntil: 0,
  pinMode: 'unlock', // 'unlock' | 'setup' | 'disable' | 'change-verify' | 'change-new'
  pinBuffer: '',
  pendingPinKey: null,
  pendingPinSalt: '',
  pendingImports: [],

  // Navigasyon & filtre
  activeTab: 'chats',
  activeChatKey: '',
  chatSearchOpen: false,
  chatSearchQuery: '',
  chatDisplayLimit: CHAT_PAGE_SIZE,
  searchQuery: '',
  catFilter: 'all',
  appFilter: '',
  datePanelOpen: false,
  datePreset: 'all', // 'all' | 'today' | '7d' | '30d' | 'custom'
  dateFrom: '',
  dateTo: '',
  displayLimit: PAGE_SIZE,
  chatsLimit: PAGE_SIZE,

  // Seçimler & güncelleme
  selectedRecord: null,
  aliasTargetAppId: '',
  waitingSw: null,
  updateDismissed: false
};

let toastTimer = null;
let searchTimer = null;
let lockoutTimer = null;
const el = {};

function isPinEnabled() {
  return Boolean(state.pinMeta || state.pinHash);
}

function cacheElements() {
  const ids = [
    'appShell', 'privacyShield', 'metaThemeColor', 'appMain', 'pageTitle', 'pageSubtitle',
    'updateBanner', 'updateBannerText', 'btnApplyUpdate', 'btnDismissUpdate',
    'btnChatBack', 'headerChatAvatar', 'headerActions', 'chatHeaderActions',
    'btnLockNow', 'btnQuickImport', 'updateBtnLabel', 'btnOpenUpdateMenu',
    'searchWrap', 'filterBar', 'searchInput', 'btnClearSearch', 'filterChips', 'activeAppChip',
    'btnDateFilterChip', 'dateFilterPanel', 'dateFromInput', 'dateToInput', 'btnClearDateFilter',
    'fileInput', 'tabBar', 'btnFabMarkRead', 'btnFabScrollBottom',
    'unreadTabDotChats', 'unreadTabDotTimeline',
    'viewChats', 'viewChatDetail', 'viewTimeline', 'viewApps', 'viewSetup',
    'chatsFilterBanner', 'chatsFilterBannerText', 'chatsList', 'chatsLoadMoreWrap', 'btnChatsLoadMore',
    'emptyChats', 'emptyChatsTitle', 'emptyChatsDesc',
    'chatMessagesContainer',
    'activeFilterBanner', 'filterBannerText', 'timelineContainer', 'loadMoreWrap', 'btnLoadMore',
    'emptyTimeline',
    'appsSummary', 'appsList', 'emptyApps',
    'lastSyncText', 'syncModeSelect', 'shortcutNameInput', 'shortcutFieldWrap',
    'toggleHideSummary', 'blockedCountSub', 'appVersionSub',
    'pinSettingTitle', 'pinSettingSub', 'btnChangePin', 'autoLockSelect',
    'statTotal', 'statChats', 'statSize', 'statTopApps', 'statQuickChips',
    'weeklyChartWrap', 'hourlyChartWrap', 'peakHourNote', 'cleanupSub', 'storagePersistNote', 'retentionSelect',
    'mergedChatsSummary', 'mergedChatsSub', 'btnClearAllMerges',
    'swStatus', 'importUrlTemplate', 'toast',
    'updateBackdrop', 'btnRunShortcutSync', 'btnClipboardFromSheet',
    'detailBackdrop', 'detailBadge', 'detailAppName', 'detailTime',
    'detailTitle', 'detailSubtitle', 'detailMessage', 'detailOtpBar', 'detailOtpValue',
    'detailBundleId', 'btnStarNotif',
    'chatOptionsBackdrop', 'chatOptionsTitle', 'btnChatPinToggle',
    'chatRenameBackdrop', 'chatRenameInput', 'chatRenameOriginal',
    'chatMergeBackdrop', 'chatMergeList',
    'pasteBackdrop', 'pasteTextarea',
    'aliasBackdrop', 'aliasBundleCode', 'aliasInput',
    'blockedBackdrop', 'blockedAppsList',
    'pinOverlay', 'pinHeading', 'pinSub', 'pinDots', 'pinError', 'btnPinResetArchive'
  ];
  ids.forEach((id) => { el[id] = document.getElementById(id); });
}

// --- Kayıt Zenginleştirme ---

function enrichRecord(rec) {
  const chat = getChatDescriptor(rec, state.aliases);
  const rawChatKey = chat.chatKey;
  const resolvedKey = resolveMergedChatKey(rawChatKey, state.chatMerges);
  const customTitle = state.chatAliases[resolvedKey] || '';
  rec.appId = chat.meta.appId;
  rec._rawChatKey = rawChatKey;
  rec._chatKey = resolvedKey;
  rec._defaultChatTitle = chat.chatTitle;
  rec._chatTitle = customTitle || chat.chatTitle;
  rec._isGroup = chat.isGroup;
  rec._sender = chat.sender;
  rec._otp = extractOtpCode(rec.body, rec.title);
  rec._hasLink = hasHttpUrl(`${rec.title} ${rec.body}`);
  rec._media = detectMediaInfo(rec.body);
  rec._isSummary = isSummaryNoise(rec);
  rec._search = trFold(`${chat.meta.name} ${rec._chatTitle} ${chat.chatTitle} ${rec.appId} ${rec.title} ${rec.subtitle} ${rec.body}`);
  return rec;
}

function stripInternal(rec) {
  return {
    id: rec.id,
    appId: rec.appId,
    appName: rec.appName || '',
    title: rec.title || '',
    subtitle: rec.subtitle || '',
    body: rec.body || '',
    ts: rec.ts,
    tsMissing: Boolean(rec.tsMissing),
    demo: Boolean(rec.demo),
    unread: Boolean(rec.unread),
    starred: Boolean(rec.starred)
  };
}

function sortRecords() {
  state.records.sort((a, b) => b.ts - a.ts);
}

function isBlocked(appId) {
  const canonical = getAppMeta(appId, '', state.aliases).appId;
  return state.blockedApps.includes(canonical);
}

function getVisibleBaseRecords() {
  return state.records.filter((r) => {
    if (state.hideSummary && r._isSummary) return false;
    if (isBlocked(r.appId)) return false;
    return true;
  });
}

function getActiveDateBounds() {
  const now = Date.now();
  if (state.datePreset === 'today') {
    return { from: startOfLocalDay(now), to: endOfLocalDay(now) };
  }
  if (state.datePreset === '7d') {
    return { from: startOfLocalDay(now - 6 * 86400000), to: endOfLocalDay(now) };
  }
  if (state.datePreset === '30d') {
    return { from: startOfLocalDay(now - 29 * 86400000), to: endOfLocalDay(now) };
  }
  if (state.datePreset === 'custom') {
    let from = -Infinity;
    let to = Infinity;
    if (state.dateFrom) {
      const [y, m, d] = state.dateFrom.split('-').map(Number);
      if (y && m && d) from = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
    }
    if (state.dateTo) {
      const [y, m, d] = state.dateTo.split('-').map(Number);
      if (y && m && d) to = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
    }
    return { from, to };
  }
  return { from: -Infinity, to: Infinity };
}

function matchesCategoryAndSearch(rec, q) {
  if (state.appFilter && rec.appId !== state.appFilter) return false;
  if (state.catFilter === 'unread' && !rec.unread) return false;
  if (state.catFilter === 'starred' && !rec.starred) return false;
  if (state.catFilter === 'otp' && !rec._otp) return false;
  if (state.catFilter === 'links' && !rec._hasLink) return false;
  if (state.catFilter === 'media' && !rec._media) return false;

  const { from, to } = getActiveDateBounds();
  if (rec.ts < from || rec.ts > to) return false;

  if (q && !rec._search.includes(q)) return false;
  return true;
}

async function addRecords(incoming, { silent = false, fromSync = false, skippedLines = 0 } = {}) {
  if (state.locked) {
    return { added: 0, dupes: 0, skippedLines, locked: true };
  }
  const uniqueNew = [];
  let dupes = 0;

  for (const raw of incoming) {
    if (!raw || !raw.id) continue;
    if (state.idSet.has(raw.id)) { dupes++; continue; }
    const clean = stripInternal(raw);
    clean.appId = getAppMeta(clean.appId, clean.appName, state.aliases).appId;
    state.idSet.add(clean.id);
    uniqueNew.push(clean);
  }

  if (uniqueNew.length > 0) {
    await dbPutNotifs(state.db, uniqueNew, state.cryptoKey);
    for (const r of uniqueNew) state.records.push(enrichRecord(r));
    sortRecords();
    await applyRetention(true);
  }

  if (fromSync) {
    state.lastSyncAt = Date.now();
    await dbSetMeta(state.db, 'lastSyncAt', state.lastSyncAt);
  }

  render();

  if (!silent) {
    const skippedPart = skippedLines > 0 ? ` (${skippedLines} bozuk satır atlandı)` : '';
    if (incoming.length === 0) {
      showToast(skippedLines > 0 ? `Geçerli kayıt yok (${skippedLines} bozuk satır atlandı).` : 'Geçerli bildirim kaydı bulunamadı.');
    } else if (uniqueNew.length === 0) {
      showToast(`Güncel — yeni kayıt yok (${dupes} mevcut)${skippedPart}.`);
    } else if (dupes > 0) {
      showToast(`${uniqueNew.length} yeni eklendi (${dupes} tekrar)${skippedPart}.`);
    } else {
      showToast(`${uniqueNew.length} yeni bildirim eklendi${skippedPart}.`);
    }
  }
  return { added: uniqueNew.length, dupes, skippedLines };
}

async function applyRetention(skipRender = false) {
  if (state.locked || !state.retentionDays || state.retentionDays <= 0) return 0;
  const cutoff = Date.now() - state.retentionDays * 86400000;
  const toDelete = [];
  const kept = [];
  for (const rec of state.records) {
    if (!rec.demo && !rec.tsMissing && rec.ts < cutoff) {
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

// --- Sohbetler Hesabı ---

function buildChatsFromRecords(records) {
  const map = new Map();
  for (const rec of records) {
    let chat = map.get(rec._chatKey);
    const isNative = rec._rawChatKey === rec._chatKey;
    if (!chat) {
      chat = {
        chatKey: rec._chatKey,
        chatTitle: rec._chatTitle,
        isGroup: rec._isGroup,
        appId: rec.appId,
        meta: getAppMeta(rec.appId, rec.appName, state.aliases),
        messages: [],
        unreadCount: 0,
        hasStar: false,
        pinned: state.pinnedChats.includes(rec._chatKey),
        last: rec,
        _hasNative: isNative
      };
      map.set(rec._chatKey, chat);
    } else if (isNative && !chat._hasNative) {
      chat.chatTitle = rec._chatTitle;
      chat.isGroup = rec._isGroup;
      chat.appId = rec.appId;
      chat.meta = getAppMeta(rec.appId, rec.appName, state.aliases);
      chat._hasNative = true;
    }
    chat.messages.push(rec);
    if (rec.unread) chat.unreadCount++;
    if (rec.starred) chat.hasStar = true;
    if (rec.ts > chat.last.ts) chat.last = rec;
  }
  const chats = Array.from(map.values());
  chats.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.last.ts - a.last.ts;
  });
  return chats;
}

// --- Satır Aksiyon Yardımcıları ---

async function toggleChatRead(chatKey) {
  const msgs = state.records.filter((r) => r._chatKey === chatKey);
  const hasUnread = msgs.some((r) => r.unread);
  const nextUnread = !hasUnread;
  const changed = [];
  for (const r of msgs) {
    if (r.unread !== nextUnread) {
      r.unread = nextUnread;
      changed.push(stripInternal(r));
    }
  }
  if (changed.length > 0) {
    await dbPutNotifs(state.db, changed, state.cryptoKey);
    render();
    showToast(nextUnread ? 'Sohbet okunmadı işaretlendi.' : 'Sohbet okundu işaretlendi.');
  }
}

async function deleteChatByKey(chatKey) {
  const ids = state.records.filter((r) => r._chatKey === chatKey).map((r) => r.id);
  if (!ids.length) return false;
  if (!window.confirm(`Bu sohbetteki ${ids.length} mesaj kalıcı olarak silinsin mi?`)) return false;
  await dbDeleteNotifs(state.db, ids);
  ids.forEach((id) => state.idSet.delete(id));
  state.records = state.records.filter((r) => r._chatKey !== chatKey);
  state.pinnedChats = state.pinnedChats.filter((x) => x !== chatKey);
  await dbSetMeta(state.db, 'pinnedChats', state.pinnedChats);
  showToast(`${ids.length} mesaj silindi.`);
  return true;
}

async function toggleRecordStar(rec) {
  rec.starred = !rec.starred;
  await dbPutNotifs(state.db, [stripInternal(rec)], state.cryptoKey);
  if (state.selectedRecord && state.selectedRecord.id === rec.id) {
    el.btnStarNotif.textContent = rec.starred ? 'Yıldızı Kaldır' : 'Yıldızla';
  }
  render();
  showToast(rec.starred ? 'Yıldızlandı.' : 'Yıldız kaldırıldı.');
}

async function deleteSingleRecord(rec) {
  await dbDeleteNotifs(state.db, [rec.id]);
  state.idSet.delete(rec.id);
  state.records = state.records.filter((r) => r.id !== rec.id);
  if (state.selectedRecord && state.selectedRecord.id === rec.id) closeDetail();
  render();
  showToast('Kayıt silindi.');
}

// --- Tarih Filtre UI ---

function updateDateFilterUi() {
  const labels = {
    all: 'Tarih ▾',
    today: 'Bugün ▾',
    '7d': 'Son 7 gün ▾',
    '30d': 'Son 30 gün ▾',
    custom: 'Özel tarih ▾'
  };
  let label = labels[state.datePreset] || 'Tarih ▾';
  if (state.datePreset === 'custom' && (state.dateFrom || state.dateTo)) {
    const f = state.dateFrom ? state.dateFrom.slice(5).replace('-', '.') : '…';
    const t = state.dateTo ? state.dateTo.slice(5).replace('-', '.') : '…';
    label = `${f}–${t} ▾`;
  }
  el.btnDateFilterChip.textContent = label;
  el.btnDateFilterChip.classList.toggle('active', state.datePreset !== 'all');
  el.dateFilterPanel.classList.toggle('hidden', !state.datePanelOpen || Boolean(state.activeChatKey) || state.activeTab === 'apps' || state.activeTab === 'setup');
  el.dateFilterPanel.querySelectorAll('[data-date-preset]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.datePreset === state.datePreset);
  });
  el.dateFromInput.value = state.dateFrom;
  el.dateToInput.value = state.dateTo;
}

// --- Render ---

function renderChats() {
  closeAnyOpenSwipe();
  const list = el.chatsList;
  list.textContent = '';

  const q = trFold(state.searchQuery);
  const filteredRecords = getVisibleBaseRecords().filter((r) => matchesCategoryAndSearch(r, q));
  const chats = buildChatsFromRecords(filteredRecords);

  if (state.appFilter) {
    const meta = getAppMeta(state.appFilter, '', state.aliases);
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
      el.emptyChatsDesc.textContent = 'Üstteki Güncelle butonuna dokunup kayıtlarını ekle; tüm grup ve birebir mesajların sohbet sohbet toplanır.';
    } else {
      el.emptyChatsTitle.textContent = 'Eşleşen sohbet yok';
      el.emptyChatsDesc.textContent = 'Arama kelimesini, tarih aralığını veya kategori filtresini değiştirebilirsin.';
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
    const titleWrap = document.createElement('span');
    titleWrap.className = 'chat-row-title';
    const titleTxt = document.createElement('span');
    titleTxt.className = 'chat-row-title-text';
    appendHighlightedText(titleTxt, chat.chatTitle, state.searchQuery);
    titleWrap.appendChild(titleTxt);
    if (chat.pinned) {
      const pinEl = document.createElement('span');
      pinEl.className = 'pin-mark';
      const pinSvg = createSvgGlyph('pinSmall', 12);
      if (pinSvg) pinEl.appendChild(pinSvg);
      titleWrap.appendChild(pinEl);
    }

    const timeEl = document.createElement('span');
    timeEl.className = chat.unreadCount > 0 ? 'chat-row-time has-unread' : 'chat-row-time';
    timeEl.textContent = chat.last.tsMissing ? 'Tarihsiz' : formatRelativeShort(chat.last.ts);
    top.append(titleWrap, timeEl);

    const bottom = document.createElement('div');
    bottom.className = 'chat-row-bottom';
    const preview = document.createElement('span');
    preview.className = 'chat-row-preview';
    const suppressSender = isDuplicateSenderBody(chat.last._sender, chat.last.body);
    if (chat.last._sender && !suppressSender) {
      const sStrong = document.createElement('strong');
      appendHighlightedText(sStrong, `${chat.last._sender}: `, state.searchQuery);
      preview.appendChild(sStrong);
    }
    const previewRaw = formatPreviewBody(chat.last);
    appendHighlightedText(preview, buildMatchSnippet(previewRaw, state.searchQuery), state.searchQuery);

    const badges = document.createElement('span');
    badges.className = 'chat-row-badges';
    if (chat.hasStar) {
      const star = document.createElement('span');
      star.className = 'star-mark';
      star.textContent = '★';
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

    const swipeable = createSwipeableRow(row, [
      {
        label: chat.unreadCount > 0 ? 'Okundu' : 'Okunmadı',
        shortLabel: chat.unreadCount > 0 ? 'Oku' : 'Yeni',
        icon: 'check',
        tone: 'act-green',
        onClick: () => toggleChatRead(chat.chatKey)
      },
      {
        label: chat.pinned ? 'Sabiti kaldır' : 'Sabitle',
        shortLabel: chat.pinned ? 'Kaldır' : 'Sabitle',
        icon: 'pinSmall',
        tone: 'act-blue',
        onClick: async () => {
          if (state.pinnedChats.includes(chat.chatKey)) {
            state.pinnedChats = state.pinnedChats.filter((x) => x !== chat.chatKey);
            showToast('Sabitleme kaldırıldı.');
          } else {
            state.pinnedChats.push(chat.chatKey);
            showToast('Sohbet üste sabitlendi.');
          }
          await dbSetMeta(state.db, 'pinnedChats', state.pinnedChats);
          renderChats();
        }
      },
      {
        label: 'Sil',
        shortLabel: 'Sil',
        icon: 'trash',
        tone: 'act-danger',
        onClick: async () => {
          const ok = await deleteChatByKey(chat.chatKey);
          if (ok) render();
        }
      }
    ]);
    frag.appendChild(swipeable);
  }

  list.appendChild(frag);
  el.chatsLoadMoreWrap.classList.toggle('hidden', chats.length <= state.chatsLimit);
  el.btnChatsLoadMore.textContent = `Daha fazla sohbet (${chats.length - state.chatsLimit} kaldı)`;
}

function renderChatDetail({ preserveScroll = false } = {}) {
  const container = el.chatMessagesContainer;
  const prevScrollHeight = preserveScroll ? el.appMain.scrollHeight : 0;
  const prevScrollTop = preserveScroll ? el.appMain.scrollTop : 0;
  container.textContent = '';

  const q = trFold(state.chatSearchQuery);
  const allMsgs = state.records
    .filter((r) => r._chatKey === state.activeChatKey && !(state.hideSummary && r._isSummary))
    .filter((r) => !q || r._search.includes(q))
    .slice()
    .sort((a, b) => a.ts - b.ts);

  if (allMsgs.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    const p = document.createElement('p');
    p.className = 'empty-desc';
    p.textContent = q ? 'Bu sohbette aramayla eşleşen mesaj yok.' : 'Bu sohbette mesaj kalmadı.';
    empty.appendChild(p);
    container.appendChild(empty);
    return;
  }

  // Büyük sohbetlerde yalnızca en yeni N mesaj gösterilir; üstteki düğme ile eski mesajlar yüklenir
  const hiddenOlderCount = Math.max(0, allMsgs.length - state.chatDisplayLimit);
  const msgs = hiddenOlderCount > 0 ? allMsgs.slice(hiddenOlderCount) : allMsgs;

  const frag = document.createDocumentFragment();
  if (hiddenOlderCount > 0) {
    const loadOlderWrap = document.createElement('div');
    loadOlderWrap.className = 'load-older-wrap';
    const loadOlderBtn = document.createElement('button');
    loadOlderBtn.type = 'button';
    loadOlderBtn.className = 'load-older-btn';
    loadOlderBtn.textContent = `Daha eski mesajları yükle (${hiddenOlderCount} kaldı)`;
    loadOlderBtn.addEventListener('click', () => {
      state.chatDisplayLimit += CHAT_PAGE_SIZE;
      renderChatDetail({ preserveScroll: true });
    });
    loadOlderWrap.appendChild(loadOlderBtn);
    frag.appendChild(loadOlderWrap);
  }

  let lastDay = -1;
  let prevRec = null;

  for (const rec of msgs) {
    const dayTs = startOfLocalDay(rec.ts);
    if (dayTs !== lastDay) {
      const sep = document.createElement('div');
      sep.className = 'chat-day-sep';
      sep.textContent = rec.tsMissing ? 'Tarihi belirtilmemiş' : formatDayLabel(dayTs);
      frag.appendChild(sep);
      lastDay = dayTs;
      prevRec = null;
    }

    const sameSenderTight = Boolean(
      prevRec &&
      trFold(prevRec._sender) === trFold(rec._sender) &&
      Math.abs(rec.ts - prevRec.ts) < 90000
    );

    const bubble = document.createElement('div');
    const classes = ['msg-bubble'];
    if (sameSenderTight) classes.push('grouped-tight');
    if (rec.starred) classes.push('starred');
    bubble.className = classes.join(' ');
    bubble.setAttribute('role', 'button');
    bubble.tabIndex = 0;
    bubble.addEventListener('click', () => openDetail(rec));
    bubble.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openDetail(rec); }
    });

    const suppressSender = isDuplicateSenderBody(rec._sender, rec.body);
    if (rec._sender && !suppressSender && !sameSenderTight) {
      const sender = document.createElement('div');
      sender.className = 'msg-sender';
      sender.style.color = getSenderColor(rec._sender);
      appendHighlightedText(sender, rec._sender, state.chatSearchQuery);
      bubble.appendChild(sender);
    }

    if (rec._media) {
      bubble.appendChild(createMediaCardElement(rec._media));
    } else {
      const textEl = document.createElement('div');
      textEl.className = 'msg-text';
      appendTextWithSafeLinks(textEl, rec.body || rec.title || '(Boş bildirim)', state.chatSearchQuery);
      bubble.appendChild(textEl);
    }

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
    t.textContent = rec.tsMissing ? '—' : formatTime(rec.ts);
    footer.appendChild(t);
    bubble.appendChild(footer);

    frag.appendChild(bubble);
    prevRec = rec;
  }

  container.appendChild(frag);
  if (preserveScroll) {
    requestAnimationFrame(() => {
      el.appMain.scrollTop = el.appMain.scrollHeight - prevScrollHeight + prevScrollTop;
      updateScrollBottomFab();
    });
  } else {
    updateScrollBottomFab();
  }
}

function renderTimeline() {
  closeAnyOpenSwipe();
  const container = el.timelineContainer;
  container.textContent = '';

  const q = trFold(state.searchQuery);
  const filtered = getVisibleBaseRecords().filter((r) => matchesCategoryAndSearch(r, q));

  if (state.appFilter) {
    const meta = getAppMeta(state.appFilter, '', state.aliases);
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
    const dayTs = rec.tsMissing ? -999999 : startOfLocalDay(rec.ts);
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
    hLabel.textContent = group.dayTs === -999999 ? 'Tarihi belirtilmemiş' : formatDayLabel(group.dayTs);
    const hCount = document.createElement('span');
    hCount.className = 'day-count';
    hCount.textContent = String(group.items.length);
    heading.append(hLabel, hCount);

    const list = document.createElement('div');
    list.className = 'day-list';

    for (const rec of group.items) {
      const meta = getAppMeta(rec.appId, rec.appName, state.aliases);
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
      appendHighlightedText(appSpan, meta.name, state.searchQuery);
      if (rec.demo) {
        const tag = document.createElement('span');
        tag.className = 'demo-tag';
        tag.textContent = 'Örnek';
        appSpan.appendChild(tag);
      }
      const timeSpan = document.createElement('span');
      timeSpan.className = 'notif-time';
      timeSpan.textContent = (rec.starred ? '★ ' : '') + (rec.tsMissing ? 'Tarihsiz' : formatTime(rec.ts));
      top.append(appSpan, timeSpan);
      content.appendChild(top);

      if (rec.title) {
        const titleEl = document.createElement('div');
        titleEl.className = 'notif-title';
        appendHighlightedText(titleEl, rec.title, state.searchQuery);
        content.appendChild(titleEl);
      }
      if (rec.subtitle) {
        const subEl = document.createElement('div');
        subEl.className = 'notif-subtitle';
        appendHighlightedText(subEl, rec.subtitle, state.searchQuery);
        content.appendChild(subEl);
      }
      if (rec.body) {
        const bodyEl = document.createElement('div');
        bodyEl.className = 'notif-body';
        appendHighlightedText(bodyEl, rec._media ? rec._media.label : rec.body, state.searchQuery);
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

      const swipeable = createSwipeableRow(row, [
        {
          label: rec.starred ? 'Yıldızı kaldır' : 'Yıldızla',
          shortLabel: rec.starred ? 'Bırak' : 'Yıldız',
          icon: 'star',
          tone: 'act-amber',
          onClick: () => toggleRecordStar(rec)
        },
        {
          label: 'Sil',
          shortLabel: 'Sil',
          icon: 'trash',
          tone: 'act-danger',
          onClick: () => deleteSingleRecord(rec)
        }
      ]);
      list.appendChild(swipeable);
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
    const meta = getAppMeta(rec.appId, rec.appName, state.aliases);
    let entry = byApp.get(meta.appId);
    if (!entry) {
      entry = { appId: meta.appId, meta, total: 0, today: 0, unread: 0, chats: new Set(), last: rec };
      byApp.set(meta.appId, entry);
    }
    entry.total++;
    entry.chats.add(rec._chatKey);
    if (!rec.tsMissing && rec.ts >= todayStart) entry.today++;
    if (rec.unread) entry.unread++;
    if (rec.ts > entry.last.ts) entry.last = rec;
  }

  let apps = Array.from(byApp.values());
  if (q) apps = apps.filter((a) => trFold(a.meta.name).includes(q) || trFold(a.appId).includes(q) || trFold(a.last.body).includes(q));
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
    row.addEventListener('click', () => { state.appFilter = app.appId; state.chatsLimit = PAGE_SIZE; switchTab('chats'); });

    const body = document.createElement('div');
    body.className = 'app-row-body';
    const top = document.createElement('div');
    top.className = 'app-row-top';
    const nameEl = document.createElement('span');
    nameEl.className = 'app-row-name';
    appendHighlightedText(nameEl, app.meta.name, state.searchQuery);
    const metaEl = document.createElement('span');
    metaEl.className = 'app-row-meta';
    metaEl.textContent = app.last.tsMissing ? 'Tarihsiz' : formatRelativeShort(app.last.ts);
    top.append(nameEl, metaEl);

    const preview = document.createElement('div');
    preview.className = 'app-row-preview';
    preview.textContent = `${app.chats.size} sohbet · ${formatPreviewBody(app.last)}`;
    body.append(top, preview);

    // Düzeltme: tekrar eden "toplam" etiketi yerine gerçek günlük sayı ve okunmamış varsa toplam
    const counts = document.createElement('div');
    counts.className = 'app-row-counts';
    const pill = document.createElement('span');
    pill.className = app.unread > 0 ? 'unread-pill' : 'count-pill';
    pill.textContent = app.unread > 0 ? String(app.unread) : String(app.total);
    counts.appendChild(pill);
    if (app.today > 0) {
      const todayEl = document.createElement('span');
      todayEl.className = 'today-sub';
      todayEl.textContent = `+${app.today} bugün`;
      counts.appendChild(todayEl);
    } else if (app.unread > 0) {
      const totalSub = document.createElement('span');
      totalSub.className = 'total-sub';
      totalSub.textContent = `${app.total} toplam`;
      counts.appendChild(totalSub);
    }

    row.append(createBadge(app.meta), body, counts);
    frag.appendChild(row);
  }
  list.appendChild(frag);
}

function renderStats() {
  const visible = getVisibleBaseRecords();
  const uniqueChats = new Set(visible.map((r) => r._chatKey)).size;
  let bytes = 0;
  for (const r of state.records) bytes += (r.id.length + r.appId.length + r.title.length + r.subtitle.length + r.body.length + 56) * 2;
  const counts = new Map();
  for (const r of visible) counts.set(r.appId, (counts.get(r.appId) || 0) + 1);

  const stats = computeArchiveStats(visible);
  const cleanup = findCleanupCandidates(state.records);

  el.statTotal.textContent = String(visible.length);
  el.statChats.textContent = String(uniqueChats);
  el.statSize.textContent = formatBytes(bytes);

  // Hızlı özet rozetleri
  el.statQuickChips.textContent = '';
  const quickItems = [
    { label: 'Okunmamış', val: stats.unread },
    { label: 'Yıldızlı', val: stats.starred },
    { label: 'OTP Kodu', val: stats.otp },
    { label: 'Medya', val: stats.media },
    { label: 'Link', val: stats.links }
  ];
  for (const item of quickItems) {
    const chip = document.createElement('span');
    chip.className = 'stat-pill';
    chip.textContent = `${item.label}: ${item.val}`;
    el.statQuickChips.appendChild(chip);
  }

  // Son 7 gün & saatlik yerel SVG grafikler
  el.weeklyChartWrap.textContent = '';
  el.weeklyChartWrap.appendChild(renderWeeklyBarChartSvg(stats.daily, stats.maxDaily));
  el.hourlyChartWrap.textContent = '';
  el.hourlyChartWrap.appendChild(renderHourlyChartSvg(stats.hourly, stats.maxHourly));
  el.peakHourNote.textContent = stats.peakHour >= 0
    ? `En yoğun saat: ${String(stats.peakHour).padStart(2, '0')}:00–${String((stats.peakHour + 1) % 24).padStart(2, '0')}:00 (${stats.maxHourly} bildirim)`
    : 'Saatlik yoğunluk için yeterli tarihli kayıt yok.';

  // Bakım & logs.txt ipucu
  const totalCleanup = cleanup.ids.length;
  el.cleanupSub.textContent = totalCleanup > 0
    ? `${cleanup.summaryCount} özet gürültüsü, ${cleanup.emptyCount} boş kayıt temizlenebilir`
    : 'Temizlenecek boş veya özet kayıt yok';

  const mergeCount = Object.keys(state.chatMerges).length;
  const aliasCount = Object.keys(state.chatAliases).length;
  el.mergedChatsSummary.classList.toggle('hidden', mergeCount === 0 && aliasCount === 0);
  el.mergedChatsSub.textContent = `${aliasCount} özel sohbet adı · ${mergeCount} birleştirilmiş sohbet`;

  el.retentionSelect.value = String(state.retentionDays);
  el.toggleHideSummary.checked = state.hideSummary;
  el.syncModeSelect.value = state.syncMode;
  el.shortcutNameInput.value = state.shortcutName || '';
  el.shortcutFieldWrap.classList.toggle('hidden', state.syncMode === 'file');
  el.autoLockSelect.value = String(state.autoLockSec);
  el.appVersionSub.textContent = `Mevcut sürüm: v${APP_VERSION}`;

  if (state.lastSyncAt) {
    const syncTimeStr = formatTime(state.lastSyncAt);
    const syncDayStr = startOfLocalDay(state.lastSyncAt) === startOfLocalDay(Date.now())
      ? `Bugün ${syncTimeStr}`
      : `${formatRelativeShort(state.lastSyncAt)} ${syncTimeStr}`;
    el.lastSyncText.textContent = `Son güncelleme: ${syncDayStr}`;
  } else {
    el.lastSyncText.textContent = 'Henüz dosya içe aktarılmadı';
  }

  if (state.storagePersisted === true) {
    el.storagePersistNote.textContent = 'Kalıcı depolama: Aktif (tarayıcı verileri otomatik silmez)';
    el.storagePersistNote.className = 'storage-note is-ok';
  } else if (state.storagePersisted === false) {
    el.storagePersistNote.textContent = 'Kalıcı depolama: Standart mod (düzenli JSON yedek alman önerilir)';
    el.storagePersistNote.className = 'storage-note';
  } else {
    el.storagePersistNote.textContent = 'Kalıcı depolama: Bu ortamda raporlanmıyor';
    el.storagePersistNote.className = 'storage-note';
  }

  el.blockedCountSub.textContent = state.blockedApps.length
    ? `${state.blockedApps.length} uygulama gizleniyor`
    : 'Hiçbir uygulama engellenmedi';

  const pinOn = isPinEnabled();
  const encryptedLabel = state.pinMeta ? 'AES-256-GCM şifreleme aktif' : (state.pinHash ? 'Eski SHA-256 (açılışta yükseltilir)' : 'Kapalı — yerel PBKDF2 + AES-256-GCM');
  el.pinSettingTitle.textContent = pinOn ? 'Uygulama kilidi açık (PIN)' : 'Uygulama kilidi (4 haneli PIN)';
  el.pinSettingSub.textContent = pinOn ? `Kapatmak için dokun · ${encryptedLabel}` : encryptedLabel;
  el.btnChangePin.classList.toggle('hidden', !pinOn);

  const topBox = el.statTopApps;
  topBox.textContent = '';
  const top = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
  if (top.length > 0) {
    const maxCount = top[0][1] || 1;
    for (const [appId, cnt] of top) {
      const meta = getAppMeta(appId, '', state.aliases);
      const item = document.createElement('div');
      item.className = 'mini-bar-item';
      const row = document.createElement('div');
      row.className = 'mini-bar-top';
      const nameS = document.createElement('span');
      nameS.textContent = meta.name;
      const numS = document.createElement('strong');
      numS.textContent = String(cnt);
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

  if (location.protocol.startsWith('http')) {
    el.importUrlTemplate.textContent = `${location.origin}${location.pathname}#import=[Base64]`;
  }
}

function renderUnreadIndicators() {
  const unreadTotal = getVisibleBaseRecords().reduce((acc, r) => acc + (r.unread ? 1 : 0), 0);
  el.unreadTabDotChats.classList.toggle('hidden', unreadTotal === 0);
  el.unreadTabDotTimeline.classList.toggle('hidden', unreadTotal === 0);
  const showFab = !state.locked && !state.activeChatKey && (state.activeTab === 'chats' || state.activeTab === 'timeline') && unreadTotal > 0;
  el.btnFabMarkRead.classList.toggle('hidden', !showFab);
}

function updateScrollBottomFab() {
  if (!state.activeChatKey) {
    el.btnFabScrollBottom.classList.add('hidden');
    return;
  }
  const distFromBottom = el.appMain.scrollHeight - el.appMain.scrollTop - el.appMain.clientHeight;
  el.btnFabScrollBottom.classList.toggle('hidden', distFromBottom < 180);
}

function renderHeader() {
  const inChat = Boolean(state.activeChatKey);
  el.btnChatBack.classList.toggle('hidden', !inChat);
  el.headerChatAvatar.classList.toggle('hidden', !inChat);
  el.headerActions.classList.toggle('hidden', inChat);
  el.chatHeaderActions.classList.toggle('hidden', !inChat);
  el.tabBar.classList.toggle('hidden', inChat);
  el.appMain.classList.toggle('in-chat', inChat);
  el.pageTitle.classList.toggle('chat-mode', inChat);
  el.btnLockNow.classList.toggle('hidden', !isPinEnabled() || inChat);

  const labelMap = {
    file: 'Güncelle',
    'shortcut-url': 'Güncelle',
    'shortcut-clipboard': 'Pano'
  };
  const ariaMap = {
    file: 'Dosyadan güncelle',
    'shortcut-url': 'Kestirme ile güncelle',
    'shortcut-clipboard': 'Panodan bildirimleri al'
  };
  if (state.isScriptableBridge) {
    el.updateBtnLabel.textContent = 'Güncelle';
    el.btnQuickImport.setAttribute('aria-label', 'Yerel logs.txt dosyasından canlı güncelle');
  } else {
    el.updateBtnLabel.textContent = labelMap[state.syncMode] || 'Güncelle';
    el.btnQuickImport.setAttribute('aria-label', ariaMap[state.syncMode] || 'Bildirimleri güncelle');
  }

  if (inChat) {
    const msgs = state.records.filter((r) => r._chatKey === state.activeChatKey && !(state.hideSummary && r._isSummary));
    const sample = msgs.find((r) => r._rawChatKey === state.activeChatKey) || msgs[0];
    const meta = sample ? getAppMeta(sample.appId, sample.appName, state.aliases) : { name: 'Sohbet', color: '#334155', initials: '?', icon: '', messaging: false };
    el.headerChatAvatar.textContent = '';
    if (sample) {
      el.headerChatAvatar.appendChild(createChatAvatar({
        chatTitle: sample._chatTitle,
        meta,
        isGroup: sample._isGroup
      }));
    }
    el.pageTitle.textContent = sample ? sample._chatTitle : 'Sohbet';
    el.pageSubtitle.textContent = `${meta.name} · ${msgs.length} mesaj`;
    el.searchWrap.classList.toggle('hidden', !state.chatSearchOpen);
    el.searchInput.placeholder = 'Bu sohbette ara…';
    el.filterBar.classList.add('hidden');
    el.dateFilterPanel.classList.add('hidden');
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
      : (state.isScriptableBridge ? 'Yerel köprü bağlı · logs.txt' : '%100 yerel · Cihaz içi arşiv');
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
    el.pageSubtitle.textContent = state.isScriptableBridge ? 'Yerel köprü · %100 cihaz içi' : 'Senkron, güvenlik ve rehber';
    el.searchWrap.classList.add('hidden');
    el.filterBar.classList.add('hidden');
  }
  updateDateFilterUi();
}

function render({ forceStats = false } = {}) {
  if (state.locked) return;
  renderHeader();
  if (state.activeChatKey) renderChatDetail();
  else if (state.activeTab === 'chats') renderChats();
  else if (state.activeTab === 'timeline') renderTimeline();
  else if (state.activeTab === 'apps') renderApps();

  if (forceStats || state.activeTab === 'setup') renderStats();
  renderUnreadIndicators();
  updateScrollBottomFab();
}

function switchTab(tab) {
  closeAnyOpenSwipe();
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
  el.appMain.scrollTop = 0;
}

async function openChat(chatKey) {
  closeAnyOpenSwipe();
  state.activeChatKey = chatKey;
  state.chatSearchOpen = false;
  state.chatSearchQuery = '';
  state.chatDisplayLimit = CHAT_PAGE_SIZE;
  el.searchInput.value = '';
  el.btnClearSearch.classList.add('hidden');

  const changed = [];
  for (const r of state.records) {
    if (r._chatKey === chatKey && r.unread) {
      r.unread = false;
      changed.push(stripInternal(r));
    }
  }
  if (changed.length > 0) await dbPutNotifs(state.db, changed, state.cryptoKey);

  el.viewChats.classList.remove('active');
  el.viewTimeline.classList.remove('active');
  el.viewApps.classList.remove('active');
  el.viewSetup.classList.remove('active');
  el.viewChatDetail.classList.add('active');
  render();
  requestAnimationFrame(() => {
    el.appMain.scrollTop = el.appMain.scrollHeight;
    updateScrollBottomFab();
  });
}

function closeChat() {
  switchTab(state.activeTab === 'setup' ? 'chats' : state.activeTab);
}

async function markAllRead() {
  const changed = [];
  for (const r of state.records) {
    if (r.unread) { r.unread = false; changed.push(stripInternal(r)); }
  }
  if (changed.length === 0) { showToast('Tüm bildirimler zaten okundu.'); return; }
  await dbPutNotifs(state.db, changed, state.cryptoKey);
  render();
  showToast(`${changed.length} bildirim okundu işaretlendi.`);
}

// --- Yeni Sürüm Bildirimi ---

function showUpdateBanner(message) {
  if (state.updateDismissed) return;
  el.btnApplyUpdate.classList.remove('hidden');
  el.updateBannerText.textContent = message;
  el.updateBanner.classList.remove('hidden');
}

function showImportNotice(message) {
  el.btnApplyUpdate.classList.add('hidden');
  el.updateBannerText.textContent = message;
  el.updateBanner.classList.remove('hidden');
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
  toastTimer = setTimeout(() => { el.toast.classList.add('hidden'); toastTimer = null; }, 3000);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(successMsg || 'Kopyalandı.');
  } catch (_) {
    showToast('Pano izni verilemedi.');
  }
}

// --- Güncelleme / Senkron Akışı ---

async function importFromClipboard() {
  if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
    showToast('Bu tarayıcı pano okuma iznini desteklemiyor; Yapıştır ekranını kullan.');
    el.pasteBackdrop.classList.remove('hidden');
    el.pasteTextarea.focus();
    return;
  }
  try {
    const clipText = await navigator.clipboard.readText();
    if (!clipText || !clipText.trim()) {
      showToast('Panoda aktarılacak metin yok.');
      return;
    }
    const parsed = parseImportDetailed(clipText);
    if (parsed.records.length === 0) {
      showToast('Panodaki metinden geçerli bildirim okunamadı.');
      return;
    }
    const res = await addRecords(parsed.records, { fromSync: true, skippedLines: parsed.skippedLines });
    if (res.added > 0 && state.activeTab === 'setup') switchTab('chats');
  } catch (_) {
    showToast('Pano okuma izni verilmedi — Yapıştır ekranını kullanabilirsin.');
    el.pasteBackdrop.classList.remove('hidden');
    el.pasteTextarea.focus();
  }
}

function runShortcutByName() {
  if (!state.shortcutName) {
    el.updateBackdrop.classList.remove('hidden');
    return;
  }
  window.location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(state.shortcutName)}`;
}

function triggerScriptableBridgeSync() {
  // Scriptable WebView shouldAllowRequest bu özel yönlendirmeyi yakalayıp sayfadan çıkmadan logs.txt okur
  window.location.href = 'bg-bridge://sync';
}

function handleQuickUpdateClick() {
  if (state.isScriptableBridge) {
    triggerScriptableBridgeSync();
    return;
  }
  if (state.syncMode === 'shortcut-clipboard') {
    importFromClipboard();
    return;
  }
  if (state.syncMode === 'shortcut-url') {
    runShortcutByName();
    return;
  }
  el.fileInput.click();
}

async function processDecodedImportText(decoded, sourceLabel = 'Kestirme', { silentIfEmpty = false } = {}) {
  if (!decoded || !String(decoded).trim()) {
    if (!silentIfEmpty) showToast(`${sourceLabel} şu an boş.`);
    return { ok: false, added: 0, dupes: 0, skippedLines: 0 };
  }
  const parsed = parseImportDetailed(decoded);
  if (parsed.records.length > 0) {
    const res = await addRecords(parsed.records, {
      fromSync: true,
      silent: true,
      skippedLines: parsed.skippedLines
    });
    if (state.activeTab === 'setup' && res.added > 0) switchTab('chats');
    const skipTxt = parsed.skippedLines > 0 ? ` · ${parsed.skippedLines} boş/bozuk satır atlandı` : '';
    if (res.added > 0) {
      showToast(`${res.added} yeni bildirim aktarıldı${skipTxt}.`);
    } else if (!silentIfEmpty) {
      showToast(`Güncel — yeni kayıt yok (${res.dupes} mevcut)${skipTxt}.`);
    }
    return { ok: true, ...res };
  }
  if (!silentIfEmpty) {
    showImportNotice(`0 kayıt okundu (${decoded.length} kr, ${parsed.skippedLines} satır atlandı).`);
  }
  return { ok: false, added: 0, dupes: 0, skippedLines: parsed.skippedLines };
}

async function flushPendingImports() {
  if (state.locked || state.pendingImports.length === 0) return;
  const queue = state.pendingImports.splice(0, state.pendingImports.length);
  for (const item of queue) {
    if (item.kind === 'raw') {
      await processDecodedImportText(item.payload, item.source || 'Köprü', { silentIfEmpty: Boolean(item.silentIfEmpty) });
    } else if (item.kind === 'hash') {
      try {
        const decoded = await decodeImportHash(item.payload);
        await processDecodedImportText(decoded, 'Kestirme');
      } catch (err) {
        showImportNotice(`İçe aktarma hatası: ${err && err.message ? err.message : 'Base64/Gzip'}`);
      }
    }
  }
}

async function checkUrlImport() {
  const h = window.location.hash || '';
  if (!h.startsWith('#import=') && !h.startsWith('#import-gz=') && !h.startsWith('#import-text=')) return;
  const rawLen = h.length;
  history.replaceState(null, '', location.pathname + location.search);

  if (state.locked) {
    state.pendingImports.push({ kind: 'hash', payload: h });
    showToast('Kilit açıldığında bekleyen bildirimler aktarılacak.');
    return;
  }

  try {
    const decoded = await decodeImportHash(h);
    if (!decoded) {
      showImportNotice(`Kestirme verisi boş (${rawLen} kr).`);
      return;
    }
    await processDecodedImportText(decoded, 'Kestirme');
  } catch (err) {
    showImportNotice(`İçe aktarma hatası: ${err && err.message ? err.message : 'Base64/Gzip'}`);
  }
}

// Scriptable köprüsü (bridge/scriptable-bridge.js) için canlı yerel içe aktarım kancaları
window.bgBridgeImport = async (rawText, opts = {}) => {
  const source = opts && opts.source ? String(opts.source) : 'logs.txt';
  const silentIfEmpty = Boolean(opts && opts.silentIfEmpty);
  if (state.locked) {
    state.pendingImports.push({ kind: 'raw', payload: String(rawText || ''), source, silentIfEmpty });
    return { ok: true, locked: true, queued: true };
  }
  return await processDecodedImportText(String(rawText || ''), source, { silentIfEmpty });
};

window.bgBridgeError = (message) => {
  if (message) showToast(String(message));
};

window.addEventListener('bg-bridge-ready', () => {
  state.isScriptableBridge = true;
  if (!state.locked) renderHeader();
});

// --- Detay / Alias / Engel / Dışa Aktarma ---

async function openDetail(rec) {
  state.selectedRecord = rec;
  if (rec.unread) {
    rec.unread = false;
    await dbPutNotifs(state.db, [stripInternal(rec)], state.cryptoKey);
    render();
  }
  const meta = getAppMeta(rec.appId, rec.appName, state.aliases);
  el.detailBadge.textContent = '';
  el.detailBadge.style.backgroundColor = meta.color;
  const g = meta.icon ? createSvgGlyph(meta.icon) : null;
  if (g) el.detailBadge.appendChild(g);
  else el.detailBadge.textContent = meta.initials;

  el.detailAppName.textContent = meta.name;
  el.detailTime.textContent = rec.tsMissing ? 'Tarihi belirtilmemiş' : formatFullDateTime(rec.ts);
  el.detailTitle.textContent = rec.title || '(Başlık yok)';
  el.detailSubtitle.textContent = rec.subtitle || '';
  el.detailSubtitle.classList.toggle('hidden', !rec.subtitle);
  el.detailMessage.textContent = '';
  if (rec._media) el.detailMessage.appendChild(createMediaCardElement(rec._media));
  else appendTextWithSafeLinks(el.detailMessage, rec.body || '(İçerik metni boş)');

  if (rec._otp) { el.detailOtpValue.textContent = rec._otp; el.detailOtpBar.classList.remove('hidden'); }
  else el.detailOtpBar.classList.add('hidden');
  el.detailBundleId.textContent = rec.appId;
  el.btnStarNotif.textContent = rec.starred ? 'Yıldızı Kaldır' : 'Yıldızla';
  el.detailBackdrop.classList.remove('hidden');
}

function closeDetail() {
  el.detailBackdrop.classList.add('hidden');
  state.selectedRecord = null;
}

function openAliasSheet(appId) {
  state.aliasTargetAppId = getAppMeta(appId, '', state.aliases).appId;
  const meta = getAppMeta(state.aliasTargetAppId, '', state.aliases);
  el.aliasBundleCode.textContent = state.aliasTargetAppId;
  el.aliasInput.value = state.aliases[state.aliasTargetAppId] || meta.name;
  el.aliasBackdrop.classList.remove('hidden');
  el.aliasInput.focus();
}

function openBlockedSheet() {
  const list = el.blockedAppsList;
  list.textContent = '';
  const allAppIds = Array.from(new Set([...state.records.map((r) => r.appId), ...state.blockedApps]));
  allAppIds.sort((a, b) => getAppMeta(a, '', state.aliases).name.localeCompare(getAppMeta(b, '', state.aliases).name, 'tr-TR'));

  if (allAppIds.length === 0) {
    const row = document.createElement('div');
    row.className = 'cell-row';
    row.textContent = 'Henüz kayıtlı uygulama yok.';
    list.appendChild(row);
  } else {
    allAppIds.forEach((appId, idx) => {
      if (idx > 0) { const div = document.createElement('div'); div.className = 'cell-divider'; list.appendChild(div); }
      const meta = getAppMeta(appId, '', state.aliases);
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
        if (sw.checked) { if (!state.blockedApps.includes(appId)) state.blockedApps.push(appId); }
        else state.blockedApps = state.blockedApps.filter((x) => x !== appId);
        await dbSetMeta(state.db, 'blockedApps', state.blockedApps);
        render();
      });
      row.append(createBadge(meta), body, sw);
      list.appendChild(row);
    });
  }
  el.blockedBackdrop.classList.remove('hidden');
}

async function exportJson() {
  if (!state.records.length) { showToast('Dışa aktarılacak kayıt yok.'); return; }
  const payload = {
    version: 5,
    exportedAt: new Date().toISOString(),
    settings: {
      shortcutName: state.shortcutName,
      syncMode: state.syncMode,
      retentionDays: state.retentionDays,
      hideSummary: state.hideSummary,
      autoLockSec: state.autoLockSec,
      theme: state.theme
    },
    aliases: state.aliases,
    chatAliases: state.chatAliases,
    chatMerges: state.chatMerges,
    blockedApps: state.blockedApps,
    pinnedChats: state.pinnedChats,
    notifications: state.records.map(stripInternal)
  };
  const outcome = await shareOrDownloadFile(
    `bildirim-yedek-${getLocalIsoDate(Date.now())}.json`,
    JSON.stringify(payload, null, 2),
    'application/json;charset=utf-8'
  );
  if (outcome === 'shared') showToast('JSON yedek paylaşıldı.');
  else if (outcome === 'downloaded') showToast('JSON yedek indirildi.');
}

async function exportCsv() {
  if (!state.records.length) { showToast('Dışa aktarılacak kayıt yok.'); return; }
  const header = ['Tarih', 'Uygulama', 'PaketID', 'Baslik', 'AltBaslik', 'Icerik', 'Yildizli'].map(safeCsvCell).join(',');
  const rows = state.records.map((r) => {
    const meta = getAppMeta(r.appId, r.appName, state.aliases);
    return [r.tsMissing ? '' : new Date(r.ts).toISOString(), meta.name, r.appId, r.title, r.subtitle, r.body, r.starred ? '1' : '0'].map(safeCsvCell).join(',');
  });
  const outcome = await shareOrDownloadFile(
    `bildirimler-${getLocalIsoDate(Date.now())}.csv`,
    '\uFEFF' + [header, ...rows].join('\n'),
    'text/csv;charset=utf-8'
  );
  if (outcome === 'shared') showToast('CSV dosyası paylaşıldı.');
  else if (outcome === 'downloaded') showToast('CSV dosyası indirildi.');
}

async function exportActiveChatTxt() {
  const msgs = state.records.filter((r) => r._chatKey === state.activeChatKey).slice().sort((a, b) => a.ts - b.ts);
  if (!msgs.length) return;
  const title = msgs[0]._chatTitle || 'sohbet';
  const lines = msgs.map((m) => `[${m.tsMissing ? 'Tarihsiz' : formatFullDateTime(m.ts)}] ${m._sender ? m._sender + ': ' : ''}${m.body || m.title}`);
  const safeName = trFold(title).replace(/[^a-z0-9çğıöşü]+/g, '-').replace(/^-|-$/g, '') || 'sohbet';
  const outcome = await shareOrDownloadFile(`${safeName}.txt`, lines.join('\n'), 'text/plain;charset=utf-8');
  if (outcome === 'shared') showToast('Sohbet metni paylaşıldı.');
  else if (outcome === 'downloaded') showToast('Sohbet metni indirildi.');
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
          if (parsed.settings && typeof parsed.settings === 'object') {
            if (typeof parsed.settings.shortcutName === 'string') {
              state.shortcutName = parsed.settings.shortcutName;
              await dbSetMeta(state.db, 'shortcutName', state.shortcutName);
            }
            if (['file', 'shortcut-url', 'shortcut-clipboard'].includes(parsed.settings.syncMode)) {
              state.syncMode = parsed.settings.syncMode;
              await dbSetMeta(state.db, 'syncMode', state.syncMode);
            }
            if (Number.isFinite(Number(parsed.settings.retentionDays))) {
              state.retentionDays = Number(parsed.settings.retentionDays);
              await dbSetMeta(state.db, 'retentionDays', state.retentionDays);
            }
            if (typeof parsed.settings.hideSummary === 'boolean') {
              state.hideSummary = parsed.settings.hideSummary;
              await dbSetMeta(state.db, 'hideSummary', state.hideSummary);
            }
            if (Number.isFinite(Number(parsed.settings.autoLockSec))) {
              state.autoLockSec = Number(parsed.settings.autoLockSec);
              await dbSetMeta(state.db, 'autoLockSec', state.autoLockSec);
            }
            if (parsed.settings.theme === 'light' || parsed.settings.theme === 'dark') {
              applyTheme(parsed.settings.theme);
              await dbSetMeta(state.db, 'theme', state.theme);
            }
          }
          if (parsed.aliases && typeof parsed.aliases === 'object') {
            state.aliases = { ...state.aliases, ...parsed.aliases };
            await dbSetMeta(state.db, 'aliases', state.aliases);
          }
          if (parsed.chatAliases && typeof parsed.chatAliases === 'object') {
            state.chatAliases = { ...state.chatAliases, ...parsed.chatAliases };
            await dbSetMeta(state.db, 'chatAliases', state.chatAliases);
          }
          if (parsed.chatMerges && typeof parsed.chatMerges === 'object') {
            state.chatMerges = { ...state.chatMerges, ...parsed.chatMerges };
            await dbSetMeta(state.db, 'chatMerges', state.chatMerges);
          }
          if (Array.isArray(parsed.blockedApps)) {
            state.blockedApps = Array.from(new Set([...state.blockedApps, ...parsed.blockedApps]));
            await dbSetMeta(state.db, 'blockedApps', state.blockedApps);
          }
          if (Array.isArray(parsed.pinnedChats)) {
            state.pinnedChats = Array.from(new Set([...state.pinnedChats, ...parsed.pinnedChats]));
            await dbSetMeta(state.db, 'pinnedChats', state.pinnedChats);
          }
          const seqMap = new Map();
          const recs = parsed.notifications
            .map((o, idx) => objectToRecord(o, Date.now() - idx * 1000, { seqMap }))
            .filter(Boolean);
          await addRecords(recs, { fromSync: true });
          if (recs.length && state.activeTab === 'setup') switchTab('chats');
          return;
        }
      } catch (_) {}
    }
    const parsed = parseImportDetailed(text);
    await addRecords(parsed.records, { fromSync: true, skippedLines: parsed.skippedLines });
    if (parsed.records.length > 0 && state.activeTab === 'setup') switchTab('chats');
  } catch (_) {
    showToast('Dosya okunurken hata oluştu.');
  }
}

// --- Yerel PBKDF2 + AES-256-GCM PIN Kilidi, Rate Limit ve Otomatik Kilit ---

function updatePinDots() {
  el.pinDots.querySelectorAll('span').forEach((sp, i) => sp.classList.toggle('filled', i < state.pinBuffer.length));
}

function stopLockoutTimer() {
  if (lockoutTimer) {
    clearInterval(lockoutTimer);
    lockoutTimer = null;
  }
}

function updateLockoutMessage() {
  const remaining = Math.ceil((state.pinLockUntil - Date.now()) / 1000);
  if (remaining > 0) {
    el.pinError.textContent = `Çok fazla hatalı deneme. ${remaining} sn bekle.`;
    el.pinError.classList.remove('hidden');
    return true;
  }
  stopLockoutTimer();
  el.pinError.classList.add('hidden');
  el.pinError.textContent = '';
  return false;
}

function ensureLockoutCountdown() {
  stopLockoutTimer();
  if (!updateLockoutMessage()) return;
  lockoutTimer = setInterval(() => {
    if (!updateLockoutMessage()) stopLockoutTimer();
  }, 1000);
}

function lockAppNow() {
  if (!isPinEnabled() || state.locked) return;
  state.locked = true;
  state.cryptoKey = null;
  state.records = [];
  state.idSet.clear();
  state.selectedRecord = null;
  state.activeChatKey = '';
  closeDetail();
  el.appShell.classList.add('is-locked');
  el.appShell.setAttribute('aria-hidden', 'true');
  el.btnFabMarkRead.classList.add('hidden');
  openPinOverlay('unlock');
}

function openPinOverlay(mode) {
  state.pinMode = mode;
  state.pinBuffer = '';
  el.pinError.classList.add('hidden');
  el.pinError.textContent = '';

  if (mode === 'unlock') {
    el.pinHeading.textContent = 'PIN Gir';
    el.pinSub.textContent = state.pinMeta
      ? 'Şifreli bildirim arşivini açmak için 4 haneli PIN kodunu gir.'
      : 'Bildirim arşivini açmak için 4 haneli şifreni gir.';
  } else if (mode === 'setup') {
    el.pinHeading.textContent = 'Yeni 4 Haneli PIN';
    el.pinSub.textContent = 'Arşivin AES-256-GCM ile şifrelenir. Unutursan yalnızca sıfırlayarak açabilirsin.';
  } else if (mode === 'change-verify') {
    el.pinHeading.textContent = 'Mevcut PIN';
    el.pinSub.textContent = 'Değiştirmek için mevcut 4 haneli PIN kodunu gir.';
  } else if (mode === 'change-new') {
    el.pinHeading.textContent = 'Yeni PIN Belirle';
    el.pinSub.textContent = 'Tüm kayıtlar yeni anahtarla yeniden şifrelenecek.';
  } else {
    el.pinHeading.textContent = 'Kilidi Kaldır';
    el.pinSub.textContent = 'Şifrelemeyi ve PIN kilidini kapatmak için mevcut kodu gir.';
  }

  el.pinOverlay.querySelector('[data-key="cancel"]').classList.toggle('hidden', mode === 'unlock');
  el.btnPinResetArchive.classList.toggle('hidden', mode !== 'unlock');
  updatePinDots();
  el.pinOverlay.classList.remove('hidden');
  if (mode === 'unlock' && Date.now() < state.pinLockUntil) {
    ensureLockoutCountdown();
  }
}

async function verifyEnteredPin(pin) {
  // v0.4.0 PBKDF2 + AES-GCM doğrulaması
  if (state.pinMeta && state.pinMeta.salt && state.pinMeta.checkToken) {
    const key = await deriveAesKeyFromPin(state.pinMeta.salt, pin, state.pinMeta.iterations || PIN_PBKDF2_ITERATIONS);
    const ok = await verifyPinCheckToken(key, state.pinMeta.checkToken);
    return ok ? { ok: true, key, legacy: false } : { ok: false, key: null, legacy: false };
  }
  // v0.3.x eski SHA-256 doğrulaması → başarılı olursa v2'ye otomatik yükseltilecek
  if (state.pinHash) {
    const attempt = await hashPinLegacy(state.pinSalt, pin);
    if (attempt === state.pinHash) {
      const salt = generateSaltHex(16);
      const key = await deriveAesKeyFromPin(salt, pin, PIN_PBKDF2_ITERATIONS);
      return { ok: true, key, newSalt: salt, legacy: true };
    }
  }
  return { ok: false, key: null, legacy: false };
}

async function loadRecordsIntoMemory(cryptoKey) {
  const stored = await dbGetAllNotifs(state.db, cryptoKey);
  const migrated = [];
  state.idSet.clear();
  state.records = stored.map((r) => {
    const oldApp = r.appId;
    if (r.unread === undefined) r.unread = false;
    if (r.starred === undefined) r.starred = false;
    if (r.tsMissing === undefined) r.tsMissing = false;
    r.appId = getAppMeta(r.appId, r.appName, state.aliases).appId;
    if (r.appId !== oldApp) migrated.push(stripInternal(r));
    state.idSet.add(r.id);
    return enrichRecord(r);
  });
  if (migrated.length > 0) await dbPutNotifs(state.db, migrated, cryptoKey);
  sortRecords();
  await applyRetention(true);
}

async function handlePinSubmit() {
  if (state.pinMode === 'unlock' && Date.now() < state.pinLockUntil) {
    state.pinBuffer = '';
    updatePinDots();
    ensureLockoutCountdown();
    return;
  }

  const pin = state.pinBuffer;
  state.pinBuffer = '';
  updatePinDots();

  if (state.pinMode === 'setup' || state.pinMode === 'change-new') {
    const salt = generateSaltHex(16);
    const key = await deriveAesKeyFromPin(salt, pin, PIN_PBKDF2_ITERATIONS);
    const checkToken = await createPinCheckToken(key);
    const pinMeta = { version: 2, salt, checkToken, iterations: PIN_PBKDF2_ITERATIONS };
    await dbReencryptAll(state.db, state.records.map(stripInternal), key);
    state.pinMeta = pinMeta;
    state.pinHash = '';
    state.pinSalt = '';
    state.cryptoKey = key;
    state.pinFailCount = 0;
    state.pinLockUntil = 0;
    await dbSetMeta(state.db, 'pinMeta', pinMeta);
    await dbSetMeta(state.db, 'pinHash', '');
    await dbSetMeta(state.db, 'pinFailCount', 0);
    await dbSetMeta(state.db, 'pinLockUntil', 0);
    el.pinOverlay.classList.add('hidden');
    render({ forceStats: true });
    showToast(state.pinMode === 'setup' ? 'PIN kilidi ve AES-256 şifreleme açıldı.' : 'PIN değiştirildi ve arşiv yeniden şifrelendi.');
    return;
  }

  const check = await verifyEnteredPin(pin);
  if (!check.ok) {
    state.pinFailCount++;
    await dbSetMeta(state.db, 'pinFailCount', state.pinFailCount);
    if (state.pinFailCount >= PIN_MAX_ATTEMPTS) {
      const exponent = Math.min(4, state.pinFailCount - PIN_MAX_ATTEMPTS);
      const waitSec = Math.min(PIN_LOCKOUT_MAX_SEC, PIN_LOCKOUT_BASE_SEC * (2 ** exponent));
      state.pinLockUntil = Date.now() + waitSec * 1000;
      await dbSetMeta(state.db, 'pinLockUntil', state.pinLockUntil);
      ensureLockoutCountdown();
    } else {
      const left = PIN_MAX_ATTEMPTS - state.pinFailCount;
      el.pinError.textContent = `Hatalı PIN (${left} deneme kaldı).`;
      el.pinError.classList.remove('hidden');
    }
    return;
  }

  // Başarılı doğrulama
  state.pinFailCount = 0;
  state.pinLockUntil = 0;
  stopLockoutTimer();
  await dbSetMeta(state.db, 'pinFailCount', 0);
  await dbSetMeta(state.db, 'pinLockUntil', 0);

  if (state.pinMode === 'change-verify') {
    openPinOverlay('change-new');
    return;
  }

  if (state.pinMode === 'disable') {
    await dbReencryptAll(state.db, state.records.map(stripInternal), null);
    state.pinMeta = null;
    state.pinHash = '';
    state.pinSalt = '';
    state.cryptoKey = null;
    await dbSetMeta(state.db, 'pinMeta', null);
    await dbSetMeta(state.db, 'pinHash', '');
    el.pinOverlay.classList.add('hidden');
    render({ forceStats: true });
    showToast('PIN kilidi ve şifreleme kapatıldı.');
    return;
  }

  // unlock modu
  state.cryptoKey = check.key;
  if (check.legacy) {
    // Eski v0.3.x düz metin kayıtları otomatik olarak AES-256-GCM'e yükselt
    const plain = await dbGetAllNotifs(state.db, null);
    const checkToken = await createPinCheckToken(check.key);
    const pinMeta = { version: 2, salt: check.newSalt, checkToken, iterations: PIN_PBKDF2_ITERATIONS };
    await dbReencryptAll(state.db, plain.map(stripInternal), check.key);
    state.pinMeta = pinMeta;
    state.pinHash = '';
    state.pinSalt = '';
    await dbSetMeta(state.db, 'pinMeta', pinMeta);
    await dbSetMeta(state.db, 'pinHash', '');
    showToast('Güvenlik yükseltildi: Arşiv AES-256-GCM ile şifrelendi.');
  }

  await loadRecordsIntoMemory(state.cryptoKey);
  state.locked = false;
  el.appShell.classList.remove('is-locked');
  el.appShell.removeAttribute('aria-hidden');
  el.pinOverlay.classList.add('hidden');
  render({ forceStats: true });
  await flushPendingImports();
}

// --- Olay Dinleyicileri ---

function bindEvents() {
  document.querySelectorAll('.tab-btn').forEach((btn) => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));
  el.btnChatBack.addEventListener('click', closeChat);
  el.appMain.addEventListener('scroll', updateScrollBottomFab, { passive: true });
  el.btnFabScrollBottom.addEventListener('click', () => {
    el.appMain.scrollTop = el.appMain.scrollHeight;
    updateScrollBottomFab();
  });

  // iOS kenardan geri kaydırma
  attachEdgeSwipeBack(el.viewChatDetail, () => Boolean(state.activeChatKey && !state.locked), closeChat);

  // Uygulama güncelleme şeridi
  el.btnApplyUpdate.addEventListener('click', () => applyAppUpdate(state.waitingSw, showToast));
  el.btnDismissUpdate.addEventListener('click', () => {
    state.updateDismissed = true;
    el.updateBanner.classList.add('hidden');
  });
  document.getElementById('btnCheckAppUpdate').addEventListener('click', () => {
    checkForAppUpdate({
      manual: true,
      onNewVersion: (v) => { state.updateDismissed = false; showUpdateBanner(`Yeni sürüm hazır: v${v}`); },
      onToast: showToast
    });
  });

  document.getElementById('btnThemeToggle').addEventListener('click', toggleTheme);
  el.btnLockNow.addEventListener('click', lockAppNow);
  el.btnQuickImport.addEventListener('click', handleQuickUpdateClick);
  el.btnOpenUpdateMenu.addEventListener('click', () => el.updateBackdrop.classList.remove('hidden'));
  document.getElementById('btnImportFile').addEventListener('click', () => el.fileInput.click());
  document.getElementById('btnImportClipboard').addEventListener('click', importFromClipboard);
  document.getElementById('btnOpenMoreSync').addEventListener('click', () => el.updateBackdrop.classList.remove('hidden'));
  document.getElementById('btnEmptyImport').addEventListener('click', handleQuickUpdateClick);
  document.getElementById('btnTimelineImport').addEventListener('click', handleQuickUpdateClick);
  document.getElementById('btnAppsEmptyImport').addEventListener('click', handleQuickUpdateClick);
  el.fileInput.addEventListener('change', handleFileSelected);

  // Güncelleme seçenekleri sheet (artık tamamen bağlı)
  document.getElementById('btnCloseUpdate').addEventListener('click', () => el.updateBackdrop.classList.add('hidden'));
  el.updateBackdrop.addEventListener('click', (ev) => { if (ev.target === el.updateBackdrop) el.updateBackdrop.classList.add('hidden'); });
  el.btnRunShortcutSync.addEventListener('click', () => {
    el.updateBackdrop.classList.add('hidden');
    if (state.shortcutName) {
      window.location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(state.shortcutName)}`;
    } else {
      switchTab('setup');
      el.shortcutNameInput.focus();
      showToast('Önce Kurulum’da kestirme adını kaydet.');
    }
  });
  el.btnClipboardFromSheet.addEventListener('click', () => { el.updateBackdrop.classList.add('hidden'); importFromClipboard(); });
  document.getElementById('btnPickFileFromSheet').addEventListener('click', () => { el.updateBackdrop.classList.add('hidden'); el.fileInput.click(); });
  document.getElementById('btnPasteFromSheet').addEventListener('click', () => { el.updateBackdrop.classList.add('hidden'); el.pasteBackdrop.classList.remove('hidden'); el.pasteTextarea.focus(); });

  // Senkron modu & kestirme adı
  el.syncModeSelect.addEventListener('change', async () => {
    state.syncMode = el.syncModeSelect.value;
    await dbSetMeta(state.db, 'syncMode', state.syncMode);
    renderHeader();
    renderStats();
    showToast('Güncelleme modu kaydedildi.');
  });
  document.getElementById('btnSaveShortcutName').addEventListener('click', async () => {
    state.shortcutName = el.shortcutNameInput.value.trim();
    await dbSetMeta(state.db, 'shortcutName', state.shortcutName);
    if (state.shortcutName && state.syncMode === 'file') {
      state.syncMode = 'shortcut-url';
      await dbSetMeta(state.db, 'syncMode', state.syncMode);
    }
    renderHeader();
    renderStats();
    showToast(state.shortcutName ? `“${state.shortcutName}” kestirmesi kaydedildi.` : 'Kestirme adı temizlendi.');
  });
  document.getElementById('btnClearShortcutName').addEventListener('click', async () => {
    state.shortcutName = '';
    state.syncMode = 'file';
    el.shortcutNameInput.value = '';
    await dbSetMeta(state.db, 'shortcutName', '');
    await dbSetMeta(state.db, 'syncMode', 'file');
    renderHeader();
    renderStats();
    showToast('Dosya seçici moduna dönüldü.');
  });

  // Örnek veri
  const loadDemo = async () => {
    const res = await addRecords(buildDemoRecords(), { silent: true });
    showToast(res.added > 0 ? `${res.added} örnek bildirim yüklendi.` : 'Örnek veriler zaten yüklü.');
    switchTab('chats');
  };
  document.getElementById('btnEmptyDemo').addEventListener('click', loadDemo);
  document.getElementById('btnLoadDemo').addEventListener('click', loadDemo);
  document.getElementById('btnEmptyGuide').addEventListener('click', () => {
    switchTab('setup');
    const sec = document.getElementById('iosGuideSection');
    el.appMain.scrollTop = Math.max(0, sec.offsetTop - 8);
  });

  // Arama
  el.searchInput.addEventListener('input', () => {
    const val = el.searchInput.value;
    el.btnClearSearch.classList.toggle('hidden', !val);
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      if (state.activeChatKey) {
        state.chatSearchQuery = val;
        state.chatDisplayLimit = CHAT_PAGE_SIZE;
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
    if (state.activeChatKey) {
      state.chatSearchQuery = '';
      renderChatDetail();
    } else {
      state.searchQuery = '';
      render();
    }
    el.searchInput.focus();
  });

  document.getElementById('btnChatSearchToggle').addEventListener('click', () => {
    state.chatSearchOpen = !state.chatSearchOpen;
    if (!state.chatSearchOpen) { state.chatSearchQuery = ''; el.searchInput.value = ''; }
    renderHeader();
    renderChatDetail();
    if (state.chatSearchOpen) el.searchInput.focus();
  });

  // Sohbet seçenekleri
  document.getElementById('btnChatOptions').addEventListener('click', () => {
    const sample = state.records.find((r) => r._chatKey === state.activeChatKey);
    if (!sample) return;
    el.chatOptionsTitle.textContent = sample._chatTitle;
    el.btnChatPinToggle.textContent = state.pinnedChats.includes(state.activeChatKey)
      ? 'Sabitlemeyi Kaldır'
      : 'Sohbeti Üste Sabitle';
    el.chatOptionsBackdrop.classList.remove('hidden');
  });
  document.getElementById('btnCloseChatOptions').addEventListener('click', () => el.chatOptionsBackdrop.classList.add('hidden'));
  el.chatOptionsBackdrop.addEventListener('click', (ev) => { if (ev.target === el.chatOptionsBackdrop) el.chatOptionsBackdrop.classList.add('hidden'); });

  el.btnChatPinToggle.addEventListener('click', async () => {
    const key = state.activeChatKey;
    el.chatOptionsBackdrop.classList.add('hidden');
    if (!key) return;
    if (state.pinnedChats.includes(key)) {
      state.pinnedChats = state.pinnedChats.filter((x) => x !== key);
      showToast('Sabitleme kaldırıldı.');
    } else {
      state.pinnedChats.push(key);
      showToast('Sohbet üste sabitlendi.');
    }
    await dbSetMeta(state.db, 'pinnedChats', state.pinnedChats);
  });

  document.getElementById('btnChatExportTxt').addEventListener('click', () => { el.chatOptionsBackdrop.classList.add('hidden'); exportActiveChatTxt(); });
  document.getElementById('btnChatRenameTitle').addEventListener('click', () => {
    const sample = state.records.find((r) => r._rawChatKey === state.activeChatKey)
      || state.records.find((r) => r._chatKey === state.activeChatKey);
    el.chatOptionsBackdrop.classList.add('hidden');
    if (!sample) return;
    el.chatRenameOriginal.textContent = sample._defaultChatTitle || sample._chatTitle;
    el.chatRenameInput.value = state.chatAliases[sample._chatKey] || sample._chatTitle;
    el.chatRenameBackdrop.classList.remove('hidden');
    el.chatRenameInput.focus();
  });
  document.getElementById('btnCloseChatRename').addEventListener('click', () => el.chatRenameBackdrop.classList.add('hidden'));
  el.chatRenameBackdrop.addEventListener('click', (ev) => { if (ev.target === el.chatRenameBackdrop) el.chatRenameBackdrop.classList.add('hidden'); });
  document.getElementById('btnResetChatRename').addEventListener('click', async () => {
    const key = state.activeChatKey;
    if (!key) return;
    delete state.chatAliases[key];
    await dbSetMeta(state.db, 'chatAliases', state.chatAliases);
    state.records.forEach((r) => { if (r._chatKey === key) enrichRecord(r); });
    el.chatRenameBackdrop.classList.add('hidden');
    render({ forceStats: true });
    showToast('Sohbet adı varsayılana döndürüldü.');
  });
  document.getElementById('btnSaveChatRename').addEventListener('click', async () => {
    const key = state.activeChatKey;
    if (!key) return;
    const nextName = el.chatRenameInput.value.trim();
    if (nextName) state.chatAliases[key] = nextName;
    else delete state.chatAliases[key];
    await dbSetMeta(state.db, 'chatAliases', state.chatAliases);
    state.records.forEach((r) => { if (r._chatKey === key) enrichRecord(r); });
    el.chatRenameBackdrop.classList.add('hidden');
    render({ forceStats: true });
    showToast('Sohbet adı güncellendi.');
  });

  document.getElementById('btnChatMerge').addEventListener('click', () => {
    const sourceKey = state.activeChatKey;
    el.chatOptionsBackdrop.classList.add('hidden');
    if (!sourceKey) return;
    const targets = buildChatsFromRecords(getVisibleBaseRecords()).filter((c) => c.chatKey !== sourceKey);
    const list = el.chatMergeList;
    list.textContent = '';
    if (targets.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'cell-row';
      empty.textContent = 'Birleştirilecek başka sohbet yok.';
      list.appendChild(empty);
    } else {
      targets.forEach((chat, idx) => {
        if (idx > 0) {
          const div = document.createElement('div');
          div.className = 'cell-divider';
          list.appendChild(div);
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cell-btn';
        const body = document.createElement('div');
        body.className = 'cell-body';
        const t = document.createElement('div');
        t.className = 'cell-title';
        t.textContent = chat.chatTitle;
        const sub = document.createElement('div');
        sub.className = 'cell-sub';
        sub.textContent = `${chat.meta.name} · ${chat.messages.length} mesaj`;
        body.append(t, sub);
        const chev = document.createElement('span');
        chev.className = 'chevron';
        chev.textContent = '›';
        btn.append(createChatAvatar(chat), body, chev);
        btn.addEventListener('click', async () => {
          state.chatMerges[sourceKey] = chat.chatKey;
          // Kaynak sohbet sabitlemesi varsa hedefe taşı
          if (state.pinnedChats.includes(sourceKey)) {
            state.pinnedChats = Array.from(new Set([
              ...state.pinnedChats.filter((k) => k !== sourceKey),
              chat.chatKey
            ]));
            await dbSetMeta(state.db, 'pinnedChats', state.pinnedChats);
          }
          await dbSetMeta(state.db, 'chatMerges', state.chatMerges);
          state.records.forEach((r) => enrichRecord(r));
          el.chatMergeBackdrop.classList.add('hidden');
          showToast(`“${chat.chatTitle}” sohbetiyle birleştirildi.`);
          openChat(chat.chatKey);
        });
        list.appendChild(btn);
      });
    }
    el.chatMergeBackdrop.classList.remove('hidden');
  });
  document.getElementById('btnCloseChatMerge').addEventListener('click', () => el.chatMergeBackdrop.classList.add('hidden'));
  el.chatMergeBackdrop.addEventListener('click', (ev) => { if (ev.target === el.chatMergeBackdrop) el.chatMergeBackdrop.classList.add('hidden'); });

  document.getElementById('btnChatRenameApp').addEventListener('click', () => {
    const sample = state.records.find((r) => r._chatKey === state.activeChatKey);
    el.chatOptionsBackdrop.classList.add('hidden');
    if (sample) openAliasSheet(sample.appId);
  });
  document.getElementById('btnChatBlockApp').addEventListener('click', async () => {
    const sample = state.records.find((r) => r._chatKey === state.activeChatKey);
    el.chatOptionsBackdrop.classList.add('hidden');
    if (!sample) return;
    if (!state.blockedApps.includes(sample.appId)) {
      state.blockedApps.push(sample.appId);
      await dbSetMeta(state.db, 'blockedApps', state.blockedApps);
    }
    showToast(`${getAppMeta(sample.appId, '', state.aliases).name} gizlendi.`);
    closeChat();
  });
  document.getElementById('btnChatDeleteAll').addEventListener('click', async () => {
    el.chatOptionsBackdrop.classList.add('hidden');
    const deleted = await deleteChatByKey(state.activeChatKey);
    if (deleted) closeChat();
  });

  // Kategori & Tarih filtre çipleri
  el.filterChips.addEventListener('click', (ev) => {
    const btn = ev.target.closest('.chip');
    if (!btn) return;
    if (btn.id === 'activeAppChip') { state.appFilter = ''; render(); return; }
    if (btn.id === 'btnDateFilterChip') {
      state.datePanelOpen = !state.datePanelOpen;
      updateDateFilterUi();
      return;
    }
    if (!btn.dataset.cat) return;
    state.catFilter = btn.dataset.cat;
    state.displayLimit = PAGE_SIZE;
    state.chatsLimit = PAGE_SIZE;
    el.filterChips.querySelectorAll('.chip[data-cat]').forEach((c) => c.classList.toggle('active', c.dataset.cat === state.catFilter));
    if (state.activeTab === 'chats') renderChats();
    else if (state.activeTab === 'timeline') renderTimeline();
  });

  el.dateFilterPanel.addEventListener('click', (ev) => {
    const presetBtn = ev.target.closest('[data-date-preset]');
    if (!presetBtn) return;
    state.datePreset = presetBtn.dataset.datePreset;
    if (state.datePreset !== 'custom') {
      state.dateFrom = '';
      state.dateTo = '';
    }
    state.displayLimit = PAGE_SIZE;
    state.chatsLimit = PAGE_SIZE;
    updateDateFilterUi();
    if (state.activeTab === 'chats') renderChats();
    else if (state.activeTab === 'timeline') renderTimeline();
  });
  const onDateInput = () => {
    state.dateFrom = el.dateFromInput.value;
    state.dateTo = el.dateToInput.value;
    state.datePreset = (state.dateFrom || state.dateTo) ? 'custom' : 'all';
    state.displayLimit = PAGE_SIZE;
    state.chatsLimit = PAGE_SIZE;
    updateDateFilterUi();
    if (state.activeTab === 'chats') renderChats();
    else if (state.activeTab === 'timeline') renderTimeline();
  };
  el.dateFromInput.addEventListener('change', onDateInput);
  el.dateToInput.addEventListener('change', onDateInput);
  el.btnClearDateFilter.addEventListener('click', () => {
    state.datePreset = 'all';
    state.dateFrom = '';
    state.dateTo = '';
    state.datePanelOpen = false;
    updateDateFilterUi();
    if (state.activeTab === 'chats') renderChats();
    else if (state.activeTab === 'timeline') renderTimeline();
  });

  const clearAppFilter = () => { state.appFilter = ''; render(); };
  document.getElementById('btnClearAppFilter').addEventListener('click', clearAppFilter);
  document.getElementById('btnClearAppFilterChats').addEventListener('click', clearAppFilter);
  el.btnLoadMore.addEventListener('click', () => { state.displayLimit += PAGE_SIZE; renderTimeline(); });
  el.btnChatsLoadMore.addEventListener('click', () => { state.chatsLimit += PAGE_SIZE; renderChats(); });

  el.btnFabMarkRead.addEventListener('click', markAllRead);
  document.getElementById('btnMarkAllReadSettings').addEventListener('click', markAllRead);

  el.toggleHideSummary.addEventListener('change', async () => {
    state.hideSummary = el.toggleHideSummary.checked;
    await dbSetMeta(state.db, 'hideSummary', state.hideSummary);
    render();
    showToast(state.hideSummary ? 'Özet bildirimler gizlendi.' : 'Özet bildirimler gösteriliyor.');
  });

  document.getElementById('btnOpenBlocked').addEventListener('click', openBlockedSheet);
  document.getElementById('btnCloseBlocked').addEventListener('click', () => el.blockedBackdrop.classList.add('hidden'));
  el.blockedBackdrop.addEventListener('click', (ev) => { if (ev.target === el.blockedBackdrop) el.blockedBackdrop.classList.add('hidden'); });

  // PIN olayları
  document.getElementById('btnTogglePin').addEventListener('click', () => {
    if (!isCryptoAvailable()) { showToast('PIN ve AES-256 şifreleme yalnızca HTTPS üzerinde desteklenir.'); return; }
    openPinOverlay(isPinEnabled() ? 'disable' : 'setup');
  });
  el.btnChangePin.addEventListener('click', () => {
    if (!isCryptoAvailable()) { showToast('Bu işlem yalnızca HTTPS üzerinde desteklenir.'); return; }
    openPinOverlay('change-verify');
  });
  el.autoLockSelect.addEventListener('change', async () => {
    state.autoLockSec = Number(el.autoLockSelect.value);
    await dbSetMeta(state.db, 'autoLockSec', state.autoLockSec);
    showToast('Otomatik kilit süresi güncellendi.');
  });
  el.btnPinResetArchive.addEventListener('click', async () => {
    if (!window.confirm('PIN kodunu sıfırlamak bu cihazdaki tüm bildirim arşivini kalıcı olarak siler. Devam edilsin mi?')) return;
    await dbClearNotifs(state.db);
    state.pinMeta = null;
    state.pinHash = '';
    state.pinSalt = '';
    state.cryptoKey = null;
    state.pinFailCount = 0;
    state.pinLockUntil = 0;
    state.records = [];
    state.idSet.clear();
    state.pinnedChats = [];
    state.pendingImports = [];
    await dbSetMeta(state.db, 'pinMeta', null);
    await dbSetMeta(state.db, 'pinHash', '');
    await dbSetMeta(state.db, 'pinFailCount', 0);
    await dbSetMeta(state.db, 'pinLockUntil', 0);
    await dbSetMeta(state.db, 'pinnedChats', []);
    stopLockoutTimer();
    state.locked = false;
    el.appShell.classList.remove('is-locked');
    el.appShell.removeAttribute('aria-hidden');
    el.pinOverlay.classList.add('hidden');
    render({ forceStats: true });
    showToast('PIN ve yerel arşiv sıfırlandı.');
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

  // Arka planda otomatik kilit & gizlilik perdesi
  document.addEventListener('visibilitychange', () => {
    if (!isPinEnabled()) return;
    if (document.hidden) {
      state.hiddenAt = Date.now();
      el.privacyShield.classList.remove('hidden');
    } else {
      el.privacyShield.classList.add('hidden');
      if (!state.locked && state.autoLockSec >= 0 && state.hiddenAt > 0) {
        const elapsedSec = (Date.now() - state.hiddenAt) / 1000;
        if (elapsedSec >= state.autoLockSec) lockAppNow();
      }
      state.hiddenAt = 0;
    }
  });

  // Veri yönetimi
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
    render({ forceStats: true });
    showToast(`${demoIds.length} örnek kayıt silindi.`);
  });
  document.getElementById('btnCleanupNoise').addEventListener('click', async () => {
    const cleanup = findCleanupCandidates(state.records);
    if (!cleanup.ids.length) {
      showToast('Temizlenecek boş veya özet kayıt yok.');
      return;
    }
    if (!window.confirm(`${cleanup.summaryCount} özet gürültüsü ve ${cleanup.emptyCount} boş kayıt silinsin mi?`)) return;
    await dbDeleteNotifs(state.db, cleanup.ids);
    const idSetDel = new Set(cleanup.ids);
    cleanup.ids.forEach((id) => state.idSet.delete(id));
    state.records = state.records.filter((r) => !idSetDel.has(r.id));
    render({ forceStats: true });
    showToast(`${cleanup.ids.length} gereksiz kayıt temizlendi.`);
  });
  el.btnClearAllMerges.addEventListener('click', async () => {
    if (!window.confirm('Tüm özel sohbet adları ve birleştirmeler sıfırlansın mı? Mesajlar silinmez.')) return;
    state.chatAliases = {};
    state.chatMerges = {};
    await dbSetMeta(state.db, 'chatAliases', {});
    await dbSetMeta(state.db, 'chatMerges', {});
    state.records.forEach((r) => enrichRecord(r));
    render({ forceStats: true });
    showToast('Sohbet adları ve birleştirmeler sıfırlandı.');
  });
  document.getElementById('btnClearAll').addEventListener('click', async () => {
    if (!state.records.length) { showToast('Arşiv zaten boş.'); return; }
    if (!window.confirm('Cihazdaki tüm bildirim kayıtları kalıcı olarak silinecek. Devam edilsin mi?')) return;
    await dbClearNotifs(state.db);
    state.records = [];
    state.idSet.clear();
    state.pinnedChats = [];
    await dbSetMeta(state.db, 'pinnedChats', []);
    state.appFilter = '';
    state.activeChatKey = '';
    render({ forceStats: true });
    showToast('Tüm yerel arşiv temizlendi.');
  });

  document.getElementById('btnCopyImportUrl').addEventListener('click', () => copyText(el.importUrlTemplate.textContent, 'URL şablonu kopyalandı.'));
  document.getElementById('btnCopyScriptableUrl').addEventListener('click', () => {
    const urlEl = document.getElementById('scriptableLaunchUrl');
    copyText(urlEl ? urlEl.textContent : 'scriptable:///run/BildirimGecmisi', 'Başlatıcı URL kopyalandı.');
  });
  document.getElementById('btnCopyBridgeCode').addEventListener('click', async () => {
    try {
      const res = await fetch('./bridge/scriptable-bridge.js');
      if (!res.ok) throw new Error('fetch');
      const code = await res.text();
      await copyText(code, 'Scriptable kodu kopyalandı! Scriptable’da yapıştır.');
    } catch (_) {
      showToast('Kod okunamadı; GitHub ham linkinden kopyalayabilirsin.');
    }
  });

  // Bildirim detay sheet
  document.getElementById('btnCloseDetail').addEventListener('click', closeDetail);
  el.detailBackdrop.addEventListener('click', (ev) => { if (ev.target === el.detailBackdrop) closeDetail(); });
  document.getElementById('btnCopyOtp').addEventListener('click', () => {
    if (state.selectedRecord && state.selectedRecord._otp) copyText(state.selectedRecord._otp, `Kod kopyalandı: ${state.selectedRecord._otp}`);
  });
  el.btnStarNotif.addEventListener('click', () => {
    if (state.selectedRecord) toggleRecordStar(state.selectedRecord);
  });
  document.getElementById('btnCopyNotif').addEventListener('click', () => {
    const rec = state.selectedRecord;
    if (!rec) return;
    const meta = getAppMeta(rec.appId, rec.appName, state.aliases);
    copyText([meta.name, rec.title, rec.subtitle, rec.body, rec.tsMissing ? '' : formatFullDateTime(rec.ts)].filter(Boolean).join('\n'), 'Bildirim metni kopyalandı.');
  });
  document.getElementById('btnRenameApp').addEventListener('click', () => {
    const rec = state.selectedRecord;
    if (!rec) return;
    const appId = rec.appId;
    closeDetail();
    openAliasSheet(appId);
  });
  document.getElementById('btnDeleteNotif').addEventListener('click', () => {
    if (state.selectedRecord) deleteSingleRecord(state.selectedRecord);
  });

  // Yapıştır sheet
  document.getElementById('btnOpenPaste').addEventListener('click', () => { el.pasteBackdrop.classList.remove('hidden'); el.pasteTextarea.focus(); });
  const closePaste = () => el.pasteBackdrop.classList.add('hidden');
  document.getElementById('btnClosePaste').addEventListener('click', closePaste);
  document.getElementById('btnCancelPaste').addEventListener('click', closePaste);
  el.pasteBackdrop.addEventListener('click', (ev) => { if (ev.target === el.pasteBackdrop) closePaste(); });
  document.getElementById('btnConfirmPaste').addEventListener('click', async () => {
    const parsed = parseImportDetailed(el.pasteTextarea.value);
    const res = await addRecords(parsed.records, { fromSync: true, skippedLines: parsed.skippedLines });
    if (res.added > 0) { el.pasteTextarea.value = ''; closePaste(); switchTab('chats'); }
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
    render({ forceStats: true });
    showToast('Uygulama adı güncellendi.');
  });
  document.getElementById('btnClearAppLogs').addEventListener('click', async () => {
    const appId = state.aliasTargetAppId;
    if (!appId) return;
    const targets = state.records.filter((r) => r.appId === appId);
    if (!targets.length) { el.aliasBackdrop.classList.add('hidden'); return; }
    if (!window.confirm(`${getAppMeta(appId, '', state.aliases).name} uygulamasına ait ${targets.length} kayıt silinecek. Devam edilsin mi?`)) return;
    const ids = targets.map((r) => r.id);
    const removedChats = new Set(targets.map((r) => r._chatKey));
    await dbDeleteNotifs(state.db, ids);
    ids.forEach((id) => state.idSet.delete(id));
    state.records = state.records.filter((r) => r.appId !== appId);
    state.pinnedChats = state.pinnedChats.filter((k) => !removedChats.has(k));
    await dbSetMeta(state.db, 'pinnedChats', state.pinnedChats);
    if (state.appFilter === appId) state.appFilter = '';
    el.aliasBackdrop.classList.add('hidden');
    if (state.activeChatKey && removedChats.has(state.activeChatKey)) closeChat();
    else render({ forceStats: true });
    showToast(`${ids.length} kayıt silindi.`);
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    if (!el.detailBackdrop.classList.contains('hidden')) closeDetail();
    else if (!el.updateBackdrop.classList.contains('hidden')) el.updateBackdrop.classList.add('hidden');
    else if (!el.chatOptionsBackdrop.classList.contains('hidden')) el.chatOptionsBackdrop.classList.add('hidden');
    else if (!el.chatRenameBackdrop.classList.contains('hidden')) el.chatRenameBackdrop.classList.add('hidden');
    else if (!el.chatMergeBackdrop.classList.contains('hidden')) el.chatMergeBackdrop.classList.add('hidden');
    else if (!el.pasteBackdrop.classList.contains('hidden')) el.pasteBackdrop.classList.add('hidden');
    else if (!el.aliasBackdrop.classList.contains('hidden')) el.aliasBackdrop.classList.add('hidden');
    else if (!el.blockedBackdrop.classList.contains('hidden')) el.blockedBackdrop.classList.add('hidden');
  });

  window.addEventListener('hashchange', checkUrlImport);
}

// --- Başlatma ---

async function init() {
  cacheElements();
  bindEvents();

  state.db = await openDb();
  state.theme = await dbGetMeta(state.db, 'theme', 'dark');
  state.aliases = await dbGetMeta(state.db, 'aliases', {});
  state.chatAliases = await dbGetMeta(state.db, 'chatAliases', {});
  state.chatMerges = await dbGetMeta(state.db, 'chatMerges', {});
  state.blockedApps = await dbGetMeta(state.db, 'blockedApps', []);
  state.pinnedChats = await dbGetMeta(state.db, 'pinnedChats', []);
  state.hideSummary = Boolean(await dbGetMeta(state.db, 'hideSummary', true));
  state.retentionDays = Number(await dbGetMeta(state.db, 'retentionDays', 0));
  state.shortcutName = String(await dbGetMeta(state.db, 'shortcutName', '') || '');
  const savedSyncMode = await dbGetMeta(state.db, 'syncMode', '');
  state.syncMode = ['file', 'shortcut-url', 'shortcut-clipboard'].includes(savedSyncMode)
    ? savedSyncMode
    : (state.shortcutName ? 'shortcut-url' : 'file');
  state.lastSyncAt = Number(await dbGetMeta(state.db, 'lastSyncAt', 0));
  state.pinMeta = await dbGetMeta(state.db, 'pinMeta', null);
  state.pinSalt = String(await dbGetMeta(state.db, 'pinSalt', '') || '');
  state.pinHash = String(await dbGetMeta(state.db, 'pinHash', '') || '');
  state.autoLockSec = Number(await dbGetMeta(state.db, 'autoLockSec', 60));
  state.pinFailCount = Number(await dbGetMeta(state.db, 'pinFailCount', 0));
  state.pinLockUntil = Number(await dbGetMeta(state.db, 'pinLockUntil', 0));
  applyTheme(state.theme);

  // Eğer PIN varsa önce kilitle, verileri belleğe almadan ve render etmeden PIN iste
  if (isPinEnabled()) {
    state.locked = true;
    el.appShell.classList.add('is-locked');
    el.appShell.setAttribute('aria-hidden', 'true');
    openPinOverlay('unlock');
    await checkUrlImport();
  } else {
    // Şifreleme kapalıyken şifresiz kayıtları yükle
    await loadRecordsIntoMemory(null);
    render({ forceStats: true });
    await checkUrlImport();
  }

  // Arka planda kalıcı depolama iste (iOS ITP koruması)
  requestPersistentStorage().then((res) => {
    state.storagePersisted = res.supported ? res.persisted : null;
    if (!state.locked && state.activeTab === 'setup') renderStats();
  });

  // Service Worker ve açılışta tek seferlik sürüm kontrolü
  registerServiceWorker({
    onUpdateReady: (sw, msg) => {
      state.waitingSw = sw;
      showUpdateBanner(msg);
    },
    onStatusChange: (text) => {
      el.swStatus.textContent = text;
    }
  });

  checkForAppUpdate({
    manual: false,
    onNewVersion: (v) => {
      state.updateDismissed = false;
      showUpdateBanner(`Yeni sürüm hazır: v${v}`);
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
