// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: bell;

/*
 * Bildirim Geçmişi v0.4.0 — Scriptable Sıfır-Dokunuş Köprüsü
 *
 * Kurulum:
 * 1. App Store'dan ücretsiz "Scriptable" uygulamasını kur.
 * 2. Bu dosyanın içeriğini yeni bir Scriptable scripti olarak yapıştır (adını "Bildirim Geçmişi" yap).
 * 3. Scriptable → Ayarlar → File Bookmarks kısmından
 *    `BildirimGecmisiInbox` adıyla `iPhone'umda/BildirimGecmisi/inbox.jsonl` (veya klasörü) ekle.
 * 4. iOS Kestirmeler Otomasyonu'nda bildirimleri `inbox.jsonl` dosyasına ekle.
 * 5. Kestirmeler'de "Ana Ekrana Ekle" ile bu Scriptable scriptini Ana Ekran ikonu yap.
 *
 * Çalışma şekli:
 * - İkona dokunulduğunda inbox.jsonl doğrudan dosya sisteminden okunur (Safari/URL limiti yok).
 * - Uygulama arayüzü tam ekran WebView içinde açılır ve veriler `window.bgBridgeImport(text)`
 *   üzerinden doğrudan yerel IndexedDB veritabanına aktarılır.
 * - Aktarım onaylandığında (ve kilitli değilse) inbox.jsonl otomatik temizlenir.
 */

const APP_URL = 'https://p3nnys.github.io/bildirim-gecmisi/';
const BOOKMARK_NAME = 'BildirimGecmisiInbox';
const FALLBACK_FILENAME = 'inbox.jsonl';

async function readInbox() {
  const fm = FileManager.local();
  if (!fm.bookmarkExists(BOOKMARK_NAME)) {
    return { path: null, text: '', fm };
  }
  let targetPath = fm.bookmarkedPath(BOOKMARK_NAME);
  if (fm.isDirectory(targetPath)) {
    targetPath = fm.joinPath(targetPath, FALLBACK_FILENAME);
  }
  if (!fm.fileExists(targetPath)) {
    return { path: targetPath, text: '', fm };
  }
  const text = fm.readString(targetPath) || '';
  return { path: targetPath, text, fm };
}

async function main() {
  const inbox = await readInbox();
  const wv = new WebView();
  await wv.loadURL(APP_URL);

  if (inbox.text.trim()) {
    const escaped = JSON.stringify(inbox.text);
    const res = await wv.evaluateJavaScript(
      `(async () => {
        if (typeof window.bgBridgeImport !== 'function') return { ok: false, reason: 'no-hook' };
        return await window.bgBridgeImport(${escaped});
      })()`,
      true
    );
    // Yalnızca gerçek aktarım tamamlandığında dosyayı temizle (kilitliyken veri kaybı olmasın)
    if (res && res.ok && !res.locked && inbox.path) {
      inbox.fm.writeString(inbox.path, '');
    }
  }

  await wv.present(true);
}

await main();
Script.complete();
