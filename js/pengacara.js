/* Teks Pengacara / Run of Show — enjin bacaan podium.
   Data daripada data/pengacara.json (dibina oleh scripts/bina-pengacara.py).
   Tiada rangkaian luar, tiada eval, tiada innerHTML daripada teks mentah. */

const KEY = 'skripMC:';
const main = document.getElementById('skrip');
const toolbar = document.querySelector('.skrip-toolbar');
const tablist = document.querySelector('.skrip-tablist');
const jumpSel = document.getElementById('skrip-jump');
const currentChip = document.getElementById('skrip-current');
const percentBtn = document.getElementById('skrip-percent');
const resetDlg = document.getElementById('reset-dialog');

const FOCUS_OK = new Set(['all', 'MC1', 'MC2']);
const STYLE_OK = new Set(['dim', 'collapse']);

const mem = Object.create(null);

function readRaw(k) {
  try {
    const v = localStorage.getItem(KEY + k);
    return v == null ? (mem[k] ?? null) : v;
  } catch (e) {
    return mem[k] ?? null;
  }
}

function writeRaw(k, v) {
  mem[k] = v;
  try { localStorage.setItem(KEY + k, v); } catch (e) { /* mod peribadi */ }
}

function loadJSON(k, fallback) {
  const raw = readRaw(k);
  if (raw == null) return fallback;
  try {
    const v = JSON.parse(raw);
    return v == null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}

function saveJSON(k, v) {
  writeRaw(k, JSON.stringify(v));
}

function validScale(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0.05 ? n : 1;
}

const state = {
  scale: validScale(loadJSON('scale', 1)),
  focus: FOCUS_OK.has(loadJSON('focus', 'all')) ? loadJSON('focus', 'all') : 'all',
  uninvolved: STYLE_OK.has(loadJSON('uninvolved', 'dim')) ? loadJSON('uninvolved', 'dim') : 'dim',
  checks: {},
  lastSegment: typeof loadJSON('lastSegment', '') === 'string' ? loadJSON('lastSegment', '') : '',
  activeFail: 1,
  currentEl: null,
  resetGroup: null
};

/* ---------- Utiliti teks ---------- */

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

const ARABIC_RANGE = '\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF';
const ARABIC_ONE = new RegExp('[' + ARABIC_RANGE + ']', 'g');
const ARABIC_RUN = new RegExp('[' + ARABIC_RANGE + ']+(?:[ \\t\\n]+[' + ARABIC_RANGE + ']+)*', 'g');
const SENTINEL = /\u0000(\d+)\u0000/g;

function isArabicOnly(text) {
  const ar = (String(text).match(ARABIC_ONE) || []).length;
  const lat = (String(text).match(/[A-Za-z]/g) || []).length;
  return ar >= 3 && ar > lat;
}

/* Tukar sintaks inline kepada HTML. Teks di-escape dahulu; hanya tag
   yang dijana di sini yang masuk ke DOM. */
function inline(raw, opts = {}) {
  let s = String(raw == null ? '' : raw);
  const tokens = [];
  const stash = html => {
    tokens.push(html);
    return '\u0000' + (tokens.length - 1) + '\u0000';
  };
  const SAH_PH = {
    '[SAHKAN NAMA PERASMI]': 'perasmi',
    '[SAHKAN NAMA PENGERUSI MAJLIS]': 'pengerusi-majlis',
    '[PENYAMPAI: SAHKAN]': 'penyampai-hadiah',
    '[TEKS DOA: SAHKAN]': 'teks-doa',
    '[AYAT/SURAH: SAHKAN]': 'ayat-surah',
    '[TAJUK VIDEO: SAHKAN]': 'tajuk-video',
    '[TAJUK PERSEMBAHAN: SAHKAN]': 'tajuk-persembahan',
    '[SAHKAN URUTAN LAGU]': 'urutan-lagu',
    '[SAHKAN URUTAN PANGGILAN]': 'urutan-panggilan'
  };
  const ph = text => {
    const key = String(text).toUpperCase().replace(/\s+/g, ' ').trim();
    let id = SAH_PH[key] || '';
    if (!id && key.indexOf('PENGGANTI JURUGAMBAR') >= 0) id = 'pengganti-jurugambar';
    return '<span class="ph"' + (id ? ' data-sahkan="' + id + '"' : '') + '>' + esc(text) + '</span>';
  };

  // Kod sebaris; kod yang mengandungi hanya [PLACEHOLDER] jadi lencana.
  s = s.replace(/`([^`]+)`/g, (_, code) => {
    const t = code.trim();
    if (/^\[[^\]]+\]$/.test(t)) return stash(ph(t));
    return stash('<code>' + esc(code) + '</code>');
  });

  // Placeholder pengesahan / cadangan.
  s = s.replace(/\[(?:SAHKAN|CADANGAN|PENYAMPAI|TEKS DOA|TAJUK VIDEO|TAJUK PERSEMBAHAN|AYAT\/SURAH|SEBUT NAMA)[^\]]*\]/gi,
    m => stash(ph(m)));

  s = esc(s);

  if (opts.arabic !== false) {
    s = s.replace(ARABIC_RUN, m => '<span class="ar" lang="ar" dir="rtl">' + m + '</span>');
  }

  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\((\d+\/22)\)/g, '<span class="grad-no">($1)</span>');
  s = s.replace(SENTINEL, (_, i) => tokens[+i] ?? '');
  return s;
}

function parasHtml(paras, cls) {
  return paras.map(p => {
    const ar = isArabicOnly(p);
    return '<p' + (cls ? ' class="' + cls + (ar ? ' ar-only' : '') + '"' : (ar ? ' class="ar-only"' : '')) +
      (ar ? ' lang="ar" dir="rtl"' : '') + '>' + inline(p, { arabic: !ar }) + '</p>';
  }).join('');
}

/* ---------- Metadata ---------- */

const META_LABEL = {
  masa: 'Masa',
  durasi: 'Durasi',
  pengacara: 'Pengacara',
  slaid: 'Slaid',
  avcue: 'AV/Cue'
};

function metaHtml(meta) {
  if (!meta || !Object.keys(meta).length) return '';
  const rows = Object.keys(META_LABEL)
    .filter(k => meta[k])
    .map(k => '<div><dt>' + esc(META_LABEL[k]) + '</dt><dd>' + inline(meta[k]) + '</dd></div>')
    .join('');
  const extra = Object.keys(meta)
    .filter(k => !META_LABEL[k])
    .map(k => '<div><dt>' + esc(k) + '</dt><dd>' + inline(meta[k]) + '</dd></div>')
    .join('');
  return '<dl class="seg-meta">' + rows + extra + '</dl>';
}

function ownerHtml(owner) {
  if (!owner || owner === 'NEUTRAL') return '';
  if (owner === 'MC1+MC2') return '<span class="mc-owner owner-both">MC1 + MC2</span>';
  if (owner === 'MC1' || owner === 'MC2') return '<span class="mc-owner owner-' + owner + '">' + owner + '</span>';
  return '';
}

function mcChip(mc) {
  if (mc === 'MC1' || mc === 'MC2') return '<span class="mc-chip mc-' + mc + '">' + mc + '</span>';
  if (mc === 'MC1+MC2') return '<span class="mc-chip mc-both">MC1 / MC2</span>';
  return '<span class="mc-chip mc-NEUTRAL">MC</span>';
}

/* ---------- Blok kandungan ---------- */

function mcWrap(inner, b, extra = '') {
  const mc = b.mc || 'NEUTRAL';
  const keep = b.keep || b.t === 'handoff' || b.t === 'cue';
  return '<div class="mc-block" data-mc="' + esc(mc) + '"' + (keep ? ' data-keep="1"' : '') +
    (extra ? ' ' + extra : '') + '>' + inner + '</div>';
}

function runLabel(run) {
  const card = run.items.find(b => b.t === 'h3' && /^kad-cue-mc[12]$/.test(b.id || ''));
  const n = run.items.length;
  if (card) return 'Kad Cue ' + run.mc + ' · ' + n + ' blok';
  return run.mc + ' bercakap · ' + n + ' blok';
}

function runHtml(run, ctx) {
  const label = runLabel(run);
  return '<div class="mc-run" data-group="' + esc(run.mc) + '" data-open="false">' +
    '<button class="mc-run-toggle" type="button" aria-expanded="false">' +
      '<span class="mc-run-dot" aria-hidden="true"></span>' +
      '<span class="mc-run-label">' + esc(label) + '</span>' +
      '<span class="mc-run-hint">ketik untuk buka</span>' +
    '</button>' +
    '<div class="mc-run-body">' + run.items.map(b => blockHtml(b, ctx)).join('') + '</div>' +
  '</div>';
}

function blocksHtml(blocks, ctx) {
  let html = '';
  let run = null;

  const flush = () => {
    if (!run) return;
    html += runHtml(run, ctx);
    run = null;
  };

  for (const b of blocks) {
    const groupable = (b.mc === 'MC1' || b.mc === 'MC2') &&
      !b.keep && b.t !== 'handoff' && b.t !== 'cue';
    if (groupable) {
      if (!run || run.mc !== b.mc) {
        flush();
        run = { mc: b.mc, items: [] };
      }
      run.items.push(b);
    } else {
      flush();
      html += blockHtml(b, ctx);
    }
  }
  flush();
  return html;
}

function tableHtml(b) {
  const wide = b.header.length >= 7 || b.header.some(h => /catatan|sumber|siapa/i.test(h));
  const mcIdx = b.header.findIndex(h => String(h).trim().toUpperCase() === 'MC');
  const head = b.header.map(h => '<th scope="col">' + esc(String(h).trim()) + '</th>').join('');
  const rows = b.rows.map((row, i) => {
    const rm = b.rowMc && b.rowMc[i];
    const attr = rm === 'MC1' || rm === 'MC2' ? ' data-mc="' + rm + '"' : '';
    const cells = b.header.map((_, j) => {
      const raw = row[j] == null ? '' : row[j];
      if (j === mcIdx) {
        const norm = String(raw).toUpperCase();
        const both = /MC1/.test(norm) && /MC2/.test(norm);
        const one = !both && /MC1/.test(norm) ? 'MC1' : (!both && /MC2/.test(norm) ? 'MC2' : 'NEUTRAL');
        return '<td>' + mcChip(both ? 'MC1+MC2' : one) + '</td>';
      }
      return '<td>' + inline(raw) + '</td>';
    }).join('');
    return '<tr' + attr + '>' + cells + '</tr>';
  }).join('');

  return '<div class="skrip-tablewrap' + (wide ? ' wide' : '') + '">' +
    '<table><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table>' +
  '</div>';
}

function checkHtml(b, ctx) {
  const group = b.group || 'semak';
  const meta = ctx.checkMeta[group] || { total: b.items.length, ids: [] };
  const first = !ctx.checkSeen.has(group);
  ctx.checkSeen.add(group);
  const done = meta.ids.filter(id => ctx.checks[group] && ctx.checks[group][id]).length;

  const items = b.items.map(item => {
    const checked = !!(ctx.checks[group] && ctx.checks[group][item.id]);
    return '<div class="check-item">' +
      '<label for="' + esc(item.id) + '">' +
        '<input type="checkbox" id="' + esc(item.id) + '" data-check="' + esc(group) + '"' +
          (checked ? ' checked' : '') + '>' +
        '<span class="check-mark" aria-hidden="true"></span>' +
        '<span class="check-text">' + inline(item.text) + '</span>' +
      '</label>' +
    '</div>';
  }).join('');

  return '<div class="skrip-check" data-check-block="' + esc(group) + '">' +
    '<div class="check-top">' +
      '<span class="check-progress" data-check-progress="' + esc(group) + '"' +
        (first ? ' aria-live="polite"' : '') +
        ' aria-label="' + done + ' daripada ' + meta.total + ' item disemak">' +
        done + '/' + meta.total +
      '</span>' +
      '<button class="check-reset" type="button" data-check-reset="' + esc(group) + '"' +
        (first ? '' : ' hidden') + '>Set semula</button>' +
    '</div>' +
    '<div class="check-items">' + items + '</div>' +
  '</div>';
}

function blockHtml(b, ctx) {
  switch (b.t) {
    case 'speech': {
      const cap = b.caption ? '<span class="mc-cap">' + esc(b.caption) + '</span>' : '';
      return mcWrap('<div class="skrip-speech" data-mc="' + esc(b.mc) + '">' +
        '<div class="skrip-speech-h">' + mcChip(b.mc) + cap + '</div>' +
        parasHtml(b.paras || []) +
      '</div>', b);
    }
    case 'handoff': {
      const cap = b.caption || (b.mc + ' → MC2');
      return mcWrap('<div class="skrip-handoff">' +
        '<div class="handoff-h"><span class="handoff-tag">Peralihan</span>' +
        '<span class="mc-chip mc-' + esc(b.mc) + '">' + esc(b.mc) + '</span>' +
        '<span class="handoff-arrow" aria-hidden="true">→</span>' +
        '<span class="mc-chip mc-other">' + esc(String(cap).split('→')[1]?.trim() || 'MC2') + '</span></div>' +
        parasHtml(b.paras || []) +
      '</div>', b);
    }
    case 'stage': {
      let t = String(b.text || '');
      const m = t.match(/^\*\*\[ARAHAN PENTAS:\s*([\s\S]*?)\]\*\*$/);
      t = m ? m[1] : t.replace(/^\*\*|\*\*$/g, '').replace(/^\[ARAHAN PENTAS:\s*/, '').replace(/\]$/, '');
      return mcWrap('<div class="skrip-stage"><p><span class="stage-tag">Arahan pentas</span>' +
        inline(t) + '</p></div>', b);
    }
    case 'note': {
      let t = String(b.text || '');
      const m = t.match(/^\*\*\[(NOTA[^\]:]*):\s*([\s\S]*?)\]\*\*$/);
      const tag = m ? m[1] : 'Nota';
      t = m ? m[2] : t.replace(/^\*\*|\*\*$/g, '').replace(/^\[NOTA[^\]]*\]$/, '');
      return mcWrap('<div class="skrip-note"><p><span class="note-tag">' + esc(tag) + '</span>' +
        inline(t) + '</p></div>', b);
    }
    case 'cue': {
      const raw = String(b.text || '').replace(/^\*\*|\*\*$/g, '');
      const steps = raw.split('→').map(x => x.trim()).filter(Boolean);
      const body = steps.map(s => {
        const txt = s.replace(/^\[|\]$/g, '').trim();
        return '<span class="cue-step">' + esc(txt) + '</span>';
      }).join('<span class="cue-arrow" aria-hidden="true">→</span>');
      return mcWrap('<div class="skrip-cue">' + body + '</div>', b);
    }
    case 'slide': {
      const t = String(b.text || '').replace(/^\*\*|\*\*$/g, '');
      return mcWrap('<div class="skrip-slide"><span class="slide-mark" aria-hidden="true">▤</span>' +
        '<span>' + esc(t) + '</span></div>', b);
    }
    case 'handoffnote':
      return mcWrap('<div class="skrip-handoffnote">' + inline(b.text) + '</div>', b);
    case 'label':
      return mcWrap('<p class="skrip-label">' + inline(b.text) + '</p>', b);
    case 'p': {
      const ar = isArabicOnly(b.text);
      return mcWrap('<p class="skrip-p' + (ar ? ' ar-only' : '') + '"' +
        (ar ? ' lang="ar" dir="rtl"' : '') + '>' + inline(b.text, { arabic: !ar }) + '</p>', b);
    }
    case 'list': {
      const tag = b.ordered ? 'ol' : 'ul';
      const start = b.ordered && b.start && b.start !== 1 ? ' start="' + Number(b.start) + '"' : '';
      return mcWrap('<' + tag + ' class="skrip-list"' + start + '>' +
        (b.items || []).map(x => '<li>' + inline(x) + '</li>').join('') +
      '</' + tag + '>', b);
    }
    case 'table':
      return mcWrap(tableHtml(b), b);
    case 'check':
      return mcWrap(checkHtml(b, ctx), b);
    case 'quote':
      return mcWrap('<blockquote class="skrip-quote">' + parasHtml(b.paras || []) + '</blockquote>', b);
    case 'end':
      return mcWrap('<p class="skrip-end">' + inline(b.text) + '</p>', b);
    case 'h3': {
      const id = b.id ? ' id="' + esc(b.id) + '"' : '';
      const card = b.id && /^kad-cue-mc[12]$/.test(b.id) ? ' data-card="1"' : '';
      return mcWrap('<h4 class="skrip-h4"' + id + card + '>' + esc(b.text) + '</h4>', b);
    }
    case 'h4':
      return mcWrap('<h5 class="skrip-h5">' + esc(b.text) + '</h5>', b);
    default:
      return mcWrap('<p class="skrip-p">' + inline(b.text || '') + '</p>', b);
  }
}

/* ---------- Seksyen, segmen dan fail ---------- */

function sectionDomId(fail, id) {
  return id === 'skrip-penuh' ? 'f' + fail + '-skrip-penuh' : id;
}

function sectionCount(sec, checkMeta) {
  if (sec.segments && sec.segments.length) return sec.segments.length + ' segmen';
  const table = (sec.blocks || []).find(b => b.t === 'table');
  const check = (sec.blocks || []).find(b => b.t === 'check');
  if (sec.no === 'C') return '2 kad cue';
  if (sec.no === 'D') return '6 situasi';
  if (sec.no === 'E' && check) return checkMeta[check.group]?.total + ' item';
  if (sec.no === 'F' && table) return table.rows.length + ' perkara';
  if (sec.no === 'A' && table) return table.rows.length + ' baris';
  if (table) return table.rows.length + ' baris';
  return (sec.blocks || []).length + ' blok';
}

function sectionHtml(file, sec, ctx, labelMap) {
  const domId = sectionDomId(file.fail, sec.id);
  const track = sec.segments && sec.segments.length ? '' : ' data-target="' + esc(domId) + '"';
  const fallback = sec.no === 'PENUTUP' ? 'Penutup Dokumen' : sec.no + ' · ' + sec.title;
  const label = labelMap.get(file.fail + ':' + sec.id) || fallback;
  const no = sec.no === 'PENUTUP' ? '§' : sec.no;
  const body = blocksHtml(sec.blocks || [], ctx) +
    (sec.segments || []).map(seg => segmentHtml(file, seg, ctx, labelMap)).join('');
  return '<section class="skrip-sec" id="' + esc(domId) + '"' + track +
    ' data-label="' + esc(label) + '">' +
    '<header class="sec-h">' +
      '<span class="sec-no" aria-hidden="true">' + esc(no) + '</span>' +
      '<div class="sec-h-body"><p class="sec-kicker">Bahagian ' + esc(sec.no) + '</p>' +
      '<h3>' + esc(sec.title) + '</h3></div>' +
      '<span class="sec-count">' + esc(sectionCount(sec, ctx.checkMeta)) + '</span>' +
    '</header>' +
    '<div class="sec-body">' + body + '</div>' +
  '</section>';
}

function segmentHtml(file, seg, ctx, labelMap) {
  const m = String(seg.heading || '').match(/^(PRA-MAJLIS|ITEM\s+\d+)\s*[—–-]\s*([\s\S]+)$/i);
  const kicker = m
    ? (m[1].toUpperCase().indexOf('PRA') === 0 ? 'Pra-majlis' : 'Item ' + m[1].replace(/\D/g, ''))
    : 'Segmen';
  const title = m ? m[2].trim() : seg.heading;
  const no = seg.id === 'pra-majlis' ? 'P' : (String(seg.id).match(/\d+/) || [''])[0];
  const label = labelMap.get(file.fail + ':' + seg.id) || kicker + ' · ' + title;
  return '<section class="skrip-seg" id="' + esc(seg.id) + '" data-target="' + esc(seg.id) +
    '" data-label="' + esc(label) + '">' +
    '<header class="seg-h">' +
      '<span class="seg-no" aria-hidden="true">' + esc(no) + '</span>' +
      '<div class="seg-h-body"><p class="seg-kicker">' + esc(kicker) + '</p>' +
      '<h4>' + esc(title) + '</h4></div>' +
      ownerHtml(seg.owner) +
    '</header>' +
    metaHtml(seg.meta) +
    '<div class="seg-blocks">' + blocksHtml(seg.blocks || [], ctx) + '</div>' +
  '</section>';
}

function pagerHtml(file, total) {
  const prev = file.fail > 1
    ? '<button class="skrip-btn" type="button" data-pager="' + (file.fail - 1) + '">← Fail ' + (file.fail - 1) + '</button>'
    : '<span></span>';
  const next = file.fail < total
    ? '<button class="skrip-btn" type="button" data-pager="' + (file.fail + 1) + '">Fail ' + (file.fail + 1) + ' →</button>'
    : '<span></span>';
  return '<nav class="skrip-pager" aria-label="Navigasi antara fail">' + prev +
    '<span class="skrip-pager-info">Fail ' + file.fail + ' daripada ' + total + '</span>' + next +
  '</nav>';
}

function fileHtml(file, total, ctx, labelMap) {
  const short = String(file.short || '').replace(/^\d+\s*·\s*/, '');
  const title = String(file.tajuk || '').replace(/\s*—\s*Fail\s+\d+\/5$/i, '');
  const kandungan = file.kandungan ? '<p class="file-sub">' + esc(file.kandungan) + '</p>' : '';
  const intro = file.intro && file.intro.length
    ? '<div class="file-intro">' + blocksHtml(file.intro, ctx) + '</div>'
    : '';
  return '<section class="skrip-fail" id="fail-' + file.fail + '" data-fail="' + file.fail +
    '" role="tabpanel" aria-labelledby="tab-' + file.fail + '"' +
    (file.fail === 1 ? '' : ' hidden') + '>' +
    '<header class="file-h">' +
      '<p class="file-kicker">Fail ' + file.fail + ' daripada ' + file.daripada + ' · ' + esc(short) + '</p>' +
      '<h2 id="fail-' + file.fail + '-h">' + esc(title) + '</h2>' +
      fileFacts(file, ctx, total) +
      kandungan + intro +
    '</header>' +
    (file.sections || []).map(sec => sectionHtml(file, sec, ctx, labelMap)).join('') +
    pagerHtml(file, total) +
  '</section>';
}

function fileFacts(file, ctx, total) {
  const sections = (file.sections || []).length;
  const segments = (file.sections || []).reduce((n, sec) => n + (sec.segments || []).length, 0);
  const parts = [];
  if (sections) parts.push(sections + ' bahagian');
  if (segments) parts.push(segments + ' segmen');
  if (file.fail === 5) {
    const e1 = ctx.checkMeta && ctx.checkMeta.E1 ? ctx.checkMeta.E1.total : 0;
    const f3 = ctx.checkMeta && ctx.checkMeta.F3 ? ctx.checkMeta.F3.total : 0;
    if (e1) parts.push('E1 ' + e1 + ' semakan');
    if (f3) parts.push('F3 ' + f3 + ' nota');
  }
  if (!parts.length) parts.push('Fail ' + file.fail + ' / ' + total);
  return '<div class="file-facts">' + parts.map(p => '<span class="file-fact">' + esc(p) + '</span>').join('') + '</div>';
}

/* ---------- Checklist ---------- */

function collectChecks(data) {
  const meta = {};
  for (const file of data.files) {
    const all = [];
    for (const sec of file.sections || []) {
      for (const b of sec.blocks || []) if (b.t === 'check') all.push(b);
      for (const seg of sec.segments || []) {
        for (const b of seg.blocks || []) if (b.t === 'check') all.push(b);
      }
    }
    for (const b of all) {
      const g = b.group || 'semak';
      if (!meta[g]) meta[g] = { total: 0, ids: [] };
      for (const item of b.items || []) {
        meta[g].ids.push(item.id);
        meta[g].total += 1;
      }
    }
  }
  return meta;
}

function loadChecks(meta) {
  for (const g of Object.keys(meta)) {
    const raw = loadJSON('check:' + g, {});
    const clean = {};
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      for (const id of meta[g].ids) if (raw[id] === true) clean[id] = true;
    }
    state.checks[g] = clean;
  }
}

function checkCount(group) {
  const meta = state.checkMeta[group];
  if (!meta) return 0;
  const box = state.checks[group] || {};
  return meta.ids.filter(id => box[id] === true).length;
}

function updateCheckGroup(group) {
  const meta = state.checkMeta[group];
  if (!meta) return;
  const n = checkCount(group);
  document.querySelectorAll('[data-check-progress="' + group + '"]').forEach(el => {
    el.textContent = n + '/' + meta.total;
    el.setAttribute('aria-label', n + ' daripada ' + meta.total + ' item disemak');
  });
}

function openReset(group) {
  const meta = state.checkMeta[group];
  if (!meta || !resetDlg) return;
  state.resetGroup = group;
  const title = document.getElementById('reset-title');
  const text = document.getElementById('reset-text');
  const name = group === 'E1' ? 'senarai semakan teknikal' : (group === 'F3' ? 'senarai status pengesahan' : 'senarai ini');
  if (title) title.textContent = 'Padam semua ' + meta.total + ' tanda?';
  if (text) text.textContent = 'Semua tanda dalam ' + name + ' akan dipadam. Zum fon dan mod fokus tidak berubah.';
  if (typeof resetDlg.showModal === 'function') resetDlg.showModal();
  else if (window.confirm('Padam semua ' + meta.total + ' tanda?')) resetChecks(group);
}

function resetChecks(group) {
  state.checks[group] = {};
  saveJSON('check:' + group, {});
  document.querySelectorAll('input[data-check="' + group + '"]').forEach(cb => { cb.checked = false; });
  updateCheckGroup(group);
}

/* ---------- Paparan dan navigasi ---------- */

function makeContext(data, meta) {
  return {
    checkMeta: meta,
    checks: state.checks,
    checkSeen: new Set()
  };
}

function renderShell(data, meta, labelMap) {
  const loading = document.getElementById('skrip-loading');
  if (loading) loading.remove();

  const ctx = makeContext(data, meta);
  const total = data.files.length;
  const segTotal = data.files.reduce((n, f) =>
    n + (f.sections || []).reduce((m, sec) => m + (sec.segments || []).length, 0), 0);
  const heroFail = document.getElementById('skrip-hero-fail');
  if (heroFail) heroFail.textContent = data.files.length + ' fail · ' + segTotal + ' segmen';
  const heroCheck = document.getElementById('skrip-hero-check');
  if (heroCheck) {
    const e1 = meta.E1 ? meta.E1.total : 0;
    const f3 = meta.F3 ? meta.F3.total : 0;
    heroCheck.textContent = e1 || f3
      ? 'E1 ' + e1 + ' · F3 ' + f3
      : Object.keys(meta).reduce((n, g) => n + meta[g].total, 0) + ' semakan';
  }
  main.insertAdjacentHTML('beforeend',
    '<div class="skrip-files">' +
      data.files.map(f => fileHtml(f, total, ctx, labelMap)).join('') +
    '</div>');

  tablist.innerHTML = data.files.map(f => {
    const short = String(f.short || '').replace(/^\d+\s*·\s*/, '');
    const tooltip = [f.tajuk, f.kandungan].filter(Boolean).join(' — ');
    return '<button class="skrip-tab" type="button" role="tab" id="tab-' + f.fail +
      '" aria-controls="fail-' + f.fail + '" aria-selected="' + (f.fail === 1 ? 'true' : 'false') +
      '" tabindex="' + (f.fail === 1 ? '0' : '-1') + '" data-tab="' + f.fail +
      '" title="' + esc(tooltip) + '">' +
      '<span class="tab-no" aria-hidden="true">' + f.fail + '</span>' +
      '<span class="tab-txt"><b>' + esc(short) + '</b>' +
      '<small>Fail ' + f.fail + ' · ' + esc(f.kandungan || f.bahagian || 'Skrip') + '</small></span>' +
    '</button>';
  }).join('');

  const groups = data.files.map(f => {
    const opts = data.jump.filter(j => j.fail === f.fail).map(j => {
      const domId = sectionDomId(j.fail, j.id);
      return '<option value="' + esc(domId) + '">' + esc(j.label) + '</option>';
    }).join('');
    return '<optgroup label="Fail ' + f.fail + ' · ' + esc(String(f.short || '').replace(/^\d+\s*·\s*/, '')) + '">' +
      opts + '</optgroup>';
  }).join('');
  jumpSel.innerHTML = groups;

  const sumber = document.getElementById('skrip-sumber');
  if (sumber) sumber.textContent = data.meta.sumber.join(', ');
}

function setActiveTab(n) {
  tablist.querySelectorAll('.skrip-tab').forEach(t => {
    const on = +t.dataset.tab === n;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
}

function showFile(n, opts = {}) {
  const files = main.querySelectorAll('.skrip-fail');
  if (!files.length) return;
  const next = Math.min(Math.max(1, +n || 1), files.length);
  const changed = state.activeFail !== next;
  state.activeFail = next;
  files.forEach(f => { f.hidden = +f.dataset.fail !== next; });
  setActiveTab(next);
  if (changed) setCurrent(null);
  if (opts.scroll) {
    const el = document.getElementById('fail-' + next);
    if (el) el.scrollIntoView({ block: 'start', behavior: 'auto' });
  }
  if (opts.updateHash) {
    try { history.replaceState(null, '', '#fail-' + next); } catch (e) { /* fail:// */ }
  }
  updateCurrent();
}

function goTo(id, opts = {}) {
  const el = document.getElementById(id);
  if (!el || !main.contains(el)) return;
  const panel = el.closest('.skrip-fail');
  const fail = panel ? +panel.dataset.fail : 1;
  showFile(fail, { scroll: false });
  setCurrent(el);
  if (opts.updateHash !== false) {
    try { history.replaceState(null, '', '#' + encodeURIComponent(id)); } catch (e) { /* fail:// */ }
  }
  requestAnimationFrame(() => {
    el.scrollIntoView({ block: 'start', behavior: 'auto' });
    updateCurrent();
  });
}

function setCurrent(el) {
  if (el === state.currentEl) return;
  if (state.currentEl) state.currentEl.classList.remove('is-current');
  state.currentEl = el || null;
  if (!el) {
    if (currentChip) currentChip.textContent = '';
    return;
  }
  el.classList.add('is-current');
  const id = el.id || '';
  const label = state.labelByDom.get(id) || el.dataset.label || '';
  if (currentChip) currentChip.textContent = label;
  if (jumpSel && document.activeElement !== jumpSel) {
    const has = [...jumpSel.options].some(o => o.value === id);
    if (has) jumpSel.value = id;
  }
  clearTimeout(state.saveTimer);
  state.saveTimer = setTimeout(() => {
    if (id) {
      state.lastSegment = id;
      saveJSON('lastSegment', id);
    }
  }, 220);
}

function updateCurrent() {
  const panel = main.querySelector('.skrip-fail[data-fail="' + state.activeFail + '"]');
  if (!panel) return;
  const targets = [...panel.querySelectorAll('[data-target]')];
  if (!targets.length) return;
  const line = window.scrollY + toolbarHeight() + Math.min(window.innerHeight * 0.3, 160);
  let pick = targets[0];
  for (const el of targets) {
    const top = el.getBoundingClientRect().top + window.scrollY;
    if (top <= line) pick = el;
    else break;
  }
  setCurrent(pick);
}

function labelMapFor(data) {
  const map = new Map();
  for (const j of data.jump) map.set(j.fail + ':' + j.id, j.label);
  return map;
}

function domLabelMap(data) {
  const map = new Map();
  for (const j of data.jump) map.set(sectionDomId(j.fail, j.id), j.label);
  return map;
}

function restoreView(data) {
  let hash = '';
  try { hash = decodeURIComponent(location.hash.replace(/^#/, '')); } catch (e) { hash = ''; }

  if (hash) {
    const fm = hash.match(/^fail-([1-5])$/);
    if (fm) {
      showFile(+fm[1], { scroll: true });
      return;
    }
    const el = document.getElementById(hash);
    if (el && main.contains(el)) {
      const panel = el.closest('.skrip-fail');
      if (panel) showFile(+panel.dataset.fail, { scroll: false });
      setCurrent(el);
      requestAnimationFrame(() => el.scrollIntoView({ block: 'start', behavior: 'auto' }));
      return;
    }
  }

  if (state.lastSegment) {
    const el = document.getElementById(state.lastSegment);
    if (el && main.contains(el)) {
      const panel = el.closest('.skrip-fail');
      if (panel) showFile(+panel.dataset.fail, { scroll: false });
      setCurrent(el);
      requestAnimationFrame(() => el.scrollIntoView({ block: 'start', behavior: 'auto' }));
      return;
    }
  }

  showFile(1, { scroll: false });
}

/* ---------- Bar alat ---------- */

function fmtPct() {
  return Math.round(state.scale * 100).toLocaleString('ms-MY');
}

function applyScale(next, opts = {}) {
  const n = Number(next);
  if (!Number.isFinite(n)) return;
  state.scale = Math.max(0.05, n);
  main.style.setProperty('--skrip-scale', String(state.scale));
  main.dataset.zoom = state.scale >= 8 ? 'extreme' : 'normal';
  if (percentBtn) {
    const pct = fmtPct();
    percentBtn.textContent = pct + '%';
    percentBtn.setAttribute('aria-label', 'Zum fon ' + pct + ' peratus. Ketik untuk menaip peratus.');
  }
  if (opts.persist !== false) saveJSON('scale', state.scale);
}

function syncFocusUI() {
  document.querySelectorAll('[data-focus]').forEach(b => {
    b.setAttribute('aria-checked', String(b.dataset.focus === state.focus));
  });
  document.querySelectorAll('[data-uninvolved]').forEach(b => {
    b.setAttribute('aria-checked', String(b.dataset.uninvolved === state.uninvolved));
    b.setAttribute('aria-disabled', String(state.focus === 'all'));
  });
}

function setFocus(mode, opts = {}) {
  if (!FOCUS_OK.has(mode)) return;
  state.focus = mode;
  main.dataset.mcFocus = mode;
  syncFocusUI();
  if (opts.openAll) document.querySelectorAll('.mc-run').forEach(r => setRunOpen(r, true));
  else if (opts.reset !== false) document.querySelectorAll('.mc-run').forEach(r => setRunOpen(r, false));
  if (opts.persist !== false) saveJSON('focus', mode);
}

function setUninvolved(mode, opts = {}) {
  if (!STYLE_OK.has(mode)) return;
  state.uninvolved = mode;
  main.dataset.uninvolved = mode;
  syncFocusUI();
  if (opts.reset !== false) document.querySelectorAll('.mc-run').forEach(r => setRunOpen(r, false));
  if (opts.persist !== false) saveJSON('uninvolved', mode);
}

function setRunOpen(run, open) {
  run.dataset.open = String(open);
  const btn = run.querySelector('.mc-run-toggle');
  if (btn) btn.setAttribute('aria-expanded', String(open));
  const hint = run.querySelector('.mc-run-hint');
  if (hint) hint.textContent = open ? 'ketik untuk tutup' : 'ketik untuk buka';
}

function clearMode() {
  // Kekalkan kandungan yang sedang dibaca pada kedudukan yang sama walaupun
  // lipatan di atasnya terbuka. Jangan sentuh zum, tanda semak atau fail aktif.
  const anchor = state.currentEl || main.querySelector('.skrip-seg, .skrip-sec');
  const topBefore = anchor ? anchor.getBoundingClientRect().top : 0;
  setFocus('all', { openAll: true, reset: false });
  setUninvolved('dim', { reset: false });
  if (anchor) {
    const delta = anchor.getBoundingClientRect().top - topBefore;
    if (Math.abs(delta) > 0.5) window.scrollBy(0, delta);
  }
}

let suppressZoomClick = 0;

function wireToolbar() {
  document.querySelectorAll('[data-focus]').forEach(btn => {
    btn.addEventListener('click', () => setFocus(btn.dataset.focus));
  });

  document.querySelectorAll('[data-uninvolved]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (state.focus === 'all') return;
      setUninvolved(btn.dataset.uninvolved);
    });
  });

  document.getElementById('skrip-clear')?.addEventListener('click', clearMode);

  document.querySelectorAll('.skrip-toolbar [data-zoom]').forEach(btn => {
    const dir = btn.dataset.zoom;
    if (dir === 'reset') {
      btn.addEventListener('click', () => applyScale(1));
      return;
    }

    let holdTimer = 0;
    let repeatTimer = 0;
    let repeated = false;

    const step = () => {
      if (dir === 'in') applyScale(state.scale * 1.1);
      else applyScale(state.scale / 1.1);
    };
    const stop = () => {
      clearTimeout(holdTimer);
      clearInterval(repeatTimer);
      holdTimer = 0;
      repeatTimer = 0;
    };

    btn.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      repeated = false;
      stop();
      holdTimer = setTimeout(() => {
        repeated = true;
        step();
        repeatTimer = setInterval(step, 80);
      }, 400);
    });

    const end = () => {
      if (repeated) suppressZoomClick = performance.now() + 450;
      stop();
    };
    btn.addEventListener('pointerup', end);
    btn.addEventListener('pointercancel', end);
    btn.addEventListener('pointerleave', stop);

    btn.addEventListener('click', e => {
      if (performance.now() < suppressZoomClick) {
        e.preventDefault();
        return;
      }
      step();
    });
  });

  percentBtn?.addEventListener('click', openPercentEditor);

  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t instanceof Element && t.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (resetDlg && resetDlg.open) return;
    if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      applyScale(state.scale * 1.1);
    } else if (e.key === '-') {
      e.preventDefault();
      applyScale(state.scale / 1.1);
    } else if (e.key === '0') {
      e.preventDefault();
      applyScale(1);
    } else if (e.key === 'c' || e.key === 'C') {
      e.preventDefault();
      clearMode();
    }
  });

  tablist.addEventListener('click', e => {
    const tab = e.target.closest('.skrip-tab');
    if (tab) showFile(+tab.dataset.tab, { scroll: true, updateHash: true });
  });

  tablist.addEventListener('keydown', e => {
    const tab = e.target.closest('.skrip-tab');
    if (!tab) return;
    const tabs = [...tablist.querySelectorAll('.skrip-tab')];
    const i = tabs.indexOf(tab);
    let next = null;
    if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
    else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
    else if (e.key === 'Home') next = tabs[0];
    else if (e.key === 'End') next = tabs[tabs.length - 1];
    if (!next) return;
    e.preventDefault();
    showFile(+next.dataset.tab, { scroll: true, updateHash: true });
    next.focus();
  });

  jumpSel?.addEventListener('change', () => goTo(jumpSel.value));

  main.addEventListener('click', e => {
    const pager = e.target.closest('[data-pager]');
    if (pager) {
      showFile(+pager.dataset.pager, { scroll: true, updateHash: true });
      return;
    }
    const runBtn = e.target.closest('.mc-run-toggle');
    if (runBtn) {
      const run = runBtn.closest('.mc-run');
      if (run) setRunOpen(run, run.dataset.open !== 'true');
      return;
    }
    const reset = e.target.closest('[data-check-reset]');
    if (reset) openReset(reset.dataset.checkReset);
  });

  main.addEventListener('change', e => {
    const cb = e.target.closest('input[type="checkbox"][data-check]');
    if (!cb) return;
    const g = cb.dataset.check;
    if (!state.checks[g]) state.checks[g] = {};
    if (cb.checked) state.checks[g][cb.id] = true;
    else delete state.checks[g][cb.id];
    saveJSON('check:' + g, state.checks[g]);
    updateCheckGroup(g);
  });

  resetDlg?.addEventListener('close', () => {
    const g = state.resetGroup;
    state.resetGroup = null;
    if (resetDlg.returnValue === 'ok' && g) resetChecks(g);
  });

  window.addEventListener('storage', onStorage);

  let ticking = false;
  const tick = () => {
    ticking = false;
    updateCurrent();
  };
  window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(tick);
  }, { passive: true });

  window.addEventListener('resize', () => {
    measureToolbar();
    updateCurrent();
  });

  window.addEventListener('hashchange', () => {
    const id = decodeURIComponent(location.hash.replace(/^#/, ''));
    const fm = id.match(/^fail-([1-5])$/);
    if (fm) showFile(+fm[1], { scroll: true });
    else if (id && document.getElementById(id)) goTo(id, { updateHash: false });
  });

  const ro = new ResizeObserver(measureToolbar);
  if (toolbar) ro.observe(toolbar);
  measureToolbar();
}

function measureToolbar() {
  if (!toolbar) return;
  const h = Math.ceil(toolbar.getBoundingClientRect().height);
  document.documentElement.style.setProperty('--skrip-toolbar-h', h + 'px');
}

function toolbarHeight() {
  return Math.ceil(toolbar ? toolbar.getBoundingClientRect().height : 0);
}

function openPercentEditor() {
  if (!percentBtn || percentBtn.hidden) return;
  const input = document.createElement('input');
  input.type = 'text';
  input.inputMode = 'decimal';
  input.className = 'skrip-scale-input';
  input.value = String(Math.round(state.scale * 100));
  input.setAttribute('aria-label', 'Zum fon dalam peratus');
  percentBtn.hidden = true;
  percentBtn.parentNode.insertBefore(input, percentBtn);
  input.focus();
  input.select();

  let done = false;
  const finish = (commit, focusBack) => {
    if (done) return;
    done = true;
    if (commit) {
      let raw = input.value.trim().replace(/\s+/g, '');
      if (raw.indexOf(',') >= 0 && raw.indexOf('.') < 0) raw = raw.replace(',', '.');
      const pct = Number(raw);
      if (Number.isFinite(pct) && pct > 0) applyScale(Math.max(0.05, pct / 100));
    }
    input.remove();
    percentBtn.hidden = false;
    if (focusBack) percentBtn.focus();
  };

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      finish(true, true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      finish(false, true);
    }
  });
  input.addEventListener('blur', () => finish(true, false));
}

function onStorage(e) {
  if (!e.key || e.key.indexOf(KEY) !== 0) return;
  const k = e.key.slice(KEY.length);
  if (k === 'scale') {
    const v = e.newValue == null ? 1 : Number(JSON.parse(e.newValue));
    applyScale(v, { persist: false });
  } else if (k === 'focus') {
    let v = 'all';
    try { v = e.newValue == null ? 'all' : JSON.parse(e.newValue); } catch (err) { v = 'all'; }
    setFocus(FOCUS_OK.has(v) ? v : 'all', { persist: false });
  } else if (k === 'uninvolved') {
    let v = 'dim';
    try { v = e.newValue == null ? 'dim' : JSON.parse(e.newValue); } catch (err) { v = 'dim'; }
    setUninvolved(STYLE_OK.has(v) ? v : 'dim', { persist: false });
  } else if (k.indexOf('check:') === 0) {
    const g = k.slice(6);
    if (!state.checkMeta[g]) return;
    let v = {};
    try { v = e.newValue == null ? {} : JSON.parse(e.newValue); } catch (err) { v = {}; }
    const clean = {};
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      for (const id of state.checkMeta[g].ids) if (v[id] === true) clean[id] = true;
    }
    state.checks[g] = clean;
    document.querySelectorAll('input[data-check="' + g + '"]').forEach(cb => {
      cb.checked = clean[cb.id] === true;
    });
    updateCheckGroup(g);
  }
}

/* ---------- Mula ---------- */

async function boot() {
  main.dataset.mcFocus = state.focus;
  main.dataset.uninvolved = state.uninvolved;
  applyScale(state.scale, { persist: false });

  const res = await fetch('data/pengacara.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('data/pengacara.json (' + res.status + ')');
  const data = await res.json();

  state.labelByDom = domLabelMap(data);
  state.checkMeta = collectChecks(data);
  loadChecks(state.checkMeta);

  renderShell(data, state.checkMeta, labelMapFor(data));
  wireToolbar();
  syncFocusUI();
  restoreView(data);
  updateCurrent();
}

boot().catch(err => {
  console.error(err);
  const loading = document.getElementById('skrip-loading');
  if (loading) {
    loading.className = 'skrip-error';
    loading.textContent = 'Skrip tidak dapat dimuatkan. Pastikan data/pengacara.json tersedia dan halaman dibuka melalui pelayan setempat (contoh: npm run serve).';
  }
});
