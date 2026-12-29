/* Bildirim Geçmişi v0.4.0 — Güvenli DOM bileşenleri, Türkçe arama vurgulama ve iOS dokunma jestleri */

import { ICON_GLYPHS, SVG_NS } from './config.js';
import { trFold, getColorForLabel, getInitials } from './utils.js';

export function createSvgGlyph(name, size) {
  const shapes = ICON_GLYPHS[name];
  if (!shapes) return null;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  if (size) {
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
  }
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  for (const [tag, attrs] of shapes) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    svg.appendChild(node);
  }
  return svg;
}

// Türkçe karakter uzunluk değişimlerine (ör. 'İ' -> 'i\u0307') dayanıklı güvenli <mark> vurgulama
function buildFoldIndexMap(str) {
  let folded = '';
  const origStarts = [];
  const origEnds = [];
  let offset = 0;
  for (const ch of str) {
    const nextOffset = offset + ch.length;
    const f = ch.toLocaleLowerCase('tr-TR');
    for (let i = 0; i < f.length; i++) {
      origStarts.push(offset);
      origEnds.push(nextOffset);
    }
    folded += f;
    offset = nextOffset;
  }
  return { folded, origStarts, origEnds };
}

export function appendHighlightedText(container, text, rawQuery) {
  const s = String(text ?? '');
  const q = trFold(rawQuery);
  if (!q || !s) {
    container.appendChild(document.createTextNode(s));
    return;
  }

  const { folded, origStarts, origEnds } = buildFoldIndexMap(s);
  let pos = 0;
  let lastOrigEnd = 0;
  let found = false;

  while (pos <= folded.length - q.length) {
    const idx = folded.indexOf(q, pos);
    if (idx === -1) break;
    found = true;
    const matchOrigStart = origStarts[idx];
    const matchOrigEnd = origEnds[idx + q.length - 1];
    if (matchOrigStart > lastOrigEnd) {
      container.appendChild(document.createTextNode(s.slice(lastOrigEnd, matchOrigStart)));
    }
    const mark = document.createElement('mark');
    mark.className = 'search-hl';
    mark.textContent = s.slice(matchOrigStart, matchOrigEnd);
    container.appendChild(mark);
    lastOrigEnd = matchOrigEnd;
    pos = idx + q.length;
  }

  if (!found) {
    container.appendChild(document.createTextNode(s));
    return;
  }
  if (lastOrigEnd < s.length) {
    container.appendChild(document.createTextNode(s.slice(lastOrigEnd)));
  }
}

export function buildMatchSnippet(text, rawQuery, leadChars = 16) {
  const s = String(text ?? '');
  const q = trFold(rawQuery);
  if (!q || s.length <= 36) return s;
  const { folded, origStarts } = buildFoldIndexMap(s);
  const idx = folded.indexOf(q);
  if (idx === -1) return s;
  const matchStart = origStarts[idx];
  if (matchStart <= 20) return s;
  let cut = Math.max(0, matchStart - leadChars);
  const nextSpace = s.indexOf(' ', cut);
  if (nextSpace !== -1 && nextSpace < matchStart - 4) cut = nextSpace + 1;
  return `…${s.slice(cut)}`;
}

export function appendTextWithSafeLinks(container, text, rawQuery = '') {
  const s = String(text || '');
  const regex = /(https?:\/\/[^\s<>"{}|\\^`[\]]+)/gi;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(s)) !== null) {
    if (match.index > lastIndex) {
      appendHighlightedText(container, s.slice(lastIndex, match.index), rawQuery);
    }
    const rawUrl = match[1].replace(/[.,;:!?)]+$/, '');
    const trailing = match[1].slice(rawUrl.length);
    try {
      const parsed = new URL(rawUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        const a = document.createElement('a');
        a.href = parsed.href;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.className = 'msg-link';
        appendHighlightedText(a, rawUrl, rawQuery);
        a.addEventListener('click', (ev) => ev.stopPropagation());
        container.appendChild(a);
      } else {
        appendHighlightedText(container, rawUrl, rawQuery);
      }
    } catch (_) {
      appendHighlightedText(container, rawUrl, rawQuery);
    }
    if (trailing) appendHighlightedText(container, trailing, rawQuery);
    lastIndex = match.index + match[1].length;
  }
  if (lastIndex < s.length) {
    appendHighlightedText(container, s.slice(lastIndex), rawQuery);
  }
}

export function createBadge(meta) {
  const b = document.createElement('span');
  b.className = 'app-badge';
  b.style.backgroundColor = meta.color;
  const glyph = meta.icon ? createSvgGlyph(meta.icon) : null;
  if (glyph) b.appendChild(glyph);
  else b.textContent = meta.initials;
  b.setAttribute('aria-hidden', 'true');
  return b;
}

export function createChatAvatar(chat) {
  const wrap = document.createElement('div');
  wrap.className = 'avatar-wrap';
  wrap.setAttribute('aria-hidden', 'true');

  const circle = document.createElement('span');
  circle.className = 'avatar-circle';
  if (chat.meta.messaging) {
    circle.style.backgroundColor = getColorForLabel(chat.chatTitle);
    circle.textContent = getInitials(chat.chatTitle);
  } else {
    circle.style.backgroundColor = chat.meta.color;
    const glyph = chat.meta.icon ? createSvgGlyph(chat.meta.icon) : null;
    if (glyph) circle.appendChild(glyph);
    else circle.textContent = chat.meta.initials;
  }
  wrap.appendChild(circle);

  if (chat.meta.messaging) {
    const pip = document.createElement('span');
    pip.className = 'avatar-app-pip';
    pip.style.backgroundColor = chat.meta.color;
    const pipGlyph = chat.meta.icon ? createSvgGlyph(chat.meta.icon) : null;
    if (pipGlyph) pip.appendChild(pipGlyph);
    else pip.textContent = chat.meta.initials;
    wrap.appendChild(pip);
  }

  return wrap;
}

export function createMediaCardElement(media) {
  const card = document.createElement('div');
  card.className = 'media-card';
  const iconBox = document.createElement('span');
  iconBox.className = media.tone ? `media-icon ${media.tone}` : 'media-icon';
  const glyph = createSvgGlyph(media.icon, 16);
  if (glyph) iconBox.appendChild(glyph);
  const meta = document.createElement('div');
  meta.className = 'media-meta';
  const lbl = document.createElement('span');
  lbl.className = 'media-label';
  lbl.textContent = media.label;
  meta.appendChild(lbl);
  if (media.note) {
    const note = document.createElement('span');
    note.className = 'media-note';
    note.textContent = media.note;
    meta.appendChild(note);
  }
  card.append(iconBox, meta);
  return card;
}

export function formatPreviewBody(rec) {
  if (rec._sender && rec.body && trFold(rec._sender) === trFold(rec.body)) {
    return rec._sender;
  }
  if (rec._media && rec.body.length <= 42) {
    return rec._media.label;
  }
  return rec.body || rec.title || '(İçerik boş)';
}

// --- iOS Sol Kenardan Sağa Kaydırarak Geri Dönüş ---

export function attachEdgeSwipeBack(container, isActive, onBack) {
  let tracking = false;
  let decided = false;
  let startX = 0;
  let startY = 0;
  let currentDx = 0;

  container.addEventListener('touchstart', (ev) => {
    if (!isActive() || ev.touches.length !== 1) return;
    const t = ev.touches[0];
    if (t.clientX > 28) return; // Sadece sol kenardan başlasın
    tracking = true;
    decided = false;
    startX = t.clientX;
    startY = t.clientY;
    currentDx = 0;
  }, { passive: true });

  container.addEventListener('touchmove', (ev) => {
    if (!tracking || ev.touches.length !== 1) return;
    const t = ev.touches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    if (!decided) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
        tracking = false;
        return;
      }
      if (dx > 12) {
        decided = true;
        container.classList.add('swipe-back-dragging');
      } else {
        return;
      }
    }
    currentDx = Math.max(0, Math.min(dx, 140));
    container.style.transform = `translate3d(${currentDx}px, 0, 0)`;
    container.style.opacity = String(Math.max(0.75, 1 - currentDx / 480));
  }, { passive: true });

  const finish = () => {
    if (!tracking) return;
    const shouldBack = decided && currentDx >= 72;
    tracking = false;
    decided = false;
    container.classList.remove('swipe-back-dragging');
    container.style.transform = '';
    container.style.opacity = '';
    if (shouldBack) onBack();
  };

  container.addEventListener('touchend', finish, { passive: true });
  container.addEventListener('touchcancel', finish, { passive: true });
}

// --- Satır İçi Sola Kaydırma Aksiyonları (Okundu / Yıldızla / Sil) ---

let currentlyOpenSwipe = null;

export function closeAnyOpenSwipe() {
  if (currentlyOpenSwipe) {
    currentlyOpenSwipe();
    currentlyOpenSwipe = null;
  }
}

export function createSwipeableRow(contentBtn, actions) {
  const wrap = document.createElement('div');
  wrap.className = 'swipe-row';

  const tray = document.createElement('div');
  tray.className = 'swipe-actions';
  tray.setAttribute('aria-hidden', 'true');

  const widthPerBtn = 62;
  const maxOpen = actions.length * widthPerBtn;

  const closeRow = () => {
    contentBtn.style.transform = '';
    wrap.classList.remove('is-open');
    tray.setAttribute('aria-hidden', 'true');
    if (currentlyOpenSwipe === closeRow) currentlyOpenSwipe = null;
  };

  for (const act of actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `swipe-action-btn ${act.tone || ''}`;
    b.setAttribute('aria-label', act.label);
    const g = act.icon ? createSvgGlyph(act.icon, 16) : null;
    if (g) b.appendChild(g);
    const sp = document.createElement('span');
    sp.textContent = act.shortLabel || act.label;
    b.appendChild(sp);
    b.addEventListener('click', (ev) => {
      ev.stopPropagation();
      closeRow();
      act.onClick();
    });
    tray.appendChild(b);
  }

  let startX = 0;
  let startY = 0;
  let tracking = false;
  let horizontal = false;
  let baseOffset = 0;
  let lastOffset = 0;
  let suppressClick = false;

  contentBtn.addEventListener('click', (ev) => {
    if (suppressClick) {
      ev.preventDefault();
      ev.stopPropagation();
      suppressClick = false;
      return;
    }
    if (wrap.classList.contains('is-open')) {
      ev.preventDefault();
      ev.stopPropagation();
      closeRow();
    }
  }, true);

  contentBtn.addEventListener('touchstart', (ev) => {
    if (ev.touches.length !== 1) return;
    if (currentlyOpenSwipe && currentlyOpenSwipe !== closeRow) {
      currentlyOpenSwipe();
    }
    const t = ev.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    tracking = true;
    horizontal = false;
    baseOffset = wrap.classList.contains('is-open') ? -maxOpen : 0;
    lastOffset = baseOffset;
  }, { passive: true });

  contentBtn.addEventListener('touchmove', (ev) => {
    if (!tracking || ev.touches.length !== 1) return;
    const t = ev.touches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    if (!horizontal) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        tracking = false;
        return;
      }
      if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
        horizontal = true;
        wrap.classList.add('is-dragging');
      } else {
        return;
      }
    }
    const next = Math.max(-maxOpen - 18, Math.min(0, baseOffset + dx));
    lastOffset = next;
    contentBtn.style.transform = `translate3d(${next}px, 0, 0)`;
  }, { passive: true });

  const endTouch = () => {
    if (!tracking) return;
    tracking = false;
    wrap.classList.remove('is-dragging');
    if (!horizontal) return;
    horizontal = false;
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 120);

    if (lastOffset < -maxOpen * 0.42) {
      contentBtn.style.transform = `translate3d(${-maxOpen}px, 0, 0)`;
      wrap.classList.add('is-open');
      tray.setAttribute('aria-hidden', 'false');
      currentlyOpenSwipe = closeRow;
    } else {
      closeRow();
    }
  };

  contentBtn.addEventListener('touchend', endTouch, { passive: true });
  contentBtn.addEventListener('touchcancel', endTouch, { passive: true });

  wrap.append(tray, contentBtn);
  return wrap;
}

// --- iOS Dostu Paylaş / İndir ---

export async function shareOrDownloadFile(filename, content, mime) {
  try {
    if (typeof File === 'function' && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      const file = new File([content], filename, { type: mime });
      if (typeof navigator.canShare !== 'function' || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return 'shared';
      }
    }
  } catch (err) {
    // Kullanıcı paylaşım sayfasını kapattıysa sessizce iptal say
    if (err && err.name === 'AbortError') return 'cancelled';
  }

  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'downloaded';
}
