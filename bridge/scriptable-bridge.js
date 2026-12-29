// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: blue; icon-glyph: bell;

const APP_URL = 'https://p3nnys.github.io/bildirim-gecmisi/';
const BOOKMARKS = ['BildirimGecmisi', 'Bildirim Geçmişi', 'BildirimGecmisiInbox'];
const FILES = ['logs.txt', 'inbox.txt', 'inbox.jsonl'];

function findLog() {
  const fm = FileManager.local();
  const bm = BOOKMARKS.find((n) => fm.bookmarkExists(n));
  if (!bm) return { error: 'File Bookmarks içinde "BildirimGecmisi" bulunamadı.' };
  let p = fm.bookmarkedPath(bm);
  if (fm.isDirectory(p)) {
    const f = FILES.map((n) => ({ n, p: fm.joinPath(p, n) })).find((x) => fm.fileExists(x.p) && !fm.isDirectory(x.p));
    if (!f) return { error: 'Klasörde logs.txt bulunamadı.' };
    return { fm, path: f.p, name: f.n };
  }
  return { fm, path: p, name: p.split('/').pop() || 'logs.txt' };
}

let syncing = false;
async function syncLogs(wv, silent = false) {
  if (syncing) return;
  syncing = true;
  try {
    const src = findLog();
    if (src.error) {
      await wv.evaluateJavaScript(`window.bgBridgeError && window.bgBridgeError(${JSON.stringify(src.error)})`, false);
      return;
    }
    try {
      if (src.fm.isFileStoredIniCloud && src.fm.isFileStoredIniCloud(src.path)) {
        await src.fm.downloadFileFromiCloud(src.path);
      }
    } catch (_) {}
    const text = src.fm.readString(src.path) || '';
    const opts = JSON.stringify({ source: src.name, silentIfEmpty: silent });
    await wv.evaluateJavaScript(
      `(async () => {
        const done = (v) => { if (typeof completion === 'function') completion(v); };
        try {
          for (let i = 0; i < 30 && typeof window.bgBridgeImport !== 'function'; i++) {
            await new Promise((r) => setTimeout(r, 120));
          }
          if (typeof window.bgBridgeImport !== 'function') return done({ ok: false });
          done(await window.bgBridgeImport(${JSON.stringify(text)}, ${opts}));
        } catch (e) { done({ ok: false, err: String(e) }); }
      })()`,
      true
    );
  } catch (err) {
    console.log('SYNC ERROR: ' + err);
  } finally {
    syncing = false;
  }
}

async function run() {
  const wv = new WebView();
  wv.shouldAllowRequest = (req) => {
    try {
      const u = req && req.url ? String(req.url) : '';
      if (u.startsWith('bg-bridge://sync')) {
        syncLogs(wv, false).catch((e) => console.log(e));
        return false;
      }
    } catch (_) {}
    return true;
  };

  console.log('Yükleniyor: ' + APP_URL);
  await wv.loadURL(APP_URL);

  try {
    const info = await wv.evaluateJavaScript('document.title + " | " + location.href + " | len:" + (document.body ? document.body.innerHTML.length : -1)', false);
    console.log('Sayfa durumu: ' + info);
  } catch (e) {
    console.log('Kontrol hatası: ' + e);
  }

  // WebView açıldıktan sonra köprüyü bağla ve logs.txt oku (beyaz ekran / yarış önlenir)
  Timer.schedule(0.9, false, async () => {
    try {
      await wv.evaluateJavaScript(
        `window.bgIsScriptableBridge = true; window.dispatchEvent(new Event('bg-bridge-ready'));`,
        false
      );
      await syncLogs(wv, true);
    } catch (e) {
      console.log('Timer hatası: ' + e);
    }
  });

  await wv.present(true);
}

run()
  .catch(async (err) => {
    console.log('HATA: ' + err);
    const a = new Alert();
    a.title = 'Script Hatası';
    a.message = String(err && err.stack ? err.stack : err);
    a.addAction('Tamam');
    await a.presentAlert();
  })
  .then(() => Script.complete());
