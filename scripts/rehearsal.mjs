/* rehearsal.mjs — lembaran cue untuk latihan majlis.
   Guna: npm run rehearsal
   Sumber tidak menyatakan anggaran masa setiap item; skrip ini tidak mereka masa. */
import fs from 'node:fs';

const read = p => JSON.parse(fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
const { slides, sessions } = read('../data/slides.json');
const dokumen = read('../data/dokumen.json');
const byId = new Map(slides.map(s => [s.id, s]));
const get = id => byId.get(id);

const ringkas = s => {
  switch (s.type) {
    case 'hero': return s.title;
    case 'facts': return `${s.items.length} fakta majlis`;
    case 'quote': return `${s.speaker} — ${s.role}`;
    case 'section': return `Pembahagi bahagian ${s.no}: ${s.title}`;
    case 'table': return `${s.title} — ${s.rows.length} baris`;
    case 'steps': return `${s.title} — ${s.items.length} langkah`;
    case 'groups': return `${s.title} — ${s.groups.length} kumpulan, ${s.groups.reduce((n, g) => n + g.items.length, 0)} nama`;
    case 'list': return `${s.title} — ${s.items.length} nama`;
    case 'closing': return `${s.title} — ${s.sub}`;
    default: return s.title || s.label;
  }
};

console.log('='.repeat(74));
console.log('LEMBARAN CUE · MAJLIS ANUGERAH KECEMERLANGAN & GRADUASI 2026');
console.log('='.repeat(74));
console.log(`Tarikh   : ${dokumen.fakta?.find(([k]) => k === 'Tarikh')?.[1] || 'Rabu, 2 Disember 2026'}`);
console.log(`Masa     : ${dokumen.fakta?.find(([k]) => k === 'Masa')?.[1] || '2.30 petang'}`);
console.log(`Tempat   : ${dokumen.fakta?.find(([k]) => k === 'Tempat')?.[1] || 'Dewan Imtiyaz'}`);
console.log(`Graduan  : ${dokumen.fakta?.find(([k]) => k === 'Graduan')?.[1] || '22 murid'}`);
console.log('Nota     : sumber hanya menyatakan waktu mula 2.30 petang; tiada masa setiap item.');
console.log('');

for (const se of sessions) {
  const items = slides.map((s, i) => [s, i]).filter(([s]) => s.sesi === se.id);
  console.log('-'.repeat(74));
  console.log(`SESI ${se.no} · ${se.title} · ${se.masa} · ${items.length} slaid`);
  console.log('-'.repeat(74));
  for (const [s, i] of items) {
    console.log(`${String(i + 1).padStart(2)}. [${String(s.type).padEnd(7)}] ${String(s.label).padEnd(30)} ${ringkas(s)}`);
  }
  console.log('');
}

const atur = ['aturcara-1', 'aturcara-2'].flatMap(id => get(id)?.items || []);
console.log('='.repeat(74));
console.log('ATURCARA PENUH · 18 LANGKAH');
console.log('='.repeat(74));
atur.forEach(x => console.log(`${String(x.no).padStart(2)}. ${x.text}${x.who ? ` — ${x.who}` : ''}`));
console.log('');

const lelaki = get('graduan-lelaki')?.items || [];
const perempuan = get('graduan-perempuan')?.items || [];
console.log('='.repeat(74));
console.log('CUE PENTING');
console.log('='.repeat(74));
console.log(`• Ucapan Ketua Guru: ${get('ucapan-ketua-guru')?.speaker} (${get('ucapan-ketua-guru')?.role})`);
console.log(`• Ucapan wakil murid: ${get('ucapan-wakil-murid')?.speaker} (${get('ucapan-wakil-murid')?.role})`);
console.log(`• Perasmi pada muka depan: ${dokumen.fakta?.find(([k]) => k.startsWith('Dirasmikan'))?.[1]}`);
console.log('• Perasmi dalam aturcara: Tuan Kamarul Ariffin Abdul Samad — sahkan nama sebelum majlis.');
console.log(`• Graduan: ${lelaki.length} lelaki + ${perempuan.length} perempuan = ${lelaki.length + perempuan.length}`);
console.log(`• Anugerah Khidmat Bakti: ${get('pengawas-3-4')?.groups.length + get('pengawas-5-6')?.groups.length} kelas pengawas, 6 ketua kelas, 6 ketua kebersihan.`);
console.log(`• Anugerah Inspirasi: ${get('akademik-1-3')?.rows.length + get('akademik-4-6')?.rows.length} kelas akademik, 6 kehadiran, 6 PBD, 3 UPKK, 2 kumpulan PSRA, ${get('kokurikulum')?.rows.length} kokurikulum.`);
console.log(`• Anugerah Khas Tokoh: ${get('tokoh-penerima')?.rows.length} kategori.`);
console.log('• Slaid ucapan mempunyai butiran penuh melalui butang 「Lagi」.');
console.log('');

if (dokumen.semakan?.length) {
  console.log('='.repeat(74));
  console.log(`NOTA SEMAKAN · ${dokumen.semakan.length} PERKARA`);
  console.log('='.repeat(74));
  dokumen.semakan.forEach((x, i) => console.log(`${String(i + 1).padStart(2)}. [${x.slide}] ${x.isu}`));
  console.log('');
}
console.log('Dokumentasi: majlis-anugerah-2026.html · dokumen/Majlis-Anugerah-2026-Dokumentasi.pdf');
