/* Mod paparan bersih: sembunyikan kawalan, kekalkan butang keluar. */
export function initBersih() {
  const btn = document.getElementById('bersih');
  if (!btn) return;
  const body = document.body;
  /* Navigasi slaid (.ctrl) sengaja tidak dimasukkan: anak panah next/previous
     mesti kekal aktif dalam paparan bersih. */
  const kawalan = [
    document.querySelector('.hud-l'),
    document.getElementById('tetapan'),
    document.getElementById('info')
  ].filter(Boolean);

  const set = on => {
    if (on && body.classList.contains('side-open')) {
      /* Tutup menu melalui pengendali sidebar supaya keadaan aria/inert ikut kemas. */
      document.querySelector('.scrim')?.click();
    }
    body.classList.toggle('bersih', on);
    kawalan.forEach(el => { el.inert = on; });
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? 'Keluar paparan bersih' : 'Paparan bersih');
    btn.title = on ? 'Keluar paparan bersih (Esc)' : 'Paparan bersih (C)';
    btn.textContent = on ? '✕' : '⛶';
  };

  btn.addEventListener('click', () => set(!body.classList.contains('bersih')));

  document.addEventListener('keydown', e => {
    const typing = e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable="true"]');
    if (typing) return;

    if (e.key === 'Escape') {
      if (document.querySelector('dialog[open]')) return;
      if (body.classList.contains('bersih')) set(false);
      return;
    }

    /* S semasa paparan bersih: keluar bersih dahulu, kemudian buka menu. */
    if ((e.key === 's' || e.key === 'S') && body.classList.contains('bersih')) {
      set(false);
      return;
    }

    if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (document.querySelector('dialog[open]')) return;
      set(!body.classList.contains('bersih'));
    }
  });
}
