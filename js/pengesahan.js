/* Pengesahan berautoriti - badge, panel dan borang bertaip.
   Rekod disimpan di pelayan (data/pengesahan.json); data sumber tidak diubah.
   Hanya peranan yang disenaraikan oleh pelayan boleh mengesahkan. */
(function () {
  'use strict';

  var API = { list: '/api/pengesahan', confirm: '/api/pengesahan/sahkan' };
  var state = {
    items: [],
    summary: null,
    error: '',
    loading: null,
    dialog: null,
    view: null,
    listFilter: 'semua',
    toastTimer: 0,
    lastFocus: null,
    scheduled: false
  };

  function byId(id) { return document.getElementById(id); }
  function make(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function clear(n) { while (n && n.firstChild) n.removeChild(n.firstChild); }
  function fmt(value) {
    if (window.Masa && window.Masa.stamp) return window.Masa.stamp(value);
    try { return new Date(value).toLocaleString('ms-MY'); } catch (e) { return String(value || ''); }
  }
  function statusText(item) {
    return item && item.status === 'disahkan' ? '✓ Disahkan' : '! Perlu pengesahan';
  }
  function itemById(id) {
    id = String(id || '').trim().toLowerCase();
    for (var i = 0; i < state.items.length; i++) {
      if (String(state.items[i].id || '').toLowerCase() === id) return state.items[i];
    }
    return null;
  }
  function sourceText(item, max) {
    var arr = item && Array.isArray(item.sumber) ? item.sumber : [];
    return arr.slice(0, max || 3).join(' · ');
  }

  function toast(message, kind) {
    var n = byId('sah-toast');
    if (!n) {
      n = make('div', 'sah-toast');
      n.id = 'sah-toast';
      n.setAttribute('role', 'status');
      n.setAttribute('aria-live', 'polite');
      document.body.appendChild(n);
    }
    n.textContent = message;
    n.dataset.kind = kind || 'info';
    n.hidden = false;
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(function () { n.hidden = true; }, 3600);
  }

  function badge(item) {
    var b = make('span', 'sah-badge');
    b.dataset.state = item ? (item.status === 'disahkan' ? 'disahkan' : 'menunggu') : 'unknown';
    b.textContent = item ? statusText(item) : '? Status tidak tersedia';
    b.title = item
      ? (item.label || item.id) + ' — ' + (item.status === 'disahkan'
        ? 'Disahkan oleh ' + (item.disahkan_oleh || 'pihak berautoriti') + (item.masa ? ' pada ' + fmt(item.masa) : '')
        : 'Klik untuk pengesahan berautoriti')
      : 'Status pengesahan tidak dapat dimuatkan.';
    b.tabIndex = 0;
    b.setAttribute('role', 'button');
    b.setAttribute('aria-label', b.title);
    b.addEventListener('click', function () { if (item) openItem(item.id); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (item) openItem(item.id);
      }
    });
    return b;
  }

  function decorate() {
    if (!document.querySelectorAll) return;
    var nodes = document.querySelectorAll('[data-sahkan]');
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      if (node.dataset.sahDone === '1') continue;
      var ids = String(node.dataset.sahkan || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      if (!ids.length) continue;

      if (node.classList.contains('sah-badge')) {
        var direct = itemById(ids[0]);
        node.dataset.state = direct ? (direct.status === 'disahkan' ? 'disahkan' : 'menunggu') : 'unknown';
        node.textContent = direct ? statusText(direct) : '? Status tidak tersedia';
        node.title = direct ? ((direct.label || direct.id) + ' — ' + statusText(direct)) : 'Status tidak tersedia.';
        node.dataset.sahDone = '1';
        continue;
      }

      var wrap = make('span', 'sah-badges');
      ids.forEach(function (id) {
        var item = itemById(id);
        if (item) wrap.appendChild(badge(item));
      });
      if (!wrap.firstChild && state.error) {
        wrap.appendChild(badge(null));
      }
      if (wrap.firstChild) node.appendChild(wrap);
      node.dataset.sahDone = '1';
    }
  }

  function summaryNodes() {
    return document.querySelectorAll('[data-pengesahan-summary]');
  }

  function renderSummaries() {
    var nodes = summaryNodes();
    for (var i = 0; i < nodes.length; i++) {
      var host = nodes[i];
      clear(host);
      host.classList.add('sah-summary');
      if (state.error && !state.summary) {
        host.appendChild(make('span', 'sah-summary-count is-bad', 'Status pengesahan tidak tersedia'));
        var retry = make('button', 'sah-summary-btn', 'Cuba lagi');
        retry.type = 'button';
        retry.addEventListener('click', function () { load(true); });
        host.appendChild(retry);
        continue;
      }
      var s = state.summary || { jumlah: 0, disahkan: 0, menunggu: 0 };
      host.appendChild(make('span', 'sah-summary-count is-ok', '✓ ' + (s.disahkan || 0) + ' disahkan'));
      host.appendChild(make('span', 'sah-summary-count is-wait', '! ' + (s.menunggu || 0) + ' menunggu'));
      host.appendChild(make('span', 'sah-summary-count', (s.jumlah || 0) + ' item'));
      var btn = make('button', 'sah-summary-btn', 'Lihat & sahkan');
      btn.type = 'button';
      btn.addEventListener('click', function () { openList(); });
      host.appendChild(btn);
    }
  }

  function autoStrip() {
    if (document.querySelector('[data-pengesahan-summary]')) return;
    if (document.querySelector('.tm-rail')) return;
    var host = document.querySelector('.top') || document.querySelector('.skrip-hero');
    if (!host || !host.parentNode) return;
    var strip = make('div', 'sah-strip');
    strip.setAttribute('data-pengesahan-summary', '');
    strip.setAttribute('aria-label', 'Ringkasan status pengesahan');
    if (host.classList.contains('skrip-hero')) host.insertAdjacentElement('afterend', strip);
    else host.insertAdjacentElement('afterend', strip);
    renderSummaries();
  }

  function ensureDialog() {
    if (state.dialog) return state.dialog;
    var d = make('dialog', 'sah-modal');
    d.id = 'sah-modal';
    d.setAttribute('aria-labelledby', 'sah-modal-title');
    var sheet = make('div', 'sah-sheet');
    var head = make('header', 'sah-head');
    var titleWrap = make('div');
    titleWrap.appendChild(make('p', 'sah-kicker', 'Rekod pengesahan berautoriti'));
    var h = make('h2', 'sah-title', 'Pengesahan item');
    h.id = 'sah-modal-title';
    titleWrap.appendChild(h);
    head.appendChild(titleWrap);
    var close = make('button', 'sah-close', '×');
    close.type = 'button';
    close.setAttribute('aria-label', 'Tutup panel pengesahan');
    close.addEventListener('click', function () { closeDialog(); });
    head.appendChild(close);
    sheet.appendChild(head);
    var view = make('div', 'sah-view');
    view.id = 'sah-view';
    sheet.appendChild(view);
    d.appendChild(sheet);
    d.addEventListener('click', function (e) { if (e.target === d) closeDialog(); });
    document.body.appendChild(d);
    state.dialog = d;
    state.view = view;
    return d;
  }

  function showDialog() {
    var d = ensureDialog();
    state.lastFocus = document.activeElement;
    if (typeof d.showModal === 'function') {
      if (!d.open) d.showModal();
    } else {
      d.setAttribute('open', '');
    }
  }

  function closeDialog() {
    var d = state.dialog;
    if (!d) return;
    if (typeof d.close === 'function' && d.open) d.close();
    else d.removeAttribute('open');
    if (state.lastFocus && state.lastFocus.focus) {
      try { state.lastFocus.focus(); } catch (e) { /* abaikan */ }
    }
  }

  function field(label, control, hint) {
    var l = make('label', 'sah-field');
    l.appendChild(make('span', 'sah-field-label', label));
    l.appendChild(control);
    if (hint) l.appendChild(make('small', 'sah-hint', hint));
    return l;
  }

  function metaBlock(item) {
    var box = make('div', 'sah-meta');
    var top = make('div', 'sah-meta-top');
    top.appendChild(badge(item));
    top.appendChild(make('span', 'sah-meta-cat', item.kategori || 'Item'));
    box.appendChild(top);
    box.appendChild(make('h3', 'sah-item-title', item.label || item.id));
    box.appendChild(make('p', 'sah-item-id', 'Kod: ' + (item.id || '') + ' · ' + (item.status === 'disahkan' ? 'Disahkan' : 'Menunggu pengesahan')));
    if (item.nilai) {
      var val = make('p', 'sah-current');
      val.appendChild(make('b', '', 'Nilai semasa: '));
      val.appendChild(document.createTextNode(item.nilai));
      box.appendChild(val);
    }
    if (item.nota) box.appendChild(make('p', 'sah-note', item.nota));
    if (item.sumber && item.sumber.length) {
      box.appendChild(make('p', 'sah-source', 'Sumber: ' + sourceText(item, 5)));
    }
    return box;
  }

  function historyBlock(item) {
    var arr = Array.isArray(item.sejarah) ? item.sejarah.slice(-4).reverse() : [];
    if (!arr.length) return null;
    var box = make('div', 'sah-history');
    box.appendChild(make('h3', '', 'Sejarah pengesahan'));
    arr.forEach(function (h) {
      var row = make('div', 'sah-history-row');
      row.appendChild(make('b', '', h.oleh || 'Pengesah'));
      row.appendChild(make('span', '', (h.peranan || '') + ' · ' + fmt(h.masa)));
      if (h.nota) row.appendChild(make('small', '', h.nota));
      box.appendChild(row);
    });
    return box;
  }

  function openItem(id) {
    var item = itemById(id);
    if (!item) {
      toast('Kod pengesahan tidak dijumpai: ' + id, 'bad');
      return;
    }
    showDialog();
    var view = state.view;
    clear(view);
    view.appendChild(metaBlock(item));

    if (item.status === 'disahkan') {
      var ok = make('div', 'sah-ok');
      ok.appendChild(make('b', '', '✓ Rekod pengesahan lengkap'));
      ok.appendChild(make('p', '', 'Disahkan oleh ' + (item.disahkan_oleh || 'pihak berautoriti') +
        (item.peranan ? ' (' + item.peranan + ')' : '') +
        (item.masa ? ' pada ' + fmt(item.masa) : '') + '.'));
      if (item.kaedah) ok.appendChild(make('small', '', 'Kaedah: ' + item.kaedah));
      view.appendChild(ok);
      var hist = historyBlock(item);
      if (hist) view.appendChild(hist);
      var closeBtn = make('button', 'sah-btn sah-btn-gold', 'Tutup');
      closeBtn.type = 'button';
      closeBtn.addEventListener('click', closeDialog);
      view.appendChild(closeBtn);
      return;
    }

    var form = make('form', 'sah-form');
    form.noValidate = true;

    var valueControl;
    var choices = Array.isArray(item.pilihan) ? item.pilihan : [];
    if (choices.length) {
      valueControl = make('select');
      valueControl.name = 'nilai';
      valueControl.required = true;
      var empty = make('option', '', '— Pilih nilai yang disahkan —');
      empty.value = '';
      valueControl.appendChild(empty);
      choices.forEach(function (c) {
        var o = make('option', '', c);
        o.value = c;
        if (item.nilai && item.nilai === c) o.selected = true;
        valueControl.appendChild(o);
      });
      form.appendChild(field('Nilai / keputusan rasmi', valueControl, 'Pilih satu nilai sahaja. Jangan biarkan dua nilai bercanggah dalam bahan rasmi.'));
    } else {
      valueControl = make('textarea');
      valueControl.name = 'nilai';
      valueControl.rows = 2;
      valueControl.value = item.nilai || '';
      valueControl.required = true;
      var preset = !!item.nilai && !item.arahan_nilai;
      if (preset) valueControl.readOnly = true;
      form.appendChild(field('Nilai / keputusan rasmi', valueControl, preset
        ? 'Nilai ini dikekalkan seperti sumber. Pengesahan bermaksud menerimanya.'
        : (item.arahan_nilai || 'Masukkan nilai yang telah disahkan. Jangan reka nama atau maklumat.')));
    }

    var oleh = make('input');
    oleh.type = 'text';
    oleh.name = 'oleh';
    oleh.required = true;
    oleh.maxLength = 120;
    oleh.autocomplete = 'name';
    oleh.placeholder = 'Contoh: Ustazah Mufidah binti Masroni';
    form.appendChild(field('Nama pengesah', oleh, 'Nama penuh pihak yang mengesahkan.'));

    var role = make('select');
    role.name = 'peranan';
    role.required = true;
    var roleEmpty = make('option', '', '— Pilih peranan —');
    roleEmpty.value = '';
    role.appendChild(roleEmpty);
    (state.summary && state.summary.peranan_sah ? state.summary.peranan_sah : [
      'Pengerusi Majlis', 'Pengerusi JPS', 'Ketua Guru', 'Pentadbir Sekolah'
    ]).forEach(function (r) {
      var o = make('option', '', r);
      o.value = r;
      role.appendChild(o);
    });
    form.appendChild(field('Peranan', role, 'Hanya peranan berautoriti boleh merekod pengesahan.'));

    var phrase = make('input');
    phrase.type = 'text';
    phrase.name = 'frasa';
    phrase.required = true;
    phrase.autocomplete = 'off';
    phrase.spellcheck = false;
    phrase.placeholder = 'SAHKAN ' + String(item.id || '').toUpperCase();
    form.appendChild(field('Frasa pengesahan bertaip', phrase, 'Taip tepat: SAHKAN ' + String(item.id || '').toUpperCase()));

    var nota = make('textarea');
    nota.name = 'nota';
    nota.rows = 2;
    nota.maxLength = 800;
    nota.placeholder = 'Catatan pilihan: sumber rujukan, keputusan mesyuarat, dll.';
    form.appendChild(field('Catatan (pilihan)', nota, ''));

    var err = make('p', 'sah-error');
    err.hidden = true;
    err.setAttribute('role', 'alert');
    form.appendChild(err);

    var actions = make('div', 'sah-actions');
    var cancel = make('button', 'sah-btn', 'Batal');
    cancel.type = 'button';
    cancel.addEventListener('click', closeDialog);
    var submit = make('button', 'sah-btn sah-btn-gold', 'Rekod pengesahan');
    submit.type = 'submit';
    actions.appendChild(cancel);
    actions.appendChild(submit);
    form.appendChild(actions);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      err.hidden = true;
      var name = String(oleh.value || '').trim();
      var pickedRole = String(role.value || '').trim();
      var typed = String(phrase.value || '').trim().toUpperCase().replace(/[.!]+$/, '');
      var expected = 'SAHKAN ' + String(item.id || '').toUpperCase();
      var value = String(valueControl.value || '').trim();
      if (name.length < 3) { err.textContent = 'Nama pengesah mesti sekurang-kurangnya 3 aksara.'; err.hidden = false; oleh.focus(); return; }
      if (!pickedRole) { err.textContent = 'Pilih peranan pengesah.'; err.hidden = false; role.focus(); return; }
      if (!value) { err.textContent = 'Nilai atau keputusan pengesahan diperlukan.'; err.hidden = false; valueControl.focus(); return; }
      if (typed !== expected) { err.textContent = 'Frasa mesti tepat: ' + expected; err.hidden = false; phrase.focus(); return; }
      submit.disabled = true;
      cancel.disabled = true;
      submit.textContent = 'Menyimpan…';
      fetch(API.confirm, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.id,
          nilai: value,
          oleh: name,
          peranan: pickedRole,
          frasa: typed,
          nota: String(nota.value || '').trim()
        })
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
          return data;
        });
      }).then(function (data) {
        if (data.ringkasan) state.summary = data.ringkasan;
        if (data.item) {
          state.items = state.items.map(function (x) { return x.id === data.item.id ? data.item : x; });
        }
        renderSummaries();
        decorate();
        document.dispatchEvent(new CustomEvent('pengesahan:updated', { detail: data }));
        toast('Pengesahan direkod: ' + (data.item && data.item.label ? data.item.label : item.label), 'ok');
        if (data.sudah_disahkan) toast('Item ini sudah disahkan sebelum ini.', 'info');
        openItem(item.id);
      }).catch(function (ex) {
        err.textContent = ex && ex.message ? ex.message : 'Pengesahan tidak dapat disimpan.';
        err.hidden = false;
        submit.disabled = false;
        cancel.disabled = false;
        submit.textContent = 'Rekod pengesahan';
      });
    });

    view.appendChild(form);
  }

  function openList(filter) {
    showDialog();
    state.listFilter = filter || state.listFilter || 'semua';
    var view = state.view;
    clear(view);

    var top = make('div', 'sah-list-top');
    var s = state.summary || { jumlah: 0, disahkan: 0, menunggu: 0 };
    top.appendChild(make('p', 'sah-list-summary', '✓ ' + s.disahkan + ' disahkan · ! ' + s.menunggu + ' menunggu · ' + s.jumlah + ' item'));
    var filters = make('div', 'sah-filters');
    [['semua', 'Semua'], ['menunggu', 'Menunggu'], ['disahkan', 'Disahkan']].forEach(function (pair) {
      var b = make('button', 'sah-filter' + (state.listFilter === pair[0] ? ' is-on' : ''), pair[1]);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(state.listFilter === pair[0]));
      b.addEventListener('click', function () { openList(pair[0]); });
      filters.appendChild(b);
    });
    top.appendChild(filters);
    view.appendChild(top);

    var list = make('div', 'sah-list');
    var items = state.items.filter(function (x) {
      return state.listFilter === 'semua' || x.status === state.listFilter;
    });
    if (!items.length) {
      list.appendChild(make('p', 'sah-empty', state.error ? 'Status pengesahan tidak dapat dimuatkan.' : 'Tiada item dalam tapisan ini.'));
    }
    items.forEach(function (item) {
      var row = make('div', 'sah-list-item');
      row.appendChild(badge(item));
      var body = make('div', 'sah-list-body');
      body.appendChild(make('b', '', item.label || item.id));
      body.appendChild(make('small', '', (item.kategori || 'Item') + ' · ' + (item.id || '')));
      if (item.status === 'disahkan') {
        body.appendChild(make('p', '', 'Disahkan oleh ' + (item.disahkan_oleh || 'pihak berautoriti') +
          (item.masa ? ' · ' + fmt(item.masa) : '')));
      } else {
        body.appendChild(make('p', '', item.nota || item.arahan_nilai || 'Menunggu pengesahan berautoriti.'));
      }
      row.appendChild(body);
      var btn = make('button', 'sah-btn sah-btn-mini', item.status === 'disahkan' ? 'Lihat' : 'Sahkan');
      btn.type = 'button';
      btn.addEventListener('click', function () { openItem(item.id); });
      row.appendChild(btn);
      list.appendChild(row);
    });
    view.appendChild(list);

    var close = make('button', 'sah-btn', 'Tutup');
    close.type = 'button';
    close.addEventListener('click', closeDialog);
    view.appendChild(close);
  }

  function load(force) {
    if (state.loading && !force) return state.loading;
    state.loading = fetch(API.list, { cache: 'no-store' }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status));
        return data;
      });
    }).then(function (data) {
      state.items = Array.isArray(data.item) ? data.item : [];
      state.summary = data.ringkasan || { jumlah: state.items.length, disahkan: 0, menunggu: state.items.length };
      state.summary.peranan_sah = data.peranan_sah || state.summary.peranan_sah;
      state.error = '';
      autoStrip();
      renderSummaries();
      decorate();
      return data;
    }).catch(function (err) {
      state.error = err && err.message ? err.message : 'Status pengesahan tidak dapat dimuatkan.';
      autoStrip();
      renderSummaries();
      decorate();
      throw err;
    }).then(function (data) {
      state.loading = null;
      return data;
    }, function (err) {
      state.loading = null;
      throw err;
    });
    return state.loading;
  }

  function command(text) {
    var m = /^\s*sahkan\s+([a-z0-9][a-z0-9-]*)\b/i.exec(String(text || ''));
    if (!m) return false;
    var id = m[1].toLowerCase();
    if (!itemById(id)) {
      toast('Kod tidak dijumpai: ' + id + '. Buka senarai status pengesahan.', 'bad');
      openList('menunggu');
      return true;
    }
    openItem(id);
    return true;
  }

  function observe() {
    if (typeof MutationObserver !== 'function') return;
    var target = byId('deck') || document.body;
    if (!target) return;
    var mo = new MutationObserver(function () {
      if (state.scheduled) return;
      state.scheduled = true;
      setTimeout(function () {
        state.scheduled = false;
        decorate();
      }, 80);
    });
    mo.observe(target, { childList: true, subtree: true });
  }

  function boot() {
    autoStrip();
    load().catch(function () { /* badge kekal tidak tersedia */ });
    observe();
    document.addEventListener('pengesahan:updated', function (e) {
      if (e.detail && e.detail.item) {
        state.items = state.items.map(function (x) { return x.id === e.detail.item.id ? e.detail.item : x; });
        if (e.detail.ringkasan) state.summary = e.detail.ringkasan;
        renderSummaries();
        decorate();
      }
    });
  }

  window.Pengesahan = {
    open: openItem,
    list: openList,
    refresh: function () { return load(true); },
    command: command,
    badge: badge,
    items: function () { return state.items.slice(); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
