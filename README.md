# Majlis Anugerah Kecemerlangan & Graduasi 2026

Laman statik vanila (HTML/CSS/ES modules) untuk **Majlis Anugerah Kecemerlangan & Graduasi Tahun 2026**, KAFA Integrasi As-Syariff.

- **Tarikh:** Rabu, 2 Disember 2026
- **Masa:** 2.30 petang
- **Tempat:** Dewan Imtiyaz
- **Graduan:** 22 murid Tahun 6 (11 lelaki, 11 perempuan)
- **Slaid:** 28 slaid dalam 4 sesi

Sumber kandungan tunggal: `Rujukan_Majlis_Anugerah_Graduasi_2026.md`. Semua teks slaid, check-list dan dokumentasi dijana daripada `data/slides.json`.

## Halaman

| Fail | Fungsi |
|---|---|
| `index.html` | Pentas slaid, HUD, menu 01–07, panel skrip pengacara, panel tema dan dialog dokumentasi. |
| `pengacara.html` | Teks Pengacara / Run of Show - hero gaya slaid, lima fail skrip sebagai kad, kad cue, kontingensi, senarai semak dan nota data. |
| `tanya.html` | Tanya Majlis - chat data setempat, audit deterministik, jejak alat, petikan sumber dan isu terbuka. Memerlukan `serve.py`. |
| `checklist.html` | Check-list penuh bergaya slaid (162 item semakan). |
| `majlis-anugerah-2026.html` | Dokumentasi penuh bergaya slaid (71 item boleh tanda). |
| `dokumen/Majlis-Anugerah-2026-Dokumentasi.pdf` | Versi PDF sedia cetak (A4). |
| `dokumen/Majlis-Anugerah-2026-Dokumentasi.docx` | Versi Word rasmi untuk suntingan. |

## Menu dan tema

Menu sisi mempunyai tiga bahagian boleh buka/tutup:

1. **Menu majlis** — tujuh pilihan: `01 Pembukaan`, `02 Aturcara`, `03 Anugerah`, `04 Graduasi & Penutup`, `05 Check-list penuh`, `06 Dokumentasi`, `07 Tetapan`.
2. **Semua slaid** — carian dan senarai semua slaid mengikut sesi.
3. **Skrip pengacara majlis** — pautan ke halaman `pengacara.html`, kelima-lima fail skrip, jadual run of show dan senarai semak E1/F3. Ini halaman bacaan berasingan, bukan slaid baharu.

“Menu majlis”, “Semua slaid” dan “Skrip pengacara majlis” bermula dalam keadaan tertutup. Klik salah satu untuk membuka. Panel tema dibuka melalui `07 Tetapan` atau butang gear. Tema terbina ialah **Nilam** (lalai), **Zamrud**, **Delima**, **Gading**, **Sutera**, **Kabut**, **Lupin**, **Zaitun** dan **Mutiara** — sembilan tema, termasuk lima tema cerah yang tenang dan minimalis.

Pilihan tema dikongsi oleh slaid, dokumentasi dan check-list melalui kunci `localStorage` yang sama: `majlis-theme`. Anda juga boleh menambah **tema adat** tanpa had: tema ke-10, ke-11, ke-12 dan seterusnya. Buka `07 Tetapan` (atau butang “＋ Tema baharu” di dokumentasi/check-list), masukkan nama serta tiga warna (latar, panel, aksen), kemudian tekan **Tambah & guna**. Tema adat disimpan dalam kunci `majlis-tema-adat` pada pelayar ini dan boleh dibuang dengan butang × pada kad tema.

## Teks Pengacara

`pengacara.html` memaparkan kelima-lima fail skrip secara berasingan sebagai tab **Fail 1–5**, dengan hero dan kad bahagian yang sama bahasa visualnya dengan halaman dokumentasi serta check-list. Lima ciri bacaan podium:

- **Fokus `Semua | MC1 | MC2`** — blok pengacara lain dimalapkan atau dilipat sebagai satu baris ringkas.
- **`Malap | Lipat`** — gaya untuk blok tak terlibat; peralihan dan isyarat serahan kekal penuh.
- **`Clear Mode`** — memulihkan semua kandungan tanpa menukar zum, tanda semak atau kedudukan tatal.
- **Zum `− % + Reset`** — pendaraban ×1.1 / ÷1.1, tanpa had atas buatan, kekal selepas muat semula.
- **Senarai semak E1 (67 item) dan F3 (16 item)** — kemajuan, simpanan setempat dan set semula dengan pengesahan.

Teks daripada lima fail `.md` tidak diubah. Jalankan `python scripts/bina-pengacara.py` selepas mengemas kini mana-mana fail skrip untuk menjana semula `data/pengacara.json`; parser akan gagal jika kiraan integriti berubah.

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
- `data/dokumen.json` - metadata dokumentasi, pautan muat turun dan 2 nota semakan terbuka.
- `data/fx.json` — tetapan gerakan, navigasi dan UI (ripple, tilt, sidebar, label).
- `data/pengacara.json` — hasil parse lima fail skrip pengacara; dibaca oleh `pengacara.html`.
- `Skrip-Pengacara-Majlis-1.md` … `-5.md` — sumber kanonik teks pengacara (draf asas yang boleh dikemas kini dari semasa ke semasa).
- `js/render.js` — pendaftar jenis slaid.
- `js/tema.js` — enjin tema kongsi: 9 tema terbina, tema adat tanpa had, pemasangan awal sebelum CSS.
- `css/tema-warna.css` - token warna 9 tema untuk halaman yang tidak memuatkan `css/style.css` (contohnya `Pembantu_AI_Majlis.html`).
- `js/main.js` — memuatkan data dan menyambungkan nav, sidebar, tetapan, paparan bersih dan dialog dokumentasi.
- `serve.py` — pelayan setempat 127.0.0.1 untuk Tanya Majlis: API status, chat, audit, semakan, data dan `npm run semak`.
- `tanya.html`, `css/tanya.css`, `js/tanya.js` — chat data, jejak alat, petikan sumber dan rail audit deterministik.
- `start.bat` — pembuka Tanya Majlis untuk Windows.
- `js/sidebar.js` — menu 01–07, carian slaid dan panel skrip pengacara.
- `js/pengacara.js` — enjin halaman Teks Pengacara: tab fail, lompat segmen, fokus MC1/MC2, Malap/Lipat, Clear Mode, zum tanpa had dan senarai semak.
- `css/pengacara.css` — rupa podium untuk halaman Teks Pengacara, termasuk cetakan.
- `scripts/bina-pengacara.py` — parser lima fail skrip menjadi `data/pengacara.json` dengan semakan SHA-256 dan kiraan integriti.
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

## Tanya Majlis (chat data setempat)

`tanya.html` ialah pembantu data untuk bertanya tentang fakta majlis, aturcara, skrip pengacara, penerima anugerah dan isu yang belum selesai. Ia membaca data sebenar melalui alat baca sahaja dan memaparkan jejak alat, sumber serta audit deterministik di panel sebelah. Tiada data diubah.

Halaman ini memerlukan `serve.py`. `npm run serve` hanya menghidang fail statik; API chat dan audit tidak akan berfungsi melalui pelayan itu.

```bash
python serve.py
# atau
npm run tanya
```

Di Windows, `start.bat` boleh digunakan. Pelayan hanya mendengar pada `127.0.0.1:4174` dan membuka `tanya.html` secara automatik.

- **Kunci API kekal di pelayan.** `.env` tidak dihantar ke pelayar dan tidak di-commit.
- **Tanpa kunci API**, chat memaparkan status "Kunci API belum diisi"; audit data dan `npm run semak` tetap berfungsi.
- **Konfigurasi AI** dalam `.env`: `AI_PROVIDER=nvidia`, `NVIDIA_API_KEY`, `NVIDIA_BASE_URL` dan `NVIDIA_MODEL`. Alternatif `deepseek`, `openrouter` atau `custom` (termasuk Ollama setempat) ada dalam `.env.example`.
- **API**: `/api/status`, `/api/chat`, `/api/audit`, `/api/semakan`, `/api/data`, `/api/semak`.
- **GitHub Pages**: halaman statik kekal berfungsi, tetapi `tanya.html` memerlukan backend setempat sehingga API dihoskan secara berasingan.

Uji pada `http://localhost:4174/tanya.html`.

## Jalankan setempat

```bash
npm run serve      # laman statik sahaja
# atau
python serve.py    # Tanya Majlis + API data
# atau
python -m http.server 4173
```

Buka `http://localhost:4173` untuk laman statik, atau `http://localhost:4174/tanya.html` untuk Tanya Majlis (jangan buka `index.html` terus kerana `fetch` JSON memerlukan pelayan).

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

## Nota sumber dan keputusan pengesahan

Keputusan yang telah disahkan dan nota yang masih terbuka:

- Perasmi rasmi: **Tuan Kamarul Ariffin Abdul Samad** (disahkan Selasa 1/12/2026).
- Ejaan rasmi institusi: **As-Syariff** (dua F), disahkan Selasa 1/12/2026.
- Pengawas hanya dilantik mulai Tahun 3; **1 & 2 Mumtaz tiada pengawas** (dasar sekolah).
- Sumber hanya menyatakan waktu mula **2.30 petang**; tiada masa bagi setiap item aturcara.
- Tajuk majlis dalam petikan ucapan masih berbeza daripada tajuk rasmi dan perlu keputusan penyelaras.

Jangan “betulkan” perkara ini secara senyap; sahkan dengan penyelaras majlis terlebih dahulu.
