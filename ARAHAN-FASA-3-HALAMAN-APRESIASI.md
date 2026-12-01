# ARAHAN FASA 3: Halaman "APRESIASI EDISI 2026" (buku digital) sebagai menu ke-5 sidebar

Tampal dalam OpenCode TUI dari akar projek `PENGURUSAN MAJLIS`. Peraturan lama terpakai: sandaran `git commit` dahulu, PDF `APRESIASI EDISI 20266.pdf` ialah satu-satunya sumber fakta majlis, jangan push ke GitHub sehingga saya sahkan, jangan guna aksara/bahasa asing dalam kod. Buat satu langkah pada satu masa dan tunjuk `git diff --stat` selepas setiap langkah.

## Keputusan
- **Guna AnyFlip yang sedia ada** (PDF sudah dimuat naik di sana), dibenamkan dalam halaman baharu melalui `<iframe>`. Tiada PDF dimuat naik ke repo.
- **Pautan AnyFlip yang betul:** `https://anyflip.com/tcxuc/movo/` (kod QR pada poster Buku Program menyahkod kepada pautan yang sama). Jangan reka atau tukar pautan lain. Jika `anyflip_url` kosong pada masa hadapan, halaman memaparkan mesej "Pautan AnyFlip belum diisi" dan tiada iframe.
- Nama fail: `apresiasi-edisi-2026.html` (tiada ruang). Tajuk paparan: **APRESIASI EDISI 2026**.
- Pautan borang kehadiran ibu bapa/penjaga (Google Form): `https://forms.gle/J6DF2k3SB154W2rG7`. Ini bukan pautan buku.

## LANGKAH 1: Kaji corak sedia ada
1. Cari bagaimana sidebar dibina: `js/sidebar.js`, `js/nav.js`, dan tempat nombor menu seperti `08 · Teks Pengacara` dan `09 · Tanya Majlis` ditulis (dalam setiap `*.html` atau dijana oleh `scripts/*.py`).
2. Senaraikan susunan menu semasa dan nombornya. Laporkan sebelum mengubah.

## LANGKAH 2: Data
Cipta `data/apresiasi.json`:
```json
{
  "tajuk": "APRESIASI EDISI 2026",
  "anyflip_url": "https://anyflip.com/tcxuc/movo/",
  "anyflip_embed_url": "https://online.anyflip.com/tcxuc/movo/mobile/index.html",
  "borang_kehadiran": "https://forms.gle/J6DF2k3SB154W2rG7",
  "maklumat": { "tarikh": "Rabu, 2 Disember 2026", "masa": "2.30 petang", "tempat": "Dewan Imtiyaz" }
}
```
Nilai `maklumat` mesti sama dengan `data/slides.json` (jangan reka nilai lain). `anyflip_url` ialah pautan rasmi buku (untuk butang "Buka di tab baharu"). `anyflip_embed_url` ialah bentuk pemain yang diterbitkan daripada pautan itu untuk iframe. **Bentuk ini belum diuji**, jadi ujilah dalam pelayar (Langkah 6). Jika ia tidak memaparkan buku atau ditolak, jangan teka kaedah lain; laporkan, dan saya akan beri kod Embed rasmi daripada AnyFlip.

## LANGKAH 3: Halaman baharu `apresiasi-edisi-2026.html`
1. Salin kerangka (header, sidebar, tema, skrip) daripada halaman sedia ada seperti `tanya.html` supaya gaya sama. Jangan cipta gaya baharu yang bercanggah.
2. Kandungan: tajuk "APRESIASI EDISI 2026", baris maklumat (tarikh, masa, tempat), bekas buku, butang **Buka di tab baharu** (sentiasa kelihatan) dan butang **Isi borang kehadiran** (`borang_kehadiran`).
3. Bekas buku: `<iframe src=anyflip_embed_url>` lebar penuh, tinggi `calc(100vh - tinggi header)` dengan `min-height: 560px`, `loading="lazy"`, `allowfullscreen`, `title="APRESIASI EDISI 2026"`. Jangan guna atribut `sandbox` (boleh merosakkan AnyFlip).
4. Dalam `js/` (fail baharu `js/apresiasi.js` atau mengikut corak sedia ada): baca `data/apresiasi.json`. **Sahkan `anyflip_url` dan `anyflip_embed_url` bermula dengan `https://anyflip.com/` atau `https://online.anyflip.com/`**; jika tidak sah atau kosong, jangan pasang iframe dan papar mesej (butang "Buka di tab baharu" kekal berfungsi jika `anyflip_url` sah). Jangan guna `innerHTML` dengan nilai daripada data; set `iframe.src` dan `a.href` secara terus.
5. Mesej sandaran jika iframe tidak dapat dimuat: teks "Tidak dapat dibuka? Gunakan butang Buka di tab baharu." sentiasa kelihatan di bawah buku.
6. Paparan telefon: tiada skrol mendatar; butang cukup besar untuk jari.

## LANGKAH 4: Pasang dalam sidebar sebagai menu KE-5
1. Masukkan entri "APRESIASI EDISI 2026" pada kedudukan ke-5 dalam senarai sidebar.
2. Nombor-nombor selepasnya (yang ditulis keras dalam setiap halaman atau dijana) mesti dikemas kini supaya berturutan. Jika nombor dijana daripada skrip, ubah sumber dan bina semula; jika ditulis keras, ubah setiap fail dan laporkan senarai fail.
3. Pastikan entri baharu muncul dan berstatus aktif pada halaman baharu, dan semua halaman lain masih menunjuk ke halaman yang betul (periksa setiap pautan menu).

## LANGKAH 5: Daftar dalam sistem
- Tambah `apresiasi-edisi-2026.html`, `js/apresiasi.js` dan `data/apresiasi.json` ke senarai fail `push.js` (jangan jalankan push).
- Jika `scripts/semak-data.mjs` menyemak senarai fail atau data, tambah semakan ringkas bahawa `data/apresiasi.json` wujud dan `anyflip_url` kosong atau sah. Jangan lemahkan semakan sedia ada.

## LANGKAH 6: Sahkan
```
python scripts/halaman_bina.py
python scripts/checklist_bina.py
node scripts/semak-data.mjs
python serve.py
```
Buka `http://localhost:8000/apresiasi-edisi-2026.html`: (a) dengan nilai sebenar, buku AnyFlip terpapar dalam iframe dan butang "Buka di tab baharu" membuka `https://anyflip.com/tcxuc/movo/`; (b) ujian sementara: kosongkan kedua-dua pautan, mesej "belum diisi" keluar tanpa ralat konsol; (c) letak pautan bukan AnyFlip, iframe ditolak; (d) pulihkan nilai sebenar. Semak paparan lebar telefon (390 px).

## LAPORAN
Jadual: langkah → fail diubah → hasil. Senarai nombor menu sebelum dan selepas. Nyatakan secara jelas sama ada iframe `anyflip_embed_url` memaparkan buku dalam ujian pelayar, atau perlu diganti dengan kod Embed rasmi AnyFlip.
