// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: bell;

/*
 * Bildirim Geçmişi v0.4.1 — %100 Yerel ve Ücretsiz Scriptable Köprüsü
 *
 * Kurulum (3 adım):
 * 1. Bu kodu Scriptable uygulamasında yeni bir scripte yapıştır (adını "Bildirim Geçmişi" yap).
 * 2. Scriptable → Ayarlar (sol üst çark) → File Bookmarks → "+" ile
 *    `BildirimGecmisi` adında `iPhone'umda → Bildirim Geçmişi` klasörünü (veya logs.txt dosyasını) ekle.
 * 3. Script'e basılı tutup "Share" / Paylaş veya Kestirmeler üzerinden Ana Ekran ikonu olarak ekle.
 *
 * Çalışma şekli:
 * - Başka uygulamaya atmaz, dosya seçtirmez, sunucu kullanmaz (%100 cihaz içi).
 * - Uygulama açıldığında VE içerideki "Güncelle" düğmesine bastığında logs.txt dosyasını
 *   ekrandan çıkmadan canlı okuyup doğrudan yerel IndexedDB veritabanına aktarır.
 * - Güvenlik için logs.txt dosyasını ASLA silmez; uygulama tekrar eden satırları otomatik ayıklar.
 */

const APP_URL = 'https://p3nnys.github.io/bildirim-gecmisi/';
const BOOKMARK_CANDIDATES = ['BildirimGecmisi', 'Bildirim Geçmişi', 'BildirimGecmisiInbox'];
const FILE_CANDIDATES = ['logs.txt', 'inbox.txt', 'inbox.jsonl'];

function resolveSourceFile() {
  const fm = FileManager.local();
  let bookmarkName = null;
  for (const name of BOOKMARK_CANDIDATES) {
    if (fm.bookmarkExists(name)) {
      bookmarkName = name;
      break;
    }
  }
  if (!bookmarkName) {
    return { ok: false, reason: 'missing-bookmark' };
  }

  let targetPath = fm.bookmarkedPath(bookmarkName);
  let filename = targetPath.split('/').pop() || 'logs.txt';

  if (fm.isDirectory(targetPath)) {
    let found = null;
    for (const candidate of FILE_CANDIDATES) {
      const p = fm.joinPath(targetPath, candidate);
      if (fm.fileExists(p) && !fm.isDirectory(p)) {
        found = { path: p, name: candidate };
        break;
      }
    }
    if (!found) {
      return { ok: false, reason: 'missing-file', folder: targetPath };
    }
    targetPath = found.path;
    filename = found.name;
  }

  return { ok: true, fm, path: targetPath, name: filename };
}

async function readLocalLog() {
  const src = resolveSourceFile();
  if (!src.ok) return src;

  try {
    if (typeof src.fm.isFileStoredIniCloud === 'function' && src.fm.isFileStoredIniCloud(src.path)) {
      await src.fm.downloadFileFromiCloud(src.path);
    }
  } catch (_) {}

  try {
    const text = src.fm.readString(src.path);
    return { ok: true, text: text || '', name: src.name };
  } catch (err) {
    return { ok: false, reason: 'read-error', message: String(err && err.message ? err.message : err) };
  }
}

async function notifyWebError(wv, msg) {
  const safeMsg = JSON.stringify(msg);
  try {
    await wv.evaluateJavaScript(
      `if (typeof window.bgBridgeError === 'function') window.bgBridgeError(${safeMsg});`,
      false
    );
  } catch (_) {}
}

let syncInFlight = false;

async function syncLogsToWebView(wv, { silentIfEmpty = false } = {}) {
  if (syncInFlight) return;
  syncInFlight = true;
  try {
    const res = await readLocalLog();
    if (!res.ok) {
      if (res.reason === 'missing-bookmark') {
        await notifyWebError(
          wv,
          'Scriptable → Ayarlar → File Bookmarks içine "BildirimGecmisi" adıyla logs.txt klasörünü ekle.'
        );
      } else if (res.reason === 'missing-file') {
        await notifyWebError(
          wv,
          'Klasörde logs.txt bulunamadı. Önce 1 bildirim gelsin veya dosya yolunu kontrol et.'
        );
      } else {
        await notifyWebError(wv, `Dosya okunamadı: ${res.message || 'bilinmeyen hata'}`);
      }
      return;
    }

    const text = res.text || '';
    const safeText = JSON.stringify(text);
    const safeOpts = JSON.stringify({ source: res.name, silentIfEmpty });

    await wv.evaluateJavaScript(
      `(async () => {
        const done = (val) => { if (typeof completion === 'function') completion(val); };
        try {
          for (let i = 0; i < 30; i++) {
            if (typeof window.bgBridgeImport === 'function') break;
            await new Promise((r) => setTimeout(r, 120));
          }
          if (typeof window.bgBridgeImport !== 'function') {
            done({ ok: false, reason: 'no-hook' });
            return;
          }
          const out = await window.bgBridgeImport(${safeText}, ${safeOpts});
          done(out);
        } catch (err) {
          done({ ok: false, reason: String(err && err.message ? err.message : err) });
        }
      })()`,
      true
    );
  } finally {
    syncInFlight = false;
  }
}

async function main() {
  const srcCheck = resolveSourceFile();
  if (!srcCheck.ok && srcCheck.reason === 'missing-bookmark') {
    const alert = new Alert();
    alert.title = 'Yer imi (File Bookmark) gerekli';
    alert.message =
      'Scriptable → Ayarlar (çark) → File Bookmarks → "+" ile\n\nAd: BildirimGecmisi\nKonum: iPhone’umda → Bildirim Geçmişi klasörü (veya logs.txt)\n\nekleyip tekrar aç.';
    alert.addAction('Tamam');
    await alert.presentAlert();
  }

  const wv = new WebView();

  // Uygulama içindeki "Güncelle" düğmesi bg-bridge://sync çağırır; sayfa değişmeden canlı senkron yapar
  wv.shouldAllowRequest = (req) => {
    const url = req && req.url ? String(req.url) : '';
    if (url.startsWith('bg-bridge://sync')) {
      syncLogsToWebView(wv, { silentIfEmpty: false }).catch(() => {});
      return false;
    }
    return true;
  };

  await wv.loadURL(APP_URL);

  // Köprü hazır bayrağını uygulamaya bildir
  try {
    await wv.evaluateJavaScript(
      `window.bgIsScriptableBridge = true;
       window.dispatchEvent(new Event('bg-bridge-ready'));`,
      false
    );
  } catch (_) {}

  // Açılışta logs.txt içeriğini hemen çek (dosyayı silmeden güvenli aktar)
  syncLogsToWebView(wv, { silentIfEmpty: true }).catch(() => {});

  await wv.present(true);
}

await main();
Script.complete();
