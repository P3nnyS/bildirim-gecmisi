/* Bildirim Geçmişi v0.5.0 — Sıfır bağımlılıklı istatistik hesapları, yerel SVG grafikler ve bakım yardımcıları */

import { SVG_NS } from './config.js';
import { startOfLocalDay, stripInvisible } from './utils.js';

const SHORT_DAYS_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

export function computeArchiveStats(records, now = Date.now()) {
  const todayStart = startOfLocalDay(now);
  const daily = [];
  const dayIndexByTs = new Map();

  for (let i = 6; i >= 0; i--) {
    const dayTs = startOfLocalDay(todayStart - i * 86400000 + 43200000);
    const d = new Date(dayTs);
    const entry = {
      dayTs,
      label: i === 0 ? 'Bugün' : SHORT_DAYS_TR[d.getDay()],
      count: 0,
      isToday: i === 0
    };
    dayIndexByTs.set(dayTs, daily.length);
    daily.push(entry);
  }

  const hourly = new Array(24).fill(0);
  let unread = 0;
  let starred = 0;
  let otp = 0;
  let media = 0;
  let links = 0;
  let timedCount = 0;

  for (const r of records) {
    if (r.unread) unread++;
    if (r.starred) starred++;
    if (r._otp) otp++;
    if (r._media) media++;
    if (r._hasLink) links++;

    if (!r.tsMissing && Number.isFinite(r.ts)) {
      timedCount++;
      const dStart = startOfLocalDay(r.ts);
      const idx = dayIndexByTs.get(dStart);
      if (idx !== undefined) daily[idx].count++;
      const hr = new Date(r.ts).getHours();
      if (hr >= 0 && hr <= 23) hourly[hr]++;
    }
  }

  const maxDaily = daily.reduce((m, d) => Math.max(m, d.count), 0);
  const maxHourly = hourly.reduce((m, c) => Math.max(m, c), 0);
  let peakHour = -1;
  if (maxHourly > 0) peakHour = hourly.indexOf(maxHourly);

  return {
    total: records.length,
    timedCount,
    unread,
    starred,
    otp,
    media,
    links,
    daily,
    maxDaily,
    hourly,
    maxHourly,
    peakHour
  };
}

// Bakım: özet gürültüsü ("5 sohbetten yeni mesajlar") ve tamamen boş kayıtları bulur
export function findCleanupCandidates(records) {
  const ids = [];
  let summaryCount = 0;
  let emptyCount = 0;

  for (const r of records) {
    const hasContent = Boolean(stripInvisible(r.title) || stripInvisible(r.subtitle) || stripInvisible(r.body));
    if (!hasContent) {
      ids.push(r.id);
      emptyCount++;
    } else if (r._isSummary) {
      ids.push(r.id);
      summaryCount++;
    }
  }

  return { ids, summaryCount, emptyCount };
}

function elSvg(tag, attrs = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, String(v));
  }
  return node;
}

export function renderWeeklyBarChartSvg(daily, maxDaily) {
  const width = 336;
  const height = 118;
  const padX = 10;
  const topPad = 20;
  const bottomPad = 24;
  const chartH = height - topPad - bottomPad;
  const slotW = (width - padX * 2) / Math.max(1, daily.length);
  const barW = Math.min(28, slotW - 12);
  const denom = Math.max(1, maxDaily);

  const svg = elSvg('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'stats-chart-svg',
    role: 'img',
    'aria-label': 'Son 7 gün bildirim yoğunluğu grafiği'
  });

  // Taban çizgisi
  svg.appendChild(elSvg('line', {
    x1: padX,
    y1: topPad + chartH,
    x2: width - padX,
    y2: topPad + chartH,
    class: 'chart-axis'
  }));

  daily.forEach((d, idx) => {
    const cx = padX + slotW * idx + slotW / 2;
    const rawH = d.count > 0 ? Math.max(6, Math.round((d.count / denom) * chartH)) : 3;
    const x = cx - barW / 2;
    const y = topPad + chartH - rawH;

    svg.appendChild(elSvg('rect', {
      x: x.toFixed(1),
      y: y.toFixed(1),
      width: barW.toFixed(1),
      height: rawH.toFixed(1),
      rx: 5,
      class: d.count === 0 ? 'chart-bar-empty' : (d.isToday ? 'chart-bar-today' : 'chart-bar')
    }));

    if (d.count > 0) {
      const valTxt = elSvg('text', {
        x: cx.toFixed(1),
        y: Math.max(11, y - 5).toFixed(1),
        'text-anchor': 'middle',
        class: d.isToday ? 'chart-val-today' : 'chart-val'
      });
      valTxt.textContent = String(d.count);
      svg.appendChild(valTxt);
    }

    const lblTxt = elSvg('text', {
      x: cx.toFixed(1),
      y: height - 7,
      'text-anchor': 'middle',
      class: d.isToday ? 'chart-lbl-today' : 'chart-lbl'
    });
    lblTxt.textContent = d.label;
    svg.appendChild(lblTxt);
  });

  return svg;
}

export function renderHourlyChartSvg(hourly, maxHourly) {
  const width = 336;
  const height = 74;
  const padX = 6;
  const topPad = 8;
  const bottomPad = 18;
  const chartH = height - topPad - bottomPad;
  const slotW = (width - padX * 2) / 24;
  const barW = Math.max(4, slotW - 3);
  const denom = Math.max(1, maxHourly);

  const svg = elSvg('svg', {
    viewBox: `0 0 ${width} ${height}`,
    class: 'stats-chart-svg',
    role: 'img',
    'aria-label': 'Saatlik bildirim dağılımı grafiği'
  });

  hourly.forEach((cnt, hr) => {
    const x = padX + slotW * hr + (slotW - barW) / 2;
    const h = cnt > 0 ? Math.max(5, Math.round((cnt / denom) * chartH)) : 2;
    const y = topPad + chartH - h;
    const isPeak = maxHourly > 0 && cnt === maxHourly;

    svg.appendChild(elSvg('rect', {
      x: x.toFixed(1),
      y: y.toFixed(1),
      width: barW.toFixed(1),
      height: h.toFixed(1),
      rx: 2,
      class: cnt === 0 ? 'chart-bar-empty' : (isPeak ? 'chart-bar-today' : 'chart-bar-soft')
    }));

    if (hr === 0 || hr === 6 || hr === 12 || hr === 18 || hr === 23) {
      const lbl = elSvg('text', {
        x: (x + barW / 2).toFixed(1),
        y: height - 4,
        'text-anchor': 'middle',
        class: 'chart-lbl'
      });
      lbl.textContent = String(hr).padStart(2, '0');
      svg.appendChild(lbl);
    }
  });

  return svg;
}
