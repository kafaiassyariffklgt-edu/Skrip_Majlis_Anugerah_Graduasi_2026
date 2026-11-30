/* Pembantu Sistem Majlis - widget chat terapung untuk semua halaman.
   Memanggil /api/chat pada serve.py. Kunci API kekal di pelayan.
   Semua teks model dirender sebagai DOM, bukan innerHTML. */
(function () {
  'use strict';

  var SCRIPT = document.currentScript;
  var ROOT = '';
  try {
    if (SCRIPT && SCRIPT.src) ROOT = new URL('../', SCRIPT.src).href;
  } catch (e) { /* fallback path relatif */ }
  var LOGO = ROOT + 'logo-kafai-as-syariff.svg';
  var TANYA_URL = ROOT + 'tanya.html';

  var API = { chat: '/api/chat', status: '/api/status' };
  var OKEY = 'psm-open-v1';
  var HKEY = 'psm-history-v1';
  var MAX_HISTORY = 12;

  var QUICK = [
    'Ringkaskan fakta rasmi majlis ini.',
    'Apakah isu yang masih belum selesai?',
    'Siapa perasmi rasmi dan adakah data bercanggah?',
    'Baca Item 16 dan nyatakan MC yang bertugas.'
  ];

  var state = {
    open: false,
    busy: false,
    history: [],
    status: null,
    statusBusy: false,
    controller: null,
    runId: 0,
    offline: false
  };

  var el = {};

  /* ---------- Utiliti ---------- */
  function byId(id) { return document.getElementById(id); }
  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function readSession(key) {
    try { return sessionStorage.getItem(key); } catch (e) { return null; }
  }
  function writeSession(key, val) {
    try { sessionStorage.setItem(key, val); } catch (e) { /* storan tidak tersedia */ }
  }
  function timeLabel(ts) {
    try { return new Date(ts).toLocaleTimeString('ms-MY', { hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return ''; }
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
    var wrap = make('div', 'psm-tablewrap');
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

  /* ---------- Storan perbualan ---------- */
  function loadHistory() {
    var raw = readSession(HKEY);
    if (!raw) return [];
    try {
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (m) {
        return m && (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' && m.content.trim();
      }).slice(-MAX_HISTORY).map(function (m) {
        return {
          role: m.role,
          content: String(m.content || '').slice(0, 12000),
          tools: Array.isArray(m.tools) ? m.tools.slice(0, 8) : [],
          sources: Array.isArray(m.sources) ? m.sources.slice(0, 20) : [],
          warnings: Array.isArray(m.warnings) ? m.warnings.slice(0, 6) : [],
          error: typeof m.error === 'string' ? m.error.slice(0, 600) : '',
          at: Number(m.at) || Date.now()
        };
      });
    } catch (e) { return []; }
  }

  function saveHistory() {
    try { writeSession(HKEY, JSON.stringify(state.history.slice(-MAX_HISTORY))); }
    catch (e) { /* storan penuh */ }
  }

  function cleanMessage(m) {
    return {
      role: m.role,
      content: m.content,
      tools: (m.tools || []).slice(0, 8),
      sources: (m.sources || []).slice(0, 20),
      warnings: (m.warnings || []).slice(0, 6),
      error: m.error || '',
      at: m.at || Date.now()
    };
  }

  /* ---------- Render mesej ---------- */
  function renderTools(refs, m) {
    var tools = Array.isArray(m.tools) ? m.tools : [];
    if (!tools.length) { refs.tools.hidden = true; return; }
    refs.tools.hidden = false;
    refs.summary.textContent = 'Alat data \u00b7 ' + tools.length;
    refs.toolsList.textContent = '';
    tools.forEach(function (t) {
      t = t || {};
      var li = make('li');
      var name = make('div', 'psm-tool-name');
      name.appendChild(make('span', '', t.nama || 'alat'));
      if (t.ms !== undefined && t.ms !== null || t.ok === false) {
        name.appendChild(make('em', '', t.ok === false ? 'gagal' : (Number(t.ms) || 0) + ' ms'));
      }
      li.appendChild(name);
      if (t.args && typeof t.args === 'object' && Object.keys(t.args).length) {
        var argText;
        try { argText = JSON.stringify(t.args); } catch (e) { argText = String(t.args); }
        if (argText.length > 300) argText = argText.slice(0, 300) + '\u2026';
        li.appendChild(make('code', '', argText));
      }
      if (t.ringkas) li.appendChild(make('p', '', String(t.ringkas)));
      refs.toolsList.appendChild(li);
    });
  }

  function renderSources(refs, m) {
    var arr = Array.isArray(m.sources) ? m.sources : [];
    refs.src.textContent = '';
    if (!arr.length) { refs.src.hidden = true; return; }
    refs.src.hidden = false;
    var max = 10;
    arr.slice(0, max).forEach(function (s) {
      var chip = make('span', 'psm-chip', String(s));
      chip.title = String(s);
      refs.src.appendChild(chip);
    });
    if (arr.length > max) refs.src.appendChild(make('span', 'psm-chip', '+' + (arr.length - max)));
  }

  function renderWarnings(refs, m) {
    var list = (m.warnings || []).filter(Boolean);
    if (!list.length) { refs.warn.hidden = true; return; }
    refs.warn.hidden = false;
    refs.warn.textContent = list.join('\n');
  }

  function renderError(refs, m) {
    if (!m.error) { refs.err.hidden = true; return; }
    refs.err.hidden = false;
    refs.err.textContent = m.error;
  }

  function buildMessage(m, live) {
    var isUser = m.role === 'user';
    var node = make('div', 'psm-msg ' + (isUser ? 'psm-msg-user' : 'psm-msg-ai'));
    var head = make('div', 'psm-msg-head');
    head.appendChild(make('b', '', isUser ? 'Anda' : 'Pembantu'));
    head.appendChild(make('span', 'psm-msg-time', timeLabel(m.at)));
    node.appendChild(head);

    var bubble = make('div', 'psm-bubble');
    var md = null;
    if (isUser) {
      bubble.textContent = m.content;
    } else {
      md = make('div', 'psm-md');
      renderMarkdown(md, m.content || '');
      bubble.appendChild(md);
    }
    node.appendChild(bubble);

    var refs = { node: node, bubble: bubble, md: md };
    if (!isUser) {
      var tools = make('details', 'psm-tools');
      tools.hidden = true;
      var summary = make('summary');
      var toolsList = make('ul');
      tools.appendChild(summary);
      tools.appendChild(toolsList);
      node.appendChild(tools);

      var src = make('div', 'psm-src');
      src.hidden = true;
      node.appendChild(src);

      var warn = make('div', 'psm-warn');
      warn.hidden = true;
      node.appendChild(warn);

      var err = make('div', 'psm-err');
      err.hidden = true;
      node.appendChild(err);

      refs.tools = tools;
      refs.summary = summary;
      refs.toolsList = toolsList;
      refs.src = src;
      refs.warn = warn;
      refs.err = err;

      if (live) {
        var typing = make('div', 'psm-typing');
        typing.appendChild(make('i'));
        typing.appendChild(make('i'));
        typing.appendChild(make('i'));
        bubble.appendChild(typing);
        refs.typing = typing;
      }

      renderTools(refs, m);
      renderSources(refs, m);
      renderWarnings(refs, m);
      renderError(refs, m);
    }
    return refs;
  }

  function nearBottom() {
    return el.log.scrollHeight - el.log.scrollTop - el.log.clientHeight < 90;
  }

  function scrollBottom(force) {
    if (force || nearBottom()) el.log.scrollTop = el.log.scrollHeight;
  }

  function removeEmpty() {
    var box = el.log.querySelector('.psm-empty');
    if (box && box.parentNode) box.parentNode.removeChild(box);
  }

  function renderEmpty() {
    var box = make('div', 'psm-empty');
    var img = make('img');
    img.src = LOGO;
    img.alt = '';
    box.appendChild(img);
    box.appendChild(make('p', 'psm-empty-kicker', 'Pembantu sistem'));
    box.appendChild(make('h3', '', 'Pembantu Sistem Majlis'));
    box.appendChild(make('p', '', 'Tanya fakta majlis, aturcara, skrip pengacara, penerima anugerah atau isu yang belum selesai. Jawapan memetik data sebenar dan menunjukkan alat yang digunakan. Tiada data diubah.'));
    var note = make('p', 'psm-empty-note', 'Menyemak pelayan\u2026');
    note.id = 'psm-empty-note';
    box.appendChild(note);
    el.log.appendChild(box);
  }

  function renderAll() {
    el.log.textContent = '';
    if (!state.history.length) {
      renderEmpty();
      return;
    }
    state.history.forEach(function (m) {
      var refs = buildMessage(m, false);
      el.log.appendChild(refs.node);
    });
    scrollBottom(true);
  }

  function appendUser(m) {
    removeEmpty();
    var stick = nearBottom();
    var refs = buildMessage(m, false);
    el.log.appendChild(refs.node);
    if (stick || state.history.length <= 1) scrollBottom(true);
  }

  function createLive() {
    removeEmpty();
    var msg = {
      role: 'assistant', content: '', tools: [], sources: [],
      warnings: [], error: '', at: Date.now()
    };
    var refs = buildMessage(msg, true);
    el.log.appendChild(refs.node);
    scrollBottom(true);
    return { msg: msg, refs: refs, timer: 0, done: false };
  }

  function scheduleText(live) {
    if (live.timer) return;
    live.timer = setTimeout(function () {
      live.timer = 0;
      if (live.refs.md) renderMarkdown(live.refs.md, live.msg.content);
      scrollBottom(false);
    }, 90);
  }

  function mergeSources(live, arr) {
    if (!Array.isArray(arr)) return;
    arr.forEach(function (s) {
      s = String(s || '');
      if (s && live.msg.sources.indexOf(s) < 0) live.msg.sources.push(s);
    });
    renderSources(live.refs, live.msg);
  }

  function setBusy(on) {
    state.busy = !!on;
    el.send.disabled = !!on;
    el.stop.hidden = !on;
    el.hint.textContent = on
      ? 'AI sedang menjawab\u2026'
      : 'Enter hantar \u00b7 Shift+Enter baris baharu';
  }

  function finishLive(live) {
    live.done = true;
    if (live.timer) { clearTimeout(live.timer); live.timer = 0; }
    if (live.refs.md) renderMarkdown(live.refs.md, live.msg.content);
    if (live.refs.typing && live.refs.typing.parentNode) {
      live.refs.typing.parentNode.removeChild(live.refs.typing);
      live.refs.typing = null;
    }
    if (!live.msg.content.trim() && !live.msg.error) {
      live.msg.warnings.push('Tiada jawapan diterima. Cuba soalan yang lebih khusus.');
      renderWarnings(live.refs, live.msg);
    }
    if (live.msg.content.trim()) {
      state.history.push(cleanMessage(live.msg));
      saveHistory();
    }
    setBusy(false);
    scrollBottom(false);
  }

  /* ---------- Penstriman ---------- */
  function readStream(res, onEvent) {
    var reader = res.body.getReader();
    var decoder = new TextDecoder('utf-8');
    var buffer = '';

    function handle(line) {
      line = line.trim();
      if (!line) return;
      try { onEvent(JSON.parse(line)); } catch (e) { /* baris tidak lengkap */ }
    }

    function pump() {
      return reader.read().then(function (r) {
        if (r.done) {
          buffer += decoder.decode();
          if (buffer.trim()) handle(buffer);
          return;
        }
        buffer += decoder.decode(r.value, { stream: true });
        var idx;
        while ((idx = buffer.indexOf('\n')) >= 0) {
          handle(buffer.slice(0, idx));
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

    var user = { role: 'user', content: text, at: Date.now() };
    state.history.push(user);
    saveHistory();
    appendUser(user);

    el.input.value = '';
    autoGrow();
    var live = createLive();
    setBusy(true);

    var runId = ++state.runId;
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    state.controller = controller;

    var payload = {
      mode: 'tanya',
      messages: state.history.slice(-20).map(function (m) {
        return { role: m.role, content: m.content };
      }),
      agent: true
    };

    fetch(API.chat, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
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
        if (runId !== state.runId || !evt || typeof evt !== 'object') return;
        if (typeof evt.c === 'string' && evt.c) {
          live.msg.content += evt.c;
          scheduleText(live);
        }
        if (evt.a) {
          live.msg.tools.push(evt.a);
          renderTools(live.refs, live.msg);
        }
        if (evt.sumber) mergeSources(live, evt.sumber);
        if (evt.amaran) {
          live.msg.warnings.push(String(evt.amaran));
          renderWarnings(live.refs, live.msg);
        }
        if (evt.error) {
          live.msg.error = String(evt.error);
          renderError(live.refs, live.msg);
        }
        if (evt.done) {
          if (evt.sumber) mergeSources(live, evt.sumber);
          finishLive(live);
        }
      });
    }).then(function () {
      if (runId !== state.runId) return;
      if (!live.done) {
        live.msg.warnings.push('Sambungan tamat tanpa isyarat selesai. Semak jawapan dan sumber sebelum digunakan.');
        renderWarnings(live.refs, live.msg);
        finishLive(live);
      }
    }).catch(function (err) {
      if (runId !== state.runId) return;
      if (err && err.name === 'AbortError') {
        live.msg.warnings.push('Jawapan dihentikan oleh pengguna.');
        renderWarnings(live.refs, live.msg);
        if (live.msg.content.trim()) {
          live.msg.content += '\n\n[Jawapan dihentikan.]';
          if (live.refs.md) renderMarkdown(live.refs.md, live.msg.content);
        }
        finishLive(live);
        return;
      }
      live.msg.error = err && err.message ? err.message : 'Ralat sambungan tidak diketahui.';
      renderError(live.refs, live.msg);
      finishLive(live);
    }).then(function () {
      if (runId !== state.runId) return;
      state.controller = null;
      setBusy(false);
      if (state.open) el.input.focus();
    });
  }

  /* ---------- Status ---------- */
  function setStatusText(dotState, label, title) {
    var dots = document.querySelectorAll('[data-psm-dot]');
    for (var i = 0; i < dots.length; i++) dots[i].setAttribute('data-state', dotState);
    if (el.statusText) el.statusText.textContent = label;
    if (el.status) el.status.title = title || '';
  }

  function updateEmptyNote() {
    var note = byId('psm-empty-note');
    if (!note) return;
    if (state.offline) {
      note.textContent = 'Pelayan chat tidak dikesan. Jalankan python serve.py atau start.bat, kemudian buka http://localhost:4174/.';
      return;
    }
    var s = state.status;
    if (!s) { note.textContent = 'Menyemak pelayan\u2026'; return; }
    if (s.state === 'ok') {
      note.textContent = 'Sedia \u00b7 ' + (s.provider || 'AI') + ' \u00b7 jawapan berasaskan data.';
    } else if (s.state === 'bad') {
      note.textContent = s.detail || 'AI belum sedia. Semak kunci API dalam .env.';
    } else {
      note.textContent = s.detail || 'AI belum sedia; audit data tetap tersedia di halaman Tanya Majlis.';
    }
  }

  function setStatus(s) {
    var dotState = 'loading', label = 'Menyemak\u2026', title = '';
    if (s === null) {
      dotState = 'bad';
      label = 'Pelayan tidak dikesan';
      title = 'Jalankan python serve.py atau start.bat, kemudian buka http://localhost:4174/.';
    } else if (s.state === 'ok') {
      dotState = 'ok';
      label = 'Sedia';
      title = (s.provider || 'AI') + ' \u00b7 ' + (s.model || '') +
        (s.latency ? ' \u00b7 ' + s.latency + ' ms' : '');
    } else if (s.state === 'bad') {
      dotState = 'bad';
      label = s.label || 'AI gagal';
      title = s.detail || 'Semak kunci API dan nama model dalam .env.';
    } else {
      dotState = 'warn';
      label = s.label || 'AI belum sedia';
      title = s.detail || 'Isi kunci API dalam .env, kemudian mulakan semula pelayan.';
    }
    setStatusText(dotState, label, (title ? title + ' \u2014 ' : '') + 'Klik untuk uji sambungan.');
    updateEmptyNote();
  }

  function checkStatus(probe) {
    if (state.statusBusy) return;
    if (typeof fetch !== 'function') { state.offline = true; setStatus(null); return; }
    state.statusBusy = true;
    if (probe) setStatusText('loading', 'Menguji sambungan\u2026', 'Menghantar permintaan kecil kepada model.');

    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (controller) { try { controller.abort(); } catch (e) { /* sudah tamat */ } }
    }, probe ? 45000 : 12000);

    fetch(API.status + (probe ? '?probe=1' : ''), {
      cache: 'no-store',
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    }).then(function (s) {
      state.status = s;
      state.offline = false;
      setStatus(s);
    }).catch(function () {
      state.status = null;
      state.offline = true;
      setStatus(null);
    }).then(function () {
      clearTimeout(timer);
      state.statusBusy = false;
    });
  }

  /* ---------- Buka / tutup ---------- */
  function setOpen(on, silent) {
    state.open = !!on;
    el.panel.hidden = !state.open;
    el.launcher.setAttribute('aria-expanded', String(state.open));
    writeSession(OKEY, state.open ? '1' : '0');
    if (state.open) {
      scrollBottom(true);
      if (!silent) setTimeout(function () { try { el.input.focus(); } catch (e) { /* abaikan */ } }, 40);
    } else if (!silent && el.panel.contains(document.activeElement)) {
      el.launcher.focus();
    }
  }

  function resetChat() {
    if (state.busy) {
      if (state.controller) { try { state.controller.abort(); } catch (e) { /* abaikan */ } }
      state.runId++;
      state.controller = null;
    } else if (state.history.length && !window.confirm('Kosongkan perbualan ini?')) {
      return;
    }
    state.runId++;
    state.history = [];
    saveHistory();
    el.log.textContent = '';
    renderEmpty();
    updateEmptyNote();
    setBusy(false);
    el.input.value = '';
    autoGrow();
    if (state.open) el.input.focus();
  }

  function autoGrow() {
    if (!el.input) return;
    el.input.style.height = 'auto';
    el.input.style.height = Math.min(120, el.input.scrollHeight) + 'px';
  }

  /* ---------- Mulakan ---------- */
  function init() {
    if (byId('psm-root')) return;

    var root = make('div', 'psm-root');
    root.id = 'psm-root';
    root.innerHTML =
      '<button type="button" class="psm-launcher" id="psm-launcher" aria-expanded="false" aria-controls="psm-panel" title="Buka Pembantu Sistem Majlis">' +
        '<span class="psm-launcher-logo"><img class="psm-logo" alt=""><span class="psm-dot" data-psm-dot data-state="loading"></span></span>' +
        '<span class="psm-launcher-txt"><b>Pembantu Sistem Majlis</b><small>Tanya data \u00b7 audit</small></span>' +
      '</button>' +
      '<section class="psm-panel" id="psm-panel" role="dialog" aria-modal="false" aria-labelledby="psm-title" hidden>' +
        '<header class="psm-head">' +
          '<img class="psm-head-logo psm-logo" alt="">' +
          '<div class="psm-head-txt"><b id="psm-title">Pembantu Sistem Majlis</b>' +
            '<button type="button" class="psm-status" id="psm-status" title="Klik untuk uji sambungan">' +
              '<span class="psm-dot" data-psm-dot data-state="loading"></span>' +
              '<span class="psm-status-text" id="psm-status-text">Menyemak\u2026</span>' +
            '</button>' +
          '</div>' +
          '<button type="button" class="psm-icon" id="psm-reset" title="Perbualan baharu" aria-label="Perbualan baharu">&#8635;</button>' +
          '<button type="button" class="psm-icon" id="psm-close" title="Tutup" aria-label="Tutup Pembantu Sistem Majlis">&times;</button>' +
        '</header>' +
        '<div class="psm-log" id="psm-log" role="log" aria-live="polite" aria-relevant="additions text"></div>' +
        '<div class="psm-quick" id="psm-quick" aria-label="Soalan pantas"></div>' +
        '<form class="psm-form" id="psm-form">' +
          '<label class="psm-sr" for="psm-input">Soalan anda</label>' +
          '<textarea id="psm-input" rows="1" maxlength="8000" placeholder="Tanya tentang data majlis\u2026" autocomplete="off"></textarea>' +
          '<div class="psm-form-foot"><span class="psm-hint" id="psm-hint">Enter hantar \u00b7 Shift+Enter baris baharu</span>' +
            '<div class="psm-actions"><button type="button" class="psm-btn" id="psm-stop" hidden>Henti</button>' +
            '<button type="submit" class="psm-btn psm-btn-gold" id="psm-send">Hantar</button></div></div>' +
        '</form>' +
        '<p class="psm-foot">Jawapan berasaskan data \u00b7 tiada data diubah \u00b7 <a href="' + TANYA_URL + '">buka halaman penuh</a></p>' +
      '</section>';
    /* Pada halaman slaid, naikkan widget supaya tidak menutup anak panah
       navigasi next/previous yang kekal di tengah bawah. */
    if (document.querySelector('.ctrl')) root.classList.add('psm-raised');
    document.body.appendChild(root);

    el.launcher = byId('psm-launcher');
    el.panel = byId('psm-panel');
    el.log = byId('psm-log');
    el.quick = byId('psm-quick');
    el.form = byId('psm-form');
    el.input = byId('psm-input');
    el.send = byId('psm-send');
    el.stop = byId('psm-stop');
    el.hint = byId('psm-hint');
    el.close = byId('psm-close');
    el.reset = byId('psm-reset');
    el.status = byId('psm-status');
    el.statusText = byId('psm-status-text');

    var logos = root.querySelectorAll('img.psm-logo');
    for (var i = 0; i < logos.length; i++) {
      logos[i].src = LOGO;
      logos[i].alt = '';
    }

    QUICK.forEach(function (q) {
      var b = make('button', '', q);
      b.type = 'button';
      b.addEventListener('click', function () { send(q); });
      el.quick.appendChild(b);
    });

    el.launcher.addEventListener('click', function () { setOpen(!state.open); });
    el.close.addEventListener('click', function () { setOpen(false); });
    el.reset.addEventListener('click', resetChat);
    el.status.addEventListener('click', function () { checkStatus(true); });
    el.stop.addEventListener('click', function () {
      if (state.controller) { try { state.controller.abort(); } catch (e) { /* abaikan */ } }
    });

    el.form.addEventListener('submit', function (e) {
      e.preventDefault();
      send(el.input.value);
    });

    el.input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        send(el.input.value);
      }
    });
    el.input.addEventListener('input', autoGrow);

    el.panel.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    });

    window.addEventListener('beforeunload', function () {
      if (state.controller) { try { state.controller.abort(); } catch (e) { /* abaikan */ } }
    });

    state.history = loadHistory();
    renderAll();

    var open = readSession(OKEY) === '1';
    setOpen(open, true);
    checkStatus(false);

    if (open) {
      setTimeout(function () { scrollBottom(true); }, 40);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
