/* Halaman dokumentasi & check-list — tema, tick, sunting dan cetak. */
(function () {
  'use strict';

  var body = document.body;
  var page = body.getAttribute('data-halaman') || 'dokumen';
  var isCheck = page === 'checklist';
  var K_CHECK = isCheck ? 'checklist-majlis-2026' : null;
  var K_TICK = isCheck ? null : 'dokumen-tick-2026';
  var K_TEXT = isCheck ? 'checklist-majlis-2026-teks' : 'dokumen-edit-2026';
  var K_ADD = 'checklist-majlis-2026-baru';
  var K_DEL = 'checklist-majlis-2026-buang';

  function baca(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function simpan(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storan tidak tersedia */ }
  }
  function hapus(key) {
    try { localStorage.removeItem(key); } catch (e) { /* storan tidak tersedia */ }
  }
  function semua(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  var teks = baca(K_TEXT, {});
  var checks = isCheck ? baca(K_CHECK, {}) : null;
  var tambahan = isCheck ? baca(K_ADD, []) : [];
  var dibuang = isCheck ? baca(K_DEL, []) : [];
  var ticks = isCheck ? {} : baca(K_TICK, {});

  var simpanTimer = 0;
  function simpanTeks() {
    clearTimeout(simpanTimer);
    simpanTimer = setTimeout(function () { simpan(K_TEXT, teks); }, 260);
  }
  window.addEventListener('pagehide', function () {
    clearTimeout(simpanTimer);
    simpan(K_TEXT, teks);
  });

  /* ---------- Tema (enjin kongsi js/tema.js) ---------- */
  var T = window.MajlisTema;
  if (T) {
    var pemilih = document.querySelector('[data-tema-picker]');
    if (pemilih) T.pasang(pemilih, { gaya: 'pil' });
  }

  /* ---------- Check-list ---------- */
  function kotak() { return semua('input.ck'); }

  /* Satu pendengar untuk semua kotak: lebih ringan daripada 162 pendengar. */
  document.addEventListener('change', function (ev) {
    var input = ev.target;
    if (!isCheck || !input || !input.classList || !input.classList.contains('ck')) return;
    checks[input.getAttribute('data-k')] = input.checked;
    simpan(K_CHECK, checks);
    kira();
  });

  function buatItem(key, label, small, baharu) {
    var row = document.createElement('div');
    row.className = 'check';
    row.setAttribute('data-k', key);
    if (baharu) row.setAttribute('data-baru', '1');

    var input = document.createElement('input');
    input.className = 'ck';
    input.type = 'checkbox';
    input.id = 'ck-' + key;
    input.setAttribute('data-k', key);
    input.setAttribute('aria-labelledby', 'tx-' + key);

    var mark = document.createElement('label');
    mark.className = 'mark';
    mark.setAttribute('for', 'ck-' + key);
    mark.setAttribute('aria-hidden', 'true');

    var txt = document.createElement('div');
    txt.className = 'check-txt';
    txt.id = 'tx-' + key;

    var b = document.createElement('b');
    b.setAttribute('data-edit', '');
    b.setAttribute('data-f', 'label');
    b.setAttribute('data-ph', 'Item semakan');
    b.textContent = label;

    var s = document.createElement('small');
    s.setAttribute('data-edit', '');
    s.setAttribute('data-f', 'small');
    s.setAttribute('data-ph', 'Nota (pilihan)');
    s.textContent = small || '';

    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'check-del';
    del.setAttribute('data-del', key);
    del.setAttribute('aria-label', 'Buang item ini');
    del.title = 'Buang item';
    del.textContent = '×';

    txt.appendChild(b);
    txt.appendChild(s);
    row.appendChild(input);
    row.appendChild(mark);
    row.appendChild(txt);
    row.appendChild(del);
    return row;
  }

  function tambahItem(data) {
    var grid = document.querySelector('[data-sec="' + data.sec + '"] .check-grid');
    if (!grid) return null;
    if (document.querySelector('.check[data-k="' + data.key + '"]')) return null;
    var row = buatItem(data.key, data.label, data.small || '', true);
    grid.appendChild(row);
    return row;
  }

  function applyTeks() {
    Object.keys(teks).forEach(function (key) {
      var row = document.querySelector('.check[data-k="' + key + '"]');
      if (!row) return;
      Object.keys(teks[key] || {}).forEach(function (field) {
        var el = row.querySelector('[data-f="' + field + '"]');
        if (el) el.textContent = teks[key][field];
      });
    });
  }

  function kira() {
    if (!isCheck) return;
    var boxes = kotak();
    var done = boxes.filter(function (b) { return b.checked; }).length;
    var total = boxes.length;
    semua('[data-count]').forEach(function (el) { el.textContent = done + ' / ' + total; });
    var bar = document.querySelector('[data-bar]');
    if (bar) {
      bar.setAttribute('aria-valuenow', String(done));
      bar.setAttribute('aria-valuemax', String(total));
      var fill = bar.querySelector('i');
      if (fill) fill.style.width = (total ? Math.round(done / total * 100) : 0) + '%';
    }
    semua('[data-sec-count]').forEach(function (el) {
      var sec = el.getAttribute('data-sec-count');
      var blok = document.querySelector('[data-sec="' + sec + '"]');
      if (!blok) return;
      var bs = semua('input.ck', blok);
      var n = bs.filter(function (b) { return b.checked; }).length;
      el.textContent = n + '/' + bs.length;
      el.classList.toggle('full', bs.length > 0 && n === bs.length);
    });
  }

  function binaChecklist() {
    tambahan.forEach(tambahItem);
    dibuang.forEach(function (key) {
      var row = document.querySelector('.check[data-k="' + key + '"]');
      if (row) row.remove();
    });
    applyTeks();
    kotak().forEach(function (input) {
      input.checked = !!checks[input.getAttribute('data-k')];
    });
    kira();
  }

  /* ---------- Dokumentasi ---------- */
  function kiraTanda() {
    if (isCheck) return;
    var all = semua('.tick');
    var done = all.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; }).length;
    semua('[data-tick-count]').forEach(function (el) { el.textContent = String(done); });
    semua('[data-tick-total]').forEach(function (el) { el.textContent = String(all.length); });
    var bar = document.querySelector('[data-tick-bar]');
    if (bar) {
      bar.setAttribute('aria-valuenow', String(done));
      bar.setAttribute('aria-valuemax', String(all.length));
      var fill = bar.querySelector('i');
      if (fill) fill.style.width = (all.length ? Math.round(done / all.length * 100) : 0) + '%';
    }
  }

  function binaDokumen() {
    var editables = semua('[data-edit]');
    editables.forEach(function (el, i) {
      var id = 'e' + i;
      el.setAttribute('data-eid', id);
      if (Object.prototype.hasOwnProperty.call(teks, id)) el.innerHTML = teks[id];
    });

    var lis = semua('.doc-body .steps > li, .doc-body .names > li, .doc-body .group ul > li');
    lis.forEach(function (li, i) {
      var key = 't' + i;
      li.classList.add('tickable');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tick';
      btn.setAttribute('data-tick', key);
      btn.setAttribute('aria-label', 'Tanda selesai');
      btn.setAttribute('aria-pressed', String(!!ticks[key]));
      li.insertBefore(btn, li.firstChild);
    });
    kiraTanda();
  }

  /* ---------- Mod sunting ---------- */
  function setEdit(on) {
    body.classList.toggle('edit-on', on);
    var btn = document.querySelector('[data-act="edit"]');
    if (btn) {
      btn.setAttribute('aria-pressed', String(on));
      var label = btn.querySelector('[data-edit-label]');
      if (label) label.textContent = on ? '✓ Selesai' : '✎ Edit';
    }
    semua('[data-edit]').forEach(function (el) {
      if (on) {
        el.setAttribute('contenteditable', 'true');
        el.setAttribute('spellcheck', 'false');
      } else {
        el.removeAttribute('contenteditable');
      }
    });
    var status = document.querySelector('[data-edit-status]');
    if (status) status.textContent = on ? 'Mod sunting' : 'Mod baca';
  }

  /* ---------- Klik aksi ---------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    if (!t || !t.closest) return;

    var tick = t.closest('.tick[data-tick]');
    if (tick && !isCheck) {
      var tkey = tick.getAttribute('data-tick');
      ticks[tkey] = !ticks[tkey];
      tick.setAttribute('aria-pressed', String(!!ticks[tkey]));
      simpan(K_TICK, ticks);
      kiraTanda();
      return;
    }

    var add = t.closest('[data-add]');
    if (add && isCheck) {
      var sec = add.getAttribute('data-add');
      var key = sec + '-b' + Date.now().toString(36);
      var data = { sec: sec, key: key, label: 'Item baharu', small: '' };
      tambahan.push(data);
      simpan(K_ADD, tambahan);
      var row = tambahItem(data);
      if (row) {
        setEdit(true);
        kira();
        var b = row.querySelector('[data-f="label"]');
        if (b) {
          b.focus();
          var range = document.createRange();
          range.selectNodeContents(b);
          var sel = window.getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
      }
      return;
    }

    var del = t.closest('[data-del]');
    if (del && isCheck) {
      var delKey = del.getAttribute('data-del');
      var item = document.querySelector('.check[data-k="' + delKey + '"]');
      if (!item) return;
      if (item.getAttribute('data-baru') === '1') {
        tambahan = tambahan.filter(function (x) { return x.key !== delKey; });
        simpan(K_ADD, tambahan);
      } else if (dibuang.indexOf(delKey) < 0) {
        dibuang.push(delKey);
        simpan(K_DEL, dibuang);
      }
      delete checks[delKey];
      simpan(K_CHECK, checks);
      item.remove();
      kira();
      return;
    }

    var act = t.closest('[data-act]');
    if (!act) return;
    var aksi = act.getAttribute('data-act');

    if (aksi === 'print') {
      if (body.classList.contains('edit-on')) setEdit(false);
      window.print();
      return;
    }
    if (aksi === 'edit') {
      setEdit(!body.classList.contains('edit-on'));
      return;
    }
    if (aksi === 'all' || aksi === 'none') {
      var on = aksi === 'all';
      if (isCheck) {
        kotak().forEach(function (input) {
          input.checked = on;
          checks[input.getAttribute('data-k')] = on;
        });
        simpan(K_CHECK, checks);
        kira();
      } else {
        semua('.tick').forEach(function (btn) {
          ticks[btn.getAttribute('data-tick')] = on;
          btn.setAttribute('aria-pressed', String(on));
        });
        simpan(K_TICK, ticks);
        kiraTanda();
      }
      return;
    }
    if (aksi === 'reset') {
      var mesej = isCheck
        ? 'Set semula semua suntingan teks, item baharu dan item yang dibuang? Tanda selesai tidak terjejas.'
        : 'Set semula semua suntingan teks? Tanda selesai tidak terjejas.';
      if (!window.confirm(mesej)) return;
      hapus(K_TEXT);
      if (isCheck) { hapus(K_ADD); hapus(K_DEL); }
      window.location.reload();
    }
  });

  /* ---------- Simpan teks (dokumentasi & check-list) ---------- */
  document.addEventListener('input', function (ev) {
    var el = ev.target && ev.target.closest && ev.target.closest('[data-edit]');
    if (!el) return;
    if (isCheck) {
      var row = el.closest('.check');
      if (!row) return;
      var key = row.getAttribute('data-k');
      teks[key] = teks[key] || {};
      teks[key][el.getAttribute('data-f')] = el.textContent;
    } else {
      var eid = el.getAttribute('data-eid');
      if (!eid) return;
      teks[eid] = el.innerHTML;
    }
    simpanTeks();
  });

  document.addEventListener('blur', function (ev) {
    if (!isCheck) return;
    var el = ev.target && ev.target.closest && ev.target.closest('[data-edit]');
    if (!el) return;
    var row = el.closest('.check');
    if (!row) return;
    var key = row.getAttribute('data-k');
    var field = el.getAttribute('data-f');
    var value = el.textContent.trim();
    if (field === 'label' && !value) {
      value = 'Item tanpa tajuk';
      el.textContent = value;
    }
    teks[key] = teks[key] || {};
    teks[key][field] = value;
    simpan(K_TEXT, teks);
  }, true);

  document.addEventListener('keydown', function (ev) {
    var el = ev.target && ev.target.closest && ev.target.closest('[contenteditable="true"]');
    if (!el) return;
    if (ev.key === 'Enter' && !ev.shiftKey) {
      ev.preventDefault();
      el.blur();
    } else if (ev.key === 'Escape') {
      el.blur();
    }
  });

  window.addEventListener('beforeprint', function () {
    clearTimeout(simpanTimer);
    simpan(K_TEXT, teks);
    if (body.classList.contains('edit-on')) setEdit(false);
  });

  /* ---------- Mula ---------- */
  if (isCheck) binaChecklist();
  else binaDokumen();
  setEdit(false);
})();
