import { esc } from './render.js';

/* Panel dokumentasi: data dipautkan daripada data/dokumen.json. */
export function initDokumen(d) {
  const dlg = document.getElementById('dokumen');
  if (!dlg || !d) return null;
  const $ = id => document.getElementById(id);

  $('doc-tajuk').textContent = d.tajuk || 'Dokumentasi majlis';
  $('doc-sub').textContent = d.peringkat || '';
  $('doc-fakta').innerHTML = (d.fakta || []).filter(([, v]) => v)
    .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');

  const semakan = d.semakan || [];
  $('doc-objektif').innerHTML = semakan.length
    ? semakan.map((x, i) => `<article class="doc-note">
        <span class="doc-note-no">${String(i + 1).padStart(2, '0')}</span>
        <div class="doc-note-t">
          <div class="doc-note-top"><span class="doc-slide">Slaid ${esc(x.slide)}</span></div>
          <p class="doc-isu">${esc(x.isu)}</p>
          ${x.tindakan ? `<p class="doc-tindakan">${esc(x.tindakan)}</p>` : ''}
        </div>
      </article>`).join('')
    : '<p class="doc-nota">Tiada nota semakan.</p>';
  const count = $('doc-semakan-count');
  if (count) count.textContent = semakan.length ? `${semakan.length} nota` : '';

  $('doc-actions').innerHTML = (d.dokumen || []).map(x => `
    <a class="doc-btn" href="${esc(x.pautan)}" download>
      <span class="doc-jenis">${esc(x.jenis || 'PDF')}</span>
      <span class="doc-btn-t"><b>${esc(x.tajuk)}</b><small>${esc(x.saiz || 'Muat turun')}</small></span>
    </a>`).join('') + `
    <a class="doc-btn" href="${esc(d.halaman || 'majlis-anugerah-2026.html')}" download>
      <span class="doc-jenis">HTML</span>
      <span class="doc-btn-t"><b>Halaman dokumentasi</b><small>Fail HTML</small></span>
    </a>` + (d.checklist ? `
    <a class="doc-btn" href="${esc(d.checklist)}">
      <span class="doc-jenis">SEMAK</span>
      <span class="doc-btn-t"><b>Check-list penuh</b><small>Senarai semak persiapan</small></span>
    </a>` : '');

  const nota = $('doc-nota');
  nota.textContent = d.nota || '';
  nota.hidden = !d.nota;

  $('doc-page').href = d.halaman || 'majlis-anugerah-2026.html';

  const info = document.getElementById('info');
  const open = () => { if (!dlg.open) dlg.showModal(); };
  info?.addEventListener('click', open);
  dlg.querySelector('[data-doc=close]')?.addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  return { open };
}
