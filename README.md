# Majlis Anugerah Kecemerlangan & Graduasi 2026

Laman statik vanila (HTML/CSS/ES modules) untuk **Majlis Anugerah Kecemerlangan & Graduasi Tahun 2026**, KAFA Integrasi As-Syarif.

- **Tarikh:** 2 Disember 2026
- **Masa:** 2.30 petang
- **Tempat:** Dewan Imtiyaz
- **Graduan:** 22 murid Tahun 6 (11 lelaki, 11 perempuan)
- **Slaid:** 28 slaid dalam 4 sesi

Sumber kandungan tunggal: `Rujukan_Majlis_Anugerah_Graduasi_2026.md`. Semua teks slaid, check-list dan dokumentasi dijana daripada `data/slides.json`.

## Halaman

| Fail | Fungsi |
|---|---|
| `index.html` | Pentas slaid, HUD, menu 01–07, panel tema dan dialog dokumentasi. |
| `checklist.html` | Check-list penuh bergaya slaid (162 item semakan). |
| `majlis-anugerah-2026.html` | Dokumentasi penuh bergaya slaid (71 item boleh tanda). |
| `dokumen/Majlis-Anugerah-2026-Dokumentasi.pdf` | Versi PDF sedia cetak (A4). |
| `dokumen/Majlis-Anugerah-2026-Dokumentasi.docx` | Versi Word rasmi untuk suntingan. |

## Menu dan tema

Menu sisi mempunyai tepat tujuh pilihan:

1. `01 Pembukaan`
2. `02 Aturcara`
3. `03 Anugerah`
4. `04 Graduasi & Penutup`
5. `05 Check-list penuh`
6. `06 Dokumentasi`
7. `07 Tetapan`

“Menu majlis” dan “Semua slaid” bermula dalam keadaan tertutup. Klik salah satu untuk membuka. Panel tema dibuka melalui `07 Tetapan` atau butang gear. Tema terbina ialah **Zamrud** (lalai), **Nilam**, **Delima**, **Gading**, **Sutera**, **Kabut**, **Lupin**, **Zaitun** dan **Mutiara** — sembilan tema, termasuk lima tema cerah yang tenang dan minimalis.

Pilihan tema dikongsi oleh slaid, dokumentasi dan check-list melalui kunci `localStorage` yang sama: `majlis-theme`. Anda juga boleh menambah **tema adat** tanpa had: tema ke-10, ke-11, ke-12 dan seterusnya. Buka `07 Tetapan` (atau butang “＋ Tema baharu” di dokumentasi/check-list), masukkan nama serta tiga warna (latar, panel, aksen), kemudian tekan **Tambah & guna**. Tema adat disimpan dalam kunci `majlis-tema-adat` pada pelayar ini dan boleh dibuang dengan butang × pada kad tema.

## Kawalan slaid

- Anak panah, `Space`, `PageUp`/`PageDown`: slaid sebelum/seterusnya
- `Home` / `End`: slaid pertama/terakhir
- `F`: skrin penuh
- `C`: paparan bersih (sembunyikan kawalan); `Esc` untuk keluar
- `M`: buka/tutup butiran slaid
- `S`: buka/tutup menu sisi

Butang bulat HUD menggunakan kesan glow dan ripple sahaja; tiada kesan magnetik/“giggle”.

## Suntingan dalam pelayar

Halaman dokumentasi dan check-list menyokong:

- tanda selesai (tick) yang disimpan dalam `localStorage`;
- sunting teks secara terus (mod **Edit**);
- tambah/buang item check-list;
- cetak halaman;
- muat turun PDF, Word, HTML dan check-list dari dok di bahagian bawah halaman.

Suntingan ini **tidak** mengubah `data/slides.json` atau `data/dokumen.json`. Gunakan butang “Set semula suntingan” untuk membuang perubahan tempatan.

## Struktur projek

- `data/slides.json` — semua kandungan slaid dan data majlis.
- `data/dokumen.json` — metadata dokumentasi, pautan muat turun dan 13 nota semakan.
- `data/fx.json` — tetapan gerakan, navigasi dan UI (ripple, tilt, sidebar, label).
- `js/render.js` — pendaftar jenis slaid.
- `js/tema.js` — enjin tema kongsi: 9 tema terbina, tema adat tanpa had, pemasangan awal sebelum CSS.
- `js/main.js` — memuatkan data dan menyambungkan nav, sidebar, tetapan, paparan bersih dan dialog dokumentasi.
- `js/sidebar.js` — menu 01–07, carian dan senarai semua slaid.
- `js/dokumen.js` — dialog dokumentasi dan muat turun.
- `js/bersih.js` — mod paparan bersih.
- `js/tetapan.js` — pemasangan pemilih tema pada panel slaid.
- `js/halaman.js` — tick, suntingan, tambah/buang item dan cetak untuk dokumentasi/check-list.
- `js/fx.js` — harness ripple dan tilt berasaskan requestAnimationFrame.
- `css/style.css` — rupa slaid, HUD, menu dan dialog.
- `css/dokumen.css` — rupa slaid untuk dokumentasi dan check-list, termasuk cetakan A4.
- `scripts/bina-dokumen.py` — penjana dokumentasi HTML/DOCX/PDF dan check-list HTML.
- `scripts/halaman_bina.py`, `scripts/dokumen_html.py`, `scripts/checklist_bina.py` — pembina halaman.
- `scripts/semak-data.mjs` — pengesah data.
- `scripts/rehearsal.mjs` — lembaran cue latihan.
- `Rujukan_Majlis_Anugerah_Graduasi_2026.md` — sumber kandungan asal.

## Bina semula dokumentasi

Keperluan: Python 3, `python-docx`, dan Microsoft Edge/Chrome untuk PDF.

```bash
python scripts/bina-dokumen.py          # HTML + DOCX + PDF + check-list
python scripts/bina-dokumen.py --no-pdf # tanpa PDF
```

Fail yang dijana:

- `majlis-anugerah-2026.html`
- `checklist.html`
- `dokumen/Majlis-Anugerah-2026-Dokumentasi.docx`
- `dokumen/Majlis-Anugerah-2026-Dokumentasi.pdf`

Jangan sunting fail HTML dokumentasi/check-list secara manual kerana ia akan ditimpa oleh penjana. `index.html` ialah halaman slaid utama dan disunting secara manual.

## Semakan

```bash
npm run semak      # semak struktur dan kandungan data
npm run rehearsal  # lembaran cue untuk latihan
```

## Jalankan setempat

```bash
npm run serve
# atau
python -m http.server 4173
```

Buka `http://localhost:4173` (jangan buka `index.html` terus kerana `fetch` JSON memerlukan pelayan).

## Push ke GitHub

1. Salin `.env.example` kepada `.env`.
2. Isi `GITHUB_TOKEN` dengan PAT yang mempunyai akses **Contents: Read and write** untuk repo.
3. Pastikan `GITHUB_USER`, `GITHUB_REPO`, `GITHUB_BRANCH`, `GIT_NAME` dan `GIT_EMAIL` betul.
4. Jalankan:

```bash
node push.js "mesej commit"
```

Di Windows, `push.bat` boleh digunakan. `.env` sudah dimasukkan dalam `.gitignore` dan tidak akan di-push. Jangan sekali-kali commit token.

Selepas push, aktifkan GitHub Pages pada **Settings → Pages → Deploy from branch → main / root**.

## Nota sumber yang belum disahkan

Nota ini dikekalkan dalam `data/dokumen.json` (`semakan`) dan dipaparkan dalam dokumentasi:

- Nama perasmi berbeza antara muka depan (`Encik Hilmi Ali bin Daus`) dan aturcara (`Tuan Kamarul Ariffin Abdul Samad`).
- Sumber hanya menyatakan waktu mula **2.30 petang**; tiada masa bagi setiap item aturcara.
- Tiada pengawas disenaraikan untuk **1 & 2 Mumtaz**.
- Ejaan `As-Syarif` / `As-Syariff` dan beberapa butiran lain memerlukan pengesahan pihak sekolah.

Jangan “betulkan” perkara ini secara senyap; sahkan dengan penyelaras majlis terlebih dahulu.
