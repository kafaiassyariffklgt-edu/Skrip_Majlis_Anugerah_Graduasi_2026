# -*- coding: utf-8 -*-
"""Bina halaman dokumentasi HTML berkonsep slaid."""
from halaman_bina import esc, head_html, tarikh_ms, tema_row, top_html


def html_block(block):
    t = block['type']
    if t == 'p':
        return f'<p data-edit>{esc(block["text"])}</p>'
    if t == 'note':
        return f'<p class="note" data-edit>{esc(block["text"])}</p>'
    if t == 'h3':
        return f'<h3 data-edit>{esc(block["text"])}</h3>'
    if t == 'table':
        head = ''
        if block.get('head'):
            head = '<thead><tr>' + ''.join(f'<th>{esc(h)}</th>' for h in block['head']) + '</tr></thead>'
        rows = []
        for row in block['rows']:
            cells = []
            for i, value in enumerate(row):
                cls = ' class="row-h"' if i == 0 and block.get('first_bold', True) else ''
                if isinstance(value, list):
                    val = '<br>'.join(esc(x) for x in value)
                else:
                    val = esc(value)
                cells.append(f'<td{cls} data-edit>{val}</td>')
            rows.append('<tr>' + ''.join(cells) + '</tr>')
        return f'<div class="tw"><table>{head}<tbody>{"".join(rows)}</tbody></table></div>'
    if t == 'groups':
        out = ['<div class="group-grid">']
        for group in block['groups']:
            items = ''.join(f'<li><span data-edit>{esc(x)}</span></li>' for x in group.get('items', []))
            out.append(f'<div class="group"><h3 data-edit>{esc(group["h"])}</h3>')
            if group.get('sub'):
                out.append(f'<p class="sub" data-edit>{esc(group["sub"])}</p>')
            out.append(f'<ul>{items}</ul></div>')
        out.append('</div>')
        return ''.join(out)
    if t == 'steps':
        out = ['<ol class="steps">']
        for item in block['items']:
            who = ''
            if item.get('who'):
                who = f' <span class="who" data-edit>— {esc(item["who"])}</span>'
            out.append(f'<li><b data-edit>{esc(item["text"])}</b>{who}</li>')
        out.append('</ol>')
        return ''.join(out)
    if t == 'list':
        tag = 'ol' if block.get('numbered', True) else 'ul'
        cls = ' class="names"' if block.get('numbered', True) else ' class="plain"'
        items = ''.join(f'<li><span data-edit>{esc(x)}</span></li>' for x in block['items'])
        return f'<{tag}{cls}>{items}</{tag}>'
    if t == 'quote':
        title = f'<h3 data-edit>{esc(block["title"])}</h3>' if block.get('title') else ''
        body = ''.join(f'<p data-edit>{esc(x)}</p>' for x in block.get('paras', []))
        footer = ''
        if block.get('speaker'):
            footer = (f'<footer><b data-edit>{esc(block["speaker"])}</b>'
                      f'<span data-edit>{esc(block.get("role", ""))}</span></footer>')
        return f'<blockquote class="quote">{title}{body}{footer}</blockquote>'
    return ''


def build_html(sections, slides, dok):
    facts = ''.join(
        f'<div class="fact"><small>{esc(x["h"])}</small><b>{esc(x["b"])}</b></div>'
        for x in slides['maklumat']['items']
    )

    body = []
    for section in sections:
        body.append(
            f'<section class="blok doc-blok" data-sec="{esc(section["no"])}">'
            f'<div class="blok-h"><span class="secno">{esc(section["no"])}</span>'
            f'<div class="blok-t"><h2 data-edit>{esc(section["title"])}</h2></div></div>'
            f'<div class="doc-body">'
        )
        body.extend(html_block(block) for block in section['blocks'])
        body.append('</div></section>')

    sections = ''.join(body)
    tarikh = tarikh_ms()
    nota = esc(dok.get('nota', ''))

    return f'''<!doctype html>
<html lang="ms" data-theme="nilam">
<head>
{head_html('Dokumentasi · ' + dok['tajuk'], 'Dokumentasi penuh Majlis Anugerah Kecemerlangan & Graduasi Tahun 2026, KAFA Integrasi As-Syariff.')}
</head>
<body data-halaman="dokumen">
<div class="bg" aria-hidden="true"></div>
<div class="shell">
{top_html()}
<section class="hero">
  <p class="kicker">Dokumentasi penuh · 06</p>
  <h1>Dokumentasi <em>Majlis Anugerah</em><br>Kecemerlangan &amp; Graduasi 2026</h1>
  <p class="lead">Rujukan lengkap aturcara, jawatankuasa, penerima anugerah dan 22 graduan. Tanda item senarai, sunting teks jika perlu, kemudian cetak halaman ini. {nota}</p>
  <div class="facts">{facts}</div>
  <div class="progress-card">
    <div class="pmeta"><span>Tanda selesai</span><b><span data-tick-count>0</span> / <span data-tick-total>0</span></b></div>
    <div class="pbar" data-tick-bar role="progressbar" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0"><i></i></div>
  </div>
</section>

<main class="sections">
{sections}
</main>

<footer class="dock" id="aksi">
  <div class="dock-top">
    <div>
      <p class="kicker">Aksi halaman</p>
      <h2>Cetak atau sunting dokumentasi.</h2>
      <p class="dock-sub"><b><span data-tick-count>0</span> / <span data-tick-total>0</span></b> tanda selesai · <span data-edit-status>Mod baca</span></p>
    </div>
    <div class="dock-btns">
      <button class="btn" type="button" data-act="all">Tandakan semua</button>
      <button class="btn" type="button" data-act="none">Kosongkan</button>
      <button class="btn" type="button" data-act="edit" aria-pressed="false"><span data-edit-label>✎ Edit</span></button>
      <button class="btn primary" type="button" data-act="print">🖨 Cetak / PDF</button>
    </div>
  </div>
  <div class="edit-note">
    <p><b>Mod sunting.</b> Klik teks bergaris putus-putus untuk mengubah. Perubahan disimpan dalam pelayar ini; dokumen asal dalam <b>data/slides.json</b> tidak berubah.</p>
    <button class="btn" type="button" data-act="reset">Set semula suntingan</button>
  </div>
  {tema_row()}
  <div class="dock-dl">
    <span class="dock-label">Muat turun</span>
    <a class="dl" href="dokumen/Majlis-Anugerah-2026-Dokumentasi.pdf" download>
      <span class="dl-jenis">PDF</span><span><b>Dokumentasi PDF</b><small>Sedia cetak · A4</small></span>
    </a>
    <a class="dl" href="dokumen/Majlis-Anugerah-2026-Dokumentasi.docx" download>
      <span class="dl-jenis">DOCX</span><span><b>Dokumentasi Word</b><small>Boleh sunting</small></span>
    </a>
    <a class="dl" href="majlis-anugerah-2026.html" download>
      <span class="dl-jenis">HTML</span><span><b>Halaman dokumentasi</b><small>Fail HTML</small></span>
    </a>
    <a class="dl" href="checklist.html">
      <span class="dl-jenis">SEMAK</span><span><b>Check-list penuh</b><small>Buka senarai semak</small></span>
    </a>
  </div>
  <p class="dock-foot">Dokumentasi dijana daripada <b>data/slides.json</b> · Sumber: <b>Rujukan_Majlis_Anugerah_Graduasi_2026.md</b> · Versi 1.0 · {tarikh}</p>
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
