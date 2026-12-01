# -*- coding: utf-8 -*-
"""Bina halaman check-list penuh berkonsep slaid daripada data/slides.json."""
from halaman_bina import esc, head_html, tarikh_ms, tema_row, top_html


def item_html(key, label, small=''):
    sid = f'ck-{key}'
    return (
        f'<div class="check" data-k="{key}">'
        f'<input class="ck" type="checkbox" id="{sid}" data-k="{key}" aria-labelledby="tx-{key}">'
        f'<label class="mark" for="{sid}" aria-hidden="true"></label>'
        f'<div class="check-txt" id="tx-{key}">'
        f'<b data-edit data-f="label" data-ph="Item semakan">{esc(label)}</b>'
        f'<small data-edit data-f="small" data-ph="Nota (pilihan)">{esc(small)}</small>'
        f'</div>'
        f'<button class="check-del" type="button" data-del="{key}" aria-label="Buang item ini" title="Buang item">×</button>'
        f'</div>'
    )


def blok_html(no, title, description, items):
    checks = ''.join(item_html(f'{no}-{i}', label, small) for i, (label, small) in enumerate(items, 1))
    return f'''<section class="blok" data-sec="{no}">
  <div class="blok-h">
    <span class="secno">{no}</span>
    <div class="blok-t"><h2>{esc(title)}</h2><p>{esc(description)}</p></div>
    <span class="sec-count" data-sec-count="{no}">0/{len(items)}</span>
  </div>
  <div class="check-grid">{checks}</div>
  <div class="blok-add"><button class="btn sm" type="button" data-add="{no}">+ Tambah item</button></div>
</section>'''


def bina_senarai(slides_db):
    slides = {s['id']: s for s in slides_db['slides']}
    sections = []

    # 01 — Persiapan
    prep = [
        ('Tarikh, masa dan tempat disahkan: Rabu, 2 Disember 2026, 2.30 petang, Dewan Imtiyaz.', ''),
        ('Nama perasmi disahkan: Tuan Kamarul Ariffin Abdul Samad.', ''),
    ]
    for unit, names in slides['jawatankuasa-pelaksana']['rows']:
        prep.append((f'{unit} siap', '; '.join(names) if isinstance(names, list) else names))
    prep += [
        ('Senarai 22 graduan disahkan (11 lelaki, 11 perempuan).', ''),
        ('Senarai penerima semua anugerah disahkan.', ''),
        ('Teks ucapan Ketua Guru dan wakil murid disediakan.', ''),
        ('Laman slaid dibuka dan diuji pada peranti majlis.', 'Projektor, mikrofon dan tayangan video.'),
        ('Buku program, banner, hadiah, sijil dan jubah disediakan.', ''),
        ('Pentas, dewan, meja pendaftaran dan jamuan disediakan.', ''),
    ]
    sections.append(('01', 'Persiapan sebelum majlis', 'Semak semua unit dan bahan sebelum 2.30 petang.', prep))

    # 02 — Aturcara
    atur = [
        (f'{x["no"]}. {x["text"]}', x.get('who', ''))
        for x in slides['aturcara-1']['items'] + slides['aturcara-2']['items']
    ]
    sections.append(('02', 'Aturcara majlis · 18 langkah', 'Tandakan selepas setiap langkah selesai.', atur))

    # 03 — Anugerah
    awards = []
    for group in slides['pengawas-3-4']['groups'] + slides['pengawas-5-6']['groups']:
        for name in group['items']:
            awards.append((name, f'Pengawas · {group["h"]}'))
    for row in slides['ketua-kelas']['rows']:
        awards.append((row[1], f'Ketua Kelas · {row[0]}'))
        awards.append((row[2], f'Penolong Ketua Kelas · {row[0]}'))
    for row in slides['ketua-kebersihan']['rows']:
        awards.append((row[1], f'Ketua Kebersihan · {row[0]}'))
        awards.append((row[2], f'Penolong Ketua Kebersihan · {row[0]}'))
    for row in slides['akademik-1-3']['rows'] + slides['akademik-4-6']['rows']:
        for i, label in enumerate(('No. 1', 'No. 2', 'No. 3'), 1):
            awards.append((row[i], f'Cemerlang Akademik {label} · {row[0]}'))
    for row in slides['kehadiran']['rows']:
        awards.append((row[1], f'Kehadiran Terbaik · {row[0]}'))
    for row in slides['pbd']['rows']:
        awards.append((row[1], f'PBD Terbaik · {row[0]}'))
    for row in slides['upkk']['rows']:
        names = row[1] if isinstance(row[1], list) else [row[1]]
        for name in names:
            awards.append((name, f'UPKK 2025 · {row[0]}'))
    for group in slides['psra']['groups']:
        for name in group['items']:
            awards.append((name, group['h']))
    for row in slides['kokurikulum']['rows']:
        awards.append((row[0], f'Bintang Kokurikulum · {row[1]} ({row[2]})'))
    for row in slides['tokoh-penerima']['rows']:
        awards.append((row[1], row[0]))
    sections.append(('03', 'Senarai penerima anugerah', 'Semak hadiah, sijil dan nama penerima.', awards))

    # 04 — Graduan
    grads = [(name, 'Graduan lelaki') for name in slides['graduan-lelaki']['items']]
    grads += [(name, 'Graduan perempuan') for name in slides['graduan-perempuan']['items']]
    sections.append(('04', 'Graduan Tahun 6 · 22 murid', 'Semak jubah, sijil dan panggilan nama.', grads))

    # 05 — Selepas majlis
    post = [
        ('Jamuan dan bersurai (aturcara 18).', ''),
        ('Dewan, pentas dan peralatan dikemas.', ''),
        ('Gambar rasmi disimpan.', 'Jurugambar: Ustaz Muhammad Taqiyuddin bin Aminuddin.'),
        ('Dokumentasi dan nota semakan dikemas kini.', ''),
        ('Sebarang pembetulan data disahkan dengan pihak sekolah.', ''),
    ]
    sections.append(('05', 'Selepas majlis', 'Tutup majlis dengan kemas dan dokumentasi lengkap.', post))

    return sections


def build_checklist(slides_db, dok):
    sections = bina_senarai(slides_db)
    total = sum(len(items) for _, _, _, items in sections)
    body = ''.join(blok_html(no, title, desc, items) for no, title, desc, items in sections)
    tarikh = tarikh_ms()

    bulan = len(slides_db['sessions'])

    return f'''<!doctype html>
<html lang="ms" data-theme="nilam">
<head>
{head_html('Check-list penuh · ' + dok['tajuk'], 'Senarai semak penuh Majlis Anugerah Kecemerlangan & Graduasi Tahun 2026, KAFA Integrasi As-Syariff.')}
</head>
<body data-halaman="checklist">
<div class="bg" aria-hidden="true"></div>
<div class="shell">
{top_html('checklist')}
<section class="hero">
  <p class="kicker">Check-list penuh · 05</p>
  <h1>Check-list <em>Majlis Anugerah</em><br>Kecemerlangan &amp; Graduasi 2026</h1>
  <p class="lead">Tandakan item yang selesai. Bulatan putus-putus bertukar menjadi tick emas. Sunting teks, tambah item atau buang item, kemudian cetak halaman ini.</p>
  <div class="facts">
    <div class="fact"><small>Tarikh</small><b>Rabu, 2 Disember 2026</b></div>
    <div class="fact"><small>Masa</small><b>2.30 petang</b></div>
    <div class="fact"><small>Tempat</small><b>Dewan Imtiyaz</b></div>
    <div class="fact"><small>Graduan</small><b>22 murid</b></div>
    <div class="fact"><small>Item semakan</small><b>{total} item</b></div>
  </div>
  <div class="progress-card">
    <div class="pmeta"><span>Kemajuan keseluruhan</span><b data-count>0 / {total}</b></div>
    <div class="pbar" data-bar role="progressbar" aria-valuemin="0" aria-valuemax="{total}" aria-valuenow="0"><i></i></div>
  </div>
</section>

<main class="sections">
{body}
</main>

<footer class="dock" id="aksi">
  <div class="dock-top">
    <div>
      <p class="kicker">Aksi halaman</p>
      <h2>Cetak atau sunting check-list.</h2>
      <p class="dock-sub"><b data-count>0 / {total}</b> item selesai · <span data-edit-status>Mod baca</span></p>
    </div>
    <div class="dock-btns">
      <button class="btn" type="button" data-act="all">Tandakan semua</button>
      <button class="btn" type="button" data-act="none">Kosongkan</button>
      <button class="btn" type="button" data-act="edit" aria-pressed="false"><span data-edit-label>✎ Edit</span></button>
      <button class="btn primary" type="button" data-act="print">🖨 Cetak</button>
    </div>
  </div>
  <div class="edit-note">
    <p><b>Mod sunting.</b> Klik teks untuk mengubah, tekan × untuk buang item, atau <b>+ Tambah item</b> pada setiap bahagian. Perubahan disimpan dalam pelayar ini.</p>
    <button class="btn" type="button" data-act="reset">Set semula suntingan</button>
  </div>
  {tema_row()}
  <p class="dock-foot">Check-list dijana daripada <b>data/slides.json</b> · Sumber: <b>Rujukan_Majlis_Anugerah_Graduasi_2026.md</b> · {bulan} sesi · Versi 1.0 · {tarikh}</p>
</footer>
</div>
<script src="js/halaman.js" defer></script>
<script src="js/masa.js" defer></script>
<script src="js/psm-store.js" defer></script>
<script src="js/lampiran.js" defer></script>
<script src="js/pengesahan.js" defer></script>
<script src="js/pembantu.js" defer></script>
</body>
</html>'''
