/* Storan perbualan kongsi untuk widget terapung dan halaman Pembantu AI.
   Tajuk lalai: "Masa AM/PM Hari Tarikh hari/bulan/tahun" melalui js/masa.js.
   Hanya metadata mesej disimpan; kandungan lampiran asal tidak disimpan. */
(function () {
  'use strict';

  var KEY = 'psm-chats-v2';
  var OLD = 'psm-history-v1';
  var MAX_CHATS = 30;
  var MAX_MESSAGES = 80;
  var mem = null;

  function nowTitle(ts) {
    if (window.Masa && window.Masa.title) return window.Masa.title(ts || new Date());
    var d = new Date(ts || Date.now());
    var h = d.getHours();
    var ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    return h + ':' + String(d.getMinutes()).padStart(2, '0') + ' ' + ampm + ' ' +
      String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
  }

  function readRaw(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function writeRaw(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (e) { return false; }
  }
  function readOld() {
    try { return sessionStorage.getItem(OLD); } catch (e) { return null; }
  }
  function id() {
    return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function clampText(v, n) {
    return String(v == null ? '' : v).slice(0, n);
  }
  function cleanMessage(m) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) return null;
    var content = clampText(m.content, 16000);
    if (!content.trim()) return null;
    return {
      role: m.role,
      content: content,
      tools: Array.isArray(m.tools) ? m.tools.slice(0, 10) : [],
      sources: Array.isArray(m.sources) ? m.sources.slice(0, 24) : [],
      warnings: Array.isArray(m.warnings) ? m.warnings.slice(0, 8) : [],
      error: clampText(m.error, 800),
      lampiran: Array.isArray(m.lampiran) ? m.lampiran.slice(0, 6).map(function (x) {
        return { nama: clampText(x && x.nama, 160), mime: clampText(x && x.mime, 120), saiz: Number(x && x.saiz) || 0 };
      }) : [],
      at: Number(m.at) || Date.now()
    };
  }
  function cleanChat(c) {
    if (!c || typeof c !== 'object') return null;
    var messages = Array.isArray(c.messages) ? c.messages.map(cleanMessage).filter(Boolean) : [];
    var created = Number(c.createdAt) || Date.now();
    return {
      id: typeof c.id === 'string' && c.id ? c.id : id(),
      title: clampText(c.title, 120) || nowTitle(created),
      createdAt: created,
      updatedAt: Number(c.updatedAt) || created,
      messages: messages.slice(-MAX_MESSAGES)
    };
  }
  function parse() {
    if (mem) return mem;
    var raw = readRaw(KEY);
    var data = null;
    if (raw) {
      try { data = JSON.parse(raw); } catch (e) { data = null; }
    }
    var chats = data && Array.isArray(data.chats) ? data.chats.map(cleanChat).filter(Boolean) : [];
    var activeId = data && typeof data.activeId === 'string' ? data.activeId : '';
    mem = { activeId: activeId, chats: chats.slice(0, MAX_CHATS) };
    if (!mem.chats.some(function (c) { return c.id === mem.activeId; })) {
      mem.activeId = mem.chats.length ? mem.chats[0].id : '';
    }
    if (!mem.chats.length) migrate();
    return mem;
  }
  function migrate() {
    var raw = readOld();
    if (!raw) return;
    try {
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return;
      var messages = arr.map(cleanMessage).filter(Boolean);
      if (!messages.length) return;
      var first = messages[0].at || Date.now();
      var chat = {
        id: id(),
        title: nowTitle(first),
        createdAt: first,
        updatedAt: messages[messages.length - 1].at || first,
        messages: messages.slice(-MAX_MESSAGES)
      };
      mem.chats = [chat];
      mem.activeId = chat.id;
      persist();
      try { sessionStorage.removeItem(OLD); } catch (e) { /* abaikan */ }
    } catch (e) { /* abaikan migrasi rosak */ }
  }
  function persist() {
    if (!mem) return false;
    mem.chats = mem.chats.slice(0, MAX_CHATS).map(cleanChat).filter(Boolean);
    return writeRaw(KEY, JSON.stringify({ versi: 2, activeId: mem.activeId, chats: mem.chats }));
  }
  function sorted() {
    return parse().chats.slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
  }
  function active() {
    var d = parse();
    for (var i = 0; i < d.chats.length; i++) if (d.chats[i].id === d.activeId) return d.chats[i];
    return null;
  }
  function ensure() {
    var d = parse();
    var c = active();
    if (c) return c;
    c = { id: id(), title: nowTitle(), createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
    d.chats.unshift(c);
    d.activeId = c.id;
    persist();
    return c;
  }
  function create(title) {
    var d = parse();
    var ts = Date.now();
    var c = { id: id(), title: clampText(title, 120) || nowTitle(ts), createdAt: ts, updatedAt: ts, messages: [] };
    d.chats.unshift(c);
    d.activeId = c.id;
    d.chats = d.chats.slice(0, MAX_CHATS);
    persist();
    return c;
  }
  function setActive(chatId) {
    var d = parse();
    if (!d.chats.some(function (c) { return c.id === chatId; })) return false;
    d.activeId = chatId;
    persist();
    return true;
  }
  function remove(chatId) {
    var d = parse();
    d.chats = d.chats.filter(function (c) { return c.id !== chatId; });
    if (d.activeId === chatId) d.activeId = d.chats.length ? d.chats[0].id : '';
    persist();
    if (!d.chats.length) ensure();
    return active();
  }
  function rename(chatId, title) {
    var d = parse();
    var c = d.chats.find(function (x) { return x.id === chatId; });
    if (!c) return false;
    c.title = clampText(title, 120) || nowTitle(c.createdAt);
    c.updatedAt = Date.now();
    persist();
    return true;
  }
  function addMessage(message) {
    var c = ensure();
    var m = cleanMessage(message);
    if (!m) return c;
    c.messages.push(m);
    if (c.messages.length > MAX_MESSAGES) c.messages = c.messages.slice(-MAX_MESSAGES);
    c.updatedAt = m.at;
    persist();
    return c;
  }
  function replaceMessages(messages) {
    var c = ensure();
    c.messages = (messages || []).map(cleanMessage).filter(Boolean).slice(-MAX_MESSAGES);
    c.updatedAt = Date.now();
    persist();
    return c;
  }
  function clearAll() {
    mem = { activeId: '', chats: [] };
    persist();
    return ensure();
  }

  window.PSMStore = {
    key: KEY,
    title: nowTitle,
    list: sorted,
    active: active,
    ensure: ensure,
    create: create,
    setActive: setActive,
    remove: remove,
    rename: rename,
    addMessage: addMessage,
    replaceMessages: replaceMessages,
    clearAll: clearAll,
    save: persist
  };
})();
