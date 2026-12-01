/* Pembantu AI Majlis - halaman chat penuh dengan sejarah, lampiran,
   pengesahan berautoriti dan tetapan API. Kunci API kekal di pelayan. */
(function () {
  'use strict';

  var API = {
    chat: '/api/chat',
    status: '/api/status',
    tetapan: '/api/tetapan',
    sah: '/api/pengesahan'
  };
  var MAX_ATTACH = 6;
  var QUICK = [
    'Ringkaskan fakta rasmi majlis ini.',
    'Apakah isu yang masih belum selesai?',
    'Siapa perasmi rasmi dan adakah data bercanggah?',
    'Senaraikan penerima Mumtaz dan Jayyid Jiddan PSRA.'
  ];

  var state = {
    busy: false,
    chatId: '',
    history: [],
    attachments: [],
    controller: null,
    runId: 0,
    settings: null,
    sah: null,
    view: 'chat'
  };
  var el = {};

  function byId(id) { return document.getElementById(id); }
  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function clear(n) { while (n && n.firstChild) n.removeChild(n.firstChild); }
  function time(ts) {
    if (window.Masa && window.Masa.time12) return window.Masa.time12(ts);
    try { return new Date(ts).toLocaleTimeString('ms-MY', { hour: 'numeric', minute: '2-digit', hour12: true }); } catch (e) { return ''; }
  }
  function stamp(ts) {
    if (window.Masa && window.Masa.stamp) return window.Masa.stamp(ts);
    return time(ts);
  }
  function store() {
    if (!window.PSMStore) throw new Error('Modul sejarah chat tidak dimuatkan.');
    return window.PSMStore;
  }
  function toast(message, kind) {
    if (!el.toast) return;
    el.toast.textContent = message;
    el.toast.dataset.kind = kind || 'info';
    el.toast.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { el.toast.hidden = true; }, 3800);
  }
  function api(path, opts) {
    return fetch(path, opts).then(function (res) {
      return res.text().then(function (raw) {
        var data = null;
        try { data = raw ? JSON.parse(raw) : null; } catch (e) { data = null; }
        if (!res.ok) throw new Error((data && (data.error || data.detail)) || ('HTTP ' + res.status));
        return data;
      });
    });
  }

  /* ---------- Markdown selamat ---------- */
  function inline(root, text) {
    var re = /`([^`\n]+)`|\*\*([^*\n]+)\*\*|__([^_\n]+)__|\*([^*\n]+)\*|_([^_\n]+)_|\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g;
    var last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) root.appendChild(document.createTextNode(text.slice(last, m.index)));
      if (m[1] !== undefined) root.appendChild(make('code', '', m[1]));
      else if (m[2] !== undefined || m[3] !== undefined) root.appendChild(make('strong', '', m[2] !== undefined ? m[2] : m[3]));
      else if (m[4] !== undefined || m[5] !== undefined) root.appendChild(make('em', '', m[4] !== undefined ? m[4] : m[5]));
      else if (m[7] !== undefined) {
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
  function isBlockStart(line) {
    return /^#{1,6}\s+/.test(line) || /^```/.test(line) || /^\s*>/.test(line) ||
      /^\s*[-*\u2022]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line) ||
      /^\s*(---|\*\*\*|___)\s*$/.test(line);
  }
  function renderMarkdown(root, text) {
    clear(root);
    var lines = String(text || '').replace(/\r\n?/g, '\n').split('\n');
    var i = 0;
    while (i < lines.length) {
      var line = lines[i];
      if (!line.trim()) { i++; continue; }
      if (/^```/.test(line)) {
        var buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i])) { buf.push(lines[i]); i++; }
        if (i < lines.length) i++;
        var pre = make('pre'), code = make('code', '', buf.join('\n'));
        pre.appendChild(code); root.appendChild(pre); continue;
      }
      var h = line.match(/^(#{1,6})\s+(.+)$/);
      if (h) {
        var hd = make('h' + Math.min(6, Math.max(3, h[1].length + 2)));
        inline(hd, h[2]); root.appendChild(hd); i++; continue;
      }
      if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) { root.appendChild(make('hr')); i++; continue; }
      if (/^\s*>/.test(line)) {
        var bq = make('blockquote'), bqLines = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) { bqLines.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        var bp = make('p'); inline(bp, bqLines.join(' ')); bq.appendChild(bp); root.appendChild(bq); continue;
      }
      if (/^\s*[-*\u2022]\s+/.test(line)) {
        var ul = make('ul');
        while (i < lines.length && /^\s*[-*\u2022]\s+/.test(lines[i])) {
          var li = make('li'); inline(li, lines[i].replace(/^\s*[-*\u2022]\s+/, '')); ul.appendChild(li); i++;
        }
        root.appendChild(ul); continue;
      }
      if (/^\s*\d+[.)]\s+/.test(line)) {
        var ol = make('ol');
        while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
          var oli = make('li'); inline(oli, lines[i].replace(/^\s*\d+[.)]\s+/, '')); ol.appendChild(oli); i++;
        }
        root.appendChild(ol); continue;
      }
      var pLines = [line]; i++;
      while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) { pLines.push(lines[i]); i++; }
      var p = make('p'); inline(p, pLines.join(' ')); root.appendChild(p);
    }
  }

  /* ---------- Perbualan ---------- */
  function currentChat() {
    var S = store();
    var c = S.active() || S.ensure();
    if (!state.chatId || state.chatId !== c.id) {
      state.chatId = c.id;
      state.history = (c.messages || []).slice();
    }
    return c;
  }
  function addMessage(m) {
    state.history.push(m);
    try { store().addMessage(m); } catch (e) { /* storan tidak tersedia */ }
  }
  function updateTitle() {
    var c = currentChat();
    if (el.title) el.title.textContent = c.title || 'Perbualan';
  }
  function renderHistory() {
    if (!el.history) return;
    clear(el.history);
    var chats = [];
    try { chats = store().list(); } catch (e) { chats = []; }
    if (!chats.length) {
      el.history.appendChild(make('p', 'pai-history-empty', 'Belum ada perbualan tersimpan.'));
      return;
    }
    chats.forEach(function (c) {
      var row = make('div', 'pai-history-row' + (c.id === state.chatId ? ' is-on' : ''));
      var btn = make('button', 'pai-history-open');
      btn.type = 'button';
      btn.appendChild(make('b', '', c.title || 'Perbualan'));
      btn.appendChild(make('small', '', stamp(c.updatedAt) + ' \u00b7 ' + (c.messages || []).length + ' mesej'));
      btn.addEventListener('click', function () { loadChat(c.id); });
      row.appendChild(btn);
      var del = make('button', 'pai-history-del', '\u00d7');
      del.type = 'button';
      del.title = 'Padam perbualan';
      del.setAttribute('aria-label', 'Padam perbualan ' + (c.title || ''));
      del.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!window.confirm('Padam perbualan "' + (c.title || 'ini') + '"? Tindakan ini tidak boleh dibatalkan.')) return;
        try {
          var next = store().remove(c.id);
          state.chatId = next.id;
          state.history = (next.messages || []).slice();
          renderChat(); renderHistory(); updateTitle();
        } catch (err) { toast('Perbualan tidak dapat dipadam.', 'bad'); }
      });
      row.appendChild(del);
      el.history.appendChild(row);
    });
  }
  function loadChat(id) {
    if (state.busy) { toast('Tunggu jawapan selesai atau hentikan dahulu.', 'bad'); return; }
    try {
      if (!store().setActive(id)) return;
    } catch (e) { return; }
    state.chatId = id;
    var c = currentChat();
    state.history = (c.messages || []).slice();
    state.attachments = [];
    renderAttachments();
    renderChat();
    renderHistory();
    updateTitle();
    switchView('chat');
    closeSide();
  }
  function newChat() {
    if (state.busy && state.controller) { try { state.controller.abort(); } catch (e) { /* abaikan */ } }
    state.runId++;
    try {
      var c = store().create();
      state.chatId = c.id;
      state.history = [];
    } catch (e) {
      state.chatId = '';
      state.history = [];
    }
    state.busy = false;
    state.attachments = [];
    renderAttachments();
    renderChat();
    renderHistory();
    updateTitle();
    setBusy(false);
    el.input.value = '';
    autoGrow();
    switchView('chat');
    closeSide();
    el.input.focus();
  }
  function renameChat() {
    var c = currentChat();
    var next = window.prompt('Tajuk perbualan:', c.title || '');
    if (next === null) return;
    try { store().rename(c.id, next); } catch (e) { return; }
    updateTitle();
    renderHistory();
  }

  function renderTools(node, m) {
    var tools = Array.isArray(m.tools) ? m.tools : [];
    var old = node.querySelector('.pai-tools');
    if (old) old.parentNode.removeChild(old);
    if (!tools.length) return;
    var box = make('details', 'pai-tools');
    box.appendChild(make('summary', '', 'Alat data \u00b7 ' + tools.length));
    var ul = make('ul');
    tools.forEach(function (t) {
      t = t || {};
      var li = make('li');
      li.appendChild(make('b', '', t.nama || 'alat'));
      if (t.ms !== undefined && t.ms !== null || t.ok === false) {
        li.appendChild(make('small', '', ' \u00b7 ' + (t.ok === false ? 'gagal' : (Number(t.ms) || 0) + ' ms')));
      }
      if (t.ringkas) li.appendChild(make('p', '', String(t.ringkas)));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    node.appendChild(box);
  }
  function renderSources(node, m) {
    var arr = Array.isArray(m.sources) ? m.sources : [];
    var old = node.querySelector('.pai-src');
    if (old) old.parentNode.removeChild(old);
    if (!arr.length) return;
    var box = make('div', 'pai-src');
    arr.slice(0, 10).forEach(function (s) {
      var chip = make('span', 'pai-chip', String(s));
      chip.title = String(s);
      box.appendChild(chip);
    });
    if (arr.length > 10) box.appendChild(make('span', 'pai-chip', '+' + (arr.length - 10)));
    node.appendChild(box);
  }
  function renderMessage(m, live) {
    var isUser = m.role === 'user';
    var node = make('div', 'pai-msg ' + (isUser ? 'pai-msg-user' : 'pai-msg-ai'));
    var head = make('div', 'pai-msg-head');
    head.appendChild(make('b', '', isUser ? 'Anda' : 'Pembantu'));
    head.appendChild(make('span', '', time(m.at)));
    node.appendChild(head);
    var bubble = make('div', 'pai-bubble');
    var md = null;
    if (isUser) bubble.textContent = m.content;
    else { md = make('div'); renderMarkdown(md, m.content || ''); bubble.appendChild(md); }
    node.appendChild(bubble);
    var files = Array.isArray(m.lampiran) ? m.lampiran : [];
    if (files.length) {
      var fw = make('div', 'pai-files');
      files.forEach(function (f) { fw.appendChild(make('span', 'pai-file', (f.nama || 'lampiran') + ' \u00b7 ' + (window.Lampiran ? window.Lampiran.size(f.saiz) : ''))); });
      node.appendChild(fw);
    }
    if (!isUser) {
      if (live) {
        var typing = make('div', 'pai-typing');
        typing.appendChild(make('i')); typing.appendChild(make('i')); typing.appendChild(make('i'));
        bubble.appendChild(typing);
        node._typing = typing;
      }
      renderTools(node, m);
      renderSources(node, m);
      if (m.warnings && m.warnings.length) node.appendChild(make('div', 'pai-warn', m.warnings.join('\n')));
      if (m.error) node.appendChild(make('div', 'pai-err', m.error));
    }
    node._bubble = bubble;
    node._md = md;
    return node;
  }
  function scrollBottom(force) {
    if (!el.log) return;
    var near = el.log.scrollHeight - el.log.scrollTop - el.log.clientHeight < 100;
    if (force || near) el.log.scrollTop = el.log.scrollHeight;
  }
  function emptyState() {
    var box = make('div', 'pai-empty');
    var img = make('img'); img.src = 'logo-kafai-as-syariff.svg'; img.alt = '';
    box.appendChild(img);
    box.appendChild(make('p', 'pai-kicker', 'Pembantu sistem'));
    box.appendChild(make('h2', '', 'Tanya data majlis. Bukan teka.'));
    box.appendChild(make('p', '', 'Saya membaca data/slides.json, data/pengacara.json, data/dokumen.json dan fail skrip asal. Setiap jawapan menunjukkan alat dan sumber. Tiada data sumber diubah.'));
    var quick = make('div', 'pai-quick');
    QUICK.forEach(function (q) {
      var b = make('button', '', q); b.type = 'button';
      b.addEventListener('click', function () { el.input.value = q; send(); });
      quick.appendChild(b);
    });
    box.appendChild(quick);
    return box;
  }
  function renderChat() {
    if (!el.log) return;
    clear(el.log);
    if (!state.history.length) { el.log.appendChild(emptyState()); return; }
    state.history.forEach(function (m) { el.log.appendChild(renderMessage(m, false)); });
    scrollBottom(true);
  }

  function setBusy(on) {
    state.busy = !!on;
    el.send.disabled = !!on;
    el.stop.hidden = !on;
    el.attach.disabled = !!on;
    el.hint.textContent = on ? 'AI sedang menjawab\u2026' : 'Enter hantar \u00b7 Shift+Enter baris baharu \u00b7 lampiran sehingga 9 MB';
  }

  function finishLive(live) {
    if (live.typing && live.typing.parentNode) live.typing.parentNode.removeChild(live.typing);
    if (live.md) renderMarkdown(live.md, live.msg.content);
    if (!live.msg.content.trim() && !live.msg.error) {
      live.msg.warnings.push('Tiada jawapan diterima. Cuba soalan yang lebih khusus.');
      live.node.appendChild(make('div', 'pai-warn', live.msg.warnings.join('\n')));
    }
    if (live.msg.content.trim()) addMessage(live.msg);
    setBusy(false);
    updateTitle();
    renderHistory();
    scrollBottom(false);
  }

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

  function send() {
    if (state.busy) return;
    var text = String(el.input.value || '').trim();
    if (!text && !state.attachments.length) return;

    if (/^\s*sahkan\s+[a-z0-9][a-z0-9-]*\s*$/i.test(text) && window.Pengesahan) {
      if (window.Pengesahan.command(text)) {
        var notice = { role: 'user', content: text, at: Date.now() };
        addMessage(notice);
        var reply = {
          role: 'assistant',
          content: 'Borang pengesahan berautoriti telah dibuka. Lengkapkan nama, peranan dan frasa **SAHKAN ' +
            text.replace(/^\s*sahkan\s+/i, '').toUpperCase() + '** untuk merekod pengesahan. Tiada data sumber diubah.',
          tools: [], sources: ['data/pengesahan.json'], warnings: [], error: '', at: Date.now()
        };
        addMessage(reply);
        el.log.appendChild(renderMessage(notice, false));
        el.log.appendChild(renderMessage(reply, false));
        scrollBottom(true);
        el.input.value = '';
        autoGrow();
        return;
      }
    }

    var attachMeta = state.attachments.map(function (a) { return { nama: a.nama, mime: a.mime, saiz: a.saiz }; });
    var user = { role: 'user', content: text || 'Sila baca lampiran yang dilampirkan.', lampiran: attachMeta, at: Date.now() };
    addMessage(user);
    var userNode = renderMessage(user, false);
    el.log.appendChild(userNode);
    scrollBottom(true);

    var payloadAttach = state.attachments.map(function (a) { return { nama: a.nama, mime: a.mime, data: a.data }; });
    state.attachments = [];
    renderAttachments();
    el.input.value = '';
    autoGrow();

    var live = {
      msg: { role: 'assistant', content: '', tools: [], sources: [], warnings: [], error: '', at: Date.now() },
      node: null, md: null, typing: null
    };
    live.node = renderMessage(live.msg, true);
    live.md = live.node._md;
    live.typing = live.node._typing;
    el.log.appendChild(live.node);
    scrollBottom(true);
    setBusy(true);

    var runId = ++state.runId;
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    state.controller = controller;
    var payload = {
      mode: 'tanya',
      messages: state.history.slice(-20).map(function (m) { return { role: m.role, content: m.content }; }),
      lampiran: payloadAttach,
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
          throw new Error((data && (data.error || data.detail)) || ('Pelayan menjawab HTTP ' + res.status + '.'));
        });
      }
      if (!res.body) throw new Error('Pelayar tidak menyokong respons penstriman.');
      return readStream(res, function (evt) {
        if (runId !== state.runId || !evt || typeof evt !== 'object') return;
        if (typeof evt.c === 'string' && evt.c) {
          live.msg.content += evt.c;
          if (live.md) renderMarkdown(live.md, live.msg.content);
          scrollBottom(false);
        }
        if (evt.a) { live.msg.tools.push(evt.a); renderTools(live.node, live.msg); }
        if (Array.isArray(evt.sumber)) {
          evt.sumber.forEach(function (s) { if (s && live.msg.sources.indexOf(s) < 0) live.msg.sources.push(s); });
          renderSources(live.node, live.msg);
        }
        if (evt.amaran) {
          live.msg.warnings.push(String(evt.amaran));
          if (!live.node.querySelector('.pai-warn')) live.node.appendChild(make('div', 'pai-warn', live.msg.warnings.join('\n')));
          else live.node.querySelector('.pai-warn').textContent = live.msg.warnings.join('\n');
        }
        if (evt.error) {
          live.msg.error = String(evt.error);
          if (!live.node.querySelector('.pai-err')) live.node.appendChild(make('div', 'pai-err', live.msg.error));
          else live.node.querySelector('.pai-err').textContent = live.msg.error;
        }
        if (evt.done) finishLive(live);
      });
    }).then(function () {
      if (runId !== state.runId) return;
      if (state.busy) {
        live.msg.warnings.push('Sambungan tamat tanpa isyarat selesai. Semak jawapan dan sumber sebelum digunakan.');
        finishLive(live);
      }
    }).catch(function (err) {
      if (runId !== state.runId) return;
      if (err && err.name === 'AbortError') {
        live.msg.warnings.push('Jawapan dihentikan oleh pengguna.');
        if (live.msg.content.trim()) live.msg.content += '\n\n[Jawapan dihentikan.]';
        finishLive(live);
        return;
      }
      live.msg.error = err && err.message ? err.message : 'Ralat sambungan tidak diketahui.';
      if (!live.node.querySelector('.pai-err')) live.node.appendChild(make('div', 'pai-err', live.msg.error));
      else live.node.querySelector('.pai-err').textContent = live.msg.error;
      finishLive(live);
    }).then(function () {
      if (runId !== state.runId) return;
      state.controller = null;
      setBusy(false);
      el.input.focus();
    });
  }

  /* ---------- Lampiran ---------- */
  function renderAttachments() {
    if (!el.attachTray) return;
    clear(el.attachTray);
    if (!state.attachments.length) { el.attachTray.hidden = true; return; }
    el.attachTray.hidden = false;
    state.attachments.forEach(function (a, i) {
      var chip = make('span', 'pai-attach');
      chip.appendChild(make('b', '', (window.Lampiran && window.Lampiran.icon(a.nama, a.mime)) || 'FILE'));
      chip.appendChild(make('span', '', a.nama));
      var x = make('button', '', '\u00d7');
      x.type = 'button';
      x.setAttribute('aria-label', 'Buang lampiran ' + a.nama);
      x.addEventListener('click', function () { state.attachments.splice(i, 1); renderAttachments(); });
      chip.appendChild(x);
      el.attachTray.appendChild(chip);
    });
  }
  function addFiles(files) {
    var list = Array.prototype.slice.call(files || []);
    if (!list.length) return;
    if (!window.Lampiran) { toast('Modul lampiran tidak dimuatkan.', 'bad'); return; }
    var room = MAX_ATTACH - state.attachments.length;
    if (room <= 0) { toast('Maksimum ' + MAX_ATTACH + ' lampiran sekali hantar.', 'bad'); return; }
    Promise.all(list.slice(0, room).map(function (f) {
      return window.Lampiran.read(f).then(function (a) { return a; }, function (err) {
        return { error: err && err.message ? err.message : 'Fail tidak dapat dibaca.' };
      });
    })).then(function (rows) {
      var errors = [];
      rows.forEach(function (a) {
        if (a.error) errors.push(a.error);
        else if (!state.attachments.some(function (x) { return x.nama === a.nama && x.saiz === a.saiz; })) state.attachments.push(a);
      });
      renderAttachments();
      if (errors.length) toast(errors[0], 'bad');
    });
    el.file.value = '';
  }

  /* ---------- Tetapan ---------- */
  function fillSettings(s) {
    state.settings = s || {};
    if (el.provider) {
      clear(el.provider);
      var providers = (s && Array.isArray(s.providers)) ? s.providers : [];
      providers.forEach(function (p) {
        var o = make('option', '', p.label || p.id);
        o.value = p.id;
        if (s.provider === p.id) o.selected = true;
        el.provider.appendChild(o);
      });
      if (!providers.length && s.provider) {
        var o = make('option', '', s.provider_label || s.provider);
        o.value = s.provider; o.selected = true; el.provider.appendChild(o);
      }
    }
    if (el.base) el.base.value = (s && s.base) || '';
    if (el.model) el.model.value = (s && s.model) || '';
    if (el.key) {
      el.key.value = '';
      el.key.placeholder = s && s.key_set ? 'Tersimpan \u00b7 biarkan kosong untuk kekalkan' : 'Masukkan kunci API';
    }
    if (el.keyNote) el.keyNote.textContent = s && s.key_set ? 'Kunci API sudah disimpan di pelayan. Biarkan kosong untuk kekalkan.' : 'Kunci disimpan di pelayan sahaja.';
    if (el.clearKey) el.clearKey.checked = false;
    if (el.settingsMeta) {
      clear(el.settingsMeta);
      el.settingsMeta.appendChild(make('p', '', 'Fail: ' + ((s && s.env_file) || '.env') + ' \u00b7 Pembekal: ' + ((s && s.provider_label) || (s && s.provider) || '-') + ' \u00b7 Kunci: ' + (s && s.key_set ? 'Tersimpan' : 'Belum diisi')));
      if (s && s.nota) el.settingsMeta.appendChild(make('p', '', s.nota));
    }
  }
  function loadSettings() {
    return api(API.tetapan).then(fillSettings).catch(function (err) {
      toast('Tetapan tidak dapat dimuatkan: ' + err.message, 'bad');
    });
  }
  function saveSettings(e) {
    e.preventDefault();
    if (!el.settingsForm) return;
    var msg = el.settingsMsg;
    msg.hidden = true;
    var body = {
      provider: el.provider.value,
      base: el.base.value.trim(),
      model: el.model.value.trim(),
      api_key: el.key.value.trim(),
      clear_key: !!(el.clearKey && el.clearKey.checked)
    };
    el.settingsSave.disabled = true;
    el.settingsSave.textContent = 'Menyimpan\u2026';
    api(API.tetapan, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (s) {
      fillSettings(s);
      msg.dataset.kind = 'ok';
      msg.textContent = 'Tetapan disimpan. Perbualan seterusnya menggunakan model ' + (s.model || 'baharu') + '.';
      msg.hidden = false;
      toast('Tetapan AI disimpan.', 'ok');
      loadStatus(true);
    }).catch(function (err) {
      msg.dataset.kind = 'bad';
      msg.textContent = err.message;
      msg.hidden = false;
    }).then(function () {
      el.settingsSave.disabled = false;
      el.settingsSave.textContent = 'Simpan tetapan';
    });
  }

  /* ---------- Status / pengesahan ---------- */
  function setStatus(s) {
    var stateName = 'loading', label = 'Menyemak\u2026', title = '';
    if (s === null) { stateName = 'bad'; label = 'Pelayan tidak dikesan'; title = 'Jalankan python serve.py atau start.bat.'; }
    else if (s.state === 'ok') { stateName = 'ok'; label = 'Sedia'; title = (s.provider || 'AI') + ' \u00b7 ' + (s.model || ''); }
    else if (s.state === 'bad') { stateName = 'bad'; label = s.label || 'AI gagal'; title = s.detail || ''; }
    else { stateName = 'warn'; label = s.label || 'AI belum sedia'; title = s.detail || ''; }
    if (el.dot) el.dot.dataset.state = stateName;
    if (el.statusText) el.statusText.textContent = label;
    if (el.status) el.status.title = (title ? title + ' \u2014 ' : '') + 'Klik untuk uji sambungan.';
  }
  function loadStatus(probe) {
    if (typeof fetch !== 'function') { setStatus(null); return; }
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () { if (controller) { try { controller.abort(); } catch (e) { /* abaikan */ } } }, probe ? 45000 : 12000);
    fetch(API.status + (probe ? '?probe=1' : ''), { cache: 'no-store', signal: controller ? controller.signal : undefined })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(setStatus).catch(function () { setStatus(null); })
      .then(function () { clearTimeout(timer); });
  }
  function renderSah(data) {
    state.sah = data || null;
    if (el.sahSide) el.sahSide.textContent = data && data.ringkasan ? (data.ringkasan.disahkan + ' disahkan \u00b7 ' + data.ringkasan.menunggu + ' menunggu') : 'Status tidak tersedia';
    if (!el.sahList) return;
    clear(el.sahList);
    var items = data && Array.isArray(data.item) ? data.item : [];
    if (!items.length) { el.sahList.appendChild(make('p', 'pai-history-empty', 'Tiada item pengesahan.')); return; }
    items.forEach(function (item) {
      var row = make('div', 'pai-sah-row');
      var body = make('div');
      body.appendChild(make('b', '', item.label || item.id));
      body.appendChild(make('small', '', (item.kategori || 'Item') + ' \u00b7 ' + (item.status === 'disahkan' ? '\u2713 Disahkan' : '! Menunggu')));
      if (item.status === 'disahkan') body.appendChild(make('p', '', 'Disahkan oleh ' + (item.disahkan_oleh || 'pihak berautoriti') + (item.masa ? ' \u00b7 ' + stamp(item.masa) : '')));
      else body.appendChild(make('p', '', item.nota || item.arahan_nilai || 'Menunggu pengesahan berautoriti.'));
      row.appendChild(body);
      var btn = make('button', 'pai-btn pai-btn-mini', item.status === 'disahkan' ? 'Lihat' : 'Sahkan');
      btn.type = 'button';
      btn.addEventListener('click', function () { if (window.Pengesahan) window.Pengesahan.open(item.id); });
      row.appendChild(btn);
      el.sahList.appendChild(row);
    });
  }
  function loadSah() {
    return api(API.sah).then(renderSah).catch(function (err) {
      if (el.sahSide) el.sahSide.textContent = 'Status tidak tersedia';
      toast('Pengesahan tidak dapat dimuatkan: ' + err.message, 'bad');
    });
  }

  /* ---------- Paparan ---------- */
  function switchView(view) {
    state.view = view;
    ['chat', 'settings', 'sahkan'].forEach(function (v) {
      var node = byId('pai-' + v);
      if (node) node.hidden = v !== view;
    });
    if (view === 'settings') loadSettings();
    if (view === 'sahkan') loadSah();
    closeSide();
  }
  function openSide() {
    document.querySelector('.pai-app').classList.add('is-side');
    if (el.menuBtn) el.menuBtn.setAttribute('aria-expanded', 'true');
  }
  function closeSide() {
    document.querySelector('.pai-app').classList.remove('is-side');
    if (el.menuBtn) el.menuBtn.setAttribute('aria-expanded', 'false');
  }

  function autoGrow() {
    if (!el.input) return;
    el.input.style.height = 'auto';
    el.input.style.height = Math.min(150, el.input.scrollHeight) + 'px';
  }

  function init() {
    el = {
      app: document.querySelector('.pai-app'),
      side: byId('pai-side'),
      menuBtn: byId('pai-menu-btn'),
      title: byId('pai-title'),
      status: byId('pai-status'),
      dot: byId('pai-dot'),
      statusText: byId('pai-status-text'),
      log: byId('pai-log'),
      form: byId('pai-form'),
      input: byId('pai-input'),
      send: byId('pai-send'),
      stop: byId('pai-stop'),
      attach: byId('pai-attach'),
      file: byId('pai-file'),
      attachTray: byId('pai-attach-tray'),
      hint: byId('pai-hint'),
      history: byId('pai-history'),
      newChat: byId('pai-new-chat'),
      newChatTop: byId('pai-new-chat-top'),
      rename: byId('pai-rename'),
      toast: byId('pai-toast'),
      settingsForm: byId('pai-settings-form'),
      provider: byId('pai-provider'),
      base: byId('pai-base'),
      model: byId('pai-model'),
      key: byId('pai-key'),
      keyNote: byId('pai-key-note'),
      clearKey: byId('pai-clear-key'),
      settingsSave: byId('pai-settings-save'),
      settingsReload: byId('pai-settings-reload'),
      settingsMsg: byId('pai-settings-msg'),
      settingsMeta: byId('pai-settings-meta'),
      sahSide: byId('pai-sah-side'),
      sahList: byId('pai-sah-list')
    };

    currentChat();
    renderChat();
    renderHistory();
    updateTitle();
    renderAttachments();
    loadSettings();
    loadStatus(false);
    loadSah();

    if (el.newChat) el.newChat.addEventListener('click', newChat);
    if (el.newChatTop) el.newChatTop.addEventListener('click', newChat);
    if (el.rename) el.rename.addEventListener('click', renameChat);
    if (el.status) el.status.addEventListener('click', function () { loadStatus(true); });
    if (el.menuBtn) el.menuBtn.addEventListener('click', function () {
      if (el.app.classList.contains('is-side')) closeSide(); else openSide();
    });

    document.querySelectorAll('[data-pai-menu]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = byId('pai-menu-' + btn.dataset.paiMenu);
        var open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        if (target) target.hidden = !open;
      });
    });
    document.querySelectorAll('[data-pai-view]').forEach(function (btn) {
      btn.addEventListener('click', function () { switchView(btn.dataset.paiView); });
    });

    if (el.form) el.form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
    if (el.input) {
      el.input.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
      });
      el.input.addEventListener('input', autoGrow);
    }
    if (el.attach) el.attach.addEventListener('click', function () { el.file.click(); });
    if (el.file) el.file.addEventListener('change', function () { addFiles(el.file.files); });
    if (el.stop) el.stop.addEventListener('click', function () {
      if (state.controller) { try { state.controller.abort(); } catch (e) { /* abaikan */ } }
    });
    if (el.settingsForm) el.settingsForm.addEventListener('submit', saveSettings);
    if (el.settingsReload) el.settingsReload.addEventListener('click', loadSettings);

    document.addEventListener('pengesahan:updated', function () { loadSah(); });
    document.addEventListener('click', function (e) {
      if (el.app && el.app.classList.contains('is-side') && !e.target.closest('.pai-side') && !e.target.closest('#pai-menu-btn')) closeSide();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && el.app && el.app.classList.contains('is-side')) closeSide();
    });
    window.addEventListener('beforeunload', function () {
      if (state.controller) { try { state.controller.abort(); } catch (e) { /* abaikan */ } }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
