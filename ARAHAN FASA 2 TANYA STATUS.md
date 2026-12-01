# ARAHAN FASA 2: Tutup 2 nota semakan & tulis semula SEMUA status dalam tanya.html

Tampal dalam OpenCode TUI (DeepSeek) dari akar projek `PENGURUSAN MAJLIS`. Peraturan Fasa 1 masih terpakai: **PDF `APRESIASI EDISI 20266.pdf` ialah satu-satunya sumber fakta**, sandaran dahulu (`git commit`), jangan ubah logik pemeriksa untuk memaksa lulus, jangan push ke GitHub sehingga saya sahkan.

## Keadaan semasa
Fasa 1 hampir selesai. Tinggal dua nota semakan dokumen dan `tanya.html` belum menulis semula status.

| Bil. | Slide | Isu | Keputusan (muktamad, mengikut PDF) |
|---|---|---|---|
| 1 | 5 | Aturcara rasmi hanya menyatakan waktu mula 2.30 petang; tiada anggaran masa setiap item, manakala skrip pengacara menggunakan masa cadangan. | **Dikekalkan.** Aturcara tidak diberi masa rekaan. Masa dalam skrip kekal berlabel `CADANGAN`; pengesahan oleh penyelaras/pengurus pentas pada hari majlis. |
| 2 | 2, 3 | Tajuk majlis dalam petikan ucapan Ketua Guru dan wakil murid berbeza daripada tajuk rasmi. | **Tidak diseragamkan.** Petikan ucapan ialah teks asal dalam PDF. Tajuk rasmi (kulit, muka 1) digunakan pada muka depan dan skrip pembuka. Selesai. |

Tarikh keputusan: 2026-12-01.

## TUGAS A: Tutup dua nota
1. Cari sumbernya: `grep -rn "Aturcara rasmi hanya menyatakan waktu mula" .` dan `grep -rn "Tajuk majlis dalam petikan ucapan" .` (kemungkinan `data/pengesahan.json`, `js/pengesahan.js`, `js/tanya.js` atau `scripts/semak-data.mjs`).
2. Tambah pada setiap nota medan **Keputusan** dan **Tarikh keputusan** dengan teks dalam jadual di atas. Kekalkan teks Isu asal.
3. Status akhir: nota 2 → **Selesai (dikekalkan mengikut PDF)**. Nota 1 → **Dikekalkan, menunggu pengesahan penyelaras** (kekal kelihatan; ia belum disahkan secara sebenar).
4. Jangan ubah teks ucapan dalam skrip atau slaid. Jangan tambah masa pada aturcara.

## TUGAS B: Tulis semula SEMUA status dalam tanya.html (keutamaan tertinggi)
1. **Kenal pasti punca status.** Cari sama ada status dikira secara langsung daripada data atau disimpan/ditulis keras. Pulihkan supaya semuanya dikira daripada data semasa pada masa paparan. Jangan taip nombor ringkasan dengan tangan.
2. **Tulis semula setiap item** supaya menunjukkan: status semasa, status **sebelum** (daripada audit awal: 1 Gagal, 4 Amaran, 2 Makluman, 13 Lulus), lencana **"Dibetulkan"** jika berubah, **Bukti** sebenar (nilai selepas pembetulan), **Tindakan** yang tinggal dan **Sumber**.
3. **Betulkan kecacatan paparan:**
   - bullet kosong pada "Nota semakan dokumen", "Tajuk majlis dalam petikan ucapan" dan semua item Lulus. Setiap item mesti memaparkan bukti sebenar.
   - ayat bukti berulang dua kali pada "Masa setiap item". Paparkan sekali sahaja.
   - jadual "Bil. / Slide / Isu / Tindakan" mesti ada lajur **Keputusan**.
4. **Status jujur.** Hanya yang benar-benar selesai boleh Lulus. `[PENYAMPAI: SAHKAN]`, nama Pengerusi Majlis dan masa cadangan kekal **Amaran** selagi belum disahkan. Jika saya sudah isi nama-nama itu dalam data, kiraan akan jadi Lulus dengan sendirinya; jangan paksa.
5. **Bahagian "Status kemaskini"** di atas halaman: masa kemaskini terakhir (dari masa semasa), sumber (`APRESIASI EDISI 20266.pdf, 42 m/s`), ringkasan sebelum → selepas, senarai **Telah dibetulkan** dan **Menunggu pengesahan**. Butang **Muat semula** mesti mengira semula semuanya.
6. Kad ringkasan dan setiap penapis (Semua/Gagal/Amaran/Makluman/Lulus) mesti sama dengan bilangan item sebenar.

## TUGAS C: Bina semula dan sahkan
```
python scripts/bina-pengacara.py
python scripts/halaman_bina.py
python scripts/checklist_bina.py
python scripts/bina-dokumen.py
node scripts/semak-data.mjs
node scripts/rehearsal.mjs
python serve.py
```
Kemudian sahkan `tanya.html` secara automatik dengan Playwright (sudah ada dalam `node_modules`). Tulis skrip sementara `_semak-tanya.mjs` yang membuka `http://localhost:8000/tanya.html`, mencetak: bilangan pada kad ringkasan, bilangan item bagi setiap penapis, status setiap item, dan memastikan tiada item tanpa bukti, tiada bullet kosong dan tiada ayat bukti berulang. Jika ada ketakpadanan, betulkan, ulang. Padam `_semak-tanya.mjs` selepas selesai.

## LAPORAN AKHIR (format wajib)
1. Jadual setiap item: tajuk → status sebelum → status selepas → fail/baris diubah.
2. Bilangan akhir: Gagal / Amaran / Makluman / Selesai / Lulus, dan bukti bahawa sama dengan paparan `tanya.html`.
3. Punca asal "status belum ditulis semula" dan bagaimana ia dibaiki.
4. Senarai yang masih menunggu penganjur (Pengerusi Majlis, penyampai hadiah, masa cadangan).
5. Arahan push yang sesuai (jangan jalankan).