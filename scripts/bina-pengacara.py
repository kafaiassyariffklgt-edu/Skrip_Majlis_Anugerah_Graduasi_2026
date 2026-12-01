#!/usr/bin/env python3
"""Bina data/pengacara.json daripada lima fail Skrip-Pengacara-Majlis-*.md.

Fail .md ialah sumber kanonik dan tidak diubah. Parser menggunakan token blok
markdown-it (GFM) untuk sempadan perenggan, senarai, jadual dan petikan, kemudian
mengelaskan blok mengikut kontrak dalam arahan-claude-sistem-skrip-pengacara-majlis-lengkap.md.
"""
from __future__ import annotations

import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path

from markdown_it import MarkdownIt

BASE = Path(__file__).resolve().parent.parent
OUT = BASE / "data" / "pengacara.json"
FILES = [BASE / f"Skrip-Pengacara-Majlis-{i}.md" for i in range(1, 6)]

SHORT = {
    1: "1 · Jadual & Item 1–12",
    2: "2 · Khidmat Bakti",
    3: "3 · Inspirasi",
    4: "4 · Item 15–18",
    5: "5 · Kad Cue & Lain-lain",
}

SECTION_IDS = {
    "A": "jadual-run-of-show",
    "B": "skrip-penuh",
    "C": "kad-cue",
    "D": "kontingensi",
    "E": "senarai-semak",
    "F": "nota-data",
    "G": "peta-muka-pdf-slaid-html",
    "PENUTUP": "penutup-dokumen",
}

# Pemetaan muka PDF buku program (42 m/s) kepada slaid deck HTML (28).
# Disemak dengan data/slides.json; tiada nombor slaid HTML yang diubah.
PETA_MUKA_PDF = [
    {"muka_pdf": "1", "kandungan": "Kulit", "slaid_html": "1"},
    {"muka_pdf": "2", "kandungan": "Kata aluan Ketua Guru", "slaid_html": "3"},
    {"muka_pdf": "3", "kandungan": "Kata aluan Ketua Murid", "slaid_html": "4"},
    {"muka_pdf": "4", "kandungan": "Barisan pentadbir & guru", "slaid_html": "5"},
    {"muka_pdf": "5", "kandungan": "Aturcara majlis", "slaid_html": "6–7"},
    {"muka_pdf": "6 / 7", "kandungan": "Jawatankuasa induk / pelaksana", "slaid_html": "8 / 9"},
    {"muka_pdf": "8–12", "kandungan": "Anugerah Khidmat Bakti: Pengawas", "slaid_html": "10–12"},
    {"muka_pdf": "13–15", "kandungan": "Ketua Kelas & Penolong", "slaid_html": "13"},
    {"muka_pdf": "16–18", "kandungan": "Ketua Kebersihan & Penolong", "slaid_html": "14"},
    {"muka_pdf": "19–22", "kandungan": "Cemerlang Inspirasi Akademik", "slaid_html": "15–17"},
    {"muka_pdf": "23–24", "kandungan": "Dedikasi Kehadiran Terbaik", "slaid_html": "18"},
    {"muka_pdf": "25–26", "kandungan": "Inspirasi PBD Terbaik", "slaid_html": "19"},
    {"muka_pdf": "27–28", "kandungan": "Cemerlang UPKK 2025", "slaid_html": "20"},
    {"muka_pdf": "29–31", "kandungan": "PSRA 2026 (Mumtaz, Jayyid Jiddan)", "slaid_html": "21"},
    {"muka_pdf": "32–33", "kandungan": "Bintang Kokurikulum", "slaid_html": "22"},
    {"muka_pdf": "34–38", "kandungan": "Anugerah Khas & Tokoh (4 tokoh)", "slaid_html": "23–24"},
    {"muka_pdf": "39–41", "kandungan": "Graduasi Tahun 6 (pembuka, lelaki, perempuan)", "slaid_html": "25–27"},
    {"muka_pdf": "42", "kandungan": "Sekalung Penghargaan", "slaid_html": "28"},
]

SUB_IDS = {
    "C1": "kad-cue-mc1",
    "C2": "kad-cue-mc2",
    "D1": "situasi-1",
    "D2": "situasi-2",
    "D3": "situasi-3",
    "D4": "situasi-4",
    "D5": "situasi-5",
    "D6": "situasi-6",
    "E1": "semakan-teknikal",
    "F1": "percanggahan-perasmi",
    "F2": "isu-khusus",
    "F3": "status-pengesahan",
}

META_RE = re.compile(r"^\*\*([^*]+?):\*\*\s*(.*)$", re.S)
SPEECH_RE = re.compile(r"^\*\*(MC1|MC2)(?:\s*[—–-]\s*(.+?))?:\*\*$", re.S)
NEUTRAL_SPEECH_RE = re.compile(r"^\*\*(?:MC|Skrip MC):\*\*$", re.S)
HANDOFF_LABEL_RE = re.compile(r"^\*\*Peralihan (MC1|MC2) kepada (MC1|MC2):\*\*$", re.S)
SLIDE_RE = re.compile(r"^\*\*Slaid\s+[0-9]", re.S)
CUE_RE = re.compile(r"^\*\*\[(GRADUAN|GAMBAR)", re.S)
STAGE_RE = re.compile(r"^\*\*\[ARAHAN PENTAS", re.S)
NOTE_RE = re.compile(r"^\*\*\[NOTA", re.S)
END_RE = re.compile(r"^\*\*TAMAT\b", re.S)
CHECK_RE = re.compile(r"^\[[ xX]\]\s+(.*)$", re.S)
ORDERED_RE = re.compile(r"^(\d+)\.\s+(.*)$", re.S)
BULLET_RE = re.compile(r"^[-*+]\s+(.*)$", re.S)
ARABIC_RE = re.compile(r"[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]")

MD = MarkdownIt("gfm-like")


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    h.update(path.read_bytes())
    return h.hexdigest()


def read_front_matter(text: str):
    text = text.lstrip("\ufeff")
    m = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n", text, re.S)
    if not m:
        return {}, text
    meta = {}
    for line in m.group(1).splitlines():
        if ":" not in line:
            continue
        k, v = line.split(":", 1)
        meta[k.strip()] = v.strip().strip('"').strip("'")
    return meta, text[m.end():]


def clean_para(s: str) -> str:
    return re.sub(r"\s*\n\s*", " ", s).strip()


def split_table_row(line: str):
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    if line.endswith("|"):
        line = line[:-1]
    return [c.strip() for c in line.split("|")]


def top_blocks(tokens):
    """Hasilkan blok aras atas sahaja: (jenis, map, kandungan_inline)."""
    i = 0
    while i < len(tokens):
        t = tokens[i]
        if t.level != 0:
            i += 1
            continue
        if t.type in ("heading_open", "paragraph_open"):
            inline = tokens[i + 1].content if i + 1 < len(tokens) else ""
            yield t.type, t.map, inline
            i += 3
            continue
        if t.type in ("bullet_list_open", "ordered_list_open", "table_open", "blockquote_open"):
            close_type = t.type.replace("_open", "_close")
            depth = 0
            j = i
            while j < len(tokens):
                u = tokens[j]
                if u.level == 0 and u.type == t.type:
                    depth += 1
                elif u.level == 0 and u.type == close_type:
                    depth -= 1
                    if depth == 0:
                        break
                j += 1
            yield t.type, t.map, None
            i = j + 1
            continue
        if t.type in ("hr", "fence", "html_block"):
            yield t.type, t.map, t.content if t.type != "hr" else None
        i += 1


def split_list(lines):
    ordered = False
    start = 1
    items = []
    checks = []
    for line in lines:
        s = line.strip()
        if not s:
            continue
        m = ORDERED_RE.match(s)
        if m:
            ordered = True
            if not items:
                start = int(m.group(1))
            items.append(m.group(2).strip())
            checks.append(None)
            continue
        m = BULLET_RE.match(s)
        if m:
            body = m.group(1).strip()
            c = CHECK_RE.match(body)
            if c:
                checks.append(True)
                items.append(c.group(1).strip())
            else:
                checks.append(None)
                items.append(body)
            continue
    return ordered, start, items, checks


def parse_table(lines):
    rows = [split_table_row(x) for x in lines if x.strip()]
    if not rows:
        return [], []
    header = rows[0]
    body = rows[2:] if len(rows) > 1 and all(re.fullmatch(r":?-{2,}:?", c.strip()) for c in rows[1]) else rows[1:]
    return header, body


def normalise_mc(value: str) -> str:
    v = value.upper()
    if "MC1" in v and "MC2" in v:
        return "MC1+MC2"
    if "MC1" in v:
        return "MC1"
    if "MC2" in v:
        return "MC2"
    return "NEUTRAL"


def block_mc_for_segment(seg, last_speech):
    if last_speech in ("MC1", "MC2"):
        return last_speech
    if seg and seg.get("owner") in ("MC1", "MC2"):
        return seg["owner"]
    return "NEUTRAL"


def main():
    md_files = []
    for path in FILES:
        before = sha256(path)
        text = path.read_text(encoding="utf-8")
        fm, body = read_front_matter(text)
        lines = body.splitlines()
        tokens = MD.parse(body)
        fail_no = int(fm.get("fail") or re.search(r"-(\d+)\.md$", path.name).group(1))
        file_obj = {
            "fail": fail_no,
            "daripada": int(fm.get("daripada") or 5),
            "tajuk": fm.get("tajuk") or f"Skrip Pengacara Majlis — Fail {fail_no}/5",
            "kandungan": fm.get("kandungan") or "",
            "majlis": fm.get("majlis") or "",
            "short": SHORT.get(fail_no, f"{fail_no}"),
            "bahagian": None,
            "intro": [],
            "sections": [],
        }
        md_files.append((path, before, file_obj, lines, tokens))

    out_files = []
    counts = Counter()
    warnings = []
    source_words = Counter()
    output_words = Counter()

    for path, before, file_obj, lines, tokens in md_files:
        raw_text = path.read_text(encoding="utf-8")
        # Buang front matter, tajuk H1 dan label metadata (label dirender oleh JS).
        src_clean = re.sub(r"^---\r?\n.*?\r?\n---\r?\n", "", raw_text, count=1, flags=re.S)
        src_clean = re.sub(r"^#\s+.*$", "", src_clean, flags=re.M)
        src_clean = re.sub(r"^[-*]\s+\*\*(?:Masa|Durasi|Pengacara|Slaid|AV/Cue):\*\*\s*", "", src_clean, flags=re.M)
        source_words.update(re.findall(r"[\w\u0600-\u06FF]+", src_clean, re.UNICODE))

        current_section = None
        current_segment = None
        current_sub = None
        current_sub_mc = None
        pending_meta = False
        collecting = None
        last_speech = "NEUTRAL"
        prev_kind = None
        check_group = None
        check_count = Counter()
        check_ids = set()

        def sec_create(no, title):
            sec = {
                "id": SECTION_IDS.get(no, re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")),
                "no": no,
                "title": title,
                "blocks": [],
                "segments": [],
            }
            file_obj["sections"].append(sec)
            return sec

        def add_block(block):
            if current_segment is not None:
                current_segment["blocks"].append(block)
            elif current_section is not None:
                current_section["blocks"].append(block)
            else:
                file_obj["intro"].append(block)

        for kind, mp, inline in top_blocks(tokens):
            start, end = (mp or (0, 0))
            if kind == "heading_open":
                level = 1
                # level diambil daripada tag sebenar
                # (heading_open sentiasa diikuti inline)
                # cari semula dari token tidak perlu; gunakan panjang '#'.
                raw_line = lines[start] if start < len(lines) else ""
                m = re.match(r"^(#{1,6})\s+(.*)$", raw_line)
                if m:
                    level = len(m.group(1))
                title = clean_para(inline)
                if level == 1:
                    if title.upper().startswith("BAHAGIAN"):
                        file_obj["bahagian"] = title
                    continue
                if level == 2:
                    m = re.match(r"^([A-F])\.\s+(.*)$", title)
                    if m:
                        no, nama = m.group(1), m.group(2).strip()
                    elif title.upper().startswith("PENUTUP"):
                        no, nama = "PENUTUP", title
                    else:
                        no, nama = title.split(" ", 1)[0].rstrip("."), title
                    current_section = sec_create(no, nama)
                    current_segment = None
                    current_sub = None
                    current_sub_mc = None
                    pending_meta = False
                    collecting = None
                    last_speech = "NEUTRAL"
                    prev_kind = None
                    check_group = "E1" if no == "E" else ("F3" if no == "F" else None)
                    continue
                if level == 3:
                    if current_section and current_section["no"] == "B":
                        m = re.match(r"^(PRA-MAJLIS|ITEM\s+(\d+))\s*[—–-]\s*(.*)$", title, re.I)
                        if m:
                            if m.group(2):
                                seg_id = f"item-{int(m.group(2))}"
                                seg_title = title
                                counts["item_headings"] += 1
                            else:
                                seg_id = "pra-majlis"
                                seg_title = title
                                counts["pra_majlis"] += 1
                            current_segment = {
                                "id": seg_id,
                                "heading": seg_title,
                                "meta": {},
                                "owner": "NEUTRAL",
                                "blocks": [],
                            }
                            current_section["segments"].append(current_segment)
                            pending_meta = True
                            collecting = None
                            last_speech = "NEUTRAL"
                            prev_kind = None
                            continue
                    # subseksyen (C1, D1, E1, F3, …)
                    m = re.match(r"^([C-F]\d+)\.\s*(.*)$", title, re.I)
                    sub_id = None
                    if m:
                        key = m.group(1).upper()
                        sub_id = SUB_IDS.get(key)
                        current_sub_mc = {"C1": "MC1", "C2": "MC2"}.get(key)
                    else:
                        current_sub_mc = None
                    if title.upper().startswith("C1."):
                        check_group = None
                    if title.upper().startswith("E1."):
                        check_group = "E1"
                    if title.upper().startswith("F3."):
                        check_group = "F3"
                    add_block({
                        "t": "h3",
                        "text": title,
                        "id": sub_id,
                        "mc": current_sub_mc or "NEUTRAL",
                    })
                    continue
                if level >= 4:
                    m = re.match(r"^([C-F]\d+)\.\s*(.*)$", title, re.I)
                    sub_id = SUB_IDS.get(m.group(1).upper()) if m else None
                    add_block({"t": "h4", "text": title, "id": sub_id, "mc": current_sub_mc or "NEUTRAL"})
                    continue

            if kind == "paragraph_open":
                text = clean_para(inline)
                if not text:
                    continue

                # metadata segmen
                if pending_meta:
                    mm = META_RE.match(text)
                    if mm:
                        key = re.sub(r"[^a-z]", "", mm.group(1).lower())
                        key = {"avcue": "avcue", "slid": "slaid"}.get(key, key)
                        if current_segment is not None:
                            current_segment["meta"][key] = mm.group(2).strip()
                        continue
                    pending_meta = False
                    if current_segment is not None:
                        current_segment["owner"] = normalise_mc(current_segment["meta"].get("pengacara", ""))

                # label giliran bercakap
                m = SPEECH_RE.match(text)
                if m:
                    mc = m.group(1)
                    caption = (m.group(2) or "").strip() or None
                    blk = {"t": "speech", "mc": mc, "caption": caption, "paras": []}
                    add_block(blk)
                    collecting = blk
                    last_speech = mc
                    prev_kind = "speech"
                    if caption:
                        if caption.lower().startswith("pengumuman"):
                            counts["mc1_special"] += 1
                        if caption.lower().startswith("pembaca doa"):
                            counts["mc2_special"] += 1
                    else:
                        counts[f"mc{(1 if mc == 'MC1' else 2)}_labels"] += 1
                    continue
                if NEUTRAL_SPEECH_RE.match(text):
                    blk = {"t": "speech", "mc": "NEUTRAL", "caption": None, "paras": []}
                    add_block(blk)
                    collecting = blk
                    last_speech = "NEUTRAL"
                    prev_kind = "speech"
                    continue
                m = HANDOFF_LABEL_RE.match(text)
                if m:
                    mc = m.group(1)
                    blk = {
                        "t": "handoff",
                        "mc": mc,
                        "caption": f"{m.group(1)} → {m.group(2)}",
                        "label": text,
                        "paras": [],
                        "keep": True,
                    }
                    add_block(blk)
                    collecting = blk
                    last_speech = mc
                    prev_kind = "handoff"
                    counts["handoffs"] += 1
                    continue

                # blok khas
                if STAGE_RE.match(text):
                    mc = block_mc_for_segment(current_segment, last_speech)
                    keep = prev_kind in ("handoff",)
                    add_block({"t": "stage", "mc": mc, "text": text, "keep": keep})
                    collecting = None
                    prev_kind = "stage"
                    counts[f"stage_{file_obj['fail']}"] += 1
                    continue
                if NOTE_RE.match(text):
                    add_block({"t": "note", "mc": "NEUTRAL", "text": text})
                    collecting = None
                    prev_kind = "note"
                    counts["notes"] += 1
                    continue
                if CUE_RE.match(text):
                    mc = block_mc_for_segment(current_segment, last_speech)
                    add_block({"t": "cue", "mc": mc, "text": text, "keep": True})
                    collecting = None
                    prev_kind = "cue"
                    counts["cues"] += 1
                    continue
                if SLIDE_RE.match(text) and text.endswith("**"):
                    add_block({"t": "slide", "mc": "NEUTRAL", "text": text})
                    collecting = None
                    prev_kind = "slide"
                    counts["slides"] += 1
                    continue
                if END_RE.match(text):
                    add_block({"t": "end", "mc": "NEUTRAL", "text": text})
                    collecting = None
                    prev_kind = "end"
                    continue
                if text.startswith("**Peralihan:**"):
                    add_block({"t": "handoffnote", "mc": "NEUTRAL", "text": text})
                    collecting = None
                    prev_kind = "handoffnote"
                    counts["handoff_notes"] += 1
                    continue

                # sambungan giliran bercakap
                if collecting is not None:
                    collecting["paras"].append(text)
                    counts["graduates"] += len(re.findall(r"\(\d+/22\)", text))
                    continue

                # label tebal penuh (bukan giliran)
                if re.fullmatch(r"\*\*[^*]+\*\*", text):
                    add_block({"t": "label", "mc": current_sub_mc or "NEUTRAL", "text": text})
                    prev_kind = "label"
                    continue

                add_block({"t": "p", "mc": current_sub_mc or "NEUTRAL", "text": text})
                prev_kind = "p"
                counts["graduates"] += len(re.findall(r"\(\d+/22\)", text))
                continue

            if kind in ("bullet_list_open", "ordered_list_open"):
                raw_lines = lines[start:end]
                ordered, list_start, items, checks = split_list(raw_lines)
                if pending_meta and items and all(META_RE.match(x) for x in items):
                    for x in items:
                        mm = META_RE.match(x)
                        key = re.sub(r"[^a-z]", "", mm.group(1).lower())
                        if current_segment is not None:
                            current_segment["meta"][key] = mm.group(2).strip()
                    pending_meta = False
                    if current_segment is not None:
                        current_segment["owner"] = normalise_mc(current_segment["meta"].get("pengacara", ""))
                    continue
                pending_meta = False
                collecting = None
                if items and all(c is not None for c in checks):
                    group = check_group or f"fail-{file_obj['fail']}"
                    entries = []
                    for i, item in enumerate(items, 1):
                        digest = hashlib.sha1(item.encode("utf-8")).hexdigest()[:10]
                        cid = f"{group}-{digest}"
                        n = 2
                        while cid in check_ids:
                            cid = f"{group}-{digest}-{n}"
                            n += 1
                        check_ids.add(cid)
                        entries.append({"id": cid, "text": item})
                        counts[f"check_{group}"] += 1
                    add_block({"t": "check", "mc": "NEUTRAL", "group": group, "items": entries})
                    prev_kind = "check"
                    continue
                mc = current_sub_mc or block_mc_for_segment(current_segment, last_speech)
                add_block({
                    "t": "list",
                    "mc": mc,
                    "ordered": ordered,
                    "start": list_start,
                    "items": items,
                })
                prev_kind = "list"
                counts["list_blocks"] += 1
                continue

            if kind == "table_open":
                raw_lines = lines[start:end]
                header, rows = parse_table(raw_lines)
                row_mc = []
                mc_idx = next((i for i, h in enumerate(header) if h.strip().upper() == "MC"), None)
                if mc_idx is not None:
                    for r in rows:
                        val = r[mc_idx] if mc_idx < len(r) else ""
                        row_mc.append(normalise_mc(val))
                add_block({
                    "t": "table",
                    "mc": current_sub_mc or "NEUTRAL",
                    "header": header,
                    "rows": rows,
                    "rowMc": row_mc,
                })
                pending_meta = False
                collecting = None
                prev_kind = "table"
                counts["tables"] += 1
                if current_section and current_section["no"] == "F" and not row_mc:
                    counts["f_table_rows"] = max(counts["f_table_rows"], len(rows))
                continue

            if kind == "blockquote_open":
                raw_lines = lines[start:end]
                paras = []
                buf = []
                for line in raw_lines:
                    s = re.sub(r"^\s*>\s?", "", line).strip()
                    if not s:
                        if buf:
                            paras.append(" ".join(buf))
                            buf = []
                    else:
                        buf.append(s)
                if buf:
                    paras.append(" ".join(buf))
                add_block({"t": "quote", "mc": "NEUTRAL", "paras": paras})
                pending_meta = False
                collecting = None
                prev_kind = "quote"
                counts["quotes"] += 1
                continue

            if kind == "hr":
                pending_meta = False
                continue
            if kind in ("fence", "html_block"):
                warnings.append(f"{path.name}:{start + 1}: blok {kind} tidak dijangka")
                continue

        # finalise metadata owner
        for sec in file_obj["sections"]:
            for seg in sec["segments"]:
                seg["owner"] = normalise_mc(seg["meta"].get("pengacara", ""))

        out_files.append(file_obj)

        after = sha256(path)
        if before != after:
            print(f"RALAT: {path.name} berubah semasa parsing", file=sys.stderr)
            return 2

    # Kiraan kandungan daripada JSON (bukan daripada pembilang parser sahaja)
    def walk_strings(v):
        if isinstance(v, str):
            yield v
        elif isinstance(v, list):
            for x in v:
                yield from walk_strings(x)
        elif isinstance(v, dict):
            for x in v.values():
                yield from walk_strings(x)

    for s in walk_strings(out_files):
        output_words.update(re.findall(r"[\w\u0600-\u06FF]+", s, re.UNICODE))

    item_count = sum(1 for f in out_files for sec in f["sections"] for seg in sec["segments"] if seg["id"].startswith("item-"))
    pra_count = sum(1 for f in out_files for sec in f["sections"] for seg in sec["segments"] if seg["id"] == "pra-majlis")
    grad_count = sum(len(re.findall(r"\(\d+/22\)", s)) for s in walk_strings(out_files))
    e1 = counts.get("check_E1", 0)
    f3 = counts.get("check_F3", 0)
    mc1 = counts.get("mc1_labels", 0)
    mc2 = counts.get("mc2_labels", 0)
    stages = [counts.get(f"stage_{i}", 0) for i in range(1, 6)]

    expected = {
        "item_headings": 18,
        "pra_majlis": 1,
        "graduates": 22,
        "check_E1": 67,
        "check_F3": 16,
        "mc1_labels": 33,
        "mc2_labels": 74,
        "mc1_special": 1,
        "mc2_special": 1,
        "stage_1": 41,
        "stage_2": 16,
        "stage_3": 22,
        "stage_4": 23,
        "stage_5": 12,
        "f_table_rows": 29,
    }
    actual = {
        "item_headings": item_count,
        "pra_majlis": pra_count,
        "graduates": grad_count,
        "check_E1": e1,
        "check_F3": f3,
        "mc1_labels": mc1,
        "mc2_labels": mc2,
        "mc1_special": counts.get("mc1_special", 0),
        "mc2_special": counts.get("mc2_special", 0),
        "stage_1": stages[0],
        "stage_2": stages[1],
        "stage_3": stages[2],
        "stage_4": stages[3],
        "stage_5": stages[4],
        "f_table_rows": counts.get("f_table_rows", 0),
    }
    missing = {k: v for k, v in expected.items() if actual[k] != v}
    if missing:
        print("RALAT kiraan integriti:", file=sys.stderr)
        for k, v in missing.items():
            print(f"  {k}: dijangka {v}, dapat {actual[k]}", file=sys.stderr)
        return 1

    missing_words = source_words - output_words
    if missing_words:
        print("AMARAN: perkataan sumber tiada dalam JSON:", file=sys.stderr)
        for w, n in list(missing_words.items())[:30]:
            print(f"  {w}: {n}", file=sys.stderr)
    else:
        print("Semua perkataan sumber hadir dalam JSON.")

    # Indeks lompatan
    jump = []
    for f in out_files:
        for sec in f["sections"]:
            if sec["no"] == "B":
                for seg in sec["segments"]:
                    jump.append({
                        "fail": f["fail"],
                        "id": seg["id"],
                        "label": ("Pra-majlis" if seg["id"] == "pra-majlis" else f"Item {seg['id'].split('-')[1]}") + " · " + seg["heading"].split("—", 1)[-1].strip(),
                    })
            elif sec["no"] in ("A", "C", "D", "E", "F", "G", "PENUTUP"):
                label = {
                    "A": "A · Jadual Run of Show",
                    "C": "C · Kad Cue MC1 & MC2",
                    "D": "D · Skrip Kontingensi",
                    "E": "E · Senarai Semak",
                    "F": "F · Nota Data Belum Sah",
                    "G": "G · Pemetaan Muka PDF → Slaid HTML",
                    "PENUTUP": "Penutup Dokumen",
                }[sec["no"]]
                jump.append({"fail": f["fail"], "id": sec["id"], "label": label})

    payload = {
        "meta": {
            "tajuk": "Teks Pengacara / Run of Show",
            "majlis": "Majlis Anugerah Kecemerlangan & Graduasi Tahun 2026",
            "institusi": "KAFA Integrasi As-Syariff",
            "sumber": [p.name for p in FILES],
            "sha256": {p.name: sha256(p) for p in FILES},
            "kiraan": actual,
            "peta_muka_pdf": PETA_MUKA_PDF,
            "nota_peta_muka_pdf": "Nombor dalam lima fail skrip ialah muka PDF buku program APRESIASI EDISI 20266.pdf (42 m/s), bukan nombor slaid deck HTML (28).",
        },
        "jump": jump,
        "files": out_files,
        "amaran": warnings,
    }

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Ditulis: {OUT.relative_to(BASE)} ({OUT.stat().st_size:,} bait)")
    print("Kiraan integriti:")
    for k, v in actual.items():
        print(f"  {k}: {v}")
    if warnings:
        print("Amaran:")
        for w in warnings:
            print("  " + w)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
