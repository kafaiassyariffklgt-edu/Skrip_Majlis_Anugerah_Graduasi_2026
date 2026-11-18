/* Pemilih tema slaid: enjin kongsi dalam js/tema.js (9 tema + tema adat tanpa had). */
export function initTetapan() {
  const panel = document.getElementById('panel-tetapan');
  const api = window.MajlisTema;
  if (!panel || !api) return null;

  const picker = api.pasang(panel, { gaya: 'grid' });
  return {
    apply: api.pakai,
    refresh: picker?.render,
    get current() { return api.aktif(); }
  };
}
