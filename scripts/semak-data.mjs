/* semak-data.mjs — semak integriti data laman Majlis Anugerah 2026.
   Guna: npm run semak:data
   Tiada pakej luar. */
import fs from 'node:fs';

const read = p => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const slidesDb = read('../data/slides.json');
const dokumen = read('../data/dokumen.json');

const slides = slidesDb.slides || [];
const sessions = slidesDb.sessions || [];
const errors = [];
const warns = [];
const err = m => errors.push(m);
const warn = m => warns.push(m);
const byId = new Map(slides.map(s => [s.id, s]));
const need = id => {
  const s = byId.get(id);
  if (!s) err(`Slaid \`${id}\` tiada.`);
  return s;
};

/* ---- Sesi dan struktur asas ---- */
const sesiIds = new Set();
for (const se of sessions) {
  if (!se.id || !se.title) err(`Sesi tidak lengkap: ${JSON.stringify(se)}`);
  if (sesiIds.has(se.id)) err(`Sesi berganda: \`${se.id}\`.`);
  sesiIds.add(se.id);
}
const usedSesi = new Set();
const TYPES = new Set(['hero', 'facts', 'quote', 'section', 'table', 'steps', 'groups', 'list', 'closing']);
const ids = new Set();

slides.forEach((s, i) => {
  const at = `Slaid ${i + 1}${s.id ? ` (${s.id})` : ''}`;
  if (!s.id) err(`${at}: medan \`id\` kosong.`);
  else if (ids.has(s.id)) err(`${at}: id berganda \`${s.id}\`.`);
  ids.add(s.id);
  if (!TYPES.has(s.type)) err(`${at}: jenis \`${s.type}\` tidak didaftarkan.`);
  if (!sesiIds.has(s.sesi)) err(`${at}: sesi \`${s.sesi}\` tiada dalam senarai sesi.`);
  usedSesi.add(s.sesi);
  if (!s.label) err(`${at}: \`label\` kosong.`);
  if (!s.tag) warn(`${at}: \`tag\` kosong.`);

  if (s.type === 'hero' && (!s.title || !s.subtitle || !(s.meta || []).length)) err(`${at}: hero perlu title, subtitle dan meta.`);
  if (s.type === 'facts' && !(s.items || []).length) err(`${at}: facts tiada item.`);
  if (s.type === 'quote' && (!s.title || !s.text || !s.speaker || !s.role)) err(`${at}: quote perlu title, text, speaker dan role.`);
  if (s.type === 'section' && (!s.no || !s.title || !s.subtitle)) err(`${at}: section perlu no, title dan subtitle.`);
  if (s.type === 'table' && (!(s.head || []).length || !(s.rows || []).length)) err(`${at}: table perlu head dan rows.`);
  if (s.type === 'steps' && !(s.items || []).length) err(`${at}: steps tiada item.`);
  if (s.type === 'groups' && !(s.groups || []).length) err(`${at}: groups tiada kumpulan.`);
  if (s.type === 'list' && !(s.items || []).length) err(`${at}: list tiada item.`);
  if (s.type === 'closing' && (!s.title || !s.text)) err(`${at}: closing perlu title dan text.`);
});

/* ---- Sesi wajib ada slaid ---- */
sessions.forEach(se => { if (!usedSesi.has(se.id)) err(`Sesi \`${se.id}\` tiada slaid.`); });
if (slides.length !== 28) warn(`Jumlah slaid ${slides.length}; jangkaan susunan semasa ialah 28.`);

/* ---- Maklumat majlis ---- */
const maklumat = need('maklumat');
if (maklumat) {
  const text = JSON.stringify(maklumat);
  for (const k of ['2 Disember 2026', '2.30 petang', 'Dewan Imtiyaz', 'KAFA Integrasi As-Syariff', 'Tuan Kamarul Ariffin Abdul Samad', '22 murid']) {
    if (!text.includes(k)) err(`Maklumat majlis: \`${k}\` tidak dijumpai.`);
  }
}

/* ---- Ucapan ---- */
for (const id of ['ucapan-ketua-guru', 'ucapan-wakil-murid']) {
  const s = need(id);
  if (s && !(s.butiran || []).some(b => (b.p || []).length >= 3)) err(`Slaid \`${id}\`: ucapan penuh perlu sekurang-kurangnya 3 perenggan.`);
}
const wakil = byId.get('ucapan-wakil-murid');
if (wakil && /Tahun 2025|tahun 2025/.test(JSON.stringify(wakil))) err('Ucapan wakil murid masih mengandungi tahun 2025.');

/* ---- Barisan, aturcara dan jawatankuasa ---- */
const barisan = need('barisan');
if (barisan && barisan.rows.length !== 8) err(`Barisan: ${barisan.rows.length} baris, dijangka 8.`);

const atur = ['aturcara-1', 'aturcara-2'].map(need).filter(Boolean).flatMap(s => s.items || []);
if (atur.length !== 18) err(`Aturcara: ${atur.length} langkah, dijangka 18.`);
atur.forEach((x, i) => { if (x.no !== i + 1) err(`Aturcara langkah ${i + 1}: nombor \`${x.no}\`.`); });
for (const no of [8, 9, 10, 11]) {
  const x = atur.find(y => y.no === no);
  if (x && !x.who) err(`Aturcara langkah ${no}: nama / pemilik tiada.`);
}
if (!atur.some(x => x.who && x.who.includes('Kamarul Ariffin'))) err('Aturcara: nama perasmi aturcara tidak dijumpai.');
if (JSON.stringify(slides).includes('Hilmi Ali bin Daus')) err('Nama perasmi lama Hilmi Ali bin Daus masih dijumpai.');
if (!atur.some(x => x.who && x.who.includes('Shahrulrazi'))) err('Aturcara: nama Pengerusi JPS tidak dijumpai.');

const induk = need('jawatankuasa-induk');
if (induk && induk.rows.length !== 5) err(`Jawatankuasa induk: ${induk.rows.length} baris, dijangka 5.`);
const pelaksana = need('jawatankuasa-pelaksana');
if (pelaksana && pelaksana.rows.length !== 14) err(`Jawatankuasa pelaksana: ${pelaksana.rows.length} baris, dijangka 14.`);

/* ---- Khidmat bakti ---- */
const pengawas = ['pengawas-3-4', 'pengawas-5-6'].map(need).filter(Boolean).flatMap(s => s.groups || []);
if (pengawas.length !== 4) err(`Pengawas: ${pengawas.length} kelas, dijangka 4.`);
const jangkaanPengawas = [['3 Mumtaz', 5], ['4 Imtiyaz', 5], ['5 Imtiyaz', 4], ['6 Imtiyaz', 9]];
jangkaanPengawas.forEach(([h, n]) => {
  const g = pengawas.find(x => x.h === h);
  if (!g) err(`Pengawas: kumpulan \`${h}\` tiada.`);
  else if (g.items.length !== n) err(`Pengawas ${h}: ${g.items.length} nama, dijangka ${n}.`);
});
const p56 = byId.get('pengawas-5-6');
if (p56 && !/1 Mumtaz/.test(p56.nota || '') ) err('Pengawas: nota ketiadaan 1 & 2 Mumtaz tiada.');

const ketuaKelas = need('ketua-kelas');
if (ketuaKelas && ketuaKelas.rows.length !== 6) err(`Ketua kelas: ${ketuaKelas.rows.length} baris, dijangka 6.`);
const kebersihan = need('ketua-kebersihan');
if (kebersihan && kebersihan.rows.length !== 6) err(`Ketua kebersihan: ${kebersihan.rows.length} baris, dijangka 6.`);

/* ---- Anugerah akademik dan lain-lain ---- */
const akademik = ['akademik-1-3', 'akademik-4-6'].map(need).filter(Boolean).flatMap(s => s.rows || []);
if (akademik.length !== 6) err(`Akademik: ${akademik.length} kelas, dijangka 6.`);
akademik.forEach(r => { if (r.length !== 4) err(`Akademik ${r[0]}: ${r.length} lajur, dijangka 4.`); });

for (const [id, n] of [['kehadiran', 6], ['pbd', 6], ['kokurikulum', 2], ['tokoh-penerima', 4]]) {
  const s = need(id);
  if (s && s.rows.length !== n) err(`${id}: ${s.rows.length} baris, dijangka ${n}.`);
}
const upkk = need('upkk');
if (upkk) {
  if (upkk.rows.length !== 3) err(`UPKK: ${upkk.rows.length} baris, dijangka 3.`);
  if (!upkk.rows.some(r => r[0] === '9A') || !upkk.rows.some(r => r[0] === '8A') || !upkk.rows.some(r => r[0] === '7A')) err('UPKK: keputusan 9A/8A/7A tidak lengkap.');
}
const psra = need('psra');
if (psra && (psra.groups || []).length !== 2) err(`PSRA: ${(psra.groups || []).length} kumpulan, dijangka 2.`);
if (psra) {
  const m = psra.groups.find(g => g.h === 'Mumtaz PSRA');
  const j = psra.groups.find(g => g.h === 'Jayyid Jiddan PSRA');
  if (!m || m.items.length !== 2) err(`PSRA Mumtaz: ${m ? m.items.length : 0} item, dijangka 2.`);
  if (!j || j.items.length !== 6) err(`PSRA Jayyid Jiddan: ${j ? j.items.length : 0} item, dijangka 6.`);
}

/* ---- Graduan ---- */
const lelaki = need('graduan-lelaki');
const perempuan = need('graduan-perempuan');
if (lelaki && lelaki.items.length !== 11) err(`Graduan lelaki: ${lelaki.items.length}, dijangka 11.`);
if (perempuan && perempuan.items.length !== 11) err(`Graduan perempuan: ${perempuan.items.length}, dijangka 11.`);
if (lelaki && perempuan) {
  const semua = [...lelaki.items, ...perempuan.items];
  if (semua.length !== 22) err(`Graduan: ${semua.length}, dijangka 22.`);
  if (new Set(semua).size !== semua.length) err('Graduan: ada nama berganda.');
}

/* ---- Nama dan teks wajib ---- */
const semuaTeks = JSON.stringify(slides);
for (const k of ['Mufidah binti Masroni', 'Muhammad Adam Hakimie', 'Muhammad Thaqif Soleh', 'Ariqa Fatina', 'Zulhakimi bin Zulfikri', 'Muhammad Sharill bin Saparang']) {
  if (!semuaTeks.includes(k)) err(`Nama wajib tidak dijumpai: \`${k}\`.`);
}
if (!/Nurul Ain Nadzirah binti Mohd Basyirun/.test(semuaTeks)) err('Nama Nurul Ain Nadzirah perlu menggunakan \'binti\' seperti sumber.');

/* ---- Kesan kandungan lama ---- */
for (const k of ['khatam', 'az-zalzalah', 'tadabbur', 'dalil', 'hadis', 'tafsir', '17 november', 'Program-Khatam-Quran']) {
  if (semuaTeks.toLowerCase().includes(k.toLowerCase())) err(`Kandungan lama masih dijumpai: \`${k}\`.`);
}

/* ---- Masa ---- */
const masa = new Set([...slides.map(s => s.masa).filter(Boolean), ...sessions.map(s => s.masa).filter(Boolean)]);
for (const m of masa) if (m !== '2.30 petang') warn(`Masa \`${m}\`: paparan sistem menggunakan 2.30 petang.`);

/* ---- Dokumen ---- */
if (!(dokumen.fakta || []).length) err('dokumen.json: `fakta` kosong.');
if (!(dokumen.semakan || []).length) err('dokumen.json: `semakan` kosong.');
else if (dokumen.semakan.length < 2) warn(`dokumen.json: ${dokumen.semakan.length} nota semakan; jangkaan sekurang-kurangnya 2 nota terbuka.`);
(dokumen.semakan || []).forEach((x, i) => {
  if (!x.slide || !x.isu || !x.tindakan) err(`Semakan ${i + 1}: slide/isu/tindakan tidak lengkap.`);
});
for (const [label, p] of [
  ['HTML dokumentasi', '../majlis-anugerah-2026.html'],
  ['DOCX dokumentasi', '../dokumen/Majlis-Anugerah-2026-Dokumentasi.docx'],
  ['PDF dokumentasi', '../dokumen/Majlis-Anugerah-2026-Dokumentasi.pdf']
]) {
  if (!fs.existsSync(new URL(p, import.meta.url))) warn(`${label} belum dijana: ${p.replace('../', '')}`);
}

/* ---- Laporan ---- */
console.log(`Slaid          : ${slides.length}`);
console.log(`Sesi           : ${sessions.length}`);
console.log(`Barisan guru   : ${barisan?.rows.length || 0}`);
console.log(`Aturcara       : ${atur.length} langkah`);
console.log(`Jawatankuasa   : induk ${induk?.rows.length || 0}, pelaksana ${pelaksana?.rows.length || 0}`);
console.log(`Pengawas       : ${pengawas.length} kelas, ${pengawas.reduce((n, g) => n + g.items.length, 0)} nama`);
console.log(`Akademik       : ${akademik.length} kelas`);
console.log(`UPKK / PSRA    : ${upkk?.rows.length || 0} / ${psra?.groups.length || 0} kumpulan`);
console.log(`Graduan        : ${(lelaki?.items.length || 0) + (perempuan?.items.length || 0)} (11 lelaki, 11 perempuan)\n`);

if (warns.length) {
  console.log(`⚠️  ${warns.length} amaran:`);
  warns.forEach(w => console.log(`   - ${w}`));
  console.log('');
}
if (errors.length) {
  console.log(`❌ ${errors.length} ralat:`);
  errors.forEach(e => console.log(`   - ${e}`));
  process.exit(1);
}
console.log('✅ Semua semakan data lulus.');
