/* Bildirim Geçmişi v0.5.0 — Uygulama sabitleri, yerel SVG ikonları ve bilinen uygulamalar */

export const APP_VERSION = '0.5.0';
export const DB_NAME = 'bildirim_gecmisi_v1';
export const DB_VERSION = 1;
export const STORE_NOTIFS = 'notifications';
export const STORE_META = 'meta';

export const PAGE_SIZE = 40;
export const CHAT_PAGE_SIZE = 50;
export const SEARCH_DEBOUNCE_MS = 140;
export const SVG_NS = 'http://www.w3.org/2000/svg';

export const PIN_PBKDF2_ITERATIONS = 120000;
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_LOCKOUT_BASE_SEC = 30;
export const PIN_LOCKOUT_MAX_SEC = 300;
export const PIN_CHECK_SENTINEL = 'BG_PIN_OK_v1';

// Yerel vektör ikon geometrileri (0 dış istek, 0 telifli raster dosya)
export const ICON_GLYPHS = Object.freeze({
  whatsapp: [
    ['path', { d: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z' }],
    ['path', { d: 'M9.8 8.8c.2-.3.5-.3.7 0l.8 1.2c.2.2.1.5-.1.7l-.5.4c.4.8 1 1.4 1.8 1.8l.4-.5c.2-.2.5-.2.7-.1l1.2.8c.3.2.3.5 0 .7l-.6.6c-.4.4-1 .5-1.5.3a6.7 6.7 0 0 1-3.4-3.4c-.2-.5-.1-1.1.3-1.5l.2-.9z', fill: 'currentColor', stroke: 'none' }]
  ],
  telegram: [
    ['path', { d: 'M22 2L11 13' }],
    ['path', { d: 'M22 2L15 22l-4-9-9-4 20-7z' }]
  ],
  instagram: [
    ['rect', { x: 3, y: 3, width: 18, height: 18, rx: 5 }],
    ['circle', { cx: 12, cy: 12, r: 4 }],
    ['circle', { cx: 17.5, cy: 6.5, r: 1, fill: 'currentColor', stroke: 'none' }]
  ],
  sms: [
    ['path', { d: 'M21 12a8 8 0 0 1-8 8H7l-4 3 1.4-4.2A8 8 0 1 1 21 12z' }],
    ['circle', { cx: 9, cy: 12, r: 0.9, fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: 12, cy: 12, r: 0.9, fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: 15, cy: 12, r: 0.9, fill: 'currentColor', stroke: 'none' }]
  ],
  phone: [
    ['path', { d: 'M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z' }]
  ],
  video: [
    ['rect', { x: 2, y: 6, width: 14, height: 12, rx: 2.5 }],
    ['path', { d: 'M22 8l-6 4 6 4V8z' }]
  ],
  mail: [
    ['rect', { x: 2.5, y: 4.5, width: 19, height: 15, rx: 2.5 }],
    ['path', { d: 'M3 7l9 6 9-6' }]
  ],
  home: [
    ['path', { d: 'M3 10.5L12 3l9 7.5' }],
    ['path', { d: 'M5.5 9.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V9.5' }],
    ['path', { d: 'M9.5 21v-6h5v6' }]
  ],
  bank: [
    ['rect', { x: 2.5, y: 5, width: 19, height: 14, rx: 2.5 }],
    ['path', { d: 'M2.5 10h19' }],
    ['path', { d: 'M6.5 15h4' }]
  ],
  chart: [
    ['path', { d: 'M4 19V5' }],
    ['path', { d: 'M4 19h16' }],
    ['path', { d: 'M8 14l3-4 4 3 5-6' }]
  ],
  bag: [
    ['path', { d: 'M6 8h12l1 12H5L6 8z' }],
    ['path', { d: 'M9 8V6a3 3 0 0 1 6 0v2' }]
  ],
  box: [
    ['path', { d: 'M12 2.5l8.5 4.5v10L12 21.5 3.5 17V7L12 2.5z' }],
    ['path', { d: 'M3.5 7L12 11.5 20.5 7' }],
    ['path', { d: 'M12 11.5v10' }]
  ],
  play: [
    ['rect', { x: 2.5, y: 5, width: 19, height: 14, rx: 4 }],
    ['path', { d: 'M10 9l5.5 3-5.5 3V9z', fill: 'currentColor', stroke: 'none' }]
  ],
  music: [
    ['path', { d: 'M4 10a10 10 0 0 1 16 0' }],
    ['path', { d: 'M6.5 14a7 7 0 0 1 11 0' }],
    ['path', { d: 'M9 17.5a3.5 3.5 0 0 1 6 0' }]
  ],
  code: [
    ['circle', { cx: 6, cy: 6, r: 2.5 }],
    ['circle', { cx: 18, cy: 6, r: 2.5 }],
    ['circle', { cx: 6, cy: 18, r: 2.5 }],
    ['path', { d: 'M6 8.5v7' }],
    ['path', { d: 'M18 8.5a6.5 6.5 0 0 1-12 3' }]
  ],
  shield: [
    ['path', { d: 'M12 2.5L4 6v6c0 5 3.4 8.5 8 9.5 4.6-1 8-4.5 8-9.5V6l-8-3.5z' }],
    ['path', { d: 'M9 12l2 2 4-4' }]
  ],
  pin: [
    ['path', { d: 'M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z' }],
    ['circle', { cx: 12, cy: 10, r: 2.5 }]
  ],
  gamepad: [
    ['rect', { x: 2.5, y: 7, width: 19, height: 10, rx: 5 }],
    ['path', { d: 'M7 12h4' }],
    ['path', { d: 'M9 10v4' }],
    ['circle', { cx: 15.5, cy: 11, r: 0.9, fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: 17.5, cy: 13, r: 0.9, fill: 'currentColor', stroke: 'none' }]
  ],
  cloud: [
    ['path', { d: 'M6.5 18h11a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 8.5 3.5 3.5 0 0 0 6.5 18z' }]
  ],
  rocket: [
    ['path', { d: 'M12 3c3.5 2 5 6 5 10l-5 4-5-4c0-4 1.5-8 5-10z' }],
    ['path', { d: 'M7 13l-2.5 4 4-1' }],
    ['path', { d: 'M17 13l2.5 4-4-1' }],
    ['circle', { cx: 12, cy: 9.5, r: 1.4, fill: 'currentColor', stroke: 'none' }]
  ],
  note: [
    ['rect', { x: 4, y: 3, width: 16, height: 18, rx: 2.5 }],
    ['path', { d: 'M8 8h8M8 12h8M8 16h5' }]
  ],
  calendar: [
    ['rect', { x: 3, y: 4.5, width: 18, height: 16.5, rx: 2.5 }],
    ['path', { d: 'M3 9.5h18M8 2.5v4M16 2.5v4' }]
  ],
  spark: [
    ['path', { d: 'M12 3l2.2 6.2L20.5 12l-6.3 2.8L12 21l-2.2-6.2L3.5 12l6.3-2.8L12 3z' }]
  ],
  chat: [
    ['path', { d: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z' }]
  ],
  xlogo: [
    ['path', { d: 'M4 4l16 16' }],
    ['path', { d: 'M20 4L4 20' }]
  ],
  sticker: [
    ['path', { d: 'M15 3H6a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3h8l7-7V6a3 3 0 0 0-3-3h-3z' }],
    ['path', { d: 'M14 21v-5a2 2 0 0 1 2-2h5' }],
    ['circle', { cx: 9, cy: 10, r: 0.9, fill: 'currentColor', stroke: 'none' }],
    ['circle', { cx: 14, cy: 10, r: 0.9, fill: 'currentColor', stroke: 'none' }],
    ['path', { d: 'M9 14c1 1.1 2.2 1.5 3.5 1.1' }]
  ],
  photo: [
    ['rect', { x: 3, y: 4.5, width: 18, height: 15, rx: 2.5 }],
    ['circle', { cx: 8.5, cy: 9.5, r: 1.5 }],
    ['path', { d: 'M21 16l-5-5-8 8' }]
  ],
  mic: [
    ['rect', { x: 9, y: 3, width: 6, height: 11, rx: 3 }],
    ['path', { d: 'M5 11a7 7 0 0 0 14 0' }],
    ['path', { d: 'M12 18v3' }]
  ],
  doc: [
    ['path', { d: 'M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8L14 2.5z' }],
    ['path', { d: 'M14 2.5V8h5.5M8.5 13h7M8.5 17h5' }]
  ],
  pinSmall: [
    ['path', { d: 'M12 17v5' }],
    ['path', { d: 'M5 17h14l-1.5-5V6h1V4H5.5v2h1v6L5 17z' }]
  ],
  check: [
    ['polyline', { points: '20 6 9 17 4 12' }]
  ],
  star: [
    ['polygon', { points: '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2' }]
  ],
  trash: [
    ['polyline', { points: '3 6 5 6 21 6' }],
    ['path', { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' }],
    ['path', { d: 'M10 11v6M14 11v6' }]
  ],
  lock: [
    ['rect', { x: 4, y: 11, width: 16, height: 10, rx: 2 }],
    ['path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }]
  ]
});

export const KNOWN_APPS = Object.freeze({
  'net.whatsapp.whatsapp': { name: 'WhatsApp', color: '#1ea952', initials: 'WA', icon: 'whatsapp', messaging: true },
  'net.whatsapp.whatsappbusiness': { name: 'WhatsApp Business', color: '#128c7e', initials: 'WB', icon: 'whatsapp', messaging: true },
  'com.burbn.instagram': { name: 'Instagram', color: '#d62976', initials: 'IG', icon: 'instagram', messaging: true },
  'ph.telegra.telegraph': { name: 'Telegram', color: '#229ed9', initials: 'TG', icon: 'telegram', messaging: true },
  'com.apple.mobilesms': { name: 'Mesajlar', color: '#28cd41', initials: 'MJ', icon: 'sms', messaging: true },
  'com.facebook.messenger': { name: 'Messenger', color: '#0084ff', initials: 'MS', icon: 'chat', messaging: true },
  'com.hammerandchisel.discord': { name: 'Discord', color: '#4752c4', initials: 'DC', icon: 'gamepad', messaging: true },
  'com.toyopagroup.picaboo': { name: 'Snapchat', color: '#c4a600', initials: 'SC', icon: 'chat', messaging: true },
  'com.microsoft.teams': { name: 'Teams', color: '#4b53bc', initials: 'TM', icon: 'chat', messaging: true },
  'org.whispersystems.signal': { name: 'Signal', color: '#3a76f0', initials: 'SG', icon: 'shield', messaging: true },
  'com.tinyspeck.chatlyio': { name: 'Slack', color: '#611f69', initials: 'SL', icon: 'chat', messaging: true },
  'com.turkcell.bip': { name: 'BiP', color: '#00a1e0', initials: 'BP', icon: 'chat', messaging: true },
  'com.viber': { name: 'Viber', color: '#7360f2', initials: 'VB', icon: 'phone', messaging: true },
  'im.vector.app': { name: 'Element', color: '#0dbd8b', initials: 'EL', icon: 'chat', messaging: true },
  'jp.naver.line': { name: 'LINE', color: '#06c755', initials: 'LN', icon: 'chat', messaging: true },
  'com.tencent.xin': { name: 'WeChat', color: '#07c160', initials: 'WC', icon: 'chat', messaging: true },
  'com.skype.skype': { name: 'Skype', color: '#00aff0', initials: 'SK', icon: 'video', messaging: true },
  'com.apple.mobilemail': { name: 'Mail', color: '#0a84ff', initials: 'ML', icon: 'mail' },
  'com.microsoft.office.outlook': { name: 'Outlook', color: '#0078d4', initials: 'OL', icon: 'mail' },
  'com.apple.mobilephone': { name: 'Telefon', color: '#30d158', initials: 'TL', icon: 'phone' },
  'com.apple.facetime': { name: 'FaceTime', color: '#30d158', initials: 'FT', icon: 'video' },
  'com.apple.findmy': { name: 'Bul', color: '#30d158', initials: 'BL', icon: 'pin' },
  'com.apple.passbook': { name: 'Cüzdan', color: '#1c1c1e', initials: 'CZ', icon: 'bank' },
  'com.apple.mobilenotes': { name: 'Notlar', color: '#d9a400', initials: 'NT', icon: 'note' },
  'com.apple.reminders': { name: 'Anımsatıcılar', color: '#0a84ff', initials: 'AN', icon: 'note' },
  'com.apple.mobilecal': { name: 'Takvim', color: '#e03a3e', initials: 'TK', icon: 'calendar' },
  'com.apple.mobilesafari': { name: 'Safari', color: '#0a84ff', initials: 'SF', icon: 'pin' },
  'com.apple.news': { name: 'News', color: '#fa2d48', initials: 'NW', icon: 'note' },
  'com.apple.shortcuts': { name: 'Kestirmeler', color: '#1f6feb', initials: 'KS', icon: 'spark' },
  'com.atebits.tweetie2': { name: 'X', color: '#2f3336', initials: 'X', icon: 'xlogo' },
  'com.google.gmail': { name: 'Gmail', color: '#d93025', initials: 'GM', icon: 'mail' },
  'com.google.ios.youtube': { name: 'YouTube', color: '#e52d27', initials: 'YT', icon: 'play' },
  'com.google.maps': { name: 'Google Haritalar', color: '#1a73e8', initials: 'GH', icon: 'pin' },
  'com.google.authenticator': { name: 'Authenticator', color: '#2563eb', initials: 'AU', icon: 'shield' },
  'com.azure.authenticator': { name: 'Authenticator', color: '#0078d4', initials: 'AU', icon: 'shield' },
  'com.google.antigravity': { name: 'Antigravity', color: '#0a84ff', initials: 'AG', icon: 'rocket' },
  'com.google.photos': { name: 'Google Fotoğraflar', color: '#ea4335', initials: 'GF', icon: 'photo' },
  'com.microsoft.skydrive': { name: 'OneDrive', color: '#0078d4', initials: 'OD', icon: 'cloud' },
  'notion.id': { name: 'Notion', color: '#222428', initials: 'NO', icon: 'note' },
  'com.zhiliaoapp.musically': { name: 'TikTok', color: '#222428', initials: 'TT', icon: 'play' },
  'com.spotify.client': { name: 'Spotify', color: '#1db954', initials: 'SP', icon: 'music' },
  'com.linkedin.linkedin': { name: 'LinkedIn', color: '#0a66c2', initials: 'in', icon: 'note' },
  'com.reddit.reddit': { name: 'Reddit', color: '#ff4500', initials: 'RD', icon: 'chat' },
  'com.facebook.facebook': { name: 'Facebook', color: '#1877f2', initials: 'FB', icon: 'chat' },
  'com.openai.chat': { name: 'ChatGPT', color: '#10a37f', initials: 'AI', icon: 'spark' },
  'com.xiaomi.mihome': { name: 'Xiaomi Home', color: '#00b386', initials: 'XH', icon: 'home' },
  'com.valvesoftware.steam': { name: 'Steam', color: '#1b2838', initials: 'ST', icon: 'gamepad' },
  'com.riotgames.mobile.leagueconnect': { name: 'Riot Mobile', color: '#d13639', initials: 'RM', icon: 'gamepad' },
  'com.getmidas.app': { name: 'Midas', color: '#1d4ed8', initials: 'MD', icon: 'chart' },
  'tr.gov.saglik.enabiz': { name: 'e-Nabız', color: '#0284c7', initials: 'eN', icon: 'shield' },
  'com.dsm.trendyol': { name: 'Trendyol', color: '#f27a1a', initials: 'TY', icon: 'bag' },
  'com.trendyol.ty': { name: 'Trendyol', color: '#f27a1a', initials: 'TY', icon: 'bag' },
  'com.trendyol.trendyolgo': { name: 'Trendyol Go', color: '#f27a1a', initials: 'TG', icon: 'bag' },
  'com.hepsiburada.hepsiburada': { name: 'Hepsiburada', color: '#ff6000', initials: 'HB', icon: 'bag' },
  'com.getir.ios': { name: 'Getir', color: '#5d3ebc', initials: 'GT', icon: 'bag' },
  'com.yemeksepeti.ios': { name: 'Yemeksepeti', color: '#fa0050', initials: 'YS', icon: 'bag' },
  'com.sahibinden.sahibinden': { name: 'sahibinden', color: '#b59400', initials: 'SH', icon: 'bag' },
  'com.garanti.cepsube': { name: 'Garanti BBVA', color: '#008542', initials: 'GB', icon: 'bank' },
  'com.garantibbva.bonusflas': { name: 'BonusFlaş', color: '#008542', initials: 'BF', icon: 'bank' },
  'com.isbank.isbankcep': { name: 'İşCep', color: '#004b93', initials: 'İŞ', icon: 'bank' },
  'com.akbank.akbankdirekt': { name: 'Akbank', color: '#e30613', initials: 'AK', icon: 'bank' },
  'com.yapikredi.cep': { name: 'Yapı Kredi', color: '#004f9f', initials: 'YK', icon: 'bank' },
  'com.ziraatbank.ziraatmobil': { name: 'Ziraat Mobil', color: '#d71920', initials: 'ZM', icon: 'bank' },
  'com.enpara.enpara': { name: 'Enpara', color: '#0070ba', initials: 'EP', icon: 'bank' },
  'com.qnb.finansbank': { name: 'QNB', color: '#0a4a8f', initials: 'QN', icon: 'bank' },
  'com.denizbank.mobildeniz': { name: 'MobilDeniz', color: '#005691', initials: 'MD', icon: 'bank' },
  'com.papara.papara': { name: 'Papara', color: '#1b1b1d', initials: 'PP', icon: 'bank' },
  'tr.gov.turkiye.edevlet': { name: 'e-Devlet', color: '#d92626', initials: 'eD', icon: 'shield' },
  'com.turkcell.turkcell': { name: 'Turkcell', color: '#003a8f', initials: 'TC', icon: 'phone' },
  'com.vodafone.selfservis': { name: 'Vodafone', color: '#e60000', initials: 'VF', icon: 'phone' },
  'com.tt.oim': { name: 'Türk Telekom', color: '#0078c1', initials: 'TT', icon: 'phone' },
  'com.yurticikargo.mobil': { name: 'Yurtiçi Kargo', color: '#004e9e', initials: 'YK', icon: 'box' },
  'com.aras.araskargo': { name: 'Aras Kargo', color: '#c8102e', initials: 'AK', icon: 'box' },
  'com.mngkargo.mng': { name: 'MNG Kargo', color: '#f37021', initials: 'MK', icon: 'box' },
  'com.github.stormbreaker.prod': { name: 'GitHub', color: '#24292f', initials: 'GH', icon: 'code' }
});

export const KNOWN_BY_NAME = (() => {
  const map = Object.create(null);
  for (const [bundleId, info] of Object.entries(KNOWN_APPS)) {
    const folded = info.name.toLocaleLowerCase('tr-TR').trim();
    if (!map[folded]) map[folded] = bundleId;
  }
  map['whatsapp business'] = 'net.whatsapp.whatsappbusiness';
  map['mi home'] = 'com.xiaomi.mihome';
  map['microsoft teams'] = 'com.microsoft.teams';
  map['twitter'] = 'com.atebits.tweetie2';
  map['messages'] = 'com.apple.mobilesms';
  map['phone'] = 'com.apple.mobilephone';
  map['find my'] = 'com.apple.findmy';
  map['signal'] = 'org.whispersystems.signal';
  map['slack'] = 'com.tinyspeck.chatlyio';
  map['bip'] = 'com.turkcell.bip';
  map['viber'] = 'com.viber';
  map['element'] = 'im.vector.app';
  map['line'] = 'jp.naver.line';
  map['wechat'] = 'com.tencent.xin';
  map['skype'] = 'com.skype.skype';
  map['outlook'] = 'com.microsoft.office.outlook';
  return map;
})();

export const BADGE_PALETTE = Object.freeze([
  '#0a84ff', '#1f7a8c', '#2a9d8f', '#28a745', '#d97706',
  '#e05a2b', '#c2410c', '#0369a1', '#0f766e', '#dc2626', '#334155', '#0284c7'
]);

export const SENDER_COLORS = Object.freeze([
  '#5ac8fa', '#30d158', '#ffd60a', '#ff9f0a', '#64d2ff', '#ff6482', '#98d982', '#70a1ff'
]);
