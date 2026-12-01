# ARAHAN EJEN: Selesaikan semua isu audit Majlis (tanya.html)

Tampal keseluruhan fail ini sebagai mesej pertama dalam OpenCode TUI (model DeepSeek), dari folder akar projek yang mengandungi `tanya.html`, `data/` dan fail `Skrip-Pengacara-Majlis-*.md`.

---

## 0. PERATURAN UTAMA (WAJIB)

1. **Satu-satunya sumber kebenaran ialah PDF `APRESIASI_EDISI_20266.pdf`** (buku program 42 mukasurat, rujukan final pentadbir sekolah). Letakkan PDF dalam folder projek atau beritahu saya laluannya. Jangan rujuk laman web, fail lama, ingatan anda atau tekaan.
2. Jika PDF tidak boleh dibaca, gunakan blok **"Fakta Rujukan"** di bahagian 3 sebagai ganti. Jika fakta tiada di PDF **dan** tiada dalam blok itu, **jangan reka**. Biarkan placeholder dan masukkan dalam laporan.
3. **Sandaran dahulu.** Sebelum mengubah apa-apa: `git init` jika belum ada, `git add -A && git commit -m "sandaran sebelum pembetulan audit"`. Jika tiada git, salin `data/` dan semua `Skrip-Pengacara-Majlis-*.md` ke `_sandaran_audit/`.
4. Ubah hanya fail yang perlu. Jangan padam data, jangan ubah reka bentuk, jangan ubah logik pemeriksaan dalam `tanya.html` supaya "lulus" dengan helah. Betulkan **data**, bukan pemeriksa.
5. Kerja secara berperingkat: **(a)** baca semua fail berkaitan dan tunjuk pelan ringkas, **(b)** laksana, **(c)** jalankan semula audit, **(d)** beri laporan akhir (bahagian 6).

---

## 1. FAIL YANG TERLIBAT

- `tanya.html` (halaman audit; baca untuk faham setiap pemeriksaan, jangan ubah logiknya)
- `data/slides.json` (deck HTML 28 slaid, 4 sesi; id seperti `maklumat`, `muka-depan`, `aturcara-1`, `aturcara-2`)
- `data/pengacara.json` (skrip MC; id seperti `fail-1/item-1`, `fail-5/nota-data`)
- `Skrip-Pengacara-Majlis-1.md` hingga `Skrip-Pengacara-Majlis-4.md`
- Sebarang manifest/hash SHA-256 untuk fail skrip (cari dengan `grep -ri sha256`). Pemeriksaan "Integriti fail skrip (SHA-256)" sedang **Lulus**. Jika anda ubah fail `.md`, **kemas kini hash/manifest** supaya ia kekal Lulus.

---

## 2. SENARAI ISU & TINDAKAN

### Isu 1 (GAGAL): Tarikh, masa, tempat dan institusi
Audit: `Tarikh: 'Rabu 2/12/2026' ≠ '2 Disember 2026'; Masa: '2:30 PM' ≠ '2.30 petang'`.
Tindakan dalam `data/slides.json#maklumat` dan `#muka-depan` (dan mana-mana tempat lain yang memaparkan nilai sama):
- Tarikh → `Rabu, 2 Disember 2026` (PDF muka 1: "02 Disember 2026"; 2 Dis 2026 ialah hari Rabu)
- Masa → `2.30 petang`
- Tempat → `Dewan Imtiyaz`
- Institusi → kekalkan `KAFA Integrasi As-Syariff` (ejaan rasmi; pemeriksaan ejaan sedang Lulus)
Cari semua kejadian format lama dengan `grep -rn "2/12/2026\|2:30 PM" .` dan seragamkan.

### Isu 2 (AMARAN): Peta nombor slaid dalam skrip
Nombor slaid dalam skrip (2, 8–18, 19–33, 34–38, 39–41, 42) ialah **nombor mukasurat PDF 42 muka**, bukan deck HTML 28 slaid. Ia **bukan kesilapan data**.
Tindakan:
- Dalam setiap rujukan nombor slaid pada skrip dan `pengacara.json`, jadikan labelnya jelas: `Muka PDF buku program (42 m/s)`.
- Tambah jadual pemetaan "Muka PDF → Slaid HTML (28)" dalam `pengacara.json` (nota data) dan dalam nota di hujung skrip 1, dengan menyemak `slides.json`. Pemetaan muka PDF (rujukan):

| Muka PDF | Kandungan |
|---|---|
| 1 | Kulit |
| 2 | Kata aluan Ketua Guru |
| 3 | Kata aluan Ketua Murid |
| 4 | Barisan pentadbir & guru |
| 5 | Aturcara majlis |
| 6 / 7 | Jawatankuasa induk / pelaksana |
| 8–12 | Anugerah Khidmat Bakti: Pengawas |
| 13–15 | Ketua Kelas & Penolong |
| 16–18 | Ketua Kebersihan & Penolong |
| 19–22 | Cemerlang Inspirasi Akademik |
| 23–24 | Dedikasi Kehadiran Terbaik |
| 25–26 | Inspirasi PBD Terbaik |
| 27–28 | Cemerlang UPKK 2025 |
| 29–31 | PSRA 2026 (Mumtaz, Jayyid Jiddan) |
| 32–33 | Bintang Kokurikulum |
| 34–38 | Anugerah Khas & Tokoh (4 tokoh) |
| 39–41 | Graduasi Tahun 6 (pembuka, lelaki, perempuan) |
| 42 | Sekalung Penghargaan |

Untuk lajur "Slaid HTML", isi daripada `slides.json` sahaja. Jika pemadanan tidak jelas, tulis `SAHKAN` dan masukkan dalam laporan; jangan teka.

### Isu 3 (AMARAN): Placeholder dalam skrip (75, 25 jenis)
Dasar: **hanya gantikan apa yang PDF sahkan.**
- `[SAHKAN URUTAN LAGU]` (4 kejadian) → **selesaikan.** Urutan mengikut PDF muka 5: Selawat Nabi → Asmaulhusna → Lagu Negeri Selangor → Negaraku. Buang placeholder dan tulis urutan ini.
- `[PENYAMPAI: SAHKAN]` (26) → **jangan ubah.** PDF tidak menamakan penyampai hadiah.
- Nama Pengerusi Majlis (placeholder dalam skrip) → **jangan ubah.** PDF tidak menamakan Pengerusi Majlis. Ini bukan Pengerusi JPS.
- `[CADANGAN]` (7) → kekalkan. PDF hanya beri waktu mula 2.30 petang; tiada durasi per item.
- `[ARAHAN PENTAS: ...]` → kekalkan sebagai arahan pentas. Pastikan ia ditanda jelas sebagai **tidak dibaca lantang** (contoh format ringkas konsisten seperti `⟦ARAHAN PENTAS: ...⟧` hanya jika tidak merosakkan pemeriksaan placeholder; jika ragu, jangan ubah format).
- `[SAHKAN]` (4) dan jenis lain → semak setiap satu dalam konteks; selesaikan hanya jika jawapannya ada di PDF atau blok Fakta Rujukan, selainnya senaraikan dalam laporan.
Selepas ini bilangan placeholder sepatutnya berkurang tepat sebanyak yang diselesaikan; laporkan bilangan sebelum/selepas mengikut jenis.

### Isu 4 (AMARAN): Pengerusi Majlis tidak dinamakan
Biarkan placeholder. Ia perlu dijawab oleh penganjur (tugas telah ditambah dalam sistem). Pastikan placeholder ditanda jelas dan tidak dibaca literal.

### Isu 5 (AMARAN): Masa setiap item
Kekalkan label CADANGAN. Jangan buang. Pastikan waktu mula sahaja yang tidak berlabel (2.30 petang).

### Isu 6 (MAKLUMAN): Nota semakan dokumen / tajuk majlis dalam petikan ucapan
Ini makluman, bukan kegagalan. **Jangan seragamkan petikan ucapan**, kerana ia teks asal penulis. PDF menulis tajuk secara berbeza:
- Kulit: "Majlis Anugerah Kecemerlangan & Graduasi Tahun 2026"
- Ucapan Ketua Guru: "Majlis Graduasi & Apresiasi Kecemerlangan KAFA Integrasi As-Syarif Tahun 2026"
- Ucapan Ketua Murid: "Majlis Apresiasi Kecemerlangan & Graduasi Tahun 6 KAFA Integrasi As-Syarif Tahun 2026"
Hanya pastikan tajuk rasmi (paparan/skrip pembuka) memakai versi kulit. Catat variasi dalam laporan.

### Isu 7: Semakan tambahan yang ditemui daripada PDF (LAPOR, JANGAN UBAH SENYAP)
Semak sama ada data kita membawa variasi ini. Jika ya, seragamkan mengikut peraturan dan **laporkan setiap perubahan**:
- Ucapan Ketua Murid (muka 3) ada dalam buku tetapi **tiada** dalam aturcara 18 langkah (muka 5). **Jangan tambah langkah.** Aturcara kekal 18 langkah. Laporkan sahaja.
- Staf: gunakan ejaan muka 4 (Barisan Pentadbir & Guru): `Muhammad Taqiyuddin bin Aminuddin`, `Muhammad Aiman bin Mohamad Rafee`. Muka 6–7 mengeja `Muhamad` dan `Muhamad Rafee` (variasi dalam PDF). Laporkan jika data berbeza.
- `Shahril` (aturcara muka 5, bacaan ayat suci) berbanding `Sharil`/`Sharill` (muka 18, 31, 40). Untuk senarai nama murid guna ejaan senarai graduan muka 40 (`Muhammad Sharill bin Saparang`). Untuk baris aturcara kekalkan seperti dicetak muka 5 (`Adik Shahril Saparang`). **Laporkan** sebagai variasi untuk keputusan penganjur.
- `Fakhrulraz` (muka 24, terpotong) → gunakan `Fakhrulrazi` (muka 14, 20).
- `MUHAMMMAD` tiga M (muka 17) → `Muhammad`. Laporkan sebagai pembetulan typo.
- Muka 12 (6 Imtiyaz) memaparkan 9 murid, tetapi Zulhakimi bin Zulfikri, Muhammad Sharill bin Saparang, Raja Nur Zahira binti Raja Zahiruddin dan Nur Azizah Humayraa binti Azizul turut tertera sebagai murid 6 Imtiyaz di muka lain. **Jangan ubah data**; laporkan.
- Kekalkan semua yang kini **Lulus** (22 graduan: 11 lelaki + 11 perempuan; 18 langkah aturcara; 4 kategori Tokoh; nama MC1/MC2; nama perasmi; Pengawas Tahun 1 & 2 tiada; senarai Mumtaz PSRA dan Jayyid Jiddan PSRA; struktur 28 slaid 4 sesi; ejaan As-Syariff; varian nama/sisa templat). Selepas setiap perubahan, pastikan tiada yang jatuh daripada Lulus.

### Isu 8 (KEUTAMAAN TERTINGGI): Semua status dalam `tanya.html` mesti dikemas kini sepenuhnya
Selepas semua pembetulan data, halaman `tanya.html` mesti memaparkan keadaan **terkini dan benar**. Ini syarat penerimaan utama.

Tindakan:
1. **Cari punca status.** Semak sama ada `tanya.html` mengira status daripada data secara langsung (pemeriksaan deterministik) atau membaca keputusan tersimpan (JSON/cache/teks keras). Jika ada keputusan tersimpan, **jana semula** daripada data baharu. Jangan edit nombor ringkasan dengan tangan.
2. **Kemas kini semua bahagian** yang memaparkan status:
   - Kad ringkasan atas (Gagal / Amaran / Makluman / Lulus) dan penapis (Semua / Gagal / Amaran / Makluman / Lulus) mesti padan dengan bilangan sebenar setiap item.
   - Setiap item: tajuk, status, mesej, **Bukti**, **Tindakan**, **Sumber**.
   - Bukti, Tindakan dan Sumber mesti diselaraskan dengan data baharu. Contoh: tarikh/masa dalam Bukti item "Tarikh, masa, tempat dan institusi" mesti menunjukkan nilai selepas pembetulan.
3. **Status mesti jujur.** Jika isu selesai → Lulus. Isu yang masih menunggu keputusan penganjur kekal **Amaran**, contohnya nama Pengerusi Majlis, `[PENYAMPAI: SAHKAN]` dan masa cadangan. Jangan tukar kepada Lulus untuk nampak bersih. Tulis dalam Tindakan apa yang masih diperlukan dan siapa yang perlu menjawab.
4. **Betulkan kecacatan paparan yang dilihat dalam audit semasa:**
   - Bullet kosong di bawah "Nota semakan dokumen", "Tajuk majlis dalam petikan ucapan" dan semua item Lulus (Bukti tidak dipaparkan). Semua item mesti memaparkan bukti sebenar.
   - Ayat Bukti berulang dua kali pada item "Masa setiap item" ("Masa mula: 2:30 PM. Sumber tidak menyatakan anggaran masa bagi setiap item." muncul dua kali). Paparkan sekali sahaja.
   - Bilangan placeholder (75 / 25 jenis) mesti dikira semula selepas pembetulan.
5. **Tambah bahagian "Status kemaskini"** di bahagian atas `tanya.html`:
   - Tarikh dan masa kemaskini terakhir (diambil daripada masa semasa, bukan ditulis keras).
   - Sumber rujukan: `APRESIASI_EDISI_20266.pdf (buku program 42 m/s)`.
   - Ringkasan sebelum → selepas (1 Gagal, 4 Amaran, 2 Makluman, 13 Lulus → nilai baharu).
   - Senarai ringkas "Telah dibetulkan" dan "Menunggu pengesahan penganjur".
   - Butang "Muat semula" mesti mengira semula daripada fail data semasa dan mengemas kini semua nilai di atas.
6. **Sahkan secara praktikal.** Buka/muat semula `tanya.html`, bandingkan bilangan pada kad ringkasan dengan bilangan item di setiap penapis, dan semak bahawa tiada item Lulus tanpa bukti. Jangan ubah logik pemeriksa untuk memaksa lulus.

---

## 3. FAKTA RUJUKAN (daripada PDF; guna jika PDF tidak boleh dibaca)

- **Majlis:** Majlis Anugerah Kecemerlangan & Graduasi Tahun 2026, KAFA Integrasi As-Syariff
- **Tarikh/masa/tempat:** Rabu, 2 Disember 2026 · 2.30 petang · Dewan Imtiyaz
- **Dirasmikan oleh:** Tuan Kamarul Ariffin Abdul Samad
- **Ketua Guru:** Ustazah Mufidah binti Masroni
- **Pengerusi JPS:** En. Shahrulrazi bin Hj. Omar (Penasihat AJK induk)
- **AJK induk:** Penasihat En. Shahrulrazi bin Hj Omar · Timb. Penasihat En. Mohd Muslim bin Ab Hadi · Setiausaha Ustaz Tholhah bin Agung Biyadi · Bendahari Ustazah Mufidah binti Masroni · Penyelaras Program Ustazah Siti Hasma binti Sahrudin
- **Juruacara:** Us. Muhammad Taqiyuddin bin Aminuddin; Us. Muhammad Aiman bin Mohamad Rafee. **Bacaan doa:** Us. Muhammad Aiman. **Jurugambar:** Us. Muhammad Taqiyuddin.
- **Aturcara 18 langkah (muka 5), mengikut urutan:**
  1. Ketibaan Tetamu Jemputan Khas
  2. Majlis Bermula
  3. Alunan Selawat Nabi
  4. Alunan Asmaulhusna
  5. Nyanyian Lagu Negeri Selangor
  6. Nyanyian Lagu Negaraku
  7. Ucapan Aluan Pengerusi Majlis & Bacaan Doa
  8. Bacaan Ayat Suci Al-Quran (Adik Shahril Saparang)
  9. Ucapan Ketua Guru
  10. Ucapan Pengerusi JPS
  11. Ucapan Perasmian
  12. Tayangan Video
  13. Penyampaian Hadiah Anugerah Khidmat Bakti (Pengawas; Ketua Kelas & Penolong; Ketua Kebersihan & Penolong)
  14. Penyampaian Hadiah Anugerah Inspirasi Kecemerlangan (Cemerlang No.1–3; Dedikasi Kehadiran Terbaik; Kecemerlangan PBD Terbaik; Cemerlang 9A/8A/7A UPKK 2025; Mumtaz PSRA 2026; Jayyid Jiddan PSRA 2026; Bintang Kokurikulum 2026)
  15. Persembahan Murid
  16. Anugerah Khas Tokoh (Akademik, Kokurikulum, Kepimpinan, Sahsiah)
  17. Penyampaian Sijil Graduasi Tahun 6
  18. Jamuan & Bersurai
- **Tokoh:** Akademik Muhammad Thaqif Soleh bin Muhammad Hafizi · Kokurikulum Muhammad Thaqif Soleh bin Muhammad Hafizi (wakil Selangor ke peringkat MIISRA Kebangsaan) · Kepimpinan Ariqa Fatina binti Muhd Sabri · Sahsiah Muhammad Adam Hakimie bin Muhd Saifulnazri
- **Graduan:** 22 (11 lelaki, 11 perempuan; muka 40 dan 41)
- **Tiada** maklumat dalam PDF tentang: Pengerusi Majlis, penyampai hadiah, durasi setiap item.

---

## 4. LANGKAH KERJA

1. Baca `tanya.html` (fahami pemeriksaan) dan semua fail dalam bahagian 1.
2. Tunjuk pelan ringkas perubahan per fail dan tunggu saya tekan Enter/setuju jika OpenCode meminta kebenaran.
3. Laksanakan Isu 1 → 3 → 2 → 7 (mengikut kesan paling besar dahulu), kemudian **Isu 8 (status dalam tanya.html)** sebagai langkah wajib terakhir.
4. Jika fail skrip `.md` berubah, kemas kini hash SHA-256 / manifest.
5. Muat semula `tanya.html` dalam pelayar atau jalankan pemeriksa jika ada skrip CLI. Pastikan **semua status, bukti dan ringkasan dalam tanya.html sudah dikemas kini sepenuhnya** (Isu 8). Bandingkan ringkasan **sebelum** (1 Gagal, 4 Amaran, 2 Makluman, 13 Lulus) dengan **selepas**.
6. `git diff --stat` dan commit: `git commit -am "pembetulan audit majlis mengikut PDF"`.

## 5. LARANGAN

- Jangan reka nama Pengerusi Majlis atau penyampai.
- Jangan padam placeholder yang PDF tidak jawab.
- Jangan ubah logik pemeriksa atau turunkan tahap pemeriksaan.
- Jangan ubah petikan ucapan asal (Ketua Guru, Ketua Murid).
- Jangan tambah langkah dalam aturcara 18 langkah.
- Jangan guna sumber di luar PDF.
- Jangan edit nombor ringkasan atau status dalam `tanya.html` dengan tangan jika ia boleh dikira daripada data.
- Jangan tandakan item Lulus jika isunya masih menunggu penganjur.

## 6. LAPORAN AKHIR (format wajib)

1. Jadual: isu → status (selesai / sebahagian / perlu keputusan penganjur) → fail dan baris yang diubah.
2. Bilangan placeholder sebelum/selepas mengikut jenis.
3. Ringkasan audit sebelum/selepas, disahkan sama dengan apa yang dipaparkan dalam `tanya.html` (kad ringkasan, penapis, bukti setiap item, bahagian "Status kemaskini").
4. Senarai variasi/anomali PDF yang dilaporkan tetapi tidak diubah (Isu 7).
5. Senarai soalan terbuka untuk penganjur: **Siapa Pengerusi Majlis? Siapa penyampai bagi setiap kategori hadiah?**