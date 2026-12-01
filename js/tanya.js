/* Tanya Majlis — chat data + audit rail.
   Tiada pakej luar. Semua teks AI dirender sebagai DOM, bukan innerHTML. */
(function () {
  'use strict';

  var API = {
    status: '/api/status',
    audit: '/api/audit',
    semakan: '/api/semakan',
    data: '/api/data',
    semak: '/api/semak',
    chat: '/api/chat',
    sah: '/api/pengesahan'
  };

  var MODE_LABEL = { tanya: 'Tanya Data', audit: 'Audit', pengacara: 'Pengacara', penerima: 'Penerima' };
  var MODE_HINT = {
    tanya: 'jawapan mesti berasaskan alat',
    audit: 'fokus pemeriksaan deterministik dan bukti',
    pengacara: 'fokus segmen, MC dan placeholder skrip',
    penerima: 'fokus nama, kategori dan sumber'
  };

  var QUICK = {
    tanya: [
      'Ringkaskan fakta rasmi majlis ini.',
      'Apakah isu yang masih belum selesai?',
      'Siapa perasmi rasmi dan adakah data bercanggah?',
      'Tunjukkan aturcara penuh dengan masa skrip.',
      'Jalankan audit penuh dan senaraikan semua kegagalan.'
    ],
    audit: [
      'Jalankan audit penuh. Senaraikan kegagalan dahulu, kemudian amaran.',
      'Adakah serahan tugas MC dalam kad cue konsisten?',
      'Apakah bukti bagi isu nama perasmi?',
      'Semak integriti hash lima fail skrip.'
    ],
    pengacara: [
      'Baca Item 16 dan nyatakan MC yang bertugas.',
      'Bila serahan tugas MC1 kepada MC2?',
      'Senaraikan placeholder yang masih ada dalam skrip.',
      'Apakah ayat fallback untuk Item 13?'
    ],
    penerima: [
      'Senaraikan semua anugerah untuk Muhammad Adam Hakimie.',
      'Siapa penerima Anugerah Khas Tokoh?',
      'Cari nama Sharill dalam paparan dan skrip.',
      'Berapa bilangan graduan lelaki dan perempuan?'
    ]
  };

  var STATUS_LABEL = { gagal: 'Gagal', amaran: 'Amaran', lulus: 'Lulus', makluman: 'Makluman' };
  var STATUS_RANK = { gagal: 0, amaran: 1, makluman: 2, lulus: 3 };
  var EMPTY_HTML = '<div class="tm-empty" id="tm-empty"><p class="tm-empty-kicker">Mulakan dengan data</p>' +
    '<h3>Apakah yang ingin disemak?</h3>' +
    '<p>Tanya tentang fakta majlis, aturcara, skrip pengacara, penerima anugerah atau isu yang masih terbuka. ' +
    'Jawapan akan memetik sumber dan menunjukkan alat yang digunakan.</p></div>';

  var state = {
    mode: 'tanya',
    history: [],
    busy: false,
    controller: null,
    status: null,
    audit: null,
    semakan: null,
    data: null,
    sah: null,
    filter: 'semua',
    tab: 'audit',
    openAudit: new Set(),
    stick: true,
    runId: 0
  };

  var el = {};

  function byId(id) { return document.getElementById(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function cacheDom() {
    el.log = byId('tm-log');
    el.empty = byId('tm-empty');
    el.quick = byId('tm-quick');
    el.form = byId('tm-form');
    el.input = byId('tm-input');
    el.send = byId('tm-send');
    el.stop = byId('tm-stop');
    el.reset = byId('tm-reset');
    el.hint = byId('tm-hint');
    el.chatSub = byId('tm-chat-sub');
    el.aiStatus = byId('tm-ai-status');
    el.aiLabel = byId('tm-ai-label');
    el.aiDetail = byId('tm-ai-detail');
    el.dataPill = byId('tm-data-pill');
    el.auditPill = byId('tm-audit-pill');
    el.auditCount = byId('tm-audit-count');
    el.auditSummary = byId('tm-audit-summary');
    el.auditFilters = byId('tm-audit-filters');
    el.auditList = byId('tm-audit-list');
    el.auditRefresh = byId('tm-audit-refresh');
    el.semakanList = byId('tm-semakan-list');
    el.semakanRefresh = byId('tm-semakan-refresh');
    el.sahRefresh = byId('tm-sah-refresh');
    el.sahList = byId('tm-sah-list');
    el.sahCount = byId('tm-sah-count');
    el.sahOpenWait = byId('tm-sah-open-wait');
    el.sahOpenAll = byId('tm-sah-open-all');
    el.dataStats = byId('tm-data-stats');
    el.dataFiles = byId('tm-data-files');
    el.dataRefresh = byId('tm-data-refresh');
    el.semakRun = byId('tm-semak-run');
    el.semakStatus = byId('tm-semak-status');
    el.semakOut = byId('tm-semak-out');
    el.aiCard = byId('tm-ai-card');
    el.toast = byId('tm-toast');
    el.statusTime = byId('tm-status-time');
    el.statusAfter = byId('tm-status-after');
    el.statusFixed = byId('tm-status-fixed');
    el.statusWait = byId('tm-status-wait');
    el.statusRefresh = byId('tm-status-refresh');
  }

  /* ---------- Utiliti ---------- */
  function apiIssue() {
    if (location.protocol === 'file:') {
      return 'Halaman ini dibuka melalui fail://. Jalankan "python serve.py" dan buka http://localhost:4174 supaya API data berfungsi.';
    }
    return '';
  }

  function getJSON(url, options) {
    if (apiIssue()) return Promise.reject(new Error(apiIssue()));
    return fetch(url, options).then(function (res) {
      return res.text().then(function (raw) {
        var data = null;
        try { data = JSON.parse(raw); } catch (e) { data = null; }
        if (!res.ok) {
          var msg = data && (data.error || data.detail);
          if (!msg) {
            msg = res.status === 404
              ? 'API tidak dijumpai. Buka melalui "python serve.py", bukan pelayan statik.'
              : 'Pelayan menjawab HTTP ' + res.status + '.';
          }
          throw new Error(msg);
        }
        if (!data) throw new Error('Respons pelayan bukan JSON yang sah.');
        return data;
      });
    });
  }

  function fmtBytes(n) {
    if (!n && n !== 0) return '—';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function fmtTime(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    try {
      return d.toLocaleString('ms-MY', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return d.toLocaleString();
    }
  }

  function nowTime() {
    var d = new Date();
    try {
      return d.toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' });
    } catch (e) {
      return d.toTimeString().slice(0, 5);
    }
  }

  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  var toastTimer = null;
  function toast(text) {
    if (!el.toast) return;
    el.toast.textContent = text;
    el.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, 2400);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('Sumber disalin.'); }, function () { toast('Tidak dapat menyalin.'); });
      return;
    }
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast('Sumber disalin.'); } catch (e) { toast('Tidak dapat menyalin.'); }
    document.body.removeChild(ta);
  }

  /* ---------- Markdown selamat ---------- */
  function inline(root, text) {
    var re = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|__([^_\n]+)__|\*([^*\n]+)\*|_([^_\n]+)_|\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g;
    var last = 0;
    var m;
    while ((m = re.exec(text))) {
      if (m.index > last) root.appendChild(document.createTextNode(text.slice(last, m.index)));
      if (m[1] !== undefined) {
        root.appendChild(make('code', '', m[1]));
      } else if (m[2] !== undefined || m[3] !== undefined) {
        root.appendChild(make('strong', '', m[2] !== undefined ? m[2] : m[3]));
      } else if (m[4] !== undefined || m[5] !== undefined) {
        root.appendChild(make('em', '', m[4] !== undefined ? m[4] : m[5]));
      } else if (m[7] !== undefined) {
        var a = make('a', '', m[6]);
        a.href = m[7];
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        root.appendChild(a);
      }
      last = re.lastIndex;
    }
    if (last < text.length) root.appendChild(document.createTextNode(text.slice(last)));
  }

  function isTableStart(lines, i) {
    if (i + 1 >= lines.length) return false;
    var a = lines[i].trim();
    var b = lines[i + 1].trim();
    if (a.indexOf('|') < 0) return false;
    return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(b);
  }

  function splitRow(line) {
    var s = line.trim();
    if (s.charAt(0) === '|') s = s.slice(1);
    if (s.charAt(s.length - 1) === '|') s = s.slice(0, -1);
    return s.split('|').map(function (c) { return c.trim(); });
  }

  function parseTable(root, lines, i) {
    var head = splitRow(lines[i]);
    i += 2;
    var wrap = make('div', 'tm-tablewrap');
    var table = make('table');
    var thead = make('thead');
    var trh = make('tr');
    head.forEach(function (h) {
      var th = make('th');
      inline(th, h);
      trh.appendChild(th);
    });
    thead.appendChild(trh);
    table.appendChild(thead);
    var tbody = make('tbody');
    while (i < lines.length && lines[i].trim() && lines[i].indexOf('|') >= 0) {
      var cells = splitRow(lines[i]);
      var tr = make('tr');
      for (var c = 0; c < head.length; c++) {
        var td = make('td');
        inline(td, cells[c] || '');
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
      i++;
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
    root.appendChild(wrap);
    return i;
  }

  function isBlockStart(lines, i) {
    var l = lines[i];
    return /^#{1,6}\s+/.test(l) || /^```/.test(l) || /^\s*>/.test(l) ||
      /^\s*[-*\u2022]\s+/.test(l) || /^\s*\d+[.)]\s+/.test(l) ||
      /^\s*(---|\*\*\*|___)\s*$/.test(l) || isTableStart(lines, i);
  }

  function renderMarkdown(root, text) {
    root.textContent = '';
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }

      if (/^```/.test(line)) {
        var lang = line.slice(3).trim();
        var buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
        if (i < lines.length) i++;
        var pre = make('pre');
        var code = make('code', '', buf.join('\n'));
        if (lang) code.setAttribute('data-lang', lang);
        pre.appendChild(code);
        root.appendChild(pre);
        continue;
      }

      var h = line.match(/^(#{1,6})\s+(.+)$/);
      if (h) {
        var level = Math.min(6, Math.max(3, h[1].length + 2));
        var hd = make('h' + level);
        inline(hd, h[2]);
        root.appendChild(hd);
        i++;
        continue;
      }

      if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) {
        root.appendChild(make('hr'));
        i++;
        continue;
      }

      if (/^\s*>/.test(line)) {
        var bq = make('blockquote');
        var bqLines = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) {
          bqLines.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        var bqp = make('p');
        inline(bqp, bqLines.join(' '));
        bq.appendChild(bqp);
        root.appendChild(bq);
        continue;
      }

      if (isTableStart(lines, i)) {
        i = parseTable(root, lines, i);
        continue;
      }

      if (/^\s*[-*\u2022]\s+/.test(line)) {
        var ul = make('ul');
        while (i < lines.length && /^\s*[-*\u2022]\s+/.test(lines[i])) {
          var li = make('li');
          inline(li, lines[i].replace(/^\s*[-*\u2022]\s+/, ''));
          ul.appendChild(li);
          i++;
        }
        root.appendChild(ul);
        continue;
      }

      if (/^\s*\d+[.)]\s+/.test(line)) {
        var ol = make('ol');
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
          var oli = make('li');
          inline(oli, lines[i].replace(/^\s*\d+[.)]\s+/, ''));
          ol.appendChild(oli);
          i++;
        }
        root.appendChild(ol);
        continue;
      }

      var pLines = [line];
      i++;
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines, i)) {
        pLines.push(lines[i]);
        i++;
      }
      var p = make('p');
      inline(p, pLines.join(' '));
      root.appendChild(p);
    }
  }

  /* ---------- Log perbualan ---------- */
  function nearBottom() {
    var p = el.log;
    return p.scrollHeight - p.scrollTop - p.clientHeight < 90;
  }

  function scrollLog(force) {
    if (force || state.stick) {
      el.log.scrollTop = el.log.scrollHeight;
      state.stick = true;
    }
  }

  function removeEmpty() {
    if (el.empty && el.empty.parentNode) el.empty.parentNode.removeChild(el.empty);
    el.empty = null;
  }

  function addUser(text) {
    removeEmpty();
    var wrap = make('article', 'tm-msg tm-msg-user');
    var bubble = make('div', 'tm-bubble', text);
    var time = make('span', 'tm-msg-time', nowTime());
    wrap.appendChild(bubble);
    wrap.appendChild(time);
    el.log.appendChild(wrap);
    scrollLog(true);
  }

  function addAssistant() {
    removeEmpty();
    var wrap = make('article', 'tm-msg tm-msg-ai');
    var head = make('div', 'tm-msg-head');
    var avatar = make('span', 'tm-avatar', 'TM');
    var name = make('span', '', 'Tanya Majlis');
    var time = make('span', 'tm-msg-time', nowTime());
    head.appendChild(avatar);
    head.appendChild(name);
    head.appendChild(time);

    var tools = make('div', 'tm-toolrun');
    tools.hidden = true;
    var md = make('div', 'tm-md');
    var src = make('div', 'tm-sources');
    src.hidden = true;
    var warn = make('div');
    var thinking = make('span', 'tm-thinking');
    thinking.appendChild(make('i'));
    thinking.appendChild(make('i'));
    thinking.appendChild(make('i'));
    var thinkText = make('span', '', 'Menghubungi model…');
    thinking.appendChild(thinkText);

    wrap.appendChild(head);
    wrap.appendChild(tools);
    wrap.appendChild(md);
    wrap.appendChild(src);
    wrap.appendChild(warn);
    wrap.appendChild(thinking);
    el.log.appendChild(wrap);
    scrollLog(true);

    return {
      root: wrap,
      tools: tools,
      md: md,
      src: src,
      warn: warn,
      thinking: thinking,
      thinkText: thinkText,
      text: '',
      sources: [],
      warned: {},
      raf: 0,
      errorShown: false,
      done: false
    };
  }

  function scheduleText(msg) {
    if (msg.raf) return;
    msg.raf = requestAnimationFrame(function () {
      msg.raf = 0;
      if (!msg.text) return;
      msg.thinking.hidden = true;
      renderMarkdown(msg.md, msg.text);
      scrollLog(false);
    });
  }

  function setThinking(msg, text) {
    if (msg.text) return;
    msg.thinking.hidden = false;
    msg.thinkText.textContent = text;
  }

  function addToolEvent(msg, a) {
    msg.tools.hidden = false;
    if (!msg.tools.querySelector('.tm-toolrun-label')) {
      msg.tools.appendChild(make('span', 'tm-toolrun-label', 'Alat data'));
    }
    var d = make('details', 'tm-tool' + (a && a.ok === false ? ' is-bad' : ''));
    var s = make('summary');
    s.appendChild(make('span', '', (a && a.nama) || 'alat'));
    s.appendChild(make('span', 'tm-tool-ms', ((a && a.ms) || 0) + ' ms'));
    var body = make('div', 'tm-tool-body');
    var ringkas = make('p', '', (a && a.ringkas) || 'selesai');
    var args = make('pre', '', JSON.stringify((a && a.args) || {}, null, 2));
    body.appendChild(ringkas);
    body.appendChild(args);
    d.appendChild(s);
    d.appendChild(body);
    msg.tools.appendChild(d);
    setThinking(msg, 'Menjalankan alat: ' + ((a && a.nama) || 'data') + '…');
    scrollLog(false);
  }

  function addSources(msg, list) {
    if (!Array.isArray(list)) return;
    list.forEach(function (x) {
      if (x && msg.sources.indexOf(String(x)) < 0) msg.sources.push(String(x));
    });
    if (!msg.sources.length) return;
    msg.src.hidden = false;
    msg.src.textContent = '';
    msg.src.appendChild(make('span', 'tm-sources-label', 'Sumber'));
    msg.sources.forEach(function (s) {
      var b = make('button', 'tm-src', s);
      b.type = 'button';
      b.title = 'Klik untuk salin rujukan';
      b.addEventListener('click', function () { copyText(s); });
      msg.src.appendChild(b);
    });
    scrollLog(false);
  }

  function addWarning(msg, text) {
    if (!text || msg.warned['w:' + text]) return;
    msg.warned['w:' + text] = true;
    var d = make('div', 'tm-warn', '\u26a0 ' + text);
    msg.warn.appendChild(d);
    scrollLog(false);
  }

  function addError(msg, text) {
    if (!text || msg.warned['e:' + text]) return;
    msg.warned['e:' + text] = true;
    var d = make('div', 'tm-err');
    d.appendChild(make('b', '', 'Ralat. '));
    d.appendChild(document.createTextNode(text));
    msg.warn.appendChild(d);
    msg.errorShown = true;
    scrollLog(false);
  }

  function finishAssistant(msg, usage) {
    if (msg.raf) {
      cancelAnimationFrame(msg.raf);
      msg.raf = 0;
    }
    if (msg.text) {
      msg.thinking.hidden = true;
      renderMarkdown(msg.md, msg.text);
    } else {
      msg.thinking.hidden = true;
    }
    if (usage && (usage.prompt_tokens || usage.completion_tokens)) {
      var u = make('div', 'tm-hint', 'Token: ' + (usage.prompt_tokens || 0) + ' masuk · ' + (usage.completion_tokens || 0) + ' keluar');
      msg.warn.appendChild(u);
    }
    if (!msg.text.trim() && !msg.errorShown) {
      addError(msg, 'Tiada jawapan diterima. Cuba soalan yang lebih khusus atau semak status AI.');
    }
    if (msg.text.trim()) {
      state.history.push({ role: 'assistant', content: msg.text });
    }
    scrollLog(false);
  }

  function setBusy(on) {
    state.busy = on;
    el.send.disabled = on;
    el.stop.hidden = !on;
    el.hint.textContent = on ? 'AI sedang menjawab…' : 'Enter untuk hantar · Shift+Enter baris baharu';
  }

  function readStream(res, onEvent) {
    var reader = res.body.getReader();
    var decoder = new TextDecoder('utf-8');
    var buffer = '';

    function handleLine(line) {
      line = line.trim();
      if (!line) return;
      try {
        onEvent(JSON.parse(line));
      } catch (e) {
        /* Abaikan baris yang tidak lengkap atau bukan JSON. */
      }
    }

    function pump() {
      return reader.read().then(function (r) {
        if (r.done) {
          buffer += decoder.decode();
          if (buffer.trim()) handleLine(buffer);
          return;
        }
        buffer += decoder.decode(r.value, { stream: true });
        var idx;
        while ((idx = buffer.indexOf('\n')) >= 0) {
          handleLine(buffer.slice(0, idx));
          buffer = buffer.slice(idx + 1);
        }
        return pump();
      });
    }
    return pump();
  }

  function send(text) {
    text = String(text || '').trim();
    if (!text || state.busy) return;
    addUser(text);
    state.history.push({ role: 'user', content: text });
    state.history = state.history.slice(-24);
    state.stick = true;

    var msg = addAssistant();
    setBusy(true);
    var controller = new AbortController();
    state.controller = controller;
    var runId = ++state.runId;

    var payload = {
      mode: state.mode,
      messages: state.history.slice(-20),
      agent: true
    };

    if (apiIssue()) {
      addError(msg, apiIssue());
      finishAssistant(msg);
      state.controller = null;
      setBusy(false);
      return;
    }

    fetch(API.chat, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal
    }).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (raw) {
          var data = null;
          try { data = JSON.parse(raw); } catch (e) { data = null; }
          var m = data && (data.error || data.detail);
          if (!m) {
            m = res.status === 404
              ? 'API chat tidak dijumpai. Buka melalui "python serve.py", bukan pelayan statik.'
              : 'Pelayan menjawab HTTP ' + res.status + '.';
          }
          throw new Error(m);
        });
      }
      if (!res.body) throw new Error('Pelayar tidak menyokong respons penstriman.');
      return readStream(res, function (evt) {
        if (runId !== state.runId) return;
        if (!evt || typeof evt !== 'object') return;
        if (typeof evt.c === 'string' && evt.c) {
          msg.text += evt.c;
          setThinking(msg, 'Menulis jawapan…');
          scheduleText(msg);
        }
        if (evt.a) addToolEvent(msg, evt.a);
        if (evt.sumber) addSources(msg, evt.sumber);
        if (evt.amaran) addWarning(msg, evt.amaran);
        if (evt.error) addError(msg, evt.error);
        if (evt.done) {
          msg.done = true;
          if (evt.sumber) addSources(msg, evt.sumber);
          finishAssistant(msg, evt.usage);
        }
      });
    }).then(function () {
      if (runId !== state.runId) return;
      if (!msg.done) {
        addWarning(msg, 'Sambungan tamat tanpa isyarat selesai. Semak jawapan dan sumber sebelum digunakan.');
        finishAssistant(msg);
      }
    }).catch(function (err) {
      if (runId !== state.runId) return;
      if (err && err.name === 'AbortError') {
        addWarning(msg, 'Jawapan dihentikan oleh pengguna.');
        if (msg.text.trim()) state.history.push({ role: 'assistant', content: msg.text + '\n\n[Jawapan dihentikan.]' });
        finishAssistant(msg);
        return;
      }
      addError(msg, err && err.message ? err.message : 'Ralat sambungan tidak diketahui.');
      finishAssistant(msg);
    }).then(function () {
      if (runId !== state.runId) return;
      state.controller = null;
      setBusy(false);
      el.input.focus();
    });
  }

  /* ---------- Status AI ---------- */
  function renderStatus(fetchError) {
    el.aiStatus.className = 'tm-pill tm-pill-status';
    var s = state.status;
    if (fetchError) {
      el.aiStatus.className += ' is-bad';
      el.aiLabel.textContent = 'Pelayan tidak dikesan';
      el.aiDetail.textContent = fetchError;
      el.aiStatus.title = fetchError;
      renderAiCard();
      return;
    }
    if (!s) {
      el.aiStatus.className += ' is-loading';
      el.aiLabel.textContent = 'Menyemak AI…';
      return;
    }
    if (s.state === 'ok') {
      el.aiStatus.className += ' is-ok';
      el.aiLabel.textContent = 'AI sedia';
      el.aiDetail.textContent = s.provider + ' · ' + s.model + (s.latency ? ' · ' + s.latency + ' ms' : '') + ' · klik untuk uji semula.';
    } else if (s.state === 'bad') {
      el.aiStatus.className += ' is-bad';
      el.aiLabel.textContent = s.label || 'AI gagal';
      el.aiDetail.textContent = s.detail || 'Semak kunci API dan nama model dalam .env.';
    } else {
      el.aiStatus.className += ' is-warn';
      el.aiLabel.textContent = s.label || 'AI belum sedia';
      el.aiDetail.textContent = s.detail || 'Isi kunci API dalam .env, kemudian mulakan semula pelayan.';
    }
    el.aiStatus.title = (s.provider || '') + ' · ' + (s.model || '') + (s.base ? ' · ' + s.base : '') + ' — klik untuk uji';
    renderAiCard();
  }

  function loadStatus(probe) {
    if (probe) {
      el.aiStatus.className = 'tm-pill tm-pill-status is-loading';
      el.aiLabel.textContent = 'Menguji sambungan…';
      el.aiDetail.textContent = 'Menghantar permintaan kecil kepada model.';
    }
    getJSON(API.status + (probe ? '?probe=1' : '')).then(function (s) {
      state.status = s;
      renderStatus();
    }).catch(function (err) {
      state.status = null;
      renderStatus(err.message || 'Gagal menyemak status AI.');
    });
  }

  /* ---------- Panel audit ---------- */
  function auditSummary() {
    return (state.audit && state.audit.ringkasan) || (state.data && state.data.audit) || null;
  }

  function renderAuditPill() {
    var r = auditSummary();
    if (!r) {
      el.auditPill.textContent = 'Audit: belum dimuatkan';
      return;
    }
    if (!r.gagal && !r.amaran) {
      el.auditPill.textContent = 'Audit: tiada isu kritikal';
    } else {
      el.auditPill.textContent = 'Audit: ' + (r.gagal || 0) + ' gagal · ' + (r.amaran || 0) + ' amaran';
    }
    el.auditPill.title = (r.jumlah || 0) + ' pemeriksaan · ' + (r.perlu_tindakan || 0) + ' perlu tindakan';
  }

  function statTile(label, value, cls) {
    var d = make('div', 'tm-stat' + (cls ? ' ' + cls : ''));
    d.appendChild(make('b', '', value));
    d.appendChild(make('small', '', label));
    return d;
  }

  function askButton(topic) {
    var b = make('button', 'tm-ask', 'Tanya tentang isu ini');
    b.type = 'button';
    b.addEventListener('click', function () { askAbout(topic); });
    return b;
  }

  function renderStatusKemaskini() {
    var r = auditSummary();
    var list = (state.audit && state.audit.semakan) || [];
    var by = {};
    list.forEach(function (x) { by[x.id] = x; });
    var ok = function (id) { return by[id] && by[id].status === 'lulus'; };

    if (el.statusAfter) {
      el.statusAfter.textContent = r
        ? (r.gagal || 0) + ' Gagal · ' + (r.amaran || 0) + ' Amaran · ' + (r.makluman || 0) + ' Makluman · ' + (r.lulus || 0) + ' Lulus'
        : 'Audit belum dimuatkan';
    }
    if (el.statusTime) {
      el.statusTime.textContent = fmtTime(new Date().toISOString());
    }

    var fixed = [];
    if (ok('fakta-asas')) fixed.push('Tarikh, masa, tempat dan institusi diselaraskan dengan PDF muka 1.');
    if (ok('peta-slaid')) fixed.push('Rujukan slaid dilabel "Muka PDF buku program (42 m/s)" dan dipetakan kepada 28 Slaid HTML.');
    var ph = state.data && state.data.placeholder;
    if (typeof ph === 'number' && ph < 75) fixed.push('Placeholder berkurang daripada 75 kepada ' + ph + '; 4 [SAHKAN URUTAN LAGU] diselesaikan mengikut PDF muka 5.');
    if (ok('nama-seragam') && ok('nama-mc')) fixed.push('Ejaan MC1 diselaraskan kepada muka 4: Muhammad Taqiyuddin (variasi PDF dilaporkan).');

    if (el.statusFixed) {
      el.statusFixed.textContent = '';
      fixed.forEach(function (x) { el.statusFixed.appendChild(make('li', '', x)); });
    }

    var wait = [];
    var labels = {
      'pengerusi-majlis': 'Nama Pengerusi Majlis — PDF tidak menamakan; perlu jawapan penganjur.',
      'placeholder': 'Penyampai hadiah setiap kategori ([PENYAMPAI: SAHKAN]) — PDF tidak menamakan.',
      'masa-aturcara': 'Durasi/tempo setiap item — masa skrip kekal CADANGAN sehingga pengurus pentas mengesahkan.',
      'nota-semakan': 'Nota semakan dokumen — keputusan penyelaras belum direkod sepenuhnya.',
      'tajuk-ucapan': 'Petikan tajuk ucapan — dikekalkan seperti teks asal PDF.'
    };
    ['pengerusi-majlis', 'placeholder', 'masa-aturcara', 'nota-semakan', 'tajuk-ucapan'].forEach(function (id) {
      var chk = by[id];
      if (chk && chk.status !== 'lulus' && chk.status !== 'selesai') wait.push(labels[id] || chk.tajuk);
    });
    if (el.statusWait) {
      el.statusWait.textContent = '';
      if (!wait.length) wait.push('Tiada perkara tertunggak dalam audit semasa.');
      wait.forEach(function (x) { el.statusWait.appendChild(make('li', '', x)); });
    }
  }

  function refreshStatus() {
    if (el.statusRefresh) el.statusRefresh.disabled = true;
    if (el.statusTime) el.statusTime.textContent = 'Mengira semula…';
    Promise.all([getJSON(API.audit), getJSON(API.data)]).then(function (res) {
      state.audit = res[0];
      state.data = res[1];
      renderAudit();
      renderData();
      renderStatusKemaskini();
      toast('Status kemaskini dikira semula daripada data semasa.');
    }).catch(function (err) {
      toast('Tidak dapat mengira semula: ' + err.message);
      renderStatusKemaskini();
    }).then(function () {
      if (el.statusRefresh) el.statusRefresh.disabled = false;
    });
  }

  function askAbout(topic) {
    var clean = String(topic || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    el.input.value = 'Terangkan isu "' + clean + '": apakah bukti dalam data, kesannya pada majlis, dan tindakan yang perlu diambil?';
    el.input.focus();
    el.input.scrollIntoView({ behavior: 'smooth', block: 'center' });
    toast('Soalan dimasukkan. Semak kemudian tekan Hantar.');
  }

  function renderAudit() {
    var a = state.audit;
    if (!a) return;
    var r = a.ringkasan || {};
    var checks = a.semakan || [];

    el.auditCount.textContent = r.jumlah || checks.length || '';
    el.auditSummary.textContent = '';
    el.auditSummary.appendChild(statTile('Gagal', r.gagal || 0, 'is-gagal'));
    el.auditSummary.appendChild(statTile('Amaran', r.amaran || 0, 'is-amaran'));
    el.auditSummary.appendChild(statTile('Lulus', r.lulus || 0, 'is-lulus'));
    el.auditSummary.appendChild(statTile('Makluman', r.makluman || 0, 'is-makluman'));

    el.auditFilters.textContent = '';
    var counts = { semua: checks.length, gagal: 0, amaran: 0, lulus: 0, makluman: 0 };
    checks.forEach(function (x) { if (counts[x.status] !== undefined) counts[x.status]++; });
    ['semua', 'gagal', 'amaran', 'makluman', 'lulus'].forEach(function (key) {
      var b = make('button', 'tm-filter', (key === 'semua' ? 'Semua' : STATUS_LABEL[key]) + ' ' + (counts[key] || 0));
      b.type = 'button';
      b.setAttribute('aria-pressed', String(state.filter === key));
      b.addEventListener('click', function () {
        state.filter = key;
        renderAudit();
      });
      el.auditFilters.appendChild(b);
    });

    el.auditList.textContent = '';
    var list = checks.filter(function (x) { return state.filter === 'semua' || x.status === state.filter; });
    list.sort(function (x, y) {
      var rx = STATUS_RANK[x.status] === undefined ? 9 : STATUS_RANK[x.status];
      var ry = STATUS_RANK[y.status] === undefined ? 9 : STATUS_RANK[y.status];
      if (rx !== ry) return rx - ry;
      return String(x.tajuk || '').localeCompare(String(y.tajuk || ''));
    });
    if (!list.length) {
      el.auditList.appendChild(make('p', 'tm-loading', 'Tiada pemeriksaan untuk tapisan ini.'));
    }
    list.forEach(function (x) {
      var d = make('details', 'tm-audit-item');
      d.dataset.status = x.status || 'makluman';
      if (state.openAudit.has(x.id)) d.open = true;
      d.addEventListener('toggle', function () {
        if (d.open) state.openAudit.add(x.id);
        else state.openAudit.delete(x.id);
      });
      var s = make('summary');
      s.appendChild(make('span', 'tm-dot'));
      s.appendChild(make('span', 'tm-audit-title', x.tajuk || x.id || 'Pemeriksaan'));
      s.appendChild(make('span', 'tm-badge is-' + (x.status || 'makluman'), STATUS_LABEL[x.status] || x.status || '—'));
      d.appendChild(s);

      var body = make('div', 'tm-audit-body');
      body.appendChild(make('p', '', x.keterangan || 'Tiada keterangan.'));
      if (Array.isArray(x.bukti) && x.bukti.length) {
        body.appendChild(make('h4', '', 'Bukti'));
        var ul = make('ul');
        x.bukti.slice(0, 10).forEach(function (b) { ul.appendChild(make('li', '', b)); });
        body.appendChild(ul);
      }
      if (x.tindakan) {
        body.appendChild(make('h4', '', 'Tindakan'));
        body.appendChild(make('div', 'tm-act', x.tindakan));
      }
      if (Array.isArray(x.sumber) && x.sumber.length) {
        body.appendChild(make('h4', '', 'Sumber'));
        var srcWrap = make('div', 'tm-sources');
        x.sumber.forEach(function (src) {
          var chip = make('button', 'tm-src', src);
          chip.type = 'button';
          chip.title = 'Klik untuk salin rujukan';
          chip.addEventListener('click', function () { copyText(src); });
          srcWrap.appendChild(chip);
        });
        body.appendChild(srcWrap);
      }
      body.appendChild(askButton(x.tajuk || x.id || 'isu audit'));
      d.appendChild(body);
      el.auditList.appendChild(d);
    });

    renderAuditPill();
    renderStatusKemaskini();
  }

  function loadAudit() {
    el.auditRefresh.disabled = true;
    getJSON(API.audit).then(function (a) {
      state.audit = a;
      renderAudit();
    }).catch(function (err) {
      el.auditList.textContent = '';
      el.auditList.appendChild(make('p', 'tm-loading', 'Audit tidak dapat dimuatkan: ' + err.message));
      el.auditSummary.textContent = '';
      el.auditFilters.textContent = '';
      el.auditCount.textContent = '';
    }).then(function () {
      el.auditRefresh.disabled = false;
    });
  }

  /* ---------- Panel semakan ---------- */
  function renderSemakan() {
    var s = state.semakan;
    if (!s) return;
    el.semakanList.textContent = '';
    var dok = s.dokumen || {};
    var rows = dok.semakan || [];
    var heading = make('p', 'tm-rail-note');
    heading.textContent = 'Nota dokumen: ' + rows.length + ' isu terbuka.';
    el.semakanList.appendChild(heading);

    if (!rows.length) {
      el.semakanList.appendChild(make('p', 'tm-loading', 'Tiada nota semakan dokumen.'));
    }
    rows.forEach(function (x, idx) {
      var item = make('div', 'tm-sem-item');
      item.appendChild(make('span', 'tm-sem-slide', x.slaid || ('Baris ' + (idx + 1))));
      item.appendChild(make('h3', '', (idx + 1) + '. ' + (x.isu || 'Isu tanpa tajuk')));
      item.appendChild(make('p', '', x.tindakan || 'Tiada tindakan dicatat.'));
      item.appendChild(askButton(x.isu || ('isu dokumen ' + (idx + 1))));
      el.semakanList.appendChild(item);
    });

    var ns = s.nota_data_skrip || {};
    var scriptWrap = make('div', 'tm-sem-script');
    scriptWrap.appendChild(make('h3', '', 'Nota data skrip (' + (ns.bilangan || 0) + ')'));
    scriptWrap.appendChild(make('p', '', 'Amaran dalam skrip pengacara. Sesetengahnya mungkin sudah selesai; sahkan dengan penyelaras.'));
    if (ns.bilangan) {
      var det = make('details');
      det.appendChild(make('summary', '', 'Lihat ' + ns.bilangan + ' nota'));
      var ul = make('ul');
      var shown = 0;
      (ns.jadual || []).forEach(function (t) {
        (t.baris || []).forEach(function (row) {
          if (shown >= 30) return;
          shown++;
          var d = row.data || {};
          var no = d['Bil.'] ? d['Bil.'] + '. ' : '';
          var label = d['Perkara'] || d['Isu'] || 'Nota';
          var who = d['Siapa perlu mengesahkan'] || d['Tindakan'] || '';
          ul.appendChild(make('li', '', no + label + (who ? ' — ' + who : '')));
        });
      });
      if (!shown) ul.appendChild(make('li', '', 'Tiada baris nota.'));
      det.appendChild(ul);
      scriptWrap.appendChild(det);
    }
    el.semakanList.appendChild(scriptWrap);
  }

  function loadSemakan() {
    el.semakanRefresh.disabled = true;
    getJSON(API.semakan).then(function (s) {
      state.semakan = s;
      renderSemakan();
    }).catch(function (err) {
      el.semakanList.textContent = '';
      el.semakanList.appendChild(make('p', 'tm-loading', 'Senarai semakan tidak dapat dimuatkan: ' + err.message));
    }).then(function () {
      el.semakanRefresh.disabled = false;
    });
  }

  /* ---------- Panel pengesahan ---------- */
  function sahBadge(item) {
    var b = make('span', 'sah-badge');
    b.dataset.state = item.status === 'disahkan' ? 'disahkan' : 'menunggu';
    b.textContent = item.status === 'disahkan' ? '\u2713 Disahkan' : '! Menunggu';
    return b;
  }

  function renderSah() {
    var d = state.sah;
    if (!d) return;
    var items = (Array.isArray(d.item) ? d.item : []).slice();
    var ring = d.ringkasan || { jumlah: items.length, disahkan: 0, menunggu: items.length };
    el.sahCount.textContent = ring.menunggu ? String(ring.menunggu) : '\u2713';
    el.sahList.textContent = '';
    el.sahList.appendChild(make('p', 'tm-rail-note', ring.disahkan + ' disahkan \u00b7 ' + ring.menunggu + ' menunggu \u00b7 ' + ring.jumlah + ' item'));

    if (!items.length) {
      el.sahList.appendChild(make('p', 'tm-loading', 'Tiada item pengesahan.'));
      return;
    }
    items.sort(function (a, b) {
      return (a.status === 'disahkan' ? 1 : 0) - (b.status === 'disahkan' ? 1 : 0);
    });
    items.forEach(function (item) {
      var row = make('div', 'tm-sah-row');
      var body = make('div', 'tm-sah-body');
      body.appendChild(sahBadge(item));
      body.appendChild(make('b', '', item.label || item.id));
      body.appendChild(make('small', '', (item.kategori || 'Item') + ' \u00b7 ' + (item.status === 'disahkan' ? 'Disahkan oleh ' + (item.disahkan_oleh || 'pihak berautoriti') + (item.masa ? ' \u00b7 ' + fmtTime(item.masa) : '') : 'Menunggu pengesahan berautoriti')));
      if (item.nilai) body.appendChild(make('p', '', 'Nilai: ' + item.nilai));
      else if (item.nota) body.appendChild(make('p', '', item.nota));
      row.appendChild(body);
      var btn = make('button', 'tm-btn tm-btn-mini', item.status === 'disahkan' ? 'Lihat' : 'Sahkan');
      btn.type = 'button';
      btn.addEventListener('click', function () {
        if (window.Pengesahan) window.Pengesahan.open(item.id);
      });
      row.appendChild(btn);
      el.sahList.appendChild(row);
    });
  }

  function loadSah() {
    el.sahRefresh.disabled = true;
    getJSON(API.sah).then(function (d) {
      state.sah = d;
      renderSah();
    }).catch(function (err) {
      el.sahCount.textContent = '';
      el.sahList.textContent = '';
      el.sahList.appendChild(make('p', 'tm-loading', 'Rekod pengesahan tidak dapat dimuatkan: ' + err.message));
    }).then(function () {
      el.sahRefresh.disabled = false;
    });
  }

  /* ---------- Panel data ---------- */
  function renderData() {
    var d = state.data;
    if (!d) return;
    el.dataStats.textContent = '';
    el.dataStats.appendChild(statTile('Slaid', d.slaid || 0));
    el.dataStats.appendChild(statTile('Sesi', d.sesi || 0));
    el.dataStats.appendChild(statTile('Fail skrip', d.skrip || 0));
    el.dataStats.appendChild(statTile('Nota semakan', d.semakan || 0));
    el.dataStats.appendChild(statTile('Placeholder', d.placeholder || 0, d.placeholder ? 'is-amaran' : 'is-lulus'));
    el.dataStats.appendChild(statTile('Pemeriksaan', (d.audit && d.audit.jumlah) || 0));

    el.dataFiles.textContent = '';
    (d.files || []).forEach(function (f) {
      var row = make('div', 'tm-file');
      row.appendChild(make('code', '', f.fail || '?'));
      row.appendChild(make('small', '', fmtBytes(f.saiz) + ' · ' + fmtTime(f.mtime)));
      el.dataFiles.appendChild(row);
    });
    if (!(d.files || []).length) {
      el.dataFiles.appendChild(make('p', 'tm-loading', 'Tiada maklumat fail.'));
    }
    el.dataPill.textContent = 'Data: ' + (d.slaid || 0) + ' slaid · ' + (d.skrip || 0) + ' skrip';
    renderAuditPill();
    renderStatusKemaskini();
  }

  function renderAiCard() {
    if (!el.aiCard) return;
    el.aiCard.textContent = '';
    el.aiCard.appendChild(make('h3', '', 'Konfigurasi AI'));
    var s = state.status;
    if (!s) {
      el.aiCard.appendChild(make('p', '', 'Status AI belum tersedia. Klik status di atas untuk mencuba.'));
      return;
    }
    var dl = make('dl');
    function row(k, v, cls) {
      dl.appendChild(make('dt', '', k));
      var dd = make('dd');
      if (cls) {
        var span = make('span', 'tm-keyline ' + cls);
        span.appendChild(make('span', 'tm-dot'));
        span.appendChild(document.createTextNode(v));
        dd.appendChild(span);
      } else {
        dd.textContent = v;
      }
      dl.appendChild(dd);
    }
    row('Pembekal', s.provider || '—');
    row('Model', s.model || '—');
    row('Asas', s.base || '—');
    row('Kunci API', s.key_set ? 'Diisi' : 'Belum diisi', s.key_set ? 'is-ok' : 'is-bad');
    row('Titik setempat', s.local_base ? 'Ya' : 'Tidak');
    row('Versi', (s.version || '—') + (s.python ? ' · Python ' + s.python : ''));
    el.aiCard.appendChild(dl);
    if (s.detail) el.aiCard.appendChild(make('p', '', s.detail));
    var b = make('button', 'tm-btn tm-btn-mini', 'Uji sambungan');
    b.type = 'button';
    b.style.marginTop = '.45rem';
    b.addEventListener('click', function () { loadStatus(true); });
    el.aiCard.appendChild(b);
  }

  function loadData() {
    el.dataRefresh.disabled = true;
    getJSON(API.data).then(function (d) {
      state.data = d;
      renderData();
    }).catch(function (err) {
      el.dataStats.textContent = '';
      el.dataStats.appendChild(make('p', 'tm-loading', 'Statistik data tidak dapat dimuatkan: ' + err.message));
      el.dataFiles.textContent = '';
      el.dataPill.textContent = 'Data: tidak tersedia';
    }).then(function () {
      el.dataRefresh.disabled = false;
    });
  }

  function runSemak() {
    el.semakRun.disabled = true;
    el.semakStatus.className = 'tm-semak-status';
    el.semakStatus.textContent = 'Menjalankan semakan data…';
    el.semakOut.hidden = true;
    getJSON(API.semak, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}'
    }).then(function (r) {
      el.semakStatus.textContent = (r.ok ? 'Lulus' : 'Gagal') + ' · ' + (r.ms || 0) + ' ms · ' + (r.arahan || 'node scripts/semak-data.mjs');
      el.semakStatus.className = 'tm-semak-status ' + (r.ok ? 'is-ok' : 'is-bad');
      el.semakOut.textContent = r.output || '(tiada output)';
      el.semakOut.hidden = false;
    }).catch(function (err) {
      el.semakStatus.textContent = 'Tidak dapat dijalankan: ' + err.message;
      el.semakStatus.className = 'tm-semak-status is-bad';
    }).then(function () {
      el.semakRun.disabled = false;
    });
  }

  /* ---------- Tab, mod dan borang ---------- */
  function setTab(name) {
    state.tab = name;
    all('.tm-rail-tab').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.tab === name));
    });
    all('.tm-panel').forEach(function (p) {
      p.hidden = p.dataset.panel !== name;
    });
  }

  function setMode(mode) {
    if (!MODE_LABEL[mode]) return;
    state.mode = mode;
    all('.tm-mode').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
    });
    el.chatSub.textContent = 'Mod ' + MODE_LABEL[mode] + ' · ' + MODE_HINT[mode];
    el.input.placeholder = mode === 'pengacara'
      ? 'Contoh: Baca Item 16 dan nyatakan MC yang bertugas.'
      : mode === 'penerima'
        ? 'Contoh: Cari semua anugerah untuk Muhammad Adam Hakimie.'
        : mode === 'audit'
          ? 'Contoh: Jalankan audit penuh dan senaraikan kegagalan dahulu.'
          : 'Contoh: Siapa perasmi rasmi dan adakah data bercanggah?';
    renderQuick();
  }

  function renderQuick() {
    el.quick.textContent = '';
    (QUICK[state.mode] || QUICK.tanya).forEach(function (q) {
      var b = make('button', 'tm-chip', q);
      b.type = 'button';
      b.title = q;
      b.addEventListener('click', function () {
        if (state.busy) { toast('Tunggu jawapan semasa selesai dahulu.'); return; }
        el.input.value = q;
        el.input.focus();
        el.input.style.height = 'auto';
        el.input.style.height = Math.min(el.input.scrollHeight, 180) + 'px';
      });
      el.quick.appendChild(b);
    });
  }

  function resetChat() {
    state.runId++;
    if (state.controller) state.controller.abort();
    state.controller = null;
    setBusy(false);
    state.history = [];
    state.stick = true;
    el.log.innerHTML = EMPTY_HTML;
    el.empty = byId('tm-empty');
    el.input.value = '';
    el.input.style.height = 'auto';
    el.input.focus();
    toast('Perbualan baharu dimulakan.');
  }

  function bind() {
    el.form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = el.input.value.trim();
      if (!text) return;
      if (state.busy) { toast('Tunggu jawapan semasa selesai dahulu.'); return; }
      el.input.value = '';
      el.input.style.height = 'auto';
      send(text);
    });

    el.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        if (el.form.requestSubmit) el.form.requestSubmit();
        else el.form.dispatchEvent(new Event('submit', { cancelable: true }));
      }
    });

    el.input.addEventListener('input', function () {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 180) + 'px';
    });

    el.stop.addEventListener('click', function () {
      if (state.controller) {
        state.controller.abort();
        toast('Menghentikan jawapan…');
      }
    });

    el.reset.addEventListener('click', resetChat);

    el.log.addEventListener('scroll', function () {
      state.stick = nearBottom();
    });

    el.aiStatus.addEventListener('click', function () {
      if (state.busy) return;
      loadStatus(true);
    });

    all('.tm-mode').forEach(function (b) {
      b.addEventListener('click', function () { setMode(b.dataset.mode); });
    });

    all('.tm-rail-tab').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.dataset.tab); });
    });

    el.auditRefresh.addEventListener('click', function () {
      loadAudit();
      loadData();
      renderStatusKemaskini();
    });
    el.statusRefresh.addEventListener('click', refreshStatus);
    el.semakanRefresh.addEventListener('click', loadSemakan);
    el.sahRefresh.addEventListener('click', loadSah);
    el.sahOpenWait.addEventListener('click', function () { if (window.Pengesahan) window.Pengesahan.list('menunggu'); });
    el.sahOpenAll.addEventListener('click', function () { if (window.Pengesahan) window.Pengesahan.list('semua'); });
    el.dataRefresh.addEventListener('click', loadData);
    el.semakRun.addEventListener('click', runSemak);
    document.addEventListener('pengesahan:updated', loadSah);
  }

  function boot() {
    cacheDom();
    bind();
    setMode('tanya');
    setTab('audit');
    setBusy(false);
    renderAiCard();
    loadStatus();
    loadData();
    loadAudit();
    loadSemakan();
    loadSah();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
