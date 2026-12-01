# -*- coding: utf-8 -*-
"""Bina dokumentasi HTML/DOCX/PDF dan checklist HTML daripada data/slides.json.

Guna:
    python scripts/bina-dokumen.py
    python scripts/bina-dokumen.py --no-pdf
"""
import json
import os
import subprocess
import sys
from datetime import date
from html import escape
from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from checklist_bina import build_checklist
from dokumen_html import build_html

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'data'
OUT_HTML = ROOT / 'majlis-anugerah-2026.html'
OUT_CHECK = ROOT / 'checklist.html'
OUT_DOCX = ROOT / 'dokumen' / 'Majlis-Anugerah-2026-Dokumentasi.docx'
OUT_PDF = ROOT / 'dokumen' / 'Majlis-Anugerah-2026-Dokumentasi.pdf'
LOGO = ROOT / 'logo-kafai-512.png'

SLIDES_DB = json.loads((DATA / 'slides.json').read_text(encoding='utf-8'))
DOK = json.loads((DATA / 'dokumen.json').read_text(encoding='utf-8'))
SLIDES = SLIDES_DB['slides']
S = {s['id']: s for s in SLIDES}
SESSIONS = {se['id']: se for se in SLIDES_DB['sessions']}

GREEN = RGBColor(0x0B, 0x6B, 0x45)
DARK = RGBColor(0x14, 0x24, 0x1D)
GREY = RGBColor(0x55, 0x67, 0x5D)
GOLD = RGBColor(0xB8, 0x8A, 0x2B)


def e(value):
    return escape(str(value), quote=True)


def cell_text(value):
    return '; '.join(str(x) for x in value) if isinstance(value, list) else str(value)


def cell_html(value):
    return '<br>'.join(e(x) for x in value) if isinstance(value, list) else e(value)


def paras(slide):
    out = []
    for b in slide.get('butiran', []):
        out.extend(b.get('p', []))
    return out


def table_block(slide, widths=None, first_bold=True):
    return {
        'type': 'table',
        'head': slide.get('head', []),
        'rows': slide.get('rows', []),
        'widths': widths,
        'first_bold': first_bold,
    }


def build_sections():
    sections = []

    # 1. Maklumat
    m = S['maklumat']
    sections.append({
        'no': '1',
        'title': 'Maklumat Majlis',
        'blocks': [{
            'type': 'table',
            'head': ['Perkara', 'Maklumat'],
            'rows': [[x['h'], x['b']] for x in m['items']],
            'widths': [4.6, 12.4],
            'first_bold': True,
        }],
    })

    # 2. Kata-kata aluan
    blocks = []
    for sid in ('ucapan-ketua-guru', 'ucapan-wakil-murid'):
        s = S[sid]
        blocks.append({
            'type': 'quote',
            'title': s['title'],
            'paras': paras(s),
            'speaker': s['speaker'],
            'role': s['role'],
        })
    sections.append({'no': '2', 'title': 'Kata-kata Aluan', 'blocks': blocks})

    # 3. Barisan
    sections.append({
        'no': '3',
        'title': 'Barisan Pentadbir & Guru',
        'blocks': [table_block(S['barisan'], [5.4, 11.6])],
    })

    # 4. Aturcara
    atur = S['aturcara-1']['items'] + S['aturcara-2']['items']
    sections.append({
        'no': '4',
        'title': 'Aturcara Majlis',
        'blocks': [
            {'type': 'note', 'text': 'Masa mula: 2.30 petang. Sumber tidak menyatakan anggaran masa bagi setiap item.'},
            {'type': 'steps', 'items': atur},
        ],
    })

    # 5. Jawatankuasa induk
    sections.append({
        'no': '5',
        'title': 'Jawatankuasa Induk',
        'blocks': [table_block(S['jawatankuasa-induk'], [5.4, 11.6])],
    })

    # 6. Jawatankuasa pelaksana
    sections.append({
        'no': '6',
        'title': 'Jawatankuasa Pelaksana',
        'blocks': [table_block(S['jawatankuasa-pelaksana'], [5.4, 11.6])],
    })

    # 7. Khidmat bakti
    groups = S['pengawas-3-4']['groups'] + S['pengawas-5-6']['groups']
    blocks = [
        {'type': 'note', 'text': 'Pengawas sekolah dilantik mulai Tahun 3; tiada pengawas bagi 1 Mumtaz dan 2 Mumtaz.'},
        {'type': 'h3', 'text': '7.1 Pengawas'},
        {'type': 'groups', 'groups': groups},
        {'type': 'h3', 'text': '7.2 Ketua Kelas & Penolong'},
        table_block(S['ketua-kelas'], [3.0, 7.4, 6.6]),
        {'type': 'h3', 'text': '7.3 Ketua Kebersihan & Penolong'},
        table_block(S['ketua-kebersihan'], [3.0, 7.4, 6.6]),
    ]
    sections.append({'no': '7', 'title': 'Anugerah Khidmat Bakti Kepimpinan', 'blocks': blocks})

    # 8. Akademik
    blocks = [
        {'type': 'h3', 'text': '8.1 Cemerlang 1–3 Mumtaz'},
        table_block(S['akademik-1-3'], [2.6, 5.0, 5.0, 5.0]),
        {'type': 'h3', 'text': '8.2 Cemerlang 4–6 Imtiyaz'},
        table_block(S['akademik-4-6'], [2.6, 5.0, 5.0, 5.0]),
    ]
    sections.append({'no': '8', 'title': 'Anugerah Cemerlang Inspirasi Akademik', 'blocks': blocks})

    # 9. Kehadiran
    sections.append({
        'no': '9',
        'title': 'Anugerah Dedikasi Kehadiran Terbaik',
        'blocks': [table_block(S['kehadiran'], [4.2, 12.8])],
    })

    # 10. PBD
    sections.append({
        'no': '10',
        'title': 'Anugerah Cemerlang Inspirasi PBD Terbaik',
        'blocks': [table_block(S['pbd'], [4.2, 12.8])],
    })

    # 11. UPKK
    sections.append({
        'no': '11',
        'title': 'Anugerah Cemerlang UPKK 2025',
        'blocks': [table_block(S['upkk'], [3.0, 14.0])],
    })

    # 12. PSRA
    sections.append({
        'no': '12',
        'title': 'Anugerah Cemerlang PSRA 2026',
        'blocks': [
            {'type': 'h3', 'text': '12.1 Mumtaz PSRA'},
            {'type': 'groups', 'groups': [S['psra']['groups'][0]]},
            {'type': 'h3', 'text': '12.2 Jayyid Jiddan PSRA'},
            {'type': 'groups', 'groups': [S['psra']['groups'][1]]},
            {'type': 'note', 'text': 'Senarai PSRA telah disahkan: Mumtaz 2 penerima, Jayyid Jiddan 6 penerima.'},
        ],
    })

    # 13. Kokurikulum
    sections.append({
        'no': '13',
        'title': 'Bintang Kokurikulum 2026',
        'blocks': [table_block(S['kokurikulum'], [7.4, 7.4, 3.0])],
    })

    # 14. Tokoh
    sections.append({
        'no': '14',
        'title': 'Anugerah Khas Tokoh',
        'blocks': [table_block(S['tokoh-penerima'], [4.0, 7.6, 6.2])],
    })

    # 15. Graduan
    blocks = [
        {'type': 'note', 'text': 'Jumlah: 22 murid (11 lelaki, 11 perempuan).'},
        {'type': 'h3', 'text': '15.1 Murid Lelaki'},
        {'type': 'list', 'items': S['graduan-lelaki']['items'], 'numbered': True},
        {'type': 'h3', 'text': '15.2 Murid Perempuan'},
        {'type': 'list', 'items': S['graduan-perempuan']['items'], 'numbered': True},
    ]
    sections.append({'no': '15', 'title': 'Graduan Tahun 6', 'blocks': blocks})

    # 16. Penutup
    sections.append({
        'no': '16',
        'title': 'Penutup',
        'blocks': [{
            'type': 'quote',
            'title': S['penutup']['title'],
            'paras': [S['penutup']['text'], S['penutup']['sub']],
            'speaker': '',
            'role': '',
        }],
    })

    # 17. Semakan
    semakan = DOK.get('semakan', [])
    rows = [[str(i + 1), x['slide'], x['isu'], x['tindakan']] for i, x in enumerate(semakan)]
    sections.append({
        'no': '17',
        'title': 'Perkara Tak Konsisten & Normalisasi',
        'blocks': [
            {'type': 'note', 'text': 'Senarai ini memuatkan perkara yang masih benar dalam data semasa dan memerlukan keputusan atau pengesahan penyelaras. Isu ejaan dan nama yang telah dinormalkan telah dibuang. Tiada data rekaan ditambah.'},
            {'type': 'table', 'head': ['Bil.', 'Slide', 'Isu', 'Tindakan'], 'rows': rows, 'widths': [1.2, 2.2, 8.0, 6.4], 'first_bold': False},
        ],
    })

    # 18. Sumber
    sections.append({
        'no': '18',
        'title': 'Sumber & Versi',
        'blocks': [
            {'type': 'p', 'text': 'Sumber kandungan: Rujukan_Majlis_Anugerah_Graduasi_2026.md (42 slide sumber).'},
            {'type': 'p', 'text': 'Data slaid: data/slides.json. Halaman ini, DOCX dan PDF dijana daripada data yang sama.'},
            {'type': 'note', 'text': f'Dokumen dijana pada {date.today().strftime("%d %B %Y")} · Versi 1.0.'},
        ],
    })

    return sections


# ---------- DOCX ----------

def shade(cell, hexcolor):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), hexcolor)
    tcPr.append(shd)


def cant_split(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:cantSplit')
    trPr.append(el)


def repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement('w:tblHeader')
    el.set(qn('w:val'), 'true')
    trPr.append(el)


def p(text='', bold=False, italic=False, size=10.5, color=None, align=None, space_after=4):
    par = doc.add_paragraph()
    run = par.add_run(str(text))
    run.bold = bold
    run.italic = italic
    run.font.size = Pt(size)
    if color is not None:
        run.font.color.rgb = color
    if align is not None:
        par.alignment = align
    par.paragraph_format.space_after = Pt(space_after)
    return par


def h1(text):
    par = doc.add_paragraph()
    par.paragraph_format.space_before = Pt(12)
    par.paragraph_format.space_after = Pt(5)
    par.paragraph_format.keep_with_next = True
    run = par.add_run(text)
    run.bold = True
    run.font.size = Pt(12.5)
    run.font.color.rgb = GREEN
    pPr = par._p.get_or_add_pPr()
    pbdr = OxmlElement('w:pBdr')
    left = OxmlElement('w:left')
    left.set(qn('w:val'), 'single')
    left.set(qn('w:sz'), '18')
    left.set(qn('w:space'), '6')
    left.set(qn('w:color'), 'C9A227')
    pbdr.append(left)
    pPr.append(pbdr)
    return par


def h2(text):
    par = doc.add_paragraph()
    par.paragraph_format.space_before = Pt(8)
    par.paragraph_format.space_after = Pt(3)
    par.paragraph_format.keep_with_next = True
    run = par.add_run(text)
    run.bold = True
    run.font.size = Pt(10.5)
    run.font.color.rgb = DARK
    return par


def note(text):
    par = doc.add_paragraph()
    par.paragraph_format.space_before = Pt(2)
    par.paragraph_format.space_after = Pt(6)
    par.paragraph_format.left_indent = Cm(0.25)
    run = par.add_run(text)
    run.font.size = Pt(9)
    run.font.color.rgb = GREY
    pPr = par._p.get_or_add_pPr()
    pbdr = OxmlElement('w:pBdr')
    left = OxmlElement('w:left')
    left.set(qn('w:val'), 'single')
    left.set(qn('w:sz'), '18')
    left.set(qn('w:space'), '6')
    left.set(qn('w:color'), '0B6B45')
    pbdr.append(left)
    pPr.append(pbdr)
    return par


def add_table(block):
    head = block.get('head') or []
    rows = block.get('rows') or []
    ncols = len(head) if head else (len(rows[0]) if rows else 1)
    t = doc.add_table(rows=0, cols=ncols)
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER

    if head:
        row = t.add_row()
        for i, val in enumerate(head):
            cell = row.cells[i]
            cell.text = ''
            par = cell.paragraphs[0]
            par.paragraph_format.space_after = Pt(2)
            run = par.add_run(str(val))
            run.bold = True
            run.font.size = Pt(9)
            run.font.color.rgb = GREEN
            shade(cell, 'E7F0E9')
        repeat_header(row)
        cant_split(row)

    for r in rows:
        row = t.add_row()
        for i, val in enumerate(r):
            cell = row.cells[i]
            cell.text = ''
            vals = val if isinstance(val, list) else [val]
            for j, v in enumerate(vals):
                par = cell.paragraphs[0] if j == 0 else cell.add_paragraph()
                par.paragraph_format.space_after = Pt(1)
                run = par.add_run(str(v))
                run.font.size = Pt(9)
                if i == 0 and block.get('first_bold', True):
                    run.bold = True
                    run.font.color.rgb = GREEN
                    shade(cell, 'F5F9F5')
        cant_split(row)

    widths = block.get('widths')
    if widths:
        for row in t.rows:
            for i, w in enumerate(widths):
                if i < len(row.cells):
                    row.cells[i].width = Cm(w)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


def doc_quote(b):
    if b.get('title'):
        h2(b['title'])
    for x in b.get('paras', []):
        par = doc.add_paragraph()
        par.paragraph_format.left_indent = Cm(0.45)
        par.paragraph_format.space_after = Pt(4)
        run = par.add_run(x)
        run.font.size = Pt(10)
        run.font.color.rgb = DARK
        pPr = par._p.get_or_add_pPr()
        pbdr = OxmlElement('w:pBdr')
        left = OxmlElement('w:left')
        left.set(qn('w:val'), 'single')
        left.set(qn('w:sz'), '24')
        left.set(qn('w:space'), '8')
        left.set(qn('w:color'), 'C9A227')
        pbdr.append(left)
        pPr.append(pbdr)
    if b.get('speaker'):
        p(f'{b["speaker"]} — {b.get("role", "")}', bold=True, size=9, color=GREEN, space_after=8)


def docx_block(b):
    t = b['type']
    if t == 'p':
        p(b['text'])
    elif t == 'note':
        note(b['text'])
    elif t == 'h3':
        h2(b['text'])
    elif t == 'table':
        add_table(b)
    elif t == 'groups':
        for g in b['groups']:
            h2(g['h'])
            if g.get('sub'):
                p(g['sub'], italic=True, size=8.5, color=GREY, space_after=2)
            for x in g.get('items', []):
                par = doc.add_paragraph(style='List Bullet')
                par.paragraph_format.space_after = Pt(1)
                par.add_run(x).font.size = Pt(9)
            doc.add_paragraph().paragraph_format.space_after = Pt(2)
    elif t == 'steps':
        for x in b['items']:
            par = doc.add_paragraph()
            par.paragraph_format.space_after = Pt(2)
            r1 = par.add_run(f'{x["no"]}. ')
            r1.bold = True
            r1.font.size = Pt(9.5)
            r1.font.color.rgb = GREEN
            r2 = par.add_run(x['text'])
            r2.font.size = Pt(9.5)
            if x.get('who'):
                r3 = par.add_run(f' — {x["who"]}')
                r3.font.size = Pt(8.5)
                r3.font.color.rgb = GREY
    elif t == 'list':
        for i, x in enumerate(b['items'], 1):
            par = doc.add_paragraph()
            par.paragraph_format.space_after = Pt(1)
            par.paragraph_format.left_indent = Cm(0.6)
            par.paragraph_format.first_line_indent = Cm(-0.45)
            r1 = par.add_run(f'{i:02d}. ' if b.get('numbered', True) else '• ')
            r1.bold = True
            r1.font.size = Pt(9)
            r1.font.color.rgb = GREEN
            par.add_run(x).font.size = Pt(9.5)
    elif t == 'quote':
        doc_quote(b)


def build_docx(sections):
    global doc
    doc = Document()
    sec = doc.sections[0]
    sec.page_width = Cm(21.0)
    sec.page_height = Cm(29.7)
    sec.top_margin = Cm(1.7)
    sec.bottom_margin = Cm(1.6)
    sec.left_margin = Cm(1.6)
    sec.right_margin = Cm(1.6)

    normal = doc.styles['Normal']
    normal.font.name = 'Segoe UI'
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = DARK
    normal.paragraph_format.space_after = Pt(4)
    normal.paragraph_format.line_spacing = 1.3

    head = doc.add_table(rows=1, cols=2)
    head.autofit = False
    head.columns[0].width = Cm(2.6)
    head.columns[1].width = Cm(15.2)
    cell_logo, cell_text = head.rows[0].cells
    cell_logo.paragraphs[0].add_run().add_picture(str(LOGO), width=Cm(2.0))
    cell_text.text = ''
    org = cell_text.paragraphs[0].add_run('KAFA INTEGRASI AS-SYARIFF · DEWAN IMTIYAZ')
    org.bold = True
    org.font.size = Pt(8)
    org.font.color.rgb = GREEN
    t1 = cell_text.add_paragraph().add_run('Dokumentasi Majlis\nMajlis Anugerah Kecemerlangan & Graduasi Tahun 2026')
    t1.bold = True
    t1.font.size = Pt(16)
    t1.font.color.rgb = DARK
    t2 = cell_text.add_paragraph().add_run('Rabu, 2 Disember 2026 · 2.30 petang · Dewan Imtiyaz')
    t2.font.size = Pt(9.5)
    t2.font.color.rgb = GREY

    par = doc.add_paragraph()
    pPr = par._p.get_or_add_pPr()
    pbdr = OxmlElement('w:pBdr')
    bottom = OxmlElement('w:bottom')
    bottom.set(qn('w:val'), 'single')
    bottom.set(qn('w:sz'), '18')
    bottom.set(qn('w:space'), '4')
    bottom.set(qn('w:color'), '0B6B45')
    pbdr.append(bottom)
    pPr.append(pbdr)
    par.paragraph_format.space_after = Pt(6)

    for section in sections:
        if section['no'] in ('7', '15', '17'):
            doc.add_page_break()
        h1(f'{section["no"]}. {section["title"]}')
        for b in section['blocks']:
            docx_block(b)

    footer = sec.footer.paragraphs[0]
    footer.text = 'Dokumentasi Majlis Anugerah Kecemerlangan & Graduasi Tahun 2026 · KAFA Integrasi As-Syariff'
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    for run in footer.runs:
        run.font.size = Pt(8)
        run.font.color.rgb = GREY

    doc.save(str(OUT_DOCX))
    print('OK', OUT_DOCX)


# ---------- CHECKLIST ----------

# Halaman check-list dibina oleh scripts/checklist_bina.py.


# ---------- PDF ----------

def find_browser():
    candidates = [
        r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
        r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
        r'C:\Program Files\Google\Chrome\Application\chrome.exe',
        r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
    ]
    for c in candidates:
        if os.path.exists(c):
            return c
    return None


def build_pdf():
    browser = find_browser()
    if not browser:
        print('PDF: pelayar Edge/Chrome tidak dijumpai; DOCX dan HTML tetap dijana.')
        return
    try:
        subprocess.run([
            browser,
            '--headless',
            '--disable-gpu',
            '--no-pdf-header-footer',
            '--virtual-time-budget=3000',
            f'--print-to-pdf={OUT_PDF}',
            OUT_HTML.as_uri(),
        ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print('OK', OUT_PDF)
    except Exception as exc:
        print(f'PDF: gagal dijana ({exc}); DOCX dan HTML tetap tersedia.')


def main():
    OUT_DOCX.parent.mkdir(parents=True, exist_ok=True)
    sections = build_sections()
    OUT_HTML.write_text(build_html(sections, S, DOK), encoding='utf-8')
    print('OK', OUT_HTML)
    OUT_CHECK.write_text(build_checklist(SLIDES_DB, DOK), encoding='utf-8')
    print('OK', OUT_CHECK)
    build_docx(sections)
    if '--no-pdf' not in sys.argv:
        build_pdf()


if __name__ == '__main__':
    main()
