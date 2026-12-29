/* Bildirim Geçmişi v0.4.0 — Çevrimdışı güvenli Service Worker ve sürüm kontrolü */

import { APP_VERSION } from './config.js';
import { compareSemver } from './utils.js';

let reloadingForSw = false;

export function registerServiceWorker({ onUpdateReady, onStatusChange }) {
  if (!('serviceWorker' in navigator)) {
    onStatusChange?.('Bu tarayıcı çevrimdışı önbelleği desteklemiyor.');
    return;
  }
  if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
    onStatusChange?.('Çevrimdışı mod HTTPS / GitHub Pages üzerinde aktif olur.');
    return;
  }

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadingForSw) return;
    reloadingForSw = true;
    location.reload();
  });

  navigator.serviceWorker.register('./sw.js', { scope: './' })
    .then((reg) => {
      reg.update().catch(() => {});
      if (reg.waiting && navigator.serviceWorker.controller) {
        onUpdateReady?.(reg.waiting, 'Yeni sürüm indirildi · Yenile');
      }
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            onUpdateReady?.(nw, 'Yeni sürüm hazır · Yenile');
          }
        });
      });
      onStatusChange?.(`Çevrimdışı önbellek aktif (v${APP_VERSION}) · İnternetsiz çalışır.`);
    })
    .catch(() => {
      onStatusChange?.('Çevrimdışı önbellek kaydedilemedi.');
    });
}

export async function checkForAppUpdate({ manual = false, onNewVersion, onToast } = {}) {
  if (!location.protocol.startsWith('http')) {
    if (manual) onToast?.('Sürüm kontrolü HTTPS / GitHub Pages’te çalışır.');
    return false;
  }
  try {
    const res = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) throw new Error('status');
    const data = await res.json();
    if (data && data.version && compareSemver(data.version, APP_VERSION) > 0) {
      onNewVersion?.(data.version);
      if (manual) onToast?.(`Yeni sürüm bulundu: v${data.version}`);
      return true;
    }
    if (manual) onToast?.(`Güncelsin (v${APP_VERSION}).`);
    return false;
  } catch (_) {
    if (manual) onToast?.('Çevrimdışı olduğun için kontrol edilemedi.');
    return false;
  }
}

// Çevrimdışıyken ASLA önbelleği silmez; yeni SW hazırsa kontrollü geçiş yapar
export async function applyAppUpdate(waitingSw, onToast) {
  if (waitingSw) {
    reloadingForSw = false;
    waitingSw.postMessage({ type: 'SKIP_WAITING' });
    // Nadiren controllerchange tetiklenmezse güvenli yedek zaman aşımı
    setTimeout(() => {
      if (!reloadingForSw && navigator.onLine !== false) {
        reloadingForSw = true;
        location.reload();
      }
    }, 1500);
    return;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    onToast?.('Çevrimdışısın — güncellemek için internet bağlantısı gerekli.');
    return;
  }

  try {
    const probe = await fetch(`./version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!probe.ok) throw new Error('network');
  } catch (_) {
    onToast?.('Sunucuya ulaşılamadı; mevcut çevrimdışı sürüm korundu.');
    return;
  }

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update();
        if (reg.waiting) {
          reloadingForSw = false;
          reg.waiting.postMessage({ type: 'SKIP_WAITING' });
          return;
        }
      }
    }
  } catch (_) {}

  location.reload();
}
