# -*- coding: utf-8 -*-
"""Bahagian HTML kongsi untuk halaman dokumentasi dan check-list."""
from datetime import date
from html import escape

THEMES = [
    ('zamrud', 'Zamrud', 'Hijau & emas', '#061a14', '#15503a', '#d9b45f'),
    ('nilam', 'Nilam', 'Biru malam & emas', '#071426', '#12305a', '#d9b45f'),
    ('delima', 'Delima', 'Marun & rose gold', '#1b0b10', '#4a1522', '#e0b86a'),
    ('gading', 'Gading', 'Ivory & gangsa', '#f4efe3', '#fffaf0', '#9a6b1f'),
    ('sutera', 'Sutera', 'Mutiara & slategrey', '#eef1f3', '#f9fbfc', '#5d7285'),
    ('kabut', 'Kabut', 'Sage berkabus', '#edf1ec', '#f8fbf7', '#54735f'),
    ('lupin', 'Lupin', 'Lavender tenang', '#f0eef5', '#faf9fd', '#6a5f8c'),
    ('zaitun', 'Zaitun', 'Zaitun & pasir', '#f0eee2', '#fbf9f0', '#6f7040'),
    ('mutiara', 'Mutiara', 'Beige & champagne', '#f4eadc', '#fdf8f0', '#9a7448'),
]

BULAN = [
    'Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun',
    'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember',
]


def esc(value):
    return escape(str(value), quote=True)


def tarikh_ms(value=None):
    d = value or date.today()
    return f'{d.day} {BULAN[d.month - 1]} {d.year}'


def tema_butang():
    out = []
    for tid, nama, nota, a, b, c in THEMES:
        out.append(
            '<span class="tema-sel">'
            f'<button class="tema" type="button" data-tema="{tid}" aria-pressed="false" title="Tema: {esc(nama)} · {esc(nota)}">'
            f'<span class="sw" aria-hidden="true"><i style="background:{a}"></i><i style="background:{b}"></i><i style="background:{c}"></i></span>'
            f'<span>{esc(nama)}</span></button></span>'
        )
    return ''.join(out)


def head_html(title, description):
    return f'''<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{esc(description)}">
<meta name="theme-color" content="#071426">
<script src="js/tema.js"></script>
<link rel="icon" type="image/png" href="favicon-kafai.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Fraunces:opsz,wght@9..144,500;9..144,700;9..144,900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/dokumen.css">
<link rel="stylesheet" href="css/pembantu.css">
<title>{esc(title)}</title>'''


def top_html(active='dokumen'):
    if active == 'checklist':
        label, href = 'Dokumentasi', 'majlis-anugerah-2026.html'
    else:
        label, href = 'Check-list penuh', 'checklist.html'
    return f'''<header class="top">
  <a class="brand" href="index.html">
    <img src="logo-kafai-as-syariff.svg" alt="Lencana KAFAI As-Syariff">
    <span><b>KAFA Integrasi As-Syariff</b><small>Dewan Imtiyaz · Rabu, 2 Disember 2026</small></span>
  </a>
  <nav class="top-links" aria-label="Pautan halaman">
    <a class="navlink" href="index.html">← Kembali ke slaid</a>
    <a class="navlink" href="{href}">{esc(label)}</a>
  </nav>
</header>'''


def tema_row():
    return f'''<div class="dock-theme" data-tema-picker>
  <div class="dock-theme-h">
    <span class="dock-label">Tema</span>
    <span class="dock-note">9 tema sedia · tema adat disimpan dalam pelayar ini sahaja.</span>
    <button class="tema-baru" type="button" data-tema-buka aria-expanded="false">＋ Tema baharu</button>
  </div>
  <div class="tema-list" data-tema-list>{tema_butang()}</div>
  <div class="tema-form-slot" data-tema-form-slot></div>
</div>'''
