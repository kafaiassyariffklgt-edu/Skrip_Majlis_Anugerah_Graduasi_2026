export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const r = (tag, cls, html) => `<${tag} class="${cls}" data-r>${html}</${tag}>`;
const chips = list => (list || []).length ? `<div class="chips">${list.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : '';

/* Sel jadual: rentetan atau senarai baris. */
function cell(v) {
  if (Array.isArray(v)) return `<span class="cell-lines">${v.map(x => `<span>${esc(x)}</span>`).join('')}</span>`;
  return esc(v);
}

function head(s) {
  const sub = s.subtitle ? `<p class="sub">${esc(s.subtitle)}</p>` : '';
  const stat = s.stat ? `<div class="stat"><b>${esc(s.stat)}</b><span>${esc(s.statLabel || '')}</span></div>` : '';
  return `<div class="slide-head" data-r><div>${r('h2', 'title', esc(s.title))}${sub}</div>${stat}</div>`;
}

/* Pendaftar jenis slaid. Tambah jenis baharu di sini sahaja. */
export const types = {
  hero: s => `<div class="hero" data-r>
    <div class="hero-grid">
      <div class="hero-main">
        <div class="hero-top"><span class="kicker">${esc(s.kicker)}</span></div>
        <h1>${esc(s.title)}</h1>
        <p class="sub">${esc(s.subtitle)}</p>
        ${chips(s.meta)}
      </div>
      <div class="hero-emblem"><img class="hero-logo" src="logo-kafai-as-syariff.svg" alt="Lencana KAFAI As-Syariff" width="240" height="228" decoding="async"></div>
    </div>
  </div>`,

  facts: s => `${head(s)}<div class="facts">${(s.items || []).map(x => `<div class="fact" data-r><span>${esc(x.h)}</span><b>${esc(x.b)}</b></div>`).join('')}</div>`,

  quote: s => `${r('p', 'kicker', esc(s.title))}
    <blockquote class="quote" data-r>
      <span class="quote-mark" aria-hidden="true">“</span>
      <p class="quote-text">${esc(s.text)}</p>
      <footer><b>${esc(s.speaker)}</b><span>${esc(s.role)}</span></footer>
    </blockquote>`,

  section: s => `<div class="section" data-r>
    ${s.no ? `<span class="ghost" aria-hidden="true">${esc(s.no)}</span>` : ''}
    <p class="kicker">${esc(s.kicker)}</p>
    <h2>${esc(s.title)}</h2>
    <p class="sub">${esc(s.subtitle)}</p>
    ${chips(s.chips)}
  </div>`,

  table: s => {
    const headRow = (s.head || []).length
      ? `<thead><tr>${s.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>` : '';
    const rows = (s.rows || []).map(row => `<tr>${row.map((c, i) => `<td${i === 0 ? ' class="row-h"' : ''}>${cell(c)}</td>`).join('')}</tr>`).join('');
    return `${head(s)}<div class="table-wrap${s.compact ? ' compact' : ''}" data-r><table class="table">${headRow}<tbody>${rows}</tbody></table></div>`;
  },

  steps: s => `${head(s)}<div class="steps">${(s.items || []).map((x, i) => `<div class="step" data-r>
      <span class="no">${esc(x.no ?? i + 1)}</span>
      <div><b>${esc(x.text)}</b>${x.who ? `<span class="who">${esc(x.who)}</span>` : ''}</div>
    </div>`).join('')}</div>`,

  groups: s => `${head(s)}<div class="groups">${(s.groups || []).map(g => `<article class="group" data-r>
      <header><h3>${esc(g.h)}</h3>${g.sub ? `<p class="sub">${esc(g.sub)}</p>` : ''}</header>
      ${(g.items || []).length
        ? `<ul>${g.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
        : `<p class="empty">Tiada senarai dalam sumber.</p>`}
    </article>`).join('')}</div>`,

  list: s => `${head(s)}<div class="list${s.columns === 2 ? ' cols-2' : ''}">${(s.items || []).map((x, i) => `<div class="list-item" data-r>
      <span class="no">${s.numbered ? String(i + 1).padStart(2, '0') : '•'}</span>
      <span>${esc(x)}</span>
    </div>`).join('')}</div>`,

  closing: s => `<div class="closing" data-r>
    <p class="kicker">${esc(s.kicker)}</p>
    <h2>${esc(s.title)}</h2>
    <p class="lead">${esc(s.text)}</p>
    <p class="thanks">${esc(s.sub)}</p>
  </div>`
};


/* Peta slaid kepada rekod pengesahan. Badge dijana oleh js/pengesahan.js. */
const SAH = {
  'muka-depan': 'perasmi',
  'maklumat': 'perasmi,ejaan-as-syarif',
  'ucapan-ketua-guru': 'tajuk-ucapan',
  'ucapan-wakil-murid': 'tajuk-ucapan',
  'barisan': 'pengerusi-majlis',
  'aturcara-1': 'masa-aturcara,teks-doa,ayat-surah,urutan-lagu',
  'aturcara-2': 'masa-aturcara,tajuk-video,tajuk-persembahan',
  'jawatankuasa-pelaksana': 'pengganti-jurugambar',
  'pengawas-3-4': 'pengawas-1-2-mumtaz',
  'khidmat-bakti': 'penyampai-hadiah',
  'inspirasi': 'penyampai-hadiah',
  'akademik-1-3': 'penyampai-hadiah',
  'akademik-4-6': 'penyampai-hadiah',
  'kehadiran': 'penyampai-hadiah',
  'pbd': 'penyampai-hadiah',
  'upkk': 'penyampai-hadiah',
  'psra': 'senarai-mumtaz-jayyid,penyampai-hadiah',
  'kokurikulum': 'penyampai-hadiah',
  'tokoh-penerima': 'penyampai-hadiah',
  'graduasi': 'urutan-panggilan',
  'graduan-lelaki': 'urutan-panggilan',
  'graduan-perempuan': 'urutan-panggilan',
  'penutup': 'ejaan-as-syarif'
};

/* Panel butiran: data `butiran` = [{h, p:[...]}] */
const more = (s, i, ui) => !s.butiran?.length ? '' : `<div class="more" data-r>
  <button class="more-toggle" data-more aria-expanded="false" aria-controls="more-${i}">${esc(ui.labels.more)}</button>
  <div class="more-body" id="more-${i}" aria-hidden="true"><div class="more-inner">${s.butiran.map(b => `<h3>${esc(b.h)}</h3>${(b.p || []).map(p => `<p>${esc(p)}</p>`).join('')}`).join('')}</div></div>
</div>`;

export function render(slides, root, ui) {
  root.innerHTML = slides.map((s, i) => {
    const body = (types[s.type] || types.list)(s);
    const sah = SAH[s.id] ? `<div class="slide-sah" data-sahkan="${esc(SAH[s.id])}"></div>` : '';
    return `<section class="slide t-${esc(s.type)}" data-i="${i}" data-sesi="${esc(s.sesi)}" aria-label="Slaid ${i + 1}: ${esc(s.title || s.label || '')}">${body}${s.nota ? r('p', 'note', esc(s.nota)) : ''}${more(s, i, ui)}${sah}</section>`;
  }).join('');
  root.querySelectorAll('.slide').forEach(sl => {
    sl.querySelectorAll('[data-r]').forEach((e, i) => e.style.setProperty('--i', i));
    if (ui.butiranOpenByDefault) sl.classList.add('more-open');
  });
  return [...root.querySelectorAll('.slide')];
}
