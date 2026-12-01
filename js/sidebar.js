import { esc } from './render.js';

/* Menu sisi: menu bernombor 01–07, panel tetapan, carian slaid dan skrip pengacara. */
export function initSidebar({ sessions, slides, ui, onAll, onJump, onDokumen }) {
  const side = document.getElementById('side'), menuBtn = document.getElementById('menu'), L = ui.labels;
  const cari = s => [s.label, s.title, s.subtitle, s.text, s.tag, s.nota, JSON.stringify(s.butiran || ''), JSON.stringify(s.groups || ''), JSON.stringify(s.items || ''), JSON.stringify(s.rows || '')]
    .filter(Boolean).join(' ').toLowerCase();

  const menu = [
    ['pembukaan', 'Pembukaan', 'Muka depan & ucapan'],
    ['majlis', 'Aturcara', 'Aturcara & jawatankuasa'],
    ['anugerah', 'Anugerah', 'Khidmat bakti, akademik & tokoh'],
    ['graduasi', 'Graduasi & Penutup', '22 graduan Tahun 6']
  ].map(([id, nama, nota], i) => `<button class="menu-item" type="button" data-jump="${id}">
    <span class="no">${String(i + 1).padStart(2, '0')}</span>
    <span class="menu-txt"><b>${esc(nama)}</b><small>${esc(nota)}</small></span>
  </button>`).join('');

  const semua = sessions.map(se => {
    const items = slides.map((s, i) => [s, i]).filter(([s]) => s.sesi === se.id);
    return `<section class="grp" data-sesi="${esc(se.id)}"><button class="grp-h" type="button" aria-expanded="true"><span class="no">${se.no}</span><span><b>${esc(se.title)}</b><small>${esc(se.masa)} · ${items.length} slaid</small></span></button>
    <ol>${items.map(([s, i]) => `<li><button class="nav-item" type="button" data-go="${i}" data-cari="${esc(cari(s))}"><span>${esc(s.label || s.title || s.text)}</span><small>${esc(s.tag || '')}</small></button></li>`).join('')}</ol></section>`;
  }).join('');

  side.innerHTML = `<div class="side-h">
    <button class="side-h-btn" type="button" data-side="menu" aria-expanded="false" aria-controls="menu-majlis">
      <span class="side-h-txt"><b>Menu majlis</b><small>01–07 · pilih bahagian</small></span>
      <span class="chev-bulat" aria-hidden="true"><svg viewBox="0 0 10 10"><path d="M5 7.4 1 3.1h8z"/></svg></span>
    </button>
    <button class="btn-sm" type="button" data-side="close" aria-label="Tutup menu">×</button>
  </div>
  <nav id="menu-majlis" class="menu-utama" aria-label="Menu utama" hidden>
    ${menu}
    <a class="menu-item" href="checklist.html"><span class="no">05</span><span class="menu-txt"><b>Check-list penuh</b><small>Senarai semak persiapan & majlis</small></span></a>
    <button class="menu-item" type="button" data-open-doc aria-haspopup="dialog"><span class="no">06</span><span class="menu-txt"><b>Dokumentasi</b><small>PDF, Word & halaman penuh</small></span></button>
    <a class="menu-item" href="tanya.html"><span class="no">AI</span><span class="menu-txt"><b>Tanya Majlis</b><small>Chat data, audit & isu terbuka</small></span></a>
    <button class="menu-item menu-set" type="button" data-settings aria-expanded="false" aria-controls="panel-tetapan">
      <span class="no">07</span><span class="menu-txt"><b>Tetapan</b><small>Tema paparan</small></span><span class="chev" aria-hidden="true">⌄</span>
    </button>
    <section id="panel-tetapan" class="panel-tetapan" data-tema-picker aria-label="Tema paparan" hidden>
      <h3>Tema paparan</h3>
      <p>Pilih warna slaid. Tema disimpan dalam pelayar ini.</p>
      <div id="tema-grid" class="tema-grid" data-tema-list></div>
      <button class="tema-baru" type="button" data-tema-buka aria-expanded="false">＋ Tema baharu</button>
      <div class="tema-form-slot" data-tema-form-slot></div>
      <p class="tema-nota">9 tema sedia · tema adat bermula sebagai tema ke-10.</p>
    </section>
  </nav>
  <div class="side-tools side-ai">
    <a class="side-toggle side-ai-link" href="Pembantu_AI_Majlis.html">
      <span><b>Pembantu AI Majlis</b><small>Chat, lampiran, sejarah &amp; tetapan API</small></span><span class="chev-bulat" aria-hidden="true">&#8599;</span>
    </a>
  </div>
  <div class="side-tools">
    <button class="side-toggle" type="button" data-side="senarai" aria-expanded="false" aria-controls="semua-slaid">
      <span><b>Semua slaid</b><small>${slides.length} slaid · carian & lompat</small></span><span class="chev-bulat" aria-hidden="true"><svg viewBox="0 0 10 10"><path d="M5 7.4 1 3.1h8z"/></svg></span>
    </button>
    <div id="semua-slaid" class="side-semua" hidden>
      <div class="side-search"><input type="search" data-side="search" placeholder="Cari slaid, nama atau anugerah…" aria-label="Cari slaid, nama atau anugerah"></div>
      <button class="btn-all" type="button" data-side="all" aria-pressed="false">${esc(L.allOff)}</button>
      ${semua}
      <p class="side-empty" hidden>Tiada slaid sepadan.</p>
    </div>
  </div>
  <div class="side-tools">
    <button class="side-toggle" type="button" data-side="skrip" aria-expanded="false" aria-controls="semua-skrip">
      <span><b>Skrip pengacara majlis</b><small>5 fail · run of show, kad cue & semakan</small></span><span class="chev-bulat" aria-hidden="true"><svg viewBox="0 0 10 10"><path d="M5 7.4 1 3.1h8z"/></svg></span>
    </button>
    <div id="semua-skrip" class="side-semua side-skrip" hidden>
      <a class="menu-item" href="pengacara.html"><span class="no">↗</span><span class="menu-txt"><b>Buka Teks Pengacara</b><small>Halaman bacaan penuh · 5 fail</small></span></a>
      <a class="menu-item" href="pengacara.html#jadual-run-of-show"><span class="no">A</span><span class="menu-txt"><b>Semakan lengkap perjalanan</b><small>Jadual run of show · 19 segmen</small></span></a>
      <a class="menu-item" href="pengacara.html#fail-1"><span class="no">1</span><span class="menu-txt"><b>Fail 1/5</b><small>Pra-majlis & Item 1–12</small></span></a>
      <a class="menu-item" href="pengacara.html#fail-2"><span class="no">2</span><span class="menu-txt"><b>Fail 2/5</b><small>Item 13 · Anugerah Khidmat Bakti</small></span></a>
      <a class="menu-item" href="pengacara.html#fail-3"><span class="no">3</span><span class="menu-txt"><b>Fail 3/5</b><small>Item 14 · Anugerah Inspirasi</small></span></a>
      <a class="menu-item" href="pengacara.html#fail-4"><span class="no">4</span><span class="menu-txt"><b>Fail 4/5</b><small>Item 15–18 · Persembahan hingga Penutup</small></span></a>
      <a class="menu-item" href="pengacara.html#fail-5"><span class="no">5</span><span class="menu-txt"><b>Fail 5/5</b><small>Kad cue, kontingensi, semakan & nota data</small></span></a>
      <a class="menu-item" href="pengacara.html#semakan-teknikal"><span class="no">✓</span><span class="menu-txt"><b>Senarai semak E1 & F3</b><small>67 semakan teknikal + 16 nota data</small></span></a>
    </div>
  </div>`;

  const panel = document.getElementById('panel-tetapan');
  const setBtn = side.querySelector('[data-settings]');
  const menuToggle = side.querySelector('[data-side="menu"]');
  const menuNav = document.getElementById('menu-majlis');
  const senaraiBtn = side.querySelector('[data-side="senarai"]');
  const senarai = document.getElementById('semua-slaid');
  const skripBtn = side.querySelector('[data-side="skrip"]');
  const skripPanel = document.getElementById('semua-skrip');
  const allBtn = side.querySelector('[data-side=all]');
  const items = [...side.querySelectorAll('.nav-item')];
  const search = side.querySelector('[data-side=search]');
  const empty = side.querySelector('.side-empty');

  const setPanel = (on, scroll = true) => {
    if (!panel || !setBtn) return;
    panel.hidden = !on;
    setBtn.setAttribute('aria-expanded', String(on));
    if (on && scroll) requestAnimationFrame(() => panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  };

  const setSenarai = on => {
    if (!senarai || !senaraiBtn) return;
    senarai.hidden = !on;
    senaraiBtn.setAttribute('aria-expanded', String(on));
  };

  const setSkrip = on => {
    if (!skripPanel || !skripBtn) return;
    skripPanel.hidden = !on;
    skripBtn.setAttribute('aria-expanded', String(on));
  };

  const setMenu = on => {
    if (!menuNav || !menuToggle) return;
    menuNav.hidden = !on;
    menuToggle.setAttribute('aria-expanded', String(on));
  };

  const open = on => {
    const next = on ?? !document.body.classList.contains('side-open');
    document.body.classList.toggle('side-open', next);
    side.inert = !next;
    side.setAttribute('aria-hidden', String(!next));
    menuBtn?.setAttribute('aria-expanded', String(next));
    document.getElementById('tetapan')?.setAttribute('aria-expanded', String(next));
    if (!next) { setPanel(false, false); setSenarai(false); setSkrip(false); }
  };

  open(innerWidth >= ui.sidebarOpenMinWidth);

  search?.addEventListener('input', () => {
    const q = search.value.trim().toLowerCase();
    items.forEach(b => { b.closest('li').hidden = !!q && !(b.dataset.cari || '').includes(q); });
    side.querySelectorAll('.grp').forEach(g => {
      g.hidden = ![...g.querySelectorAll('.nav-item')].some(b => !b.closest('li').hidden);
    });
    if (empty) empty.hidden = items.some(b => !b.closest('li').hidden);
  });

  document.addEventListener('click', e => {
    const t = e.target;

    if (t.closest('#tetapan')) {
      const isOpen = document.body.classList.contains('side-open');
      if (!isOpen) { open(true); setMenu(true); setPanel(true); }
      else if (menuNav.hidden) { setMenu(true); setPanel(true); }
      else setPanel(panel.hidden);
      return;
    }
    if (t.closest('#menu')) return open();
    if (t.closest('.scrim') || t.closest('[data-side=close]')) return open(false);

    if (t.closest('[data-side=menu]')) {
      setMenu(menuToggle.getAttribute('aria-expanded') !== 'true');
      return;
    }
    if (t.closest('[data-settings]')) {
      setPanel(panel.hidden);
      return;
    }
    if (t.closest('[data-side=senarai]')) {
      setSenarai(senarai.hidden);
      return;
    }
    if (t.closest('[data-side=skrip]')) {
      setSkrip(skripPanel.hidden);
      return;
    }

    const jump = t.closest('[data-jump]');
    if (jump) {
      const first = slides.findIndex(s => s.sesi === jump.dataset.jump);
      if (first >= 0) onJump?.(first);
      open(false);
      return;
    }
    if (t.closest('[data-open-doc]')) {
      onDokumen?.();
      open(false);
      return;
    }
    if (t.closest('[data-side=all]')) {
      const on = !document.body.classList.contains('more-all');
      document.body.classList.toggle('more-all', on);
      allBtn.textContent = on ? L.allOn : L.allOff;
      allBtn.setAttribute('aria-pressed', String(on));
      onAll?.(on);
      return;
    }
    const g = t.closest('.grp-h');
    if (g) g.setAttribute('aria-expanded', g.getAttribute('aria-expanded') !== 'true');
    if (t.closest('.nav-item')) open(false);
  });

  document.addEventListener('keydown', e => {
    const typing = e.target instanceof Element && e.target.closest('input,textarea,[contenteditable="true"]');
    if (typing) return;
    if (e.key === 's' || e.key === 'S') open();
    else if (e.key === 'Escape') {
      if (panel && !panel.hidden) return setPanel(false);
      if (senarai && !senarai.hidden) return setSenarai(false);
      if (skripPanel && !skripPanel.hidden) return setSkrip(false);
      open(false);
    }
  });

  return i => {
    items.forEach(b => b.classList.toggle('on', +b.dataset.go === i));
    side.querySelectorAll('.grp').forEach(g => g.classList.toggle('on', !!g.querySelector('.nav-item.on')));
    items.find(b => +b.dataset.go === i)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
}
