/* Enjin tema kongsi: 9 tema terbina + tema adat tanpa had (ke-10, ke-11, …).
   Dimuatkan sebagai skrip biasa dalam <head> supaya tema dipasang sebelum cat pertama.
   Digunakan oleh slaid (js/tetapan.js) dan halaman dokumentasi/check-list (js/halaman.js). */
(function (global) {
  'use strict';

  var KEY = 'majlis-theme';
  var K_ADAT = 'majlis-tema-adat';
  var K_PILIH = 'majlis-tema-pilih';
  var GAYA_CSS = 'tema-adat-css';
  var DEFAULT = 'nilam';

  var THEMES = [
    { id: 'zamrud', nama: 'Zamrud', nota: 'Hijau & emas', warna: ['#061a14', '#15503a', '#d9b45f'], cerah: false },
    { id: 'nilam', nama: 'Nilam', nota: 'Biru malam & emas', warna: ['#071426', '#12305a', '#d9b45f'], cerah: false },
    { id: 'delima', nama: 'Delima', nota: 'Marun & rose gold', warna: ['#1b0b10', '#4a1522', '#e0b86a'], cerah: false },
    { id: 'gading', nama: 'Gading', nota: 'Ivory & gangsa', warna: ['#f4efe3', '#fffaf0', '#9a6b1f'], cerah: true },
    { id: 'sutera', nama: 'Sutera', nota: 'Mutiara & slategrey', warna: ['#eef1f3', '#f9fbfc', '#5d7285'], cerah: true },
    { id: 'kabut', nama: 'Kabut', nota: 'Sage berkabus', warna: ['#edf1ec', '#f8fbf7', '#54735f'], cerah: true },
    { id: 'lupin', nama: 'Lupin', nota: 'Lavender tenang', warna: ['#f0eef5', '#faf9fd', '#6a5f8c'], cerah: true },
    { id: 'zaitun', nama: 'Zaitun', nota: 'Zaitun & pasir', warna: ['#f0eee2', '#fbf9f0', '#6f7040'], cerah: true },
    { id: 'mutiara', nama: 'Mutiara', nota: 'Beige & champagne', warna: ['#f4eadc', '#fdf8f0', '#9a7448'], cerah: true }
  ];

  /* ---------- Utiliti warna ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function hexSah(v) {
    var h = String(v == null ? '' : v).trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(h)) h = h.replace(/./g, function (c) { return c + c; });
    return /^[0-9a-f]{6}$/i.test(h) ? '#' + h.toLowerCase() : null;
  }

  function rgb(hex) {
    var h = hex.replace('#', '');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function hex(r, g, b) {
    var f = function (v) { return Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); };
    return '#' + f(r) + f(g) + f(b);
  }

  function campur(a, b, t) {
    var x = rgb(a), y = rgb(b);
    return hex(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
  }

  function alfa(hexv, a) {
    var c = rgb(hexv);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  }

  function kecerahan(hexv) {
    var c = rgb(hexv).map(function (v) {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  /* Terbitkan palet penuh daripada tiga warna pilihan pengguna. */
  function terbit(bg, panel, accent) {
    var cerah = kecerahan(bg) > 0.4;
    var fg = cerah ? campur('#141a17', bg, 0.08) : campur('#f7f3e9', bg, 0.06);
    var dim = campur(fg, bg, cerah ? 0.40 : 0.32);
    var muted = campur(fg, bg, cerah ? 0.58 : 0.48);
    var gold2 = cerah ? campur(accent, '#000000', 0.24) : campur(accent, '#ffffff', 0.34);
    var mint = cerah ? campur(accent, fg, 0.30) : campur(accent, '#ffffff', 0.48);
    var bg3 = campur(panel, accent, cerah ? 0.10 : 0.18);
    var panel2 = cerah ? campur(panel, '#ffffff', 0.55) : campur(panel, '#000000', 0.22);
    var tableHead = cerah ? campur(panel, bg, 0.55) : panel;
    var deep = cerah ? campur(bg, '#ffffff', 0.30) : campur(bg, '#000000', 0.55);
    var glow2 = campur(bg3, accent, cerah ? 0.16 : 0.22);
    var accentTeks = kecerahan(accent) > 0.55 ? '#17130c' : '#fdfaf3';
    var vars = {
      bg: bg,
      bg2: panel,
      bg3: bg3,
      fg: fg,
      dim: dim,
      muted: muted,
      gold: accent,
      gold2: gold2,
      mint: mint,
      line: alfa(accent, cerah ? 0.30 : 0.26),
      'line-soft': alfa(fg, cerah ? 0.12 : 0.08),
      glass: cerah ? 'rgba(255,255,255,.55)' : 'rgba(255,255,255,.055)',
      glass2: cerah ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.09)',
      panel: panel,
      panel2: panel2,
      'table-head': tableHead,
      'hud-bg': alfa(bg, cerah ? 0.82 : 0.58),
      'side-bg': alfa(cerah ? campur(bg, '#ffffff', 0.35) : campur(bg, '#000000', 0.32), 0.97),
      'on-gold': accentTeks,
      scrim: cerah ? alfa(campur(bg, '#000000', 0.72), 0.38) : 'rgba(0,0,0,.54)',
      dot: alfa(fg, 0.22),
      glow1: bg3,
      glow2: glow2,
      deep: deep,
      'grid-dot': alfa(accent, 0.12),
      ghost: alfa(accent, cerah ? 0.10 : 0.075)
    };
    return { vars: vars, cerah: cerah };
  }

  function blokCss(t) {
    var d = terbit(t.warna[0], t.warna[1], t.warna[2]);
    var isi = Object.keys(d.vars).map(function (k) { return '--' + k + ':' + d.vars[k]; }).join(';');
    return 'html[data-theme="' + t.id + '"]{' + isi + ';color-scheme:' + (d.cerah ? 'light' : 'dark') + '}';
  }

  /* ---------- Storan ---------- */
  function bacaAdat() {
    var senarai;
    try { senarai = JSON.parse(localStorage.getItem(K_ADAT) || '[]'); } catch (e) { senarai = []; }
    if (!Array.isArray(senarai)) return [];
    var hasil = [];
    senarai.forEach(function (t) {
      if (!t || typeof t.id !== 'string' || !/^adat-[a-z0-9]+$/.test(t.id)) return;
      var warna = Array.isArray(t.warna) && t.warna.length >= 3
        ? [hexSah(t.warna[0]), hexSah(t.warna[1]), hexSah(t.warna[2])] : null;
      if (!warna || warna.some(function (w) { return !w; })) return;
      var d = terbit(warna[0], warna[1], warna[2]);
      hasil.push({
        id: t.id,
        nama: String(t.nama || 'Tema adat').slice(0, 28),
        nota: (d.cerah ? 'Cerah' : 'Gelap') + ' · tema adat',
        warna: warna,
        cerah: d.cerah,
        adat: true
      });
    });
    return hasil;
  }

  function simpanAdat(senarai) {
    try { localStorage.setItem(K_ADAT, JSON.stringify(senarai)); }
    catch (e) { throw new Error('Storan pelayar penuh. Padam beberapa tema adat dahulu.'); }
  }

  function semuaTema() {
    var adat = bacaAdat();
    return THEMES.map(function (t, i) {
      return { id: t.id, nama: t.nama, nota: t.nota, warna: t.warna, cerah: t.cerah, adat: false, no: i + 1 };
    }).concat(adat.map(function (t, i) {
      return { id: t.id, nama: t.nama, nota: t.nota, warna: t.warna, cerah: t.cerah, adat: true, no: THEMES.length + i + 1 };
    }));
  }

  function cariTema(id) {
    var jumpa = THEMES.filter(function (t) { return t.id === id; })[0];
    if (jumpa) return { id: jumpa.id, nama: jumpa.nama, nota: jumpa.nota, warna: jumpa.warna, cerah: jumpa.cerah, adat: false };
    return bacaAdat().filter(function (t) { return t.id === id; })[0] || null;
  }

  function aktif() {
    var id = document.documentElement.getAttribute('data-theme');
    return cariTema(id) ? id : DEFAULT;
  }

  function pakaiTema(id, opsyen) {
    opsyen = opsyen || {};
    var t = cariTema(id) || cariTema(DEFAULT);
    if (t.adat) suntikCss();
    document.documentElement.setAttribute('data-theme', t.id);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.warna[0]);
    if (opsyen.simpan !== false) {
      try {
        localStorage.setItem(KEY, t.id);
        localStorage.setItem(K_PILIH, '1');
      } catch (e) { /* storan tidak tersedia */ }
    }
    var acara = new CustomEvent('majlis:tema', { detail: { id: t.id, tema: t } });
    if (!opsyen.senyap) global.dispatchEvent(acara);
    return t;
  }

  function suntikCss() {
    var senarai = bacaAdat();
    var gaya = document.getElementById(GAYA_CSS);
    if (!senarai.length) {
      if (gaya) gaya.parentNode.removeChild(gaya);
      return;
    }
    if (!gaya) {
      gaya = document.createElement('style');
      gaya.id = GAYA_CSS;
      document.head.appendChild(gaya);
    }
    gaya.textContent = senarai.map(blokCss).join('\n');
  }

  function tambah(data) {
    data = data || {};
    var nama = String(data.nama || '').trim().replace(/\s+/g, ' ').slice(0, 28);
    if (!nama) throw new Error('Sila masukkan nama tema.');
    var warna = [hexSah(data.bg), hexSah(data.panel), hexSah(data.accent)];
    if (warna.some(function (w) { return !w; })) throw new Error('Sila pilih tiga warna yang sah.');
    var senarai = bacaAdat();
    var id = 'adat-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    var d = terbit(warna[0], warna[1], warna[2]);
    var t = {
      id: id,
      nama: nama,
      nota: (d.cerah ? 'Cerah' : 'Gelap') + ' · tema adat',
      warna: warna,
      cerah: d.cerah
    };
    senarai.push(t);
    simpanAdat(senarai);
    suntikCss();
    pakaiTema(id);
    t.no = THEMES.length + senarai.length;
    t.adat = true;
    return t;
  }

  function buang(id) {
    var senarai = bacaAdat();
    var t = senarai.filter(function (x) { return x.id === id; })[0];
    if (!t) return false;
    senarai = senarai.filter(function (x) { return x.id !== id; });
    simpanAdat(senarai);
    suntikCss();
    if (document.documentElement.getAttribute('data-theme') === id) pakaiTema(DEFAULT);
    else global.dispatchEvent(new CustomEvent('majlis:tema-adat', { detail: { id: id } }));
    return true;
  }

  /* ---------- Kad tema ---------- */
  function swatch(t) {
    return t.warna.map(function (w, i) {
      var label = i === 0 ? 'Latar' : i === 1 ? 'Panel' : 'Aksen';
      return '<i style="background:' + esc(w) + '" title="' + label + '"></i>';
    }).join('');
  }

  function butangHapus(t) {
    if (!t.adat) return '';
    return '<button class="tema-del" type="button" data-hapus-tema="' + esc(t.id) + '" aria-label="Buang tema ' + esc(t.nama) + '" title="Buang tema">×</button>';
  }

  function kadGrid(t, dipilih) {
    return '<div class="tema-sel' + (t.adat ? ' adat' : '') + '">' +
      '<button class="tema" type="button" data-tema="' + esc(t.id) + '" aria-pressed="' + dipilih + '" title="Tema ' + t.no + ': ' + esc(t.nama) + '">' +
        '<span class="tema-swatch" aria-hidden="true">' + swatch(t) + '</span>' +
        '<span class="tema-nama"><span class="tema-no">' + String(t.no).padStart(2, '0') + '</span>' + esc(t.nama) + '</span>' +
        '<small>' + esc(t.nota) + '</small>' +
      '</button>' + butangHapus(t) + '</div>';
  }

  function kadPil(t, dipilih) {
    return '<span class="tema-sel' + (t.adat ? ' adat' : '') + '">' +
      '<button class="tema" type="button" data-tema="' + esc(t.id) + '" aria-pressed="' + dipilih + '" title="Tema ' + t.no + ': ' + esc(t.nama) + '">' +
        '<span class="sw" aria-hidden="true">' + swatch(t) + '</span><span>' + esc(t.nama) + '</span>' +
      '</button>' + butangHapus(t) + '</span>';
  }

  function borangHtml() {
    return '<form class="tema-form" data-tema-form hidden>' +
      '<p class="tema-form-t"><b>Tema baharu</b><small>Disimpan dalam pelayar ini sahaja.</small></p>' +
      '<label class="tema-f"><span>Nama tema</span><input type="text" name="nama" maxlength="28" required autocomplete="off" placeholder="Contoh: Lavender"></label>' +
      '<div class="tema-warna">' +
        '<label class="tema-f"><span>Latar</span><input type="color" name="bg" value="#f4eadc"></label>' +
        '<label class="tema-f"><span>Panel</span><input type="color" name="panel" value="#fdf8f0"></label>' +
        '<label class="tema-f"><span>Aksen</span><input type="color" name="accent" value="#9a7448"></label>' +
      '</div>' +
      '<button class="tema-add" type="submit">＋ Tambah &amp; guna</button>' +
      '<p class="tema-msg" data-tema-msg role="status"></p>' +
    '</form>';
  }

  /* ---------- Pemasangan UI ---------- */
  var pemantau = [];
  function beritahu() {
    pemantau.forEach(function (fn) { try { fn(); } catch (e) { /* abaikan */ } });
  }

  global.addEventListener('majlis:tema', beritahu);
  global.addEventListener('majlis:tema-adat', beritahu);
  global.addEventListener('storage', function (e) {
    if (e.key === KEY) {
      var id = e.newValue && cariTema(e.newValue) ? e.newValue : DEFAULT;
      pakaiTema(id, { simpan: false });
    } else if (e.key === K_ADAT) {
      suntikCss();
      beritahu();
    }
  });

  function pasang(host, opsyen) {
    if (!host) return null;
    opsyen = opsyen || {};
    var gaya = opsyen.gaya === 'pil' ? 'pil' : 'grid';
    var senarai = host.querySelector('[data-tema-list]');
    if (!senarai) return null;
    var slot = host.querySelector('[data-tema-form-slot]');
    var buka = host.querySelector('[data-tema-buka]');

    if (slot && !slot.querySelector('[data-tema-form]')) {
      slot.innerHTML = borangHtml();
      var f = slot.querySelector('[data-tema-form]');
      if (f) {
        f.id = 'tema-form-baru';
        if (buka) buka.setAttribute('aria-controls', f.id);
      }
    }

    var form = slot && slot.querySelector('[data-tema-form]');
    var msg = form && form.querySelector('[data-tema-msg]');
    var timer = 0;

    function render() {
      var id = aktif();
      senarai.innerHTML = semuaTema().map(function (t) {
        return gaya === 'pil' ? kadPil(t, t.id === id) : kadGrid(t, t.id === id);
      }).join('');
    }

    function maklum(teks, ralat) {
      if (!msg) return;
      msg.textContent = teks;
      if (ralat) msg.setAttribute('data-ralat', '1');
      else msg.removeAttribute('data-ralat');
      clearTimeout(timer);
      if (teks) timer = setTimeout(function () { if (msg.textContent === teks) msg.textContent = ''; }, 6000);
    }

    senarai.addEventListener('click', function (e) {
      var hapus = e.target.closest('[data-hapus-tema]');
      if (hapus) {
        var id = hapus.getAttribute('data-hapus-tema');
        var t = semuaTema().filter(function (x) { return x.id === id; })[0];
        if (t && global.confirm('Buang tema "' + t.nama + '"? Tema ini akan hilang dari peranti ini.')) buang(id);
        return;
      }
      var btn = e.target.closest('[data-tema]');
      if (btn) pakaiTema(btn.getAttribute('data-tema'));
    });

    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        try {
          var t = tambah({
            nama: form.elements.nama.value,
            bg: form.elements.bg.value,
            panel: form.elements.panel.value,
            accent: form.elements.accent.value
          });
          form.elements.nama.value = '';
          maklum('Tema ' + t.no + ' «' + t.nama + '» ditambah dan digunakan.');
          render();
          form.elements.nama.focus();
        } catch (err) {
          maklum(err && err.message ? err.message : 'Tema tidak dapat ditambah.', true);
        }
      });
    }

    if (buka && form) {
      buka.setAttribute('aria-expanded', String(!form.hidden));
      buka.addEventListener('click', function () {
        var on = form.hidden;
        form.hidden = !on;
        buka.setAttribute('aria-expanded', String(on));
        if (on) setTimeout(function () { form.elements.nama.focus(); }, 30);
      });
    }

    pemantau.push(render);
    render();
    return { render: render };
  }

  /* ---------- Boot awal (sebelum CSS dimuatkan) ---------- */
  function boot() {
    var senarai = bacaAdat();
    if (senarai.length) {
      var gaya = document.createElement('style');
      gaya.id = GAYA_CSS;
      gaya.textContent = senarai.map(blokCss).join('\n');
      document.head.appendChild(gaya);
    }
    var id = null;
    var dipilih = false;
    try {
      id = localStorage.getItem(KEY);
      dipilih = localStorage.getItem(K_PILIH) === '1';
    } catch (e) { /* storan tidak tersedia */ }
    /* Zamrud ialah tema lalai lama. Jika pengguna tidak pernah memilih tema
       secara eksplisit, tukar penyimpanan lama itu kepada Nilam. */
    var lama = id === 'zamrud' && !dipilih;
    if (lama) id = DEFAULT;
    if (!id || !cariTema(id)) id = DEFAULT;
    if (lama) {
      try { localStorage.setItem(KEY, id); } catch (e) { /* storan tidak tersedia */ }
    }
    pakaiTema(id, { simpan: false, senyap: true });
  }

  boot();

  global.MajlisTema = {
    KEY: KEY,
    K_PILIH: K_PILIH,
    DEFAULT: DEFAULT,
    K_ADAT: K_ADAT,
    THEMES: THEMES,
    semua: semuaTema,
    cari: cariTema,
    aktif: aktif,
    pakai: pakaiTema,
    tambah: tambah,
    buang: buang,
    pasang: pasang,
    terbit: terbit
  };
})(window);
